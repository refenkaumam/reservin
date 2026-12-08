const bcrypt = require("bcrypt");
const pool = require("../config/db");
const { createNotification } = require("../utils/notification");

function generateCode(prefix) {
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}-${random}`;
}

// ======================
// OWNERS
// ======================

async function getOwners(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT owner_uuid, owner_code, name, phone_number, email, position, is_active, created_at
       FROM owner ORDER BY created_at DESC`
    );
    return res.json({ data: rows });
  } catch (error) {
    console.error("Get owners error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function createOwner(req, res) {
  try {
    const { name, phone_number, email, password, position } = req.body;
    if (!name || !phone_number || !email || !password) {
      return res.status(400).json({ message: "Semua field wajib diisi." });
    }

    const [existing] = await pool.query("SELECT owner_uuid FROM owner WHERE email = ?", [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: "Email sudah terdaftar sebagai owner." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const ownerCode = generateCode("OWN");

    await pool.query(
      `INSERT INTO owner (owner_code, name, phone_number, email, password, position)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [ownerCode, name, phone_number, email, hashedPassword, position || "Pemilik Venue"]
    );

    return res.status(201).json({ message: "Owner berhasil dibuat.", owner_code: ownerCode });
  } catch (error) {
    console.error("Create owner error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function updateOwnerStatus(req, res) {
  try {
    const { id } = req.params;
    const { is_active } = req.body;
    const [result] = await pool.query("UPDATE owner SET is_active = ? WHERE owner_uuid = ?", [
      !!is_active,
      id,
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Owner tidak ditemukan." });
    }
    return res.json({ message: is_active ? "Owner diaktifkan." : "Owner dinonaktifkan." });
  } catch (error) {
    console.error("Update owner status error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// ADMIN MERCHANT (dibuat & dikelola oleh Super Admin)
// ======================

async function getAdmins(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT a.admin_uuid, a.admin_code, a.name, a.phone_number, a.email, a.position,
              a.merchant_uuid, m.name AS merchant_name, a.is_active, a.created_at
       FROM admin a
       LEFT JOIN merchants m ON a.merchant_uuid = m.merchant_uuid
       WHERE a.merchant_uuid IS NOT NULL
       ORDER BY a.created_at DESC`
    );
    return res.json({ data: rows });
  } catch (error) {
    console.error("Get admins error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// Bikin akun Admin Merchant baru (Super Admin tetap dibuat lewat script
// create-first-admin.js, bukan lewat endpoint ini).
// merchant_uuid WAJIB diisi -> 1 merchant cuma boleh 1 admin (dijaga UNIQUE di DB).
async function createAdminMerchant(req, res) {
  try {
    const { name, phone_number, email, password, merchant_uuid } = req.body;
    if (!name || !phone_number || !email || !password || !merchant_uuid) {
      return res.status(400).json({ message: "Semua field wajib diisi, termasuk merchant." });
    }

    const [existingEmail] = await pool.query("SELECT admin_uuid FROM admin WHERE email = ?", [email]);
    if (existingEmail.length > 0) {
      return res.status(409).json({ message: "Email sudah terdaftar sebagai admin." });
    }

    const [merchantRows] = await pool.query(
      "SELECT merchant_uuid FROM merchants WHERE merchant_uuid = ?",
      [merchant_uuid]
    );
    if (merchantRows.length === 0) {
      return res.status(404).json({ message: "Merchant tidak ditemukan." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const adminCode = generateCode("ADM");

    await pool.query(
      `INSERT INTO admin (admin_code, merchant_uuid, name, phone_number, email, password, position)
       VALUES (?, ?, ?, ?, ?, ?, 'Admin Merchant')`,
      [adminCode, merchant_uuid, name, phone_number, email, hashedPassword]
    );

    return res.status(201).json({ message: "Admin Merchant berhasil dibuat.", admin_code: adminCode });
  } catch (error) {
    // Merchant itu sudah punya admin lain -> ditolak UNIQUE constraint di DB
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Merchant ini sudah punya Admin Merchant. Satu merchant hanya boleh 1 admin." });
    }
    console.error("Create admin merchant error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function updateAdminStatus(req, res) {
  try {
    const { id } = req.params;
    const { is_active } = req.body;
    const [result] = await pool.query(
      "UPDATE admin SET is_active = ? WHERE admin_uuid = ? AND merchant_uuid IS NOT NULL",
      [!!is_active, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Admin Merchant tidak ditemukan." });
    }
    return res.json({ message: is_active ? "Admin diaktifkan." : "Admin dinonaktifkan." });
  } catch (error) {
    console.error("Update admin status error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// MERCHANTS
// ======================

async function getMerchants(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT m.*, o.name AS owner_name, o.owner_uuid, p.name AS package_name
       FROM merchants m
       JOIN subscription_list sl ON m.subscription_list_uuid = sl.subscription_list_uuid
       JOIN owner o ON sl.owner_uuid = o.owner_uuid
       JOIN packages p ON sl.package_uuid = p.package_uuid
       ORDER BY m.created_at DESC`
    );
    return res.json({ data: rows });
  } catch (error) {
    console.error("Get merchants error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function createMerchant(req, res) {
  try {
    const { subscription_list_uuid, name, address, phone_number, email } = req.body;
    if (!subscription_list_uuid || !name) {
      return res.status(400).json({ message: "Paket langganan dan nama merchant wajib diisi." });
    }

    const merchantCode = generateCode("MRC");
    await pool.query(
      `INSERT INTO merchants (merchant_code, subscription_list_uuid, name, address, phone_number, email)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [merchantCode, subscription_list_uuid, name, address || null, phone_number || null, email || null]
    );

    return res.status(201).json({ message: "Merchant berhasil dibuat.", merchant_code: merchantCode });
  } catch (error) {
    console.error("Create merchant error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function updateMerchant(req, res) {
  try {
    const { id } = req.params;
    const { name, address, phone_number, email, is_active } = req.body;
    const [result] = await pool.query(
      `UPDATE merchants SET name = COALESCE(?, name), address = COALESCE(?, address),
       phone_number = COALESCE(?, phone_number), email = COALESCE(?, email),
       is_active = COALESCE(?, is_active) WHERE merchant_uuid = ?`,
      [name, address, phone_number, email, is_active, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Merchant tidak ditemukan." });
    }
    return res.json({ message: "Merchant berhasil diperbarui." });
  } catch (error) {
    console.error("Update merchant error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// CATEGORIES
// ======================

async function createCategory(req, res) {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: "Nama kategori wajib diisi." });

    const code = generateCode("CAT");
    await pool.query(
      `INSERT INTO service_category (service_category_code, name) VALUES (?, ?)`,
      [code, name]
    );
    return res.status(201).json({ message: "Kategori berhasil ditambahkan." });
  } catch (error) {
    console.error("Create category error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function updateCategory(req, res) {
  try {
    const { id } = req.params;
    const { name } = req.body;
    const [result] = await pool.query(
      "UPDATE service_category SET name = COALESCE(?, name) WHERE service_category_uuid = ?",
      [name, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Kategori tidak ditemukan." });
    }
    return res.json({ message: "Kategori berhasil diperbarui." });
  } catch (error) {
    console.error("Update category error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function deleteCategory(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query(
      "DELETE FROM service_category WHERE service_category_uuid = ?",
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Kategori tidak ditemukan." });
    }
    return res.json({ message: "Kategori berhasil dihapus." });
  } catch (error) {
    // Kategori yang masih dipakai layanan aktif akan ditolak DB (FK constraint)
    if (error.code === "ER_ROW_IS_REFERENCED_2" || error.code === "ER_ROW_IS_REFERENCED") {
      return res.status(409).json({ message: "Kategori masih dipakai layanan aktif, tidak bisa dihapus." });
    }
    console.error("Delete category error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// SUBSCRIPTION PACKAGES
// ======================

async function getPackages(req, res) {
  try {
    const [rows] = await pool.query("SELECT * FROM packages ORDER BY price ASC");
    return res.json({ data: rows });
  } catch (error) {
    console.error("Get packages error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function createPackage(req, res) {
  try {
    const { name, description, price, duration } = req.body;
    if (!name || !price || !duration) {
      return res.status(400).json({ message: "Nama, harga, dan durasi (hari) wajib diisi." });
    }
    const code = generateCode("PKG");
    await pool.query(
      `INSERT INTO packages (package_code, name, description, price, duration)
       VALUES (?, ?, ?, ?, ?)`,
      [code, name, description || null, price, duration]
    );
    return res.status(201).json({ message: "Paket berhasil ditambahkan." });
  } catch (error) {
    console.error("Create package error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function updatePackage(req, res) {
  try {
    const { id } = req.params;
    const { name, description, price, duration, is_active } = req.body;
    const [result] = await pool.query(
      `UPDATE packages SET name = COALESCE(?, name), description = COALESCE(?, description),
       price = COALESCE(?, price), duration = COALESCE(?, duration), is_active = COALESCE(?, is_active)
       WHERE package_uuid = ?`,
      [name, description, price, duration, is_active, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Paket tidak ditemukan." });
    }
    return res.json({ message: "Paket berhasil diperbarui." });
  } catch (error) {
    console.error("Update package error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// SUBSCRIPTIONS — assign paket ke owner
// ======================

async function getSubscriptions(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT sl.*, o.name AS owner_name, p.name AS package_name
       FROM subscription_list sl
       JOIN owner o ON sl.owner_uuid = o.owner_uuid
       JOIN packages p ON sl.package_uuid = p.package_uuid
       ORDER BY sl.created_at DESC`
    );
    return res.json({ data: rows });
  } catch (error) {
    console.error("Get subscriptions error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function createSubscription(req, res) {
  try {
    const { owner_uuid, package_uuid } = req.body;
    if (!owner_uuid || !package_uuid) {
      return res.status(400).json({ message: "Owner dan paket wajib dipilih." });
    }

    const [pkgRows] = await pool.query("SELECT * FROM packages WHERE package_uuid = ?", [package_uuid]);
    if (pkgRows.length === 0) {
      return res.status(404).json({ message: "Paket tidak ditemukan." });
    }
    const pkg = pkgRows[0];

    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + pkg.duration * 24 * 60 * 60 * 1000);

    await pool.query(
      `INSERT INTO subscription_list (package_uuid, owner_uuid, status, start_date, end_date)
       VALUES (?, ?, 'active', ?, ?)`,
      [package_uuid, owner_uuid, startDate, endDate]
    );

    return res.status(201).json({ message: "Langganan berhasil diaktifkan untuk owner ini." });
  } catch (error) {
    console.error("Create subscription error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// MERCHANT-SCOPED RESERVATIONS (dipakai Admin Merchant lihat reservasi
// merchant-nya sendiri; Super Admin bisa juga lewat query ?merchant_uuid=)
// ======================

async function getMerchantReservations(req, res) {
  try {
    const { status } = req.query;

    let merchantUuid;
    if (req.staff.admin_type === "merchant_admin") {
      merchantUuid = req.staff.merchant_uuid;
    } else {
      merchantUuid = req.query.merchant_uuid;
      if (!merchantUuid) {
        return res.status(400).json({ message: "merchant_uuid wajib diisi lewat query param." });
      }
    }

    let query = `
      SELECT DISTINCT rh.reserv_h_uuid, rh.reserv_h_code, rh.customer_name, rh.phone_number,
             rh.email, rh.total_amount, rh.status, rh.created_at,
             rp.status AS payment_status, rp.method AS payment_method
      FROM reserv_h rh
      JOIN reserv_d rd ON rd.reserv_h_uuid = rh.reserv_h_uuid
      JOIN services s ON rd.service_uuid = s.service_uuid
      LEFT JOIN reserv_payment rp ON rp.reserv_h_uuid = rh.reserv_h_uuid
      WHERE s.merchant_uuid = ?
    `;
    const params = [merchantUuid];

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
              rd.start_reserv_date, rd.end_reserv_date, s.name AS service_name
       FROM reserv_d rd
       JOIN services s ON rd.service_uuid = s.service_uuid
       WHERE rd.reserv_h_uuid IN (?) AND s.merchant_uuid = ?`,
      [reservHUuids, merchantUuid]
    );

    const data = headers.map((h) => ({
      ...h,
      items: details.filter((d) => d.reserv_h_uuid === h.reserv_h_uuid),
    }));

    return res.json({ data });
  } catch (error) {
    console.error("Get merchant reservations error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// PATCH /api/admin/merchant/reservations/:id/status  body: { status }
async function updateMerchantReservationStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const allowed = ["confirmed", "cancelled", "completed"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: "Status tidak valid." });
    }

    let merchantUuid;
    if (req.staff.admin_type === "merchant_admin") {
      merchantUuid = req.staff.merchant_uuid;
    } else {
      merchantUuid = req.body.merchant_uuid;
      if (!merchantUuid) {
        return res.status(400).json({ message: "merchant_uuid wajib diisi di body." });
      }
    }

    // Pastikan reservasi ini benar-benar berisi minimal 1 layanan milik merchant ini.
    const [check] = await pool.query(
      `SELECT rh.reserv_h_uuid, rh.reserv_h_code, rh.customer_uuid, rh.status AS current_status,
              m.name AS merchant_name, rp.method AS payment_method
       FROM reserv_h rh
       JOIN reserv_d rd ON rd.reserv_h_uuid = rh.reserv_h_uuid
       JOIN services s ON rd.service_uuid = s.service_uuid
       JOIN merchants m ON s.merchant_uuid = m.merchant_uuid
       LEFT JOIN reserv_payment rp ON rp.reserv_h_uuid = rh.reserv_h_uuid
       WHERE rh.reserv_h_uuid = ? AND s.merchant_uuid = ?
       LIMIT 1`,
      [id, merchantUuid]
    );
    if (check.length === 0) {
      return res.status(404).json({ message: "Reservasi tidak ditemukan atau bukan milik merchant kamu." });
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
    console.error("Update merchant reservation status error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// Ambil merchant_uuid yang berlaku untuk request ini: kalau Admin Merchant,
// paksa pakai miliknya sendiri; kalau Super Admin, wajib dikirim manual.
function resolveMerchantUuid(req, bodyOrQuery) {
  if (req.staff.admin_type === "merchant_admin") return req.staff.merchant_uuid;
  return bodyOrQuery.merchant_uuid || null;
}

// ======================
// STATUS SLOT PER HARI (tersedia / berlangsung / selesai / terisi / libur)
// Dipakai Admin Merchant buat lihat kalender operasional hari ini/tanggal
// tertentu, beda dari "Jam Operasional" yang cuma nampilin template mingguan.
// ======================

function toDateTime(date, time) {
  return new Date(`${date}T${time.length === 5 ? time + ":00" : time}`);
}
function formatTime(d) {
  return d.toTimeString().slice(0, 5);
}

async function getMerchantSlotStatus(req, res) {
  try {
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({ message: "date wajib diisi (YYYY-MM-DD)." });
    }
    const merchantUuid = resolveMerchantUuid(req, req.query);
    if (!merchantUuid) {
      return res.status(400).json({ message: "merchant_uuid wajib diisi lewat query param." });
    }

    const [services] = await pool.query(
      `SELECT service_uuid, name, service_category_uuid FROM services WHERE merchant_uuid = ? AND status = 'active'`,
      [merchantUuid]
    );
    if (services.length === 0) return res.json({ data: [] });

    const dayOfWeek = new Date(`${date}T00:00:00`).getDay();
    const now = new Date();

    const result = [];

    for (const service of services) {
      const [specialRows] = await pool.query(
        `SELECT * FROM special_schedule
         WHERE merchant_uuid = ? AND service_category_uuid = ? AND specific_date = ? AND is_active = TRUE`,
        [merchantUuid, service.service_category_uuid, date]
      );
      const masterSlots =
        specialRows.length > 0
          ? specialRows
          : (
              await pool.query(
                `SELECT * FROM master_slot_time
                 WHERE merchant_uuid = ? AND service_category_uuid = ? AND day_of_week = ? AND is_active = TRUE`,
                [merchantUuid, service.service_category_uuid, dayOfWeek]
              )
            )[0];

      if (masterSlots.length === 0) {
        result.push({ service_uuid: service.service_uuid, service_name: service.name, slots: [] });
        continue;
      }

      const [existing] = await pool.query(
        `SELECT rd.start_reserv_date, rd.end_reserv_date, rh.customer_name FROM reserv_d rd
         JOIN reserv_h rh ON rd.reserv_h_uuid = rh.reserv_h_uuid
         WHERE rd.service_uuid = ? AND DATE(rd.start_reserv_date) = ? AND rh.status != 'cancelled'`,
        [service.service_uuid, date]
      );
      const [blackouts] = await pool.query(
        `SELECT start_date, end_date FROM blackouts
         WHERE (service_uuid = ? OR merchant_uuid = ?) AND DATE(start_date) <= ? AND DATE(end_date) >= ?`,
        [service.service_uuid, merchantUuid, date, date]
      );

      const slots = [];
      for (const ms of masterSlots) {
        let cursor = toDateTime(date, ms.start_time);
        const end = toDateTime(date, ms.end_time);

        while (cursor < end) {
          const slotEnd = new Date(cursor.getTime() + ms.slot_duration_minutes * 60000);
          if (slotEnd > end) break;

          const booking = existing.find(
            (r) => new Date(r.start_reserv_date) < slotEnd && new Date(r.end_reserv_date) > cursor
          );
          const isBlackout = blackouts.some(
            (b) => new Date(b.start_date) < slotEnd && new Date(b.end_date) > cursor
          );

          // Urutan pengecekan penting: libur > selesai (waktu sudah lewat) >
          // berlangsung (waktu sekarang ada di rentang ini) > terisi (dibooking,
          // tapi belum waktunya) > tersedia (kosong & belum lewat).
          let status;
          if (isBlackout) status = "libur";
          else if (now >= slotEnd) status = "selesai";
          else if (now >= cursor && now < slotEnd) status = "berlangsung";
          else if (booking) status = "terisi";
          else status = "tersedia";

          slots.push({
            start_time: formatTime(cursor),
            end_time: formatTime(slotEnd),
            status,
            customer_name: booking ? booking.customer_name : null,
          });

          cursor = slotEnd;
        }
      }

      result.push({ service_uuid: service.service_uuid, service_name: service.name, slots });
    }

    return res.json({ data: result });
  } catch (error) {
    console.error("Get merchant slot status error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// JAM OPERASIONAL (master_slot_time)
// ======================

async function getMerchantSlotTemplates(req, res) {
  try {
    const merchantUuid = resolveMerchantUuid(req, req.query);
    if (!merchantUuid) {
      return res.status(400).json({ message: "merchant_uuid wajib diisi lewat query param." });
    }
    const [rows] = await pool.query(
      `SELECT mst.*, sc.name AS category_name, m.name AS merchant_name
       FROM master_slot_time mst
       JOIN service_category sc ON mst.service_category_uuid = sc.service_category_uuid
       JOIN merchants m ON mst.merchant_uuid = m.merchant_uuid
       WHERE mst.merchant_uuid = ?
       ORDER BY mst.day_of_week ASC, mst.start_time ASC`,
      [merchantUuid]
    );
    return res.json({ data: rows });
  } catch (error) {
    console.error("Get merchant slot templates error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function createMerchantSlotTemplate(req, res) {
  try {
    const { service_category_uuid, day_of_week, start_time, end_time, slot_duration_minutes } = req.body;
    const merchantUuid = resolveMerchantUuid(req, req.body);
    if (!merchantUuid || !service_category_uuid || day_of_week === undefined || !start_time || !end_time) {
      return res.status(400).json({ message: "Field wajib belum lengkap." });
    }

    const code = generateCode("SLT");
    await pool.query(
      `INSERT INTO master_slot_time
        (master_slot_time_code, merchant_uuid, service_category_uuid, day_of_week, start_time, end_time, slot_duration_minutes, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [code, merchantUuid, service_category_uuid, day_of_week, start_time, end_time, slot_duration_minutes || 60]
    );

    return res.status(201).json({ message: "Jam operasional berhasil ditambahkan." });
  } catch (error) {
    console.error("Create merchant slot template error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function updateMerchantSlotTemplate(req, res) {
  try {
    const { id } = req.params;
    const { start_time, end_time, slot_duration_minutes, is_active } = req.body;
    const merchantUuid = resolveMerchantUuid(req, req.body);
    if (!merchantUuid) {
      return res.status(400).json({ message: "merchant_uuid wajib diisi." });
    }

    const [result] = await pool.query(
      `UPDATE master_slot_time
       SET start_time = COALESCE(?, start_time),
           end_time = COALESCE(?, end_time),
           slot_duration_minutes = COALESCE(?, slot_duration_minutes),
           is_active = COALESCE(?, is_active)
       WHERE master_slot_time_uuid = ? AND merchant_uuid = ?`,
      [start_time, end_time, slot_duration_minutes, is_active, id, merchantUuid]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Jam operasional tidak ditemukan atau bukan milik merchant kamu." });
    }
    return res.json({ message: "Jam operasional berhasil diperbarui." });
  } catch (error) {
    console.error("Update merchant slot template error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function deleteMerchantSlotTemplate(req, res) {
  try {
    const { id } = req.params;
    const merchantUuid = resolveMerchantUuid(req, req.query);
    if (!merchantUuid) {
      return res.status(400).json({ message: "merchant_uuid wajib diisi lewat query param." });
    }
    const [result] = await pool.query(
      `DELETE FROM master_slot_time WHERE master_slot_time_uuid = ? AND merchant_uuid = ?`,
      [id, merchantUuid]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Jam operasional tidak ditemukan atau bukan milik merchant kamu." });
    }
    return res.json({ message: "Jam operasional berhasil dihapus." });
  } catch (error) {
    console.error("Delete merchant slot template error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// JADWAL KHUSUS PER TANGGAL (special_schedule)
// ======================

async function getMerchantSpecialSchedules(req, res) {
  try {
    const merchantUuid = resolveMerchantUuid(req, req.query);
    if (!merchantUuid) {
      return res.status(400).json({ message: "merchant_uuid wajib diisi lewat query param." });
    }
    const [rows] = await pool.query(
      `SELECT ss.*, sc.name AS category_name, m.name AS merchant_name
       FROM special_schedule ss
       JOIN service_category sc ON ss.service_category_uuid = sc.service_category_uuid
       JOIN merchants m ON ss.merchant_uuid = m.merchant_uuid
       WHERE ss.merchant_uuid = ?
       ORDER BY ss.specific_date ASC`,
      [merchantUuid]
    );
    return res.json({ data: rows });
  } catch (error) {
    console.error("Get merchant special schedules error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function createMerchantSpecialSchedule(req, res) {
  try {
    const { service_category_uuid, specific_date, start_time, end_time, slot_duration_minutes, note } = req.body;
    const merchantUuid = resolveMerchantUuid(req, req.body);
    if (!merchantUuid || !service_category_uuid || !specific_date || !start_time || !end_time) {
      return res.status(400).json({ message: "Field wajib belum lengkap." });
    }

    const code = generateCode("SPC");
    await pool.query(
      `INSERT INTO special_schedule
        (special_schedule_code, merchant_uuid, service_category_uuid, specific_date, start_time, end_time, slot_duration_minutes, note, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [code, merchantUuid, service_category_uuid, specific_date, start_time, end_time, slot_duration_minutes || 60, note || null]
    );

    return res.status(201).json({ message: "Jadwal khusus berhasil ditambahkan." });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Sudah ada jadwal khusus di tanggal ini untuk layanan tersebut. Hapus dulu yang lama kalau mau ganti.",
      });
    }
    console.error("Create merchant special schedule error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function deleteMerchantSpecialSchedule(req, res) {
  try {
    const { id } = req.params;
    const merchantUuid = resolveMerchantUuid(req, req.query);
    if (!merchantUuid) {
      return res.status(400).json({ message: "merchant_uuid wajib diisi lewat query param." });
    }
    const [result] = await pool.query(
      `DELETE FROM special_schedule WHERE special_schedule_uuid = ? AND merchant_uuid = ?`,
      [id, merchantUuid]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Jadwal khusus tidak ditemukan atau bukan milik merchant kamu." });
    }
    return res.json({ message: "Jadwal khusus berhasil dihapus." });
  } catch (error) {
    console.error("Delete merchant special schedule error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// BLACKOUTS — tanggal/jam yang ditutup manual
// ======================

async function getMerchantBlackouts(req, res) {
  try {
    const merchantUuid = resolveMerchantUuid(req, req.query);
    if (!merchantUuid) {
      return res.status(400).json({ message: "merchant_uuid wajib diisi lewat query param." });
    }
    const [rows] = await pool.query(
      `SELECT b.*, m.name AS merchant_name, s.name AS service_name
       FROM blackouts b
       JOIN merchants m ON b.merchant_uuid = m.merchant_uuid
       LEFT JOIN services s ON b.service_uuid = s.service_uuid
       WHERE b.merchant_uuid = ?
       ORDER BY b.start_date DESC`,
      [merchantUuid]
    );
    return res.json({ data: rows });
  } catch (error) {
    console.error("Get merchant blackouts error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function createMerchantBlackout(req, res) {
  try {
    const { service_uuid, title, start_date, end_date, is_full_day } = req.body;
    const merchantUuid = resolveMerchantUuid(req, req.body);
    if (!merchantUuid || !title || !start_date || !end_date) {
      return res.status(400).json({ message: "Field wajib belum lengkap." });
    }

    await pool.query(
      `INSERT INTO blackouts (service_uuid, merchant_uuid, title, start_date, end_date, is_full_day)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [service_uuid || null, merchantUuid, title, start_date, end_date, !!is_full_day]
    );

    return res.status(201).json({ message: "Jadwal libur/blackout berhasil ditambahkan." });
  } catch (error) {
    console.error("Create merchant blackout error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function deleteMerchantBlackout(req, res) {
  try {
    const { id } = req.params;
    const merchantUuid = resolveMerchantUuid(req, req.query);
    if (!merchantUuid) {
      return res.status(400).json({ message: "merchant_uuid wajib diisi lewat query param." });
    }
    const [result] = await pool.query(
      `DELETE FROM blackouts WHERE blackout_uuid = ? AND merchant_uuid = ?`,
      [id, merchantUuid]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Data tidak ditemukan atau bukan milik merchant kamu." });
    }
    return res.json({ message: "Jadwal libur/blackout berhasil dihapus." });
  } catch (error) {
    console.error("Delete merchant blackout error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// GLOBAL RESERVATIONS & COMMISSION REPORT
// ======================

async function getAllReservations(req, res) {
  try {
    const { status } = req.query;
    let query = `
      SELECT rh.reserv_h_uuid, rh.reserv_h_code, rh.customer_name, rh.phone_number, rh.email,
             rh.total_amount, rh.status, rh.created_at,
             rp.status AS payment_status, rp.method AS payment_method,
             rp.commission_amount, rp.owner_payout_amount
      FROM reserv_h rh
      LEFT JOIN reserv_payment rp ON rp.reserv_h_uuid = rh.reserv_h_uuid
    `;
    const params = [];
    if (status) {
      query += " WHERE rh.status = ?";
      params.push(status);
    }
    query += " ORDER BY rh.created_at DESC LIMIT 200";

    const [rows] = await pool.query(query, params);
    return res.json({ data: rows });
  } catch (error) {
    console.error("Get all reservations error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

async function getCommissionReport(req, res) {
  try {
    const [[overall]] = await pool.query(
      `SELECT COUNT(*) AS total_transactions,
              COALESCE(SUM(total_amount), 0) AS total_revenue,
              COALESCE(SUM(commission_amount), 0) AS total_commission,
              COALESCE(SUM(owner_payout_amount), 0) AS total_payout
       FROM reserv_payment WHERE status = 'paid'`
    );

    const [byMerchant] = await pool.query(
      `SELECT m.merchant_uuid, m.name AS merchant_name,
              COUNT(*) AS total_transactions,
              COALESCE(SUM(rp.total_amount), 0) AS total_revenue,
              COALESCE(SUM(rp.commission_amount), 0) AS total_commission
       FROM reserv_payment rp
       JOIN reserv_h rh ON rp.reserv_h_uuid = rh.reserv_h_uuid
       JOIN reserv_d rd ON rd.reserv_h_uuid = rh.reserv_h_uuid
       JOIN services s ON rd.service_uuid = s.service_uuid
       JOIN merchants m ON s.merchant_uuid = m.merchant_uuid
       WHERE rp.status = 'paid'
       GROUP BY m.merchant_uuid, m.name
       ORDER BY total_revenue DESC`
    );

    return res.json({ data: { overall, by_merchant: byMerchant } });
  } catch (error) {
    console.error("Get commission report error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

module.exports = {
  getAdmins,
  createAdminMerchant,
  updateAdminStatus,
  getMerchantReservations,
  updateMerchantReservationStatus,
  getMerchantSlotStatus,
  getMerchantSlotTemplates,
  createMerchantSlotTemplate,
  updateMerchantSlotTemplate,
  deleteMerchantSlotTemplate,
  getMerchantSpecialSchedules,
  createMerchantSpecialSchedule,
  deleteMerchantSpecialSchedule,
  getMerchantBlackouts,
  createMerchantBlackout,
  deleteMerchantBlackout,
  getOwners,
  createOwner,
  updateOwnerStatus,
  getMerchants,
  createMerchant,
  updateMerchant,
  createCategory,
  updateCategory,
  deleteCategory,
  getPackages,
  createPackage,
  updatePackage,
  getSubscriptions,
  createSubscription,
  getAllReservations,
  getCommissionReport,
};