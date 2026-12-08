const pool = require("../config/db");

// GET /api/notifications/my -- daftar notifikasi customer yang login,
// terbaru duluan. Sekalian hitung berapa yang belum dibaca (unread_count)
// buat badge di ikon lonceng.
async function getMyNotifications(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT notification_uuid, reserv_h_uuid, title, message, is_read, created_at
       FROM notifications
       WHERE customer_uuid = ?
       ORDER BY created_at DESC
       LIMIT 30`,
      [req.customer.customer_uuid]
    );

    const [[{ unread_count }]] = await pool.query(
      `SELECT COUNT(*) AS unread_count FROM notifications WHERE customer_uuid = ? AND is_read = FALSE`,
      [req.customer.customer_uuid]
    );

    return res.json({ data: rows, unread_count });
  } catch (error) {
    console.error("Get my notifications error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// PATCH /api/notifications/:id/read -- tandai 1 notifikasi sudah dibaca
async function markNotificationRead(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query(
      `UPDATE notifications SET is_read = TRUE WHERE notification_uuid = ? AND customer_uuid = ?`,
      [id, req.customer.customer_uuid]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Notifikasi tidak ditemukan." });
    }
    return res.json({ message: "Ditandai sudah dibaca." });
  } catch (error) {
    console.error("Mark notification read error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// PATCH /api/notifications/read-all -- tandai SEMUA notifikasi customer ini sudah dibaca
async function markAllNotificationsRead(req, res) {
  try {
    await pool.query(`UPDATE notifications SET is_read = TRUE WHERE customer_uuid = ? AND is_read = FALSE`, [
      req.customer.customer_uuid,
    ]);
    return res.json({ message: "Semua notifikasi ditandai sudah dibaca." });
  } catch (error) {
    console.error("Mark all notifications read error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

module.exports = { getMyNotifications, markNotificationRead, markAllNotificationsRead };