const pool = require("../config/db");
const snap = require("../config/midtrans");
const { createNotification } = require("../utils/notification");

function generateCode(prefix) {
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}-${random}`;
}

function toDateTime(date, time) {
  // date: "2026-07-28", time: "08:00:00" atau "08:00"
  return new Date(`${date}T${time.length === 5 ? time + ":00" : time}`);
}

function formatTime(d) {
  return d.toTimeString().slice(0, 5); // "HH:MM"
}

// ======================
// GET /api/reservations/available-slots?service_uuid=&date=YYYY-MM-DD
// ======================
// Menghasilkan daftar jam yang bisa dipesan untuk 1 layanan di 1 tanggal,
// berdasarkan master_slot_time (jam operasional) dikurangi reserv_d
// (yang sudah dibooking) dan blackouts (maintenance/libur).
async function getAvailableSlots(req, res) {
  try {
    const { service_uuid, date } = req.query;
    if (!service_uuid || !date) {
      return res.status(400).json({ message: "service_uuid dan date wajib diisi." });
    }

    const [serviceRows] = await pool.query(
      "SELECT * FROM services WHERE service_uuid = ?",
      [service_uuid]
    );
    if (serviceRows.length === 0) {
      return res.status(404).json({ message: "Layanan tidak ditemukan." });
    }
    const service = serviceRows[0];

    const dayOfWeek = new Date(`${date}T00:00:00`).getDay(); // 0=Minggu..6=Sabtu

    // Cek dulu apakah ada JADWAL KHUSUS untuk tanggal ini (override).
    // Kalau ada, pakai itu. Kalau tidak, baru fallback ke jadwal mingguan (master_slot_time).
    const [specialRows] = await pool.query(
      `SELECT * FROM special_schedule
       WHERE merchant_uuid = ? AND service_category_uuid = ? AND specific_date = ? AND is_active = TRUE`,
      [service.merchant_uuid, service.service_category_uuid, date]
    );

    let masterSlots;
    if (specialRows.length > 0) {
      masterSlots = specialRows;
    } else {
      const [weeklySlots] = await pool.query(
        `SELECT * FROM master_slot_time
         WHERE merchant_uuid = ? AND service_category_uuid = ? AND day_of_week = ? AND is_active = TRUE`,
        [service.merchant_uuid, service.service_category_uuid, dayOfWeek]
      );
      masterSlots = weeklySlots;
    }

    if (masterSlots.length === 0) {
      return res.json({ data: [] });
    }

    // Slot dianggap terisi kalau reservasinya SUDAH pasti (bukan cancelled)
    // DAN bukan sekadar "menunggu konfirmasi cash" (pending_confirmation) --
    // reservasi cash TIDAK mengunci slot sampai merchant benar-benar konfirmasi,
    // jadi tetap kelihatan tersedia buat customer lain sampai saat itu.
    const [existing] = await pool.query(
      `SELECT rd.start_reserv_date, rd.end_reserv_date FROM reserv_d rd
       JOIN reserv_h rh ON rd.reserv_h_uuid = rh.reserv_h_uuid
       WHERE rd.service_uuid = ? AND DATE(rd.start_reserv_date) = ?
         AND rh.status NOT IN ('cancelled', 'pending_confirmation')`,
      [service_uuid, date]
    );

    const [blackouts] = await pool.query(
      `SELECT start_date, end_date FROM blackouts
       WHERE (service_uuid = ? OR merchant_uuid = ?)
         AND DATE(start_date) <= ? AND DATE(end_date) >= ?`,
      [service_uuid, service.merchant_uuid, date, date]
    );

    const slots = [];

    for (const ms of masterSlots) {
      let cursor = toDateTime(date, ms.start_time);
      const end = toDateTime(date, ms.end_time);

      while (cursor < end) {
        const slotEnd = new Date(cursor.getTime() + ms.slot_duration_minutes * 60000);
        if (slotEnd > end) break;

        const isBooked = existing.some(
          (r) =>
            new Date(r.start_reserv_date) < slotEnd &&
            new Date(r.end_reserv_date) > cursor
        );
        const isBlackout = blackouts.some(
          (b) => new Date(b.start_date) < slotEnd && new Date(b.end_date) > cursor
        );

        slots.push({
          start_time: formatTime(cursor),
          end_time: formatTime(slotEnd),
          duration_minutes: ms.slot_duration_minutes,
          is_available: !isBooked && !isBlackout,
        });

        cursor = slotEnd;
      }
    }

    return res.json({ data: slots });
  } catch (error) {
    console.error("Get available slots error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// POST /api/reservations   (butuh login customer)
// body: { service_uuid, date, slots: [{ start_time, duration_minutes }, ...] }
//       (format lama { start_time, duration_minutes } langsung masih didukung
//        buat 1 slot, supaya kompatibel ke belakang)
// ======================
// Alurnya:
// 1. Simpan reserv_h + reserv_d (1 baris per slot yang dipilih) + reserv_payment
//    (status pending) dalam 1 transaction DB.
// 2. Baru setelah data aman tersimpan, minta "snap_token" ke Midtrans buat
//    TOTAL semua slot sekaligus (1 kali pembayaran buat semua jam yang dipilih).
// 3. Frontend pakai snap_token itu untuk munculkan popup pembayaran.
// Status pembayaran SEBENARNYA baru berubah lewat webhook (payment.controller.js),
// bukan dari respons endpoint ini.
async function createReservation(req, res) {
  const connection = await pool.getConnection();
  let released = false;
  const release = () => {
    if (!released) {
      connection.release();
      released = true;
    }
  };

  try {
    const { service_uuid, date } = req.body;
    // 'online' (default, lewat Midtrans) atau 'cash' (bayar di tempat --
    // slot TIDAK langsung terkunci, lihat penjelasan di bawah).
    const paymentMethod = req.body.payment_method === "cash" ? "cash" : "online";
    let slots = req.body.slots;

    // Dukungan format lama (1 slot langsung di body, tanpa array)
    if (!slots && req.body.start_time && req.body.duration_minutes) {
      slots = [{ start_time: req.body.start_time, duration_minutes: req.body.duration_minutes }];
    }

    if (!service_uuid || !date || !Array.isArray(slots) || slots.length === 0) {
      release();
      return res.status(400).json({ message: "Pilih minimal 1 jam terlebih dahulu." });
    }

    const uniqueTimes = new Set(slots.map((s) => s.start_time));
    if (uniqueTimes.size !== slots.length) {
      release();
      return res.status(400).json({ message: "Ada jam yang dipilih dobel." });
    }

    const [serviceRows] = await connection.query(
      `SELECT s.*, m.name AS merchant_name FROM services s
       JOIN merchants m ON s.merchant_uuid = m.merchant_uuid
       WHERE s.service_uuid = ?`,
      [service_uuid]
    );
    if (serviceRows.length === 0) {
      release();
      return res.status(404).json({ message: "Layanan tidak ditemukan." });
    }
    const service = serviceRows[0];

    const [customerRows] = await connection.query(
      "SELECT * FROM customer WHERE customer_uuid = ?",
      [req.customer.customer_uuid]
    );
    if (customerRows.length === 0) {
      release();
      return res.status(404).json({ message: "Akun customer tidak ditemukan." });
    }
    const customer = customerRows[0];

    function computeAmount(durationMinutes) {
      let amount;
      if (service.price_type === "hour") {
        amount = (Number(service.price) * Number(durationMinutes)) / 60;
      } else if (service.price_type === "minute") {
        amount = Number(service.price) * Number(durationMinutes);
      } else {
        amount = Number(service.price);
      }
      return Math.round(amount);
    }

    const slotDetails = slots.map((s) => {
      const startDateTime = toDateTime(date, s.start_time);
      const endDateTime = new Date(startDateTime.getTime() + Number(s.duration_minutes) * 60000);
      return {
        start_time: s.start_time,
        startDateTime,
        endDateTime,
        duration_minutes: s.duration_minutes,
        amount: computeAmount(s.duration_minutes),
      };
    });

    const totalAmount = slotDetails.reduce((sum, s) => sum + s.amount, 0);
    const reservHCode = generateCode("RSV");

    await connection.beginTransaction();

    let reservHUuid;
    // Nampung reservasi cash pihak lain yang "kebentur" (kena rebut) slot-nya
    // di loop bawah -- dikirimi notifikasi SETELAH transaction commit berhasil.
    const bumpedReservations = [];
    let uniqueBumpedUuids = [];

    try {
      const initialStatus = paymentMethod === "cash" ? "pending_confirmation" : "pending_payment";
      await connection.query(
        `INSERT INTO reserv_h (customer_uuid, reserv_h_code, customer_name, phone_number, email, total_amount, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [customer.customer_uuid, reservHCode, customer.name, customer.phone_number, customer.email, totalAmount, initialStatus]
      );

      const [reservHRow] = await connection.query(
        "SELECT reserv_h_uuid FROM reserv_h WHERE reserv_h_code = ?",
        [reservHCode]
      );
      reservHUuid = reservHRow[0].reserv_h_uuid;

      for (const sd of slotDetails) {
        // Cek dulu: apakah slot ini lagi "dipegang" reservasi CASH yang masih
        // pending_confirmation (belum dikonfirmasi merchant)? Kalau iya, itu
        // reservasi yang bakal DIREBUT oleh booking baru ini -- catat dulu
        // buat dikirimi notifikasi nanti, sebelum kita hapus/bebaskan slotnya.
        const [pendingCashRows] = await connection.query(
          `SELECT rh.reserv_h_uuid, rh.reserv_h_code, rh.customer_uuid FROM reserv_d rd
           JOIN reserv_h rh ON rd.reserv_h_uuid = rh.reserv_h_uuid
           WHERE rd.service_uuid = ? AND rd.start_reserv_date = ? AND rh.status = 'pending_confirmation'`,
          [service_uuid, sd.startDateTime]
        );
        for (const bumped of pendingCashRows) {
          bumpedReservations.push(bumped);
        }

        // Kalau slot ini persis sama dengan reservasi LAMA yang sudah dibatalkan
        // ATAU cash yang belum dikonfirmasi (baru saja "direbut" di atas),
        // hapus dulu detail lamanya. UNIQUE constraint (service_uuid, start_reserv_date)
        // di DB tidak tahu soal status, jadi tanpa ini slot itu tidak akan pernah
        // bisa dibooking ulang oleh siapapun.
        await connection.query(
          `DELETE rd FROM reserv_d rd
           JOIN reserv_h rh ON rd.reserv_h_uuid = rh.reserv_h_uuid
           WHERE rd.service_uuid = ? AND rd.start_reserv_date = ?
             AND rh.status IN ('cancelled', 'pending_confirmation')`,
          [service_uuid, sd.startDateTime]
        );

        await connection.query(
          `INSERT INTO reserv_d (reserv_h_uuid, service_uuid, price, price_type, duration, total_amount, start_reserv_date, end_reserv_date)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            reservHUuid,
            service_uuid,
            service.price,
            service.price_type,
            sd.duration_minutes,
            sd.amount,
            sd.startDateTime,
            sd.endDateTime,
          ]
        );
      }

      // Tandai semua reservasi cash yang kena rebut tadi sebagai dibatalkan
      // (dedupe dulu, 1 reservasi bisa punya beberapa slot yang kebentur).
      uniqueBumpedUuids = [...new Set(bumpedReservations.map((b) => b.reserv_h_uuid))];
      for (const bumpedUuid of uniqueBumpedUuids) {
        await connection.query(`UPDATE reserv_h SET status = 'cancelled' WHERE reserv_h_uuid = ?`, [bumpedUuid]);
      }

      const commissionPercentage = Number(process.env.COMMISSION_PERCENTAGE || 10);
      const commissionAmount = Math.round((totalAmount * commissionPercentage) / 100);
      const ownerPayoutAmount = totalAmount - commissionAmount;
      const paymentCode = generateCode("PAY");

      await connection.query(
        `INSERT INTO reserv_payment
          (payment_code, reserv_h_uuid, method, status, total_amount, gateway_ref_id,
           commission_percentage, commission_amount, owner_payout_amount, payout_status)
         VALUES (?, ?, ?, 'pending', ?, ?, ?, ?, ?, 'unpaid')`,
        [
          paymentCode,
          reservHUuid,
          paymentMethod === "cash" ? "cash" : "midtrans",
          totalAmount,
          reservHCode,
          commissionPercentage,
          commissionAmount,
          ownerPayoutAmount,
        ]
      );

      await connection.commit();
    } catch (err) {
      await connection.rollback();
      release();
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Salah satu jam yang dipilih baru saja dipesan orang lain. Silakan pilih ulang." });
      }
      throw err;
    } finally {
      release();
    }

    // Kirim notifikasi ke customer yang reservasi cash-nya kena rebut --
    // dilakukan SETELAH transaction commit, supaya tidak menahan koneksi DB.
    for (const bumpedUuid of uniqueBumpedUuids) {
      const bumped = bumpedReservations.find((b) => b.reserv_h_uuid === bumpedUuid);
      await createNotification({
        customerUuid: bumped.customer_uuid,
        reservHUuid: bumped.reserv_h_uuid,
        title: "Slot Sudah Diambil",
        message: `Reservasi ${bumped.reserv_h_code} di ${service.merchant_name} dibatalkan otomatis karena slotnya sudah diambil lebih dulu oleh customer lain yang bayar online. Yuk cari jadwal lain.`,
      });
    }

    // Notifikasi "reservasi baru dibuat", sesuai metode pembayaran yang dipilih.
    await createNotification({
      customerUuid: customer.customer_uuid,
      reservHUuid,
      title: paymentMethod === "cash" ? "Reservasi Menunggu Konfirmasi" : "Reservasi Menunggu Pembayaran",
      message:
        paymentMethod === "cash"
          ? `Reservasi ${reservHCode} di ${service.merchant_name} sudah dibuat, menunggu konfirmasi dari merchant. Catatan: slot ini belum terkunci -- kalau ada yang bayar online duluan di jam yang sama, reservasi ini bisa otomatis dibatalkan.`
          : `Reservasi ${reservHCode} di ${service.merchant_name} sudah dibuat. Selesaikan pembayaran sebelum slot-nya hangus.`,
    });

    // Kalau bayar cash, cukup sampai sini -- tidak perlu ke Midtrans sama sekali.
    if (paymentMethod === "cash") {
      return res.status(201).json({
        message: "Reservasi berhasil dibuat, menunggu konfirmasi dari merchant.",
        reserv_h_code: reservHCode,
        total_amount: totalAmount,
        payment_method: "cash",
      });
    }

    // Data reservasi sudah aman di database. Sekarang minta snap_token ke Midtrans
    // buat TOTAL semua slot (1 kali bayar buat semua jam yang dipilih).
    const snapTransaction = await snap.createTransaction({
      transaction_details: {
        order_id: reservHCode,
        gross_amount: totalAmount,
      },
      customer_details: {
        first_name: customer.name,
        email: customer.email,
        phone: customer.phone_number,
      },
      item_details: slotDetails.map((sd, idx) => ({
        id: `${service.service_uuid}-${idx}`,
        price: sd.amount,
        quantity: 1,
        name: `${service.name.substring(0, 35)} ${sd.start_time}`,
      })),
    });

    // Simpan snap_token supaya kalau customer belum sempat bayar / nutup
    // popup-nya, dia bisa lanjutkan pembayaran yang sama dari halaman Riwayat.
    await pool.query(`UPDATE reserv_payment SET snap_token = ? WHERE reserv_h_uuid = ?`, [
      snapTransaction.token,
      reservHUuid,
    ]);

    return res.status(201).json({
      message: "Reservasi dibuat. Silakan selesaikan pembayaran.",
      reserv_h_code: reservHCode,
      total_amount: totalAmount,
      snap_token: snapTransaction.token,
    });
  } catch (error) {
    release();
    console.error("Create reservation error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// POST /api/reservations/:id/continue-payment   (butuh login customer)
// ======================
// Dipakai tombol "Lanjutkan Pembayaran" di halaman Riwayat: kembalikan
// snap_token yang sama dari waktu booking dibuat (bukan bikin transaksi baru
// di Midtrans), supaya popup pembayarannya konsisten dengan transaksi yang
// sudah ada.
async function continuePayment(req, res) {
  try {
    const { id } = req.params;
    const customerUuid = req.customer.customer_uuid;

    const [rows] = await pool.query(
      `SELECT rh.reserv_h_uuid, rh.status, rp.snap_token
       FROM reserv_h rh
       LEFT JOIN reserv_payment rp ON rp.reserv_h_uuid = rh.reserv_h_uuid
       WHERE rh.reserv_h_uuid = ? AND rh.customer_uuid = ?`,
      [id, customerUuid]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Reservasi tidak ditemukan." });
    }
    const reservation = rows[0];

    if (reservation.status !== "pending_payment") {
      return res.status(400).json({
        message: "Reservasi ini sudah tidak menunggu pembayaran. Coba muat ulang halaman Riwayat.",
      });
    }

    if (!reservation.snap_token) {
      return res.status(400).json({
        message: "Sesi pembayaran untuk reservasi ini sudah tidak tersedia. Silakan buat reservasi baru.",
      });
    }

    return res.json({ snap_token: reservation.snap_token });
  } catch (error) {
    console.error("Continue payment error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// GET /api/reservations/my   (butuh login customer)
// ======================
// Riwayat/checkout customer: semua reservasi miliknya beserta detail
// layanan yang dipesan dan status pembayaran terakhir, terbaru duluan.
async function getMyReservations(req, res) {
  try {
    const customerUuid = req.customer.customer_uuid;

    const [headers] = await pool.query(
      `SELECT rh.reserv_h_uuid, rh.reserv_h_code, rh.customer_name, rh.phone_number,
              rh.email, rh.total_amount, rh.status, rh.created_at,
              rp.payment_code, rp.method AS payment_method, rp.status AS payment_status
       FROM reserv_h rh
       LEFT JOIN reserv_payment rp ON rp.reserv_h_uuid = rh.reserv_h_uuid
       WHERE rh.customer_uuid = ?
       ORDER BY rh.created_at DESC`,
      [customerUuid]
    );
    if (headers.length === 0) {
      return res.json({ data: [] });
    }

    const reservHUuids = headers.map((h) => h.reserv_h_uuid);
    const [details] = await pool.query(
      `SELECT rd.reserv_h_uuid, rd.service_uuid, rd.price, rd.price_type, rd.duration,
              rd.total_amount, rd.start_reserv_date, rd.end_reserv_date,
              s.name AS service_name, s.type AS service_type,
              m.name AS merchant_name, sc.name AS category_name
       FROM reserv_d rd
       LEFT JOIN services s ON rd.service_uuid = s.service_uuid
       LEFT JOIN merchants m ON s.merchant_uuid = m.merchant_uuid
       LEFT JOIN service_category sc ON s.service_category_uuid = sc.service_category_uuid
       WHERE rd.reserv_h_uuid IN (?)`,
      [reservHUuids]
    );

    const data = headers.map((h) => ({
      ...h,
      items: details.filter((d) => d.reserv_h_uuid === h.reserv_h_uuid),
    }));

    return res.json({ data });
  } catch (error) {
    console.error("Get my reservations error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

module.exports = { getAvailableSlots, createReservation, continuePayment, getMyReservations };