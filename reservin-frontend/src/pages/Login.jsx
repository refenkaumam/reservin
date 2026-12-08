import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useStaffAuth } from "../context/StaffAuthContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login: loginCustomer } = useAuth();
  const { login: loginStaff } = useStaffAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // Kalau tadi diarahkan ke sini gara-gara coba reservasi tanpa login
  // (lihat ServiceDetail.jsx), balik lagi ke halaman itu setelah berhasil
  // -- TAPI cuma berlaku buat Customer, staff selalu ke dashboard-nya.
  const from = location.state?.from || "/";

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // 1 endpoint gabungan -- backend yang cari email ini terdaftar
      // sebagai Customer, Owner, atau Admin, jadi form ini tidak perlu
      // tahu/tanya "kamu mau login sebagai apa".
      const res = await api.post("/auth/unified-login", { email, password });
      const { role, token, user } = res.data;

      if (role === "customer") {
        loginCustomer(token, user);
        navigate(from, { replace: true });
      } else {
        // owner atau admin -> pakai StaffAuthContext, redirect ke dashboard masing-masing
        loginStaff(token, role, user);
        navigate(role === "owner" ? "/owner" : "/admin", { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Gagal login. Coba lagi beberapa saat."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-64px)] flex">
      {/* Panel kiri - identitas visual */}
      <div className="hidden md:flex w-1/2 bg-court items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute w-96 h-96 border-4 border-chalk rounded-full -top-20 -left-20"></div>
          <div className="absolute w-96 h-96 border-4 border-chalk rounded-full -bottom-32 -right-10"></div>
        </div>
        <div className="relative text-center px-10">
          <h1 className="font-display text-5xl font-bold text-chalk mb-3">
            RESERV<span className="text-ember">IN</span>
          </h1>
          <p className="text-chalk/70">
            Satu platform untuk semua reservasi lapangan olahragamu.
          </p>
        </div>
      </div>

      {/* Panel kanan - form */}
      <div className="w-full md:w-1/2 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <h2 className="font-display text-2xl font-semibold text-ink mb-1">
            Masuk ke akun kamu
          </h2>
          <p className="text-ink/70 text-sm mb-6">
            Belum punya akun?{" "}
            <Link to="/register" className="text-ember-text font-semibold hover:underline">
              Daftar di sini
            </Link>
          </p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-md text-sm mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-line rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-court"
                placeholder="nama@email.com"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-ink">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs text-court hover:underline">
                  Lupa password?
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-line rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-court"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-ember hover:bg-ember-dark text-white font-medium py-2.5 rounded-md transition-colors disabled:opacity-60"
            >
              {loading ? "Memproses..." : "Masuk"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}