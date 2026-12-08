const crypto = require("crypto");
const pool = require("../config/db");
const { createNotification } = require("../utils/notification");

// ======================
// POST /api/payments/webhook
// ======================
// URL ini didaftarkan di dashboard Midtrans (Settings > Configuration >
// Payment Notification URL). Midtrans yang akan memanggil endpoint ini
// dari server mereka setiap kali status pembayaran berubah -- BUKAN
// dipanggil oleh frontend. Karena itu endpoint ini tidak pakai verifyToken.
//
// PENTING: selalu verifikasi signature_key supaya tidak ada orang lain
// yang bisa kirim notifikasi palsu "sudah bayar".
async function handleWebhook(req, res) {
  try {
    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
      payment_type,
    } = req.body;

    if (!order_id || !status_code || !gross_amount || !signature_key) {
      return res.status(400).json({ message: "Payload notifikasi tidak lengkap." });
    }

    const expectedSignature = crypto
      .createHash("sha512")
      .update(order_id + status_code + gross_amount + process.env.MIDTRANS_SERVER_KEY)
      .digest("hex");

    if (expectedSignature !== signature_key) {
      console.error("Webhook ditolak: signature tidak cocok untuk order_id", order_id);
      return res.status(403).json({ message: "Signature tidak valid." });
    }

    const [rows] = await pool.query(
      `SELECT rp.*, rh.reserv_h_uuid, rh.reserv_h_code, rh.customer_uuid, rh.status AS reserv_status,
              m.name AS merchant_name
       FROM reserv_payment rp
       JOIN reserv_h rh ON rp.reserv_h_uuid = rh.reserv_h_uuid
       LEFT JOIN reserv_d rd ON rd.reserv_h_uuid = rh.reserv_h_uuid
       LEFT JOIN services s ON rd.service_uuid = s.service_uuid
       LEFT JOIN merchants m ON s.merchant_uuid = m.merchant_uuid
       WHERE rh.reserv_h_code = ?
       LIMIT 1`,
      [order_id]
    );

    if (rows.length === 0) {
      console.error("Webhook: reservasi tidak ditemukan untuk order_id", order_id);
      return res.status(404).json({ message: "Reservasi tidak ditemukan." });
    }

    const payment = rows[0];

    // Idempotensi: Midtrans bisa kirim notifikasi lebih dari sekali untuk
    // event yang sama. Kalau sudah "paid", jangan diproses ulang.
    if (payment.status === "paid") {
      return res.status(200).json({ message: "Notifikasi ini sudah pernah diproses." });
    }

    let newPaymentStatus = payment.status;
    let newReservStatus = payment.reserv_status;

    if (transaction_status === "capture") {
      const accepted = fraud_status === "accept";
      newPaymentStatus = accepted ? "paid" : "failed";
      newReservStatus = accepted ? "confirmed" : "cancelled";
    } else if (transaction_status === "settlement") {
      newPaymentStatus = "paid";
      newReservStatus = "confirmed";
    } else if (["deny", "cancel", "expire"].includes(transaction_status)) {
      newPaymentStatus = transaction_status === "expire" ? "expired" : "failed";
      newReservStatus = "cancelled";
    } else if (transaction_status === "pending") {
      newPaymentStatus = "pending";
    }

    await pool.query(
      `UPDATE reserv_payment SET status = ?, method = ? WHERE payment_uuid = ?`,
      [newPaymentStatus, payment_type || payment.method, payment.payment_uuid]
    );

    await pool.query(`UPDATE reserv_h SET status = ? WHERE reserv_h_uuid = ?`, [
      newReservStatus,
      payment.reserv_h_uuid,
    ]);

    // Kirim notifikasi in-app ke customer sesuai hasil pembayaran.
    if (newReservStatus === "confirmed" && payment.reserv_status !== "confirmed") {
      await createNotification({
        customerUuid: payment.customer_uuid,
        reservHUuid: payment.reserv_h_uuid,
        title: "Pembayaran Berhasil",
        message: `Pembayaran untuk reservasi ${payment.reserv_h_code} di ${payment.merchant_name || "merchant"} berhasil. Reservasi kamu sudah dikonfirmasi!`,
      });
    } else if (newReservStatus === "cancelled" && payment.reserv_status !== "cancelled") {
      await createNotification({
        customerUuid: payment.customer_uuid,
        reservHUuid: payment.reserv_h_uuid,
        title: "Pembayaran Gagal",
        message: `Pembayaran untuk reservasi ${payment.reserv_h_code} di ${payment.merchant_name || "merchant"} tidak berhasil atau kadaluarsa. Silakan booking ulang kalau masih ingin main.`,
      });
    }

    return res.status(200).json({ message: "Notifikasi diproses." });
  } catch (error) {
    console.error("Webhook error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// GET /api/payments/:reserv_h_code/status
// ======================
// Dipanggil frontend untuk cek status terbaru, misal setelah popup Snap ditutup.
async function getPaymentStatus(req, res) {
  try {
    const { reserv_h_code } = req.params;
    const [rows] = await pool.query(
      `SELECT rp.status AS payment_status, rh.status AS reserv_status, rp.total_amount
       FROM reserv_payment rp
       JOIN reserv_h rh ON rp.reserv_h_uuid = rh.reserv_h_uuid
       WHERE rh.reserv_h_code = ?`,
      [reserv_h_code]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Reservasi tidak ditemukan." });
    }

    return res.json({ data: rows[0] });
  } catch (error) {
    console.error("Get payment status error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

module.exports = { handleWebhook, getPaymentStatus };