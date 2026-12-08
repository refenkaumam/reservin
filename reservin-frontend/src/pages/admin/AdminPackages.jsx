import { useEffect, useState } from "react";
import staffApi from "../../api/staffAxios";
import { formatCurrency, formatDate } from "../../utils/format";

export default function AdminPackages() {
  const [packages, setPackages] = useState([]);
  const [owners, setOwners] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showPkgForm, setShowPkgForm] = useState(false);
  const [pkgForm, setPkgForm] = useState({ name: "", description: "", price: "", duration: "30" });
  const [pkgError, setPkgError] = useState("");
  const [pkgSaving, setPkgSaving] = useState(false);

  const [showAssignForm, setShowAssignForm] = useState(false);
  const [assignForm, setAssignForm] = useState({ owner_uuid: "", package_uuid: "" });
  const [assignError, setAssignError] = useState("");
  const [assignSaving, setAssignSaving] = useState(false);

  useEffect(() => {
    fetchAll();
  }, []);

  async function fetchAll() {
    setLoading(true);
    try {
      const [pRes, oRes, sRes] = await Promise.all([
        staffApi.get("/admin/packages"),
        staffApi.get("/admin/owners"),
        staffApi.get("/admin/subscriptions"),
      ]);
      setPackages(pRes.data.data || []);
      setOwners(oRes.data.data || []);
      setSubscriptions(sRes.data.data || []);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Gagal memuat data paket.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreatePackage(e) {
    e.preventDefault();
    setPkgError("");
    setPkgSaving(true);
    try {
      await staffApi.post("/admin/packages", pkgForm);
      setShowPkgForm(false);
      setPkgForm({ name: "", description: "", price: "", duration: "30" });
      await fetchAll();
    } catch (err) {
      setPkgError(err.response?.data?.message || "Gagal menambahkan paket.");
    } finally {
      setPkgSaving(false);
    }
  }

  async function togglePackageActive(pkg) {
    try {
      await staffApi.put(`/admin/packages/${pkg.package_uuid}`, { is_active: !pkg.is_active });
      await fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || "Gagal memperbarui paket.");
    }
  }

  async function handleAssign(e) {
    e.preventDefault();
    setAssignError("");
    setAssignSaving(true);
    try {
      await staffApi.post("/admin/subscriptions", assignForm);
      setShowAssignForm(false);
      setAssignForm({ owner_uuid: "", package_uuid: "" });
      await fetchAll();
    } catch (err) {
      setAssignError(err.response?.data?.message || "Gagal mengaktifkan langganan.");
    } finally {
      setAssignSaving(false);
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink mb-1">Paket Langganan</h1>
      <p className="text-ink/60 mb-8">Kelola paket berbayar untuk owner, dan aktifkan langganan per owner.</p>

      {loading && <p className="text-ink/60">Memuat...</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <>
          {/* Daftar Paket */}
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-ink">Daftar Paket</h2>
            <button
              onClick={() => setShowPkgForm((v) => !v)}
              className="bg-ember hover:bg-ember-dark text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
            >
              {showPkgForm ? "Batal" : "+ Paket Baru"}
            </button>
          </div>

          {showPkgForm && (
            <form
              onSubmit={handleCreatePackage}
              className="bg-white border border-line rounded-lg p-5 mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              {pkgError && (
                <div className="sm:col-span-2 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-md text-sm">
                  {pkgError}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-ink mb-1">Nama Paket</label>
                <input
                  required
                  value={pkgForm.name}
                  onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
                  placeholder="Paket Bulanan"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink mb-1">Harga</label>
                <input
                  type="number"
                  required
                  value={pkgForm.price}
                  onChange={(e) => setPkgForm({ ...pkgForm, price: e.target.value })}
                  className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink mb-1">Durasi (hari)</label>
                <input
                  type="number"
                  required
                  value={pkgForm.duration}
                  onChange={(e) => setPkgForm({ ...pkgForm, duration: e.target.value })}
                  className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink mb-1">Deskripsi (opsional)</label>
                <input
                  value={pkgForm.description}
                  onChange={(e) => setPkgForm({ ...pkgForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={pkgSaving}
                  className="bg-court hover:bg-court-dark text-white font-medium px-5 py-2 rounded-md disabled:opacity-60"
                >
                  {pkgSaving ? "Menyimpan..." : "Simpan Paket"}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-line rounded-lg overflow-hidden mb-10">
            <table className="w-full text-sm">
              <thead className="bg-chalk text-ink/60 text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Nama</th>
                  <th className="px-4 py-3 font-medium">Harga</th>
                  <th className="px-4 py-3 font-medium">Durasi</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {packages.map((p) => (
                  <tr key={p.package_uuid} className="border-t border-line">
                    <td className="px-4 py-3 font-medium text-ink">{p.name}</td>
                    <td className="px-4 py-3 text-ink/60">{formatCurrency(p.price)}</td>
                    <td className="px-4 py-3 text-ink/60">{p.duration} hari</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-medium px-2 py-1 rounded-full ${
                          p.is_active ? "bg-green-50 text-green-700" : "bg-line/40 text-ink/50"
                        }`}
                      >
                        {p.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => togglePackageActive(p)}
                        className="text-xs text-ink/50 hover:text-ember"
                      >
                        {p.is_active ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </td>
                  </tr>
                ))}
                {packages.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-ink/50">
                      Belum ada paket.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Langganan Owner */}
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-ink">Langganan Owner</h2>
            <button
              onClick={() => setShowAssignForm((v) => !v)}
              className="bg-ember hover:bg-ember-dark text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
            >
              {showAssignForm ? "Batal" : "+ Aktifkan Langganan"}
            </button>
          </div>

          {showAssignForm && (
            <form
              onSubmit={handleAssign}
              className="bg-white border border-line rounded-lg p-5 mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              {assignError && (
                <div className="sm:col-span-2 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-md text-sm">
                  {assignError}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-ink mb-1">Owner</label>
                <select
                  required
                  value={assignForm.owner_uuid}
                  onChange={(e) => setAssignForm({ ...assignForm, owner_uuid: e.target.value })}
                  className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
                >
                  <option value="">Pilih owner</option>
                  {owners.map((o) => (
                    <option key={o.owner_uuid} value={o.owner_uuid}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-ink mb-1">Paket</label>
                <select
                  required
                  value={assignForm.package_uuid}
                  onChange={(e) => setAssignForm({ ...assignForm, package_uuid: e.target.value })}
                  className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
                >
                  <option value="">Pilih paket</option>
                  {packages
                    .filter((p) => p.is_active)
                    .map((p) => (
                      <option key={p.package_uuid} value={p.package_uuid}>
                        {p.name} — {formatCurrency(p.price)}
                      </option>
                    ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={assignSaving}
                  className="bg-court hover:bg-court-dark text-white font-medium px-5 py-2 rounded-md disabled:opacity-60"
                >
                  {assignSaving ? "Menyimpan..." : "Aktifkan"}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-line rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-chalk text-ink/60 text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Owner</th>
                  <th className="px-4 py-3 font-medium">Paket</th>
                  <th className="px-4 py-3 font-medium">Berlaku Sampai</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {subscriptions.map((s) => (
                  <tr key={s.subscription_list_uuid} className="border-t border-line">
                    <td className="px-4 py-3 font-medium text-ink">{s.owner_name}</td>
                    <td className="px-4 py-3 text-ink/60">{s.package_name}</td>
                    <td className="px-4 py-3 text-ink/60">{formatDate(s.end_date)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-medium px-2 py-1 rounded-full capitalize ${
                          s.status === "active"
                            ? "bg-green-50 text-green-700"
                            : "bg-line/40 text-ink/50"
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {subscriptions.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-ink/50">
                      Belum ada owner yang berlangganan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
