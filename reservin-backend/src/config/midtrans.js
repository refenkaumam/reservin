// Konfigurasi koneksi ke Midtrans Snap.
// Server Key & Client Key didapat dari dashboard Midtrans (Settings > Access Keys).
// Saat masih testing, pakai akun SANDBOX -> key-nya diawali "SB-Mid-...".

const midtransClient = require("midtrans-client");
require("dotenv").config();

const snap = new midtransClient.Snap({
  isProduction: process.env.MIDTRANS_IS_PRODUCTION === "true",
  serverKey: process.env.MIDTRANS_SERVER_KEY,
  clientKey: process.env.MIDTRANS_CLIENT_KEY,
});

module.exports = snap;
