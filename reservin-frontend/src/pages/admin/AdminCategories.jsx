import { useEffect, useState } from "react";
import staffApi from "../../api/staffAxios";

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");

  useEffect(() => {
    fetchCategories();
  }, []);

  async function fetchCategories() {
    setLoading(true);
    try {
      const res = await staffApi.get("/categories");
      setCategories(res.data.data || []);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Gagal memuat kategori.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      await staffApi.post("/admin/categories", { name: newName });
      setNewName("");
      await fetchCategories();
    } catch (err) {
      setFormError(err.response?.data?.message || "Gagal menambahkan kategori.");
    } finally {
      setSaving(false);
    }
  }

  async function saveEdit(id) {
    try {
      await staffApi.put(`/admin/categories/${id}`, { name: editName });
      setEditingId(null);
      await fetchCategories();
    } catch (err) {
      alert(err.response?.data?.message || "Gagal memperbarui kategori.");
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Hapus kategori ini?")) return;
    try {
      await staffApi.delete(`/admin/categories/${id}`);
      await fetchCategories();
    } catch (err) {
      alert(err.response?.data?.message || "Gagal menghapus kategori.");
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink mb-1">Kelola Kategori</h1>
      <p className="text-ink/60 mb-6">Kategori olahraga/layanan yang tampil di halaman pencarian.</p>

      <form onSubmit={handleAdd} className="flex gap-2 mb-6">
        <input
          required
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Nama kategori baru, mis. Padel"
          className="flex-1 px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
        />
        <button
          type="submit"
          disabled={saving}
          className="bg-court hover:bg-court-dark text-white font-medium px-5 py-2 rounded-md disabled:opacity-60"
        >
          Tambah
        </button>
      </form>
      {formError && <p className="text-red-600 text-sm mb-4">{formError}</p>}

      {loading && <p className="text-ink/60">Memuat...</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <div className="bg-white border border-line rounded-lg divide-y divide-line">
          {categories.map((c) => (
            <div key={c.service_category_uuid} className="flex items-center justify-between px-4 py-3">
              {editingId === c.service_category_uuid ? (
                <div className="flex items-center gap-2 flex-1">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 px-2 py-1 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
                  />
                  <button
                    onClick={() => saveEdit(c.service_category_uuid)}
                    className="text-xs bg-court text-white px-2.5 py-1 rounded-md"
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
                <>
                  <span className="font-medium text-ink">{c.name}</span>
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setEditingId(c.service_category_uuid);
                        setEditName(c.name);
                      }}
                      className="text-xs text-ink/50 hover:text-ember"
                    >
                      Ubah
                    </button>
                    <button
                      onClick={() => handleDelete(c.service_category_uuid)}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Hapus
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
          {categories.length === 0 && (
            <p className="px-4 py-8 text-center text-ink/50">Belum ada kategori.</p>
          )}
        </div>
      )}
    </div>
  );
}
