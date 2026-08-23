import pg from 'pg';
const { Pool } = pg;

const rawConnectionString = (
  process.env.DATABASE_URL ||
  process.env.SUPABASE_POOLER_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.DIRECT_URL
)?.replace('aws-0-eu-central-1', 'aws-0-eu-north-1');

// Database is optional: without an explicitly configured URL the app uses database.json.
export const hasDatabaseConfig = Boolean(rawConnectionString?.trim());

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

const connectionString = rawConnectionString ? sanitizeConnectionString(rawConnectionString) : undefined;

// Keep the local/no-integration path completely offline. The server guards all
// Prisma calls with hasDatabaseConfig and uses database.json when this is false.
export const pool = connectionString
  ? new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 8000,
      idleTimeoutMillis: 30000,
      max: process.env.VERCEL ? 5 : 15,
      allowExitOnIdle: true,
    })
  : ({
      connect: async () => {
        throw new Error('Database is not configured.');
      },
    } as any);

export const prisma = new Proxy({}, {
  get() {
    return new Proxy(() => undefined, {
      get: () => () => Promise.reject(new Error('Database is not configured.')),
      apply: () => Promise.reject(new Error('Database is not configured.')),
    });
  },
}) as any;

export default prisma;
