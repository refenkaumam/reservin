-- ======================================================================
-- MIGRATION 001 (v2 - aman dijalankan berkali-kali)
-- Menambahkan kolom komisi/payout/gateway_ref_id ke reserv_payment.
--
-- Beda dengan versi sebelumnya: script ini CEK DULU tiap kolom satu-satu.
-- Kolom yang sudah ada otomatis dilewati, cuma kolom yang belum ada yang
-- ditambahkan. Aman dijalankan walau sebagian kolom sudah pernah masuk.
--
-- Cara pakai: copy semua isi file ini, jalankan lewat tab SQL di
-- phpMyAdmin (bukan lewat Impor file, supaya DELIMITER dikenali dengan benar).
-- ======================================================================

DELIMITER $$

DROP PROCEDURE IF EXISTS reservin_add_column_if_missing$$

CREATE PROCEDURE reservin_add_column_if_missing(
  IN p_table VARCHAR(64),
  IN p_column VARCHAR(64),
  IN p_definition VARCHAR(255)
)
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = p_table
      AND COLUMN_NAME = p_column
  ) THEN
    SET @ddl = CONCAT('ALTER TABLE ', p_table, ' ADD COLUMN ', p_column, ' ', p_definition);
    PREPARE stmt FROM @ddl;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END$$

DELIMITER ;

CALL reservin_add_column_if_missing('reserv_payment', 'gateway_ref_id', 'VARCHAR(100) NULL');
CALL reservin_add_column_if_missing('reserv_payment', 'commission_percentage', 'DECIMAL(5,2) NULL');
CALL reservin_add_column_if_missing('reserv_payment', 'commission_amount', 'DECIMAL(10,2) NULL');
CALL reservin_add_column_if_missing('reserv_payment', 'owner_payout_amount', 'DECIMAL(10,2) NULL');
CALL reservin_add_column_if_missing('reserv_payment', 'payout_status', "VARCHAR(50) NOT NULL DEFAULT 'unpaid'");

DROP PROCEDURE IF EXISTS reservin_add_column_if_missing;

-- Cek hasil akhir: kolom-kolom ini harus muncul semua
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'reserv_payment'
ORDER BY ORDINAL_POSITION;
