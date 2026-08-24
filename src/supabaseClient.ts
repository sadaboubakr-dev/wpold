import { createBrowserClient } from '@supabase/ssr';

const rawUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://vtebnrysnzasnsyoynqf.supabase.co';

const supabaseUrl = rawUrl.replace(/\/+$/, '').trim();

const supabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ0ZWJucnlzbnphc25zeW95bnFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQyNTY0MjIsImV4cCI6MjA5OTgzMjQyMn0.ZSCNWxNdwlTHuvSTiZcy9o31Tk7omp_82zZ1qGOFqyo'
).trim();

export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
