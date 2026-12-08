const express = require("express");
const router = express.Router();
const {
  register,
  login,
  logout,
  staffLogin,
  unifiedLogin,
  changeStaffPassword,
  forgotPassword,
  resetPassword,
} = require("../controllers/auth.controller");
const { verifyToken, verifyStaffToken } = require("../middleware/auth.middleware");

router.post("/register", register);
router.post("/login", login);
router.post("/staff-login", staffLogin);
router.post("/unified-login", unifiedLogin);
router.post("/logout", verifyToken, logout);
router.patch("/staff-password", verifyStaffToken, changeStaffPassword);

// Lupa password -- berlaku untuk semua role (customer, owner, admin),
// makanya tidak butuh verifyToken/verifyStaffToken (justru dipakai
// SEBELUM bisa login).
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

module.exports = router;