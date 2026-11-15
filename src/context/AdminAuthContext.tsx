import React, { createContext, useContext, useState, useEffect } from 'react';
import { adminApi, AdminUser } from '../api/adminClient';

interface AdminAuthContextType {
  adminUser: AdminUser | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [token, setToken] = useState<string | null>(adminApi.getToken());
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function verifySession() {
      if (!token) {
        setAdminUser(null);
        setLoading(false);
        return;
      }
      try {
        const res = await adminApi.getMe();
        if (res.admin && res.admin.role === 'ADMIN') {
          setAdminUser(res.admin);
        } else {
          setAdminUser(null);
          adminApi.setToken(null);
          setToken(null);
        }
      } catch (err) {
        console.warn('Admin session verification failed:', err);
        setAdminUser(null);
        adminApi.setToken(null);
        setToken(null);
      } finally {
        setLoading(false);
      }
    }
    verifySession();
  }, [token]);

  const login = async (email: string, pass: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await adminApi.login(email, pass);
      setAdminUser(res.admin);
      setToken(res.token);
    } catch (err: any) {
      setError(err?.message || 'Admin authentication failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await adminApi.logout();
    } finally {
      setAdminUser(null);
      setToken(null);
      setLoading(false);
    }
  };

  const clearError = () => setError(null);

  return (
    <AdminAuthContext.Provider
      value={{
        adminUser,
        token,
        isAuthenticated: Boolean(adminUser && adminUser.role === 'ADMIN'),
        loading,
        error,
        login,
        logout,
        clearError,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
};
