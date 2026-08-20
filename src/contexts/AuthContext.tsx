import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { supabase } from '../supabaseClient';
import { parseJsonSafe } from '../utils/apiUtils';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);


const resolveRole = (email: string, dbRole?: string) => {
  if (dbRole === 'SUPER_ADMIN') return 'SUPER_ADMIN';
  if (
    email === 'sadou.aboubakr@gmail.com' ||
    email === 'sadaboubakr@gmail.com' ||
    email === 'admin@accounting.local' ||
    email === 'admin@compta-algerie.dz'
  ) {
    return 'SUPER_ADMIN';
  }
  return dbRole || 'ADMIN';
};
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [isLoading, setIsLoading] = useState(true);

  const logout = async () => {
    try {
      if (supabase?.auth) {
        await supabase.auth.signOut();
      }
    } catch (e) {
      console.error('Logout error:', e);
    }
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    if (window.location.pathname !== '/login') {
      window.history.pushState({}, '', '/login');
    }
  };

  useEffect(() => {
    async function initAuth() {
      const savedToken = localStorage.getItem('token');

      // 1. Verify token with backend /api/auth/me or local demo
      if (savedToken) {
        if (savedToken === 'demo-token-12345') {
          setUser({
            id: 'demo-admin',
            name: 'Utilisateur Démo',
            email: 'demo@accounting.local',
            passwordHash: '',
            role: 'ADMIN',
            createdAt: new Date().toISOString()
          });
          setToken(savedToken);
          setIsLoading(false);
          return;
        }

        try {
          const res = await fetch('/api/auth/me', {
            headers: { 
              Authorization: `Bearer ${savedToken}`,
              Accept: 'application/json'
            }
          });
          if (res.ok) {
            const data = await parseJsonSafe<any>(res);
            if (data && data.success && data.user) {
              setUser(data.user);
              setToken(savedToken);
              setIsLoading(false);
              return;
            }
          }
        } catch (err) {
          console.warn('Backend /api/auth/me check failed:', err);
        }
      }

      // 2. Check Supabase session
      try {
        if (supabase?.auth) {
          const { data: { session } } = await supabase.auth.getSession();
          if (session && session.user) {
            const sbUser = session.user;
            const authenticatedUser: User = {
              id: sbUser.id,
              name: sbUser.email?.split('@')[0] || 'Utilisateur',
              email: sbUser.email || '',
              passwordHash: '',
              role: resolveRole(sbUser.email || ''),
              createdAt: sbUser.created_at || new Date().toISOString()
            };
            setUser(authenticatedUser);
            setToken(session.access_token);
            localStorage.setItem('token', session.access_token);
            setIsLoading(false);
            return;
          }
        }
      } catch (err) {
        console.warn('Supabase getSession check skipped:', err);
      }

      // 3. If no active session found
      if (savedToken) {
        localStorage.removeItem('token');
      }
      setToken(null);
      setUser(null);
      setIsLoading(false);
    }

    initAuth();

    // Listen for Supabase auth state changes
    let authListener: any = null;
    try {
      if (supabase?.auth) {
        const { data } = supabase.auth.onAuthStateChange((_event: string, session: any) => {
          if (session && session.user) {
            setUser({
              id: session.user.id,
              name: session.user.email?.split('@')[0] || 'Utilisateur',
              email: session.user.email || '',
              passwordHash: '',
              role: resolveRole(session.user.email || ''),
              createdAt: session.user.created_at || new Date().toISOString()
            });
            setToken(session.access_token);
            localStorage.setItem('token', session.access_token);
          } else if (_event === 'SIGNED_OUT') {
            localStorage.removeItem('token');
            setToken(null);
            setUser(null);
            if (window.location.pathname !== '/login') {
              window.history.pushState({}, '', '/login');
            }
          }
        });
        authListener = data;
      }
    } catch (_) {}

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const login = (newToken: string, userData: User) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(userData);
    if (window.location.pathname === '/login') {
      window.history.pushState({}, '', '/');
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
