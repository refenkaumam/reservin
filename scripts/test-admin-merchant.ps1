# =========================================================
# TEST: Buat akun Admin Merchant + login sebagai Admin Merchant
# Jalankan baris per baris (atau blok per blok) di PowerShell,
# BUKAN sekali klik run semua -- supaya kamu bisa lihat hasil tiap langkah.
# =========================================================

# 1. Login sebagai Super Admin -> ambil token
$superAdminLogin = Invoke-RestMethod -Uri "http://localhost:5000/api/auth/staff-login" `
  -Method POST -ContentType "application/json" `
  -Body (@{ email = "admin@reservin.demo"; password = "password123" } | ConvertTo-Json)

$superAdminToken = $superAdminLogin.token
Write-Host "Super Admin token OK. admin_type:" $superAdminLogin.user.admin_type

# 2. Lihat daftar merchant yang ada, ambil salah satu merchant_uuid
$merchants = Invoke-RestMethod -Uri "http://localhost:5000/api/admin/merchants" `
  -Method GET -Headers @{ Authorization = "Bearer $superAdminToken" }

$merchants.data | Select-Object merchant_uuid, name

# Ganti nilai di bawah ini dengan merchant_uuid yang mau dipakai
# (copy dari hasil Select-Object di atas)
$targetMerchantUuid = "ISI_MERCHANT_UUID_DI_SINI"

# 3. Buat akun Admin Merchant untuk merchant tersebut
$createAdmin = Invoke-RestMethod -Uri "http://localhost:5000/api/admin/admins" `
  -Method POST -ContentType "application/json" `
  -Headers @{ Authorization = "Bearer $superAdminToken" } `
  -Body (@{
      name = "Admin Merchant Test"
      phone_number = "081234000000"
      email = "admin.merchant@reservin.demo"
      password = "password123"
      merchant_uuid = $targetMerchantUuid
  } | ConvertTo-Json)

$createAdmin

# 4. Login sebagai Admin Merchant yang baru dibuat
$merchantAdminLogin = Invoke-RestMethod -Uri "http://localhost:5000/api/auth/staff-login" `
  -Method POST -ContentType "application/json" `
  -Body (@{ email = "admin.merchant@reservin.demo"; password = "password123" } | ConvertTo-Json)

Write-Host "Login berhasil sebagai:" $merchantAdminLogin.user.name
Write-Host "admin_type:" $merchantAdminLogin.user.admin_type
Write-Host "merchant_uuid:" $merchantAdminLogin.user.merchant_uuid

$merchantAdminToken = $merchantAdminLogin.token

# 5. Coba akses endpoint khusus Super Admin -> HARUS gagal (403)
try {
  Invoke-RestMethod -Uri "http://localhost:5000/api/admin/owners" `
    -Method GET -Headers @{ Authorization = "Bearer $merchantAdminToken" }
} catch {
  Write-Host "Ditolak seperti seharusnya. Status:" $_.Exception.Response.StatusCode
}
