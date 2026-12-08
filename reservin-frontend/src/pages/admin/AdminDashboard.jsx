import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import staffApi from "../../api/staffAxios";
import { useStaffAuth } from "../../context/StaffAuthContext";
import { formatCurrency } from "../../utils/format";

export default function AdminDashboard() {
  const { staff } = useStaffAuth();
  if (staff?.admin_type === "merchant_admin") {
    return <MerchantAdminSummary />;
  }
  return <SuperAdminSummary />;
}

// ======================
// Ringkasan untuk Admin Merchant — cuma data merchant-nya sendiri
// ======================
function MerchantAdminSummary() {
  const { staff } = useStaffAuth();
  const [serviceCount, setServiceCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [confirmedCount, setConfirmedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchAll() {
      try {
        const [servicesRes, pendingRes, confirmedRes] = await Promise.all([
          staffApi.get("/services", { params: { merchant_uuid: staff.merchant_uuid } }),
          staffApi.get("/admin/merchant/reservations", { params: { status: "pending_payment" } }),
          staffApi.get("/admin/merchant/reservations", { params: { status: "confirmed" } }),
        ]);
        setServiceCount(servicesRes.data.data.length);
        setPendingCount(pendingRes.data.data.length);
        setConfirmedCount(confirmedRes.data.data.length);
      } catch (err) {
        console.error(err);
        setError("Gagal memuat ringkasan.");
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, []);

  const cards = [
    { label: "Layanan Aktif", value: serviceCount, to: "/admin/services" },
    { label: "Menunggu Pembayaran", value: pendingCount, to: "/admin/merchant-orders" },
    { label: "Terkonfirmasi", value: confirmedCount, to: "/admin/merchant-orders", highlight: true },
  ];

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink mb-1">Ringkasan Merchant</h1>
      <p className="text-ink/60 mb-8">Ikhtisar untuk merchant kamu.</p>

      {loading && <p className="text-ink/60">Memuat data...</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {cards.map((c) => (
            <Link
              key={c.label}
              to={c.to}
              className="bg-white border border-line rounded-lg p-5 hover:shadow-md transition-shadow"
            >
              <p className="text-sm text-ink/50 mb-2">{c.label}</p>
              <p
                className={`font-display text-2xl font-bold ${
                  c.highlight ? "text-ember" : "text-ink"
                }`}
              >
                {c.value}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

// ======================
// Ringkasan untuk Super Admin — seluruh platform
// ======================
function SuperAdminSummary() {
  const [report, setReport] = useState(null);
  const [ownerCount, setOwnerCount] = useState(0);
  const [merchantCount, setMerchantCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchAll() {
      try {
        const [reportRes, ownersRes, merchantsRes] = await Promise.all([
          staffApi.get("/admin/reports/commission"),
          staffApi.get("/admin/owners"),
          staffApi.get("/admin/merchants"),
        ]);
        setReport(reportRes.data.data);
        setOwnerCount(ownersRes.data.data.length);
        setMerchantCount(merchantsRes.data.data.length);
      } catch (err) {
        console.error(err);
        setError("Gagal memuat ringkasan.");
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, []);

  const cards = report
    ? [
        { label: "Total Owner", value: ownerCount, to: "/admin/owners" },
        { label: "Total Merchant", value: merchantCount, to: "/admin/merchants" },
        {
          label: "Total Transaksi Lunas",
          value: report.overall.total_transactions,
          to: "/admin/transactions",
        },
        {
          label: "Total Komisi Platform",
          value: formatCurrency(report.overall.total_commission),
          to: "/admin/transactions",
          highlight: true,
        },
      ]
    : [];

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink mb-1">Ringkasan Platform</h1>
      <p className="text-ink/60 mb-8">Ikhtisar performa Reservin secara keseluruhan.</p>

      {loading && <p className="text-ink/60">Memuat data...</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
            {cards.map((c) => (
              <Link
                key={c.label}
                to={c.to}
                className="bg-white border border-line rounded-lg p-5 hover:shadow-md transition-shadow"
              >
                <p className="text-sm text-ink/50 mb-2">{c.label}</p>
                <p
                  className={`font-display text-2xl font-bold ${
                    c.highlight ? "text-ember" : "text-ink"
                  }`}
                >
                  {c.value}
                </p>
              </Link>
            ))}
          </div>

          <h2 className="font-display text-lg font-semibold text-ink mb-4">
            Pendapatan per Merchant
          </h2>
          <div className="bg-white border border-line rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-chalk text-ink/60 text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Merchant</th>
                  <th className="px-4 py-3 font-medium">Transaksi</th>
                  <th className="px-4 py-3 font-medium">Total Pendapatan</th>
                  <th className="px-4 py-3 font-medium">Komisi Platform</th>
                </tr>
              </thead>
              <tbody>
                {report.by_merchant.map((m) => (
                  <tr key={m.merchant_uuid} className="border-t border-line">
                    <td className="px-4 py-3 font-medium text-ink">{m.merchant_name}</td>
                    <td className="px-4 py-3 text-ink/60">{m.total_transactions}</td>
                    <td className="px-4 py-3 text-ink/60">{formatCurrency(m.total_revenue)}</td>
                    <td className="px-4 py-3 text-ember font-medium">
                      {formatCurrency(m.total_commission)}
                    </td>
                  </tr>
                ))}
                {report.by_merchant.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-ink/50">
                      Belum ada transaksi lunas.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}