import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import staffApi from "../../api/staffAxios";
import { useStaffAuth } from "../../context/StaffAuthContext";

export default function StaffLogin() {
  const navigate = useNavigate();
  const { login } = useStaffAuth();

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await staffApi.post("/auth/staff-login", form);
      const { token, role, user } = res.data;
      login(token, role, user);
      navigate(role === "admin" ? "/admin" : "/owner");
    } catch (err) {
      setError(err.response?.data?.message || "Login gagal. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-court flex items-center justify-center px-6">
      <div className="w-full max-w-sm bg-white rounded-lg shadow-xl p-8">
        <p className="uppercase tracking-widest text-ember text-xs font-semibold text-center mb-1">
          Reservin Partner Portal
        </p>
        <h1 className="font-display text-2xl font-bold text-ink text-center mb-1">
          Login Staff
        </h1>
        <p className="text-sm text-ink/50 text-center mb-6">
          Untuk Pemilik Venue (Owner) &amp; Admin Platform
        </p>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-md text-sm mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Email</label>
            <input
              type="email"
              name="email"
              required
              value={form.email}
              onChange={handleChange}
              className="w-full px-4 py-2.5 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
              placeholder="nama@email.com"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium text-ink">Password</label>
              <Link to="/forgot-password" className="text-xs text-court hover:underline">
                Lupa password?
              </Link>
            </div>
            <input
              type="password"
              name="password"
              required
              value={form.password}
              onChange={handleChange}
              className="w-full px-4 py-2.5 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-court hover:bg-court-dark text-white font-medium py-2.5 rounded-md transition-colors disabled:opacity-60"
          >
            {loading ? "Memproses..." : "Masuk"}
          </button>
        </form>

        <Link
          to="/"
          className="block text-center text-sm text-ink/50 hover:text-ember mt-6"
        >
          ← Kembali ke Reservin
        </Link>
      </div>
    </div>
  );
}