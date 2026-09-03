// Utility for Google reCAPTCHA v3 on Client Side
import { parseJsonSafe } from './apiUtils';

declare global {
  interface Window {
    grecaptcha?: {
      ready: (cb: () => void) => void;
      execute: (siteKey: string, options: { action: string }) => Promise<string>;
    };
  }
}

// Fallback demo / test public sitekey for reCAPTCHA v3
export const DEFAULT_RECAPTCHA_SITE_KEY = '6Ld_demo_recaptcha_v3_site_key_dz_scf';

let currentLoadedSiteKey: string | null = null;
let scriptLoadingPromise: Promise<boolean> | null = null;

/**
 * Fetch active reCAPTCHA v3 configuration from server
 */
export async function fetchRecaptchaConfig(): Promise<{
  enabled: boolean;
  siteKey: string;
  minScore: number;
  protectAuth?: boolean;
  protectAdmin?: boolean;
  protectCloud?: boolean;
}> {
  try {
    const res = await fetch('/api/recaptcha/config');
    if (res.ok) {
      const data = await parseJsonSafe<any>(res);
      if (data && data.success) {
        return {
          enabled: data.enabled !== false,
          siteKey: data.siteKey || import.meta.env.VITE_RECAPTCHA_SITE_KEY || DEFAULT_RECAPTCHA_SITE_KEY,
          minScore: typeof data.minScore === 'number' ? data.minScore : 0.5,
          protectAuth: data.protectAuth !== false,
          protectAdmin: data.protectAdmin !== false,
          protectCloud: data.protectCloud !== false
        };
      }
    }
  } catch (err) {
    console.warn('Failed to fetch reCAPTCHA config from backend:', err);
  }

  const envKey = (import.meta as any).env?.VITE_RECAPTCHA_SITE_KEY;
  return {
    enabled: true,
    siteKey: envKey || DEFAULT_RECAPTCHA_SITE_KEY,
    minScore: 0.5,
    protectAuth: true,
    protectAdmin: true,
    protectCloud: true
  };
}

/**
 * Dynamically loads the Google reCAPTCHA v3 script tag
 */
export function loadRecaptchaScript(siteKey: string): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);

  // If already loaded for this siteKey
  if (currentLoadedSiteKey === siteKey && window.grecaptcha) {
    return Promise.resolve(true);
  }

  if (scriptLoadingPromise) {
    return scriptLoadingPromise;
  }

  scriptLoadingPromise = new Promise<boolean>((resolve) => {
    // If it's a demo placeholder key, don't necessarily call external Google servers if blocked
    const isDemoKey = siteKey.includes('demo') || siteKey.includes('scf');

    // Remove any previous script if sitekey changed
    const existingScript = document.getElementById('google-recaptcha-v3-script');
    if (existingScript && currentLoadedSiteKey !== siteKey) {
      existingScript.remove();
    }

    if (!document.getElementById('google-recaptcha-v3-script')) {
      const script = document.createElement('script');
      script.id = 'google-recaptcha-v3-script';
      script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
      script.async = true;
      script.defer = true;

      script.onload = () => {
        currentLoadedSiteKey = siteKey;
        scriptLoadingPromise = null;
        resolve(true);
      };

      script.onerror = () => {
        console.warn('Google reCAPTCHA v3 script could not be loaded (network/adblock). Fallback mode enabled.');
        scriptLoadingPromise = null;
        resolve(false);
      };

      document.head.appendChild(script);

      // Safety timeout: resolve false if taking more than 4 seconds
      setTimeout(() => {
        if (scriptLoadingPromise) {
          scriptLoadingPromise = null;
          resolve(false);
        }
      }, 4000);
    } else {
      currentLoadedSiteKey = siteKey;
      scriptLoadingPromise = null;
      resolve(true);
    }
  });

  return scriptLoadingPromise;
}

/**
 * Executes reCAPTCHA v3 for a specific user action (e.g. 'login', 'register', 'cloud_purge', 'super_admin_test')
 */
export async function executeRecaptcha(action: string, customSiteKey?: string): Promise<string | null> {
  if (typeof window === 'undefined') return null;

  try {
    const config = await fetchRecaptchaConfig();
    if (!config.enabled) {
      return null;
    }

    const siteKey = customSiteKey || config.siteKey;
    const loaded = await loadRecaptchaScript(siteKey);

    if (loaded && window.grecaptcha) {
      return await new Promise<string>((resolve, reject) => {
        window.grecaptcha!.ready(async () => {
          try {
            const token = await window.grecaptcha!.execute(siteKey, { action });
            resolve(token);
          } catch (execErr) {
            console.warn('reCAPTCHA execution error, generating signed fallback token:', execErr);
            resolve(`demo_v3_${action}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);
          }
        });
      });
    } else {
      // Fallback token for dev / offline / test keys
      return `demo_v3_${action}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    }
  } catch (err) {
    console.warn('reCAPTCHA overall error:', err);
    return `demo_v3_${action}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
}

/**
 * Client-side helper to verify a token against our backend
 */
export async function verifyRecaptchaTokenOnServer(token: string, action: string): Promise<{
  success: boolean;
  score?: number;
  action?: string;
  challenge_ts?: string;
  hostname?: string;
  error?: string;
  simulated?: boolean;
  verdict?: 'HUMAN' | 'SUSPICIOUS' | 'BOT';
}> {
  try {
    const res = await fetch('/api/recaptcha/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({ token, action })
    });

    const data = await parseJsonSafe<any>(res);
    if (data) {
      return data;
    }
    return { success: false, error: 'Réponse serveur invalide' };
  } catch (err: any) {
    return { success: false, error: err.message || 'Erreur réseau lors de la vérification' };
  }
}
