const express = require("express");
const router = express.Router();
const {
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
} = require("../controllers/admin.controller");
const { verifyStaffToken, requireRole, requireAdminType } = require("../middleware/auth.middleware");

// Semua route di file ini minimal butuh login sebagai role "admin"
// (baik Super Admin maupun Admin Merchant).
router.use(verifyStaffToken, requireRole("admin"));

// ------------------------------------------------------------
// MERCHANT-SCOPED — boleh diakses Super Admin ATAU Admin Merchant.
// Controller-nya sendiri yang membatasi Admin Merchant cuma lihat/ubah
// data merchant miliknya (lihat admin.controller.js).
// ------------------------------------------------------------
router.get("/merchant/reservations", getMerchantReservations);
router.patch("/merchant/reservations/:id/status", updateMerchantReservationStatus);
router.get("/merchant/slot-status", getMerchantSlotStatus);

router.get("/merchant/slot-templates", getMerchantSlotTemplates);
router.post("/merchant/slot-templates", createMerchantSlotTemplate);
router.put("/merchant/slot-templates/:id", updateMerchantSlotTemplate);
router.delete("/merchant/slot-templates/:id", deleteMerchantSlotTemplate);

router.get("/merchant/special-schedules", getMerchantSpecialSchedules);
router.post("/merchant/special-schedules", createMerchantSpecialSchedule);
router.delete("/merchant/special-schedules/:id", deleteMerchantSpecialSchedule);

router.get("/merchant/blackouts", getMerchantBlackouts);
router.post("/merchant/blackouts", createMerchantBlackout);
router.delete("/merchant/blackouts/:id", deleteMerchantBlackout);

// ------------------------------------------------------------
// Mulai sini: KHUSUS Super Admin (admin_type = "super_admin").
// Admin Merchant akan ditolak 403 kalau coba akses route di bawah ini.
// ------------------------------------------------------------
router.use(requireAdminType("super_admin"));

router.get("/admins", getAdmins);
router.post("/admins", createAdminMerchant);
router.patch("/admins/:id/status", updateAdminStatus);

router.get("/owners", getOwners);
router.post("/owners", createOwner);
router.patch("/owners/:id/status", updateOwnerStatus);

router.get("/merchants", getMerchants);
router.post("/merchants", createMerchant);
router.put("/merchants/:id", updateMerchant);

router.post("/categories", createCategory);
router.put("/categories/:id", updateCategory);
router.delete("/categories/:id", deleteCategory);

router.get("/packages", getPackages);
router.post("/packages", createPackage);
router.put("/packages/:id", updatePackage);

router.get("/subscriptions", getSubscriptions);
router.post("/subscriptions", createSubscription);

router.get("/reservations", getAllReservations);
router.get("/reports/commission", getCommissionReport);

module.exports = router;