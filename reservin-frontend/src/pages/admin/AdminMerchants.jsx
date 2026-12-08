import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import staffApi from "../../api/staffAxios";

export default function AdminMerchants() {
  const [merchants, setMerchants] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    subscription_list_uuid: "",
    name: "",
    address: "",
    phone_number: "",
    email: "",
  });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAll();
  }, []);

  async function fetchAll() {
    setLoading(true);
    try {
      const [mRes, sRes] = await Promise.all([
        staffApi.get("/admin/merchants"),
        staffApi.get("/admin/subscriptions"),
      ]);
      setMerchants(mRes.data.data || []);
      setSubscriptions((sRes.data.data || []).filter((s) => s.status === "active"));
      setError("");
    } catch (err) {
      console.error(err);
      setError("Gagal memuat daftar merchant.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      await staffApi.post("/admin/merchants", form);
      setShowForm(false);
      setForm({ subscription_list_uuid: "", name: "", address: "", phone_number: "", email: "" });
      await fetchAll();
    } catch (err) {
      setFormError(err.response?.data?.message || "Gagal membuat merchant.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(m) {
    try {
      await staffApi.put(`/admin/merchants/${m.merchant_uuid}`, { is_active: !m.is_active });
      await fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || "Gagal memperbarui.");
    }
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink mb-1">Kelola Merchant</h1>
          <p className="text-ink/60">Venue yang terdaftar di platform, terhubung ke paket langganan ownernya.</p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="shrink-0 bg-ember hover:bg-ember-dark text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
        >
          {showForm ? "Batal" : "+ Tambah Merchant"}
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
              Owner + Paket Langganan (aktif)
            </label>
            <select
              required
              value={form.subscription_list_uuid}
              onChange={(e) => setForm({ ...form, subscription_list_uuid: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            >
              <option value="">Pilih owner + paket</option>
              {subscriptions.map((s) => (
                <option key={s.subscription_list_uuid} value={s.subscription_list_uuid}>
                  {s.owner_name} — {s.package_name}
                </option>
              ))}
            </select>
            {subscriptions.length === 0 && (
              <p className="text-xs text-ink/50 mt-1">
                Belum ada langganan aktif. Aktifkan dulu paket untuk owner di halaman{" "}
                <Link to="/admin/packages" className="text-ember hover:underline">
                  Paket Langganan
                </Link>
                .
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Nama Merchant</label>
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
              value={form.phone_number}
              onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Alamat</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="bg-court hover:bg-court-dark text-white font-medium px-5 py-2 rounded-md disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Merchant"}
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
                <th className="px-4 py-3 font-medium">Owner</th>
                <th className="px-4 py-3 font-medium">Paket</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {merchants.map((m) => (
                <tr key={m.merchant_uuid} className="border-t border-line">
                  <td className="px-4 py-3 font-medium text-ink">{m.name}</td>
                  <td className="px-4 py-3 text-ink/60">{m.owner_name}</td>
                  <td className="px-4 py-3 text-ink/60">{m.package_name}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-medium px-2 py-1 rounded-full ${
                        m.is_active ? "bg-green-50 text-green-700" : "bg-line/40 text-ink/50"
                      }`}
                    >
                      {m.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => toggleActive(m)}
                      className="text-xs text-ink/50 hover:text-ember"
                    >
                      {m.is_active ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </td>
                </tr>
              ))}
              {merchants.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-ink/50">
                    Belum ada merchant terdaftar.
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
