const pool = require("../config/db");
const { createNotification } = require("../utils/notification");

function generateCode(prefix) {
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}-${random}`;
}

// Ambil daftar merchant_uuid milik owner yang sedang login (lewat subscription_list).
async function getOwnerMerchantUuids(ownerUuid) {
  const [rows] = await pool.query(
    `SELECT m.merchant_uuid FROM merchants m
     JOIN subscription_list sl ON m.subscription_list_uuid = sl.subscription_list_uuid
     WHERE sl.owner_uuid = ?`,
    [ownerUuid]
  );
  return rows.map((r) => r.merchant_uuid);
}

// ======================
// GET /api/owner/merchants
// ======================
async function getMyMerchants(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT m.* FROM merchants m
       JOIN subscription_list sl ON m.subscription_list_uuid = sl.subscription_list_uuid
       WHERE sl.owner_uuid = ?
       ORDER BY m.name ASC`,
      [req.staff.owner_uuid]
    );
    return res.json({ data: rows });
  } catch (error) {
    console.error("Get my merchants error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// GET /api/owner/summary
// ======================
async function getDashboardSummary(req, res) {
  try {
    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    if (merchantUuids.length === 0) {
      return res.json({
        data: { total_services: 0, pending_orders: 0, confirmed_orders: 0, revenue_this_month: 0 },
      });
    }

    const [[serviceCount]] = await pool.query(
      `SELECT COUNT(*) AS total FROM services WHERE merchant_uuid IN (?)`,
      [merchantUuids]
    );

    const [[pending]] = await pool.query(
      `SELECT COUNT(DISTINCT rh.reserv_h_uuid) AS total
       FROM reserv_h rh
       JOIN reserv_d rd ON rd.reserv_h_uuid = rh.reserv_h_uuid
       JOIN services s ON rd.service_uuid = s.service_uuid
       WHERE s.merchant_uuid IN (?) AND rh.status = 'pending_payment'`,
      [merchantUuids]
    );

    const [[confirmed]] = await pool.query(
      `SELECT COUNT(DISTINCT rh.reserv_h_uuid) AS total
       FROM reserv_h rh
       JOIN reserv_d rd ON rd.reserv_h_uuid = rh.reserv_h_uuid
       JOIN services s ON rd.service_uuid = s.service_uuid
       WHERE s.merchant_uuid IN (?) AND rh.status = 'confirmed'`,
      [merchantUuids]
    );

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const [[revenue]] = await pool.query(
      `SELECT COALESCE(SUM(rd.total_amount), 0) AS total
       FROM reserv_h rh
       JOIN reserv_d rd ON rd.reserv_h_uuid = rh.reserv_h_uuid
       JOIN services s ON rd.service_uuid = s.service_uuid
       WHERE s.merchant_uuid IN (?) AND rh.status IN ('confirmed', 'completed')
         AND rh.created_at >= ?
         AND rh.created_at < ?`,
      [merchantUuids, monthStart, nextMonthStart]
    );

    return res.json({
      data: {
        total_services: serviceCount.total,
        pending_orders: pending.total,
        confirmed_orders: confirmed.total,
        revenue_this_month: revenue.total,
      },
    });
  } catch (error) {
    console.error("Get owner summary error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// GET /api/owner/services
// ======================
async function getMyServices(req, res) {
  try {
    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    if (merchantUuids.length === 0) return res.json({ data: [] });

    const [rows] = await pool.query(
      `SELECT s.*, sc.name AS category_name, m.name AS merchant_name
       FROM services s
       JOIN service_category sc ON s.service_category_uuid = sc.service_category_uuid
       JOIN merchants m ON s.merchant_uuid = m.merchant_uuid
       WHERE s.merchant_uuid IN (?)
       ORDER BY s.created_at DESC`,
      [merchantUuids]
    );
    return res.json({ data: rows });
  } catch (error) {
    console.error("Get my services error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// POST /api/owner/services
// ======================
async function createMyService(req, res) {
  try {
    const { merchant_uuid, service_category_uuid, name, type, capacity, price, price_type, description } = req.body;

    if (!merchant_uuid || !service_category_uuid || !name || !price || !price_type) {
      return res.status(400).json({ message: "Field wajib belum lengkap." });
    }

    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    if (!merchantUuids.includes(merchant_uuid)) {
      return res.status(403).json({ message: "Merchant ini bukan milik kamu." });
    }

    const serviceCode = generateCode("SVC");
    await pool.query(
      `INSERT INTO services
        (service_code, service_category_uuid, merchant_uuid, name, type, capacity, price, price_type, description, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
      [serviceCode, service_category_uuid, merchant_uuid, name, type || "lapangan", capacity || null, price, price_type, description || null]
    );

    return res.status(201).json({ message: "Layanan berhasil ditambahkan.", service_code: serviceCode });
  } catch (error) {
    console.error("Create my service error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// PUT /api/owner/services/:id/price
// body: { price, price_type? }
// ======================
async function updateServicePrice(req, res) {
  try {
    const { id } = req.params;
    const { price, price_type } = req.body;

    if (!price) {
      return res.status(400).json({ message: "Harga wajib diisi." });
    }

    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    if (merchantUuids.length === 0) {
      return res.status(403).json({ message: "Kamu belum punya merchant terdaftar." });
    }

    const [result] = await pool.query(
      `UPDATE services SET price = ?, price_type = COALESCE(?, price_type)
       WHERE service_uuid = ? AND merchant_uuid IN (?)`,
      [price, price_type || null, id, merchantUuids]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Layanan tidak ditemukan atau bukan milik kamu." });
    }
    return res.json({ message: "Harga berhasil diperbarui." });
  } catch (error) {
    console.error("Update service price error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// PUT /api/owner/services/:id/status  body: { status }
// ======================
async function updateServiceStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!["active", "inactive"].includes(status)) {
      return res.status(400).json({ message: "Status tidak valid." });
    }

    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    const [result] = await pool.query(
      `UPDATE services SET status = ? WHERE service_uuid = ? AND merchant_uuid IN (?)`,
      [status, id, merchantUuids.length ? merchantUuids : [""]]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Layanan tidak ditemukan atau bukan milik kamu." });
    }
    return res.json({ message: "Status layanan berhasil diperbarui." });
  } catch (error) {
    console.error("Update service status error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// GET /api/owner/reservations?status=
// ======================
// Orderan masuk untuk semua layanan milik owner ini.
async function getMyOrders(req, res) {
  try {
    const { status } = req.query;
    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    if (merchantUuids.length === 0) return res.json({ data: [] });

    let query = `
      SELECT DISTINCT rh.reserv_h_uuid, rh.reserv_h_code, rh.customer_name, rh.phone_number,
             rh.email, rh.total_amount, rh.status, rh.created_at,
             rp.status AS payment_status, rp.method AS payment_method
      FROM reserv_h rh
      JOIN reserv_d rd ON rd.reserv_h_uuid = rh.reserv_h_uuid
      JOIN services s ON rd.service_uuid = s.service_uuid
      LEFT JOIN reserv_payment rp ON rp.reserv_h_uuid = rh.reserv_h_uuid
      WHERE s.merchant_uuid IN (?)
    `;
    const params = [merchantUuids];

    if (status) {
      query += " AND rh.status = ?";
      params.push(status);
    }
    query += " ORDER BY rh.created_at DESC";

    const [headers] = await pool.query(query, params);
    if (headers.length === 0) return res.json({ data: [] });

    const reservHUuids = headers.map((h) => h.reserv_h_uuid);
    const [details] = await pool.query(
      `SELECT rd.reserv_h_uuid, rd.service_uuid, rd.duration, rd.total_amount,
              rd.start_reserv_date, rd.end_reserv_date, s.name AS service_name, s.merchant_uuid
       FROM reserv_d rd
       JOIN services s ON rd.service_uuid = s.service_uuid
       WHERE rd.reserv_h_uuid IN (?) AND s.merchant_uuid IN (?)`,
      [reservHUuids, merchantUuids]
    );

    const data = headers.map((h) => ({
      ...h,
      items: details.filter((d) => d.reserv_h_uuid === h.reserv_h_uuid),
    }));

    return res.json({ data });
  } catch (error) {
    console.error("Get my orders error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// PATCH /api/owner/reservations/:id/status  body: { status }
// ======================
// Dipakai owner buat: konfirmasi manual, tandai selesai, atau BATALKAN
// (yang otomatis membuka lagi jam tsb supaya bisa dibooking orang lain).
async function updateOrderStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const allowed = ["confirmed", "cancelled", "completed"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: "Status tidak valid." });
    }

    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    if (merchantUuids.length === 0) {
      return res.status(403).json({ message: "Kamu belum punya merchant terdaftar." });
    }

    // Pastikan reservasi ini benar-benar berisi minimal 1 layanan milik owner ini.
    const [check] = await pool.query(
      `SELECT rh.reserv_h_uuid, rh.reserv_h_code, rh.customer_uuid, rh.status AS current_status,
              m.name AS merchant_name, rp.method AS payment_method
       FROM reserv_h rh
       JOIN reserv_d rd ON rd.reserv_h_uuid = rh.reserv_h_uuid
       JOIN services s ON rd.service_uuid = s.service_uuid
       JOIN merchants m ON s.merchant_uuid = m.merchant_uuid
       LEFT JOIN reserv_payment rp ON rp.reserv_h_uuid = rh.reserv_h_uuid
       WHERE rh.reserv_h_uuid = ? AND s.merchant_uuid IN (?)
       LIMIT 1`,
      [id, merchantUuids]
    );
    if (check.length === 0) {
      return res.status(404).json({ message: "Reservasi tidak ditemukan atau bukan milik kamu." });
    }

    // Reservasi cash yang sudah kena "rebut" otomatis (dibatalkan karena slot
    // diambil orang lain yang bayar online duluan) tidak boleh dikonfirmasi lagi.
    if (
      status === "confirmed" &&
      check[0].payment_method === "cash" &&
      check[0].current_status !== "pending_confirmation"
    ) {
      return res.status(409).json({
        message: "Reservasi ini sudah dibatalkan otomatis karena slotnya sudah diambil customer lain.",
      });
    }

    await pool.query(`UPDATE reserv_h SET status = ? WHERE reserv_h_uuid = ?`, [status, id]);

    const statusMessages = {
      confirmed: {
        title: "Reservasi Dikonfirmasi",
        message: `Reservasi ${check[0].reserv_h_code} di ${check[0].merchant_name} sudah dikonfirmasi oleh venue. Sampai jumpa!`,
      },
      cancelled: {
        title: "Reservasi Dibatalkan",
        message: `Reservasi ${check[0].reserv_h_code} di ${check[0].merchant_name} dibatalkan oleh venue. Kalau ada pertanyaan, hubungi venue terkait.`,
      },
      completed: {
        title: "Reservasi Selesai",
        message: `Reservasi ${check[0].reserv_h_code} di ${check[0].merchant_name} sudah selesai. Terima kasih sudah booking lewat Reservin!`,
      },
    };
    await createNotification({
      customerUuid: check[0].customer_uuid,
      reservHUuid: check[0].reserv_h_uuid,
      ...statusMessages[status],
    });

    return res.json({
      message:
        status === "cancelled"
          ? "Reservasi dibatalkan. Jam tersebut sudah terbuka lagi untuk dibooking."
          : "Status reservasi berhasil diperbarui.",
    });
  } catch (error) {
    console.error("Update order status error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// SLOT TEMPLATES (master_slot_time) — jam operasional per hari
// ======================

async function getSlotTemplates(req, res) {
  try {
    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    if (merchantUuids.length === 0) return res.json({ data: [] });

    const [rows] = await pool.query(
      `SELECT mst.*, sc.name AS category_name, m.name AS merchant_name
       FROM master_slot_time mst
       JOIN service_category sc ON mst.service_category_uuid = sc.service_category_uuid
       JOIN merchants m ON mst.merchant_uuid = m.merchant_uuid
       WHERE mst.merchant_uuid IN (?)
       ORDER BY mst.day_of_week ASC, mst.start_time ASC`,
      [merchantUuids]
    );
    return res.json({ data: rows });
  } catch (error) {
    console.error("Get slot templates error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function createSlotTemplate(req, res) {
  try {
    const { merchant_uuid, service_category_uuid, day_of_week, start_time, end_time, slot_duration_minutes } = req.body;
    if (!merchant_uuid || !service_category_uuid || day_of_week === undefined || !start_time || !end_time) {
      return res.status(400).json({ message: "Field wajib belum lengkap." });
    }

    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    if (!merchantUuids.includes(merchant_uuid)) {
      return res.status(403).json({ message: "Merchant ini bukan milik kamu." });
    }

    const code = generateCode("SLT");
    await pool.query(
      `INSERT INTO master_slot_time
        (master_slot_time_code, merchant_uuid, service_category_uuid, day_of_week, start_time, end_time, slot_duration_minutes, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [code, merchant_uuid, service_category_uuid, day_of_week, start_time, end_time, slot_duration_minutes || 60]
    );

    return res.status(201).json({ message: "Jam operasional berhasil ditambahkan." });
  } catch (error) {
    console.error("Create slot template error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function updateSlotTemplate(req, res) {
  try {
    const { id } = req.params;
    const { start_time, end_time, slot_duration_minutes, is_active } = req.body;

    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    if (merchantUuids.length === 0) {
      return res.status(403).json({ message: "Kamu belum punya merchant terdaftar." });
    }

    const [result] = await pool.query(
      `UPDATE master_slot_time
       SET start_time = COALESCE(?, start_time),
           end_time = COALESCE(?, end_time),
           slot_duration_minutes = COALESCE(?, slot_duration_minutes),
           is_active = COALESCE(?, is_active)
       WHERE master_slot_time_uuid = ? AND merchant_uuid IN (?)`,
      [start_time, end_time, slot_duration_minutes, is_active, id, merchantUuids]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Jam operasional tidak ditemukan atau bukan milik kamu." });
    }
    return res.json({ message: "Jam operasional berhasil diperbarui." });
  } catch (error) {
    console.error("Update slot template error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function deleteSlotTemplate(req, res) {
  try {
    const { id } = req.params;
    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    if (merchantUuids.length === 0) {
      return res.status(403).json({ message: "Kamu belum punya merchant terdaftar." });
    }

    const [result] = await pool.query(
      `DELETE FROM master_slot_time WHERE master_slot_time_uuid = ? AND merchant_uuid IN (?)`,
      [id, merchantUuids]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Jam operasional tidak ditemukan atau bukan milik kamu." });
    }
    return res.json({ message: "Jam operasional berhasil dihapus." });
  } catch (error) {
    console.error("Delete slot template error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// JADWAL KHUSUS PER TANGGAL (special_schedule)
// ======================
// Beda dari master_slot_time (berulang tiap minggu per hari), ini untuk
// override jam buka di 1 tanggal spesifik (event, jam beda, dsb).

async function getSpecialSchedules(req, res) {
  try {
    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    if (merchantUuids.length === 0) return res.json({ data: [] });

    const [rows] = await pool.query(
      `SELECT ss.*, sc.name AS category_name, m.name AS merchant_name
       FROM special_schedule ss
       JOIN service_category sc ON ss.service_category_uuid = sc.service_category_uuid
       JOIN merchants m ON ss.merchant_uuid = m.merchant_uuid
       WHERE ss.merchant_uuid IN (?)
       ORDER BY ss.specific_date ASC`,
      [merchantUuids]
    );
    return res.json({ data: rows });
  } catch (error) {
    console.error("Get special schedules error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

function generateSlotCode(prefix) {
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}-${random}`;
}

async function createSpecialSchedule(req, res) {
  try {
    const { merchant_uuid, service_category_uuid, specific_date, start_time, end_time, slot_duration_minutes, note } = req.body;
    if (!merchant_uuid || !service_category_uuid || !specific_date || !start_time || !end_time) {
      return res.status(400).json({ message: "Field wajib belum lengkap." });
    }

    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    if (!merchantUuids.includes(merchant_uuid)) {
      return res.status(403).json({ message: "Merchant ini bukan milik kamu." });
    }

    const code = generateSlotCode("SPC");
    await pool.query(
      `INSERT INTO special_schedule
        (special_schedule_code, merchant_uuid, service_category_uuid, specific_date, start_time, end_time, slot_duration_minutes, note, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [code, merchant_uuid, service_category_uuid, specific_date, start_time, end_time, slot_duration_minutes || 60, note || null]
    );

    return res.status(201).json({ message: "Jadwal khusus berhasil ditambahkan." });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Sudah ada jadwal khusus di tanggal ini untuk layanan tersebut. Hapus dulu yang lama kalau mau ganti.",
      });
    }
    console.error("Create special schedule error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function deleteSpecialSchedule(req, res) {
  try {
    const { id } = req.params;
    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    if (merchantUuids.length === 0) {
      return res.status(403).json({ message: "Kamu belum punya merchant terdaftar." });
    }

    const [result] = await pool.query(
      `DELETE FROM special_schedule WHERE special_schedule_uuid = ? AND merchant_uuid IN (?)`,
      [id, merchantUuids]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Jadwal khusus tidak ditemukan atau bukan milik kamu." });
    }
    return res.json({ message: "Jadwal khusus berhasil dihapus." });
  } catch (error) {
    console.error("Delete special schedule error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// BLACKOUTS — tanggal/jam yang ditutup manual (maintenance, libur, dsb)
// ======================

async function getBlackouts(req, res) {
  try {
    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    if (merchantUuids.length === 0) return res.json({ data: [] });

    const [rows] = await pool.query(
      `SELECT b.*, m.name AS merchant_name, s.name AS service_name
       FROM blackouts b
       JOIN merchants m ON b.merchant_uuid = m.merchant_uuid
       LEFT JOIN services s ON b.service_uuid = s.service_uuid
       WHERE b.merchant_uuid IN (?)
       ORDER BY b.start_date DESC`,
      [merchantUuids]
    );
    return res.json({ data: rows });
  } catch (error) {
    console.error("Get blackouts error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function createBlackout(req, res) {
  try {
    const { merchant_uuid, service_uuid, title, start_date, end_date, is_full_day } = req.body;
    if (!merchant_uuid || !title || !start_date || !end_date) {
      return res.status(400).json({ message: "Field wajib belum lengkap." });
    }

    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    if (!merchantUuids.includes(merchant_uuid)) {
      return res.status(403).json({ message: "Merchant ini bukan milik kamu." });
    }

    await pool.query(
      `INSERT INTO blackouts (service_uuid, merchant_uuid, title, start_date, end_date, is_full_day)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [service_uuid || null, merchant_uuid, title, start_date, end_date, !!is_full_day]
    );

    return res.status(201).json({ message: "Jadwal libur/blackout berhasil ditambahkan." });
  } catch (error) {
    console.error("Create blackout error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function deleteBlackout(req, res) {
  try {
    const { id } = req.params;
    const merchantUuids = await getOwnerMerchantUuids(req.staff.owner_uuid);
    if (merchantUuids.length === 0) {
      return res.status(403).json({ message: "Kamu belum punya merchant terdaftar." });
    }

    const [result] = await pool.query(
      `DELETE FROM blackouts WHERE blackout_uuid = ? AND merchant_uuid IN (?)`,
      [id, merchantUuids]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Data tidak ditemukan atau bukan milik kamu." });
    }
    return res.json({ message: "Jadwal libur/blackout berhasil dihapus." });
  } catch (error) {
    console.error("Delete blackout error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

module.exports = {
  getMyMerchants,
  getDashboardSummary,
  getMyServices,
  createMyService,
  updateServicePrice,
  updateServiceStatus,
  getMyOrders,
  updateOrderStatus,
  getSlotTemplates,
  createSlotTemplate,
  updateSlotTemplate,
  deleteSlotTemplate,
  getSpecialSchedules,
  createSpecialSchedule,
  deleteSpecialSchedule,
  getBlackouts,
  createBlackout,
  deleteBlackout,
};