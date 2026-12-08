# Reservin Frontend

Aplikasi React (Vite) untuk platform reservasi Reservin.

## Cara Menjalankan

1. Pastikan **backend sudah jalan** dulu di `http://localhost:5000` (lihat proyek `reservin-backend`).

2. Install dependencies:
   ```
   npm install
   ```

3. Salin `.env.example` jadi `.env` (biasanya tidak perlu diubah kalau backend jalan di localhost:5000):
   ```
   cp .env.example .env
   ```

4. Jalankan:
   ```
   npm run dev
   ```

5. Buka browser ke alamat yang muncul di terminal (biasanya `http://localhost:5173`)

## Halaman yang Tersedia

- `/` — Daftar lapangan/layanan (ambil data dari `GET /api/services`)
- `/login` — Login customer
- `/register` — Registrasi customer baru

## Struktur Folder

```
src/
├── main.jsx           # entry point
├── App.jsx            # routing utama
├── index.css          # Tailwind + style global
├── api/
│   └── axios.js         # koneksi ke backend, otomatis sertakan token
├── context/
│   └── AuthContext.jsx  # status login (siapa yang sedang masuk)
├── components/
│   ├── Navbar.jsx
│   └── ServiceCard.jsx
└── pages/
    ├── Services.jsx      # beranda/daftar lapangan
    ├── Login.jsx
    └── Register.jsx
```

## Tema Visual

- Warna utama **hijau lapangan** (`court`), aksen **oranye bola** (`ember`), background **putih chalk** (`chalk`)
- Font judul: **Oswald** (gaya scoreboard/olahraga), font isi: **Inter**
- Semua token warna ada di `tailwind.config.js`, tinggal ubah di satu tempat kalau mau reskin

## Langkah Selanjutnya

- [ ] Halaman detail layanan + pilih jam (pakai data `master_slot_time`)
- [ ] Alur cart & checkout
- [ ] Halaman riwayat reservasi customer
- [ ] Dashboard khusus owner/admin (kelola merchant, services, jadwal)
