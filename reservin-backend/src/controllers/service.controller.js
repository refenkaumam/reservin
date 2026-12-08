const pool = require("../config/db");

function generateCode(prefix) {
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}-${random}`;
}

// GET /api/services  (bisa difilter ?merchant_uuid=...&service_category_uuid=...)
async function getAllServices(req, res) {
  try {
    const { merchant_uuid, service_category_uuid } = req.query;

    let query = `
      SELECT s.*, sc.name AS category_name, m.name AS merchant_name
      FROM services s
      JOIN service_category sc ON s.service_category_uuid = sc.service_category_uuid
      JOIN merchants m ON s.merchant_uuid = m.merchant_uuid
      WHERE s.status = 'active'
    `;
    const params = [];

    if (merchant_uuid) {
      query += " AND s.merchant_uuid = ?";
      params.push(merchant_uuid);
    }
    if (service_category_uuid) {
      query += " AND s.service_category_uuid = ?";
      params.push(service_category_uuid);
    }

    const [rows] = await pool.query(query, params);
    return res.json({ data: rows });
  } catch (error) {
    console.error("Get services error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// GET /api/services/:id
async function getServiceById(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      "SELECT * FROM services WHERE service_uuid = ?",
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Layanan tidak ditemukan." });
    }
    return res.json({ data: rows[0] });
  } catch (error) {
    console.error("Get service by id error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// POST /api/services  (dipakai oleh owner/admin untuk menambah lapangan baru)
async function createService(req, res) {
  try {
    const {
      service_category_uuid,
      name,
      type,
      capacity,
      price,
      price_type,
      description,
    } = req.body;

    // Admin Merchant cuma boleh bikin layanan untuk merchant-nya sendiri --
    // merchant_uuid dari body diabaikan dan dipaksa pakai punya token,
    // supaya dia tidak bisa titip layanan ke merchant lain.
    // Super Admin tetap wajib kirim merchant_uuid di body karena dia
    // mengelola semua merchant, bukan cuma satu.
    const merchant_uuid =
      req.staff.admin_type === "merchant_admin" ? req.staff.merchant_uuid : req.body.merchant_uuid;

    if (!service_category_uuid || !merchant_uuid || !name || !price || !price_type) {
      return res.status(400).json({ message: "Field wajib belum lengkap." });
    }

    const serviceCode = generateCode("SVC");

    const [result] = await pool.query(
      `INSERT INTO services
        (service_code, service_category_uuid, merchant_uuid, name, type, capacity, price, price_type, description, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
      [
        serviceCode,
        service_category_uuid,
        merchant_uuid,
        name,
        type || "lapangan",
        capacity || null,
        price,
        price_type,
        description || null,
      ]
    );

    return res.status(201).json({ message: "Layanan berhasil ditambahkan.", service_code: serviceCode });
  } catch (error) {
    console.error("Create service error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// Cek layanan ini milik merchant mana, dipakai update/delete supaya
// Admin Merchant tidak bisa utak-atik layanan merchant lain.
async function assertServiceOwnership(req, serviceId) {
  if (req.staff.admin_type !== "merchant_admin") return true; // Super Admin bebas akses semua
  const [rows] = await pool.query(
    "SELECT merchant_uuid FROM services WHERE service_uuid = ?",
    [serviceId]
  );
  if (rows.length === 0) return false;
  return rows[0].merchant_uuid === req.staff.merchant_uuid;
}

// PUT /api/services/:id
async function updateService(req, res) {
  try {
    const { id } = req.params;
    const { name, price, price_type, description, status } = req.body;

    const owned = await assertServiceOwnership(req, id);
    if (!owned) {
      return res.status(403).json({ message: "Layanan ini bukan milik merchant kamu." });
    }

    const [result] = await pool.query(
      `UPDATE services
       SET name = COALESCE(?, name),
           price = COALESCE(?, price),
           price_type = COALESCE(?, price_type),
           description = COALESCE(?, description),
           status = COALESCE(?, status)
       WHERE service_uuid = ?`,
      [name, price, price_type, description, status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Layanan tidak ditemukan." });
    }
    return res.json({ message: "Layanan berhasil diperbarui." });
  } catch (error) {
    console.error("Update service error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// DELETE /api/services/:id
async function deleteService(req, res) {
  try {
    const { id } = req.params;

    const owned = await assertServiceOwnership(req, id);
    if (!owned) {
      return res.status(403).json({ message: "Layanan ini bukan milik merchant kamu." });
    }

    const [result] = await pool.query(
      "DELETE FROM services WHERE service_uuid = ?",
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Layanan tidak ditemukan." });
    }
    return res.json({ message: "Layanan berhasil dihapus." });
  } catch (error) {
    console.error("Delete service error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

module.exports = {
  getAllServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
};