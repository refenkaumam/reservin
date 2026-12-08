# Reservin Backend

API untuk platform multi-reservasi Reservin (lapangan basket, padel, dll).

## Cara Menjalankan (Lokal)

1. Install dependencies:
   ```
   npm install
   ```

2. Salin `.env.example` jadi `.env`, lalu isi kredensial database MySQL kamu:
   ```
   cp .env.example .env
   ```

3. Buat database MySQL bernama `reservin`, lalu jalankan file skema:
   ```
   mysql -u root -p reservin < reservin_schema_mysql.sql
   ```
   (file `reservin_schema_mysql.sql` ada di folder proyek terpisah — pindahkan ke sini atau sesuaikan path)

4. Jalankan server (mode development, auto-restart saat ada perubahan):
   ```
   npm run dev
   ```

5. Cek server hidup: buka `http://localhost:5000/api/health`

## Struktur Folder

```
reservin-backend/
├── server.js              # entry point
├── src/
│   ├── app.js              # setup Express app & routing utama
│   ├── config/
│   │   └── db.js            # koneksi ke MySQL
│   ├── middleware/
│   │   └── auth.middleware.js  # verifikasi JWT + cek blacklist token
│   ├── controllers/
│   │   ├── auth.controller.js     # register, login, logout
│   │   └── service.controller.js  # CRUD layanan/lapangan
│   └── routes/
│       ├── auth.routes.js
│       └── service.routes.js
```

## Endpoint yang Sudah Tersedia

| Method | Endpoint              | Keterangan                        | Butuh Login? |
|--------|------------------------|------------------------------------|--------------|
| GET    | /api/health            | Cek server hidup                   | Tidak        |
| POST   | /api/auth/register     | Daftar customer baru               | Tidak        |
| POST   | /api/auth/login        | Login, dapat token JWT             | Tidak        |
| POST   | /api/auth/logout       | Logout (blacklist token)           | Ya           |
| GET    | /api/services          | Lihat daftar layanan/lapangan      | Tidak        |
| GET    | /api/services/:id      | Detail 1 layanan                   | Tidak        |
| POST   | /api/services          | Tambah layanan baru                | Ya           |
| PUT    | /api/services/:id      | Update layanan                     | Ya           |
| DELETE | /api/services/:id      | Hapus layanan                      | Ya           |

## Pola yang Dipakai (Contoh untuk Modul Lain)

Setiap modul (auth, services) punya 3 lapisan:
1. **routes** — daftar URL & method HTTP apa yang dilayani
2. **controllers** — logika: baca request, query ke database, kirim response
3. **middleware** — pengecekan sebelum masuk controller (misal: sudah login?)

Untuk bikin modul baru (misal `merchants`, `reserv_h`), ikuti pola yang sama seperti `service.controller.js` dan `service.routes.js`.

## Langkah Selanjutnya

- [ ] Modul `merchants` (CRUD venue)
- [ ] Modul `cart` (keranjang sebelum booking)
- [ ] Modul `reserv_h` + `reserv_d` (proses booking)
- [ ] Modul `reserv_payment` (pembayaran)
- [ ] Role-based access (bedakan customer / owner / admin)
