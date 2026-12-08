import { useEffect, useState } from "react";

// Loading overlay berbasis PERSENTASE (bukan logo), dipakai di SEMUA
// perpindahan halaman di seluruh web -- baik transisi Intro->Beranda
// (lihat Landing.jsx) maupun tiap navigasi antar route (lihat App.jsx).
// Progress 0->100% berjalan selama DURATION_MS, lalu overlay fade-out
// (mengungkap halaman baru di baliknya) sebelum benar-benar hilang.

const DURATION_MS = 7000;
const FADE_MS = 700;

export default function PercentLoader({ onDone }) {
  const [percent, setPercent] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    let raf;
    const start = performance.now();

    function tick(now) {
      const elapsed = now - start;
      const pct = Math.min(100, Math.floor((elapsed / DURATION_MS) * 100));
      setPercent(pct);

      if (elapsed < DURATION_MS) {
        raf = requestAnimationFrame(tick);
      } else {
        setFading(true);
        setTimeout(() => onDone?.(), FADE_MS);
      }
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      className={`fixed inset-0 bg-court z-[100] flex flex-col items-center justify-center transition-opacity ease-out ${
        fading ? "opacity-0 duration-700" : "opacity-100 duration-200"
      }`}
    >
      <div className="font-display text-6xl sm:text-7xl font-bold text-chalk tabular-nums mb-5">
        {percent}%
      </div>

      <div className="w-56 h-1.5 bg-chalk/10 rounded-full overflow-hidden">
        <div
          className="h-full bg-ember rounded-full"
          style={{ width: `${percent}%`, transition: "width 80ms linear" }}
        />
      </div>

      <p className="mt-4 text-chalk/50 text-xs tracking-[0.25em] uppercase">
        Memuat halaman
      </p>
    </div>
  );
}