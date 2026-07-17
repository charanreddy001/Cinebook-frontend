import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("cinebook_token"));
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(false);

  useEffect(() => {
    if (token) {
      setLoadingUser(true);
      api
        .getCurrentUser()
        .then((u) => setUser(u))
        .catch(() => {
          // token invalid/expired
          logout();
        })
        .finally(() => setLoadingUser(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function login(email, password) {
    const jwt = await api.login(email, password);
    localStorage.setItem("cinebook_token", jwt);
    setToken(jwt);
  }

  async function register(name, email, password) {
    await api.register(name, email, password);
  }

  function logout() {
    localStorage.removeItem("cinebook_token");
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ token, user, loadingUser, login, register, logout, isAdmin: user?.role === "ADMIN" }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
