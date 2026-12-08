-- =========================================================
-- SEED DATA — VENUE ASLI DI MALANG
-- Basket, Padel, dan Karaoke
-- Data lokasi & kisaran harga dirangkum dari sumber publik (media lokal),
-- disesuaikan supaya konsisten dengan skema Reservin. Cek & sesuaikan lagi
-- kalau ada perubahan harga/alamat di lapangan.
-- =========================================================

SET @owner_uuid = UUID();
SET @package_uuid = UUID();
SET @subscription_uuid = UUID();

SET @cat_basket_uuid = UUID();
SET @cat_padel_uuid = UUID();
SET @cat_karaoke_uuid = UUID();

SET @merchant_usc_uuid = UUID();
SET @merchant_gajayana_uuid = UUID();
SET @merchant_mandala_uuid = UUID();
SET @merchant_padelgarden_uuid = UUID();
SET @merchant_nav_uuid = UUID();
SET @merchant_happypuppy_uuid = UUID();

-- 1. Owner (akun operator platform Reservin untuk demo)
INSERT INTO owner (owner_uuid, owner_code, name, phone_number, email, password, position)
VALUES (@owner_uuid, 'OWN-MLG01', 'Reservin Malang Partner', '0341123456', 'partner@reservin.demo',
        '$2b$10$abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWX', 'owner');

-- 2. Package & subscription
INSERT INTO packages (package_uuid, package_code, name, description, price, duration)
VALUES (@package_uuid, 'PKG-PRO', 'Paket Pro', 'Paket langganan untuk multi-venue', 599000, 30);

INSERT INTO subscription_list (subscription_list_uuid, package_uuid, owner_uuid, status, start_date, end_date)
VALUES (@subscription_uuid, @package_uuid, @owner_uuid, 'active', NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY));

-- 3. Kategori layanan
INSERT INTO service_category (service_category_uuid, service_category_code, name)
VALUES
  (@cat_basket_uuid, 'CAT-BSK', 'Lapangan Basket'),
  (@cat_padel_uuid, 'CAT-PDL', 'Lapangan Padel'),
  (@cat_karaoke_uuid, 'CAT-KRK', 'Karaoke');

-- 4. Merchants (venue asli di Malang)
INSERT INTO merchants (merchant_uuid, merchant_code, subscription_list_uuid, name, address, phone_number, email)
VALUES
  (@merchant_usc_uuid, 'MER-USC', @subscription_uuid, 'Unggul Sports Center (USC)',
   'Jl. Raya Karanglo No.84, Karanglo, Banjararum, Kec. Singosari, Kabupaten Malang', '0341500001', 'info@usc.demo'),
  (@merchant_gajayana_uuid, 'MER-GJY', @subscription_uuid, 'GOR Gajayana',
   'Jl. Tenes No.1, Kauman, Kec. Klojen, Kota Malang', '0341500002', 'info@gorgajayana.demo'),
  (@merchant_mandala_uuid, 'MER-MSC', @subscription_uuid, 'Mandala Sport Center',
   'Puncak Mandala, Pisang Candi, Kota Malang', '0341500003', 'info@mandalasport.demo'),
  (@merchant_padelgarden_uuid, 'MER-PDG', @subscription_uuid, 'Padel Garden Malang',
   'Mansion Hill Araya No.9, Ixora Araya, Genitri, Kec. Pakis, Kabupaten Malang', '0341500004', 'info@padelgarden.demo'),
  (@merchant_nav_uuid, 'MER-NAV', @subscription_uuid, 'NAV Karaoke Malang',
   'Jl. Bromo No.Kav.6, Oro-oro Dowo, Kec. Klojen, Kota Malang', '0341500005', 'info@navkaraoke.demo'),
  (@merchant_happypuppy_uuid, 'MER-HPY', @subscription_uuid, 'Happy Puppy Karaoke',
   'Jl. Soekarno Hatta (Ruko Taman Niaga), Tulusrejo, Kec. Lowokwaru, Kota Malang', '0341500006', 'info@happypuppy.demo');

