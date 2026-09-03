import React, { useState } from 'react';
import { Shield, ShieldCheck, ShieldAlert, Sparkles, RefreshCw, CheckCircle2, AlertTriangle, ExternalLink } from 'lucide-react';
import { executeRecaptcha, verifyRecaptchaTokenOnServer } from '../utils/recaptcha';

interface RecaptchaTesterProps {
  actionName?: string;
  title?: string;
  subtitle?: string;
  customSiteKey?: string;
}

export const RecaptchaTester: React.FC<RecaptchaTesterProps> = ({
  actionName = 'admin_security_check',
  title = 'Test d\'évaluation du Score reCAPTCHA v3',
  subtitle = 'Exécutez un test en direct pour mesurer le score de confiance calculé par Google pour votre session.',
  customSiteKey
}) => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    score?: number;
    action?: string;
    challenge_ts?: string;
    hostname?: string;
    token?: string;
    latencyMs?: number;
    error?: string;
    simulated?: boolean;
    verdict?: 'HUMAN' | 'SUSPICIOUS' | 'BOT';
  } | null>(null);

  const runTest = async () => {
    setLoading(true);
    setResult(null);
    const start = performance.now();

    try {
      // 1. Execute client-side token generation
      const token = await executeRecaptcha(actionName, customSiteKey);
      if (!token) {
        setResult({
          success: false,
          error: 'Impossible de générer le jeton reCAPTCHA v3 (service inactif ou bloqué).'
        });
        return;
      }

      // 2. Verify token on server side
      const serverRes = await verifyRecaptchaTokenOnServer(token, actionName);
      const latency = Math.round(performance.now() - start);

      setResult({
        ...serverRes,
        token,
        latencyMs: latency
      });
    } catch (err: any) {
      setResult({
        success: false,
        error: err.message || 'Erreur inattendue lors du test.'
      });
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score?: number) => {
    if (score === undefined) return 'text-zinc-400';
    if (score >= 0.7) return 'text-emerald-400';
    if (score >= 0.5) return 'text-amber-400';
    return 'text-rose-400';
  };

  const getScoreBg = (score?: number) => {
    if (score === undefined) return 'bg-zinc-800';
    if (score >= 0.7) return 'bg-emerald-500/10 border-emerald-500/30';
    if (score >= 0.5) return 'bg-amber-500/10 border-amber-500/30';
    return 'bg-rose-500/10 border-rose-500/30';
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              {title}
              <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-blue-500/10 text-blue-300 border border-blue-500/20">
                Diagnostic V3
              </span>
            </h4>
            <p className="text-xs text-zinc-400 mt-0.5">
              {subtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={runTest}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-95 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Calcul du score...' : 'Tester reCAPTCHA v3'}
        </button>
      </div>

      {result && (
        <div className={`p-4 rounded-xl border animate-fade-in transition-all ${getScoreBg(result.score)}`}>
          {result.success ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <span className="text-xs font-bold text-white">
                    Évaluation réussie • {result.verdict === 'HUMAN' ? 'Profil Humain Légitime' : 'Analyse Complétée'}
                  </span>
                  {result.simulated && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-zinc-800 text-zinc-400">
                      Simulation locale / Clé test
                    </span>
                  )}
                </div>
                <div className="text-xs font-mono text-zinc-400">
                  Latence: <span className="text-white font-bold">{result.latencyMs} ms</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800/60">
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">Score Google</span>
                  <span className={`text-xl font-black font-mono ${getScoreColor(result.score)}`}>
                    {result.score !== undefined ? result.score.toFixed(2) : '1.00'}
                  </span>
                  <span className="text-[10px] text-zinc-400 block">
                    {result.score && result.score >= 0.7 ? '🟢 Confiance haute' : '🟡 Confiance moyenne'}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800/60">
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">Action testée</span>
                  <span className="text-xs font-mono font-bold text-white block truncate">
                    {result.action || actionName}
                  </span>
                  <span className="text-[10px] text-zinc-400 block">Identifiant vérifié</span>
                </div>

                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800/60">
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">Horodatage</span>
                  <span className="text-xs font-mono font-medium text-white block truncate">
                    {result.challenge_ts ? new Date(result.challenge_ts).toLocaleTimeString() : new Date().toLocaleTimeString()}
                  </span>
                  <span className="text-[10px] text-zinc-400 block">Timestamp Google</span>
                </div>

                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800/60">
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">Hôte / Origine</span>
                  <span className="text-xs font-mono font-bold text-white block truncate">
                    {result.hostname || window.location.hostname}
                  </span>
                  <span className="text-[10px] text-zinc-400 block">Domaine sécurisé</span>
                </div>
              </div>

              {result.token && (
                <div className="text-[10px] font-mono text-zinc-400 bg-zinc-900/90 p-2 rounded-lg border border-zinc-800/80 truncate">
                  <span className="text-zinc-400 font-bold uppercase mr-1">Jeton V3 généré :</span>
                  {result.token.substring(0, 48)}...
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-start gap-3 text-rose-400 text-xs">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-rose-300">Échec du test de vérification reCAPTCHA v3</p>
                <p className="text-rose-400/90 mt-0.5">{result.error}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
