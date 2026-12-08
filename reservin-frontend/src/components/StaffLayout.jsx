import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useStaffAuth } from "../context/StaffAuthContext";
import staffApi from "../api/staffAxios";
import LiveClockBar from "./LiveClockBar";

const OWNER_MENU = [
  { to: "/owner", label: "Ringkasan", end: true },
  { to: "/owner/orders", label: "Orderan Masuk" },
  { to: "/owner/services", label: "Layanan & Harga" },
  { to: "/owner/schedule", label: "Jam Operasional" },
  { to: "/owner/blackouts", label: "Libur / Blackout" },
];

// Super Admin -> kontrol penuh platform (semua owner, merchant, admin, dll)
const SUPER_ADMIN_MENU = [
  { to: "/admin", label: "Ringkasan", end: true },
  { to: "/admin/admins", label: "Admin Merchant" },
  { to: "/admin/owners", label: "Owner" },
  { to: "/admin/merchants", label: "Merchant" },
  { to: "/admin/services", label: "Layanan" },
  { to: "/admin/categories", label: "Kategori" },
  { to: "/admin/packages", label: "Paket Langganan" },
  { to: "/admin/transactions", label: "Transaksi & Komisi" },
];

// Admin Merchant -> cuma urus merchant-nya sendiri
const MERCHANT_ADMIN_MENU = [
  { to: "/admin", label: "Ringkasan", end: true },
  { to: "/admin/merchant-orders", label: "Orderan Masuk" },
  { to: "/admin/slot-calendar", label: "Kalender Slot" },
  { to: "/admin/services", label: "Layanan" },
  { to: "/admin/schedule", label: "Jam Operasional" },
  { to: "/admin/blackouts", label: "Libur / Blackout" },
];

export default function StaffLayout({ role }) {
  const { staff, logout } = useStaffAuth();
  const navigate = useNavigate();
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  useEffect(() => {
    if (!staff) {
      navigate("/login");
      return;
    }
    if (staff.role !== role) {
      navigate(staff.role === "admin" ? "/admin" : "/owner");
    }
  }, [staff, role, navigate]);

  if (!staff || staff.role !== role) return null;

  const menu =
    role === "admin"
      ? staff.admin_type === "merchant_admin"
        ? MERCHANT_ADMIN_MENU
        : SUPER_ADMIN_MENU
      : OWNER_MENU;

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="min-h-screen bg-chalk flex">
      {/* Sidebar */}
      <aside className="w-64 bg-court text-chalk flex flex-col shrink-0">
        <div className="px-6 py-5 border-b border-chalk/10">
          <p className="font-display font-bold text-lg">Reservin</p>
          <p className="text-xs text-chalk/50 uppercase tracking-wide">
            {role === "admin"
              ? staff.admin_type === "merchant_admin"
                ? "Admin Merchant"
                : "Super Admin"
              : "Dashboard Owner"}
          </p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {menu.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `btn-smooth block px-3 py-2.5 rounded-md text-sm font-medium min-h-[44px] flex items-center ${
                  isActive
                    ? "bg-ember text-ink font-semibold"
                    : "text-chalk/80 hover:bg-chalk/10 hover:text-chalk"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="px-6 py-4 border-t border-chalk/10">
          <p className="text-sm font-medium truncate">{staff.name}</p>
          <p className="text-xs text-chalk/50 truncate mb-3">{staff.email}</p>
          <button
            onClick={() => setShowPasswordModal(true)}
            className="text-sm text-chalk/70 hover:text-chalk font-medium block mb-2"
          >
            Ganti Password
          </button>
          <button
            onClick={handleLogout}
            className="text-sm text-ember hover:text-ember-dark font-medium"
          >
            Keluar
          </button>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 min-w-0">
        <div className="sticky top-0 z-10">
          <LiveClockBar />
        </div>
        <div className="max-w-6xl mx-auto px-8 py-8">
          <Outlet />
        </div>
      </main>

      {showPasswordModal && (
        <ChangePasswordModal onClose={() => setShowPasswordModal(false)} />
      )}
    </div>
  );
}

// ======================
// Modal ganti password — dipakai Owner, Super Admin, dan Admin Merchant.
// ======================
function ChangePasswordModal({ onClose }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword !== confirmPassword) {
      setError("Konfirmasi password baru tidak cocok.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Password baru minimal 6 karakter.");
      return;
    }

    setSaving(true);
    try {
      await staffApi.patch("/auth/staff-password", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setSuccess("Password berhasil diganti.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.response?.data?.message || "Gagal mengganti password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
        <div className="flex items-start justify-between mb-4">
          <h2 className="font-display text-lg font-bold text-ink">Ganti Password</h2>
          <button onClick={onClose} className="text-ink/40 hover:text-ink text-xl leading-none">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-md text-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded-md text-sm">
              {success}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Password Lama</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-court"
            />
          </div>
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
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="bg-court hover:bg-court-dark text-white font-medium px-5 py-2 rounded-md disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-ink/60 hover:text-ink font-medium px-5 py-2"
            >
              Tutup
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}