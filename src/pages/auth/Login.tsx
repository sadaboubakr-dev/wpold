import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Building2, Lock, Mail, Play, AlertCircle, RefreshCw, ShieldAlert } from 'lucide-react';
import { googleSignIn } from '../../utils/firebaseAuth';
import { motion } from 'framer-motion';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isServerError, setIsServerError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsServerError(false);
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      // If server does not respond with JSON, or fails with non-OK status, handle it cleanly
      const contentType = res.headers.get('content-type');
      if (!res.ok || !contentType || !contentType.includes('application/json')) {
        const errorText = await res.text();
        console.error('Server error response:', errorText);
        setIsServerError(true);
        setError('Le serveur de base de données ne répond pas correctement. (Erreur ' + res.status + ')');
        return;
      }

      const data = await res.json();
      if (data.success) {
        login(data.token, data.user);
      } else {
        setError(data.error || 'Identifiants de connexion incorrects');
      }
    } catch (err: any) {
      console.error('Fetch login error:', err);
      setIsServerError(true);
      setError('Impossible de joindre le serveur. Cela est fréquent si l\'application est déployée sans base de données provisionnée.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setIsServerError(false);
    setIsLoading(true);

    try {
      const result = await googleSignIn();
      if (!result) {
        throw new Error('Google Sign-In failed');
      }

      const { idToken } = result;

      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      });

      const contentType = res.headers.get('content-type');
      if (!res.ok || !contentType || !contentType.includes('application/json')) {
        setIsServerError(true);
        setError('Échec d\'authentification auprès du serveur avec Google.');
        return;
      }

      const data = await res.json();
      if (data.success) {
        login(data.token, data.user);
      } else {
        setError(data.error || 'Erreur de connexion Google');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Erreur d\'authentification Google');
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
            Comptabilité SCF
          </h2>
          <p className="mt-2 text-center text-sm text-slate-500 font-medium">
            Système Comptable Financier Algérien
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
                  placeholder="admin@accounting.local"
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
                  placeholder="admin123"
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
                    Connexion en cours...
                  </>
                ) : (
                  'Se connecter'
                )}
              </button>
            </div>
          </form>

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

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2.5 py-3 px-4 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 text-sm font-semibold transition-all duration-150 cursor-pointer"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path fill="#EA4335" d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.136 4.114A5.99 5.99 0 0 1 8 12.5a5.99 5.99 0 0 1 5.99-6.015c1.47 0 2.822.535 3.864 1.417l3.076-3.076C18.997 2.19 16.29 1 13.99 1 7.37 1 2 6.37 2 12.99s5.37 11.99 11.99 11.99c6.6 0 11.99-5.39 11.99-11.99 0-.756-.08-1.5-.235-2.215H12.24Z" />
              </svg>
              Se connecter avec Google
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
