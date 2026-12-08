-- ======================================================================
-- MIGRATION 001 (v3 - paling sederhana, tanpa akses information_schema)
--
-- Cara pakai: jalankan SATU BARIS ALTER TABLE di bawah SATU PER SATU
-- lewat tab SQL di phpMyAdmin.
--
-- Kalau satu baris muncul error "#1060 - Duplicate column name ..." itu
-- ARTINYA KOLOM ITU SUDAH ADA -- lewati saja, lanjut jalankan baris
-- berikutnya. Itu bukan error yang perlu dikhawatirkan, cuma tanda kolom
-- itu sudah pernah ditambahkan sebelumnya.
--
-- Setelah semua baris dicoba, cek tabel di bawah paling akhir buat
-- pastikan ke-5 kolom itu sudah ada semua.
-- ======================================================================

ALTER TABLE reserv_payment ADD COLUMN gateway_ref_id VARCHAR(100) NULL;

ALTER TABLE reserv_payment ADD COLUMN commission_percentage DECIMAL(5,2) NULL;

ALTER TABLE reserv_payment ADD COLUMN commission_amount DECIMAL(10,2) NULL;

ALTER TABLE reserv_payment ADD COLUMN owner_payout_amount DECIMAL(10,2) NULL;

ALTER TABLE reserv_payment ADD COLUMN payout_status VARCHAR(50) NOT NULL DEFAULT 'unpaid';

-- Jalankan ini TERAKHIR buat cek hasilnya -- harus muncul 5 kolom tambahan
-- (gateway_ref_id, commission_percentage, commission_amount,
--  owner_payout_amount, payout_status) di antara kolom-kolom lain.
SHOW COLUMNS FROM reserv_payment;
