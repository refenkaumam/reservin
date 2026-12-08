import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import staffApi from "../../api/staffAxios";
import { formatCurrency } from "../../utils/format";

export default function OwnerDashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchSummary() {
      try {
        const res = await staffApi.get("/owner/summary");
        setSummary(res.data.data);
      } catch (err) {
        console.error(err);
        setError("Gagal memuat ringkasan.");
      } finally {
        setLoading(false);
      }
    }
    fetchSummary();
  }, []);

  const cards = summary
    ? [
        { label: "Total Layanan", value: summary.total_services, to: "/owner/services" },
        { label: "Menunggu Pembayaran", value: summary.pending_orders, to: "/owner/orders" },
        { label: "Orderan Terkonfirmasi", value: summary.confirmed_orders, to: "/owner/orders" },
        {
          label: "Pendapatan Bulan Ini",
          value: formatCurrency(summary.revenue_this_month),
          to: "/owner/orders",
          highlight: true,
        },
      ]
    : [];

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink mb-1">Ringkasan</h1>
      <p className="text-ink/60 mb-8">Ikhtisar performa venue kamu di Reservin.</p>

      {loading && <p className="text-ink/60">Memuat data...</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((c) => (
            <Link
              key={c.label}
              to={c.to}
              className="bg-white border border-line rounded-lg p-5 hover:shadow-md transition-shadow"
            >
              <p className="text-sm text-ink/50 mb-2">{c.label}</p>
              <p
                className={`font-display text-2xl font-bold ${
                  c.highlight ? "text-ember" : "text-ink"
                }`}
              >
                {c.value}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
