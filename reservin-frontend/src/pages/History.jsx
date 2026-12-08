import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const STATUS_LABEL = {
  pending_payment: { text: "Menunggu Pembayaran", className: "bg-amber-50 text-amber-700 border-amber-200" },
  pending_confirmation: { text: "Menunggu Konfirmasi Merchant", className: "bg-blue-50 text-blue-700 border-blue-200" },
  confirmed: { text: "Terkonfirmasi", className: "bg-green-50 text-green-700 border-green-200" },
  cancelled: { text: "Dibatalkan", className: "bg-red-50 text-red-700 border-red-200" },
  completed: { text: "Selesai", className: "bg-court/10 text-court border-court/20" },
};

function StatusBadge({ status }) {
  const info = STATUS_LABEL[status] || {
    text: status,
    className: "bg-line/30 text-ink/60 border-line",
  };
  return (
    <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${info.className}`}>
      {info.text}
    </span>
  );
}

function formatDateTime(value) {
  if (!value) return "-";
  const d = new Date(value);
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function History() {
  const { customer } = useAuth();
  const navigate = useNavigate();

  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payingId, setPayingId] = useState(null);
  const [payError, setPayError] = useState("");

  useEffect(() => {
    if (!customer) {
      navigate("/login");
      return;
    }
    fetchHistory();
  }, [customer, navigate]);

  async function fetchHistory() {
    try {
      const res = await api.get("/reservations/my");
      setReservations(res.data.data || []);
    } catch (err) {
      console.error(err);
      setError("Gagal memuat riwayat pesanan. Coba muat ulang halaman.");
    } finally {
      setLoading(false);
    }
  }

  async function handleContinuePayment(reservHUuid) {
    setPayError("");
    setPayingId(reservHUuid);

    try {
      const res = await api.post(`/reservations/${reservHUuid}/continue-payment`);
      const { snap_token } = res.data;

      if (!window.snap) {
        setPayError("Payment gateway belum siap dimuat. Muat ulang halaman lalu coba lagi.");
        setPayingId(null);
        return;
      }

      window.snap.pay(snap_token, {
        onSuccess: () => {
          setPayingId(null);
          fetchHistory();
        },
        onPending: () => {
          setPayingId(null);
          fetchHistory();
        },
        onError: () => {
          setPayError("Pembayaran gagal diproses. Silakan coba lagi.");
          setPayingId(null);
        },
        onClose: () => {
          setPayingId(null);
        },
      });
    } catch (err) {
      setPayError(err.response?.data?.message || "Gagal melanjutkan pembayaran.");
      setPayingId(null);
      // Mungkin statusnya sudah berubah (misal barusan dibayar/dibatalkan) -> refresh
      fetchHistory();
    }
  }

  if (!customer) return null;

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <h1 className="font-display text-2xl md:text-3xl font-bold text-ink mb-1">
        Riwayat Pesanan
      </h1>
      <p className="text-ink/60 mb-8">
        Semua reservasi yang pernah kamu buat, beserta status pembayarannya.
      </p>

      {loading && <p className="text-ink/60">Memuat riwayat...</p>}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm mb-6">
          {error}
        </div>
      )}

      {payError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm mb-6">
          {payError}
        </div>
      )}

      {!loading && !error && reservations.length === 0 && (
        <div className="bg-white border border-line rounded-lg p-10 text-center">
          <p className="text-ink/60 mb-4">Kamu belum punya riwayat pesanan.</p>
          <Link
            to="/cari"
            className="inline-block bg-ember hover:bg-ember-dark text-white font-medium px-6 py-2.5 rounded-md transition-colors"
          >
            Cari Lapangan Sekarang
          </Link>
        </div>
      )}

      <div className="space-y-4">
        {reservations.map((order) => (
          <div
            key={order.reserv_h_uuid}
            className="bg-white border border-line rounded-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3 bg-chalk border-b border-line">
              <div>
                <p className="text-xs text-ink/50">Kode Booking</p>
                <p className="font-display font-semibold text-court">
                  {order.reserv_h_code}
                </p>
              </div>
              <StatusBadge status={order.status} />
            </div>

            <div className="px-5 py-4">
              {order.items.map((item, idx) => (
                <div
                  key={idx}
                  className={`flex items-center justify-between ${
                    idx > 0 ? "mt-3 pt-3 border-t border-line/60" : ""
                  }`}
                >
                  <div>
                    <p className="font-medium text-ink">{item.service_name || "Layanan"}</p>
                    <p className="text-sm text-ink/60">{item.merchant_name}</p>
                    <p className="text-sm text-ink/50">
                      {formatDateTime(item.start_reserv_date)} –{" "}
                      {item.end_reserv_date &&
                        new Date(item.end_reserv_date).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                    </p>
                  </div>
                  <p className="font-display font-semibold text-ink whitespace-nowrap ml-4">
                    Rp{Number(item.total_amount).toLocaleString("id-ID")}
                  </p>
                </div>
              ))}

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-line">
                <div className="text-sm text-ink/60">
                  {order.payment_method && (
                    <span>
                      {order.payment_method === "cash" ? "Bayar di Tempat" : "Online"} ·{" "}
                    </span>
                  )}
                  {order.payment_status && (
                    <span className="capitalize">{order.payment_status}</span>
                  )}
                </div>
                <p className="font-display text-lg font-bold text-court">
                  Rp{Number(order.total_amount).toLocaleString("id-ID")}
                </p>
              </div>

              {order.status === "pending_confirmation" && (
                <p className="mt-3 text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-md px-3 py-2">
                  Slot ini belum terkunci sepenuhnya -- kalau ada customer lain yang bayar
                  online duluan di jam yang sama, reservasi ini bisa otomatis dibatalkan.
                  Segera hubungi venue untuk konfirmasi.
                </p>
              )}

              {order.status === "pending_payment" && (
                <button
                  onClick={() => handleContinuePayment(order.reserv_h_uuid)}
                  disabled={payingId === order.reserv_h_uuid}
                  className="w-full mt-3 bg-ember hover:bg-ember-dark text-white font-medium py-2.5 rounded-md transition-colors disabled:opacity-60"
                >
                  {payingId === order.reserv_h_uuid ? "Memproses..." : "Lanjutkan Pembayaran"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}