import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Building2, Lock, Mail, Play, AlertCircle, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
// @ts-ignore
import { supabase } from '../../supabaseClient';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isServerError, setIsServerError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsServerError(false);
    setIsLoading(true);

    try {
      if (isSignUp) {
        // Sign Up with Supabase Auth
        const { data, error: sbError } = await supabase.auth.signUp({
          email,
          password,
        });

        if (sbError) {
          setError(sbError.message);
        } else if (data?.user) {
          if (data.session) {
            // Logged in immediately after sign up
            login(data.session.access_token, {
              id: data.user.id,
              name: data.user.email?.split('@')[0] || 'Utilisateur',
              email: data.user.email || '',
              passwordHash: '',
              role: 'ADMIN',
              createdAt: data.user.created_at || new Date().toISOString()
            });
          } else {
            // session is null -> do not redirect to dashboard
            setSuccess("Check your email and confirm your account before logging in.");
          }
        } else {
          setError("Une erreur inattendue est survenue lors de l'inscription.");
        }
      } else {
        // Sign In with Supabase Auth
        const { data, error: sbError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (data?.session && data?.user) {
          // Redirect only when a real session exists
          login(data.session.access_token, {
            id: data.user.id,
            name: data.user.email?.split('@')[0] || 'Utilisateur',
            email: data.user.email || '',
            passwordHash: '',
            role: 'ADMIN',
            createdAt: data.user.created_at || new Date().toISOString()
          });
        } else {
          // Fallback to local server API authentication
          try {
            const apiRes = await fetch('/api/auth/login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email, password })
            });
            const apiData = await apiRes.json();
            if (apiRes.ok && apiData.success) {
              login(apiData.token, apiData.user);
              return;
            }
          } catch (backendErr) {
            console.error('Backend login fallback failed:', backendErr);
          }

          if (sbError) {
            if (sbError.message.toLowerCase().includes('email not confirmed')) {
              setError("Veuillez confirmer votre e-mail via le lien envoyé par Supabase, ou connectez-vous directement.");
            } else if (sbError.message.includes('Invalid login credentials')) {
              setError('Identifiants de connexion incorrects ou utilisateur non trouvé.');
            } else {
              setError(sbError.message);
            }
          } else {
            setError("Identifiants incorrects ou utilisateur non trouvé.");
          }
        }
      }
    } catch (err: any) {
      console.error('Supabase auth error:', err);
      setIsServerError(true);
      setError(err.message || 'Impossible de joindre le serveur Supabase Auth.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = () => {
    // Inject the offline demo session token to run fully local-client-side
    login('demo-token-12345', {
      id: 'demo-admin',
      name: 'Utilisateur Démo',
      email: 'demo@accounting.local',
      passwordHash: '',
      role: 'ADMIN',
      createdAt: new Date().toISOString()
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-gray-100 to-slate-200 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4 }}
          className="flex justify-center"
        >
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Building2 className="h-9 w-9 text-white" />
          </div>
        </motion.div>
        
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.4 }}
        >
          <h2 className="mt-6 text-center text-3xl font-extrabold tracking-tight text-slate-900">
            {isSignUp ? 'Créer un compte' : 'Comptabilité SCF'}
          </h2>
          <p className="mt-2 text-center text-sm text-slate-500 font-medium">
            {isSignUp ? 'Créez votre accès pour commencer la gestion' : 'Système Comptable Financier Algérien'}
          </p>
        </motion.div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <motion.div 
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="bg-white py-8 px-6 border border-slate-200/80 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] sm:px-10"
        >
          <form className="space-y-5" onSubmit={handleSubmit}>
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 border border-red-100 text-red-700 px-4 py-3 rounded-xl text-sm font-medium flex gap-2.5 items-start"
              >
                <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p>{error}</p>
                  {isServerError && (
                    <div className="mt-2.5 pt-2 border-t border-red-100">
                      <p className="text-xs text-red-600 font-normal leading-relaxed mb-2">
                        Vous pouvez continuer immédiatement en utilisant le Mode Démo. Tous vos comptes, factures et écritures seront sauvegardés localement dans votre navigateur.
                      </p>
                      <button
                        type="button"
                        onClick={handleDemoLogin}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 transition duration-150 cursor-pointer"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        Activer le Mode Démo
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {success && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-green-50 border border-green-100 text-green-700 px-4 py-3 rounded-xl text-sm font-medium flex gap-2.5 items-start"
              >
                <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-green-600 font-bold text-xs">✓</span>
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
              <div className="relative rounded-xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-11 block w-full rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 focus:bg-white text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all duration-200 p-3 text-sm focus:outline-none"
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
              <div className="relative rounded-xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-11 block w-full rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 focus:bg-white text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all duration-200 p-3 text-sm focus:outline-none"
                  placeholder="******"
                />
              </div>
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center items-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 active:scale-98 shadow-md shadow-blue-500/10 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:opacity-50 transition-all duration-150 cursor-pointer"
              >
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

          <div className="text-center mt-4">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setError('');
                setSuccess('');
              }}
              className="text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline transition cursor-pointer focus:outline-none"
            >
              {isSignUp ? 'Déjà un compte ? Se connecter' : "Pas de compte ? S'inscrire"}
            </button>
          </div>

          <div className="relative flex items-center my-6">
            <div className="flex-grow border-t border-slate-100" />
            <span className="flex-shrink mx-4 text-xs text-slate-400 font-medium uppercase tracking-wider">
              ou explorer sans serveur
            </span>
            <div className="flex-grow border-t border-slate-100" />
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleDemoLogin}
              className="w-full flex items-center justify-center gap-2.5 py-3 px-4 border border-blue-200 rounded-xl bg-blue-50/40 hover:bg-blue-50 active:bg-blue-100 text-blue-700 text-sm font-semibold transition-all duration-150 cursor-pointer shadow-sm"
            >
              <Play className="h-4 w-4 fill-current text-blue-600" />
              Lancer en Mode Démo (Hors-ligne)
            </button>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-center mt-6 text-xs text-slate-400"
        >
          <p>Identifiants par défaut : <span className="font-mono text-slate-500 bg-slate-100 px-1 py-0.5 rounded">admin@accounting.local</span> / <span className="font-mono text-slate-500 bg-slate-100 px-1 py-0.5 rounded">admin123</span></p>
        </motion.div>
      </div>
    </div>
  );
}
