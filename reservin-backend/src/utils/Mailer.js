const nodemailer = require("nodemailer");

// Transporter dibuat dari kredensial SMTP di .env. Lihat .env.example untuk
// daftar variabel yang dibutuhkan (SMTP_HOST, SMTP_PORT, SMTP_USER, dst).
//
// Untuk TESTING (belum punya email SMTP asli): pakai Mailtrap.io (gratis,
// khusus buat nangkep email test tanpa benar-benar terkirim ke siapa pun)
// atau Gmail dengan "App Password" (bukan password akun biasa -- lihat
// myaccount.google.com/apppasswords).
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_PORT === "465",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

async function sendPasswordResetEmail(toEmail, resetUrl) {
  await transporter.sendMail({
    from: `"Reservin" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to: toEmail,
    subject: "Reset Password Reservin",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; color: #14231d;">
        <h2 style="color: #1B4332;">Reset Password Reservin</h2>
        <p>Kami menerima permintaan untuk reset password akun kamu. Klik tombol di bawah untuk membuat password baru:</p>
        <p style="text-align: center; margin: 32px 0;">
          <a href="${resetUrl}" style="background-color: #FF6B35; color: white; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
            Reset Password
          </a>
        </p>
        <p style="font-size: 13px; color: #777;">Link ini berlaku selama 30 menit. Kalau kamu tidak merasa meminta reset password, abaikan saja email ini -- password kamu tetap aman.</p>
        <p style="font-size: 13px; color: #777;">Kalau tombolnya tidak bisa diklik, copy-paste link ini ke browser:<br/>${resetUrl}</p>
      </div>
    `,
  });
}

module.exports = { sendPasswordResetEmail };