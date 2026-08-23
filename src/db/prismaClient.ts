import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
const { Pool } = pg;

const rawProjectRef = 
  process.env.SUPABASE_PROJECT_REF || 
  process.env.VITE_SUPABASE_PROJECT_REF || 
  'vtebnrysnzasnsyoynqf';

// Supabase Connection String resolution - Pooler priority for stability across Serverless & Cloud
const rawConnectionString = (
  process.env.DATABASE_URL || 
  process.env.SUPABASE_POOLER_URL || 
  process.env.POSTGRES_PRISMA_URL || 
  process.env.DIRECT_URL || 
  `postgres://postgres.${rawProjectRef}:59430844%40Sadou@aws-0-eu-north-1.pooler.supabase.com:6543/postgres?pgbouncer=true`
).replace('aws-0-eu-central-1', 'aws-0-eu-north-1');

// Helper to sanitize connection strings where password may contain special characters
function sanitizeConnectionString(str: string): string {
  try {
    const urlPattern = /^(postgres(?:ql)?:\/\/)([^:]+):(.+)@([^@/:]+)(?::(\d+))?(\/.*)?$/;
    const match = str.trim().match(urlPattern);
    if (match) {
      const [, proto, user, rawPassword, host, portStr, pathAndQuery] = match;
      const encodedPassword = encodeURIComponent(decodeURIComponent(rawPassword));
      const port = portStr ? `:${portStr}` : '';
      const rest = pathAndQuery || '/postgres';
      return `${proto}${user}:${encodedPassword}@${host}${port}${rest}`;
    }
  } catch (_) {}
  return str;
}

const connectionString = sanitizeConnectionString(rawConnectionString);

const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 8000,
  idleTimeoutMillis: 30000,
  max: process.env.VERCEL ? 5 : 15,
  allowExitOnIdle: true
});

const adapter = new PrismaPg(pool);

export const prisma = new PrismaClient({
  adapter,
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

export { pool };
export default prisma;
