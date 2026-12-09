import { useEffect, useState } from "react";
import staffApi from "../../api/staffAxios";
import { formatCurrency, formatDateTime } from "../../utils/format";

// Versi Admin Merchant dari halaman "Orderan Masuk" milik Owner.
// Bedanya: dipanggil lewat /admin/merchant/reservations (bukan /owner/reservations),
// dan backend otomatis membatasi ke merchant milik Admin Merchant yang login
// (lihat req.staff.merchant_uuid di admin.controller.js).

const STATUS_TABS = [
  { value: "", label: "Semua" },
  { value: "pending_payment", label: "Menunggu Bayar" },
  { value: "pending_confirmation", label: "Menunggu Konfirmasi" },
  { value: "confirmed", label: "Terkonfirmasi" },
  { value: "completed", label: "Selesai" },
  { value: "cancelled", label: "Dibatalkan" },
];

export default function AdminMerchantOrders() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actingId, setActingId] = useState(null);

  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  async function fetchOrders() {
    setLoading(true);
    try {
      const res = await staffApi.get("/admin/merchant/reservations", {
        params: statusFilter ? { status: statusFilter } : {},
      });
      setOrders(res.data.data || []);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Gagal memuat orderan.");
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(reservHUuid, status, confirmMsg) {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setActingId(reservHUuid);
    try {
      await staffApi.patch(`/admin/merchant/reservations/${reservHUuid}/status`, { status });
      await fetchOrders();
    } catch (err) {
      alert(err.response?.data?.message || "Gagal memperbarui status.");
    } finally {
      setActingId(null);
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink mb-1">Orderan Masuk</h1>
      <p className="text-ink/60 mb-6">
        Reservasi yang masuk untuk merchant kamu. Membatalkan reservasi otomatis
        membuka kembali jam tersebut untuk dibooking pelanggan lain.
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

      {loading && <p className="text-ink/60">Memuat orderan...</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && orders.length === 0 && (
        <p className="text-ink/50 bg-white border border-line rounded-lg p-8 text-center">
          Belum ada orderan untuk filter ini.
        </p>
      )}

      <div className="space-y-3">
        {orders.map((order) => (
          <div key={order.reserv_h_uuid} className="bg-white border border-line rounded-lg p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
              <div>
                <p className="font-display font-semibold text-court">{order.reserv_h_code}</p>
                <p className="text-sm text-ink/60">
                  {order.customer_name} · {order.phone_number}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {order.payment_method === "cash" && (
                  <span className="text-xs font-medium px-2.5 py-1 rounded-full border bg-amber-50 text-amber-700 border-amber-200">
                    Bayar di Tempat
                  </span>
                )}
                <span className="text-xs font-medium px-2.5 py-1 rounded-full border bg-line/30 text-ink/70 capitalize">
                  {order.status === "pending_confirmation" ? "Menunggu Konfirmasi" : order.status.replace("_", " ")}
                </span>
              </div>
            </div>

            {order.items.map((item, idx) => (
              <div key={idx} className="text-sm text-ink/70 mb-1">
                {item.service_name} — {formatDateTime(item.start_reserv_date)}
              </div>
            ))}

            <div className="flex items-center justify-between mt-3 pt-3 border-t border-line">
              <p className="font-display font-bold text-ink">
                {formatCurrency(order.total_amount)}
              </p>

              <div className="flex gap-2">
                {["pending_payment", "pending_confirmation"].includes(order.status) && (
                  <button
                    disabled={actingId === order.reserv_h_uuid}
                    onClick={() => handleStatusChange(order.reserv_h_uuid, "confirmed")}
                    className="text-xs font-medium px-3 py-1.5 rounded-md bg-court text-white hover:bg-court-dark disabled:opacity-50"
                  >
                    Konfirmasi
                  </button>
                )}
                {["pending_payment", "pending_confirmation", "confirmed"].includes(order.status) && (
                  <button
                    disabled={actingId === order.reserv_h_uuid}
                    onClick={() =>
                      handleStatusChange(
                        order.reserv_h_uuid,
                        "cancelled",
                        "Batalkan reservasi ini? Jam yang sudah dibooking akan terbuka lagi."
                      )
                    }
                    className="text-xs font-medium px-3 py-1.5 rounded-md border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Batalkan
                  </button>
                )}
                {order.status === "confirmed" && (
                  <button
                    disabled={actingId === order.reserv_h_uuid}
                    onClick={() => handleStatusChange(order.reserv_h_uuid, "completed")}
                    className="text-xs font-medium px-3 py-1.5 rounded-md bg-ember text-white hover:bg-ember-dark disabled:opacity-50"
                  >
                    Tandai Selesai
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}