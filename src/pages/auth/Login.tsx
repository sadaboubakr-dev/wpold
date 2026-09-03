import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useI18n } from '../../i18n';
import { Building2, Lock, Mail, AlertCircle, RefreshCw, UserX, Sun, Moon, Globe, CheckCircle2, ArrowLeft, ArrowRight, Sparkles, Phone, User as UserIcon } from 'lucide-react';
import { motion } from 'framer-motion';
// @ts-ignore
import { supabase } from '../../supabaseClient';
import { parseJsonSafe } from '../../utils/apiUtils';
import { normalizeLogoScale, getCleanLogoUrl } from '../../utils/logoUtils';
import { executeRecaptcha } from '../../utils/recaptcha';
import { RecaptchaBadge } from '../../components/RecaptchaBadge';

interface LoginProps {
  initialIsSignUp?: boolean;
  initialPlan?: string;
  onBackToLanding?: () => void;
  onStartDemo?: () => void;
}

export function Login({
  initialIsSignUp = false,
  initialPlan,
  onBackToLanding,
  onStartDemo
}: LoginProps = {}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(initialIsSignUp);
  const [allowSignUp, setAllowSignUp] = useState(true);
  const [appLogo, setAppLogo] = useState<string | undefined>(() => {
    try {
      const stored = localStorage.getItem('app_logo');
      return stored && stored !== 'undefined' && stored !== 'null' && stored.trim() !== '' ? stored : undefined;
    } catch {
      return undefined;
    }
  });
  const [logoScaleLogin, setLogoScaleLogin] = useState<number>(() => {
    try {
      const stored = localStorage.getItem('app_logo_scale_login');
      return normalizeLogoScale(stored, 100);
    } catch {
      return 100;
    }
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const { lang, setLang } = useI18n();
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const langMenuRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target as Node)) {
        setIsLangMenuOpen(false);
      }
    };
    if (isLangMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isLangMenuOpen]);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const stored = localStorage.getItem('theme');
    return stored === 'light' || stored === 'dark' ? stored : 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('light');
    root.classList.remove('dark');
    localStorage.setItem('theme', 'light');
  }, [theme]);

  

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
        if (data) {
          if (typeof data.allowSignUp === 'boolean') {
            setAllowSignUp(data.allowSignUp);
            if (!data.allowSignUp) {
              setIsSignUp(false);
            }
          }
          if (data.logo) {
            setAppLogo(data.logo);
            try { localStorage.setItem('app_logo', data.logo); } catch {}
          }
          if (data.logoScaleLogin) {
            const normalized = normalizeLogoScale(data.logoScaleLogin, 100);
            setLogoScaleLogin(normalized);
            try { localStorage.setItem('app_logo_scale_login', String(normalized)); } catch {}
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

        // Try backend registration with reCAPTCHA v3 verification
        try {
          const recaptchaToken = await executeRecaptcha('register');
          const apiRes = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json', 
              Accept: 'application/json',
              'x-recaptcha-token': recaptchaToken || ''
            },
            body: JSON.stringify({ 
              name: name.trim() || undefined,
              email: email.trim(), 
              phone: phone.trim() || undefined,
              password,
              recaptchaToken: recaptchaToken || undefined
            })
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
              options: {
                data: {
                  name: name.trim() || undefined,
                  phone: phone.trim() || undefined,
                }
              }
            });

            if (data?.session && data?.user) {
              login(data.session.access_token, {
                id: data.user.id,
                name: name.trim() || data.user.email?.split('@')[0] || 'Utilisateur',
                email: data.user.email || '',
                phone: phone.trim() || undefined,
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
          const recaptchaToken = await executeRecaptcha('login');
          const apiRes = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json', 
              Accept: 'application/json',
              'x-recaptcha-token': recaptchaToken || ''
            },
            body: JSON.stringify({ 
              email: email.trim(), 
              password,
              recaptchaToken: recaptchaToken || undefined
            })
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
      className="relative min-h-screen flex flex-col justify-center py-10 sm:px-6 lg:px-8 overflow-hidden selection:bg-primary selection:text-white transition-colors duration-300"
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
      <div className="absolute top-5 left-5 right-5 sm:top-8 sm:left-8 sm:right-8 z-20 flex items-center justify-between pointer-events-auto">
        {onBackToLanding ? (
          <button
            type="button"
            onClick={onBackToLanding}
            className="flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all duration-300 backdrop-blur-2xl border border-slate-200/90 bg-white/90 text-slate-800 shadow-sm hover:border-primary-500 hover:text-primary-700 active:scale-95 cursor-pointer"
          >
            {dir === 'rtl' ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
            <span>{lang === 'ar' ? 'العودة للرئيسية' : 'Présentation & Tarifs'}</span>
          </button>
        ) : <div />}

        <div className="flex items-center gap-3">
          {onStartDemo && (
            <button
              type="button"
              onClick={onStartDemo}
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-bold border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition shadow-sm cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>{lang === 'ar' ? 'تجربة فورية' : 'Démo 1-Clic'}</span>
            </button>
          )}

          <div className="relative" ref={langMenuRef}>
            <button
              type="button"
              onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
              className={`group flex items-center justify-center p-2.5 rounded-2xl text-xs font-black transition-all duration-300 backdrop-blur-2xl border shadow-sm active:scale-95 cursor-pointer ${
                isLangMenuOpen
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-500/20'
                  : 'border-slate-200/90 bg-white/90 text-slate-800 hover:border-emerald-500 hover:text-emerald-700 hover:bg-emerald-50/50'
              }`}
              title={lang === 'fr' ? 'Changer de langue (Français)' : 'تغيير اللغة (العربية)'}
              aria-label="Changer de langue / تغيير اللغة"
              aria-expanded={isLangMenuOpen}
            >
              <Globe className={`w-4 h-4 text-emerald-600 transition-transform duration-300 ${isLangMenuOpen ? 'rotate-45' : 'group-hover:rotate-12'}`} />
            </button>

            {isLangMenuOpen && (
              <div
                className={`absolute top-full mt-2 z-50 w-56 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200/80 shadow-2xl p-1.5 transition-all animate-in fade-in zoom-in-95 duration-150 ${
                  lang === 'ar' ? 'left-0' : 'right-0'
                }`}
              >
                <div className="px-3 py-1.5 border-b border-slate-100 mb-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    {lang === 'ar' ? 'اختر لغة الواجهة' : 'Sélectionner la langue'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setLang('fr');
                    setIsLangMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition cursor-pointer ${
                    lang === 'fr'
                      ? 'bg-emerald-50 text-emerald-900 font-bold'
                      : 'text-slate-700 hover:bg-slate-50 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl leading-none">🇫🇷</span>
                    <div>
                      <div className="text-xs leading-tight">Français</div>
                      <div className="text-[10px] text-slate-400 font-normal">Français (SCF Algérie)</div>
                    </div>
                  </div>
                  {lang === 'fr' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLang('ar');
                    setIsLangMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition cursor-pointer mt-0.5 ${
                    lang === 'ar'
                      ? 'bg-emerald-50 text-emerald-900 font-bold'
                      : 'text-slate-700 hover:bg-slate-50 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl leading-none">🇩🇿</span>
                    <div>
                      <div className="text-xs leading-tight">العربية</div>
                      <div className="text-[10px] text-slate-400 font-normal">اللغة العربية (الجزائر)</div>
                    </div>
                  </div>
                  {lang === 'ar' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md">
        {/* Brand Logo */}
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex justify-center"
        >
          <div className="relative group flex items-center justify-center">
            <img 
              src={getCleanLogoUrl(appLogo)} 
              alt="Logo" 
              className="object-contain drop-shadow-sm max-w-full max-h-full" 
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.src.includes('/pwa-logo.svg')) {
                  target.src = '/pwa-logo.svg';
                }
              }}
              style={{ 
                width: `${(normalizeLogoScale(logoScaleLogin, 100) / 100) * 5}rem`, 
                height: `${(normalizeLogoScale(logoScaleLogin, 100) / 100) * 5}rem`,
                maxHeight: '120px',
                maxWidth: '120px'
              }} 
            />
          </div>
        </motion.div>

        {/* Title & Badge */}
        <motion.div
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mt-5"
        >
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] uppercase tracking-widest font-black bg-primary-500/10 dark:bg-primary-500/15 border border-primary-500/25 text-primary-600 dark:text-primary-400 backdrop-blur-md mb-2 shadow-sm">
            Système Comptable Financier (SCF) Algérien
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#686A6C] dark:text-[#686A6C]">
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
          <div className="absolute top-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-primary-400/40 to-transparent pointer-events-none" />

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
                className="bg-primary-500/10 border border-primary-500/25 text-primary-700 dark:text-primary-300 px-4 py-3 rounded-2xl text-xs sm:text-sm font-medium flex gap-2.5 items-start backdrop-blur-md shadow-sm"
              >
                <CheckCircle2 className="h-4 w-4 text-primary-500 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p>{success}</p>
                </div>
              </motion.div>
            )}

            {isSignUp && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">
                  {lang === 'ar' ? 'الاسم الكامل أو اسم المؤسسة' : 'Nom complet / Raison sociale'}
                </label>
                <div className="relative rounded-2xl">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <UserIcon className="h-4.5 w-4.5 text-primary-600/70 dark:text-primary-400/70" />
                  </div>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="pl-11 block w-full rounded-2xl border border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20 active:border-emerald-500 active:ring-4 active:ring-emerald-500/20 focus:outline-none active:outline-none transition-all duration-200 p-3.5 text-sm outline-none shadow-sm"
                    placeholder={lang === 'ar' ? 'محمد بن علي / سارل النور' : 'Ex: SARL Comptabilité Algérie'}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">
                {lang === 'ar' ? 'البريد الإلكتروني' : 'Adresse Email'}
              </label>
              <div className="relative rounded-2xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Mail className="h-4.5 w-4.5 text-primary-600/70 dark:text-primary-400/70" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-11 block w-full rounded-2xl border border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20 active:border-emerald-500 active:ring-4 active:ring-emerald-500/20 focus:outline-none active:outline-none transition-all duration-200 p-3.5 text-sm outline-none shadow-sm"
                  placeholder="contact@entreprise-algerie.dz"
                />
              </div>
            </div>

            {isSignUp && (
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                    {lang === 'ar' ? 'رقم الهاتف' : 'Numéro de téléphone'}
                  </label>
                  <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">
                    {lang === 'ar' ? 'الجزائر +213' : '+213 DZ'}
                  </span>
                </div>
                <div className="relative rounded-2xl">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Phone className="h-4.5 w-4.5 text-primary-600/70 dark:text-primary-400/70" />
                  </div>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="pl-11 block w-full rounded-2xl border border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20 active:border-emerald-500 active:ring-4 active:ring-emerald-500/20 focus:outline-none active:outline-none transition-all duration-200 p-3.5 text-sm outline-none shadow-sm"
                    placeholder="0550 12 34 56 / 0661 ..."
                  />
                </div>
              </div>
            )}

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                  {lang === 'ar' ? 'كلمة المرور' : 'Mot de passe'}
                </label>
              </div>
              <div className="relative rounded-2xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock className="h-4.5 w-4.5 text-primary-600/70 dark:text-primary-400/70" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-11 block w-full rounded-2xl border border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20 active:border-emerald-500 active:ring-4 active:ring-emerald-500/20 focus:outline-none active:outline-none transition-all duration-200 p-3.5 text-sm outline-none shadow-sm"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {/* Submit Button in Algerian Emerald Gradient matching Dashboard */}
            <div className="pt-2 flex flex-col gap-2.5">
              <button
                type="submit"
                disabled={isLoading}
                className="relative group w-full flex justify-center items-center gap-2 py-3.5 px-5 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-primary-400 via-primary to-primary-700 hover:brightness-110 transition-all duration-300 shadow-lg shadow-primary/30 border border-white/20 active:scale-[0.99] disabled:opacity-50 cursor-pointer overflow-hidden"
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
                className="text-xs sm:text-sm font-bold text-primary dark:text-primary-400 hover:text-primary-600 dark:hover:text-primary-300 transition cursor-pointer focus:outline-none"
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

          {/* Google reCAPTCHA v3 Protection Badge */}
          <div className="mt-5 pt-3 border-t border-slate-200/60 dark:border-zinc-800/80">
            <RecaptchaBadge variant="inline" />
          </div>
        </motion.div>
      </div>

      {/* Footer SCF Algérie */}
      <div className="mt-8 text-center text-xs text-slate-500 dark:text-zinc-500 font-medium">
        <p>© 2026 Système Comptable Financier (SCF) Algérie</p>
      </div>
    </div>
  );
}

