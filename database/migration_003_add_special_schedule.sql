-- =========================================================
-- MIGRATION 003 — Tabel Jadwal Khusus per Tanggal (special_schedule)
-- Beda dengan master_slot_time (berulang tiap minggu berdasarkan hari),
-- tabel ini untuk override jam buka di TANGGAL SPESIFIK, misal:
-- - Event/turnamen dengan jam buka lebih panjang
-- - Tanggal yang biasanya tutup, tapi mau dibuka khusus hari itu
-- - Jam operasional yang beda dari biasanya di 1 tanggal tertentu
--
-- Jalankan file ini di database "reservin" kamu (lewat phpMyAdmin > tab SQL).
-- =========================================================

CREATE TABLE special_schedule (
    special_schedule_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    special_schedule_code VARCHAR(15) UNIQUE NOT NULL,
    merchant_uuid CHAR(36) NOT NULL,
    service_category_uuid CHAR(36) NOT NULL,
    specific_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    slot_duration_minutes INT NOT NULL DEFAULT 60,
    note VARCHAR(255) NULL COMMENT 'Keterangan, misal: "Jam turnamen Agustus"',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_special_schedule_merchant FOREIGN KEY (merchant_uuid) REFERENCES merchants (merchant_uuid) ON DELETE CASCADE,
    CONSTRAINT fk_special_schedule_category FOREIGN KEY (service_category_uuid) REFERENCES service_category (service_category_uuid) ON DELETE CASCADE,
    CONSTRAINT chk_special_schedule_time CHECK (end_time > start_time),
    -- Cuma boleh 1 jadwal khusus per merchant+kategori+tanggal (biar gak bentrok)
    CONSTRAINT uq_special_schedule UNIQUE (merchant_uuid, service_category_uuid, specific_date)
) ENGINE=InnoDB;
