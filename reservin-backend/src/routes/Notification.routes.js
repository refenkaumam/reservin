const express = require("express");
const router = express.Router();
const {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} = require("../controllers/notification.controller");
const { verifyToken } = require("../middleware/auth.middleware");

// Semua route di sini butuh login sebagai customer.
router.use(verifyToken);

router.get("/my", getMyNotifications);
router.patch("/:id/read", markNotificationRead);
router.patch("/read-all", markAllNotificationsRead);

module.exports = router;