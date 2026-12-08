import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation, Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function pad2(n) {
  return String(n).padStart(2, "0");
}

function toDateValue(year, month, day) {
  return `${year}-${pad2(month + 1)}-${pad2(day)}`;
}

function getTodayValue() {
  const d = new Date();
  return toDateValue(d.getFullYear(), d.getMonth(), d.getDate());
}

// Bikin grid kalender 1 bulan: array angka 1..N diawali sel kosong (null)
// secukupnya biar tanggal 1 jatuh di kolom hari yang benar.
function buildMonthGrid(year, month) {
  const firstWeekday = new Date(year, month, 1).getDay(); // 0 = Minggu
  const totalDays = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let day = 1; day <= totalDays; day++) cells.push(day);
  return cells;
}

export default function ServiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { customer } = useAuth();

  const [service, setService] = useState(null);
  const [loadingService, setLoadingService] = useState(true);

  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-indexed
  const [selectedDate, setSelectedDate] = useState(getTodayValue());

  const monthGrid = buildMonthGrid(viewYear, viewMonth);
  const isPrevMonthDisabled =
    viewYear === today.getFullYear() && viewMonth === today.getMonth();

  function goPrevMonth() {
    if (isPrevMonthDisabled) return;
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlots, setSelectedSlots] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("online"); // 'online' | 'cash'

  const [booking, setBooking] = useState(false);
  const [error, setError] = useState("");
  const [successInfo, setSuccessInfo] = useState(null);

  // Ambil detail layanan
  useEffect(() => {
    async function fetchService() {
      try {
        const res = await api.get(`/services/${id}`);
        setService(res.data.data);
      } catch (err) {
        console.error(err);
        setError("Layanan tidak ditemukan.");
      } finally {
        setLoadingService(false);
      }
    }
    fetchService();
  }, [id]);

  // Ambil slot kosong setiap kali tanggal berubah
  useEffect(() => {
    if (!service) return;

    async function fetchSlots() {
      setLoadingSlots(true);
      setSelectedSlots([]);
      try {
        const res = await api.get("/reservations/available-slots", {
          params: { service_uuid: id, date: selectedDate },
        });
        setSlots(res.data.data || []);
      } catch (err) {
        console.error(err);
        setSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    }
    fetchSlots();
  }, [service, id, selectedDate]);

  function computeSlotAmount(slot) {
    if (!service) return 0;
    if (service.price_type === "hour") return (service.price * slot.duration_minutes) / 60;
    if (service.price_type === "minute") return service.price * slot.duration_minutes;
    return Number(service.price);
  }

  function toggleSlot(slot) {
    if (!slot.is_available) return;
    // Belum login -> langsung arahkan ke Login, bawa halaman ini sebagai
    // 'from' supaya begitu berhasil login, balik lagi ke sini (bukan reset
    // ke Beranda dan kehilangan konteks lapangan yang tadi mau dipesan).
    if (!customer) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    setSelectedSlots((prev) => {
      const exists = prev.some((s) => s.start_time === slot.start_time);
      if (exists) return prev.filter((s) => s.start_time !== slot.start_time);
      return [...prev, slot].sort((a, b) => a.start_time.localeCompare(b.start_time));
    });
  }

  const totalSelectedAmount = selectedSlots.reduce((sum, s) => sum + computeSlotAmount(s), 0);

  // 1. Buat reservasi di backend -> backend balikin snap_token
  // 2. Munculkan popup pembayaran Midtrans pakai snap_token itu
  // 3. Status pembayaran SEBENARNYA di-update lewat webhook di backend,
  //    jadi callback di sini hanya untuk update tampilan ke customer.
  async function handleConfirmBooking() {
    if (!customer) {
      navigate("/login");
      return;
    }
    if (selectedSlots.length === 0) return;

    setBooking(true);
    setError("");

    try {
      const res = await api.post("/reservations", {
        service_uuid: id,
        date: selectedDate,
        payment_method: paymentMethod,
        slots: selectedSlots.map((s) => ({
          start_time: s.start_time,
          duration_minutes: s.duration_minutes,
        })),
      });

      const { reserv_h_code, total_amount, snap_token } = res.data;

      // Bayar di tempat -- tidak ada popup pembayaran, reservasi langsung
      // dibuat dengan status menunggu konfirmasi merchant, slot belum terkunci.
      if (paymentMethod === "cash") {
        setSuccessInfo({ reserv_h_code, total_amount, pending: false, cash: true });
        setBooking(false);
        return;
      }

      if (!window.snap) {
        setError(
          "Payment gateway belum siap dimuat. Muat ulang halaman lalu coba lagi."
        );
        setBooking(false);
        return;
      }

      window.snap.pay(snap_token, {
        onSuccess: () => {
          setSuccessInfo({ reserv_h_code, total_amount, pending: false });
          setBooking(false);
        },
        onPending: () => {
          setSuccessInfo({ reserv_h_code, total_amount, pending: true });
          setBooking(false);
        },
        onError: () => {
          setError("Pembayaran gagal diproses. Silakan coba lagi.");
          setBooking(false);
        },
        onClose: () => {
          setError(
            `Kamu menutup jendela pembayaran sebelum selesai. Reservasi kamu (kode: ${reserv_h_code}) masih menunggu pembayaran, silakan selesaikan lewat halaman Riwayat.`
          );
          setBooking(false);
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.message || "Gagal membuat reservasi. Coba lagi."
      );
      // Refresh slot terbaru kalau ternyata slotnya sudah kepakai orang lain
      setSelectedSlots([]);
      setBooking(false);
    }
  }

  if (loadingService) {
    return <div className="max-w-3xl mx-auto px-6 py-16 text-ink/60">Memuat...</div>;
  }

  if (!service) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center">
        <p className="text-ink/60 mb-4">Layanan tidak ditemukan.</p>
        <Link to="/cari" className="text-ember font-medium hover:underline">
          Kembali ke daftar lapangan
        </Link>
      </div>
    );
  }

  // Tampilan sukses setelah pembayaran berhasil / masih pending / cash menunggu konfirmasi
  if (successInfo) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="w-16 h-16 bg-court rounded-full flex items-center justify-center mx-auto mb-5">
          <span className="text-ember text-3xl font-display">
            {successInfo.pending || successInfo.cash ? "…" : "✓"}
          </span>
        </div>
        <h1 className="font-display text-2xl font-semibold text-ink mb-2">
          {successInfo.cash
            ? "Menunggu Konfirmasi Merchant"
            : successInfo.pending
            ? "Menunggu Pembayaran"
            : "Reservasi Berhasil!"}
        </h1>
        <p className="text-ink/60 mb-1">
          Kode booking kamu: <span className="font-semibold text-court">{successInfo.reserv_h_code}</span>
        </p>
        <p className="text-ink/60 mb-6">
          Total: Rp{Number(successInfo.total_amount).toLocaleString("id-ID")}
        </p>
        {successInfo.cash && (
          <p className="text-amber-700 bg-amber-50 border border-amber-200 rounded-md text-sm mb-6 px-4 py-3 text-left">
            <strong>Penting:</strong> slot ini belum terkunci sepenuhnya. Kalau ada customer
            lain yang booking dan bayar online duluan di jam yang sama, reservasi kamu bisa
            otomatis dibatalkan. Segera datang/hubungi venue untuk konfirmasi supaya slotnya aman.
          </p>
        )}
        {successInfo.pending && (
          <p className="text-ink/50 text-sm mb-6">
            Pembayaran kamu (misal transfer VA) belum kami terima. Reservasi akan otomatis
            terkonfirmasi begitu pembayaran masuk.
          </p>
        )}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/history"
            className="inline-block bg-ember hover:bg-ember-dark text-white font-medium px-6 py-2.5 rounded-md transition-colors"
          >
            Lihat Riwayat Pesanan
          </Link>
          <Link
            to="/cari"
            className="inline-block border border-line hover:border-ember text-ink font-medium px-6 py-2.5 rounded-md transition-colors"
          >
            Cari Lapangan Lain
          </Link>
        </div>
      </div>
    );
  }

  const priceLabel = { minute: "menit", hour: "jam", day: "hari" }[service.price_type] || service.price_type;

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <Link to="/cari" className="text-sm text-ink/50 hover:text-ember mb-4 inline-block">
        ← Kembali ke daftar lapangan
      </Link>

      {/* Info layanan */}
      <div className="bg-white border border-line rounded-lg overflow-hidden mb-6">
        <div className="h-40 bg-court flex items-center justify-center">
          <span className="font-display text-5xl text-chalk/20 font-bold tracking-widest">
            {service.type?.toUpperCase()}
          </span>
        </div>
        <div className="p-6">
          <h1 className="font-display text-2xl font-bold text-ink mb-1">{service.name}</h1>
          <p className="text-ink/60 mb-3">{service.description}</p>
          <span className="font-display text-xl font-bold text-court">
            Rp{Number(service.price).toLocaleString("id-ID")}
          </span>
          <span className="text-sm text-ink/50"> /{priceLabel}</span>
        </div>
      </div>

      {/* Pilih tanggal */}
      <h2 className="font-display text-lg font-semibold text-ink mb-3">Pilih Tanggal</h2>
      <div className="bg-white border border-line rounded-xl shadow-sm p-5 mb-6">
        <div className="max-w-sm mx-auto">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={goPrevMonth}
            disabled={isPrevMonthDisabled}
            className="w-9 h-9 flex items-center justify-center rounded-full text-ink/60 hover:bg-chalk hover:text-court disabled:opacity-0 transition-colors"
            aria-label="Bulan sebelumnya"
          >
            ‹
          </button>
          <span className="font-display font-semibold text-ink tracking-wide">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </span>
          <button
            type="button"
            onClick={goNextMonth}
            className="w-9 h-9 flex items-center justify-center rounded-full text-ink/60 hover:bg-chalk hover:text-court transition-colors"
            aria-label="Bulan berikutnya"
          >
            ›
          </button>
        </div>

        <div className="grid grid-cols-7 mb-1">
          {DAY_NAMES.map((d, idx) => (
            <div
              key={d}
              className={`text-center text-sm font-semibold py-2 ${
                idx === 0 || idx === 6 ? "text-ember/70" : "text-ink/35"
              }`}
            >
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {monthGrid.map((day, idx) => {
            if (day === null) return <div key={`empty-${idx}`} />;
            const value = toDateValue(viewYear, viewMonth, day);
            const isPast = value < getTodayValue();
            const isActive = value === selectedDate;
            const isToday = value === getTodayValue();
            const isWeekend = idx % 7 === 0 || idx % 7 === 6;
            return (
              <button
                key={value}
                type="button"
                disabled={isPast}
                onClick={() => setSelectedDate(value)}
                className={`relative aspect-square min-h-[2.75rem] flex items-center justify-center rounded-full text-base font-medium transition-colors ${
                  isActive
                    ? "bg-court text-chalk shadow-sm"
                    : isPast
                    ? "text-ink/20 cursor-not-allowed"
                    : isWeekend
                    ? "text-ember/80 hover:bg-chalk"
                    : "text-ink hover:bg-chalk"
                }`}
              >
                {day}
                {isToday && !isActive && (
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-ember" />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4 mt-4 pt-3 border-t border-line text-xs text-ink/40">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-court" /> Dipilih
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-ember" /> Hari ini
          </span>
        </div>
        </div>
      </div>

      {/* Pilih jam */}
      <h2 className="font-display text-lg font-semibold text-ink mb-1">Pilih Jam</h2>
      <p className="text-sm text-ink/50 mb-3">Bisa pilih lebih dari 1 jam sekaligus.</p>

      {loadingSlots && <p className="text-ink/60 text-sm mb-6">Memuat jam tersedia...</p>}

      {!loadingSlots && slots.length === 0 && (
        <div className="bg-white border border-line rounded-lg p-6 text-center text-ink/60 text-sm mb-6">
          Tidak ada jadwal tersedia di tanggal ini.
        </div>
      )}

      {!loadingSlots && slots.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-8">
          {slots.map((slot) => {
            const isSelected = selectedSlots.some((s) => s.start_time === slot.start_time);
            return (
              <button
                key={slot.start_time}
                disabled={!slot.is_available}
                onClick={() => toggleSlot(slot)}
                className={`px-3 py-2.5 rounded-md text-sm font-medium border transition-colors ${
                  !slot.is_available
                    ? "bg-line/30 text-ink/30 border-line cursor-not-allowed line-through"
                    : isSelected
                    ? "bg-ember text-white border-ember"
                    : "bg-white text-ink border-line hover:border-ember"
                }`}
              >
                {slot.start_time}
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-md text-sm mb-4">
          {error}
        </div>
      )}

      {/* Ringkasan & konfirmasi */}
      {selectedSlots.length > 0 && (
        <div className="sticky bottom-4 bg-white border border-line rounded-lg p-4 shadow-lg">
          <div className="flex gap-2 mb-3 text-sm">
            <button
              type="button"
              onClick={() => setPaymentMethod("online")}
              className={`flex-1 border rounded-md px-3 py-2 text-left transition-colors ${
                paymentMethod === "online"
                  ? "border-court bg-court/5 text-ink"
                  : "border-line text-ink/60 hover:border-court/50"
              }`}
            >
              <p className="font-medium">Bayar Online</p>
              <p className="text-xs text-ink/50">Slot langsung terkunci</p>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod("cash")}
              className={`flex-1 border rounded-md px-3 py-2 text-left transition-colors ${
                paymentMethod === "cash"
                  ? "border-court bg-court/5 text-ink"
                  : "border-line text-ink/60 hover:border-court/50"
              }`}
            >
              <p className="font-medium">Bayar di Tempat</p>
              <p className="text-xs text-ink/50">Slot bisa direbut sebelum dikonfirmasi</p>
            </button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm text-ink/60">
                {selectedDate} · {selectedSlots.length} jam dipilih
              </p>
              <p className="text-xs text-ink/40 truncate">
                {selectedSlots.map((s) => s.start_time).join(", ")}
              </p>
              <p className="font-display text-lg font-bold text-court">
                Rp{totalSelectedAmount.toLocaleString("id-ID")}
              </p>
            </div>
            <button
              onClick={handleConfirmBooking}
              disabled={booking}
              className="shrink-0 bg-ember hover:bg-ember-dark text-white font-medium px-6 py-2.5 rounded-md transition-colors disabled:opacity-60"
            >
              {booking
                ? "Memproses..."
                : !customer
                ? "Login untuk Booking"
                : paymentMethod === "cash"
                ? "Reservasi (Bayar di Tempat)"
                : "Bayar Sekarang"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}