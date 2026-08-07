import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
// @ts-ignore
import { supabase } from '../supabaseClient';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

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
      if (token === 'demo-token-12345') {
        setUser({
          id: 'demo-admin',
          name: 'Utilisateur Démo',
          email: 'demo@accounting.local',
          passwordHash: '',
          role: 'ADMIN',
          createdAt: new Date().toISOString()
        });
        setIsLoading(false);
        return;
      }

      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session && session.user) {
          const sbUser = session.user;
          setUser({
            id: sbUser.id,
            name: sbUser.email?.split('@')[0] || 'Utilisateur',
            email: sbUser.email || '',
            passwordHash: '',
            role: 'ADMIN',
            createdAt: sbUser.created_at || new Date().toISOString()
          });
          setToken(session.access_token);
          localStorage.setItem('token', session.access_token);
        } else {
          // No session found with getSession() -> protect private pages by clearing state and redirecting to /login
          logout();
        }
      } catch (err) {
        console.error('Error fetching Supabase session:', err);
        logout();
      } finally {
        setIsLoading(false);
      }
    }

    initAuth();

    // Listen for Supabase auth state changes
    const { data: authListener } = supabase.auth.onAuthStateChange((_event: string, session: any) => {
      if (session && session.user) {
        setUser({
          id: session.user.id,
          name: session.user.email?.split('@')[0] || 'Utilisateur',
          email: session.user.email || '',
          passwordHash: '',
          role: 'ADMIN',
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
