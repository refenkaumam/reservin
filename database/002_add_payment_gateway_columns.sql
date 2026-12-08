-- Migration: tambah kolom yang dibutuhkan untuk integrasi Midtrans + pencatatan komisi.
-- Jalankan file ini di database "reservin" kamu (lewat phpMyAdmin, HeidiSQL, atau CLI mysql).
-- Aman dijalankan di database yang sudah ada isinya (hanya ADD COLUMN, tidak menghapus apa pun).

ALTER TABLE reserv_payment
  ADD COLUMN gateway_ref_id VARCHAR(100) NULL COMMENT 'order_id yang dikirim ke Midtrans (diisi = reserv_h_code)' AFTER total_amount,
  ADD COLUMN commission_percentage DECIMAL(5,2) NULL COMMENT 'persen komisi platform saat transaksi ini dibuat' AFTER gateway_ref_id,
  ADD COLUMN commission_amount DECIMAL(10,2) NULL COMMENT 'nominal komisi platform (Rp)' AFTER commission_percentage,
  ADD COLUMN owner_payout_amount DECIMAL(10,2) NULL COMMENT 'nominal yang harus ditransfer ke pemilik lapangan' AFTER commission_amount,
  ADD COLUMN payout_status VARCHAR(50) NOT NULL DEFAULT 'unpaid' COMMENT 'unpaid / paid -- status transfer komisi ke owner' AFTER owner_payout_amount;

CREATE INDEX idx_reserv_payment_gateway_ref ON reserv_payment(gateway_ref_id);
