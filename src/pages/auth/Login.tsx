import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useI18n } from '../../i18n';
import { Building2, Lock, Mail, AlertCircle, RefreshCw, UserX, Sun, Moon, Globe, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
// @ts-ignore
import { supabase } from '../../supabaseClient';
import { parseJsonSafe } from '../../utils/apiUtils';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [allowSignUp, setAllowSignUp] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const { lang, setLang } = useI18n();
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const stored = localStorage.getItem('theme');
    return stored === 'light' || stored === 'dark' ? stored : 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.add('light');
    } else {
      root.classList.remove('light');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    // Check if public signup is permitted by administrator
    fetch('/api/auth/signup-status', { headers: { Accept: 'application/json' } })
      .then(async res => {
        if (res.ok) {
          return await parseJsonSafe<any>(res);
        }
        return null;
      })
      .then(data => {
        if (data && typeof data.allowSignUp === 'boolean') {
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
          setError(
            lang === 'ar'
              ? 'تسجيل المستخدمين الجدد معطل حالياً من طرف المسؤول.'
              : "Les inscriptions de nouveaux utilisateurs sont actuellement désactivées par l'administrateur."
          );
          setIsLoading(false);
          return;
        }

        // Try backend registration
        try {
          const apiRes = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ email: email.trim(), password })
          });
          const apiData = await parseJsonSafe<any>(apiRes);
          if (apiData) {
            if (apiRes.ok && apiData.success && apiData.token) {
              login(apiData.token, apiData.user);
              return;
            }
            if (apiRes.status === 400 && apiData.error) {
              setError(apiData.error);
              setIsLoading(false);
              return;
            }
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
              setSuccess(
                lang === 'ar'
                  ? 'يرجى التحقق من بريدك الإلكتروني لتأكيد حسابك قبل تسجيل الدخول.'
                  : 'Vérifiez vos emails pour confirmer votre compte avant de vous connecter.'
              );
              return;
            } else if (sbError && !sbError.message.includes('Invalid path')) {
              setError(sbError.message);
              return;
            }
          }
        } catch (sbErr) {
          console.warn('Supabase signup error:', sbErr);
        }

        setError(
          lang === 'ar'
            ? 'حدث خطأ أثناء إنشاء الحساب.'
            : "Une erreur est survenue lors de l'inscription."
        );
      } else {
        // 1. Primary Authentication: Backend API (PostgreSQL + system database)
        try {
          const apiRes = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ email: email.trim(), password })
          });
          const apiData = await parseJsonSafe<any>(apiRes);
          if (apiData) {
            if (apiRes.ok && apiData.success && apiData.token) {
              login(apiData.token, apiData.user);
              return;
            }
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

        setError(
          lang === 'ar'
            ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
            : 'Identifiants de connexion incorrects.'
        );
      }
    } catch (err: any) {
      console.error('Login submit error:', err);
      setError(
        lang === 'ar'
          ? 'تعذر الاتصال بالخادم. يرجى المحاولة مرة أخرى.'
          : 'Impossible de joindre le serveur. Veuillez réessayer.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      dir={dir}
      className="relative min-h-screen flex flex-col justify-center py-10 sm:px-6 lg:px-8 overflow-hidden selection:bg-[#007A3D] selection:text-white transition-colors duration-300"
    >
      {/* Ambient Lighting Orbs with Smooth Clear Green & Red Atmosphere */}
      <div className="ambient-lighting-bg">
        <div className="ambient-light-orb ambient-light-primary" />
        <div className="ambient-light-orb ambient-light-secondary" />
        <div className="ambient-light-orb ambient-light-accent" />
        <div className="ambient-light-orb ambient-light-emerald-glow" />
        <div className="ambient-light-orb ambient-light-red" />
        <div className="ambient-light-orb ambient-light-subtle" />
      </div>

      {/* Subtle Background Mesh Grid Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,122,61,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,122,61,0.04)_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      {/* Top Bar Quick Controls (Language & Theme Toggle) Styled with Dashboard Aesthetic */}
      <div className="absolute top-5 right-5 sm:top-8 sm:right-8 z-20 flex items-center gap-3">
        <button
          type="button"
          onClick={() => setLang(lang === 'fr' ? 'ar' : 'fr')}
          className="group flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-black transition-all duration-300 backdrop-blur-2xl border border-white/10 dark:border-white/10 light:border-slate-200/90 border-l-[3px] border-l-[#007A3D] bg-zinc-900/65 dark:bg-zinc-900/65 light:bg-white/85 text-zinc-100 dark:text-zinc-100 light:text-slate-800 shadow-[0_6px_20px_-4px_rgba(0,0,0,0.35),inset_0_1px_0_0_rgba(255,255,255,0.12)] light:shadow-[0_6px_16px_-4px_rgba(15,23,42,0.06),inset_0_1px_0_0_rgba(255,255,255,0.9)] hover:border-emerald-500/50 hover:bg-emerald-500/10 hover:text-emerald-400 dark:hover:text-emerald-400 light:hover:text-emerald-600 hover:shadow-[0_8px_24px_rgba(0,122,61,0.2)] active:scale-95 cursor-pointer"
          title="Changer de langue / تغيير اللغة"
        >
          <div className="p-1 rounded-lg bg-emerald-500/15 border border-emerald-500/25 group-hover:bg-emerald-500/25 transition-colors">
            <Globe className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-600" />
          </div>
          <span className="tracking-wide">{lang === 'fr' ? 'العربية' : 'Français'}</span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          className="group p-2.5 rounded-2xl text-xs font-bold transition-all duration-300 backdrop-blur-2xl border border-white/10 dark:border-white/10 light:border-slate-200/90 border-l-[3px] border-l-[#D21034] bg-zinc-900/65 dark:bg-zinc-900/65 light:bg-white/85 text-zinc-100 dark:text-zinc-100 light:text-slate-800 shadow-[0_6px_20px_-4px_rgba(0,0,0,0.35),inset_0_1px_0_0_rgba(255,255,255,0.12)] light:shadow-[0_6px_16px_-4px_rgba(15,23,42,0.06),inset_0_1px_0_0_rgba(255,255,255,0.9)] hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-400 dark:hover:text-rose-400 light:hover:text-rose-600 hover:shadow-[0_8px_24px_rgba(210,16,52,0.2)] active:scale-95 cursor-pointer"
          title={theme === 'dark' ? 'Mode Clair' : 'Mode Sombre'}
        >
          <div className="p-1 rounded-lg bg-rose-500/15 border border-rose-500/25 group-hover:bg-rose-500/25 transition-colors">
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-emerald-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </div>
        </button>
      </div>

      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md">
        {/* Brand Logo with Dashboard Emerald Gradient */}
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex justify-center"
        >
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-[#00964b] via-[#007A3D] to-emerald-500 rounded-3xl blur-lg opacity-40 group-hover:opacity-65 transition duration-500" />
            <div className="relative w-18 h-18 bg-gradient-to-br from-[#00964b] via-[#007A3D] to-[#014d26] border border-white/25 rounded-2xl flex items-center justify-center shadow-xl shadow-[#007A3D]/35">
              <Building2 className="h-9 w-9 text-white drop-shadow-md" />
            </div>
          </div>
        </motion.div>

        {/* Title & Badge */}
        <motion.div
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mt-5"
        >
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] uppercase tracking-widest font-black bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 backdrop-blur-md mb-2 shadow-sm">
            Système Comptable Financier (SCF) Algérien
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            {isSignUp
              ? lang === 'ar'
                ? 'إنشاء حساب جديد'
                : 'Créer un compte'
              : lang === 'ar'
                ? 'Comptabilité SCF Algérie'
                : 'Comptabilité SCF Algérie'}
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-zinc-400 font-medium">
            {isSignUp
              ? lang === 'ar'
                ? 'أنشئ حسابك لبدء إدارة المحاسبة والتصريحات'
                : 'Créez votre accès pour commencer la gestion'
              : lang === 'ar'
                ? 'منصة المحاسبة المالية والتصريحات الجبائية G50 / G12'
                : 'Gestion comptable, bilan, facturation et déclarations fiscales'}
          </p>
        </motion.div>
      </div>

      {/* Main Glassmorphic Ambient Card */}
      <div className="relative z-10 mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <motion.div
          initial={{ y: 25, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="ambient-card py-8 px-6 sm:px-10 rounded-3xl relative overflow-hidden"
        >
          {/* Top Emerald Specular Reflection Line */}
          <div className="absolute top-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-emerald-400/40 to-transparent pointer-events-none" />

          <form className="space-y-5" onSubmit={handleSubmit}>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-500/10 border border-red-500/25 text-red-700 dark:text-red-300 px-4 py-3 rounded-2xl text-xs sm:text-sm font-medium flex gap-2.5 items-start backdrop-blur-md shadow-sm"
              >
                <AlertCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p>{error}</p>
                </div>
              </motion.div>
            )}

            {success && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 px-4 py-3 rounded-2xl text-xs sm:text-sm font-medium flex gap-2.5 items-start backdrop-blur-md shadow-sm"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p>{success}</p>
                </div>
              </motion.div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">
                {lang === 'ar' ? 'البريد الإلكتروني' : 'Adresse Email'}
              </label>
              <div className="relative rounded-2xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Mail className="h-4.5 w-4.5 text-emerald-600/70 dark:text-emerald-400/70" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-11 block w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#121214]/80 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:border-[#007A3D] dark:focus:border-emerald-400 focus:bg-white dark:focus:bg-[#121214] focus:ring-4 focus:ring-[#007A3D]/15 dark:focus:ring-emerald-500/20 transition-all duration-200 p-3.5 text-sm outline-none shadow-sm"
                  placeholder="admin@compta-algerie.dz"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                  {lang === 'ar' ? 'كلمة المرور' : 'Mot de passe'}
                </label>
              </div>
              <div className="relative rounded-2xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock className="h-4.5 w-4.5 text-emerald-600/70 dark:text-emerald-400/70" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-11 block w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#121214]/80 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:border-[#007A3D] dark:focus:border-emerald-400 focus:bg-white dark:focus:bg-[#121214] focus:ring-4 focus:ring-[#007A3D]/15 dark:focus:ring-emerald-500/20 transition-all duration-200 p-3.5 text-sm outline-none shadow-sm"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {/* Submit Button in Algerian Emerald Gradient matching Dashboard */}
            <div className="pt-2 flex flex-col gap-2.5">
              <button
                type="submit"
                disabled={isLoading}
                className="relative group w-full flex justify-center items-center gap-2 py-3.5 px-5 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-[#00964b] via-[#007A3D] to-[#014d26] hover:brightness-110 transition-all duration-300 shadow-lg shadow-[#007A3D]/30 border border-white/20 active:scale-[0.99] disabled:opacity-50 cursor-pointer overflow-hidden"
              >
                <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                {isLoading ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    {isSignUp
                      ? lang === 'ar'
                        ? 'جاري الإنشاء...'
                        : 'Inscription...'
                      : lang === 'ar'
                        ? 'جاري تسجيل الدخول...'
                        : 'Connexion en cours...'}
                  </>
                ) : isSignUp ? (
                  lang === 'ar'
                    ? 'تسجيل الحساب'
                    : "S'inscrire"
                ) : (
                  lang === 'ar'
                    ? 'تسجيل الدخول'
                    : 'Se connecter'
                )}
              </button>

              {!isSignUp && (
                <button
                  type="button"
                  onClick={() => {
                    setEmail('admin@accounting.local');
                    setPassword('admin123');
                  }}
                  className="w-full py-2 px-3 rounded-xl text-xs font-semibold text-zinc-400 hover:text-emerald-400 bg-white/5 hover:bg-emerald-500/10 border border-white/10 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>{lang === 'ar' ? 'ملء تلقائي لحساب المشرف التجريبي' : 'Remplir compte démo admin'}</span>
                </button>
              )}
            </div>
          </form>

          {/* Toggle Login / Signup Mode */}
          {allowSignUp ? (
            <div className="text-center mt-5">
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setError('');
                  setSuccess('');
                }}
                className="text-xs sm:text-sm font-bold text-[#007A3D] dark:text-emerald-400 hover:text-emerald-600 dark:hover:text-emerald-300 transition cursor-pointer focus:outline-none"
              >
                {isSignUp
                  ? lang === 'ar'
                    ? 'لديك حساب بالفعل؟ تسجيل الدخول'
                    : 'Déjà un compte ? Se connecter'
                  : lang === 'ar'
                    ? 'ليس لديك حساب؟ إنشاء حساب جديد'
                    : "Pas de compte ? S'inscrire"}
              </button>
            </div>
          ) : (
            <div className="mt-5 pt-4 border-t border-slate-200/60 dark:border-white/10 text-center">
              <p className="text-xs text-slate-500 dark:text-zinc-500 font-medium flex items-center justify-center gap-1.5">
                <UserX className="w-3.5 h-3.5" />
                {lang === 'ar'
                  ? 'تسجيل الحسابات الجديدة معطل من طرف الإدارة'
                  : "Inscriptions de nouveaux comptes désactivées par l'administrateur"}
              </p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Footer SCF Algérie */}
      <div className="mt-8 text-center text-xs text-slate-500 dark:text-zinc-500 font-medium">
        <p>© 2026 Système Comptable Financier (SCF) Algérie</p>
      </div>
    </div>
  );
}

