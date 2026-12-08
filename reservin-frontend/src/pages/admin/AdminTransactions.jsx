import { useEffect, useState } from "react";
import staffApi from "../../api/staffAxios";
import { formatCurrency, formatDateTime } from "../../utils/format";

const STATUS_TABS = [
  { value: "", label: "Semua" },
  { value: "pending_payment", label: "Menunggu Bayar" },
  { value: "confirmed", label: "Terkonfirmasi" },
  { value: "completed", label: "Selesai" },
  { value: "cancelled", label: "Dibatalkan" },
];

export default function AdminTransactions() {
  const [reservations, setReservations] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchReservations();
  }, [statusFilter]);

  async function fetchReservations() {
    setLoading(true);
    try {
      const res = await staffApi.get("/admin/reservations", {
        params: statusFilter ? { status: statusFilter } : {},
      });
      setReservations(res.data.data || []);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Gagal memuat transaksi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink mb-1">Transaksi &amp; Komisi</h1>
      <p className="text-ink/60 mb-6">
        Semua transaksi di platform beserta besaran komisi yang didapat Reservin.
      </p>

      <div className="flex flex-wrap gap-2 mb-6">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatusFilter(tab.value)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              statusFilter === tab.value
                ? "bg-court text-white border-court"
                : "bg-white text-ink/60 border-line hover:border-court"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading && <p className="text-ink/60">Memuat transaksi...</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <div className="bg-white border border-line rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-chalk text-ink/60 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Kode</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Tanggal</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Komisi</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {reservations.map((r) => (
                <tr key={r.reserv_h_uuid} className="border-t border-line">
                  <td className="px-4 py-3 font-medium text-court">{r.reserv_h_code}</td>
                  <td className="px-4 py-3 text-ink/60">{r.customer_name}</td>
                  <td className="px-4 py-3 text-ink/60">{formatDateTime(r.created_at)}</td>
                  <td className="px-4 py-3 text-ink/70">{formatCurrency(r.total_amount)}</td>
                  <td className="px-4 py-3 text-ember font-medium">
                    {r.commission_amount ? formatCurrency(r.commission_amount) : "-"}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs font-medium px-2 py-1 rounded-full bg-line/30 text-ink/70 capitalize">
                      {r.status.replace("_", " ")}
                    </span>
                  </td>
                </tr>
              ))}
              {reservations.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink/50">
                    Tidak ada transaksi untuk filter ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <p className="text-xs text-ink/40 px-4 py-3 border-t border-line">
            Menampilkan 200 transaksi terbaru.
          </p>
        </div>
      )}
    </div>
  );
}
