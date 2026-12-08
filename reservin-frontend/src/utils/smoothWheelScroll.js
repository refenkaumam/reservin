// Smooth scroll berbasis JS untuk scroll roda mouse/touchpad -- CSS
// `scroll-behavior: smooth` cuma jalan buat lompatan (anchor link / scroll
// terprogram), TIDAK untuk scroll roda mouse biasa. Ini yang bikin scroll
// roda mouse kerasa "momentum"/halus, mirip trackpad Mac.
//
// Dipasang sekali di main.jsx untuk seluruh aplikasi. Otomatis nggak ikut
// campur kalau target scroll ada di dalam elemen yang punya scroll sendiri
// (misal modal, dropdown, tabel dengan overflow-y) -- supaya nggak merusak
// scroll di dalam komponen lain.

export function initSmoothWheelScroll() {
  // Hormati orang yang mengaktifkan "reduce motion" di OS/browser-nya.
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReducedMotion) return;

  let targetY = window.scrollY;
  let currentY = window.scrollY;
  let ticking = false;
  const EASE = 0.12; // 0-1, makin kecil makin "berat"/halus, makin besar makin responsif

  function hasOwnScroll(el) {
    while (el && el !== document.body && el !== document.documentElement) {
      const style = window.getComputedStyle(el);
      const overflowY = style.overflowY;
      if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight) {
        return true;
      }
      el = el.parentElement;
    }
    return false;
  }

  function onWheel(e) {
    // Kalau scroll-nya terjadi di dalam elemen yang punya scroll sendiri
    // (modal, dropdown, tabel overflow), biarkan browser handle normal --
    // jangan diintersep, supaya scroll di dalam sana tetap natural.
    if (hasOwnScroll(e.target)) return;

    e.preventDefault();
    const maxY = document.documentElement.scrollHeight - window.innerHeight;
    targetY = Math.min(Math.max(targetY + e.deltaY, 0), maxY);

    if (!ticking) {
      ticking = true;
      requestAnimationFrame(animate);
    }
  }

  function animate() {
    currentY += (targetY - currentY) * EASE;
    if (Math.abs(targetY - currentY) < 0.5) {
      currentY = targetY;
      window.scrollTo(0, currentY);
      ticking = false;
      return;
    }
    window.scrollTo(0, currentY);
    requestAnimationFrame(animate);
  }

  // Kalau user scroll manual pakai scrollbar/keyboard, sinkronkan target
  // biar nggak "ketarik balik" ke posisi lama waktu wheel dipakai lagi.
  function onScroll() {
    if (!ticking) {
      targetY = window.scrollY;
      currentY = window.scrollY;
    }
  }

  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("scroll", onScroll, { passive: true });

  return () => {
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("scroll", onScroll);
  };
}