import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api/axios";
import ServiceCard from "../components/ServiceCard";
import { useScrollParallax } from "../hooks/useParallax";

export default function Services() {
  const [searchParams] = useSearchParams();
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState(searchParams.get("category") || "all");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const headerParallax = useScrollParallax(0.4, 120);

  useEffect(() => {
    async function fetchInitialData() {
      try {
        const [servicesRes, categoriesRes] = await Promise.all([
          api.get("/services"),
          api.get("/categories"),
        ]);
        setServices(servicesRes.data.data || []);
        setCategories(categoriesRes.data.data || []);
      } catch (err) {
        console.error(err);
        setError(
          "Gagal memuat data. Pastikan backend sedang berjalan di http://localhost:5000."
        );
      } finally {
        setLoading(false);
      }
    }
    fetchInitialData();
  }, []);

  const filteredServices = services.filter((service) => {
    const matchCategory =
      activeCategory === "all" || service.service_category_uuid === activeCategory;
    const matchSearch =
      service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      service.merchant_name?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCategory && matchSearch;
  });

  return (
    <div>
      {/* Header pencarian dengan parallax garis lapangan */}
      <section className="bg-court text-chalk relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none will-change-transform"
          style={{ transform: `translate3d(0, ${headerParallax}px, 0)` }}
        >
          <div className="absolute w-72 h-72 border-4 border-chalk/20 rounded-full -top-24 -right-16" />
          <div className="absolute w-64 h-64 border-2 border-ember/35 rounded-full -bottom-24 -left-16" />
        </div>
        <div className="relative max-w-6xl mx-auto px-6 py-12 text-center">
          <h1 className="font-display text-3xl md:text-4xl font-bold mb-3">
            Cari <span className="text-ember">Lapangan</span>
          </h1>
          <p className="text-chalk/70 max-w-xl mx-auto mb-6">
            Cari slot kosong dan amankan jadwal main kamu dalam hitungan detik.
          </p>

          {/* Search bar */}
          <div className="max-w-xl mx-auto">
            <label htmlFor="search-venue" className="sr-only">
              Cari nama lapangan atau venue
            </label>
            <input
              id="search-venue"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama lapangan atau venue..."
              className="w-full px-5 py-3 rounded-md text-ink placeholder:text-ink/50 focus:outline-none focus:ring-2 focus:ring-ember min-h-[48px]"
            />
          </div>
        </div>
      </section>

      {/* Filter kategori */}
      <section className="max-w-6xl mx-auto px-6 pt-8">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory("all")}
            className={`btn-smooth px-4 py-2 rounded-md text-sm font-semibold min-h-[44px] ${
              activeCategory === "all"
                ? "bg-ember text-ink"
                : "bg-white border border-line text-ink/80 hover:border-court hover:bg-court-soft"
            }`}
          >
            Semua
          </button>
          {categories.map((cat) => (
            <button
              type="button"
              key={cat.service_category_uuid}
              onClick={() => setActiveCategory(cat.service_category_uuid)}
              className={`btn-smooth px-4 py-2 rounded-md text-sm font-semibold min-h-[44px] ${
                activeCategory === cat.service_category_uuid
                  ? "bg-ember text-ink"
                  : "bg-white border border-line text-ink/80 hover:border-court hover:bg-court-soft"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </section>

      {/* Daftar layanan */}
      <section className="max-w-6xl mx-auto px-6 py-10">
        <h2 className="font-display text-2xl font-semibold text-ink mb-6">
          Lapangan Tersedia
          {!loading && (
            <span className="text-base font-normal text-ink/50 ml-2">
              ({filteredServices.length} hasil)
            </span>
          )}
        </h2>

        {loading && <p className="text-ink/60">Memuat data...</p>}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
            {error}
          </div>
        )}

        {!loading && !error && filteredServices.length === 0 && (
          <div className="bg-white border border-line rounded-lg p-8 text-center text-ink/60">
            Tidak ada lapangan yang cocok dengan pencarian/filter kamu.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredServices.map((service) => (
            <ServiceCard key={service.service_uuid} service={service} />
          ))}
        </div>
      </section>
    </div>
  );
}
