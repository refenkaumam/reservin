const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const pool = require("../config/db");
const { sendPasswordResetEmail } = require("../utils/mailer");

// Fungsi kecil untuk generate kode unik sederhana, misal: CUST-A1B2C3
function generateCode(prefix) {
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}-${random}`;
}

// ======================
// REGISTER
// ======================
async function register(req, res) {
  try {
    const { name, phone_number, email, password, position } = req.body;

    if (!name || !phone_number || !email || !password) {
      return res.status(400).json({ message: "Semua field wajib diisi." });
    }

    // Cek apakah email sudah dipakai
    const [existing] = await pool.query(
      "SELECT customer_uuid FROM customer WHERE email = ?",
      [email]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: "Email sudah terdaftar." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const customerCode = generateCode("CUST");

    await pool.query(
      `INSERT INTO customer (customer_code, name, phone_number, email, password, position)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [customerCode, name, phone_number, email, hashedPassword, position || "customer"]
    );

    return res.status(201).json({ message: "Registrasi berhasil. Silakan login." });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// LOGIN
// ======================
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email dan password wajib diisi." });
    }

    const [rows] = await pool.query(
      "SELECT * FROM customer WHERE email = ? AND is_active = TRUE",
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: "Email atau password salah." });
    }

    const customer = rows[0];
    const isPasswordValid = await bcrypt.compare(password, customer.password);

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Email atau password salah." });
    }

    const token = jwt.sign(
      { customer_uuid: customer.customer_uuid, email: customer.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
    );

    return res.json({
      message: "Login berhasil.",
      token,
      customer: {
        customer_uuid: customer.customer_uuid,
        name: customer.name,
        email: customer.email,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// LOGOUT
// ======================
// Token yang logout dimasukkan ke tabel invalid_token (blacklist),
// jadi walau token itu belum expired, tetap ditolak kalau dipakai lagi.
async function logout(req, res) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      return res.status(400).json({ message: "Token tidak ditemukan." });
    }

    const decoded = jwt.decode(token);
    const expiresAt = decoded?.exp
      ? new Date(decoded.exp * 1000)
      : new Date(Date.now() + 24 * 60 * 60 * 1000);

    await pool.query(
      "INSERT INTO invalid_token (token, expires) VALUES (?, ?)",
      [token, expiresAt]
    );

    return res.json({ message: "Logout berhasil." });
  } catch (error) {
    console.error("Logout error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// STAFF LOGIN (Owner & Admin)
// ======================
// Satu endpoint untuk dua role. Alurnya: cek dulu ke tabel owner,
// kalau tidak ketemu baru cek ke tabel admin. Supaya pesan error tidak
// membocorkan role mana yang salah, pesan "Email atau password salah"
// dipakai sama untuk kedua kasus.
async function staffLogin(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email dan password wajib diisi." });
    }

    const [ownerRows] = await pool.query(
      "SELECT * FROM owner WHERE email = ? AND is_active = TRUE",
      [email]
    );

    let account = ownerRows[0];
    let role = "owner";

    if (!account) {
      const [adminRows] = await pool.query(
        "SELECT * FROM admin WHERE email = ? AND is_active = TRUE",
        [email]
      );
      account = adminRows[0];
      role = "admin";
    }

    if (!account) {
      return res.status(401).json({ message: "Email atau password salah." });
    }

    const isPasswordValid = await bcrypt.compare(password, account.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Email atau password salah." });
    }

    const uuidField = role === "owner" ? "owner_uuid" : "admin_uuid";

    // Admin punya sub-role: Super Admin (merchant_uuid kosong) atau
    // Admin Merchant (merchant_uuid terisi, cuma boleh urus merchant itu).
    const adminType =
      role === "admin" ? (account.merchant_uuid ? "merchant_admin" : "super_admin") : undefined;

    const tokenPayload = {
      role,
      [uuidField]: account[uuidField],
      email: account.email,
      name: account.name,
      ...(role === "admin" && { admin_type: adminType, merchant_uuid: account.merchant_uuid || null }),
    };

    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    });

    return res.json({
      message: "Login berhasil.",
      token,
      role,
      user: {
        [uuidField]: account[uuidField],
        name: account.name,
        email: account.email,
        position: account.position,
        ...(role === "admin" && { admin_type: adminType, merchant_uuid: account.merchant_uuid || null }),
      },
    });
  } catch (error) {
    console.error("Staff login error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// GANTI PASSWORD (Owner & Admin, dipakai setelah login)
// ======================
// Satu endpoint untuk kedua role, tabelnya beda (owner vs admin)
// tergantung req.staff.role dari token.
async function changeStaffPassword(req, res) {
  try {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password) {
      return res.status(400).json({ message: "Password lama dan baru wajib diisi." });
    }
    if (new_password.length < 6) {
      return res.status(400).json({ message: "Password baru minimal 6 karakter." });
    }

    const table = req.staff.role === "owner" ? "owner" : "admin";
    const uuidField = req.staff.role === "owner" ? "owner_uuid" : "admin_uuid";
    const uuid = req.staff[uuidField];

    const [rows] = await pool.query(`SELECT password FROM ${table} WHERE ${uuidField} = ?`, [uuid]);
    if (rows.length === 0) {
      return res.status(404).json({ message: "Akun tidak ditemukan." });
    }

    const isValid = await bcrypt.compare(current_password, rows[0].password);
    if (!isValid) {
      return res.status(401).json({ message: "Password lama salah." });
    }

    const hashed = await bcrypt.hash(new_password, 10);
    await pool.query(`UPDATE ${table} SET password = ? WHERE ${uuidField} = ?`, [hashed, uuid]);

    return res.json({ message: "Password berhasil diganti." });
  } catch (error) {
    console.error("Change staff password error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// LUPA PASSWORD -- LANGKAH 1: minta link reset dikirim ke email
// ======================
// Berlaku untuk SEMUA role (customer, owner, admin) -- dicek satu-satu
// ke 3 tabel, sampai ketemu. Selalu balas pesan sukses yang SAMA baik
// emailnya ketemu atau tidak, supaya orang luar tidak bisa "menebak"
// email siapa saja yang terdaftar di sistem (keamanan dasar).
async function forgotPassword(req, res) {
  const genericMessage =
    "Kalau email tersebut terdaftar, link reset password sudah kami kirim. Cek inbox (dan folder spam) kamu.";

  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email wajib diisi." });
    }

    let role = null;
    const [customerRows] = await pool.query("SELECT customer_uuid FROM customer WHERE email = ?", [email]);
    if (customerRows.length > 0) role = "customer";

    if (!role) {
      const [ownerRows] = await pool.query("SELECT owner_uuid FROM owner WHERE email = ?", [email]);
      if (ownerRows.length > 0) role = "owner";
    }

    if (!role) {
      const [adminRows] = await pool.query("SELECT admin_uuid FROM admin WHERE email = ?", [email]);
      if (adminRows.length > 0) role = "admin";
    }

    // Email tidak ketemu di mana pun -> tetap balas sukses (lihat komentar di atas)
    if (!role) {
      return res.json({ message: genericMessage });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 menit

    await pool.query(
      "INSERT INTO password_reset_tokens (token, email, role, expires_at) VALUES (?, ?, ?, ?)",
      [token, email, role, expiresAt]
    );

    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const resetUrl = `${frontendUrl}/reset-password?token=${token}`;

    try {
      await sendPasswordResetEmail(email, resetUrl);
    } catch (mailError) {
      // Gagal kirim email (misal SMTP belum dikonfigurasi) -- log di server,
      // tapi tetap balas sukses ke user supaya tidak membocorkan detail teknis.
      console.error("Gagal mengirim email reset password:", mailError.message);
    }

    return res.json({ message: genericMessage });
  } catch (error) {
    console.error("Forgot password error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// LUPA PASSWORD -- LANGKAH 2: submit password baru pakai token dari email
// ======================
async function resetPassword(req, res) {
  try {
    const { token, new_password } = req.body;
    if (!token || !new_password) {
      return res.status(400).json({ message: "Token dan password baru wajib diisi." });
    }
    if (new_password.length < 6) {
      return res.status(400).json({ message: "Password baru minimal 6 karakter." });
    }

    const [tokenRows] = await pool.query(
      "SELECT * FROM password_reset_tokens WHERE token = ? AND used = FALSE AND expires_at > NOW()",
      [token]
    );

    if (tokenRows.length === 0) {
      return res.status(400).json({
        message: "Link reset password sudah tidak berlaku. Silakan minta link baru.",
      });
    }

    const resetRequest = tokenRows[0];
    const table = resetRequest.role; // 'customer' | 'owner' | 'admin'

    if (!["customer", "owner", "admin"].includes(table)) {
      return res.status(400).json({ message: "Token tidak valid." });
    }

    const hashed = await bcrypt.hash(new_password, 10);

    await pool.query(`UPDATE ${table} SET password = ? WHERE email = ?`, [hashed, resetRequest.email]);
    await pool.query("UPDATE password_reset_tokens SET used = TRUE WHERE token = ?", [token]);

    return res.json({ message: "Password berhasil direset. Silakan login dengan password baru." });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

// ======================
// LOGIN GABUNGAN -- 1 form buat Customer, Owner, DAN Admin
// ======================
// Cari email ke 3 tabel (urutan: customer > owner > admin, sama seperti
// forgotPassword), balikin bentuk respons yang seragam supaya frontend
// tinggal 1 halaman Login.jsx untuk semua role.
async function unifiedLogin(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email dan password wajib diisi." });
    }

    const [customerRows] = await pool.query(
      "SELECT * FROM customer WHERE email = ? AND is_active = TRUE",
      [email]
    );

    if (customerRows.length > 0) {
      const customer = customerRows[0];
      const isValid = await bcrypt.compare(password, customer.password);
      if (!isValid) return res.status(401).json({ message: "Email atau password salah." });

      const token = jwt.sign(
        { customer_uuid: customer.customer_uuid, email: customer.email },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
      );

      return res.json({
        message: "Login berhasil.",
        role: "customer",
        token,
        user: { customer_uuid: customer.customer_uuid, name: customer.name, email: customer.email },
      });
    }

    const [ownerRows] = await pool.query(
      "SELECT * FROM owner WHERE email = ? AND is_active = TRUE",
      [email]
    );
    let account = ownerRows[0];
    let role = "owner";

    if (!account) {
      const [adminRows] = await pool.query(
        "SELECT * FROM admin WHERE email = ? AND is_active = TRUE",
        [email]
      );
      account = adminRows[0];
      role = "admin";
    }

    if (!account) {
      return res.status(401).json({ message: "Email atau password salah." });
    }

    const isValid = await bcrypt.compare(password, account.password);
    if (!isValid) return res.status(401).json({ message: "Email atau password salah." });

    const uuidField = role === "owner" ? "owner_uuid" : "admin_uuid";
    const adminType =
      role === "admin" ? (account.merchant_uuid ? "merchant_admin" : "super_admin") : undefined;

    const tokenPayload = {
      role,
      [uuidField]: account[uuidField],
      email: account.email,
      name: account.name,
      ...(role === "admin" && { admin_type: adminType, merchant_uuid: account.merchant_uuid || null }),
    };
    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    });

    return res.json({
      message: "Login berhasil.",
      role,
      token,
      user: {
        [uuidField]: account[uuidField],
        name: account.name,
        email: account.email,
        position: account.position,
        ...(role === "admin" && { admin_type: adminType, merchant_uuid: account.merchant_uuid || null }),
      },
    });
  } catch (error) {
    console.error("Unified login error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
}

module.exports = {
  register,
  login,
  logout,
  staffLogin,
  unifiedLogin,
  changeStaffPassword,
  forgotPassword,
  resetPassword,
};