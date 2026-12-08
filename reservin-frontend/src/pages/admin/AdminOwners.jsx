import { useEffect, useState } from "react";
import staffApi from "../../api/staffAxios";
import { formatDate } from "../../utils/format";

export default function AdminOwners() {
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", phone_number: "", email: "", password: "", position: "" });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchOwners();
  }, []);

  async function fetchOwners() {
    setLoading(true);
    try {
      const res = await staffApi.get("/admin/owners");
      setOwners(res.data.data || []);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Gagal memuat daftar owner.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      await staffApi.post("/admin/owners", form);
      setShowForm(false);
      setForm({ name: "", phone_number: "", email: "", password: "", position: "" });
      await fetchOwners();
    } catch (err) {
      setFormError(err.response?.data?.message || "Gagal membuat akun owner.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(owner) {
    try {
      await staffApi.patch(`/admin/owners/${owner.owner_uuid}/status`, {
        is_active: !owner.is_active,
      });
      await fetchOwners();
    } catch (err) {
      alert(err.response?.data?.message || "Gagal memperbarui status.");
    }
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink mb-1">Kelola Owner</h1>
          <p className="text-ink/60">Buat akun baru untuk pemilik venue, atau nonaktifkan yang bermasalah.</p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="shrink-0 bg-ember hover:bg-ember-dark text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
        >
          {showForm ? "Batal" : "+ Tambah Owner"}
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
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Nama</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">No. Telepon</label>
            <input
              required
              value={form.phone_number}
              onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Password Awal</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-ink mb-1">Jabatan (opsional)</label>
            <input
              value={form.position}
              onChange={(e) => setForm({ ...form, position: e.target.value })}
              placeholder="Pemilik Venue"
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="bg-court hover:bg-court-dark text-white font-medium px-5 py-2 rounded-md disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Buat Akun Owner"}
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
                <th className="px-4 py-3 font-medium">Nama</th>
                <th className="px-4 py-3 font-medium">Kontak</th>
                <th className="px-4 py-3 font-medium">Bergabung</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {owners.map((o) => (
                <tr key={o.owner_uuid} className="border-t border-line">
                  <td className="px-4 py-3 font-medium text-ink">{o.name}</td>
                  <td className="px-4 py-3 text-ink/60">
                    {o.email}
                    <br />
                    {o.phone_number}
                  </td>
                  <td className="px-4 py-3 text-ink/60">{formatDate(o.created_at)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-medium px-2 py-1 rounded-full ${
                        o.is_active ? "bg-green-50 text-green-700" : "bg-line/40 text-ink/50"
                      }`}
                    >
                      {o.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => toggleActive(o)}
                      className="text-xs text-ink/50 hover:text-ember"
                    >
                      {o.is_active ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </td>
                </tr>
              ))}
              {owners.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-ink/50">
                    Belum ada owner terdaftar.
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
