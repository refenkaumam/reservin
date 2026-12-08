-- =========================================================
-- SEED DATA CONTOH — RESERVIN
-- Jalankan ini di phpMyAdmin (tab SQL) pada database "reservin"
-- setelah tabel-tabel dari reservin_schema_mysql.sql sudah dibuat.
-- =========================================================

-- Simpan UUID ke variabel supaya bisa dipakai lagi di tabel relasinya
SET @owner_uuid = UUID();
SET @package_uuid = UUID();
SET @subscription_uuid = UUID();
SET @merchant_basket_uuid = UUID();
SET @merchant_padel_uuid = UUID();
SET @category_basket_uuid = UUID();
SET @category_padel_uuid = UUID();

-- 1. Owner (pemilik bisnis venue)
INSERT INTO owner (owner_uuid, owner_code, name, phone_number, email, password, position)
VALUES (@owner_uuid, 'OWN-DEMO1', 'Andi Wijaya', '081234567890', 'andi@reservin.demo',
        '$2b$10$abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWX', 'owner');
-- Catatan: kolom password di atas cuma placeholder (BUKAN hash bcrypt asli),
-- jadi akun ini TIDAK BISA dipakai login ke dashboard Owner apa adanya.
-- Untuk owner yang bisa login, buat lewat dashboard Admin (setelah admin
-- pertama dibuat via scripts/create-first-admin.js) -- itu akan hash
-- password-nya dengan benar.

-- 2. Package (paket langganan Reservin)
INSERT INTO packages (package_uuid, package_code, name, description, price, duration)
VALUES (@package_uuid, 'PKG-BASIC', 'Paket Basic', 'Paket langganan dasar Reservin', 299000, 30);

-- 3. Subscription list (owner berlangganan paket)
INSERT INTO subscription_list (subscription_list_uuid, package_uuid, owner_uuid, status, start_date, end_date)
VALUES (@subscription_uuid, @package_uuid, @owner_uuid, 'active', NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY));

-- 4. Merchants (venue/cabang)
INSERT INTO merchants (merchant_uuid, merchant_code, subscription_list_uuid, name, address, phone_number, email)
VALUES
  (@merchant_basket_uuid, 'MER-001', @subscription_uuid, 'GOR Sinar Jaya', 'Jl. Merdeka No. 10, Malang', '081111111111', 'gorsinarjaya@reservin.demo'),
  (@merchant_padel_uuid, 'MER-002', @subscription_uuid, 'Padel House Malang', 'Jl. Ijen No. 5, Malang', '081222222222', 'padelhouse@reservin.demo');

-- 5. Service categories
INSERT INTO service_category (service_category_uuid, service_category_code, name)
VALUES
  (@category_basket_uuid, 'CAT-BSK', 'Lapangan Basket'),
  (@category_padel_uuid, 'CAT-PDL', 'Lapangan Padel');

-- 6. Services (unit yang bisa dipesan)
INSERT INTO services (service_uuid, service_code, service_category_uuid, merchant_uuid, name, type, capacity, price, price_type, description, status)
VALUES
  (UUID(), 'SVC-001', @category_basket_uuid, @merchant_basket_uuid, 'Lapangan Basket A', 'indoor', 10, 150000, 'hour', 'Lapangan basket indoor dengan lantai vinyl standar.', 'active'),
  (UUID(), 'SVC-002', @category_basket_uuid, @merchant_basket_uuid, 'Lapangan Basket B', 'indoor', 10, 150000, 'hour', 'Lapangan basket indoor, cocok untuk latihan tim.', 'active'),
  (UUID(), 'SVC-003', @category_padel_uuid, @merchant_padel_uuid, 'Lapangan Padel 1', 'outdoor', 4, 200000, 'hour', 'Lapangan padel outdoor dengan pencahayaan malam.', 'active'),
  (UUID(), 'SVC-004', @category_padel_uuid, @merchant_padel_uuid, 'Lapangan Padel 2', 'outdoor', 4, 220000, 'hour', 'Lapangan padel premium dengan rumput sintetis baru.', 'active');

-- 7. Master slot time (jam operasional, contoh untuk basket, Senin-Minggu)
INSERT INTO master_slot_time (master_slot_time_uuid, master_slot_time_code, merchant_uuid, service_category_uuid, day_of_week, start_time, end_time, slot_duration_minutes)
SELECT UUID(), CONCAT('SLOT-', LPAD(n, 3, '0')), @merchant_basket_uuid, @category_basket_uuid, n, '08:00:00', '22:00:00', 60
FROM (SELECT 0 AS n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6) AS days;
