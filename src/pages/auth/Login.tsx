import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Building2, Lock, Mail, AlertCircle, RefreshCw, UserX } from 'lucide-react';
import { motion } from 'framer-motion';
// @ts-ignore
import { supabase } from '../../supabaseClient';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [allowSignUp, setAllowSignUp] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();

  useEffect(() => {
    // Check if public signup is permitted by administrator
    fetch('/api/auth/signup-status')
      .then(res => res.json())
      .then(data => {
        if (typeof data.allowSignUp === 'boolean') {
          setAllowSignUp(data.allowSignUp);
          if (!data.allowSignUp) {
            setIsSignUp(false);
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      if (isSignUp) {
        if (!allowSignUp) {
          setError("Les inscriptions de nouveaux utilisateurs sont actuellement désactivées par l'administrateur.");
          setIsLoading(false);
          return;
        }

        // Try backend registration
        try {
          const apiRes = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email.trim(), password })
          });
          const apiData = await apiRes.json();
          if (apiRes.ok && apiData.success && apiData.token) {
            login(apiData.token, apiData.user);
            return;
          }
          if (apiRes.status === 400 && apiData.error) {
            setError(apiData.error);
            setIsLoading(false);
            return;
          }
        } catch (apiErr) {
          console.warn('Backend register error, trying Supabase auth:', apiErr);
        }

        // Optional Supabase Auth Sign Up fallback
        try {
          if (supabase?.auth) {
            const { data, error: sbError } = await supabase.auth.signUp({
              email: email.trim(),
              password,
            });

            if (data?.session && data?.user) {
              login(data.session.access_token, {
                id: data.user.id,
                name: data.user.email?.split('@')[0] || 'Utilisateur',
                email: data.user.email || '',
                passwordHash: '',
                role: 'ADMIN',
                createdAt: data.user.created_at || new Date().toISOString()
              });
              return;
            } else if (data?.user && !data.session) {
              setSuccess("Vérifiez vos emails pour confirmer votre compte avant de vous connecter.");
              return;
            } else if (sbError && !sbError.message.includes('Invalid path')) {
              setError(sbError.message);
              return;
            }
          }
        } catch (sbErr) {
          console.warn('Supabase signup error:', sbErr);
        }

        setError("Une erreur est survenue lors de l'inscription.");
      } else {
        // 1. Primary Authentication: Backend API (PostgreSQL + system database)
        try {
          const apiRes = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email.trim(), password })
          });
          const apiData = await apiRes.json();
          if (apiRes.ok && apiData.success && apiData.token) {
            login(apiData.token, apiData.user);
            return;
          }
        } catch (apiErr) {
          console.warn('Backend login network error:', apiErr);
        }

        // 2. Secondary Authentication: Supabase Auth
        try {
          if (supabase?.auth) {
            const { data, error: sbError } = await supabase.auth.signInWithPassword({
              email: email.trim(),
              password,
            });

            if (data?.session && data?.user) {
              login(data.session.access_token, {
                id: data.user.id,
                name: data.user.email?.split('@')[0] || 'Utilisateur',
                email: data.user.email || '',
                passwordHash: '',
                role: 'ADMIN',
                createdAt: data.user.created_at || new Date().toISOString()
              });
              return;
            }
          }
        } catch (sbErr) {
          console.warn('Supabase auth fallback error:', sbErr);
        }

        setError('Identifiants de connexion incorrects.');
      }
    } catch (err: any) {
      console.error('Login submit error:', err);
      setError('Impossible de joindre le serveur. Veuillez réessayer.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8 overflow-hidden selection:bg-blue-500 selection:text-white">
      {/* Soft Light Ambient Lighting Orbs */}
      <div className="absolute top-[-10%] left-[-5%] w-[550px] h-[550px] bg-blue-400/15 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-5%] w-[650px] h-[650px] bg-indigo-300/20 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-[35%] right-[15%] w-[400px] h-[400px] bg-sky-300/15 rounded-full blur-[110px] pointer-events-none" />

      {/* Subtle Background Mesh Grid Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f080_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f080_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md">
        <motion.div 
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex justify-center"
        >
          <div className="relative group">
            <div className="absolute -inset-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500 rounded-2xl blur-md opacity-25 group-hover:opacity-50 transition duration-500" />
            <div className="relative w-16 h-16 bg-white/90 backdrop-blur-2xl border border-white/80 rounded-2xl flex items-center justify-center shadow-xl shadow-slate-200/50">
              <Building2 className="h-9 w-9 text-blue-600" />
            </div>
          </div>
        </motion.div>
        
        <motion.div
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 className="mt-6 text-center text-3xl font-extrabold tracking-tight text-slate-900">
            {isSignUp ? 'Créer un compte' : 'Comptabilité SCF'}
          </h2>
          <p className="mt-2 text-center text-sm text-slate-500 font-medium tracking-wide">
            {isSignUp ? 'Créez votre accès pour commencer la gestion' : 'Système Comptable Financier Algérien'}
          </p>
        </motion.div>
      </div>

      <div className="relative z-10 mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <motion.div 
          initial={{ y: 25, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="relative bg-white/70 backdrop-blur-2xl py-8 px-6 border border-white/90 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.06)] sm:px-10 overflow-hidden"
        >
          {/* Top Inner Light Highlight Reflection */}
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-blue-200/60 to-transparent" />

          <form className="space-y-5" onSubmit={handleSubmit}>
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50/80 border border-red-200 text-red-800 px-4 py-3 rounded-2xl text-sm font-medium flex gap-2.5 items-start backdrop-blur-md shadow-sm"
              >
                <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p>{error}</p>
                </div>
              </motion.div>
            )}

            {success && (
              <motion.div 
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-emerald-50/80 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl text-sm font-medium flex gap-2.5 items-start backdrop-blur-md shadow-sm"
              >
                <div className="w-5 h-5 bg-emerald-500/20 border border-emerald-500/30 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-emerald-600 font-bold text-xs">✓</span>
                </div>
                <div className="flex-1">
                  <p>{success}</p>
                </div>
              </motion.div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Adresse Email
              </label>
              <div className="relative rounded-2xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-11 block w-full rounded-2xl border border-slate-200/80 bg-white/80 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15 transition-all duration-200 p-3 text-sm outline-none apple-input shadow-sm"
                  placeholder="votre-email@exemple.com"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Mot de passe
                </label>
              </div>
              <div className="relative rounded-2xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-11 block w-full rounded-2xl border border-slate-200/80 bg-white/80 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15 transition-all duration-200 p-3 text-sm outline-none apple-input shadow-sm"
                  placeholder="******"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="relative group w-full flex justify-center items-center gap-2 py-3.5 px-4 rounded-2xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 bg-[length:200%_auto] hover:bg-right transition-all duration-500 shadow-lg shadow-blue-500/20 active:scale-[0.99] disabled:opacity-50 cursor-pointer overflow-hidden"
              >
                <div className="absolute inset-0 bg-white/15 opacity-0 group-hover:opacity-100 transition-opacity" />
                {isLoading ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    {isSignUp ? 'Inscription...' : 'Connexion en cours...'}
                  </>
                ) : (
                  isSignUp ? "S'inscrire" : 'Se connecter'
                )}
              </button>
            </div>
          </form>

          {allowSignUp ? (
            <div className="text-center mt-5">
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setError('');
                  setSuccess('');
                }}
                className="text-sm font-semibold text-blue-600 hover:text-blue-700 transition cursor-pointer focus:outline-none"
              >
                {isSignUp ? 'Déjà un compte ? Se connecter' : "Pas de compte ? S'inscrire"}
              </button>
            </div>
          ) : (
            <div className="mt-5 pt-4 border-t border-slate-200/60 text-center">
              <p className="text-xs text-slate-400 font-medium flex items-center justify-center gap-1.5">
                <UserX className="w-3.5 h-3.5 text-slate-400" />
                Inscriptions de nouveaux comptes désactivées par l'administrateur
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
