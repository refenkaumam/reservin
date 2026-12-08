const pool = require("../config/db");

// Dipanggil dari beberapa tempat (webhook pembayaran, update status
// reservasi oleh Owner/Admin Merchant) buat bikin notifikasi in-app
// buat customer. Kalau customer_uuid kosong (reservasi guest tanpa
// akun), otomatis di-skip -- tidak error, cuma tidak ada yang dikirimi.
async function createNotification({ customerUuid, reservHUuid, title, message }) {
  if (!customerUuid) return; // reservasi guest, tidak ada akun buat dikirimi notif

  try {
    await pool.query(
      `INSERT INTO notifications (customer_uuid, reserv_h_uuid, title, message)
       VALUES (?, ?, ?, ?)`,
      [customerUuid, reservHUuid || null, title, message]
    );
  } catch (error) {
    // Notifikasi itu pelengkap, bukan inti -- kalau gagal, jangan sampai
    // bikin proses utama (pembayaran/update status) ikut gagal juga.
    console.error("Gagal membuat notifikasi:", error.message);
  }
}

module.exports = { createNotification };