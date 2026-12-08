const express = require("express");
const router = express.Router();
const {
  getMyMerchants,
  getDashboardSummary,
  getMyServices,
  createMyService,
  updateServicePrice,
  updateServiceStatus,
  getMyOrders,
  updateOrderStatus,
  getSlotTemplates,
  createSlotTemplate,
  updateSlotTemplate,
  deleteSlotTemplate,
  getSpecialSchedules,
  createSpecialSchedule,
  deleteSpecialSchedule,
  getBlackouts,
  createBlackout,
  deleteBlackout,
} = require("../controllers/owner.controller");
const { verifyStaffToken, requireRole } = require("../middleware/auth.middleware");

// Semua route di sini khusus role "owner"
router.use(verifyStaffToken, requireRole("owner"));

router.get("/summary", getDashboardSummary);
router.get("/merchants", getMyMerchants);

router.get("/services", getMyServices);
router.post("/services", createMyService);
router.put("/services/:id/price", updateServicePrice);
router.put("/services/:id/status", updateServiceStatus);

router.get("/reservations", getMyOrders);
router.patch("/reservations/:id/status", updateOrderStatus);

router.get("/slot-templates", getSlotTemplates);
router.post("/slot-templates", createSlotTemplate);
router.put("/slot-templates/:id", updateSlotTemplate);
router.delete("/slot-templates/:id", deleteSlotTemplate);

router.get("/special-schedules", getSpecialSchedules);
router.post("/special-schedules", createSpecialSchedule);
router.delete("/special-schedules/:id", deleteSpecialSchedule);

router.get("/blackouts", getBlackouts);
router.post("/blackouts", createBlackout);
router.delete("/blackouts/:id", deleteBlackout);

module.exports = router;
