import { useEffect, useState } from "react";
import staffApi from "../../api/staffAxios";
import { formatDate } from "../../utils/format";

// Khusus Super Admin: bikin akun Admin Merchant baru & lihat daftarnya.
// 1 merchant cuma boleh 1 admin -- kalau merchant yang dipilih sudah
// punya admin, backend akan menolak (dijaga UNIQUE constraint di DB).

export default function AdminAdmins() {
  const [admins, setAdmins] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone_number: "",
    email: "",
    password: "",
    merchant_uuid: "",
  });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [adminsRes, merchantsRes] = await Promise.all([
        staffApi.get("/admin/admins"),
        staffApi.get("/admin/merchants"),
      ]);
      setAdmins(adminsRes.data.data || []);
      setMerchants(merchantsRes.data.data || []);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Gagal memuat daftar admin.");
    } finally {
      setLoading(false);
    }
  }

  // Merchant yang belum punya admin -- ditampilkan di dropdown form.
  // Merchant yang sudah ada di daftar admins.merchant_uuid berarti sudah terisi.
  const assignedMerchantUuids = new Set(admins.map((a) => a.merchant_uuid).filter(Boolean));
  const availableMerchants = merchants.filter((m) => !assignedMerchantUuids.has(m.merchant_uuid));

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      await staffApi.post("/admin/admins", form);
      setShowForm(false);
      setForm({ name: "", phone_number: "", email: "", password: "", merchant_uuid: "" });
      await fetchData();
    } catch (err) {
      setFormError(err.response?.data?.message || "Gagal membuat akun Admin Merchant.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(admin) {
    try {
      await staffApi.patch(`/admin/admins/${admin.admin_uuid}/status`, {
        is_active: !admin.is_active,
      });
      await fetchData();
    } catch (err) {
      alert(err.response?.data?.message || "Gagal memperbarui status.");
    }
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink mb-1">Admin Merchant</h1>
          <p className="text-ink/60">
            Setiap merchant dikelola oleh 1 Admin Merchant. Buat akunnya di sini dan pilih merchant yang belum punya admin.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          disabled={availableMerchants.length === 0}
          className="shrink-0 bg-ember hover:bg-ember-dark text-white text-sm font-medium px-4 py-2 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {showForm ? "Batal" : "+ Tambah Admin Merchant"}
        </button>
      </div>

      {availableMerchants.length === 0 && !loading && (
        <p className="text-sm text-ink/50 mb-4">
          Semua merchant sudah punya Admin Merchant. Buat merchant baru dulu di halaman Merchant kalau mau tambah admin lagi.
        </p>
      )}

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
            <label className="block text-sm font-medium text-ink mb-1">Merchant</label>
            <select
              required
              value={form.merchant_uuid}
              onChange={(e) => setForm({ ...form, merchant_uuid: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            >
              <option value="">Pilih merchant...</option>
              {availableMerchants.map((m) => (
                <option key={m.merchant_uuid} value={m.merchant_uuid}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="bg-court hover:bg-court-dark text-white font-medium px-5 py-2 rounded-md disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Buat Akun Admin Merchant"}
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
                <th className="px-4 py-3 font-medium">Merchant</th>
                <th className="px-4 py-3 font-medium">Bergabung</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {admins.map((a) => (
                <tr key={a.admin_uuid} className="border-t border-line">
                  <td className="px-4 py-3 font-medium text-ink">{a.name}</td>
                  <td className="px-4 py-3 text-ink/60">
                    {a.email}
                    <br />
                    {a.phone_number}
                  </td>
                  <td className="px-4 py-3 text-ink/60">{a.merchant_name || "—"}</td>
                  <td className="px-4 py-3 text-ink/60">{formatDate(a.created_at)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-medium px-2 py-1 rounded-full ${
                        a.is_active ? "bg-green-50 text-green-700" : "bg-line/40 text-ink/50"
                      }`}
                    >
                      {a.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => toggleActive(a)}
                      className="text-xs text-ink/50 hover:text-ember"
                    >
                      {a.is_active ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </td>
                </tr>
              ))}
              {admins.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink/50">
                    Belum ada Admin Merchant terdaftar.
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