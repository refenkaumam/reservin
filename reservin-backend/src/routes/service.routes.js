const express = require("express");
const router = express.Router();
const {
  getAllServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
} = require("../controllers/service.controller");
const { verifyStaffToken, requireRole } = require("../middleware/auth.middleware");

// Publik: siapa saja bisa lihat daftar layanan (untuk halaman booking)
router.get("/", getAllServices);
router.get("/:id", getServiceById);

// Khusus admin (dulu memakai token customer biasa — celah keamanan, sudah diperbaiki)
router.post("/", verifyStaffToken, requireRole("admin"), createService);
router.put("/:id", verifyStaffToken, requireRole("admin"), updateService);
router.delete("/:id", verifyStaffToken, requireRole("admin"), deleteService);

module.exports = router;
