import { useEffect, useState } from "react";
import staffApi from "../../api/staffAxios";

// Kalender slot per hari untuk Admin Merchant. Beda dari "Jam Operasional"
// (yang cuma nampilin template mingguan) -- ini nampilin status REAL tiap
// slot di 1 tanggal: tersedia, sedang berlangsung, sudah selesai, terisi,
// atau libur. Status dihitung server-side dibanding jam saat ini.

const STATUS_STYLE = {
  tersedia: { label: "Tersedia", classes: "bg-green-50 text-green-700 border-green-200" },
  berlangsung: { label: "Sedang Berlangsung", classes: "bg-amber-50 text-amber-700 border-amber-300" },
  selesai: { label: "Selesai", classes: "bg-line/40 text-ink/40 border-line" },
  terisi: { label: "Terisi (Terjadwal)", classes: "bg-blue-50 text-blue-700 border-blue-200" },
  libur: { label: "Libur", classes: "bg-red-50 text-red-600 border-red-200" },
};

function todayStr() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

export default function AdminSlotCalendar() {
  const [date, setDate] = useState(todayStr());
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchSlots();
  }, [date]);

  async function fetchSlots() {
    setLoading(true);
    try {
      const res = await staffApi.get("/admin/merchant/slot-status", { params: { date } });
      setData(res.data.data || []);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Gagal memuat kalender slot.");
    } finally {
      setLoading(false);
    }
  }

  // Ringkasan jumlah slot per status, digabung dari semua layanan --
  // biar Admin Merchant langsung lihat gambaran umum hari itu.
  const summary = data
    .flatMap((s) => s.slots)
    .reduce((acc, slot) => {
      acc[slot.status] = (acc[slot.status] || 0) + 1;
      return acc;
    }, {});

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink mb-1">Kalender Slot</h1>
          <p className="text-ink/60">
            Status slot per jam untuk tanggal yang dipilih — tersedia, sedang berlangsung,
            sudah selesai, atau terisi jadwal.
          </p>
        </div>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
        />
      </div>

      {!loading && !error && data.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {Object.entries(STATUS_STYLE).map(([key, style]) =>
            summary[key] ? (
              <span
                key={key}
                className={`text-xs font-medium px-3 py-1.5 rounded-full border ${style.classes}`}
              >
                {style.label}: {summary[key]}
              </span>
            ) : null
          )}
        </div>
      )}

      {loading && <p className="text-ink/60">Memuat...</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && data.length === 0 && (
        <p className="text-ink/50 bg-white border border-line rounded-lg p-8 text-center">
          Belum ada layanan aktif di merchant kamu.
        </p>
      )}

      <div className="space-y-6">
        {data.map((service) => (
          <div key={service.service_uuid} className="bg-white border border-line rounded-lg p-5">
            <h2 className="font-display font-semibold text-ink mb-3">{service.service_name}</h2>

            {service.slots.length === 0 ? (
              <p className="text-sm text-ink/50">Tidak buka di tanggal ini.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {service.slots.map((slot, idx) => {
                  const style = STATUS_STYLE[slot.status] || STATUS_STYLE.tersedia;
                  return (
                    <div
                      key={idx}
                      className={`border rounded-md px-3 py-2 text-xs ${style.classes}`}
                      title={slot.customer_name ? `Dipesan: ${slot.customer_name}` : style.label}
                    >
                      <p className="font-semibold">
                        {slot.start_time} – {slot.end_time}
                      </p>
                      <p className="mt-0.5">{style.label}</p>
                      {slot.customer_name && (
                        <p className="mt-0.5 truncate opacity-80">{slot.customer_name}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}