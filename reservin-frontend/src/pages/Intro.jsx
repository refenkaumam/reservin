// Halaman intro/splash pertama yang dilihat pengunjung -- deskripsi singkat
// tentang Reservin dengan animasi masuk bertahap (staggered fade-in-up),
// diakhiri tombol "Lanjutkan" yang memicu transisi loading ke Beranda.
// Lihat Landing.jsx untuk alur lengkapnya (Intro -> Loading -> Home).

import { usePointerParallax } from "../hooks/useParallax";

const HIGHLIGHTS = ["Jadwal Real-time", "Booking Instan", "Pembayaran Aman"];

export default function Intro({ onContinue }) {
  const pos = usePointerParallax(36);

  return (
    <div className="fixed inset-0 bg-court text-chalk flex items-center justify-center overflow-hidden z-50">
      {/* Lapisan kedalaman parallax garis lapangan */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none transition-transform duration-200 ease-out will-change-transform"
        style={{ transform: `translate3d(${pos.x * -0.9}px, ${pos.y * -0.9}px, 0)` }}
      >
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full border-2 border-chalk/20 animate-[spin_70s_linear_infinite]" />
        <div className="hidden md:block absolute inset-y-0 left-1/2 w-px bg-chalk/15" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full border border-chalk/10" />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none transition-transform duration-200 ease-out will-change-transform"
        style={{ transform: `translate3d(${pos.x * 1.2}px, ${pos.y * 1.2}px, 0)` }}
      >
        <div
          className="absolute -bottom-32 -right-16 w-[26rem] h-[26rem] rounded-full border-2 border-ember/35 animate-[spin_90s_linear_infinite]"
          style={{ animationDirection: "reverse" }}
        />
        <div className="absolute top-1/4 right-12 w-28 h-28 rounded-full border-2 border-chalk/15 animate-[spin_50s_linear_infinite]" />
      </div>

      <div
        className="relative max-w-lg mx-auto px-6 text-center transition-transform duration-200 ease-out will-change-transform"
        style={{ transform: `translate3d(${pos.x * 0.22}px, ${pos.y * 0.22}px, 0)` }}
      >
        <p
          className="font-body text-xs tracking-[0.3em] uppercase text-ember mb-4 animate-fade-in-up"
          style={{ animationDelay: "0.1s" }}
        >
          Platform Reservasi Lapangan Olahraga
        </p>

        <h1
          className="font-display text-5xl sm:text-6xl font-bold mb-6 animate-fade-in-up"
          style={{ animationDelay: "0.25s" }}
        >
          RESERV<span className="text-ember">IN</span>
        </h1>

        <p
          className="text-chalk/80 leading-relaxed mb-8 animate-fade-in-up"
          style={{ animationDelay: "0.4s" }}
        >
          Reservin menghubungkan kamu dengan berbagai lapangan basket, futsal, padel,
          dan olahraga lainnya. Cek jadwal kosong secara real-time, booking dalam hitungan
          detik, dan bayar langsung lewat aplikasi tanpa perlu telepon atau
          datang langsung ke lokasi.
        </p>

        <div
          className="flex flex-wrap justify-center gap-2.5 mb-10 animate-fade-in-up"
          style={{ animationDelay: "0.55s" }}
        >
          {HIGHLIGHTS.map((f) => (
            <span
              key={f}
              className="text-xs font-medium px-3 py-1.5 rounded-full border border-chalk/20 text-chalk/80"
            >
              {f}
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="btn-smooth animate-fade-in-up bg-ember hover:bg-ember-dark text-ink font-display font-semibold tracking-wide px-9 py-3 rounded-md min-h-[48px]"
          style={{ animationDelay: "0.7s" }}
        >
          Lanjutkan
        </button>
      </div>
    </div>
  );
}