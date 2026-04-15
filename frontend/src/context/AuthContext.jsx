import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { authApi } from "../api/endpoints";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("shopai_token"));
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    const bootstrap = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const payload = await authApi.me();
        setUser(payload.user);
      } catch {
        localStorage.removeItem("shopai_token");
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    bootstrap();
  }, [token]);

  const login = async (email, password) => {
    const payload = await authApi.login({ email, password });
    localStorage.setItem("shopai_token", payload.token);
    setToken(payload.token);
    setUser(payload.user);
    return payload.user;
  };

  const register = async (name, email, password) => {
    const payload = await authApi.register({ name, email, password });
    localStorage.setItem("shopai_token", payload.token);
    setToken(payload.token);
    setUser(payload.user);
    return payload.user;
  };

  const logout = () => {
    localStorage.removeItem("shopai_token");
    setToken(null);
    setUser(null);
  };

  const value = useMemo(
    () => ({ user, token, loading, isAuthenticated: Boolean(user), login, register, logout }),
    [user, token, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
