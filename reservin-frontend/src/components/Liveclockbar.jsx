import { useEffect, useState } from "react";

// Jam berjalan real-time — murni di sisi browser (setInterval tiap detik),
// tidak nge-hit backend sama sekali. Dipakai bareng oleh StaffLayout.jsx
// (Owner/Super Admin/Admin Merchant) dan Navbar.jsx (Customer) supaya
// tidak duplikasi kode.
export default function LiveClockBar({ dark = false }) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const dateLabel = now.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const timeLabel = now.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const wrapperClasses = dark
    ? "bg-court/95 border-b border-chalk/10 text-chalk"
    : "bg-white border-b border-line text-ink";

  return (
    <div className={`font-body px-6 py-2 flex items-center justify-between text-xs sm:text-sm ${wrapperClasses}`}>
      <span className={dark ? "text-chalk/60" : "text-ink/60"}>{dateLabel}</span>
      <span className="font-medium tabular-nums">{timeLabel} WIB</span>
    </div>
  );
}