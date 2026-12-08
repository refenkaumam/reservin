import { useEffect, useState } from "react";
import staffApi from "../../api/staffAxios";
import { formatCurrency } from "../../utils/format";

export default function OwnerServices() {
  const [services, setServices] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editPrice, setEditPrice] = useState("");
  const [savingId, setSavingId] = useState(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newService, setNewService] = useState({
    merchant_uuid: "",
    service_category_uuid: "",
    name: "",
    type: "lapangan",
    capacity: "",
    price: "",
    price_type: "hour",
    description: "",
  });
  const [addError, setAddError] = useState("");
  const [addLoading, setAddLoading] = useState(false);

  useEffect(() => {
    fetchAll();
  }, []);

  async function fetchAll() {
    setLoading(true);
    try {
      const [servicesRes, merchantsRes, categoriesRes] = await Promise.all([
        staffApi.get("/owner/services"),
        staffApi.get("/owner/merchants"),
        staffApi.get("/categories"),
      ]);
      setServices(servicesRes.data.data || []);
      setMerchants(merchantsRes.data.data || []);
      setCategories(categoriesRes.data.data || []);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Gagal memuat data layanan.");
    } finally {
      setLoading(false);
    }
  }

  function startEdit(service) {
    setEditingId(service.service_uuid);
    setEditPrice(service.price);
  }

  async function savePrice(serviceId) {
    setSavingId(serviceId);
    try {
      await staffApi.put(`/owner/services/${serviceId}/price`, { price: editPrice });
      setEditingId(null);
      await fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || "Gagal memperbarui harga.");
    } finally {
      setSavingId(null);
    }
  }

  async function toggleStatus(service) {
    const nextStatus = service.status === "active" ? "inactive" : "active";
    try {
      await staffApi.put(`/owner/services/${service.service_uuid}/status`, { status: nextStatus });
      await fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || "Gagal memperbarui status.");
    }
  }

  async function handleAddService(e) {
    e.preventDefault();
    setAddError("");
    setAddLoading(true);
    try {
      await staffApi.post("/owner/services", newService);
      setShowAddForm(false);
      setNewService({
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
      setAddError(err.response?.data?.message || "Gagal menambahkan layanan.");
    } finally {
      setAddLoading(false);
    }
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink mb-1">Layanan &amp; Harga</h1>
          <p className="text-ink/60">Kelola lapangan/layanan dan ubah harga per jam kapan saja.</p>
        </div>
        <button
          onClick={() => setShowAddForm((v) => !v)}
          className="shrink-0 bg-ember hover:bg-ember-dark text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
        >
          {showAddForm ? "Batal" : "+ Tambah Layanan"}
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddService}
          className="bg-white border border-line rounded-lg p-5 mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          {addError && (
            <div className="sm:col-span-2 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-md text-sm">
              {addError}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Merchant</label>
            <select
              required
              value={newService.merchant_uuid}
              onChange={(e) => setNewService({ ...newService, merchant_uuid: e.target.value })}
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
              value={newService.service_category_uuid}
              onChange={(e) => setNewService({ ...newService, service_category_uuid: e.target.value })}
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
              value={newService.name}
              onChange={(e) => setNewService({ ...newService, name: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
              placeholder="Lapangan Basket A"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Kapasitas (opsional)</label>
            <input
              type="number"
              value={newService.capacity}
              onChange={(e) => setNewService({ ...newService, capacity: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
              placeholder="10"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Harga</label>
            <input
              type="number"
              required
              value={newService.price}
              onChange={(e) => setNewService({ ...newService, price: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
              placeholder="150000"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Tipe Harga</label>
            <select
              value={newService.price_type}
              onChange={(e) => setNewService({ ...newService, price_type: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            >
              <option value="hour">Per Jam</option>
              <option value="day">Per Sesi (harga tetap)</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-ink mb-1">Deskripsi (opsional)</label>
            <textarea
              value={newService.description}
              onChange={(e) => setNewService({ ...newService, description: e.target.value })}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
              rows={2}
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={addLoading}
              className="bg-court hover:bg-court-dark text-white font-medium px-5 py-2 rounded-md disabled:opacity-60"
            >
              {addLoading ? "Menyimpan..." : "Simpan Layanan"}
            </button>
          </div>
        </form>
      )}

      {loading && <p className="text-ink/60">Memuat layanan...</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <div className="bg-white border border-line rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-chalk text-ink/60 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Layanan</th>
                <th className="px-4 py-3 font-medium">Merchant</th>
                <th className="px-4 py-3 font-medium">Kategori</th>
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
                  <td className="px-4 py-3 text-ink/60">{s.category_name}</td>
                  <td className="px-4 py-3">
                    {editingId === s.service_uuid ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          className="w-28 px-2 py-1 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
                        />
                        <button
                          disabled={savingId === s.service_uuid}
                          onClick={() => savePrice(s.service_uuid)}
                          className="text-xs bg-court text-white px-2.5 py-1 rounded-md disabled:opacity-50"
                        >
                          Simpan
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="text-xs text-ink/50 hover:text-ink"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => startEdit(s)}
                        className="hover:text-ember font-medium"
                        title="Klik untuk ubah harga"
                      >
                        {formatCurrency(s.price)}{" "}
                        <span className="text-ink/40 text-xs">
                          /{{ hour: "jam", minute: "menit", day: "sesi" }[s.price_type] || s.price_type}
                        </span>
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-medium px-2 py-1 rounded-full ${
                        s.status === "active"
                          ? "bg-green-50 text-green-700"
                          : "bg-line/40 text-ink/50"
                      }`}
                    >
                      {s.status === "active" ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => toggleStatus(s)}
                      className="text-xs text-ink/50 hover:text-ember"
                    >
                      {s.status === "active" ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </td>
                </tr>
              ))}
              {services.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink/50">
                    Belum ada layanan. Tambahkan lewat tombol di atas.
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