-- 5. Services (unit yang bisa dipesan)
INSERT INTO services (service_uuid, service_code, service_category_uuid, merchant_uuid, name, type, capacity, price, price_type, description, status)
VALUES
  -- Basket
  (UUID(), 'SVC-USC1', @cat_basket_uuid, @merchant_usc_uuid, 'Lapangan Basket Indoor USC', 'indoor', 10, 200000, 'hour',
   'Lapangan basket berstandar nasional & internasional, fasilitas lengkap (ruang ganti, kantin, area parkir luas).', 'active'),
  (UUID(), 'SVC-GJY1', @cat_basket_uuid, @merchant_gajayana_uuid, 'Lapangan Basket Outdoor Gajayana', 'outdoor', 10, 150000, 'hour',
   'Lapangan outdoor dengan papan basket berkualitas, lokasi strategis di pusat kota.', 'active'),
  (UUID(), 'SVC-MSC1', @cat_basket_uuid, @merchant_mandala_uuid, 'Lapangan Basket Mandala', 'indoor', 10, 175000, 'hour',
   'Lapangan basket berstandar di pusat olahraga Mandala Sport Center.', 'active'),

  -- Padel
  (UUID(), 'SVC-PDG1', @cat_padel_uuid, @merchant_padelgarden_uuid, 'Lapangan Padel Standard', 'outdoor', 4, 250000, 'hour',
   'Lapangan padel dengan dinding kaca tempered dan lantai artificial turf, suasana asri.', 'active'),
  (UUID(), 'SVC-PDG2', @cat_padel_uuid, @merchant_padelgarden_uuid, 'Lapangan Padel Premium', 'outdoor', 4, 300000, 'hour',
   'Lapangan padel premium dengan pencahayaan LED untuk main malam.', 'active'),
  (UUID(), 'SVC-MSC2', @cat_padel_uuid, @merchant_mandala_uuid, 'Lapangan Padel Mandala', 'indoor', 4, 250000, 'hour',
   'Lapangan padel indoor di Mandala Sport Center, cocok untuk latihan maupun fun match.', 'active'),

  -- Karaoke
  (UUID(), 'SVC-NAV1', @cat_karaoke_uuid, @merchant_nav_uuid, 'NAV Room Small', 'indoor', 6, 75000, 'hour',
   'Ruang karaoke kecil, cocok untuk 2-6 orang, koleksi lagu lengkap dan selalu update.', 'active'),
  (UUID(), 'SVC-NAV2', @cat_karaoke_uuid, @merchant_nav_uuid, 'NAV Room Large', 'indoor', 15, 148000, 'hour',
   'Ruang karaoke besar, cocok untuk rombongan/acara kantor.', 'active'),
  (UUID(), 'SVC-HPY1', @cat_karaoke_uuid, @merchant_happypuppy_uuid, 'Happy Puppy Room Small', 'indoor', 6, 50000, 'hour',
   'Ruang karaoke ekonomis, cocok untuk mahasiswa dan grup kecil.', 'active'),
  (UUID(), 'SVC-HPY2', @cat_karaoke_uuid, @merchant_happypuppy_uuid, 'Happy Puppy Room Large', 'indoor', 15, 100000, 'hour',
   'Ruang karaoke besar dengan fasilitas nyaman untuk grup besar.', 'active');

-- 6. Jam operasional (master_slot_time)
-- Venue olahraga: 06.00 - 22.00, setiap hari, slot 60 menit
INSERT INTO master_slot_time (master_slot_time_uuid, master_slot_time_code, merchant_uuid, service_category_uuid, day_of_week, start_time, end_time, slot_duration_minutes)
SELECT UUID(), CONCAT('SLOT-USC-', LPAD(n, 2, '0')), @merchant_usc_uuid, @cat_basket_uuid, n, '06:00:00', '22:00:00', 60
FROM (SELECT 0 AS n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6) AS days;

INSERT INTO master_slot_time (master_slot_time_uuid, master_slot_time_code, merchant_uuid, service_category_uuid, day_of_week, start_time, end_time, slot_duration_minutes)
SELECT UUID(), CONCAT('SLOT-GJY-', LPAD(n, 2, '0')), @merchant_gajayana_uuid, @cat_basket_uuid, n, '06:00:00', '22:00:00', 60
FROM (SELECT 0 AS n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6) AS days;

INSERT INTO master_slot_time (master_slot_time_uuid, master_slot_time_code, merchant_uuid, service_category_uuid, day_of_week, start_time, end_time, slot_duration_minutes)
SELECT UUID(), CONCAT('SLOT-MSCB-', LPAD(n, 2, '0')), @merchant_mandala_uuid, @cat_basket_uuid, n, '07:00:00', '23:00:00', 60
FROM (SELECT 0 AS n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6) AS days;

-- Padel: 07.00 - 23.00
INSERT INTO master_slot_time (master_slot_time_uuid, master_slot_time_code, merchant_uuid, service_category_uuid, day_of_week, start_time, end_time, slot_duration_minutes)
SELECT UUID(), CONCAT('SLOT-PDG-', LPAD(n, 2, '0')), @merchant_padelgarden_uuid, @cat_padel_uuid, n, '07:00:00', '23:00:00', 60
FROM (SELECT 0 AS n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6) AS days;

INSERT INTO master_slot_time (master_slot_time_uuid, master_slot_time_code, merchant_uuid, service_category_uuid, day_of_week, start_time, end_time, slot_duration_minutes)
SELECT UUID(), CONCAT('SLOT-MSCP-', LPAD(n, 2, '0')), @merchant_mandala_uuid, @cat_padel_uuid, n, '07:00:00', '23:00:00', 60
FROM (SELECT 0 AS n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6) AS days;

-- Karaoke: 11.00 - 24.00 (ditulis sampai 23:00 karena TIME MySQL maksimal 23:59:59)
INSERT INTO master_slot_time (master_slot_time_uuid, master_slot_time_code, merchant_uuid, service_category_uuid, day_of_week, start_time, end_time, slot_duration_minutes)
SELECT UUID(), CONCAT('SLOT-NAV-', LPAD(n, 2, '0')), @merchant_nav_uuid, @cat_karaoke_uuid, n, '11:00:00', '23:00:00', 60
FROM (SELECT 0 AS n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6) AS days;

INSERT INTO master_slot_time (master_slot_time_uuid, master_slot_time_code, merchant_uuid, service_category_uuid, day_of_week, start_time, end_time, slot_duration_minutes)
SELECT UUID(), CONCAT('SLOT-HPY-', LPAD(n, 2, '0')), @merchant_happypuppy_uuid, @cat_karaoke_uuid, n, '12:00:00', '23:00:00', 60
FROM (SELECT 0 AS n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6) AS days;
