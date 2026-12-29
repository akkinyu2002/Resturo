import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { restaurantApi } from '../services/api/client';
import type { StaffAuthState, StaffMember } from '../types/domain';

interface StaffAuthContextValue {
  auth: StaffAuthState | null;
  staff: StaffMember | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<StaffAuthState>;
  setupOwner: (payload: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<StaffAuthState>;
  logout: () => Promise<void>;
}

const StaffAuthContext = createContext<StaffAuthContextValue | null>(null);

/**
 * Keeps the server-verified Bearer token strictly in React memory
 * (never persisted to localStorage or sessionStorage).
 */
export function StaffAuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<StaffAuthState | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    const result = await restaurantApi.staffLogin(email, password);
    setAuth(result);
    return result;
  }, []);

  const setupOwner = useCallback(
    async (payload: { name: string; email: string; password: string; confirmPassword: string }) => {
      const result = await restaurantApi.setupOwner(payload);
      setAuth(result);
      return result;
    },
    [],
  );

  const logout = useCallback(async () => {
    if (auth?.token) {
      try {
        await restaurantApi.staffLogout(auth.token);
      } catch {
        // Always clear local session on logout
      }
    }
    setAuth(null);
  }, [auth?.token]);

  const value = useMemo<StaffAuthContextValue>(
    () => ({
      auth,
      staff: auth?.staff ?? null,
      token: auth?.token ?? null,
      isAuthenticated: Boolean(auth?.token),
      login,
      setupOwner,
      logout,
    }),
    [auth, login, setupOwner, logout],
  );

  return <StaffAuthContext.Provider value={value}>{children}</StaffAuthContext.Provider>;
}

export function useStaffAuth(): StaffAuthContextValue {
  const ctx = useContext(StaffAuthContext);
  if (!ctx) throw new Error('useStaffAuth must be used inside StaffAuthProvider');
  return ctx;
}
