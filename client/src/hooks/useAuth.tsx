import { beginGuest, isGuestMode } from "../services/guest";
import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { User } from "../types";
import { api, SESSION_EXPIRED_EVENT } from "../services/api";
interface AuthContextType {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  logout: () => Promise<void>;
  startGuest: () => void;
  recoveryCode: string | null;
  setRecoveryCode: (code: string | null) => void;
}
const AuthContext = createContext<AuthContextType | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    api
      .me()
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const expire = () => {
      if (!isGuestMode()) setUser(null);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, expire);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, expire);
  }, []);
  function startGuest() {
    setUser(beginGuest());
  }
  async function logout() {
    await api.logout();
    setUser(null);
  }
  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        setUser,
        logout,
        startGuest,
        recoveryCode,
        setRecoveryCode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("Authentication provider missing");
  return context;
}
