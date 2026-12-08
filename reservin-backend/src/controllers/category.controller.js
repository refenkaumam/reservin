const pool = require("../config/db");

// GET /api/categories
async function getAllCategories(req, res) {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM service_category ORDER BY name ASC"
    );
    return res.json({ data: rows });
  } catch (error) {
    console.error("Get categories error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

module.exports = { getAllCategories };
