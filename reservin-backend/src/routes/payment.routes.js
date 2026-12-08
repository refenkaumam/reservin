const express = require("express");
const router = express.Router();
const { handleWebhook, getPaymentStatus } = require("../controllers/payment.controller");

// Dipanggil server-to-server oleh Midtrans. JANGAN pasang verifyToken di sini,
// karena yang memanggil bukan customer yang login, tapi server Midtrans.
router.post("/webhook", handleWebhook);

// Dipanggil frontend untuk cek status pembayaran terbaru
router.get("/:reserv_h_code/status", getPaymentStatus);

module.exports = router;
