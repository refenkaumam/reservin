import { useEffect, useState } from "react";
import staffApi from "../../api/staffAxios";
import { useStaffAuth } from "../../context/StaffAuthContext";
import { formatCurrency } from "../../utils/format";

export default function AdminServices() {
  const { staff } = useStaffAuth();
  const isMerchantAdmin = staff?.admin_type === "merchant_admin";

  const [services, setServices] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    merchant_uuid: "",
    service_category_uuid: "",
    name: "",
    type: "lapangan",
    capacity: "",
    price: "",
    price_type: "hour",
    description: "",
  });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAll();
  }, []);

  async function fetchAll() {
    setLoading(true);
    try {
      // Admin Merchant: cukup layanan merchant-nya sendiri (filter lewat query
      // param di endpoint publik /services), dan TIDAK boleh akses /admin/merchants
      // (route itu sekarang khusus Super Admin).
      const servicesReq = isMerchantAdmin
        ? staffApi.get("/services", { params: { merchant_uuid: staff.merchant_uuid } })
        : staffApi.get("/services");

      const requests = [servicesReq, staffApi.get("/categories")];
      if (!isMerchantAdmin) requests.push(staffApi.get("/admin/merchants"));

      const [sRes, cRes, mRes] = await Promise.all(requests);
      setServices(sRes.data.data || []);
      setCategories(cRes.data.data || []);
      if (!isMerchantAdmin) setMerchants(mRes.data.data || []);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Gagal memuat layanan.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      // Admin Merchant tidak perlu (dan tidak boleh) kirim merchant_uuid --
      // backend otomatis pakai merchant miliknya sendiri.
      const payload = isMerchantAdmin ? { ...form, merchant_uuid: undefined } : form;
      await staffApi.post("/services", payload);
      setShowForm(false);
      setForm({
        merchant_uuid: "",
        service_category_uuid: "",
        name: "",
        type: "lapangan",
        capacity: "",
        price: "",
        price_type: "hour",
        description: "",
      });
      await fetchAll();
    } catch (err) {
      setFormError(err.response?.data?.message || "Gagal menambahkan layanan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Hapus layanan ini? Tidak bisa dihapus kalau masih ada riwayat reservasi.")) return;
    try {
      await staffApi.delete(`/services/${id}`);
      await fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || "Gagal menghapus layanan.");
    }
  }

  async function toggleStatus(s) {
    const nextStatus = s.status === "active" ? "inactive" : "active";
    try {
      await staffApi.put(`/services/${s.service_uuid}`, { status: nextStatus });
      await fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || "Gagal memperbarui status.");
    }
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink mb-1">Kelola Layanan</h1>
          <p className="text-ink/60">
            {isMerchantAdmin ? "Layanan di merchant kamu." : "Semua layanan lintas merchant di platform."}
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="shrink-0 bg-ember hover:bg-ember-dark text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
        >
          {showForm ? "Batal" : "+ Tambah Layanan"}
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
          {!isMerchantAdmin && (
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
          )}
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
            <label className="block text-sm font-medium text-ink mb-1">Nama Layanan</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Harga</label>
            <input
              type="number"
              required
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="bg-court hover:bg-court-dark text-white font-medium px-5 py-2 rounded-md disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Layanan"}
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
                <th className="px-4 py-3 font-medium">Layanan</th>
                <th className="px-4 py-3 font-medium">Merchant</th>
                <th className="px-4 py-3 font-medium">Harga</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.service_uuid} className="border-t border-line">
                  <td className="px-4 py-3 font-medium text-ink">{s.name}</td>
                  <td className="px-4 py-3 text-ink/60">{s.merchant_name}</td>
                  <td className="px-4 py-3 text-ink/60">{formatCurrency(s.price)}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleStatus(s)}
                      className={`text-xs font-medium px-2 py-1 rounded-full ${
                        s.status === "active" ? "bg-green-50 text-green-700" : "bg-line/40 text-ink/50"
                      }`}
                    >
                      {s.status === "active" ? "Aktif" : "Nonaktif"}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(s.service_uuid)}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
              {services.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-ink/50">
                    Belum ada layanan aktif.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <p className="text-xs text-ink/40 px-4 py-3 border-t border-line">
            Catatan: tabel ini hanya menampilkan layanan berstatus aktif (mengikuti endpoint publik).
          </p>
        </div>
      )}
    </div>
  );
}