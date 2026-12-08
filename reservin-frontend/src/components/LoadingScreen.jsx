// Layar loading singkat yang muncul setelah klik "Lanjutkan" di Intro,
// sebelum masuk ke Beranda. Cuma estetika/transisi -- tidak menunggu data
// apapun dari server, durasinya tetap (lihat LOADING_DURATION_MS di Landing.jsx).

export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 bg-court flex flex-col items-center justify-center z-50 animate-fade-in">
      <div className="relative w-16 h-16 mb-6">
        <div className="absolute inset-0 rounded-full border-4 border-chalk/10" />
        <div className="absolute inset-0 rounded-full border-4 border-ember border-t-transparent animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center font-display font-bold text-chalk text-sm tracking-wide">
          RI
        </div>
      </div>

      <p className="font-display text-chalk/60 text-xs tracking-[0.25em] uppercase mb-3">
        Menyiapkan halaman
      </p>

      <div className="w-48 h-1 bg-chalk/10 rounded-full overflow-hidden">
        <div className="h-full bg-ember rounded-full animate-loading-bar" />
      </div>
    </div>
  );
}