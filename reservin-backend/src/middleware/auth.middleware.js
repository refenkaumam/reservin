const jwt = require("jsonwebtoken");
const pool = require("../config/db");

// Middleware ini dipasang di route yang butuh login.
// Alurnya: ambil token dari header -> cek apakah di-blacklist (invalid_token)
// -> kalau tidak, verifikasi tanda tangan JWT -> lanjut ke controller.
async function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({ message: "Token tidak ditemukan. Silakan login." });
    }

    const [blacklisted] = await pool.query(
      "SELECT token FROM invalid_token WHERE token = ?",
      [token]
    );
    if (blacklisted.length > 0) {
      return res.status(401).json({ message: "Sesi sudah berakhir. Silakan login ulang." });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (err) {
        return res.status(403).json({ message: "Token tidak valid atau kedaluwarsa." });
      }
      req.customer = decoded;
      next();
    });
  } catch (error) {
    console.error("Auth middleware error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

module.exports = { verifyToken };

// ==========================================================
// STAFF AUTH (Owner & Admin) — terpisah dari customer.
// Token staff punya klaim { role: 'owner'|'admin', ...uuid, email }.
// ==========================================================

// Verifikasi token staff (owner/admin). Hasil decode disimpan di req.staff.
async function verifyStaffToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({ message: "Token tidak ditemukan. Silakan login." });
    }

    const [blacklisted] = await pool.query(
      "SELECT token FROM invalid_token WHERE token = ?",
      [token]
    );
    if (blacklisted.length > 0) {
      return res.status(401).json({ message: "Sesi sudah berakhir. Silakan login ulang." });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (err || !decoded.role || !["owner", "admin"].includes(decoded.role)) {
        return res.status(403).json({ message: "Token tidak valid atau kedaluwarsa." });
      }
      req.staff = decoded;
      next();
    });
  } catch (error) {
    console.error("Staff auth middleware error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// Pembatas role, dipakai setelah verifyStaffToken.
// requireRole('admin') atau requireRole('owner', 'admin')
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.staff || !roles.includes(req.staff.role)) {
      return res.status(403).json({ message: "Kamu tidak punya akses ke halaman ini." });
    }
    next();
  };
}

// Pembatas admin_type, dipakai SETELAH requireRole('admin').
// Token admin sekarang bawa klaim admin_type: 'super_admin' | 'merchant_admin'.
// requireAdminType('super_admin') -> cuma Super Admin yang boleh lewat.
// requireAdminType('super_admin', 'merchant_admin') -> keduanya boleh
// (controller di baliknya yang wajib filter data merchant_admin ke merchant_uuid miliknya).
function requireAdminType(...types) {
  return (req, res, next) => {
    if (!req.staff || !types.includes(req.staff.admin_type)) {
      return res.status(403).json({ message: "Kamu tidak punya akses ke halaman ini." });
    }
    next();
  };
}

module.exports.verifyStaffToken = verifyStaffToken;
module.exports.requireRole = requireRole;
module.exports.requireAdminType = requireAdminType;