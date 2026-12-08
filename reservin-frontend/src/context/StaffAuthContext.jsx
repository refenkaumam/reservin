import { createContext, useContext, useState } from "react";

const StaffAuthContext = createContext(null);

export function StaffAuthProvider({ children }) {
  const [staff, setStaff] = useState(() => {
    const saved = localStorage.getItem("reservin_staff_user");
    const role = localStorage.getItem("reservin_staff_role");
    return saved && role ? { ...JSON.parse(saved), role } : null;
  });

  function login(token, role, userData) {
    localStorage.setItem("reservin_staff_token", token);
    localStorage.setItem("reservin_staff_role", role);
    localStorage.setItem("reservin_staff_user", JSON.stringify(userData));
    setStaff({ ...userData, role });
  }

  function logout() {
    localStorage.removeItem("reservin_staff_token");
    localStorage.removeItem("reservin_staff_role");
    localStorage.removeItem("reservin_staff_user");
    setStaff(null);
  }

  return (
    <StaffAuthContext.Provider value={{ staff, login, logout }}>
      {children}
    </StaffAuthContext.Provider>
  );
}

export function useStaffAuth() {
  const context = useContext(StaffAuthContext);
  if (!context) {
    throw new Error("useStaffAuth harus dipakai di dalam <StaffAuthProvider>");
  }
  return context;
}
