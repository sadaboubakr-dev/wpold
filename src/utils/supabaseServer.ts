import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { Request, Response } from 'express';

const DEFAULT_PROJECT_REF = 'vtebnrysnzasnsyoynqf';
const rawUrl =
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  `https://${DEFAULT_PROJECT_REF}.supabase.co`;

export const supabaseUrl = rawUrl.replace(/\/+$/, '').trim();

export const supabaseAnonKey = (
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ0ZWJucnlzbnphc25zeW95bnFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQyNTY0MjIsImV4cCI6MjA5OTgzMjQyMn0.ZSCNWxNdwlTHuvSTiZcy9o31Tk7omp_82zZ1qGOFqyo'
).trim();

export const supabaseServiceRoleKey = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  supabaseAnonKey
).trim();

/**
 * Creates an administrative Supabase client using the service role key.
 * This client bypasses Row Level Security (RLS) for server-side trusted tasks.
 */
export function getSupabaseAdminClient(): SupabaseClient {
  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Creates a user-scoped Supabase client initialized with the provided user's Bearer JWT.
 * Respects Row Level Security (RLS) policies as the authenticated user.
 */
export function getSupabaseUserClient(accessToken: string): SupabaseClient {
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Creates a Supabase client for SSR or Express API routes that reads and writes cookies.
 */
export function createSupabaseReqClient(req: Request, res?: Response): SupabaseClient {
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        const cookies = req.headers.cookie;
        if (!cookies) return [];
        return cookies.split(';').map((c) => {
          const [name, ...rest] = c.trim().split('=');
          return { name, value: decodeURIComponent(rest.join('=')) };
        });
      },
      setAll(cookiesToSet) {
        if (!res || res.headersSent) return;
        cookiesToSet.forEach(({ name, value, options }) => {
          let cookieStr = `${name}=${encodeURIComponent(value)}`;
          if (options?.maxAge) cookieStr += `; Max-Age=${options.maxAge}`;
          if (options?.domain) cookieStr += `; Domain=${options.domain}`;
          if (options?.path) cookieStr += `; Path=${options.path || '/'}`;
          if (options?.sameSite) cookieStr += `; SameSite=${options.sameSite}`;
          if (options?.secure) cookieStr += '; Secure';
          if (options?.httpOnly) cookieStr += '; HttpOnly';
          res.append('Set-Cookie', cookieStr);
        });
      },
    },
  });
}

/**
 * Helper to extract and verify the current authenticated user from an incoming request.
 */
export async function getAuthenticatedUser(req: Request) {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const client = getSupabaseUserClient(token);
    const { data: { user }, error } = await client.auth.getUser(token);
    if (!error && user) {
      return { user, error: null };
    }
  }

  // Fallback to cookie-based session
  const cookieClient = createSupabaseReqClient(req);
  const { data: { user }, error } = await cookieClient.auth.getUser();
  return { user, error };
}
