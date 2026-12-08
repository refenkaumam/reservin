-- ======================================================================
-- MIGRATION 001
-- Menambahkan kolom komisi/payout/gateway_ref_id ke reserv_payment.
--
-- Jalankan ini KALAU database kamu sudah pernah dibuat dari
-- reservin_schema_mysql.sql versi lama (sebelum kolom ini ditambahkan).
-- Kalau baru mau bikin database dari nol, tidak perlu jalankan file ini
-- -- cukup pakai reservin_schema_mysql.sql yang sudah termasuk kolomnya.
--
-- Kenapa perlu: kode createReservation() sudah lama insert ke kolom-kolom
-- ini, tapi kolomnya belum ada di skema -- jadi proses booking akan gagal
-- total tanpa migration ini.
-- ======================================================================

ALTER TABLE reserv_payment
  ADD COLUMN gateway_ref_id VARCHAR(100) NULL AFTER total_amount,
  ADD COLUMN commission_percentage DECIMAL(5, 2) NULL AFTER gateway_ref_id,
  ADD COLUMN commission_amount DECIMAL(10, 2) NULL AFTER commission_percentage,
  ADD COLUMN owner_payout_amount DECIMAL(10, 2) NULL AFTER commission_amount,
  ADD COLUMN payout_status VARCHAR(50) NOT NULL DEFAULT 'unpaid' AFTER owner_payout_amount;
