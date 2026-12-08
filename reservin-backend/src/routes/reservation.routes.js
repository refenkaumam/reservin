const express = require("express");
const router = express.Router();
const { getAvailableSlots, createReservation, continuePayment, getMyReservations } = require("../controllers/reservation.controller");
const { verifyToken } = require("../middleware/auth.middleware");

// Publik: siapa saja bisa lihat jam kosong (untuk halaman booking)
router.get("/available-slots", getAvailableSlots);

// Butuh login: riwayat/checkout reservasi milik customer yang sedang login
router.get("/my", verifyToken, getMyReservations);

// Butuh login: bikin reservasi + generate snap_token pembayaran
router.post("/", verifyToken, createReservation);

// Butuh login: lanjutkan pembayaran yang masih pending
router.post("/:id/continue-payment", verifyToken, continuePayment);

module.exports = router;
