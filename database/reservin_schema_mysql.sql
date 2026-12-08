-- =========================================================
-- SKEMA DATABASE "RESERVIN" — VERSI MYSQL
-- Dikonversi dari skema PostgreSQL asli.
-- Kompatibel dengan MySQL 8.0+ (butuh versi ini untuk
-- DEFAULT (UUID()) dan CHECK constraint yang aktif).
-- Cocok untuk Hostinger Business/Cloud hosting (MySQL bawaan).
-- =========================================================

-- Catatan penting (baca ini dulu):
-- 1. UUID di Postgres jadi CHAR(36) di MySQL, di-generate pakai UUID().
-- 2. TIMESTAMPTZ (Postgres) -> TIMESTAMP (MySQL). MySQL TIMESTAMP
--    otomatis simpan dalam UTC & convert ke timezone session saat dibaca.
-- 3. Constraint anti-double-booking (EXCLUDE USING gist di Postgres)
--    diganti dengan UNIQUE KEY (service_uuid, start_reserv_date).
--    Ini cukup untuk kasus slot waktu tetap (master_slot_time),
--    tapi TIDAK melindungi dari overlap rentang waktu bebas.
--    -> Tambahkan validasi overlap juga di kode backend sebagai lapis kedua.
-- 4. ENUM Postgres -> ENUM MySQL (native, cara pakainya sama).

SET FOREIGN_KEY_CHECKS = 0;

