import { useEffect, useState } from "react";
import staffApi from "../../api/staffAxios";
import { useStaffAuth } from "../../context/StaffAuthContext";
import { formatDateTime } from "../../utils/format";

// Versi Admin Merchant dari OwnerBlackouts.jsx. Bedanya: dipanggil lewat
// /admin/merchant/blackouts (bukan /owner/blackouts), tidak perlu pilih
// merchant (backend otomatis pakai merchant milik Admin Merchant).

export default function AdminBlackouts() {
  const { staff } = useStaffAuth();
  const [blackouts, setBlackouts] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    service_uuid: "",
    title: "",
    start_date: "",
    end_date: "",
    is_full_day: true,
  });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAll();
  }, []);

  async function fetchAll() {
    setLoading(true);
    try {
      const [bRes, sRes] = await Promise.all([
        staffApi.get("/admin/merchant/blackouts"),
        staffApi.get("/services", { params: { merchant_uuid: staff.merchant_uuid } }),
      ]);
      setBlackouts(bRes.data.data || []);
      setServices(sRes.data.data || []);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Gagal memuat data libur.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      await staffApi.post("/admin/merchant/blackouts", {
        ...form,
        service_uuid: form.service_uuid || null,
      });
      setShowForm(false);
      setForm({ service_uuid: "", title: "", start_date: "", end_date: "", is_full_day: true });
      await fetchAll();
    } catch (err) {
      setFormError(err.response?.data?.message || "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Hapus jadwal libur ini? Slot akan kembali terbuka.")) return;
    try {
      await staffApi.delete(`/admin/merchant/blackouts/${id}`);
      await fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || "Gagal menghapus.");
    }
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink mb-1">Libur / Blackout</h1>
          <p className="text-ink/60">
            Tutup sementara tanggal/jam tertentu di merchant kamu — misalnya untuk
            maintenance atau hari libur venue.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="shrink-0 bg-ember hover:bg-ember-dark text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
        >
          {showForm ? "Batal" : "+ Tambah Libur"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-line rounded-lg p-5 mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          {formError && (
            <div className="sm:col-span-2 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-md text-sm">
              {formError}
            </div>
          )}
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-ink mb-1">
              Layanan spesifik (opsional — kosongkan untuk semua)
            </label>
            <select
              value={form.service_uuid}
              onChange={(e) => setForm({ ...form, service_uuid: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            >
              <option value="">Semua layanan di merchant ini</option>
              {services.map((s) => (
                <option key={s.service_uuid} value={s.service_uuid}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-ink mb-1">Judul / Alasan</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
              placeholder="Maintenance lapangan"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Mulai</label>
            <input
              type="datetime-local"
              required
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Sampai</label>
            <input
              type="datetime-local"
              required
              value={form.end_date}
              onChange={(e) => setForm({ ...form, end_date: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="bg-court hover:bg-court-dark text-white font-medium px-5 py-2 rounded-md disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      )}

      {loading && <p className="text-ink/60">Memuat...</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <div className="space-y-3">
          {blackouts.map((b) => (
            <div
              key={b.blackout_uuid}
              className="bg-white border border-line rounded-lg p-4 flex items-center justify-between"
            >
              <div>
                <p className="font-medium text-ink">{b.title}</p>
                <p className="text-sm text-ink/60">
                  {b.service_name ? b.service_name : "Semua layanan"}
                </p>
                <p className="text-sm text-ink/50">
                  {formatDateTime(b.start_date)} – {formatDateTime(b.end_date)}
                </p>
              </div>
              <button
                onClick={() => handleDelete(b.blackout_uuid)}
                className="text-xs text-red-500 hover:text-red-700 shrink-0"
              >
                Hapus
              </button>
            </div>
          ))}
          {blackouts.length === 0 && (
            <p className="text-ink/50 bg-white border border-line rounded-lg p-8 text-center">
              Belum ada jadwal libur.
            </p>
          )}
        </div>
      )}
    </div>
  );
}