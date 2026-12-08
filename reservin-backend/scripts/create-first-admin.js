// ======================================================================
// Bootstrap: bikin akun admin pertama.
//
// Kenapa perlu script ini: dashboard Admin dilindungi login, tapi kalau
// belum ada admin sama sekali, ya tidak ada yang bisa login buat bikin
// admin lain lewat dashboard. Jadi admin PERTAMA dibuat langsung lewat
// script ini (dijalankan sekali di server/komputer kamu).
//
// Cara pakai (dari folder reservin-backend):
//   node scripts/create-first-admin.js "Nama Admin" admin@reservin.demo password123
//
// Setelah punya 1 admin, buat admin/owner tambahan lewat dashboard saja.
// ======================================================================

require("dotenv").config();
const bcrypt = require("bcrypt");
const pool = require("../src/config/db");

function generateCode(prefix) {
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}-${random}`;
}

async function main() {
  const [name, email, password] = process.argv.slice(2);

  if (!name || !email || !password) {
    console.error("Pemakaian: node scripts/create-first-admin.js \"Nama Admin\" email@domain.com password");
    process.exit(1);
  }

  const [existing] = await pool.query("SELECT admin_uuid FROM admin WHERE email = ?", [email]);
  if (existing.length > 0) {
    console.error(`Email ${email} sudah terdaftar sebagai admin.`);
    process.exit(1);
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const adminCode = generateCode("ADM");

  await pool.query(
    `INSERT INTO admin (admin_code, name, phone_number, email, password, position)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [adminCode, name, "-", email, hashedPassword, "Super Admin"]
  );

  console.log(`Admin berhasil dibuat: ${email} (kode: ${adminCode})`);
  console.log("Silakan login lewat /staff/login di frontend.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Gagal membuat admin:", err.message);
  process.exit(1);
});
