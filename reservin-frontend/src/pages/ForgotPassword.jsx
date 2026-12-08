import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

// Halaman ini dipakai bareng oleh Customer maupun Staff (Owner/Admin) --
// backend-nya satu endpoint yang sama (/api/auth/forgot-password), otomatis
// deteksi role berdasarkan email yang dicari di 3 tabel.

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/forgot-password", { email });
      setMessage(res.data.message);
      setSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.message || "Gagal mengirim link reset. Coba lagi beberapa saat.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-sm w-full">
        <h1 className="font-display text-2xl font-bold text-ink mb-2 text-center">Lupa Password</h1>
        <p className="text-ink/60 text-sm text-center mb-8">
          Masukkan email akun kamu, kami kirim link buat bikin password baru.
        </p>

        {submitted ? (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-md text-sm text-center">
            {message}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-md text-sm">
                {error}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-ink mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
                placeholder="email@kamu.com"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-court hover:bg-court-dark text-white font-medium py-2.5 rounded-md transition-colors disabled:opacity-60"
            >
              {loading ? "Mengirim..." : "Kirim Link Reset"}
            </button>
          </form>
        )}

        <p className="text-center text-sm text-ink/60 mt-6">
          Ingat password?{" "}
          <Link to="/login" className="text-court font-medium hover:underline">
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}