import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import LiveClockBar from "./LiveClockBar";
import NotificationBell from "./NotificationBell";

export default function Navbar() {
  const { customer, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Tutup menu mobile tiap berpindah halaman atau tekan Escape (R-32)
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  function handleLogout() {
    logout();
    setMobileOpen(false);
    navigate("/login");
  }

  // Halaman staff (owner/admin) punya layout & navigasi sendiri (sidebar)
  const isStaffArea =
    location.pathname.startsWith("/owner") ||
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/staff");
  if (isStaffArea) return null;

  const navLinkClass = ({ isActive }) =>
    `btn-smooth px-2 py-1.5 rounded text-sm font-medium ${
      isActive ? "text-ember" : "text-chalk/85 hover:text-chalk"
    }`;

  return (
    <nav className="bg-court text-chalk sticky top-0 z-20 border-b border-chalk/10">
      <LiveClockBar dark />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="font-display text-2xl font-bold tracking-wide shrink-0"
        >
          RESERV<span className="text-ember">IN</span>
        </Link>

        {/* Desktop navigation */}
        <div className="hidden md:flex items-center gap-5 font-body text-sm">
          <NavLink to="/" end className={navLinkClass}>
            Beranda
          </NavLink>
          <NavLink to="/cari" className={navLinkClass}>
            Cari Lapangan
          </NavLink>

          {customer ? (
            <>
              <NavLink to="/history" className={navLinkClass}>
                Riwayat Saya
              </NavLink>
              <NotificationBell />
              <span className="text-chalk/75 text-xs border-l border-chalk/20 pl-4">
                Halo, <strong className="text-chalk font-medium">{customer.name}</strong>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-smooth bg-ember hover:bg-ember-dark text-ink font-semibold px-4 py-2 rounded-md min-h-[40px]"
              >
                Keluar
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navLinkClass}>
                Masuk
              </NavLink>
              <Link
                to="/register"
                className="btn-smooth bg-ember hover:bg-ember-dark text-ink font-semibold px-4 py-2 rounded-md min-h-[40px] inline-flex items-center"
              >
                Daftar
              </Link>
            </>
          )}
        </div>

        {/* Mobile controls */}
        <div className="flex md:hidden items-center gap-2">
          {customer && <NotificationBell />}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            aria-expanded={mobileOpen}
            className="btn-smooth min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-md border border-chalk/20 text-chalk hover:border-ember"
          >
            <svg
              aria-hidden="true"
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-court-dark border-t border-chalk/10 px-4 py-3 space-y-1 animate-fade-in">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `block px-3 py-3 rounded-md text-sm font-medium min-h-[44px] ${
                isActive ? "bg-chalk/10 text-ember" : "text-chalk/90 hover:bg-chalk/5"
              }`
            }
          >
            Beranda
          </NavLink>
          <NavLink
            to="/cari"
            className={({ isActive }) =>
              `block px-3 py-3 rounded-md text-sm font-medium min-h-[44px] ${
                isActive ? "bg-chalk/10 text-ember" : "text-chalk/90 hover:bg-chalk/5"
              }`
            }
          >
            Cari Lapangan
          </NavLink>

          {customer ? (
            <>
              <NavLink
                to="/history"
                className={({ isActive }) =>
                  `block px-3 py-3 rounded-md text-sm font-medium min-h-[44px] ${
                    isActive ? "bg-chalk/10 text-ember" : "text-chalk/90 hover:bg-chalk/5"
                  }`
                }
              >
                Riwayat Saya
              </NavLink>
              <div className="pt-2 mt-2 border-t border-chalk/10 flex items-center justify-between px-3 py-2">
                <span className="text-xs text-chalk/75">Masuk sebagai {customer.name}</span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-smooth bg-ember hover:bg-ember-dark text-ink font-semibold text-sm px-4 py-2 rounded-md min-h-[44px]"
                >
                  Keluar
                </button>
              </div>
            </>
          ) : (
            <div className="pt-2 mt-2 border-t border-chalk/10 flex flex-col gap-2">
              <Link
                to="/login"
                className="btn-smooth block text-center border border-chalk/25 text-chalk font-medium py-2.5 rounded-md min-h-[44px]"
              >
                Masuk
              </Link>
              <Link
                to="/register"
                className="btn-smooth block text-center bg-ember hover:bg-ember-dark text-ink font-semibold py-2.5 rounded-md min-h-[44px]"
              >
                Daftar
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