-- ======================
-- TABLE: owner
-- ======================
CREATE TABLE owner (
    owner_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    owner_code VARCHAR(15) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(15) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    position VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ======================
-- TABLE: admin
-- ======================
CREATE TABLE admin (
    admin_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    admin_code VARCHAR(15) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(15) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    position VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ======================
-- TABLE: customer
-- ======================
CREATE TABLE customer (
    customer_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    customer_code VARCHAR(15) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(15) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    position VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ======================
-- TABLE: packages
-- ======================
CREATE TABLE packages (
    package_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    package_code VARCHAR(15) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    duration INT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ======================
-- TABLE: service_category
-- ======================
CREATE TABLE service_category (
    service_category_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    service_category_code VARCHAR(15) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL COMMENT 'contoh: Lapangan Futsal, Lapangan Padel',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ======================
-- TABLE: subscription_list (owner berlangganan paket Reservin)
-- ======================
CREATE TABLE subscription_list (
    subscription_list_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    package_uuid CHAR(36) NOT NULL,
    owner_uuid CHAR(36) NOT NULL,
    status VARCHAR(50) NOT NULL,
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_subscription_list_package FOREIGN KEY (package_uuid) REFERENCES packages (package_uuid) ON DELETE CASCADE,
    CONSTRAINT fk_subscription_list_owner FOREIGN KEY (owner_uuid) REFERENCES owner (owner_uuid) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ======================
-- TABLE: transactions
-- ======================
CREATE TABLE transactions (
    transaction_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    package_uuid CHAR(36) NOT NULL,
    owner_uuid CHAR(36) NOT NULL,
    subscription_type VARCHAR(50) NOT NULL,
    transaction_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) NOT NULL,
    duration INT NOT NULL,
    duration_unit VARCHAR(20) NOT NULL COMMENT 'day, month, year',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_transactions_package FOREIGN KEY (package_uuid) REFERENCES packages (package_uuid) ON DELETE CASCADE,
    CONSTRAINT fk_transactions_owner FOREIGN KEY (owner_uuid) REFERENCES owner (owner_uuid) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ======================
-- TABLE: subscription_payment
-- ======================
CREATE TABLE subscription_payment (
    subscription_payment_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    subscription_payment_code VARCHAR(13) UNIQUE,
    transaction_uuid CHAR(36) NOT NULL,
    method VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL,
    subscription_amount DECIMAL(10, 2) NOT NULL,
    tax_amount DECIMAL(10, 2) NULL,
    tax_percentage INT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_payment_transaction FOREIGN KEY (transaction_uuid) REFERENCES transactions (transaction_uuid) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ======================
-- TABLE: merchants (cabang/venue milik owner)
-- ======================
CREATE TABLE merchants (
    merchant_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    merchant_code VARCHAR(15) UNIQUE NOT NULL,
    subscription_list_uuid CHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,
    address TEXT,
    phone_number VARCHAR(15),
    email VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_merchant_subscription_list FOREIGN KEY (subscription_list_uuid) REFERENCES subscription_list (subscription_list_uuid) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ======================
-- TABLE: services (unit yang bisa dipesan, misal "Lapangan A")
-- ======================
CREATE TABLE services (
    service_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    service_code VARCHAR(15) UNIQUE NOT NULL,
    service_category_uuid CHAR(36) NOT NULL,
    merchant_uuid CHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(100) NOT NULL,
    capacity INT NULL,
    price DECIMAL(10, 2) NOT NULL,
    price_type VARCHAR(50) NOT NULL COMMENT 'minute, hour, day',
    description TEXT,
    status VARCHAR(50) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_service_service_category FOREIGN KEY (service_category_uuid) REFERENCES service_category (service_category_uuid) ON DELETE CASCADE,
    CONSTRAINT fk_service_merchant FOREIGN KEY (merchant_uuid) REFERENCES merchants (merchant_uuid) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ======================
-- TABLE: cart
-- ======================
CREATE TABLE cart (
    cart_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    cart_code VARCHAR(15) UNIQUE NOT NULL,
    service_uuid CHAR(36),
    customer_uuid CHAR(36),
    duration INT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    price_type VARCHAR(50) NOT NULL COMMENT 'minute, hour, day',
    total_amount DECIMAL(10, 2) NOT NULL,
    start_reserv_date TIMESTAMP NULL,
    end_reserv_date TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_cart_service FOREIGN KEY (service_uuid) REFERENCES services (service_uuid) ON DELETE SET NULL,
    CONSTRAINT fk_cart_customer FOREIGN KEY (customer_uuid) REFERENCES customer (customer_uuid) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ======================
-- TABLE: reserv_h (header reservasi)
-- ======================
CREATE TABLE reserv_h (
    reserv_h_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    customer_uuid CHAR(36),
    reserv_h_code VARCHAR(15) UNIQUE NOT NULL,
    customer_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(15) NOT NULL,
    email VARCHAR(255),
    customer_qty INT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_reserv_customer FOREIGN KEY (customer_uuid) REFERENCES customer (customer_uuid) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ======================
-- TABLE: reserv_d (detail reservasi, per unit/lapangan/jadwal)
-- ======================
CREATE TABLE reserv_d (
    reserv_d_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    reserv_h_uuid CHAR(36),
    service_uuid CHAR(36),
    price DECIMAL(10, 2) NOT NULL,
    price_type VARCHAR(50) NOT NULL COMMENT 'minute, hour, day',
    duration INT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    start_reserv_date TIMESTAMP NOT NULL,
    end_reserv_date TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_reservd_reservh FOREIGN KEY (reserv_h_uuid) REFERENCES reserv_h (reserv_h_uuid) ON DELETE CASCADE,
    CONSTRAINT fk_reservd_service FOREIGN KEY (service_uuid) REFERENCES services (service_uuid),
    CONSTRAINT chk_time_valid CHECK (end_reserv_date > start_reserv_date),
    -- Pengganti EXCLUDE USING gist: mencegah 2 baris dgn lapangan + jam mulai identik.
    -- Efektif untuk slot waktu tetap (master_slot_time). Tambahkan validasi overlap
    -- di backend untuk perlindungan penuh terhadap rentang waktu bebas.
    CONSTRAINT uq_service_slot UNIQUE (service_uuid, start_reserv_date)
) ENGINE=InnoDB;

-- ======================
-- TABLE: reserv_payment
-- ======================
CREATE TABLE reserv_payment (
    payment_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    payment_code VARCHAR(13) UNIQUE,
    reserv_h_uuid CHAR(36) NOT NULL,
    method VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    gateway_ref_id VARCHAR(100) NULL COMMENT 'reserv_h_code yang dikirim ke Midtrans sebagai order_id',
    commission_percentage DECIMAL(5, 2) NULL,
    commission_amount DECIMAL(10, 2) NULL COMMENT 'bagian platform Reservin dari transaksi ini',
    owner_payout_amount DECIMAL(10, 2) NULL COMMENT 'bagian yang diteruskan ke owner/merchant',
    payout_status VARCHAR(50) NOT NULL DEFAULT 'unpaid' COMMENT 'unpaid, paid -- status pencairan ke owner',
    snap_token TEXT NULL COMMENT 'disimpan supaya customer bisa lanjutkan pembayaran yang sempat tertunda',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_payment_reservh FOREIGN KEY (reserv_h_uuid) REFERENCES reserv_h (reserv_h_uuid) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ======================
-- TABLE: blackouts (tanggal/jam yang di-block, misal maintenance)
-- ======================
CREATE TABLE blackouts (
    blackout_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    service_uuid CHAR(36),
    merchant_uuid CHAR(36),
    title VARCHAR(100) NOT NULL,
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    is_full_day BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_blackouts_service FOREIGN KEY (service_uuid) REFERENCES services (service_uuid) ON DELETE CASCADE,
    CONSTRAINT fk_blackouts_merchant FOREIGN KEY (merchant_uuid) REFERENCES merchants (merchant_uuid) ON DELETE CASCADE,
    CONSTRAINT chk_blackout_time CHECK (end_date > start_date)
) ENGINE=InnoDB;

-- ======================
-- TABLE: master_slot_time (jam operasional & durasi slot per hari)
-- ======================
CREATE TABLE master_slot_time (
    master_slot_time_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    master_slot_time_code VARCHAR(15) UNIQUE NOT NULL,
    merchant_uuid CHAR(36) NOT NULL,
    service_category_uuid CHAR(36) NOT NULL,
    day_of_week INT NOT NULL COMMENT '0=Minggu, 1=Senin, ..., 6=Sabtu',
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    slot_duration_minutes INT NOT NULL DEFAULT 60,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_master_slot_time_merchant FOREIGN KEY (merchant_uuid) REFERENCES merchants (merchant_uuid) ON DELETE CASCADE,
    CONSTRAINT fk_master_slot_time_service_category FOREIGN KEY (service_category_uuid) REFERENCES service_category (service_category_uuid) ON DELETE CASCADE,
    CONSTRAINT chk_master_slot_day CHECK (day_of_week BETWEEN 0 AND 6),
    CONSTRAINT chk_master_slot_time_valid CHECK (end_time > start_time),
    CONSTRAINT chk_master_slot_duration CHECK (slot_duration_minutes > 0)
) ENGINE=InnoDB;

-- ======================
-- TABLE: webhook_logs (log notifikasi, misal WA/email konfirmasi booking)
-- ======================
CREATE TABLE webhook_logs (
    log_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    reserv_h_uuid CHAR(36) NOT NULL,
    event_type VARCHAR(50) NOT NULL,
    target_type VARCHAR(20) NOT NULL,
    target_addr VARCHAR(255) NOT NULL,
    payload JSON,
    status ENUM('pending', 'sent', 'failed') NOT NULL DEFAULT 'pending',
    sent_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_webhook_logs_reservh FOREIGN KEY (reserv_h_uuid) REFERENCES reserv_h (reserv_h_uuid) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ======================
-- TABLE: invalid_token (blacklist token JWT yang sudah logout/expired)
-- ======================
CREATE TABLE invalid_token (
    token VARCHAR(512) NOT NULL PRIMARY KEY,
    expires TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ======================
-- TABLE: master_sequence (untuk generate kode berurutan, misal INV-0001)
-- ======================
CREATE TABLE master_sequence (
    master_sequence_uuid CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    master_seq_code VARCHAR(15) UNIQUE NOT NULL,
    sequence_name VARCHAR(100) NOT NULL,
    seq_no VARCHAR(15) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ======================
-- INDEXES
-- ======================
CREATE INDEX idx_reservd_service ON reserv_d(service_uuid);
CREATE INDEX idx_reservd_time ON reserv_d(start_reserv_date, end_reserv_date);
CREATE INDEX idx_payment_reserv ON reserv_payment(reserv_h_uuid);
CREATE INDEX idx_blackout_range ON blackouts(service_uuid, start_date, end_date);
CREATE INDEX idx_master_slot_time_lookup ON master_slot_time(merchant_uuid, service_category_uuid, day_of_week, is_active);

SET FOREIGN_KEY_CHECKS = 1;
