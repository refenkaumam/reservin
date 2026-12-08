-- =========================================================
-- SKEMA DATABASE "RESERVIN" — VERSI POSTGRESQL / SUPABASE
-- Jalankan seluruh file ini di Supabase -> SQL Editor -> Run.
-- =========================================================

-- ======================
-- TABLE: owner
-- ======================
CREATE TABLE IF NOT EXISTS owner (
    owner_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_code VARCHAR(15) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(15) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    position VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: packages
-- ======================
CREATE TABLE IF NOT EXISTS packages (
    package_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    package_code VARCHAR(15) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    duration INT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: customer
-- ======================
CREATE TABLE IF NOT EXISTS customer (
    customer_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_code VARCHAR(15) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(15) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    position VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: service_category
-- ======================
CREATE TABLE IF NOT EXISTS service_category (
    service_category_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_category_code VARCHAR(15) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: subscription_list
-- ======================
CREATE TABLE IF NOT EXISTS subscription_list (
    subscription_list_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    package_uuid UUID NOT NULL REFERENCES packages (package_uuid) ON DELETE CASCADE,
    owner_uuid UUID NOT NULL REFERENCES owner (owner_uuid) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL,
    start_date TIMESTAMPTZ NOT NULL,
    end_date TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: transactions
-- ======================
CREATE TABLE IF NOT EXISTS transactions (
    transaction_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    package_uuid UUID NOT NULL REFERENCES packages (package_uuid) ON DELETE CASCADE,
    owner_uuid UUID NOT NULL REFERENCES owner (owner_uuid) ON DELETE CASCADE,
    subscription_type VARCHAR(50) NOT NULL,
    transaction_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) NOT NULL,
    duration INT NOT NULL,
    duration_unit VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: subscription_payment
-- ======================
CREATE TABLE IF NOT EXISTS subscription_payment (
    subscription_payment_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_payment_code VARCHAR(13) UNIQUE,
    transaction_uuid UUID NOT NULL REFERENCES transactions (transaction_uuid) ON DELETE CASCADE,
    method VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL,
    subscription_amount DECIMAL(10, 2) NOT NULL,
    tax_amount DECIMAL(10, 2),
    tax_percentage INT,
    total_amount DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: merchants
-- ======================
CREATE TABLE IF NOT EXISTS merchants (
    merchant_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_code VARCHAR(15) UNIQUE NOT NULL,
    subscription_list_uuid UUID NOT NULL REFERENCES subscription_list (subscription_list_uuid) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    address TEXT,
    phone_number VARCHAR(15),
    email VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: admin
-- ======================
CREATE TABLE IF NOT EXISTS admin (
    admin_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_code VARCHAR(15) UNIQUE NOT NULL,
    merchant_uuid UUID UNIQUE REFERENCES merchants (merchant_uuid) ON DELETE SET NULL,
    name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(15) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    position VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: services
-- ======================
CREATE TABLE IF NOT EXISTS services (
    service_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_code VARCHAR(15) UNIQUE NOT NULL,
    service_category_uuid UUID NOT NULL REFERENCES service_category (service_category_uuid) ON DELETE CASCADE,
    merchant_uuid UUID NOT NULL REFERENCES merchants (merchant_uuid) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(100) NOT NULL,
    capacity INT,
    price DECIMAL(10, 2) NOT NULL,
    price_type VARCHAR(50) NOT NULL,
    description TEXT,
    status VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: cart
-- ======================
CREATE TABLE IF NOT EXISTS cart (
    cart_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cart_code VARCHAR(15) UNIQUE NOT NULL,
    service_uuid UUID REFERENCES services (service_uuid) ON DELETE SET NULL,
    customer_uuid UUID REFERENCES customer (customer_uuid) ON DELETE SET NULL,
    duration INT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    price_type VARCHAR(50) NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    start_reserv_date TIMESTAMPTZ,
    end_reserv_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: reserv_h
-- ======================
CREATE TABLE IF NOT EXISTS reserv_h (
    reserv_h_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_uuid UUID REFERENCES customer (customer_uuid) ON DELETE SET NULL,
    reserv_h_code VARCHAR(15) UNIQUE NOT NULL,
    customer_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(15) NOT NULL,
    email VARCHAR(255),
    customer_qty INT,
    total_amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: reserv_d
-- ======================
CREATE TABLE IF NOT EXISTS reserv_d (
    reserv_d_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reserv_h_uuid UUID REFERENCES reserv_h (reserv_h_uuid) ON DELETE CASCADE,
    service_uuid UUID REFERENCES services (service_uuid),
    price DECIMAL(10, 2) NOT NULL,
    price_type VARCHAR(50) NOT NULL,
    duration INT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    start_reserv_date TIMESTAMPTZ NOT NULL,
    end_reserv_date TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_time_valid CHECK (end_reserv_date > start_reserv_date),
    CONSTRAINT uq_service_slot UNIQUE (service_uuid, start_reserv_date)
);

-- ======================
-- TABLE: reserv_payment
-- ======================
CREATE TABLE IF NOT EXISTS reserv_payment (
    payment_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_code VARCHAR(13) UNIQUE,
    reserv_h_uuid UUID NOT NULL REFERENCES reserv_h (reserv_h_uuid) ON DELETE CASCADE,
    method VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    gateway_ref_id VARCHAR(100),
    commission_percentage DECIMAL(5, 2),
    commission_amount DECIMAL(10, 2),
    owner_payout_amount DECIMAL(10, 2),
    payout_status VARCHAR(50) NOT NULL DEFAULT 'unpaid',
    snap_token TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: blackouts
-- ======================
CREATE TABLE IF NOT EXISTS blackouts (
    blackout_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_uuid UUID REFERENCES services (service_uuid) ON DELETE CASCADE,
    merchant_uuid UUID REFERENCES merchants (merchant_uuid) ON DELETE CASCADE,
    title VARCHAR(100) NOT NULL,
    start_date TIMESTAMPTZ NOT NULL,
    end_date TIMESTAMPTZ NOT NULL,
    is_full_day BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_blackout_time CHECK (end_date > start_date)
);

-- ======================
-- TABLE: master_slot_time
-- ======================
CREATE TABLE IF NOT EXISTS master_slot_time (
    master_slot_time_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    master_slot_time_code VARCHAR(15) UNIQUE NOT NULL,
    merchant_uuid UUID NOT NULL REFERENCES merchants (merchant_uuid) ON DELETE CASCADE,
    service_category_uuid UUID NOT NULL REFERENCES service_category (service_category_uuid) ON DELETE CASCADE,
    day_of_week INT NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    slot_duration_minutes INT NOT NULL DEFAULT 60,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_master_slot_day CHECK (day_of_week BETWEEN 0 AND 6),
    CONSTRAINT chk_master_slot_time_valid CHECK (end_time > start_time),
    CONSTRAINT chk_master_slot_duration CHECK (slot_duration_minutes > 0)
);

-- ======================
-- TABLE: special_schedule
-- ======================
CREATE TABLE IF NOT EXISTS special_schedule (
    special_schedule_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    special_schedule_code VARCHAR(15) UNIQUE NOT NULL,
    merchant_uuid UUID NOT NULL REFERENCES merchants (merchant_uuid) ON DELETE CASCADE,
    service_category_uuid UUID NOT NULL REFERENCES service_category (service_category_uuid) ON DELETE CASCADE,
    specific_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    slot_duration_minutes INT NOT NULL DEFAULT 60,
    note VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_special_schedule_time CHECK (end_time > start_time),
    CONSTRAINT uq_special_schedule UNIQUE (merchant_uuid, service_category_uuid, specific_date)
);

-- ======================
-- TABLE: webhook_logs
-- ======================
CREATE TABLE IF NOT EXISTS webhook_logs (
    log_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reserv_h_uuid UUID NOT NULL REFERENCES reserv_h (reserv_h_uuid) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL,
    target_type VARCHAR(20) NOT NULL,
    target_addr VARCHAR(255) NOT NULL,
    payload JSONB,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: invalid_token
-- ======================
CREATE TABLE IF NOT EXISTS invalid_token (
    token VARCHAR(512) PRIMARY KEY,
    expires TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: master_sequence
-- ======================
CREATE TABLE IF NOT EXISTS master_sequence (
    master_sequence_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    master_seq_code VARCHAR(15) UNIQUE NOT NULL,
    sequence_name VARCHAR(100) NOT NULL,
    seq_no VARCHAR(15) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: notifications
-- ======================
CREATE TABLE IF NOT EXISTS notifications (
    notification_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_uuid UUID NOT NULL REFERENCES customer (customer_uuid) ON DELETE CASCADE,
    reserv_h_uuid UUID REFERENCES reserv_h (reserv_h_uuid) ON DELETE SET NULL,
    title VARCHAR(150) NOT NULL,
    message VARCHAR(500) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- TABLE: password_reset_tokens
-- ======================
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    token CHAR(64) PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    used BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ======================
-- INDEXES
-- ======================
CREATE INDEX IF NOT EXISTS idx_reservd_service ON reserv_d(service_uuid);
CREATE INDEX IF NOT EXISTS idx_reservd_time ON reserv_d(start_reserv_date, end_reserv_date);
CREATE INDEX IF NOT EXISTS idx_payment_reserv ON reserv_payment(reserv_h_uuid);
CREATE INDEX IF NOT EXISTS idx_blackout_range ON blackouts(service_uuid, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_master_slot_time_lookup ON master_slot_time(merchant_uuid, service_category_uuid, day_of_week, is_active);
CREATE INDEX IF NOT EXISTS idx_notif_customer_read ON notifications(customer_uuid, is_read);
CREATE INDEX IF NOT EXISTS idx_reset_token_email ON password_reset_tokens(email);
