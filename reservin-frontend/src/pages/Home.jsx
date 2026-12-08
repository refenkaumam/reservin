import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import ServiceCard from "../components/ServiceCard";
import Reveal from "../components/Reveal";
import { useScrollParallax } from "../hooks/useParallax";

const HIGHLIGHTS = [
  {
    code: "01",
    title: "Cek Jadwal Real-time",
    desc: "Lihat langsung jam kosong tiap lapangan tanpa perlu telepon atau chat admin venue.",
  },
  {
    code: "02",
    title: "Slot Langsung Terkunci",
    desc: "Pilih tanggal, jam main, dan selesaikan pembayaran agar jadwal langsung aman.",
  },
  {
    code: "03",
    title: "Pembayaran Terintegrasi",
    desc: "Transaksi diproses lewat payment gateway dengan beragam metode pembayaran.",
  },
  {
    code: "04",
    title: "Riwayat Pesanan Rapi",
    desc: "Semua status booking dan bukti transaksi tersimpan di halaman Riwayat Saya.",
  },
];

const FLOW = [
  {
    step: "01",
    title: "Pilih Lapangan",
    desc: "Filter berdasarkan cabang olahraga atau cari venue terdekat.",
  },
  {
    step: "02",
    title: "Tentukan Jam Main",
    desc: "Cek ketersediaan slot per jam sesuai jadwal tim kamu.",
  },
  {
    step: "03",
    title: "Bayar & Langsung Main",
    desc: "Konfirmasi pembayaran otomatis, tinggal datang ke lapangan.",
  },
];

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [popularServices, setPopularServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const heroBgParallax = useScrollParallax(0.45, 180);
  const heroFgParallax = useScrollParallax(-0.14, 60);

  useEffect(() => {
    async function fetchPromoData() {
      try {
        const [categoriesRes, servicesRes] = await Promise.all([
          api.get("/categories"),
          api.get("/services"),
        ]);
        setCategories(categoriesRes.data.data || []);
        setPopularServices((servicesRes.data.data || []).slice(0, 3));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchPromoData();
  }, []);

  return (
    <div>
      {/* Hero dengan motif garis lapangan & multi-layer scroll parallax */}
      <section className="bg-court text-chalk relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none will-change-transform"
          style={{ transform: `translate3d(0, ${heroBgParallax}px, 0)` }}
        >
          <div className="absolute w-96 h-96 border-4 border-chalk/20 rounded-full -top-24 -left-24" />
          <div className="absolute w-[28rem] h-[28rem] border-4 border-ember/30 rounded-full -bottom-36 -right-16" />
          <div className="hidden md:block absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 border-2 border-chalk/10 rounded-full" />
          <div className="hidden md:block absolute inset-y-0 left-1/2 w-px bg-chalk/15" />
        </div>
        <div
          className="relative max-w-6xl mx-auto px-6 py-20 md:py-28 text-center will-change-transform"
          style={{ transform: `translate3d(0, ${heroFgParallax}px, 0)` }}
        >
          <Reveal delay={0}>
            <p className="uppercase tracking-widest text-ember text-xs sm:text-sm font-semibold mb-4">
              Platform Reservasi Lapangan Olahraga
            </p>
          </Reveal>
          <Reveal delay={100}>
            <h1 className="font-display text-4xl md:text-6xl font-bold mb-5 leading-tight">
              Main Kapan Saja, <span className="text-ember">Booking Tanpa Ribet</span>
            </h1>
          </Reveal>
          <Reveal delay={180}>
            <p className="text-chalk/80 max-w-xl mx-auto mb-10 text-base sm:text-lg">
              Reservin menghubungkan kamu dengan berbagai lapangan basket, futsal,
              padel, dan olahraga lainnya. Cek jadwal kosong dan amankan slot mainmu
              dalam hitungan detik.
            </p>
          </Reveal>
          <Reveal delay={260}>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/cari"
                className="btn-smooth bg-ember hover:bg-ember-dark text-ink font-semibold px-8 py-3.5 rounded-md min-h-[48px] inline-flex items-center justify-center w-full sm:w-auto"
              >
                Cari Lapangan Sekarang
              </Link>
              <Link
                to="/register"
                className="btn-smooth border border-chalk/40 hover:border-chalk text-chalk font-medium px-8 py-3.5 rounded-md min-h-[48px] inline-flex items-center justify-center w-full sm:w-auto"
              >
                Buat Akun Gratis
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Kategori olahraga */}
      {!loading && categories.length > 0 && (
        <section className="max-w-6xl mx-auto px-6 py-12 border-b border-line/70">
          <Reveal>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink shrink-0">
                Pilih Jenis Olahraga
              </h2>
              <div className="flex flex-wrap gap-2.5">
                {categories.map((cat) => (
                  <Link
                    key={cat.service_category_uuid}
                    to={`/cari?category=${cat.service_category_uuid}`}
                    className="btn-smooth bg-white border border-line hover:border-court hover:bg-court-soft text-ink font-medium text-sm px-4 py-2.5 rounded-md min-h-[44px] inline-flex items-center"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {/* Kenapa Reservin — tata letak asimetris agar ritme tidak monoton */}
      <section className="bg-chalk py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <Reveal className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-ember-text mb-2">
              Dirancang untuk Pemain & Venue
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-ink mb-4 leading-tight">
              Satu Alur dari Cek Jadwal Sampai Masuk Lapangan
            </h2>
            <p className="text-ink/75 text-base leading-relaxed mb-6">
              Tidak perlu lagi bolak-balik chat admin untuk tanya jam kosong. Semua
              ketersediaan slot, tarif per jam, dan status pembayaran tampil jelas di
              satu tempat.
            </p>
            <Link
              to="/cari"
              className="btn-smooth inline-flex items-center bg-court hover:bg-court-dark text-chalk font-medium text-sm px-6 py-3 rounded-md min-h-[44px]"
            >
              Lihat Lapangan Tersedia
            </Link>
          </Reveal>

          <div className="lg:col-span-7 divide-y divide-line border-y border-line bg-white rounded-lg overflow-hidden">
            {HIGHLIGHTS.map((item, idx) => (
              <Reveal key={item.code} delay={idx * 70}>
                <div className="p-5 sm:p-6 flex items-start gap-4 hover:bg-court-soft/40 transition-colors">
                  <span className="font-display text-xl font-bold text-ember-text shrink-0 w-8">
                    {item.code}
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-ink mb-1">
                      {item.title}
                    </h3>
                    <p className="text-sm text-ink/70 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Alur singkat di atas strip lapangan */}
      <section className="bg-white border-y border-line py-14">
        <div className="max-w-6xl mx-auto px-6">
          <Reveal>
            <h2 className="font-display text-2xl font-semibold text-ink mb-8">
              Alur Pemesanan
            </h2>
          </Reveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {FLOW.map((item, idx) => (
              <Reveal key={item.step} delay={idx * 90}>
                <div className="border-l-2 border-court pl-4 py-1">
                  <span className="font-display text-sm font-bold text-ember-text tracking-wider">
                    LANGKAH {item.step}
                  </span>
                  <h3 className="font-display text-xl font-semibold text-ink mt-1 mb-1.5">
                    {item.title}
                  </h3>
                  <p className="text-sm text-ink/70">{item.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Lapangan populer */}
      {!loading && popularServices.length > 0 && (
        <section className="bg-chalk py-16">
          <div className="max-w-6xl mx-auto px-6">
            <Reveal>
              <div className="flex items-center justify-between mb-8 gap-4">
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink">
                  Lapangan Populer
                </h2>
                <Link
                  to="/cari"
                  className="text-ember-text font-semibold text-sm hover:underline min-h-[44px] inline-flex items-center"
                >
                  Lihat Semua Lapangan
                </Link>
              </div>
            </Reveal>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {popularServices.map((service, idx) => (
                <Reveal key={service.service_uuid} delay={idx * 90}>
                  <ServiceCard service={service} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA penutup */}
      <section className="bg-court text-chalk">
        <div className="max-w-6xl mx-auto px-6 py-16 flex flex-col md:flex-row items-center justify-between gap-6">
          <Reveal>
            <div className="text-center md:text-left">
              <h2 className="font-display text-2xl md:text-3xl font-bold mb-2">
                Siap Booking Lapangan Favoritmu?
              </h2>
              <p className="text-chalk/80 max-w-lg">
                Pilih venue, kunci jam mainmu, dan datang langsung ke lapangan tanpa antre.
              </p>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <Link
              to="/cari"
              className="btn-smooth inline-flex items-center justify-center bg-ember hover:bg-ember-dark text-ink font-semibold px-8 py-3.5 rounded-md min-h-[48px] shrink-0"
            >
              Mulai Cari Lapangan
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Footer ringkas sesuai halaman nyata */}
      <footer className="bg-court-dark text-chalk/75 border-t border-chalk/10">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <span className="font-display text-lg font-bold text-chalk tracking-wide">
            RESERV<span className="text-ember">IN</span>
          </span>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link to="/" className="hover:text-chalk transition-colors">
              Beranda
            </Link>
            <Link to="/cari" className="hover:text-chalk transition-colors">
              Cari Lapangan
            </Link>
            <Link to="/login" className="hover:text-chalk transition-colors">
              Masuk
            </Link>
            <Link to="/register" className="hover:text-chalk transition-colors">
              Daftar
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
