import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  switchDemoUser: (role: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const DEMO_ACCOUNTS = {
  candidate: { email: 'arjun.mehta@gmail.com', pass: 'candidate123', label: 'Arjun Mehta (Candidate)' },
  hr: { email: 'priya.verma@microsoft.com', pass: 'hr123', label: 'Priya Verma (Microsoft HR)' },
  company: { email: 'recruiting@google.com', pass: 'company123', label: 'Google Talent Global (Company)' },
  placement_coordinator: { email: 'coordinator@nitk.edu', pass: 'coord123', label: 'Prof. Rajesh Sharma (Placement Coord)' },
  admin: { email: 'admin@offertrust.io', pass: 'admin123', label: 'Sarah Jenkins (Integrity Admin)' }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('ot_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const stored = localStorage.getItem('ot_token');
      if (stored) {
        try {
          const u = await api.getMe();
          setUser(u);
        } catch (e) {
          localStorage.removeItem('ot_token');
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    };
    init();
  }, []);

  const login = async (email: string, pass: string) => {
    const res = await api.login(email, pass);
    localStorage.setItem('ot_token', res.access_token);
    setToken(res.access_token);
    setUser(res.user);
  };

  const register = async (data: any) => {
    const res = await api.register(data);
    localStorage.setItem('ot_token', res.access_token);
    setToken(res.access_token);
    setUser(res.user);
  };

  const logout = () => {
    localStorage.removeItem('ot_token');
    setToken(null);
    setUser(null);
  };

  const switchDemoUser = async (role: string) => {
    const creds = (DEMO_ACCOUNTS as any)[role];
    if (creds) {
      await login(creds.email, creds.pass);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, switchDemoUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
