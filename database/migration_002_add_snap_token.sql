-- ======================================================================
-- MIGRATION 002 - tambah kolom snap_token
--
-- Dipakai untuk fitur "Lanjutkan Pembayaran" di halaman Riwayat customer:
-- snap_token yang didapat pas booking pertama kali disimpan, jadi kalau
-- customer belum sempat bayar / nutup popup-nya, dia bisa buka lagi
-- token yang sama tanpa perlu bikin transaksi baru ke Midtrans.
--
-- Cara pakai: jalankan baris ALTER TABLE di bawah lewat tab SQL phpMyAdmin.
-- Kalau muncul error "Duplicate column name", berarti kolomnya sudah ada
-- -- aman diabaikan.
-- ======================================================================

ALTER TABLE reserv_payment ADD COLUMN snap_token TEXT NULL;
