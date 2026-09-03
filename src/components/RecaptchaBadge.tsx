import React from 'react';
import { ShieldCheck } from 'lucide-react';

interface RecaptchaBadgeProps {
  variant?: 'inline' | 'compact' | 'floating' | 'banner';
  className?: string;
  score?: number | null;
  action?: string;
}

export const RecaptchaBadge: React.FC<RecaptchaBadgeProps> = ({
  variant = 'inline',
  className = '',
  score,
  action
}) => {
  if (variant === 'compact') {
    return (
      <div className={`flex items-center gap-1.5 text-[10px] text-zinc-400 dark:text-zinc-500 select-none ${className}`}>
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
        <span>
          Protégé par <strong className="font-semibold text-zinc-300">reCAPTCHA v3</strong>
        </span>
        {typeof score === 'number' && (
          <span className="ml-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Score: {score.toFixed(2)}
          </span>
        )}
      </div>
    );
  }

  if (variant === 'banner') {
    return (
      <div className={`p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-between gap-3 text-xs ${className}`}>
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-zinc-200 text-xs flex items-center gap-2">
              Protection Active Google reCAPTCHA v3
              <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Score IA
              </span>
            </p>
            <p className="text-[11px] text-zinc-400 leading-tight">
              Analyse comportementale en arrière-plan sans puzzles visuels.
            </p>
          </div>
        </div>
        <div className="text-[10px] text-right text-zinc-400 shrink-0">
          <a
            href="https://policies.google.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline text-primary-400"
          >
            Confidentialité
          </a>
          {' • '}
          <a
            href="https://policies.google.com/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline text-primary-400"
          >
            Conditions
          </a>
        </div>
      </div>
    );
  }

  // Default inline version (Google TOS compliant)
  return (
    <div className={`text-center text-[10px] text-zinc-400 dark:text-zinc-500 leading-relaxed ${className}`}>
      <span className="inline-flex items-center gap-1">
        <ShieldCheck className="w-3 h-3 text-emerald-500 inline shrink-0" />
        Ce service est sécurisé par <strong>Google reCAPTCHA v3</strong>.
      </span>{' '}
      Consultez les{' '}
      <a
        href="https://policies.google.com/privacy"
        target="_blank"
        rel="noopener noreferrer"
        className="underline hover:text-zinc-300 text-primary-400"
      >
        Règles de confidentialité
      </a>{' '}
      et{' '}
      <a
        href="https://policies.google.com/terms"
        target="_blank"
        rel="noopener noreferrer"
        className="underline hover:text-zinc-300 text-primary-400"
      >
        Conditions d'utilisation
      </a>{' '}
      de Google.
    </div>
  );
};
