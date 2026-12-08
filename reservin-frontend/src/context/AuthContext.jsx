import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(() => {
    const saved = localStorage.getItem("reservin_customer");
    return saved ? JSON.parse(saved) : null;
  });

  function login(token, customerData) {
    localStorage.setItem("reservin_token", token);
    localStorage.setItem("reservin_customer", JSON.stringify(customerData));
    setCustomer(customerData);
  }

  function logout() {
    localStorage.removeItem("reservin_token");
    localStorage.removeItem("reservin_customer");
    setCustomer(null);
  }

  return (
    <AuthContext.Provider value={{ customer, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth harus dipakai di dalam <AuthProvider>");
  }
  return context;
}
