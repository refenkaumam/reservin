import { useLocation } from "react-router-dom";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { StaffAuthProvider } from "./context/StaffAuthContext";
import Navbar from "./components/Navbar";
import StaffLayout from "./components/StaffLayout";
import Landing from "./pages/Landing";
import Services from "./pages/Services";
import ServiceDetail from "./pages/ServiceDetail";
import History from "./pages/History";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import OwnerDashboard from "./pages/owner/OwnerDashboard";
import OwnerOrders from "./pages/owner/OwnerOrders";
import OwnerServices from "./pages/owner/OwnerServices";
import OwnerSchedule from "./pages/owner/OwnerSchedule";
import OwnerBlackouts from "./pages/owner/OwnerBlackouts";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminAdmins from "./pages/admin/AdminAdmins";
import AdminOwners from "./pages/admin/AdminOwners";
import AdminMerchants from "./pages/admin/AdminMerchants";
import AdminMerchantOrders from "./pages/admin/AdminMerchantOrders";
import AdminSchedule from "./pages/admin/AdminSchedule";
import AdminSlotCalendar from "./pages/admin/AdminSlotCalendar";
import AdminBlackouts from "./pages/admin/AdminBlackouts";
import AdminServices from "./pages/admin/AdminServices";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminPackages from "./pages/admin/AdminPackages";
import AdminTransactions from "./pages/admin/AdminTransactions";

// Halaman baru fade-in halus tiap pathname berganti -- transisi ringan
// tanpa loading screen, cuma cross-fade opacity.
function AnimatedRoutes() {
  const location = useLocation();
  return (
    <div key={location.pathname} className="animate-route-enter">
      <Routes location={location}>
        <Route path="/" element={<Landing />} />
        <Route path="/cari" element={<Services />} />
        <Route path="/services/:id" element={<ServiceDetail />} />
        <Route path="/history" element={<History />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route path="/owner" element={<StaffLayout role="owner" />}>
          <Route index element={<OwnerDashboard />} />
          <Route path="orders" element={<OwnerOrders />} />
          <Route path="services" element={<OwnerServices />} />
          <Route path="schedule" element={<OwnerSchedule />} />
          <Route path="blackouts" element={<OwnerBlackouts />} />
        </Route>

        <Route path="/admin" element={<StaffLayout role="admin" />}>
          <Route index element={<AdminDashboard />} />
          <Route path="admins" element={<AdminAdmins />} />
          <Route path="owners" element={<AdminOwners />} />
          <Route path="merchants" element={<AdminMerchants />} />
          <Route path="merchant-orders" element={<AdminMerchantOrders />} />
          <Route path="schedule" element={<AdminSchedule />} />
          <Route path="slot-calendar" element={<AdminSlotCalendar />} />
          <Route path="blackouts" element={<AdminBlackouts />} />
          <Route path="services" element={<AdminServices />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="packages" element={<AdminPackages />} />
          <Route path="transactions" element={<AdminTransactions />} />
        </Route>
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StaffAuthProvider>
        <BrowserRouter>
          <Navbar />
          <AnimatedRoutes />
        </BrowserRouter>
      </StaffAuthProvider>
    </AuthProvider>
  );
}