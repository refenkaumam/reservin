import { useEffect, useState } from "react";
import staffApi from "../../api/staffAxios";
import { DAY_NAMES } from "../../utils/format";

export default function OwnerSchedule() {
  const [templates, setTemplates] = useState([]);
  const [specialSchedules, setSpecialSchedules] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    merchant_uuid: "",
    service_category_uuid: "",
    day_of_week: "1",
    start_time: "08:00",
    end_time: "22:00",
    slot_duration_minutes: 60,
  });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [showSpecialForm, setShowSpecialForm] = useState(false);
  const [specialForm, setSpecialForm] = useState({
    merchant_uuid: "",
    service_category_uuid: "",
    specific_date: "",
    start_time: "08:00",
    end_time: "22:00",
    slot_duration_minutes: 60,
    note: "",
  });
  const [specialFormError, setSpecialFormError] = useState("");
  const [savingSpecial, setSavingSpecial] = useState(false);

  useEffect(() => {
    fetchAll();
  }, []);

  async function fetchAll() {
    setLoading(true);
    try {
      const [tRes, sRes, mRes, cRes] = await Promise.all([
        staffApi.get("/owner/slot-templates"),
        staffApi.get("/owner/special-schedules"),
        staffApi.get("/owner/merchants"),
        staffApi.get("/categories"),
      ]);
      setTemplates(tRes.data.data || []);
      setSpecialSchedules(sRes.data.data || []);
      setMerchants(mRes.data.data || []);
      setCategories(cRes.data.data || []);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Gagal memuat jam operasional.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      await staffApi.post("/owner/slot-templates", form);
      setShowForm(false);
      await fetchAll();
    } catch (err) {
      setFormError(err.response?.data?.message || "Gagal menyimpan jam operasional.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(t) {
    try {
      await staffApi.put(`/owner/slot-templates/${t.master_slot_time_uuid}`, {
        is_active: !t.is_active,
      });
      await fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || "Gagal memperbarui.");
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Hapus jam operasional ini?")) return;
    try {
      await staffApi.delete(`/owner/slot-templates/${id}`);
      await fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || "Gagal menghapus.");
    }
  }

  async function handleSpecialSubmit(e) {
    e.preventDefault();
    setSpecialFormError("");
    setSavingSpecial(true);
    try {
      await staffApi.post("/owner/special-schedules", specialForm);
      setShowSpecialForm(false);
      setSpecialForm({ ...specialForm, specific_date: "", note: "" });
      await fetchAll();
    } catch (err) {
      setSpecialFormError(err.response?.data?.message || "Gagal menyimpan jadwal khusus.");
    } finally {
      setSavingSpecial(false);
    }
  }

  async function handleDeleteSpecial(id) {
    if (!window.confirm("Hapus jadwal khusus ini? Tanggal ini akan kembali pakai jadwal mingguan biasa.")) return;
    try {
      await staffApi.delete(`/owner/special-schedules/${id}`);
      await fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || "Gagal menghapus.");
    }
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink mb-1">Jam Operasional</h1>
          <p className="text-ink/60">
            Atur jam buka per hari untuk tiap kategori layanan. Ini jadi dasar
            slot booking yang ditawarkan ke pelanggan.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="shrink-0 bg-ember hover:bg-ember-dark text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
        >
          {showForm ? "Batal" : "+ Tambah Jam"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-line rounded-lg p-5 mb-6 grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          {formError && (
            <div className="sm:col-span-3 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-md text-sm">
              {formError}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Merchant</label>
            <select
              required
              value={form.merchant_uuid}
              onChange={(e) => setForm({ ...form, merchant_uuid: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            >
              <option value="">Pilih merchant</option>
              {merchants.map((m) => (
                <option key={m.merchant_uuid} value={m.merchant_uuid}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Kategori</label>
            <select
              required
              value={form.service_category_uuid}
              onChange={(e) => setForm({ ...form, service_category_uuid: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            >
              <option value="">Pilih kategori</option>
              {categories.map((c) => (
                <option key={c.service_category_uuid} value={c.service_category_uuid}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Hari</label>
            <select
              value={form.day_of_week}
              onChange={(e) => setForm({ ...form, day_of_week: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            >
              {DAY_NAMES.map((d, idx) => (
                <option key={idx} value={idx}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Jam Buka</label>
            <input
              type="time"
              value={form.start_time}
              onChange={(e) => setForm({ ...form, start_time: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Jam Tutup</label>
            <input
              type="time"
              value={form.end_time}
              onChange={(e) => setForm({ ...form, end_time: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Durasi Slot (menit)</label>
            <input
              type="number"
              value={form.slot_duration_minutes}
              onChange={(e) => setForm({ ...form, slot_duration_minutes: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div className="sm:col-span-3">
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
        <div className="bg-white border border-line rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-chalk text-ink/60 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Merchant</th>
                <th className="px-4 py-3 font-medium">Kategori</th>
                <th className="px-4 py-3 font-medium">Hari</th>
                <th className="px-4 py-3 font-medium">Jam</th>
                <th className="px-4 py-3 font-medium">Durasi Slot</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {templates.map((t) => (
                <tr key={t.master_slot_time_uuid} className="border-t border-line">
                  <td className="px-4 py-3 text-ink/70">{t.merchant_name}</td>
                  <td className="px-4 py-3 text-ink/70">{t.category_name}</td>
                  <td className="px-4 py-3 font-medium text-ink">{DAY_NAMES[t.day_of_week]}</td>
                  <td className="px-4 py-3 text-ink/70">
                    {t.start_time?.slice(0, 5)} – {t.end_time?.slice(0, 5)}
                  </td>
                  <td className="px-4 py-3 text-ink/70">{t.slot_duration_minutes} menit</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleActive(t)}
                      className={`text-xs font-medium px-2 py-1 rounded-full ${
                        t.is_active ? "bg-green-50 text-green-700" : "bg-line/40 text-ink/50"
                      }`}
                    >
                      {t.is_active ? "Aktif" : "Nonaktif"}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(t.master_slot_time_uuid)}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
              {templates.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-ink/50">
                    Belum ada jam operasional yang diatur.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ===================== JADWAL KHUSUS PER TANGGAL ===================== */}
      <div className="flex items-start justify-between gap-4 mt-10 mb-6">
        <div>
          <h2 className="font-display text-xl font-bold text-ink mb-1">Jadwal Khusus (Tanggal Tertentu)</h2>
          <p className="text-ink/60 text-sm">
            Buat jam buka yang beda dari biasanya di 1 tanggal spesifik — misal event,
            turnamen, atau buka di hari yang biasanya tutup. Jadwal ini akan{" "}
            <span className="font-medium text-ink">menggantikan jadwal mingguan</span> khusus di tanggal itu saja.
          </p>
        </div>
        <button
          onClick={() => setShowSpecialForm((v) => !v)}
          className="shrink-0 bg-ember hover:bg-ember-dark text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
        >
          {showSpecialForm ? "Batal" : "+ Tambah Jadwal Khusus"}
        </button>
      </div>

      {showSpecialForm && (
        <form
          onSubmit={handleSpecialSubmit}
          className="bg-white border border-line rounded-lg p-5 mb-6 grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          {specialFormError && (
            <div className="sm:col-span-3 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-md text-sm">
              {specialFormError}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Merchant</label>
            <select
              required
              value={specialForm.merchant_uuid}
              onChange={(e) => setSpecialForm({ ...specialForm, merchant_uuid: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            >
              <option value="">Pilih merchant</option>
              {merchants.map((m) => (
                <option key={m.merchant_uuid} value={m.merchant_uuid}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Kategori</label>
            <select
              required
              value={specialForm.service_category_uuid}
              onChange={(e) => setSpecialForm({ ...specialForm, service_category_uuid: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            >
              <option value="">Pilih kategori</option>
              {categories.map((c) => (
                <option key={c.service_category_uuid} value={c.service_category_uuid}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Tanggal</label>
            <input
              type="date"
              required
              value={specialForm.specific_date}
              onChange={(e) => setSpecialForm({ ...specialForm, specific_date: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Jam Buka</label>
            <input
              type="time"
              value={specialForm.start_time}
              onChange={(e) => setSpecialForm({ ...specialForm, start_time: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Jam Tutup</label>
            <input
              type="time"
              value={specialForm.end_time}
              onChange={(e) => setSpecialForm({ ...specialForm, end_time: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Durasi Slot (menit)</label>
            <input
              type="number"
              value={specialForm.slot_duration_minutes}
              onChange={(e) => setSpecialForm({ ...specialForm, slot_duration_minutes: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-sm font-medium text-ink mb-1">Catatan (opsional)</label>
            <input
              type="text"
              value={specialForm.note}
              onChange={(e) => setSpecialForm({ ...specialForm, note: e.target.value })}
              placeholder='Misal: "Jam turnamen 17 Agustus"'
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={savingSpecial}
              className="bg-court hover:bg-court-dark text-white font-medium px-5 py-2 rounded-md disabled:opacity-60"
            >
              {savingSpecial ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      )}

      {!loading && !error && (
        <div className="bg-white border border-line rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-chalk text-ink/60 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Merchant</th>
                <th className="px-4 py-3 font-medium">Kategori</th>
                <th className="px-4 py-3 font-medium">Tanggal</th>
                <th className="px-4 py-3 font-medium">Jam</th>
                <th className="px-4 py-3 font-medium">Catatan</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {specialSchedules.map((s) => (
                <tr key={s.special_schedule_uuid} className="border-t border-line">
                  <td className="px-4 py-3 text-ink/70">{s.merchant_name}</td>
                  <td className="px-4 py-3 text-ink/70">{s.category_name}</td>
                  <td className="px-4 py-3 font-medium text-ink">
                    {new Date(s.specific_date).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-3 text-ink/70">
                    {s.start_time?.slice(0, 5)} – {s.end_time?.slice(0, 5)}
                  </td>
                  <td className="px-4 py-3 text-ink/50 italic">{s.note || "-"}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDeleteSpecial(s.special_schedule_uuid)}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
              {specialSchedules.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink/50">
                    Belum ada jadwal khusus. Tanggal-tanggal biasa akan pakai jadwal mingguan di atas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
