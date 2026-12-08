import { useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import api from "../api/axios";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Link reset tidak valid. Coba minta link baru dari halaman Lupa Password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Konfirmasi password tidak cocok.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Password baru minimal 6 karakter.");
      return;
    }

    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, new_password: newPassword });
      setSuccess(true);
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(err.response?.data?.message || "Gagal reset password. Coba lagi beberapa saat.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-sm w-full">
        <h1 className="font-display text-2xl font-bold text-ink mb-2 text-center">Buat Password Baru</h1>
        <p className="text-ink/60 text-sm text-center mb-8">
          Masukkan password baru untuk akun kamu.
        </p>

        {!token && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm text-center mb-4">
            Link reset tidak valid atau sudah kadaluarsa.{" "}
            <Link to="/forgot-password" className="underline font-medium">
              Minta link baru
            </Link>
          </div>
        )}

        {success ? (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-md text-sm text-center">
            Password berhasil direset! Mengalihkan ke halaman login...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-md text-sm">
                {error}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-ink mb-1">Password Baru</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">Konfirmasi Password Baru</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !token}
              className="w-full bg-court hover:bg-court-dark text-white font-medium py-2.5 rounded-md transition-colors disabled:opacity-60"
            >
              {loading ? "Menyimpan..." : "Reset Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}