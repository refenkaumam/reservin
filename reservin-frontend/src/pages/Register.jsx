import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import api from "../api/axios";

export default function Register() {
  const [form, setForm] = useState({
    name: "",
    phone_number: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/";

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await api.post("/auth/register", form);
      setSuccess("Registrasi berhasil! Mengalihkan ke halaman login...");
      // Bawa 'from' terus ke halaman login, supaya setelah login juga
      // balik ke halaman booking yang tadi (bukan cuma balik ke Beranda).
      setTimeout(() => navigate("/login", { state: { from } }), 1500);
    } catch (err) {
      setError(
        err.response?.data?.message || "Gagal mendaftar. Coba lagi beberapa saat."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <h2 className="font-display text-2xl font-semibold text-ink mb-1">
          Buat akun baru
        </h2>
        <p className="text-ink/60 text-sm mb-6">
          Sudah punya akun?{" "}
          <Link to="/login" className="text-ember font-medium hover:underline">
            Masuk di sini
          </Link>
        </p>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-md text-sm mb-4">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-2.5 rounded-md text-sm mb-4">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">
              Nama Lengkap
            </label>
            <input
              type="text"
              name="name"
              required
              value={form.name}
              onChange={handleChange}
              className="w-full border border-line rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-court"
              placeholder="Budi Santoso"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink mb-1">
              Nomor HP
            </label>
            <input
              type="text"
              name="phone_number"
              required
              value={form.phone_number}
              onChange={handleChange}
              className="w-full border border-line rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-court"
              placeholder="08123456789"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink mb-1">
              Email
            </label>
            <input
              type="email"
              name="email"
              required
              value={form.email}
              onChange={handleChange}
              className="w-full border border-line rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-court"
              placeholder="nama@email.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink mb-1">
              Password
            </label>
            <input
              type="password"
              name="password"
              required
              minLength={6}
              value={form.password}
              onChange={handleChange}
              className="w-full border border-line rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-court"
              placeholder="Minimal 6 karakter"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-ember hover:bg-ember-dark text-white font-medium py-2.5 rounded-md transition-colors disabled:opacity-60"
          >
            {loading ? "Memproses..." : "Daftar"}
          </button>
        </form>
      </div>
    </div>
  );
}