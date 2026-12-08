import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

// Ikon lonceng notifikasi buat Customer. Polling tiap 20 detik biar
// badge unread-nya otomatis update tanpa perlu refresh manual (bukan
// real-time beneran/websocket, tapi cukup buat kebutuhan sekarang).
const POLL_INTERVAL_MS = 20000;

export default function NotificationBell() {
  const { customer } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!customer) return;
    fetchNotifications();
    const timer = setInterval(fetchNotifications, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [customer]);

  // Tutup dropdown kalau klik di luar area-nya
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function fetchNotifications() {
    try {
      const res = await api.get("/notifications/my");
      setNotifications(res.data.data || []);
      setUnreadCount(res.data.unread_count || 0);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleOpen() {
    setOpen((v) => !v);
  }

  async function handleMarkRead(id) {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.notification_uuid === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      console.error(err);
    }
  }

  async function handleMarkAllRead() {
    try {
      await api.patch("/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  }

  if (!customer) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={handleOpen}
        className="relative w-9 h-9 flex items-center justify-center rounded-full hover:bg-chalk/10 transition-colors"
        aria-label="Notifikasi"
      >
        <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
          <path
            d="M12 3a6 6 0 00-6 6v3.586l-1.707 1.707A1 1 0 005 16h14a1 1 0 00.707-1.707L18 12.586V9a6 6 0 00-6-6z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 19a2.5 2.5 0 005 0"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-ember text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto bg-white text-ink rounded-lg shadow-xl border border-line z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-line">
            <p className="font-display font-semibold text-sm">Notifikasi</p>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs text-court hover:underline"
              >
                Tandai semua dibaca
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="text-sm text-ink/50 text-center py-8 px-4">Belum ada notifikasi.</p>
          ) : (
            <div>
              {notifications.map((n) => (
                <div
                  key={n.notification_uuid}
                  onClick={() => !n.is_read && handleMarkRead(n.notification_uuid)}
                  className={`px-4 py-3 border-b border-line last:border-0 cursor-pointer hover:bg-chalk/50 transition-colors ${
                    !n.is_read ? "bg-court/5" : ""
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {!n.is_read && <span className="w-2 h-2 rounded-full bg-ember mt-1.5 shrink-0" />}
                    <div className={!n.is_read ? "" : "pl-4"}>
                      <p className="text-sm font-medium text-ink">{n.title}</p>
                      <p className="text-xs text-ink/60 mt-0.5">{n.message}</p>
                      <p className="text-xs text-ink/40 mt-1">
                        {new Date(n.created_at).toLocaleString("id-ID", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <Link
            to="/history"
            onClick={() => setOpen(false)}
            className="block text-center text-sm text-court font-medium py-2.5 border-t border-line hover:bg-chalk/50 transition-colors"
          >
            Lihat Riwayat Reservasi
          </Link>
        </div>
      )}
    </div>
  );
}