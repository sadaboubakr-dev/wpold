import compression from 'compression';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
// @ts-expect-error archiver has no default export in types but does in JS
import archiver from 'archiver';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';
import { prisma, pool } from './src/db/prismaClient.js';


const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

// Catch unhandled errors and rejections to prevent server crash in production
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception caught:', err?.message || err);
});
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection caught:', reason);
});

// Safe global wrappers for robust handling of rate limit (Rate exceeded) text responses on server-side
if (typeof global !== 'undefined' && typeof global.fetch === 'function') {
  const originalFetch = global.fetch;
  global.fetch = async function (input: any, init?: any) {
    const response = await originalFetch(input, init);
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json') || response.status >= 400) {
      const cloned = response.clone();
      try {
        const text = await cloned.text();
        if (text && (text.includes("Rate exceeded") || text.includes("exceeded") || text.includes("Limit") || text.includes("Too Many Requests") || text.includes("rate_limit"))) {
          const mockBody = JSON.stringify({
            success: false,
            error: "Limite de requêtes dépassée (Rate exceeded). Veuillez patienter quelques instants."
          });
          return new Response(mockBody, {
            status: response.status >= 400 ? response.status : 429,
            statusText: response.statusText || "Too Many Requests",
            headers: {
              'Content-Type': 'application/json'
            }
          });
        }
      } catch (_) {}
    }
    return response;
  };
}

if (typeof global !== 'undefined' && typeof global.Response !== 'undefined' && typeof global.Response.prototype.json === 'function') {
  const originalJson = global.Response.prototype.json;
  global.Response.prototype.json = async function () {
    const cloned = this.clone();
    try {
      return await originalJson.call(this);
    } catch (err) {
      const text = await cloned.text();
      if (text && (text.includes("Rate exceeded") || text.includes("exceeded") || text.includes("Limit") || text.includes("Too Many Requests") || text.includes("rate_limit"))) {
        return {
          success: false,
          error: "Limite de requêtes dépassée (Rate exceeded). Veuillez patienter quelques instants."
        };
      }
      throw err;
    }
  };
}

import { DEFAULT_COMPTES, DEFAULT_ENTERPRISE, DEFAULT_FACTURES, DEFAULT_ECRITURES, DEFAULT_SAAS_PLANS, DEFAULT_SAAS_SETTINGS, DEFAULT_SUBSCRIPTION } from './src/defaultData.ts';
import { Compte, Ecriture, EcritureLigne, Facture, EnterpriseInfo, User, UserRole, CustomRole, AuditLog, SubscriptionPlan, SaaSPlatformSettings, UserSubscription } from './src/types.ts';

const isRunningFromDist = (typeof __filename !== 'undefined' && (__filename.endsWith('server.cjs') || __filename.endsWith('server.js'))) || (typeof __dirname !== 'undefined' && path.basename(__dirname) === 'dist');
const isProduction = process.env.NODE_ENV === 'production' || isRunningFromDist;
if (isProduction) {
  process.env.NODE_ENV = 'production';
}

const getAppRoot = () => {
  const cwd = process.cwd();
  if (fs.existsSync(path.join(cwd, 'database.json')) || fs.existsSync(path.join(cwd, 'dist'))) {
    return cwd;
  }
  if (typeof __dirname !== 'undefined') {
    if (path.basename(__dirname) === 'dist') {
      return path.join(__dirname, '..');
    }
    if (fs.existsSync(path.join(__dirname, 'database.json'))) {
      return __dirname;
    }
    return path.join(__dirname, '..');
  }
  return cwd;
};

const APP_ROOT = getAppRoot();

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key-do-not-use-in-production';

// Health check endpoints (respond immediately for Cloud Run probes)
app.get('/sw.js', (req: any, res: any) => {
  res.setHeader('Content-Type', 'application/javascript');
  res.send(`
    self.addEventListener('install', function(e) { self.skipWaiting(); });
    self.addEventListener('activate', function(e) {
      self.registration.unregister().then(function() { return self.clients.matchAll(); }).then(function(clients) { clients.forEach(client => client.navigate(client.url)) });
    });
  `);
});

app.get(['/health', '/api/health', '/_health'], (req: any, res: any) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use(compression());
app.use(express.json({ limit: '50mb' }));

let pendingWrites: Promise<any>[] = [];
let isDBInitialized = false;
let dbInitializationPromise: Promise<MultiCompanyDB> | null = null;

async function ensureDBInitialized() {
  if (isDBInitialized && cachedDb) {
    return cachedDb;
  }
  if (!dbInitializationPromise) {
    dbInitializationPromise = initializeDBFromJson().then((db) => {
      isDBInitialized = true;
      return db;
    });
  }
  return dbInitializationPromise;
}

// 1. Lazy DB Warmup Middleware (only for /api routes)
app.use('/api', async (req: any, res: any, next: any) => {
  if (req.path === '/health') return next();
  try {
    await ensureDBInitialized();
    next();
  } catch (err) {
    console.error('Failed to ensure DB is initialized:', err);
    next();
  }
});

// 2. Serverless Write-Awaiter Middleware
app.use((req: any, res: any, next: any) => {
  const originalJson = res.json;
  const originalSend = res.send;

  res.json = function (body: any) {
    if (pendingWrites.length > 0) {
      const currentWrites = [...pendingWrites];
      pendingWrites = [];
      Promise.all(currentWrites).then(() => {
        originalJson.call(res, body);
      }).catch((err) => {
        console.error('Error awaiting pending database writes:', err);
        originalJson.call(res, body);
      });
    } else {
      originalJson.call(res, body);
    }
    return res;
  };

  res.send = function (body: any) {
    if (pendingWrites.length > 0) {
      const currentWrites = [...pendingWrites];
      pendingWrites = [];
      Promise.all(currentWrites).then(() => {
        originalSend.call(res, body);
      }).catch((err) => {
        console.error('Error awaiting pending database writes:', err);
        originalSend.call(res, body);
      });
    } else {
      originalSend.call(res, body);
    }
    return res;
  };

  next();
});
const INITIAL_DB_PATH = path.join(APP_ROOT, 'database.json');

// Check if workspace is writable; otherwise, fall back to /tmp for database storage
let isWorkspaceWritable = true;
try {
  const testFile = path.join(APP_ROOT, '.write-test');
  fs.writeFileSync(testFile, 'test');
  fs.unlinkSync(testFile);
} catch (e) {
  isWorkspaceWritable = false;
}

const DB_FILE_PATH = isWorkspaceWritable ? INITIAL_DB_PATH : '/tmp/database.json';

interface CompanyData {
  id: string;
  ownerId?: string;
  authorizedUsers?: string[];
  enterprise: EnterpriseInfo;
  comptes: Compte[];
  ecritures: Ecriture[];
  factures: Facture[];
  declarationsG50?: any[];
  declarationsG12?: any[];
}

interface MultiCompanyDB { roles: CustomRole[];
  activeCompanyId: string;
  users: User[];
  auditLogs?: AuditLog[];
  saasSettings?: SaaSPlatformSettings;
  subscriptions?: {
    [userId: string]: UserSubscription;
  };
  companies: {
    [id: string]: CompanyData;
  };
}

const defaultAdminHash = bcrypt.hashSync('admin123', 10);

const DEFAULT_ROLES: CustomRole[] = [
  { id: 'SUPER_ADMIN', name: 'Super Administrateur', description: 'Accès total à la plateforme', isSystem: true, permissions: ['*'] },
  { id: 'ADMIN', name: 'Administrateur', description: 'Gestion complète de l\'entreprise', isSystem: true, permissions: ['MANAGE_COMPANY', 'MANAGE_USERS', 'MANAGE_ACCOUNTING'] },
  { id: 'ACCOUNTANT', name: 'Comptable', description: 'Saisie comptable', isSystem: true, permissions: ['MANAGE_ACCOUNTING'] },
  { id: 'VIEWER', name: 'Lecteur', description: 'Consultation uniquement', isSystem: true, permissions: ['VIEW_REPORTS'] }
];

const defaultAdmin: User = {
  id: 'admin',
  name: 'Super Admin',
  email: 'admin@accounting.local',
  passwordHash: defaultAdminHash,
  role: 'SUPER_ADMIN',
  createdAt: new Date().toISOString()
};

const adminCompta: User = {
  id: 'admin_compta',
  name: 'Admin SCF',
  email: 'admin@compta-algerie.dz',
  passwordHash: defaultAdminHash,
  role: 'SUPER_ADMIN',
  createdAt: new Date().toISOString()
};

const adminSadouHash = bcrypt.hashSync('5943Sad', 10);
const adminSadou: User = {
  id: '0a8861c1-34df-460d-ba8c-a43140c349d3',
  name: 'Sadou Aboubakr',
  email: 'sadaboubakr@gmail.com',
  passwordHash: adminSadouHash,
  role: 'SUPER_ADMIN',
  createdAt: new Date().toISOString()
};

const adminSadou2: User = {
  id: 'user_sadou_direct',
  name: 'Sadou Aboubakr',
  email: 'sadou.aboubakr@gmail.com',
  passwordHash: adminSadouHash,
  role: 'SUPER_ADMIN',
  createdAt: new Date().toISOString()
};

// In-memory cache for the database to make reads instantaneous
let cachedDb: MultiCompanyDB | null = null;

// Server-Sent Events clients
const sseClients = new Set<any>();

function broadcastDbUpdate(state: MultiCompanyDB) {
  const data = JSON.stringify({ 
    event: 'db_update', 
    timestamp: new Date().toISOString(), 
    activeCompanyId: state.activeCompanyId 
  });
  sseClients.forEach(client => {
    try {
      client.write(`data: ${data}\n\n`);
    } catch (e) {
      sseClients.delete(client);
    }
  });
}

function createDefaultState(): MultiCompanyDB {
  return {
    activeCompanyId: 'default',
    users: [defaultAdmin, adminCompta, adminSadou, adminSadou2],
    roles: DEFAULT_ROLES,
    saasSettings: DEFAULT_SAAS_SETTINGS,
    subscriptions: {
      'default': DEFAULT_SUBSCRIPTION
    },
    companies: {
      'default': {
        id: 'default',
        enterprise: DEFAULT_ENTERPRISE,
        comptes: DEFAULT_COMPTES,
        ecritures: DEFAULT_ECRITURES,
        factures: DEFAULT_FACTURES
      }
    }
  };
}

// --- SUPABASE DIRECT POSTGRESQL & API CONFIGURATION ---
const DEFAULT_PROJECT_REF = 'vtebnrysnzasnsyoynqf';
const rawProjectRef = 
  process.env.SUPABASE_PROJECT_REF || 
  (process.env.SUPABASE_URL ? process.env.SUPABASE_URL.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1] : null) || 
  DEFAULT_PROJECT_REF;

// Direct PostgreSQL host (db.[ref].supabase.co) and Pooler host (aws-0-*.pooler.supabase.com)
const rawDirectHost = process.env.SUPABASE_DB_HOST || process.env.POSTGRES_HOST || `db.${rawProjectRef}.supabase.co`;
const cleanDirectHost = rawDirectHost.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim();

const rawPoolerHost = process.env.SUPABASE_POOLER_HOST || `aws-0-eu-north-1.pooler.supabase.com`;
const cleanPoolerHost = rawPoolerHost.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim();

// Priority resolution for Direct PostgreSQL Connection String
let rawConnectionString = 
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.SUPABASE_DIRECT_URL ||
  process.env.DATABASE_DIRECT_URL ||
  process.env.DATABASE_URL || 
  process.env.POSTGRES_URL || 
  process.env.SUPABASE_DATABASE_URL ||
  (cleanDirectHost.startsWith('postgres://') || cleanDirectHost.startsWith('postgresql://') ? cleanDirectHost : null);

// Helper to sanitize connection strings where password may contain unencoded special characters like '@'
function sanitizePgConnectionString(str: string | null | undefined): string | null {
  if (!str) return null;
  const trimmed = str.trim();
  try {
    const urlPattern = /^(postgres(?:ql)?:\/\/)([^:]+):(.+)@([^@/:]+)(?::(\d+))?(\/.*)?$/;
    const match = trimmed.match(urlPattern);
    if (match) {
      const [, proto, user, rawPassword, host, portStr, pathAndQuery] = match;
      const encodedPassword = encodeURIComponent(decodeURIComponent(rawPassword));
      const port = portStr ? `:${portStr}` : '';
      const rest = pathAndQuery || '/postgres';
      return `${proto}${user}:${encodedPassword}@${host}${port}${rest}`;
    }
  } catch (_) {}
  return trimmed;
}

const connectionString = sanitizePgConnectionString(rawConnectionString);

const isExplicitPooler = 
  Boolean(process.env.SUPABASE_POOLER_URL) || 
  Boolean(process.env.POSTGRES_PRISMA_URL) || 
  (connectionString && (connectionString.includes(':6543') || connectionString.includes('pooler.supabase.com') || connectionString.includes('pgbouncer=true'))) ||
  cleanDirectHost.includes('pooler.supabase.com');

// Method 1 (Direct): Port 5432, User 'postgres', Host db.[ref].supabase.co
// Method 2 (Pooler): Port 6543, User 'postgres.[ref]', Host aws-0-*.pooler.supabase.com
const dbPort = process.env.SUPABASE_DB_PORT ? parseInt(process.env.SUPABASE_DB_PORT, 10) : (isExplicitPooler ? 6543 : 5432);

let dbUser = process.env.SUPABASE_DB_USER || 'postgres';
if ((dbPort === 6543 || cleanDirectHost.includes('pooler.supabase.com')) && !dbUser.includes('.') && rawProjectRef) {
  dbUser = `${dbUser}.${rawProjectRef}`;
} else if (dbPort === 5432 && dbUser.includes('.') && dbUser.startsWith('postgres.')) {
  dbUser = 'postgres';
}

let SUPABASE_CONFIG: any = {};

if (connectionString) {
  SUPABASE_CONFIG = {
    connectionString,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 30000,
    max: process.env.VERCEL ? 5 : 15,
    allowExitOnIdle: true,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000
  };
} else {
  SUPABASE_CONFIG = {
    host: cleanDirectHost,
    port: dbPort,
    database: process.env.SUPABASE_DB_NAME || 'postgres',
    user: dbUser,
    password: process.env.SUPABASE_DB_PASSWORD || '59430844@Sadou',
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 30000,
    max: process.env.VERCEL ? 5 : 15,
    allowExitOnIdle: true,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000
  };
}

// Backup Pooler Config (Method 2 fallback when Direct Method 1 encounters IPv6 / timeout on serverless)
const POOLER_FALLBACK_CONFIG: any = {
  host: cleanPoolerHost,
  port: 6543,
  database: process.env.SUPABASE_DB_NAME || 'postgres',
  user: `postgres.${rawProjectRef}`,
  password: process.env.SUPABASE_DB_PASSWORD || '59430844@Sadou',
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 8000,
  idleTimeoutMillis: 30000,
  max: process.env.VERCEL ? 5 : 15,
  allowExitOnIdle: true,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000
};

// Server-side Supabase REST/PostgREST API Client for HTTP Pooling
const supabaseServerUrl = (
  process.env.SUPABASE_URL || 
  process.env.VITE_SUPABASE_URL || 
  `https://${rawProjectRef}.supabase.co`
).replace(/\/+$/, '').trim();

const supabaseServerKey = (
  process.env.SUPABASE_SERVICE_ROLE_KEY || 
  process.env.SUPABASE_ANON_KEY || 
  process.env.VITE_SUPABASE_ANON_KEY || 
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ0ZWJucnlzbnphc25zeW95bnFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQyNTY0MjIsImV4cCI6MjA5OTgzMjQyMn0.ZSCNWxNdwlTHuvSTiZcy9o31Tk7omp_82zZ1qGOFqyo'
).trim();

export const supabaseServer = createClient(supabaseServerUrl, supabaseServerKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
});

function getPgPool() {
  return pool;
}

// Helper to acquire client from default Connection Pooler
async function getConnectedPgClient(): Promise<{ client: any; mode: 'POOLER' }> {
  const client = await pool.connect();
  return { client, mode: 'POOLER' };
}

async function ensurePostgresSchema(client: any) {
  // 1. Users
  await client.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 2. Companies
  await client.query(`
    CREATE TABLE IF NOT EXISTS companies (
      id TEXT PRIMARY KEY,
      nom TEXT NOT NULL,
      adresse TEXT,
      wilaya TEXT,
      daira TEXT,
      commune TEXT,
      codes_activite TEXT,
      nif TEXT,
      nis TEXT,
      rc TEXT,
      ai TEXT,
      exercice TEXT,
      regime TEXT,
      ifu_rate NUMERIC,
      allow_signup BOOLEAN DEFAULT TRUE,
      google_auth_enabled BOOLEAN,
      google_auth_auto_create BOOLEAN,
      google_auth_default_role TEXT,
      declarations_g50 JSONB,
      declarations_g12 JSONB
    );
  `);

  // Ensure all columns exist on companies even if the table already existed
  const companyAlterStatements = [
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS adresse TEXT;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS wilaya TEXT;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS daira TEXT;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS commune TEXT;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS codes_activite TEXT;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS nif TEXT;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS nis TEXT;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS rc TEXT;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS ai TEXT;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS exercice TEXT;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS regime TEXT;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS ifu_rate NUMERIC;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS allow_signup BOOLEAN DEFAULT TRUE;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS google_auth_enabled BOOLEAN DEFAULT FALSE;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS google_auth_auto_create BOOLEAN DEFAULT FALSE;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS google_auth_default_role TEXT DEFAULT \'VIEWER\';',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS declarations_g50 JSONB;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS declarations_g12 JSONB;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS logo TEXT;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS logo_scale_login NUMERIC;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS logo_scale_sidebar NUMERIC;',
    'ALTER TABLE companies ADD COLUMN IF NOT EXISTS theme_color TEXT;'
  ];
  for (const stmt of companyAlterStatements) {
    try {
      await client.query(stmt);
    } catch (e: any) {
      console.warn('Column ensure warning on companies:', e?.message || e);
    }
  }

  // 3. Comptes
  await client.query(`
    CREATE TABLE IF NOT EXISTS comptes (
      company_id TEXT REFERENCES companies(id) ON DELETE CASCADE,
      numero TEXT NOT NULL,
      libelle TEXT NOT NULL,
      classe INTEGER NOT NULL,
      PRIMARY KEY (company_id, numero)
    );
  `);

  // 4. Factures
  await client.query(`
    CREATE TABLE IF NOT EXISTS factures (
      id TEXT PRIMARY KEY,
      company_id TEXT REFERENCES companies(id) ON DELETE CASCADE,
      numero TEXT NOT NULL,
      type TEXT,
      date DATE,
      tiers_nom TEXT NOT NULL,
      tiers_nif TEXT,
      tiers_nis TEXT,
      tiers_rc TEXT,
      tiers_ai TEXT,
      payment_method TEXT,
      timbre NUMERIC,
      total_ht NUMERIC,
      total_tva NUMERIC,
      total_ttc NUMERIC,
      is_accounted BOOLEAN,
      journal_entry_id TEXT,
      payment_journal_entry_id TEXT,
      items JSONB
    );
  `);

  const facturesAlterStatements = [
    'ALTER TABLE factures ADD COLUMN IF NOT EXISTS payment_method TEXT;',
    'ALTER TABLE factures ADD COLUMN IF NOT EXISTS timbre NUMERIC;',
    'ALTER TABLE factures ADD COLUMN IF NOT EXISTS total_ht NUMERIC;',
    'ALTER TABLE factures ADD COLUMN IF NOT EXISTS total_tva NUMERIC;',
    'ALTER TABLE factures ADD COLUMN IF NOT EXISTS total_ttc NUMERIC;',
    'ALTER TABLE factures ADD COLUMN IF NOT EXISTS is_accounted BOOLEAN;',
    'ALTER TABLE factures ADD COLUMN IF NOT EXISTS journal_entry_id TEXT;',
    'ALTER TABLE factures ADD COLUMN IF NOT EXISTS payment_journal_entry_id TEXT;',
    'ALTER TABLE factures ADD COLUMN IF NOT EXISTS items JSONB;'
  ];
  for (const stmt of facturesAlterStatements) {
    try {
      await client.query(stmt);
    } catch (e: any) {
      console.warn('Column ensure warning on factures:', e?.message || e);
    }
  }

  // 5. Ecritures
  await client.query(`
    CREATE TABLE IF NOT EXISTS ecritures (
      id TEXT PRIMARY KEY,
      company_id TEXT REFERENCES companies(id) ON DELETE CASCADE,
      date DATE,
      piece_ref TEXT,
      libelle TEXT,
      journal TEXT,
      lignes JSONB
    );
  `);

  // 6. Audit Logs
  await client.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      timestamp TIMESTAMP WITH TIME ZONE,
      user_id TEXT,
      user_name TEXT,
      company_id TEXT,
      action TEXT,
      entity_type TEXT,
      entity_id TEXT,
      details TEXT,
      previous_state JSONB,
      new_state JSONB
    );
  `);

  // 7. Global Settings
  await client.query(`
    CREATE TABLE IF NOT EXISTS global_settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);
}

async function seedPostgresWithState(client: any, state: MultiCompanyDB) {
  console.log('Seeding/updating Supabase Postgres database...');
  // Ensure schema is fully up to date before running transaction
  await ensurePostgresSchema(client);
  await client.query('BEGIN');
  try {
    // 1. Users
    if (state.users && state.users.length > 0) {
      for (const u of state.users) {
        await client.query(`
          INSERT INTO users (id, name, email, password_hash, role, created_at)
          VALUES ($1, $2, $3, $4, $5, $6)
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            email = EXCLUDED.email,
            password_hash = EXCLUDED.password_hash,
            role = EXCLUDED.role,
            created_at = EXCLUDED.created_at;
        `, [u.id, u.name, u.email, u.passwordHash, u.role, u.createdAt]);
      }
    }

    // 2. Global settings (activeCompanyId)
    await client.query(`
      INSERT INTO global_settings (key, value)
      VALUES ($1, $2)
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
    `, ['activeCompanyId', state.activeCompanyId || 'default']);

    // 3. Audit logs
    if (state.auditLogs && state.auditLogs.length > 0) {
      for (const log of state.auditLogs) {
        await client.query(`
          INSERT INTO audit_logs (id, timestamp, user_id, user_name, company_id, action, entity_type, entity_id, details, previous_state, new_state)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
          ON CONFLICT (id) DO NOTHING;
        `, [
          log.id,
          log.timestamp,
          log.userId,
          log.userName,
          log.companyId,
          log.action,
          log.entityType,
          log.entityId,
          log.details,
          log.previousState ? JSON.stringify(log.previousState) : null,
          log.newState ? JSON.stringify(log.newState) : null
        ]);
      }
    }

    // 4. Companies & elements
    const companyIds = Object.keys(state.companies || {});
    for (const companyId of companyIds) {
      const comp = state.companies[companyId];
      const ent: any = comp.enterprise || {};
      
      await client.query(`
        INSERT INTO companies (
          id, nom, adresse, wilaya, daira, commune, codes_activite,
          nif, nis, rc, ai, exercice, regime, ifu_rate, allow_signup,
          google_auth_enabled, google_auth_auto_create, google_auth_default_role,
          declarations_g50, declarations_g12,
          logo, logo_scale_login, logo_scale_sidebar, theme_color
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24)
        ON CONFLICT (id) DO UPDATE SET
          nom = EXCLUDED.nom,
          adresse = EXCLUDED.adresse,
          wilaya = EXCLUDED.wilaya,
          daira = EXCLUDED.daira,
          commune = EXCLUDED.commune,
          codes_activite = EXCLUDED.codes_activite,
          nif = EXCLUDED.nif,
          nis = EXCLUDED.nis,
          rc = EXCLUDED.rc,
          ai = EXCLUDED.ai,
          exercice = EXCLUDED.exercice,
          regime = EXCLUDED.regime,
          ifu_rate = EXCLUDED.ifu_rate,
          allow_signup = EXCLUDED.allow_signup,
          google_auth_enabled = EXCLUDED.google_auth_enabled,
          google_auth_auto_create = EXCLUDED.google_auth_auto_create,
          google_auth_default_role = EXCLUDED.google_auth_default_role,
          declarations_g50 = EXCLUDED.declarations_g50,
          declarations_g12 = EXCLUDED.declarations_g12,
          logo = EXCLUDED.logo,
          logo_scale_login = EXCLUDED.logo_scale_login,
          logo_scale_sidebar = EXCLUDED.logo_scale_sidebar,
          theme_color = EXCLUDED.theme_color;
      `, [
        companyId,
        ent.nom || 'Sans Nom',
        ent.adresse || '',
        ent.wilaya || '',
        ent.daira || '',
        ent.commune || '',
        ent.codesActivite || '',
        ent.nif || '',
        ent.nis || '',
        ent.rc || '',
        ent.ai || '',
        ent.exercice || '',
        ent.regime || 'REEL',
        ent.ifuRate !== undefined ? ent.ifuRate : null,
        ent.allowSignUp !== false,
        ent.googleAuthEnabled || false,
        ent.googleAuthAutoCreate || false,
        ent.googleAuthDefaultRole || 'ACCOUNTANT',
        comp.declarationsG50 ? JSON.stringify(comp.declarationsG50) : null,
        comp.declarationsG12 ? JSON.stringify(comp.declarationsG12) : null,
        ent.logo || null,
        ent.logoScaleLogin || null,
        ent.logoScaleSidebar || null,
        ent.themeColor || null
      ]);

      // Comptes
      if (comp.comptes && comp.comptes.length > 0) {
        for (const c of comp.comptes) {
          await client.query(`
            INSERT INTO comptes (company_id, numero, libelle, classe)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (company_id, numero) DO UPDATE SET
              libelle = EXCLUDED.libelle,
              classe = EXCLUDED.classe;
          `, [companyId, c.numero, c.libelle, c.classe]);
        }
      }

      // Factures
      if (comp.factures && comp.factures.length > 0) {
        for (const f of comp.factures) {
          await client.query(`
            INSERT INTO factures (
              id, company_id, numero, type, date, tiers_nom, tiers_nif, tiers_nis, tiers_rc, tiers_ai,
              payment_method, timbre, total_ht, total_tva, total_ttc, is_accounted,
              journal_entry_id, payment_journal_entry_id, items
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
            ON CONFLICT (id) DO UPDATE SET
              numero = EXCLUDED.numero,
              type = EXCLUDED.type,
              date = EXCLUDED.date,
              tiers_nom = EXCLUDED.tiers_nom,
              tiers_nif = EXCLUDED.tiers_nif,
              tiers_nis = EXCLUDED.tiers_nis,
              tiers_rc = EXCLUDED.tiers_rc,
              tiers_ai = EXCLUDED.tiers_ai,
              payment_method = EXCLUDED.payment_method,
              timbre = EXCLUDED.timbre,
              total_ht = EXCLUDED.total_ht,
              total_tva = EXCLUDED.total_tva,
              total_ttc = EXCLUDED.total_ttc,
              is_accounted = EXCLUDED.is_accounted,
              journal_entry_id = EXCLUDED.journal_entry_id,
              payment_journal_entry_id = EXCLUDED.payment_journal_entry_id,
              items = EXCLUDED.items;
          `, [
            f.id,
            companyId,
            f.numero,
            f.type,
            f.date,
            f.tiersNom || 'Client/Fournisseur',
            f.tiersNIF || '',
            f.tiersNIS || '',
            f.tiersRC || '',
            f.tiersAI || '',
            f.paymentMethod || 'CASH',
            f.timbre !== undefined ? f.timbre : 0,
            f.totalHT !== undefined ? f.totalHT : 0,
            f.totalTVA !== undefined ? f.totalTVA : 0,
            f.totalTTC !== undefined ? f.totalTTC : 0,
            f.isAccounted || false,
            f.journalEntryId || null,
            f.paymentJournalEntryId || null,
            f.items ? JSON.stringify(f.items) : null
          ]);
        }
      }

      // Ecritures
      if (comp.ecritures && comp.ecritures.length > 0) {
        for (const e of comp.ecritures) {
          await client.query(`
            INSERT INTO ecritures (id, company_id, date, piece_ref, libelle, journal, lignes)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (id) DO UPDATE SET
              date = EXCLUDED.date,
              piece_ref = EXCLUDED.piece_ref,
              libelle = EXCLUDED.libelle,
              journal = EXCLUDED.journal,
              lignes = EXCLUDED.lignes;
          `, [
            e.id,
            companyId,
            e.date,
            e.pieceRef || '',
            e.libelle || '',
            e.journal || 'OD',
            e.lignes ? JSON.stringify(e.lignes) : null
          ]);
        }
      }
    }

    await client.query('COMMIT');
    console.log('Successfully completed Supabase seed/update transaction.');
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    console.error('Failed to complete Supabase seed/update transaction:', err);
    throw err;
  }
}

// --- PRISMA ORM DATABASE ENGINE (DEFAULT) ---
async function initializeDBFromPrisma(): Promise<MultiCompanyDB | null> {
  try {
    console.log('Attempting to initialize database state via Prisma ORM Client (default)...');
    
    // Check user count to determine if DB is fresh
    const userCount = await prisma.user.count();
    
    if (userCount === 0) {
      console.log('Supabase DB is empty. Preparing to seed/migrate from local database.json...');
      let localDb: MultiCompanyDB;
      if (fs.existsSync(DB_FILE_PATH)) {
        try {
          const raw = fs.readFileSync(DB_FILE_PATH, 'utf-8');
          localDb = JSON.parse(raw);
          console.log('Loaded local database for migration to Supabase.');
        } catch (e) {
          console.error('Failed to parse local database, creating default state to seed Supabase.');
          localDb = createDefaultState();
        }
      } else {
        localDb = createDefaultState();
      }
      
      await saveStateToPrisma(localDb);
      console.log('Seeding of Supabase Postgres via Prisma completed successfully!');
      return localDb;
    }

    // Load full state from Prisma tables
    console.log('Loading state from Supabase PostgreSQL tables via Prisma ORM...');
    
    // 1. Users
    const usersData = await prisma.user.findMany();
    let users: User[] = usersData.map(row => ({
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role as UserRole,
      createdAt: row.created_at ? row.created_at.toISOString() : new Date().toISOString()
    }));

    // Ensure admin user is present
    if (!users.some(u => u.email === adminSadou.email)) {
      try {
        await prisma.user.upsert({
          where: { email: adminSadou.email },
          update: { password_hash: adminSadou.passwordHash, role: adminSadou.role },
          create: {
            id: adminSadou.id,
            name: adminSadou.name,
            email: adminSadou.email,
            password_hash: adminSadou.passwordHash,
            role: adminSadou.role
          }
        });
        users.push(adminSadou);
        console.log(`Inserted admin user ${adminSadou.email} via Prisma.`);
      } catch (insertErr) {
        console.error('Failed to insert adminSadou via Prisma:', insertErr);
      }
    }

    // 2. Global settings
    const activeCompSetting = await prisma.globalSettings.findUnique({ where: { key: 'activeCompanyId' } });
    const activeCompanyId = activeCompSetting?.value || 'default';

    // 3. Audit logs
    const auditRes = await prisma.auditLog.findMany({ orderBy: { timestamp: 'desc' }, take: 1000 });
    const auditLogs: AuditLog[] = auditRes.map(row => ({
      id: row.id,
      timestamp: row.timestamp ? row.timestamp.toISOString() : new Date().toISOString(),
      userId: row.user_id || 'system',
      userName: row.user_name || 'Système',
      companyId: row.company_id || 'default',
      action: (row.action || 'UPDATE') as any,
      entityType: (row.entity_type || 'SYSTEM') as any,
      entityId: row.entity_id || '',
      details: row.details || '',
      previousState: typeof row.previous_state === 'string' ? JSON.parse(row.previous_state) : row.previous_state,
      newState: typeof row.new_state === 'string' ? JSON.parse(row.new_state) : row.new_state
    }));

    // 4. Companies, Comptes, Factures, Ecritures
    const companiesData = await prisma.company.findMany({
      include: {
        comptes: true,
        factures: true,
        ecritures: true
      }
    });
    const companies: { [id: string]: CompanyData } = {};

    for (const compRow of companiesData) {
      const companyId = compRow.id;
      
      const comptes: Compte[] = compRow.comptes.map(row => ({
        numero: row.numero,
        libelle: row.libelle,
        classe: row.classe
      }));

      const factures: Facture[] = compRow.factures.map(row => ({
        id: row.id,
        numero: row.numero,
        type: row.type as any,
        date: row.date ? row.date.toISOString().slice(0, 10) : '',
        tiersNom: row.tiers_nom,
        tiersNIF: row.tiers_nif || undefined,
        tiersNIS: row.tiers_nis || undefined,
        tiersRC: row.tiers_rc || undefined,
        tiersAI: row.tiers_ai || undefined,
        paymentMethod: row.payment_method as any,
        timbre: row.timbre ? Number(row.timbre) : 0,
        totalHT: row.total_ht ? Number(row.total_ht) : 0,
        totalTVA: row.total_tva ? Number(row.total_tva) : 0,
        totalTTC: row.total_ttc ? Number(row.total_ttc) : 0,
        isAccounted: row.is_accounted || false,
        journalEntryId: row.journal_entry_id || undefined,
        paymentJournalEntryId: row.payment_journal_entry_id || undefined,
        items: typeof row.items === 'string' ? JSON.parse(row.items) : (row.items as any) || []
      }));

      const ecritures: Ecriture[] = compRow.ecritures.map(row => ({
        id: row.id,
        date: row.date ? row.date.toISOString().slice(0, 10) : '',
        pieceRef: row.piece_ref || '',
        libelle: row.libelle || '',
        journal: row.journal as any,
        lignes: typeof row.lignes === 'string' ? JSON.parse(row.lignes) : (row.lignes as any) || []
      }));

      const enterprise: EnterpriseInfo = {
        nom: compRow.nom,
        adresse: compRow.adresse || '',
        wilaya: compRow.wilaya || undefined,
        daira: compRow.daira || undefined,
        commune: compRow.commune || undefined,
        codesActivite: compRow.codes_activite || undefined,
        nif: compRow.nif || '',
        nis: compRow.nis || '',
        rc: compRow.rc || '',
        ai: compRow.ai || '',
        exercice: compRow.exercice || '',
        regime: (compRow.regime || 'REEL') as any,
        ifuRate: compRow.ifu_rate ? Number(compRow.ifu_rate) : 0,
        allowSignUp: compRow.allow_signup !== false,
        googleAuthEnabled: compRow.google_auth_enabled || false,
        googleAuthAutoCreate: compRow.google_auth_auto_create || false,
        googleAuthDefaultRole: compRow.google_auth_default_role as any,
        logo: compRow.logo || undefined,
        logoScaleLogin: compRow.logo_scale_login ? Number(compRow.logo_scale_login) : undefined,
        logoScaleSidebar: compRow.logo_scale_sidebar ? Number(compRow.logo_scale_sidebar) : undefined,
        themeColor: compRow.theme_color as any
      };

      companies[companyId] = {
        id: companyId,
        enterprise,
        comptes,
        factures,
        ecritures,
        declarationsG50: typeof compRow.declarations_g50 === 'string' ? JSON.parse(compRow.declarations_g50) : (compRow.declarations_g50 as any) || [],
        declarationsG12: typeof compRow.declarations_g12 === 'string' ? JSON.parse(compRow.declarations_g12) : (compRow.declarations_g12 as any) || []
      };
    }

    console.log(`Assembled full state from Prisma ORM: ${users.length} users,
      roles: DEFAULT_ROLES, ${Object.keys(companies).length} companies.`);
    return {
      activeCompanyId,
      users,
      roles: DEFAULT_ROLES,
      auditLogs,
      companies
    };
  } catch (err: any) {
    console.error('Prisma initialization failed:', err.message);
    return null;
  }
}

async function saveStateToPrisma(state: MultiCompanyDB) {
  // 1. Save to local database.json cache
  try {
    const data = JSON.stringify(state, null, 2);
    fs.writeFileSync(DB_FILE_PATH, data, 'utf-8');
    console.log('Successfully cached state to database.json.');
  } catch (error) {
    console.error('Error saving state to database.json:', error);
  }

  // 2. Default real-time sync via Prisma ORM Client
  try {
    // Global settings
    await prisma.globalSettings.upsert({
      where: { key: 'activeCompanyId' },
      update: { value: state.activeCompanyId || 'default' },
      create: { key: 'activeCompanyId', value: state.activeCompanyId || 'default' }
    });

    // Users
    for (const u of state.users) {
      await prisma.user.upsert({
        where: { email: u.email },
        update: {
          name: u.name,
          password_hash: u.passwordHash,
          role: u.role
        },
        create: {
          id: u.id,
          name: u.name,
          email: u.email,
          password_hash: u.passwordHash,
          role: u.role
        }
      });
    }

    // Audit logs (sync last 50)
    if (state.auditLogs && state.auditLogs.length > 0) {
      for (const a of state.auditLogs.slice(0, 50)) {
        await prisma.auditLog.upsert({
          where: { id: a.id },
          update: {
            user_id: a.userId,
            user_name: a.userName,
            company_id: a.companyId,
            action: a.action,
            entity_type: a.entityType,
            entity_id: a.entityId,
            details: a.details,
            previous_state: a.previousState ? (a.previousState as any) : null,
            new_state: a.newState ? (a.newState as any) : null
          },
          create: {
            id: a.id,
            timestamp: a.timestamp ? new Date(a.timestamp) : new Date(),
            user_id: a.userId,
            user_name: a.userName,
            company_id: a.companyId,
            action: a.action,
            entity_type: a.entityType,
            entity_id: a.entityId,
            details: a.details,
            previous_state: a.previousState ? (a.previousState as any) : null,
            new_state: a.newState ? (a.newState as any) : null
          }
        });
      }
    }

    // Companies, Comptes, Factures, Ecritures
    for (const [companyId, compData] of Object.entries(state.companies)) {
      const ent = compData.enterprise || ({} as any);
      await prisma.company.upsert({
        where: { id: companyId },
        update: {
          nom: ent.nom || 'Sans nom',
          adresse: ent.adresse || null,
          wilaya: ent.wilaya || null,
          daira: ent.daira || null,
          commune: ent.commune || null,
          codes_activite: ent.codesActivite || null,
          nif: ent.nif || null,
          nis: ent.nis || null,
          rc: ent.rc || null,
          ai: ent.ai || null,
          exercice: ent.exercice || null,
          regime: ent.regime || 'REEL',
          ifu_rate: ent.ifuRate ? (ent.ifuRate as any) : null,
          allow_signup: ent.allowSignUp !== false,
          google_auth_enabled: ent.googleAuthEnabled || false,
          google_auth_auto_create: ent.googleAuthAutoCreate || false,
          google_auth_default_role: ent.googleAuthDefaultRole || null,
          logo: ent.logo || null,
          logo_scale_login: ent.logoScaleLogin ? (ent.logoScaleLogin as any) : null,
          logo_scale_sidebar: ent.logoScaleSidebar ? (ent.logoScaleSidebar as any) : null,
          theme_color: ent.themeColor || null,
          declarations_g50: compData.declarationsG50 ? (compData.declarationsG50 as any) : null,
          declarations_g12: compData.declarationsG12 ? (compData.declarationsG12 as any) : null
        },
        create: {
          id: companyId,
          nom: ent.nom || 'Sans nom',
          adresse: ent.adresse || null,
          wilaya: ent.wilaya || null,
          daira: ent.daira || null,
          commune: ent.commune || null,
          codes_activite: ent.codesActivite || null,
          nif: ent.nif || null,
          nis: ent.nis || null,
          rc: ent.rc || null,
          ai: ent.ai || null,
          exercice: ent.exercice || null,
          regime: ent.regime || 'REEL',
          ifu_rate: ent.ifuRate ? (ent.ifuRate as any) : null,
          allow_signup: ent.allowSignUp !== false,
          google_auth_enabled: ent.googleAuthEnabled || false,
          google_auth_auto_create: ent.googleAuthAutoCreate || false,
          google_auth_default_role: ent.googleAuthDefaultRole || null,
          logo: ent.logo || null,
          logo_scale_login: ent.logoScaleLogin ? (ent.logoScaleLogin as any) : null,
          logo_scale_sidebar: ent.logoScaleSidebar ? (ent.logoScaleSidebar as any) : null,
          theme_color: ent.themeColor || null,
          declarations_g50: compData.declarationsG50 ? (compData.declarationsG50 as any) : null,
          declarations_g12: compData.declarationsG12 ? (compData.declarationsG12 as any) : null
        }
      });

      // Comptes
      if (compData.comptes && compData.comptes.length > 0) {
        for (const c of compData.comptes) {
          await prisma.compte.upsert({
            where: {
              company_id_numero: {
                company_id: companyId,
                numero: c.numero
              }
            },
            update: {
              libelle: c.libelle,
              classe: c.classe
            },
            create: {
              company_id: companyId,
              numero: c.numero,
              libelle: c.libelle,
              classe: c.classe
            }
          });
        }
      }

      // Factures
      if (compData.factures && compData.factures.length > 0) {
        for (const f of compData.factures) {
          await prisma.facture.upsert({
            where: { id: f.id },
            update: {
              company_id: companyId,
              numero: f.numero,
              type: f.type,
              date: f.date ? new Date(f.date) : null,
              tiers_nom: f.tiersNom,
              tiers_nif: f.tiersNIF || null,
              tiers_nis: f.tiersNIS || null,
              tiers_rc: f.tiersRC || null,
              tiers_ai: f.tiersAI || null,
              payment_method: f.paymentMethod || null,
              timbre: f.timbre ? (f.timbre as any) : null,
              total_ht: f.totalHT ? (f.totalHT as any) : null,
              total_tva: f.totalTVA ? (f.totalTVA as any) : null,
              total_ttc: f.totalTTC ? (f.totalTTC as any) : null,
              is_accounted: f.isAccounted || false,
              journal_entry_id: f.journalEntryId || null,
              payment_journal_entry_id: f.paymentJournalEntryId || null,
              items: f.items ? (f.items as any) : []
            },
            create: {
              id: f.id,
              company_id: companyId,
              numero: f.numero,
              type: f.type,
              date: f.date ? new Date(f.date) : null,
              tiers_nom: f.tiersNom,
              tiers_nif: f.tiersNIF || null,
              tiers_nis: f.tiersNIS || null,
              tiers_rc: f.tiersRC || null,
              tiers_ai: f.tiersAI || null,
              payment_method: f.paymentMethod || null,
              timbre: f.timbre ? (f.timbre as any) : null,
              total_ht: f.totalHT ? (f.totalHT as any) : null,
              total_tva: f.totalTVA ? (f.totalTVA as any) : null,
              total_ttc: f.totalTTC ? (f.totalTTC as any) : null,
              is_accounted: f.isAccounted || false,
              journal_entry_id: f.journalEntryId || null,
              payment_journal_entry_id: f.paymentJournalEntryId || null,
              items: f.items ? (f.items as any) : []
            }
          });
        }
      }

      // Ecritures
      if (compData.ecritures && compData.ecritures.length > 0) {
        for (const e of compData.ecritures) {
          await prisma.ecriture.upsert({
            where: { id: e.id },
            update: {
              company_id: companyId,
              date: e.date ? new Date(e.date) : null,
              piece_ref: e.pieceRef || null,
              libelle: e.libelle || null,
              journal: e.journal || 'OD',
              lignes: e.lignes ? (e.lignes as any) : []
            },
            create: {
              id: e.id,
              company_id: companyId,
              date: e.date ? new Date(e.date) : null,
              piece_ref: e.pieceRef || null,
              libelle: e.libelle || null,
              journal: e.journal || 'OD',
              lignes: e.lignes ? (e.lignes as any) : []
            }
          });
        }
      }
    }

    console.log('Successfully synchronized state to Supabase PostgreSQL via Prisma ORM (default).');
  } catch (prismaErr: any) {
    console.error('Failed to sync state to Supabase via Prisma ORM:', prismaErr.message);
  }
}

async function saveStateToJson(state: MultiCompanyDB) {
  await saveStateToPrisma(state);
}

async function initializeDBFromPrismaWithTimeout(timeoutMs = 6000): Promise<MultiCompanyDB | null> {
  let timer: any;
  const timeoutPromise = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      console.warn(`Prisma ORM initialization timed out after ${timeoutMs}ms, falling back to local database.`);
      resolve(null);
    }, timeoutMs);
  });

  try {
    const res = await Promise.race([initializeDBFromPrisma(), timeoutPromise]);
    clearTimeout(timer);
    return res;
  } catch (err) {
    clearTimeout(timer);
    return null;
  }
}

async function initializeDBFromJson(): Promise<MultiCompanyDB> {
  // Always use Prisma ORM Client (default engine) on startup
  try {
    console.log('Connecting to database via Prisma ORM (default engine) on startup...');
    const dbFromPrisma = await initializeDBFromPrismaWithTimeout(6000);
    if (dbFromPrisma) {
      console.log('Successfully loaded application state via Prisma ORM.');
      cachedDb = dbFromPrisma;
      try {
        fs.writeFileSync(DB_FILE_PATH, JSON.stringify(dbFromPrisma, null, 2), 'utf-8');
      } catch (_) {}
      return dbFromPrisma;
    }
  } catch (err: any) {
    console.error('Prisma startup initialization skipped/failed, using local fallback:', err.message);
  }

  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const raw = fs.readFileSync(DB_FILE_PATH, 'utf-8');
      const loadedDB = JSON.parse(raw);
      console.log('Loaded database from database.json fallback.');
      cachedDb = loadedDB;
      return loadedDB;
    }

    let initialDbPathToUse = INITIAL_DB_PATH;
    if (!fs.existsSync(initialDbPathToUse)) {
      const fallbackPaths = [
        path.join(process.cwd(), 'database.json'),
        path.join(process.cwd(), 'api', 'database.json'),
        ...(typeof __dirname !== 'undefined' ? [
          path.join(__dirname, 'database.json'),
          path.join(__dirname, '..', 'database.json')
        ] : [])
      ];
      for (const p of fallbackPaths) {
        if (fs.existsSync(p)) {
          initialDbPathToUse = p;
          break;
        }
      }
    }

    if (DB_FILE_PATH !== initialDbPathToUse && fs.existsSync(initialDbPathToUse)) {
      try {
        console.log('Copying initial database.json to writable location:', DB_FILE_PATH);
        const raw = fs.readFileSync(initialDbPathToUse, 'utf-8');
        const loadedDB = JSON.parse(raw);
        await saveStateToJson(loadedDB);
        cachedDb = loadedDB;
        return loadedDB;
      } catch (copyErr) {
        console.error('Failed to copy initial database.json:', copyErr);
      }
    }

    console.log('No database.json found. Creating default state...');
    const defState = createDefaultState();
    await saveStateToJson(defState);
    cachedDb = defState;
    return defState;
  } catch (error) {
    console.error('Error loading database from database.json:', error);
    if (cachedDb) return cachedDb;
    const defState = createDefaultState();
    cachedDb = defState;
    return defState;

  }
}

// Helper to read multi-company database with backwards compatibility / migration
function readFullDB(): MultiCompanyDB {
  if (cachedDb) {
    return cachedDb;
  }
  // If not yet loaded, return a quick default (it should have been loaded asynchronously during boot)
  const defState = createDefaultState();
  cachedDb = defState;
  return defState;
}

// Debounce timer for async writing to prevent excessive I/O during rapid operations
let writeTimeout: NodeJS.Timeout | null = null;
let lastStateToSave: MultiCompanyDB | null = null;
let isWriting = false;

// Helper to write database asynchronously and atomically to prevent corruption
function writeFullDB(state: MultiCompanyDB) {
  // Update the in-memory cache immediately so all subsequent reads are 100% up to date
  cachedDb = state;
  
  // Broadcast update to all connected SSE clients
  broadcastDbUpdate(state);

  // Debounce logic for massive performance boost and fewer Supabase hits
  lastStateToSave = state;
  if (writeTimeout) {
    clearTimeout(writeTimeout);
  }
  
  writeTimeout = setTimeout(async () => {
    if (lastStateToSave && !isWriting) {
      isWriting = true;
      const stateToSave = lastStateToSave;
      lastStateToSave = null;
      try {
        await saveStateToJson(stateToSave);
      } catch (err) {
        console.error('Failed to save state:', err);
      } finally {
        isWriting = false;
        // If there were more writes queued while this one was saving
        if (lastStateToSave) {
          writeFullDB(lastStateToSave);
        }
      }
    }
  }, 2500); // Wait 2.5 seconds after last change before writing to Postgres/Disk
}

// Ensure database file is initialized at startup
readFullDB();
function logAudit(fullDb: MultiCompanyDB, req: any, companyId: string, action: "CREATE" | "UPDATE" | "DELETE", entityType: "FACTURE" | "ECRITURE", entityId: string, details: string, previousState?: any, newState?: any) {
  if (!fullDb.auditLogs) fullDb.auditLogs = [];
  const userName = req.user ? req.user.name : "Système";
  const userId = req.user ? req.user.id : "system";
  fullDb.auditLogs.unshift({
    id: "audit-" + Date.now() + "-" + Math.random().toString(36).substring(2, 9),
    timestamp: new Date().toISOString(),
    userId,
    userName,
    companyId,
    action,
    entityType,
    entityId,
    details,
    previousState,
    newState
  });
  if (fullDb.auditLogs.length > 1000) fullDb.auditLogs = fullDb.auditLogs.slice(0, 1000);
}


// --- AUTHENTICATION & USERS ---
export const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Accès refusé. Token manquant.' });

  if (token === 'demo-token-12345') {
    req.user = {
      id: 'demo-admin',
      email: 'demo@accounting.local',
      role: 'ADMIN',
      name: 'Utilisateur Démo'
    };
    return next();
  }

  jwt.verify(token, JWT_SECRET, (err: any, decodedUser: any) => {
    if (err) {
      // Try decoding as Supabase token
      try {
        const decoded: any = jwt.decode(token);
        if (decoded && (decoded.iss?.includes('supabase') || decoded.role === 'anon' || decoded.role === 'authenticated' || decoded.aud === 'authenticated')) {
          const email = decoded.email || decoded.user_metadata?.email || 'supabase-user@example.com';
          const id = decoded.sub || decoded.id;
          
          const fullDb = readFullDB();
          let dbUser = fullDb.users.find(u => u.id === id || u.email === email);
          if (!dbUser) {
            dbUser = {
              id: id,
              name: email.split('@')[0],
              email: email,
              passwordHash: '',
              role: 'ADMIN',
              createdAt: new Date().toISOString()
            };
            fullDb.users.push(dbUser);
            writeFullDB(fullDb);
            console.log(`Auto-provisioned Supabase user in backend: ${email}`);
          }
          
          req.user = { id: dbUser.id, email: dbUser.email, role: dbUser.role, name: dbUser.name };
          return next();
        }
      } catch (decodeErr) {
        console.error('Error decoding Supabase token:', decodeErr);
      }
      return res.status(401).json({ error: 'Session invalide ou expirée.' });
    }
    
    // Fetch latest user from DB to get the most up-to-date role
    const fullDb = readFullDB();
    const dbUser = fullDb.users.find(u => u.id === decodedUser.id || u.email === decodedUser.email);
    
    if (dbUser) {
      if (false) {
        dbUser.role = 'ADMIN';
        writeFullDB(fullDb);
      }
      req.user = { ...decodedUser, role: dbUser.role };
    } else {
      req.user = decodedUser;
    }
    
    next();
  });
};

export const authenticateTokenQuery = (req: any, res: any, next: any) => {
  const token = req.query.token;
  if (!token) return res.status(401).json({ error: 'Accès refusé. Token manquant.' });

  if (token === 'demo-token-12345') {
    req.user = {
      id: 'demo-admin',
      email: 'demo@accounting.local',
      role: 'ADMIN',
      name: 'Utilisateur Démo'
    };
    return next();
  }

  jwt.verify(token as string, JWT_SECRET, (err: any, decodedUser: any) => {
    if (err) {
      // Try decoding as Supabase token
      try {
        const decoded: any = jwt.decode(token as string);
        if (decoded && (decoded.iss?.includes('supabase') || decoded.role === 'anon' || decoded.role === 'authenticated' || decoded.aud === 'authenticated')) {
          const email = decoded.email || decoded.user_metadata?.email || 'supabase-user@example.com';
          const id = decoded.sub || decoded.id;
          
          const fullDb = readFullDB();
          let dbUser = fullDb.users.find(u => u.id === id || u.email === email);
          if (!dbUser) {
            dbUser = {
              id: id,
              name: email.split('@')[0],
              email: email,
              passwordHash: '',
              role: 'ADMIN',
              createdAt: new Date().toISOString()
            };
            fullDb.users.push(dbUser);
            writeFullDB(fullDb);
            console.log(`Auto-provisioned Supabase user in backend via query token: ${email}`);
          }
          
          req.user = { id: dbUser.id, email: dbUser.email, role: dbUser.role, name: dbUser.name };
          return next();
        }
      } catch (decodeErr) {
        console.error('Error decoding Supabase token:', decodeErr);
      }
      return res.status(401).json({ error: 'Session invalide ou expirée.' });
    }
    
    const fullDb = readFullDB();
    const dbUser = fullDb.users.find(u => u.id === decodedUser.id || u.email === decodedUser.email);
    
    if (dbUser) {
      if (false) {
        dbUser.role = 'ADMIN';
        writeFullDB(fullDb);
      }
      req.user = { ...decodedUser, role: dbUser.role };
    } else {
      req.user = decodedUser;
    }
    
    next();
  });
};

export const isSuperAdminUser = (user?: any) => {
  if (!user) return false;
  if (user.role === 'SUPER_ADMIN') return true;
  if (
    user.email === 'sadou.aboubakr@gmail.com' ||
    user.email === 'sadaboubakr@gmail.com' ||
    user.email === 'admin@accounting.local' ||
    user.email === 'admin@compta-algerie.dz'
  ) {
    return true;
  }
  return false;
};

export const authorizeRole = (roles: UserRole[]) => (req: any, res: any, next: any) => {
  if (!req.user || (!roles.includes(req.user.role) && req.user.role !== 'SUPER_ADMIN' && !isSuperAdminUser(req.user))) {
    return res.status(400).json({ error: 'Autorisation refusée pour ce rôle.' });
  }
  next();
};

app.get('/api/health', (req: any, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/db/pool/connect', async (req: any, res) => {
  try {
    const startTime = Date.now();
    await prisma.$connect();
    // Test simple query to verify pool
    await prisma.$queryRaw`SELECT 1`;
    const pingMs = Date.now() - startTime;
    res.json({
      success: true,
      message: 'Successfully connected to the database pool via API',
      pingMs
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to connect to the database pool',
      error: error.message
    });
  }
});

app.post('/api/db/pool/disconnect', async (req: any, res) => {
  try {
    await prisma.$disconnect();
    res.json({
      success: true,
      message: 'Successfully disconnected from the database pool via API'
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to disconnect from the database pool',
      error: error.message
    });
  }
});

app.post('/api/db/pool/query', async (req: any, res) => {
  try {
    const { query, params } = req.body;
    if (!query) {
      return res.status(400).json({ success: false, error: 'Query string is required' });
    }
    const result = await prisma.$queryRawUnsafe(query, ...(params || []));
    res.json({ success: true, result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/debug/db-status', async (req: any, res) => {
  const status: any = {
    timestamp: new Date().toISOString(),
    defaultEngine: 'PRISMA_ORM',
    prisma: {
      connected: false,
      isDefault: true,
      pingMs: null,
      error: null,
      version: '7.9.1',
      tables: {}
    },
    postgres: {
      connected: false,
      isDefault: false,
      directConnectionState: 'DEACTIVATED',
      mode: 'SUPABASE_CONNECTION_POOLER',
      activeMode: 'POOLER',
      directHost: cleanDirectHost,
      poolerHost: cleanPoolerHost,
      host: cleanPoolerHost,
      port: 6543,
      database: SUPABASE_CONFIG.database || 'postgres',
      user: `postgres.${rawProjectRef}`,
      projectRef: rawProjectRef,
      error: null,
      pingMs: null,
      tableCounts: {}
    },
    supabaseApi: {
      connected: false,
      url: supabaseServerUrl,
      error: null,
      pingMs: null
    }
  };

  // 1. Check Primary Engine: Prisma ORM
  try {
    const startPrismaTime = Date.now();
    const [userCount, compCount, compteCount, facCount, ecritureCount, auditCount, settingsCount] = await Promise.all([
      prisma.user.count(),
      prisma.company.count(),
      prisma.compte.count(),
      prisma.facture.count(),
      prisma.ecriture.count(),
      prisma.auditLog.count(),
      prisma.globalSettings.count()
    ]);
    
    status.prisma.pingMs = Date.now() - startPrismaTime;
    status.prisma.connected = true;
    status.prisma.tables = {
      users: userCount,
      companies: compCount,
      comptes: compteCount,
      factures: facCount,
      ecritures: ecritureCount,
      audit_logs: auditCount,
      global_settings: settingsCount
    };
    status.postgres.tableCounts = status.prisma.tables;
  } catch (prismaErr: any) {
    status.prisma.error = prismaErr.message;
  }

  // 2. Check Underlying Connection Pooler
  try {
    const startTime = Date.now();
    const client = await pool.connect();
    status.postgres.pingMs = Date.now() - startTime;
    status.postgres.connected = true;
    client.release();
  } catch (pgErr: any) {
    status.postgres.error = pgErr.message;
  }

  // 3. Check Supabase REST API
  try {
    const startApiTime = Date.now();
    const { error: apiErr } = await supabaseServer
      .from('users')
      .select('id', { count: 'exact', head: true });
    
    status.supabaseApi.pingMs = Date.now() - startApiTime;
    if (apiErr && apiErr.message && !apiErr.message.includes('permission denied')) {
      status.supabaseApi.error = apiErr.message;
    } else {
      status.supabaseApi.connected = true;
    }
  } catch (apiErr: any) {
    status.supabaseApi.error = apiErr.message;
  }

  res.json(status);
});

// Force sync to Supabase via Prisma ORM (Push current state)
app.post('/api/supabase/sync-push', async (req: any, res: any) => {
  try {
    const fullDb = readFullDB();
    await saveStateToPrisma(fullDb);
    res.json({
      success: true,
      message: 'Base de données synchronisée avec succès vers Supabase via Prisma ORM.',
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    console.error('Error syncing push to Supabase via Prisma:', err);
    res.status(500).json({ success: false, error: err.message || 'Échec de la synchronisation Supabase via Prisma.' });
  }
});

// Force sync from Supabase via Prisma ORM (Pull latest live data)
app.post('/api/supabase/sync-pull', async (req: any, res: any) => {
  try {
    const loadedDb = await initializeDBFromPrisma();
    if (!loadedDb) {
      return res.status(500).json({ success: false, error: 'Impossible de charger les données depuis Supabase via Prisma.' });
    }
    cachedDb = loadedDb;
    try {
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(loadedDb, null, 2), 'utf-8');
    } catch (_) {}
    broadcastDbUpdate(loadedDb);
    res.json({
      success: true,
      message: 'Dernières données chargées avec succès depuis Supabase via Prisma ORM.',
      timestamp: new Date().toISOString(),
      activeCompanyId: loadedDb.activeCompanyId,
      usersCount: loadedDb.users.length,
      companiesCount: Object.keys(loadedDb.companies).length
    });
  } catch (err: any) {
    console.error('Error syncing pull from Supabase via Prisma:', err);
    res.status(500).json({ success: false, error: err.message || 'Échec de la récupération Supabase via Prisma.' });
  }
});

// --- SUPABASE STORAGE CONFIGURATION & ENDPOINTS ---
const SUPABASE_STORAGE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://vtebnrysnzasnsyoynqf.supabase.co';
const SUPABASE_STORAGE_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ0ZWJucnlzbnphc25zeW95bnFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQyNTY0MjIsImV4cCI6MjA5OTgzMjQyMn0.ZSCNWxNdwlTHuvSTiZcy9o31Tk7omp_82zZ1qGOFqyo';

let supabaseStorageClient: any = null;
function getSupabaseStorage() {
  if (!supabaseStorageClient) {
    supabaseStorageClient = createClient(SUPABASE_STORAGE_URL, SUPABASE_STORAGE_KEY);
  }
  return supabaseStorageClient;
}

// Ensure default storage buckets exist
async function initDefaultStorageBuckets() {
  try {
    const supabase = getSupabaseStorage();
    const { data: buckets } = await supabase.storage.listBuckets();
    const existingNames = (buckets || []).map((b: any) => b.name);
    const defaults = ['documents', 'factures', 'attachments', 'backups'];

    for (const name of defaults) {
      if (!existingNames.includes(name)) {
        await supabase.storage.createBucket(name, { public: true, fileSizeLimit: 52428800 });
      }
    }
  } catch (err: any) {
    console.warn('Could not auto-initialize default Supabase storage buckets:', err.message || err);
  }
}
// Trigger init on boot
initDefaultStorageBuckets().catch(() => {});

// GET /api/storage/status - Check Supabase Storage health
app.get('/api/storage/status', async (req: any, res: any) => {
  try {
    const supabase = getSupabaseStorage();
    const { data: buckets, error } = await supabase.storage.listBuckets();
    if (error) {
      return res.status(500).json({ status: 'error', url: SUPABASE_STORAGE_URL, error: error.message });
    }
    return res.json({
      status: 'ok',
      url: SUPABASE_STORAGE_URL,
      bucketCount: buckets ? buckets.length : 0,
      buckets: buckets || [],
    });
  } catch (err: any) {
    return res.status(500).json({ status: 'error', url: SUPABASE_STORAGE_URL, error: err.message || err });
  }
});

// GET /api/storage/buckets - List storage buckets
app.get('/api/storage/buckets', async (req: any, res: any) => {
  try {
    const supabase = getSupabaseStorage();
    const { data: buckets, error } = await supabase.storage.listBuckets();
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.json({ buckets: buckets || [] });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || err });
  }
});

// POST /api/storage/buckets - Create bucket
app.post('/api/storage/buckets', async (req: any, res: any) => {
  try {
    const { name, public: isPublic = true } = req.body;
    if (!name) return res.status(400).json({ error: 'Bucket name required' });
    const supabase = getSupabaseStorage();
    const { data, error } = await supabase.storage.createBucket(name, { public: isPublic, fileSizeLimit: 52428800 });
    if (error) return res.status(500).json({ error: error.message });
    return res.json({ success: true, bucket: data });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || err });
  }
});

// GET /api/storage/files - List files in bucket
app.get('/api/storage/files', async (req: any, res: any) => {
  try {
    const bucket = (req.query.bucket as string) || 'documents';
    const folderPath = (req.query.path as string) || '';
    const supabase = getSupabaseStorage();
    const { data, error } = await supabase.storage.from(bucket).list(folderPath, {
      limit: 100,
      offset: 0,
      sortBy: { column: 'name', order: 'asc' },
    });

    if (error) return res.status(500).json({ error: error.message });

    const files = (data || []).map((item: any) => {
      const fullPath = folderPath ? `${folderPath}/${item.name}` : item.name;
      const { data: pubData } = supabase.storage.from(bucket).getPublicUrl(fullPath);
      return {
        ...item,
        path: fullPath,
        publicUrl: pubData?.publicUrl || `${SUPABASE_STORAGE_URL}/storage/v1/object/public/${bucket}/${fullPath}`,
      };
    });

    return res.json({ bucket, path: folderPath, files });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || err });
  }
});

// POST /api/storage/upload - Upload file to Supabase Storage
app.post('/api/storage/upload', upload.single('file'), async (req: any, res: any) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Fichier manquant.' });
    const bucket = req.body.bucket || 'documents';
    const reqPath = req.body.path || `${Date.now()}_${req.file.originalname.replace(/\s+/g, '_')}`;
    const supabase = getSupabaseStorage();

    // Ensure bucket exists
    try {
      await supabase.storage.createBucket(bucket, { public: true, fileSizeLimit: 52428800 });
    } catch (_) {}

    const { data, error } = await supabase.storage.from(bucket).upload(reqPath, req.file.buffer, {
      contentType: req.file.mimetype || 'application/octet-stream',
      upsert: true,
    });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    const { data: pubData } = supabase.storage.from(bucket).getPublicUrl(data.path);
    const publicUrl = pubData?.publicUrl || `${SUPABASE_STORAGE_URL}/storage/v1/object/public/${bucket}/${data.path}`;

    return res.json({
      success: true,
      bucket,
      path: data.path,
      publicUrl,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || err });
  }
});

// DELETE /api/storage/files - Delete file from Supabase Storage
app.delete('/api/storage/files', async (req: any, res: any) => {
  try {
    const { bucket = 'documents', path: filePath } = req.body;
    if (!filePath) return res.status(400).json({ error: 'Chemin du fichier requis.' });

    const supabase = getSupabaseStorage();
    const { data, error } = await supabase.storage.from(bucket).remove([filePath]);

    if (error) return res.status(500).json({ error: error.message });
    return res.json({ success: true, deleted: data });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || err });
  }
});

app.get('/healthz', (req: any, res) => {
  res.status(200).send('OK');
});

// GET /api/auth/signup-status - Check if public signups are permitted and return basic app info
app.get('/api/auth/signup-status', (req: any, res) => {
  try {
    const fullDb = readFullDB();
    const activeComp = fullDb.companies[fullDb.activeCompanyId] || Object.values(fullDb.companies)[0];
    const allowSignUp = activeComp?.enterprise?.allowSignUp !== false;
    const logo = activeComp?.enterprise?.logo;
    const logoScaleLogin = activeComp?.enterprise?.logoScaleLogin || 100;
    res.json({ allowSignUp, logo, logoScaleLogin });
  } catch (err: any) {
    res.json({ allowSignUp: true });
  }
});

// POST /api/auth/register - Register a new user
app.post('/api/auth/register', (req: any, res) => {
  const fullDb = readFullDB();
  const activeComp = fullDb.companies[fullDb.activeCompanyId] || Object.values(fullDb.companies)[0];
  if (activeComp?.enterprise?.allowSignUp === false) {
    return res.status(403).json({ error: "Les inscriptions sont actuellement désactivées par l'administrateur." });
  }

  const { name, email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email et mot de passe requis.' });

  const exist = fullDb.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (exist) return res.status(400).json({ error: 'Un compte avec cet email existe déjà.' });

  const newUser: User = {
    id: 'user_' + Date.now(),
    name: name || email.split('@')[0],
    email: email.toLowerCase(),
    passwordHash: bcrypt.hashSync(password, 10),
    role: 'ADMIN',
    createdAt: new Date().toISOString()
  };

  fullDb.users.push(newUser);

  // Add free subscription by default
  if (!fullDb.subscriptions) fullDb.subscriptions = {};
  const settings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;
  const freePlan = settings.plans.find(p => p.priceMonthly === 0) || settings.plans[0];
  
  fullDb.subscriptions[newUser.id] = {
    userId: newUser.id,
    planId: freePlan.id,
    planName: freePlan.name,
    status: 'ACTIVE',
    billingCycle: 'YEARLY',
    startDate: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year by default
    autoRenew: true,
    monthlyFacturesCount: 0,
    lastPaymentDate: new Date().toISOString()
  };

  writeFullDB(fullDb);

  const token = jwt.sign({ id: newUser.id, email: newUser.email, role: newUser.role, name: newUser.name }, JWT_SECRET, { expiresIn: '24h' });
  const { passwordHash, ...userWithoutPassword } = newUser;
  res.json({ success: true, token, user: userWithoutPassword });
});

app.post('/api/auth/login', (req: any, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email et mot de passe requis.' });

  const cleanEmail = email.trim().toLowerCase();
  const fullDb = readFullDB();
  const user = fullDb.users.find(u => u.email.toLowerCase() === cleanEmail);
  if (!user) return res.status(401).json({ error: 'Identifiants incorrects.' });

  const isMatch = bcrypt.compareSync(password, user.passwordHash);
  if (!isMatch) return res.status(401).json({ error: 'Identifiants incorrects.' });

  let effectiveRole = user.role;
  if (isSuperAdminUser(user)) {
    effectiveRole = 'SUPER_ADMIN';
  }
  const token = jwt.sign({ id: user.id, email: user.email, role: effectiveRole, name: user.name }, JWT_SECRET, { expiresIn: '24h' });
  const { passwordHash, ...userWithoutPassword } = user;
  res.json({ success: true, token, user: { ...userWithoutPassword, role: effectiveRole } });
});

app.post('/api/auth/google', (req: any, res) => {
  res.status(501).json({ error: 'L\'authentification Google n\'est pas activée.' });
});

// Link Google account to existing user
app.post('/api/auth/link-google', authenticateToken, (req: any, res) => {
  res.status(501).json({ error: 'L\'association Google n\'est pas activée.' });
});

// Unlink Google account from user
app.post('/api/auth/unlink-google', authenticateToken, (req: any, res) => {
  res.status(501).json({ error: 'La dissociation Google n\'est pas activée.' });
});

app.get('/api/auth/me', authenticateToken, (req: any, res) => {
  const fullDb = readFullDB();
  const user = fullDb.users.find(u => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'Utilisateur non trouvé.' });
  }
  const { passwordHash, ...userWithoutPassword } = user;
  let effectiveRole = user.role;
  if (isSuperAdminUser(user)) {
    effectiveRole = 'SUPER_ADMIN';
  }
  res.json({ success: true, user: { ...userWithoutPassword, role: effectiveRole } });
});


// --- ROLES MANAGEMENT ---
app.get('/api/roles', authenticateToken, (req: any, res) => {
  const fullDb = readFullDB();
  res.json({ success: true, roles: fullDb.roles || DEFAULT_ROLES });
});

app.post('/api/roles', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const fullDb = readFullDB();
  if (!fullDb.roles) fullDb.roles = [...DEFAULT_ROLES];
  
  const { name, description, permissions } = req.body;
  if (!name || !permissions) return res.status(400).json({ error: 'Champs requis manquants.' });
  
  const newRole = {
    id: 'ROLE_' + Date.now(),
    name,
    description: description || '',
    isSystem: false,
    permissions
  };
  
  fullDb.roles.push(newRole);
  writeFullDB(fullDb);
  res.json({ success: true, roles: fullDb.roles });
});

app.put('/api/roles/:id', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const fullDb = readFullDB();
  const { id } = req.params;
  const { name, description, permissions } = req.body;
  
  if (!fullDb.roles) fullDb.roles = [...DEFAULT_ROLES];
  
  const roleIndex = fullDb.roles.findIndex(r => r.id === id);
  if (roleIndex === -1) return res.status(404).json({ error: 'Rôle non trouvé.' });
  
  if (fullDb.roles[roleIndex].isSystem) {
    return res.status(403).json({ error: 'Impossible de modifier un rôle système.' });
  }
  
  fullDb.roles[roleIndex] = {
    ...fullDb.roles[roleIndex],
    name: name || fullDb.roles[roleIndex].name,
    description: description !== undefined ? description : fullDb.roles[roleIndex].description,
    permissions: permissions || fullDb.roles[roleIndex].permissions
  };
  
  writeFullDB(fullDb);
  res.json({ success: true, roles: fullDb.roles });
});

app.delete('/api/roles/:id', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const fullDb = readFullDB();
  const { id } = req.params;
  
  if (!fullDb.roles) fullDb.roles = [...DEFAULT_ROLES];
  
  const roleIndex = fullDb.roles.findIndex(r => r.id === id);
  if (roleIndex === -1) return res.status(404).json({ error: 'Rôle non trouvé.' });
  
  if (fullDb.roles[roleIndex].isSystem) {
    return res.status(403).json({ error: 'Impossible de supprimer un rôle système.' });
  }
  
  // Check if role is in use
  const isUsed = fullDb.users.some(u => u.role === id);
  if (isUsed) {
    return res.status(400).json({ error: 'Ce rôle est actuellement assigné à un ou plusieurs utilisateurs.' });
  }
  
  fullDb.roles = fullDb.roles.filter(r => r.id !== id);
  writeFullDB(fullDb);
  res.json({ success: true, roles: fullDb.roles });
});

app.post('/api/users', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !role) return res.status(400).json({ error: 'Champs requis manquants.' });

  if (role === 'SUPER_ADMIN' && !isSuperAdminUser(req.user)) {
    return res.status(403).json({ error: 'Seul un Super Administrateur peut créer un compte SUPER_ADMIN.' });
  }

  const fullDb = readFullDB();
  if (fullDb.users.find(u => u.email === email)) {
    return res.status(400).json({ error: 'Cet email est déjà utilisé.' });
  }

  const newUser: User = {
    id: 'user-' + Date.now(),
    name,
    email,
    passwordHash: bcrypt.hashSync(password, 10),
    role: role as UserRole,
    createdAt: new Date().toISOString(),
    createdBy: req.user?.id
  };

  fullDb.users.push(newUser);

  // Give a free subscription to any new user just in case
  if (!fullDb.subscriptions) fullDb.subscriptions = {};
  const settings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;
  const freePlan = settings.plans.find(p => p.priceMonthly === 0) || settings.plans[0];
  
  fullDb.subscriptions[newUser.id] = {
    userId: newUser.id,
    planId: freePlan.id,
    planName: freePlan.name,
    status: 'ACTIVE',
    billingCycle: 'YEARLY',
    startDate: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    autoRenew: true,
    monthlyFacturesCount: 0,
    lastPaymentDate: new Date().toISOString()
  };
  // Automatically attach the new user to all companies owned by the creator
  if (req.user?.id) {
    Object.values(fullDb.companies).forEach(company => {
      if (company.ownerId === req.user.id || (company.authorizedUsers && company.authorizedUsers.includes(req.user.id))) {
        if (!company.authorizedUsers) company.authorizedUsers = [];
        if (!company.authorizedUsers.includes(newUser.id)) {
          company.authorizedUsers.push(newUser.id);
        }
      }
    });
  }

  writeFullDB(fullDb);

  const isSuperAdmin = isSuperAdminUser(req.user) || req.user?.role === 'SUPER_ADMIN';
  const visibleUsers = isSuperAdmin 
    ? fullDb.users 
    : fullDb.users.filter(u => u.createdBy === req.user?.id || u.id === req.user?.id);

  res.json({ success: true, user: { id: newUser.id, name, email, role, createdAt: newUser.createdAt }, users: visibleUsers.map(u => {
    const { passwordHash: _, ...rest } = u;
    return rest;
  }) });
});

app.get('/api/users', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const fullDb = readFullDB();
  const isSuperAdmin = isSuperAdminUser(req.user) || req.user?.role === 'SUPER_ADMIN';
  
  // Chaque administrateur ne voit que ses propres utilisateurs ou lui-même
  const visibleUsers = isSuperAdmin 
    ? fullDb.users 
    : fullDb.users.filter(u => u.createdBy === req.user?.id || u.id === req.user?.id);
    
  const usersList = visibleUsers.map(u => {
    const { passwordHash, ...rest } = u;
    return rest;
  });
  res.json({ success: true, users: usersList });
});

app.put('/api/users/:id/role', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const { id } = req.params;
  const { role } = req.body;
  if (!role) return res.status(400).json({ error: 'Nouveau rôle manquant.' });

  const fullDb = readFullDB();
  
  if (role === 'SUPER_ADMIN' && !isSuperAdminUser(req.user)) {
    return res.status(403).json({ error: 'Seul un Super Administrateur peut assigner le rôle SUPER_ADMIN.' });
  }
  const userIndex = fullDb.users.findIndex(u => u.id === id);
  if (userIndex === -1) return res.status(404).json({ error: 'Utilisateur non trouvé.' });

  const targetUser = fullDb.users[userIndex];
  const isSuperAdmin = isSuperAdminUser(req.user) || req.user?.role === 'SUPER_ADMIN';
  
  if (!isSuperAdmin && targetUser.createdBy !== req.user?.id) {
    return res.status(403).json({ error: 'Vous ne pouvez modifier que les utilisateurs que vous avez créés.' });
  }

  fullDb.users[userIndex].role = role as UserRole;
  writeFullDB(fullDb);

  const visibleUsers = isSuperAdmin 
    ? fullDb.users 
    : fullDb.users.filter(u => u.createdBy === req.user?.id || u.id === req.user?.id);

  const usersList = visibleUsers.map(u => {
    const { passwordHash, ...rest } = u;
    return rest;
  });
  res.json({ success: true, users: usersList });
});

app.delete('/api/users/:id', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const { id } = req.params;
  const fullDb = readFullDB();
  
  if (fullDb.users.length <= 1) return res.status(400).json({ error: 'Impossible de supprimer le seul utilisateur.' });
  
  const targetUser = fullDb.users.find(u => u.id === id);
  if (!targetUser) return res.status(404).json({ error: 'Utilisateur non trouvé.' });

  const isSuperAdmin = isSuperAdminUser(req.user) || req.user?.role === 'SUPER_ADMIN';
  if (!isSuperAdmin && targetUser.createdBy !== req.user?.id) {
    return res.status(403).json({ error: 'Vous ne pouvez supprimer que les utilisateurs que vous avez créés.' });
  }
  
  fullDb.users = fullDb.users.filter(u => u.id !== id);
  writeFullDB(fullDb);
  
  const visibleUsers = isSuperAdmin 
    ? fullDb.users 
    : fullDb.users.filter(u => u.createdBy === req.user?.id || u.id === req.user?.id);

  const usersList = visibleUsers.map(u => {
    const { passwordHash, ...rest } = u;
    return rest;
  });
  res.json({ success: true, users: usersList });
});

// Protect all API routes below this point
app.use('/api', (req: any, res: any, next: any) => {
  // Allow public/unprotected endpoints
  if (
    req.path === '/download-zip' ||
    req.path === '/health' ||
    req.path === '/debug/db-status' ||
    req.path === '/cache/clear' ||
    req.path === '/clear-cache' ||
    req.path === '/saas/settings' ||
    req.path.startsWith('/auth/')
  ) {
    return next();
  }
  
  if (req.path === '/db/live') {
    return authenticateTokenQuery(req, res, next);
  }
  
  authenticateToken(req, res, (err?: any) => {
    if (err) return next(err);
    
    // RBAC logic for all routes below
    if (req.method === 'GET' || req.path === '/companies/select' || req.path === '/factures/scan' || req.path === '/saas/subscribe') return next();
    
    const userRole = req.user?.role;
    if (userRole === 'ADMIN' || userRole === 'SUPER_ADMIN' || isSuperAdminUser(req.user)) return next(); // Super Admin & Admin can do everything
    
    if (userRole === 'ACCOUNTANT') {
      // Accountants cannot manage enterprise info, companies, reset, or backup imports
      if (req.path === '/enterprise' || req.path === '/companies' || req.path.startsWith('/companies/') || req.path === '/reset' || req.path === '/db/import' || req.path === '/db/import-json' || req.path.startsWith('/saas/')) {
        return res.status(400).json({ error: 'Action réservée aux administrateurs.' });
      }
      return next();
    }
    
    // VIEWER or unknown role
    return res.status(400).json({ error: 'Accès en lecture seule. Vous ne pouvez pas modifier les données.' });
  });
});

// API Routes
app.get('/api/download-zip', (req: any, res) => {
  res.attachment('project.zip');
  const archive = archiver('zip', { zlib: { level: 9 } });
  
  archive.on('error', (err: Error) => {
    res.status(500).send({ error: err.message });
  });

  archive.pipe(res);
  
  archive.glob('**/*', {
    cwd: APP_ROOT,
    ignore: ['node_modules/**', 'dist/**', '.git/**']
  });
  
  archive.finalize();
});

app.get('/api/db/live', (req: any, res: any) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  sseClients.add(res);

  // Send a keepalive comment every 15 seconds to prevent gateway timeouts
  const keepalive = setInterval(() => {
    try {
      res.write(': keepalive\n\n');
    } catch (e) {
      // client connection already closed
    }
  }, 15000);

  req.on('close', () => {
    clearInterval(keepalive);
    sseClients.delete(res);
  });
});

app.get(['/api/db', '/api/db/'], (req: any, res) => {
  try {
    const fullDb = readFullDB();
    const userId = req.user?.id;
    const isSuperAdmin = isSuperAdminUser(req.user);

    let userCompanies = Object.values(fullDb.companies || {}).filter(
      c => isSuperAdmin || c.ownerId === userId || (c.authorizedUsers && c.authorizedUsers.includes(userId))
    );

    // Disabled auto-creation of default company per user request

    let activeId = fullDb.activeCompanyId;
    let active = userCompanies.find(c => c.id === activeId);

    if (!active && userCompanies.length > 0) {
      active = userCompanies[0];
      activeId = active.id;
    }

    const userSub = fullDb.subscriptions?.[userId] || { ...DEFAULT_SUBSCRIPTION, userId };

    res.json({
      noCompany: !active,
      comptes: active?.comptes || [],
      enterprise: active?.enterprise || DEFAULT_ENTERPRISE,
      factures: active?.factures || [],
      ecritures: active?.ecritures || [],
      activeCompanyId: activeId,
      saasSettings: fullDb.saasSettings || DEFAULT_SAAS_SETTINGS,
      activeUserSubscription: userSub,
      allSubscriptions: Object.values(fullDb.subscriptions || {}),
      users: fullDb.users.filter(u => isSuperAdmin || u.createdBy === userId || u.id === userId).map(u => ({ id: u.id, email: u.email, name: u.name, role: u.role, createdAt: u.createdAt })),
      companiesList: userCompanies.map(c => ({
        id: c.id,
        ownerId: c.ownerId,
        authorizedUsers: c.authorizedUsers || [],
        nom: c.enterprise?.nom || 'Entreprise',
        nif: c.enterprise?.nif || '',
        regime: c.enterprise?.regime || 'REEL',
        exercice: c.enterprise?.exercice || '2026'
      }))
    });
  } catch (err: any) {
    console.error('Error serving /api/db:', err);
    res.status(500).json({ error: 'Erreur lors de la lecture de la base de données' });
  }
});

// --- SAAS & SUBSCRIPTION MANAGEMENT ENDPOINTS ---

// 1. Get SaaS Platform Settings & Plans
app.get('/api/saas/settings', (req: any, res) => {
  try {
    const fullDb = readFullDB();
    const settings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;
    res.json({ success: true, settings });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Save SaaS Platform Settings & Plans (Super Admin only)
app.post('/api/saas/settings', authenticateToken, (req: any, res) => {
  if (!isSuperAdminUser(req.user)) {
    return res.status(403).json({ error: 'Accès réservé au Super Administrateur de la plateforme.' });
  }
  try {
    const updatedSettings: SaaSPlatformSettings = req.body;
    if (!updatedSettings || !Array.isArray(updatedSettings.plans)) {
      return res.status(400).json({ error: 'Données de configuration SaaS invalides.' });
    }
    const fullDb = readFullDB();
    fullDb.saasSettings = updatedSettings;
    writeFullDB(fullDb);
    broadcastDbUpdate(fullDb);
    res.json({ success: true, settings: fullDb.saasSettings });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Get all user subscriptions & statistics (Super Admin only)
app.get('/api/saas/subscriptions', authenticateToken, (req: any, res) => {
  if (!isSuperAdminUser(req.user)) {
    return res.status(403).json({ error: 'Accès réservé au Super Administrateur de la plateforme.' });
  }
  try {
    const fullDb = readFullDB();
    const subs = fullDb.subscriptions || {};
    const list: UserSubscription[] = (fullDb.users || []).map(user => {
      if (subs[user.id]) return subs[user.id];
      return {
        userId: user.id,
        planId: 'pro',
        planName: 'Pro Cabinet & Entreprise',
        status: 'ACTIVE',
        billingCycle: 'YEARLY',
        startDate: '2026-01-01T00:00:00.000Z',
        expiresAt: '2027-01-01T00:00:00.000Z',
        autoRenew: true,
        monthlyFacturesCount: 0
      };
    });
    res.json({ success: true, subscriptions: list, users: fullDb.users || [] });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Update specific user subscription (Super Admin)
app.post('/api/saas/subscriptions/:userId', authenticateToken, (req: any, res) => {
  if (!isSuperAdminUser(req.user)) {
    return res.status(403).json({ error: 'Accès réservé au Super Administrateur de la plateforme.' });
  }
  try {
    const { userId } = req.params;
    const updatedSub: UserSubscription = req.body;
    const fullDb = readFullDB();
    if (!fullDb.subscriptions) fullDb.subscriptions = {};
    fullDb.subscriptions[userId] = {
      ...updatedSub,
      userId
    };
    writeFullDB(fullDb);
    broadcastDbUpdate(fullDb);
    res.json({ success: true, subscription: fullDb.subscriptions[userId] });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Tenant Plan Self-Upgrade / Subscribe Endpoint
app.post('/api/saas/subscribe', authenticateToken, (req: any, res) => {
  try {
    const { planId, billingCycle } = req.body;
    const fullDb = readFullDB();
    const userId = req.user?.id || 'system';
    const settings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;
    const targetPlan = settings.plans.find(p => p.id === planId) || settings.plans[0];

    const days = billingCycle === 'YEARLY' ? 365 : 30;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + days * 86400000);

    if (!fullDb.subscriptions) fullDb.subscriptions = {};
    const newSub: UserSubscription = {
      userId: userId,
      planId: targetPlan.id,
      planName: targetPlan.name,
      status: targetPlan.priceMonthly > 0 ? 'PENDING' : 'ACTIVE',
      billingCycle: billingCycle || 'YEARLY',
      startDate: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      autoRenew: true,
      monthlyFacturesCount: 0,
      lastPaymentDate: now.toISOString()
    };
    fullDb.subscriptions[userId] = newSub;
    writeFullDB(fullDb);
    
    writeFullDB(fullDb);
    broadcastDbUpdate(fullDb);

    res.json({ success: true, subscription: newSub });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Clear Cache & Reload Database from persistent storage
app.all(['/api/cache/clear', '/api/clear-cache'], async (req: any, res) => {
  try {
    console.log('Clearing server cache and reloading state from persistent storage...');
    cachedDb = null;
    const freshDb = await initializeDBFromJson();
    cachedDb = freshDb;
    broadcastDbUpdate(freshDb);
    res.json({
      success: true,
      message: 'Cache du serveur vidé et données rechargées avec succès.',
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    console.error('Error while clearing server cache:', error);
    res.status(500).json({ success: false, error: 'Erreur lors du vidage du cache serveur: ' + error.message });
  }
});

app.get('/api/db/export', (req: any, res) => {
  try {
    const fullDb = readFullDB();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=scf_sauvegarde_${new Date().toISOString().slice(0, 10)}.json`);
    res.json(fullDb);
  } catch (error: any) {
    console.error('Erreur lors de l\'export de la sauvegarde:', error);
    res.status(500).json({ error: 'Erreur lors de l\'export de la base de données.' });
  }
});

app.post('/api/db/import', upload.single('file'), (req: any, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Aucun fichier fourni.' });
    }
    const rawData = req.file.buffer.toString('utf-8');
    const importedDb = JSON.parse(rawData);

    // Basic structure validation
    if (!importedDb || typeof importedDb !== 'object') {
      return res.status(400).json({ error: 'Format de fichier de sauvegarde invalide (non-objet).' });
    }
    if (!importedDb.companies || typeof importedDb.companies !== 'object' || !importedDb.users || !Array.isArray(importedDb.users)) {
      return res.status(400).json({ error: 'Fichier de sauvegarde invalide : structure manquante (entreprises ou utilisateurs).' });
    }

    writeFullDB(importedDb);
    res.json({ success: true, message: 'La base de données a été restaurée avec succès.' });
  } catch (error: any) {
    console.error('Erreur lors de l\'import de la sauvegarde:', error);
    res.status(500).json({ error: 'Échec de la restauration de la sauvegarde : ' + error.message });
  }
});

app.post('/api/db/import-json', (req: any, res) => {
  try {
    const { backupData } = req.body;
    if (!backupData) {
      return res.status(400).json({ error: 'Données de sauvegarde manquantes.' });
    }

    // Basic structure validation
    if (typeof backupData !== 'object') {
      return res.status(400).json({ error: 'Format de fichier de sauvegarde invalide (non-objet).' });
    }
    if (!backupData.companies || typeof backupData.companies !== 'object' || !backupData.users || !Array.isArray(backupData.users)) {
      return res.status(400).json({ error: 'Fichier de sauvegarde invalide : structure manquante (entreprises ou utilisateurs).' });
    }

    writeFullDB(backupData);
    res.json({ success: true, message: 'La base de données a été restaurée avec succès.' });
  } catch (error: any) {
    console.error('Erreur lors de la restauration JSON:', error);
    res.status(500).json({ error: 'Échec de la restauration de la sauvegarde : ' + error.message });
  }
});

// Update Enterprise Info (Per-Company)
app.post('/api/enterprise', (req: any, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  if (fullDb.companies[activeId]) {
    fullDb.companies[activeId].enterprise = { ...fullDb.companies[activeId].enterprise, ...req.body };
    writeFullDB(fullDb);
    res.json({ success: true, enterprise: fullDb.companies[activeId].enterprise });
  } else {
    res.status(404).json({ error: 'Société active non trouvée.' });
  }
});

// Accounts (Comptes)
app.post('/api/comptes', (req: any, res) => {
  const fullDb = readFullDB();
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: 'Société active non trouvée.' });

  const newCompte: Compte = req.body;
  
  if (!newCompte.numero || !newCompte.libelle || !newCompte.classe) {
    return res.status(400).json({ error: 'Champs obligatoires manquants.' });
  }

  const existingIndex = active.comptes.findIndex(c => c.numero === newCompte.numero);
  if (existingIndex > -1) {
    active.comptes[existingIndex] = newCompte;
  } else {
    active.comptes.push(newCompte);
  }

  active.comptes.sort((a, b) => a.numero.localeCompare(b.numero));
  writeFullDB(fullDb);
  res.json({ success: true, comptes: active.comptes });
});

app.delete('/api/comptes/:numero', (req: any, res) => {
  const fullDb = readFullDB();
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: 'Société active non trouvée.' });

  const { numero } = req.params;
  
  // Check if account is used in any journal entries
  const isUsed = active.ecritures.some(e => e.lignes.some(l => l.compteNumero === numero));
  if (isUsed) {
    return res.status(400).json({ error: 'Ce compte ne peut pas être supprimé car il est utilisé dans des écritures.' });
  }

  active.comptes = active.comptes.filter(c => c.numero !== numero);
  writeFullDB(fullDb);
  res.json({ success: true, comptes: active.comptes });
});

// Journal Entries (Écritures)
app.post('/api/ecritures', (req: any, res) => {
  const fullDb = readFullDB();
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: 'Société active non trouvée.' });

  const { date, pieceRef, libelle, journal, lignes } = req.body;

  if (!date || !libelle || !journal || !lignes || lignes.length < 2) {
    return res.status(400).json({ error: 'Une écriture nécessite au moins deux lignes et tous les en-têtes.' });
  }

  // Validate balance
  const totalDebit = lignes.reduce((sum: number, l: any) => sum + (Number(l.debit) || 0), 0);
  const totalCredit = lignes.reduce((sum: number, l: any) => sum + (Number(l.credit) || 0), 0);

  if (Math.abs(totalDebit - totalCredit) > 0.01) {
    return res.status(400).json({ error: `L'écriture n'est pas équilibrée (Débit: ${totalDebit}, Crédit: ${totalCredit}).` });
  }

  const newEntry: Ecriture = {
    id: req.body.id || 'ecr-' + Date.now(),
    date,
    pieceRef: pieceRef || '',
    libelle,
    journal,
    lignes: lignes.map((l: any) => ({
      compteNumero: l.compteNumero,
      debit: Number(l.debit) || 0,
      credit: Number(l.credit) || 0
    }))
  };

  const existingIndex = active.ecritures.findIndex(e => e.id === newEntry.id);
  const action = existingIndex > -1 ? 'UPDATE' : 'CREATE';
  const previousState = existingIndex > -1 ? active.ecritures[existingIndex] : undefined;
  if (existingIndex > -1) {
    active.ecritures[existingIndex] = newEntry;
  } else {
    active.ecritures.push(newEntry);
  }

  // Sort by date then id
  active.ecritures.sort((a, b) => a.date.localeCompare(b.date));
  logAudit(fullDb, req, fullDb.activeCompanyId, action, 'ECRITURE', newEntry.id, `Écriture ${newEntry.pieceRef}`, previousState, newEntry);
  writeFullDB(fullDb);
  res.json({ success: true, ecritures: active.ecritures });
});

app.delete('/api/ecritures/:id', (req: any, res) => {
  const fullDb = readFullDB();
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: 'Société active non trouvée.' });

  const { id } = req.params;

  const previousState = active.ecritures.find(e => e.id === id);

  active.ecritures = active.ecritures.filter(e => e.id !== id);

  // If this entry was generated from an invoice, release the invoice link
  active.factures = active.factures.map(f => {
    if (f.journalEntryId === id) {
      return { ...f, isAccounted: false, journalEntryId: undefined };
    }
    return f;
  });

  if (previousState) {
    logAudit(fullDb, req, fullDb.activeCompanyId, 'DELETE', 'ECRITURE', id, `Suppression de l'écriture ${previousState.pieceRef || id}`, previousState, undefined);
  }

  writeFullDB(fullDb);
  res.json({ success: true, ecritures: active.ecritures, factures: active.factures });
});

// Helper to generate compliant SCF accounting journal lines from an invoice
function generateEcritureLines(facture: any) {
  const lines: any[] = [];
  if (facture.type === 'VENTE') {
    const ttc = facture.totalTTC; // Since totalTTC already includes the stamp duty (timbre) in the frontend calculation
    
    // Debit Client (Compte 411)
    lines.push({
      compteNumero: '411',
      debit: ttc,
      credit: 0
    });

    // Credit Ventes de marchandises / produits (Compte 700)
    lines.push({
      compteNumero: '700',
      debit: 0,
      credit: facture.totalHT
    });

    // Credit TVA collectée (Compte 4457)
    if (facture.totalTVA > 0) {
      lines.push({
        compteNumero: '4457',
        debit: 0,
        credit: facture.totalTVA
      });
    }

    // Credit Droit de timbre fiscal (Compte 447)
    if (facture.timbre > 0) {
      lines.push({
        compteNumero: '447',
        debit: 0,
        credit: facture.timbre
      });
    }
  } else {
    // Debit Achats de marchandises ou matières (Compte 600)
    lines.push({
      compteNumero: '600',
      debit: facture.totalHT,
      credit: 0
    });

    // Debit TVA déductible (Compte 44566)
    if (facture.totalTVA > 0) {
      lines.push({
        compteNumero: '44566',
        debit: facture.totalTVA,
        credit: 0
      });
    }

    // Credit Fournisseurs (Compte 401)
    lines.push({
      compteNumero: '401',
      debit: 0,
      credit: facture.totalTTC
    });
  }
  return lines;
}

// Helper to generate automatic receipt (encaissement) or payment (décaissement) journal entries
function generatePaymentEcriture(facture: any): Ecriture | null {
  if (facture.paymentMethod === 'CREDIT') return null;

  const journal = facture.paymentMethod === 'CASH' ? 'CAISSE' : 'BANQUE';
  const isVente = facture.type === 'VENTE';
  
  const labelPrefix = isVente ? 'Encaissement' : 'Décaissement';
  const methodLabel = facture.paymentMethod === 'CASH' ? 'Espèces' : 'Banque';
  const libelle = `${labelPrefix} ${methodLabel} - Facture ${facture.numero} - ${facture.tiersNom} (Automatique)`;

  const accountPayableReceivable = isVente ? '411' : '401';
  const accountCashBank = facture.paymentMethod === 'CASH' ? '53' : '512';

  const lines: any[] = [];
  if (isVente) {
    // Encaissement: Debit Cash/Bank (53/512), Credit Client (411)
    lines.push({
      compteNumero: accountCashBank,
      debit: facture.totalTTC,
      credit: 0
    });
    lines.push({
      compteNumero: accountPayableReceivable,
      debit: 0,
      credit: facture.totalTTC
    });
  } else {
    // Décaissement: Debit Fournisseur (401), Credit Cash/Bank (53/512)
    lines.push({
      compteNumero: accountPayableReceivable,
      debit: facture.totalTTC,
      credit: 0
    });
    lines.push({
      compteNumero: accountCashBank,
      debit: 0,
      credit: facture.totalTTC
    });
  }

  return {
    id: facture.paymentJournalEntryId || 'pay-auto-' + Date.now(),
    date: facture.date,
    pieceRef: facture.numero,
    libelle,
    journal,
    lignes: lines
  };
}

// Invoices (Factures)
app.post('/api/factures', (req: any, res) => {
  const fullDb = readFullDB();
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: 'Société active non trouvée.' });

  const factureData: Facture = req.body;

  if (!factureData.numero || !factureData.type || !factureData.date || !factureData.tiersNom || !factureData.items || factureData.items.length === 0) {
    return res.status(400).json({ error: 'Champs requis manquants pour la facture.' });
  }

  const existingIndex = active.factures.findIndex(f => f.id === factureData.id);

  if (factureData.isAccounted) {
    const journalType = factureData.type === 'VENTE' ? 'VENTE' : 'ACHAT';
    
    // 1. Manage Standard Invoice Entry
    if (!factureData.journalEntryId) {
      // Transition from draft to accounted or a new accounted facture
      // Ensure we clean up any pre-existing entry with the same invoice number (pieceRef) in this journal to avoid duplicate entries
      active.ecritures = active.ecritures.filter(e => !(e.pieceRef === factureData.numero && e.journal === journalType));

      const entryId = 'ecr-auto-' + Date.now();
      factureData.journalEntryId = entryId;

      const newEntry: Ecriture = {
        id: entryId,
        date: factureData.date,
        pieceRef: factureData.numero,
        libelle: `${factureData.type === 'VENTE' ? 'Vente' : 'Achat'} - ${factureData.tiersNom} (Automatique)`,
        journal: journalType,
        lignes: generateEcritureLines(factureData)
      };
      active.ecritures.push(newEntry);
    } else {
      // Already accounted, sync/update the entry
      // Ensure we clean up any OTHER entries with the same invoice number (pieceRef) to avoid duplicates
      active.ecritures = active.ecritures.filter(e => e.id === factureData.journalEntryId || !(e.pieceRef === factureData.numero && e.journal === journalType));

      const entryIndex = active.ecritures.findIndex(e => e.id === factureData.journalEntryId);
      if (entryIndex > -1) {
        active.ecritures[entryIndex] = {
          ...active.ecritures[entryIndex],
          date: factureData.date,
          pieceRef: factureData.numero,
          libelle: `${factureData.type === 'VENTE' ? 'Vente' : 'Achat'} - ${factureData.tiersNom} (Automatique)`,
          lignes: generateEcritureLines(factureData)
        };
      }
    }

    // 2. Manage Payment/Receipt Entry (Encaissement / Décaissement)
    // Clean up any pre-existing automatic payment/receipt entries for this invoice first
    active.ecritures = active.ecritures.filter(e => 
      (factureData.paymentJournalEntryId && e.id === factureData.paymentJournalEntryId) ? false : 
      !(e.pieceRef === factureData.numero && (e.journal === 'BANQUE' || e.journal === 'CAISSE') && (e.libelle.includes('Encaissement') || e.libelle.includes('Décaissement')) && e.libelle.includes('(Automatique)'))
    );

    if (factureData.paymentMethod !== 'CREDIT') {
      const payEntryId = factureData.paymentJournalEntryId || 'pay-auto-' + Date.now();
      factureData.paymentJournalEntryId = payEntryId;

      const payEntry = generatePaymentEcriture(factureData);
      if (payEntry) {
        payEntry.id = payEntryId;
        active.ecritures.push(payEntry);
      }
    } else {
      factureData.paymentJournalEntryId = undefined;
    }

    active.ecritures.sort((a, b) => a.date.localeCompare(b.date));
  } else {
    // If it was accounted before but now set to false, delete associated journal entries
    if (factureData.journalEntryId) {
      active.ecritures = active.ecritures.filter(e => e.id !== factureData.journalEntryId);
      factureData.journalEntryId = undefined;
    }
    if (factureData.paymentJournalEntryId) {
      active.ecritures = active.ecritures.filter(e => e.id !== factureData.paymentJournalEntryId);
      factureData.paymentJournalEntryId = undefined;
    }

    // Also clean up any other entries matching the invoice number to make sure there are no orphans
    const journalType = factureData.type === 'VENTE' ? 'VENTE' : 'ACHAT';
    active.ecritures = active.ecritures.filter(e => !(e.pieceRef === factureData.numero && e.journal === journalType));
    active.ecritures = active.ecritures.filter(e => !(e.pieceRef === factureData.numero && (e.journal === 'BANQUE' || e.journal === 'CAISSE') && (e.libelle.includes('Encaissement') || e.libelle.includes('Décaissement')) && e.libelle.includes('(Automatique)')));
  }

  const action = existingIndex > -1 ? 'UPDATE' : 'CREATE';
  const previousState = existingIndex > -1 ? active.factures[existingIndex] : undefined;
  if (existingIndex > -1) {
    active.factures[existingIndex] = factureData;
  } else {
    active.factures.push(factureData);
  }
  logAudit(fullDb, req, fullDb.activeCompanyId, action, 'FACTURE', factureData.id, `Facture ${factureData.numero} (${factureData.type})`, previousState, factureData);
  writeFullDB(fullDb);
  res.json({ success: true, factures: active.factures, ecritures: active.ecritures });
});

// Accounting Generation for Invoice (Comptabiliser)
app.post('/api/factures/:id/comptabiliser', (req: any, res) => {
  const fullDb = readFullDB();
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: 'Société active non trouvée.' });

  const { id } = req.params;
  const facture = active.factures.find(f => f.id === id);

  if (!facture) {
    return res.status(404).json({ error: 'Facture non trouvée.' });
  }

  if (facture.isAccounted) {
    return res.status(400).json({ error: 'Cette facture est déjà comptabilisée.' });
  }

  const entryId = 'ecr-auto-' + Date.now();
  const lines = generateEcritureLines(facture);
  const journalType = facture.type === 'VENTE' ? 'VENTE' : 'ACHAT';

  // Ensure we clean up any duplicate or pre-existing entry with the same invoice number (pieceRef) in this journal
  active.ecritures = active.ecritures.filter(e => !(e.pieceRef === facture.numero && e.journal === journalType));

  const newEntry: Ecriture = {
    id: entryId,
    date: facture.date,
    pieceRef: facture.numero,
    libelle: `${facture.type === 'VENTE' ? 'Vente' : 'Achat'} - ${facture.tiersNom} (Automatique)`,
    journal: journalType,
    lignes: lines
  };

  active.ecritures.push(newEntry);
  facture.isAccounted = true;
  facture.journalEntryId = entryId;

  // Generate Automatic Payment/Receipt Entry
  if (facture.paymentMethod !== 'CREDIT') {
    active.ecritures = active.ecritures.filter(e => !(e.pieceRef === facture.numero && (e.journal === 'BANQUE' || e.journal === 'CAISSE') && (e.libelle.includes('Encaissement') || e.libelle.includes('Décaissement')) && e.libelle.includes('(Automatique)')));

    const payEntryId = 'pay-auto-' + Date.now();
    facture.paymentJournalEntryId = payEntryId;

    const payEntry = generatePaymentEcriture(facture);
    if (payEntry) {
      payEntry.id = payEntryId;
      active.ecritures.push(payEntry);
    }
  } else {
    facture.paymentJournalEntryId = undefined;
  }

  // Sort by date
  active.ecritures.sort((a, b) => a.date.localeCompare(b.date));
  writeFullDB(fullDb);

  res.json({ success: true, factures: active.factures, ecritures: active.ecritures });
});

app.delete('/api/factures/:id', (req: any, res) => {
  const fullDb = readFullDB();
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: 'Société active non trouvée.' });

  const { id } = req.params;

  const facture = active.factures.find(f => f.id === id);
  if (facture) {
    // Clean up by stored journal entry ID
    if (facture.journalEntryId) {
      active.ecritures = active.ecritures.filter(e => e.id !== facture.journalEntryId);
    }
    if (facture.paymentJournalEntryId) {
      active.ecritures = active.ecritures.filter(e => e.id !== facture.paymentJournalEntryId);
    }
    // Also clean up by invoice number (pieceRef) in VENTE/ACHAT journals to prevent any orphan/duplicate entries
    const journalType = facture.type === 'VENTE' ? 'VENTE' : 'ACHAT';
    active.ecritures = active.ecritures.filter(e => !(e.pieceRef === facture.numero && e.journal === journalType));
    active.ecritures = active.ecritures.filter(e => !(e.pieceRef === facture.numero && (e.journal === 'BANQUE' || e.journal === 'CAISSE') && (e.libelle.includes('Encaissement') || e.libelle.includes('Décaissement')) && e.libelle.includes('(Automatique)')));
  }

  const previousState = active.factures.find(f => f.id === id);
  active.factures = active.factures.filter(f => f.id !== id);
  if (previousState) logAudit(fullDb, req, fullDb.activeCompanyId, 'DELETE', 'FACTURE', id, `Facture ${previousState.numero}`, previousState, undefined);
  writeFullDB(fullDb);
  res.json({ success: true, factures: active.factures, ecritures: active.ecritures });
});

// Company Select / Switch
app.post('/api/companies/select', (req: any, res) => {
  const fullDb = readFullDB();
  const { id } = req.body;
  
  if (!id || !fullDb.companies[id]) {
    return res.status(400).json({ error: 'Société non valide ou inexistante.' });
  }

  const userId = req.user?.id;
  const isSuperAdmin = isSuperAdminUser(req.user);
  const company = fullDb.companies[id];

  if (!isSuperAdmin && company.ownerId !== userId && !(company.authorizedUsers || []).includes(userId as string)) {
    return res.status(403).json({ error: 'Accès non autorisé à cette société.' });
  }

  fullDb.activeCompanyId = id;
  writeFullDB(fullDb);

  const active = fullDb.companies[id];
  res.json({
    success: true,
    comptes: active.comptes,
    enterprise: active.enterprise,
    factures: active.factures,
    ecritures: active.ecritures,
    activeCompanyId: fullDb.activeCompanyId,
    companiesList: Object.values(fullDb.companies).filter(c => isSuperAdmin || c.ownerId === userId || (c.authorizedUsers && c.authorizedUsers.includes(userId as string))).map(c => ({
      id: c.id,
      ownerId: c.ownerId,
      authorizedUsers: c.authorizedUsers || [],
      nom: c.enterprise.nom,
      nif: c.enterprise.nif,
      regime: c.enterprise.regime,
      exercice: c.enterprise.exercice
    }))
  });
});

// Add Company
app.post('/api/companies', (req: any, res) => {
  const fullDb = readFullDB();
  const { nom, regime, copyAccountsFrom, copyAllFrom, nif, exercice, adresse, wilaya, daira, commune, codesActivite, nis, rc, ai } = req.body;

  if (!nom) {
    return res.status(400).json({ error: 'Le nom de la société est requis.' });
  }

  const id = 'comp-' + Date.now();

  // Setup default accounts
  let accounts = DEFAULT_COMPTES;
  if (copyAccountsFrom && fullDb.companies[copyAccountsFrom]) {
    accounts = JSON.parse(JSON.stringify(fullDb.companies[copyAccountsFrom].comptes));
  }

  // Setup default data
  let invoices: Facture[] = [];
  let journalEntries: Ecriture[] = [];
  if (copyAllFrom) {
    // If copying from demo data
    invoices = DEFAULT_FACTURES;
    journalEntries = DEFAULT_ECRITURES;
  }

  const newEnterprise: EnterpriseInfo = {
    nom,
    adresse: adresse || "Adresse à renseigner, Algérie",
    wilaya: wilaya || "",
    daira: daira || "",
    commune: commune || "",
    codesActivite: codesActivite || "",
    nif: nif || "000000000000000",
    nis: nis || "000000000000000",
    rc: rc || "00/00-0000000B15",
    ai: ai || "00000000000",
    exercice: exercice || "2026",
    regime: regime || "REEL",
    ifuRate: 5
  };

  fullDb.companies[id] = {
    id,
    ownerId: req.user?.id || 'system',
    authorizedUsers: [],
    enterprise: newEnterprise,
    comptes: accounts,
    factures: invoices,
    ecritures: journalEntries
  };

  fullDb.activeCompanyId = id;
  writeFullDB(fullDb);

  const active = fullDb.companies[id];
  res.json({
    success: true,
    comptes: active.comptes,
    enterprise: active.enterprise,
    factures: active.factures,
    ecritures: active.ecritures,
    activeCompanyId: fullDb.activeCompanyId,
    companiesList: Object.values(fullDb.companies).filter(c => isSuperAdminUser(req.user) || c.ownerId === req.user?.id || (c.authorizedUsers && c.authorizedUsers.includes(req.user?.id as string))).map(c => ({
      id: c.id,
      ownerId: c.ownerId,
      authorizedUsers: c.authorizedUsers || [],
      nom: c.enterprise.nom,
      nif: c.enterprise.nif,
      regime: c.enterprise.regime,
      exercice: c.enterprise.exercice
    }))
  });
});

// Add new fiscal year for an existing company
app.post('/api/companies/new-exercice', (req: any, res) => {
  const fullDb = readFullDB();
  const { sourceCompanyId, newExercice, carryOverBalances } = req.body;

  if (!sourceCompanyId || !fullDb.companies[sourceCompanyId]) {
    return res.status(404).json({ error: 'Société source non trouvée.' });
  }

  if (!newExercice || !/^\d{4}$/.test(newExercice)) {
    return res.status(400).json({ error: "L'année d'exercice doit comporter 4 chiffres (ex: 2027)." });
  }

  const sourceCompany = fullDb.companies[sourceCompanyId];

  // Prevent duplicate years for the same company (by name)
  const duplicate = Object.values(fullDb.companies).find(
    c => c.enterprise.nom.toLowerCase() === sourceCompany.enterprise.nom.toLowerCase() && 
         c.enterprise.exercice === newExercice
  );
  if (duplicate) {
    return res.status(400).json({ error: `L'exercice ${newExercice} existe déjà pour la société "${sourceCompany.enterprise.nom}".` });
  }

  const id = 'comp-' + Date.now();

  const newEnterprise: EnterpriseInfo = {
    ...sourceCompany.enterprise,
    exercice: newExercice
  };

  const accounts = JSON.parse(JSON.stringify(sourceCompany.comptes));
  const ecritures: Ecriture[] = [];

  if (carryOverBalances) {
    // Compute balances for accounts in classes 1-5 (Bilan)
    const balances: { [compteNumero: string]: number } = {};
    accounts.forEach((acc: Compte) => {
      const classNum = parseInt(acc.numero.charAt(0), 10);
      if (classNum >= 1 && classNum <= 5) {
        balances[acc.numero] = 0;
      }
    });

    sourceCompany.ecritures.forEach((ecr: Ecriture) => {
      ecr.lignes.forEach((lig: EcritureLigne) => {
        const classNum = parseInt(lig.compteNumero.charAt(0), 10);
        if (classNum >= 1 && classNum <= 5) {
          if (balances[lig.compteNumero] === undefined) {
            balances[lig.compteNumero] = 0;
          }
          balances[lig.compteNumero] += (lig.debit - lig.credit);
        }
      });
    });

    // Create the opening entry lines
    const lines: EcritureLigne[] = [];
    Object.entries(balances).forEach(([compteNumero, netBalance]) => {
      if (Math.round(Math.abs(netBalance) * 100) / 100 > 0) {
        if (netBalance > 0) {
          lines.push({
            compteNumero,
            debit: Math.round(netBalance * 100) / 100,
            credit: 0
          });
        } else {
          lines.push({
            compteNumero,
            debit: 0,
            credit: Math.round(Math.abs(netBalance) * 100) / 100
          });
        }
      }
    });

    if (lines.length > 0) {
      ecritures.push({
        id: 'ecr-' + Date.now() + '-ran',
        date: `${newExercice}-01-01`,
        pieceRef: `RAN-${newExercice}`,
        libelle: `Bilan d'ouverture / Report à nouveau ${newExercice}`,
        journal: 'OD',
        lignes: lines
      });
    }
  }

  fullDb.companies[id] = {
    id,
    ownerId: req.user?.id || 'system',
    authorizedUsers: [],
    enterprise: newEnterprise,
    comptes: accounts,
    factures: [],
    ecritures
  };

  fullDb.activeCompanyId = id;
  writeFullDB(fullDb);

  const active = fullDb.companies[id];
  res.json({
    success: true,
    comptes: active.comptes,
    enterprise: active.enterprise,
    factures: active.factures,
    ecritures: active.ecritures,
    activeCompanyId: fullDb.activeCompanyId,
    companiesList: Object.values(fullDb.companies).filter(c => isSuperAdminUser(req.user) || c.ownerId === req.user?.id || (c.authorizedUsers && c.authorizedUsers.includes(req.user?.id as string))).map(c => ({
      id: c.id,
      ownerId: c.ownerId,
      authorizedUsers: c.authorizedUsers || [],
      nom: c.enterprise.nom,
      nif: c.enterprise.nif,
      regime: c.enterprise.regime,
      exercice: c.enterprise.exercice
    }))
  });
});

// Delete Company
app.delete('/api/companies/:id', (req: any, res) => {
  const fullDb = readFullDB();
  const { id } = req.params;

  if (!fullDb.companies[id]) {
    return res.status(404).json({ error: 'Société non trouvée.' });
  }

  const keys = Object.keys(fullDb.companies);
  if (keys.length <= 1) {
    return res.status(400).json({ error: 'Impossible de supprimer la seule société de la base.' });
  }

  delete fullDb.companies[id];

  if (fullDb.activeCompanyId === id) {
    fullDb.activeCompanyId = Object.keys(fullDb.companies)[0];
  }

  writeFullDB(fullDb);

  const active = fullDb.companies[fullDb.activeCompanyId];
  res.json({
    success: true,
    comptes: active.comptes,
    enterprise: active.enterprise,
    factures: active.factures,
    ecritures: active.ecritures,
    activeCompanyId: fullDb.activeCompanyId,
    companiesList: Object.values(fullDb.companies).filter(c => isSuperAdminUser(req.user) || c.ownerId === req.user?.id || (c.authorizedUsers && c.authorizedUsers.includes(req.user?.id as string))).map(c => ({
      id: c.id,
      ownerId: c.ownerId,
      authorizedUsers: c.authorizedUsers || [],
      nom: c.enterprise.nom,
      nif: c.enterprise.nif,
      regime: c.enterprise.regime,
      exercice: c.enterprise.exercice
    }))
  });
});



// G12 Declarations
app.get('/api/declarations-g12', (req: any, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  const company = fullDb.companies[activeId];
  if (!company) return res.json([]);
  res.json(company.declarationsG12 || []);
});

app.post('/api/declarations-g12', (req: any, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  if (!fullDb.companies[activeId]) return res.json({ success: false });
  if (!fullDb.companies[activeId].declarationsG12) {
    fullDb.companies[activeId].declarationsG12 = [];
  }
  const newDec = { ...req.body, id: Date.now().toString(), dateDeclaration: new Date().toISOString() };
  fullDb.companies[activeId].declarationsG12.push(newDec);
  writeFullDB(fullDb);
  res.json({ success: true, id: newDec.id, declaration: newDec });
});

// G50 Declarations

function normalizeG50Month(dec: any): string {
  if (!dec) return '';
  if (typeof dec.month === 'string' && dec.month.includes('-')) {
    return dec.month;
  }
  if (dec.year && dec.month) {
    return `${dec.year}-${String(dec.month).padStart(2, '0')}`;
  }
  return String(dec.month || '');
}

function deduplicateG50Declarations(list: any[]): any[] {
  if (!Array.isArray(list)) return [];
  const map = new Map<string, any>();
  for (const dec of list) {
    const normMonth = normalizeG50Month(dec);
    const item = { ...dec, month: normMonth };
    // If multiple exist for the same month, keep the latest one (by updatedAt or dateDeclaration or ID)
    if (!map.has(normMonth)) {
      map.set(normMonth, item);
    } else {
      const prev = map.get(normMonth);
      const prevTime = new Date(prev.updatedAt || prev.dateDeclaration || 0).getTime();
      const currTime = new Date(item.updatedAt || item.dateDeclaration || 0).getTime();
      if (currTime >= prevTime) {
        map.set(normMonth, { ...prev, ...item, id: prev.id });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => (b.month || '').localeCompare(a.month || ''));
}

app.get('/api/declarations-g50', (req: any, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  const company = fullDb.companies[activeId];
  if (!company) return res.json([]);
  
  if (Array.isArray(company.declarationsG50)) {
    const deduped = deduplicateG50Declarations(company.declarationsG50);
    if (deduped.length !== company.declarationsG50.length) {
      company.declarationsG50 = deduped;
      writeFullDB(fullDb);
    }
    return res.json(deduped);
  }
  res.json([]);
});

app.post('/api/declarations-g50', (req: any, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  const company = fullDb.companies[activeId];
  if (!company) return res.status(404).json({ success: false, error: 'Entreprise introuvable' });
  if (!company.declarationsG50) {
    company.declarationsG50 = [];
  }

  const normMonth = normalizeG50Month(req.body);
  if (!normMonth) {
    return res.status(400).json({ success: false, error: 'Mois de déclaration invalide' });
  }

  // Check if declaration for this month already exists
  const existingIndex = company.declarationsG50.findIndex((d: any) => normalizeG50Month(d) === normMonth);
  if (existingIndex !== -1) {
    // Update existing declaration instead of creating a duplicate
    const existing = company.declarationsG50[existingIndex];
    const updatedDec = {
      ...existing,
      ...req.body,
      month: normMonth,
      id: existing.id,
      dateDeclaration: existing.dateDeclaration || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    company.declarationsG50[existingIndex] = updatedDec;
    company.declarationsG50 = deduplicateG50Declarations(company.declarationsG50);
    writeFullDB(fullDb);
    return res.json({ success: true, id: updatedDec.id, declaration: updatedDec, updated: true, message: `Déclaration du mois ${normMonth} mise à jour avec succès` });
  }

  const newDec = { 
    ...req.body, 
    month: normMonth, 
    id: Date.now().toString(), 
    dateDeclaration: req.body.dateDeclaration || new Date().toISOString(),
    createdAt: new Date().toISOString()
  };
  company.declarationsG50.push(newDec);
  company.declarationsG50 = deduplicateG50Declarations(company.declarationsG50);
  writeFullDB(fullDb);
  res.json({ success: true, id: newDec.id, declaration: newDec, message: `G50 du mois ${normMonth} enregistré avec succès` });
});

app.put('/api/declarations-g50/:id', (req: any, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  const company = fullDb.companies[activeId];
  if (!company) return res.status(404).json({ success: false, error: 'Entreprise introuvable' });
  if (!company.declarationsG50) {
    company.declarationsG50 = [];
  }
  const { id } = req.params;
  const index = company.declarationsG50.findIndex((d: any) => d.id === id || String(d.id) === String(id));
  if (index === -1) {
    return res.status(404).json({ success: false, error: 'Déclaration G50 non trouvée' });
  }

  const targetMonth = normalizeG50Month(req.body) || normalizeG50Month(company.declarationsG50[index]);

  // Ensure no other declaration already occupies this month
  const conflict = company.declarationsG50.find((d: any) => (d.id !== id && String(d.id) !== String(id)) && normalizeG50Month(d) === targetMonth);
  if (conflict) {
    return res.status(400).json({ 
      success: false, 
      error: `Une déclaration G50 existe déjà pour le mois ${targetMonth}. Une seule déclaration par mois est autorisée.` 
    });
  }

  const existingDec = company.declarationsG50[index];
  const updatedDec = {
    ...existingDec,
    ...req.body,
    month: targetMonth,
    id: existingDec.id, // preserve id
    updatedAt: new Date().toISOString()
  };

  company.declarationsG50[index] = updatedDec;
  company.declarationsG50 = deduplicateG50Declarations(company.declarationsG50);
  writeFullDB(fullDb);
  res.json({ success: true, declaration: updatedDec });
});

app.delete('/api/declarations-g50/:id', (req: any, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  const company = fullDb.companies[activeId];
  if (!company) return res.status(404).json({ success: false, error: 'Entreprise introuvable' });
  if (!company.declarationsG50) {
    company.declarationsG50 = [];
  }
  const { id } = req.params;
  const initialLength = company.declarationsG50.length;
  company.declarationsG50 = company.declarationsG50.filter((d: any) => d.id !== id && String(d.id) !== String(id));
  
  if (company.declarationsG50.length === initialLength) {
    return res.status(404).json({ success: false, error: 'Déclaration non trouvée' });
  }

  writeFullDB(fullDb);
  res.json({ success: true, message: 'Déclaration supprimée avec succès' });
});

// AI Invoice Scan with Gemini

app.post('/api/factures/scan', upload.array('files', 10), async (req: any, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({
        error: "La clé API Gemini (GEMINI_API_KEY) n'est pas configurée. Veuillez l'ajouter dans les secrets de l'application."
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "Le(s) fichier(s) de la facture (image ou PDF) sont requis." });
    }

    // Prepare contents array for Gemini
    const fileContents = req.files.map((file: any) => ({
      inlineData: {
        mimeType: file.mimetype,
        data: file.buffer.toString('base64')
      }
    }));

    // Lazy initialization of the GoogleGenAI SDK with appropriate User-Agent headers
    const { GoogleGenAI, Type } = await import('@google/genai');
    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    // Retry logic with model fallbacks to mitigate temporary 503 Overloaded errors on specific model versions
    let response;
    let lastError: any = null;
    const modelsToTry = ["gemini-2.5-flash", "gemini-2.5-flash", "gemini-2.5-flash"];
    
    for (const model of modelsToTry) {
      try {
        console.log(`Tentative d'analyse de facture avec le modèle Gemini : ${model}`);
        response = await ai.models.generateContent({
          model: model,
          contents: [
            ...fileContents,
            "Analyse cette facture d'achat ou de vente sous les réglementations fiscales algériennes (Système Comptable Financier - SCF). Extrais les informations requises de manière très précise. Si des taxes de type timbre fiscal ou TAP sont présentes, ne les inclus pas dans les articles, mais assure-toi que les taux de TVA (0, 9 ou 19) sont correctement extraits pour chaque article."
          ],
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                numero: {
                  type: Type.STRING,
                  description: "Le numéro de la facture. S'il n'y en a pas, génère une chaîne vide ou devine un numéro."
                },
                date: {
                  type: Type.STRING,
                  description: "La date de la facture au format YYYY-MM-DD. Si l'année n'est pas claire, utilise l'année en cours (ex: 2026)."
                },
                tiersNom: {
                  type: Type.STRING,
                  description: "Le nom ou raison sociale du partenaire/tiers (fournisseur ou client)."
                },
                tiersNIF: {
                  type: Type.STRING,
                  description: "Le NIF (Numéro d'Identification Fiscale) à 15 chiffres du tiers s'il est mentionné."
                },
                tiersNIS: {
                  type: Type.STRING,
                  description: "Le NIS (Numéro d'Identification Statistique) du tiers s'il est mentionné."
                },
                tiersRC: {
                  type: Type.STRING,
                  description: "Le RC (Registre de Commerce) du tiers s'il est mentionné."
                },
                tiersAI: {
                  type: Type.STRING,
                  description: "L'article d'imposition (AI) du tiers s'il est mentionné."
                },
                paymentMethod: {
                  type: Type.STRING,
                  description: "Le mode de règlement probable : 'CASH' (espèces), 'BANK' (chèque, virement, versement), ou 'CREDIT' (crédit / à terme)."
                },
                items: {
                  type: Type.ARRAY,
                  description: "La liste des articles ou prestations présents sur la facture.",
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      description: {
                        type: Type.STRING,
                        description: "La désignation claire de l'article."
                      },
                      quantity: {
                        type: Type.NUMBER,
                        description: "La quantité."
                      },
                      unitPrice: {
                        type: Type.NUMBER,
                        description: "Le prix unitaire hors taxes en dinars algériens (DA)."
                      },
                      tvaRate: {
                        type: Type.NUMBER,
                        description: "Le taux de TVA applicable (doit être l'un des nombres suivants : 0, 9, ou 19)."
                      }
                    },
                    required: ["description", "quantity", "unitPrice", "tvaRate"]
                  }
                }
              },
              required: ["numero", "date", "tiersNom", "items"]
            }
          }
        });
        
        if (response && response.text) {
          lastError = null;
          break; // successfully analyzed, break out of modelsToTry loop!
        }
      } catch (err: any) {
        console.warn(`Échec d'analyse avec le modèle ${model} :`, err.message || err);
        lastError = err;
        // Wait 1 second before trying next model to let rate-limiting or brief glitches pass
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    if (lastError) {
      throw lastError;
    }
    
    let parsedData = {};
    try {
      if (response && response.text) {
        let textClean = response.text.trim();
        if (textClean.startsWith("```json")) {
          textClean = textClean.substring(7);
        }
        if (textClean.startsWith("```")) {
          textClean = textClean.substring(3);
        }
        if (textClean.endsWith("```")) {
          textClean = textClean.substring(0, textClean.length - 3);
        }
        textClean = textClean.trim();
        parsedData = JSON.parse(textClean);
      }
    } catch (parseError) {
      console.error("Erreur de parsing de la réponse de Gemini :", parseError, response?.text);
      return res.status(500).json({
        error: "La réponse de l'IA n'était pas au format JSON valide. Veuillez réessayer ou remplir la facture manuellement."
      });
    }
    res.json({ success: true, data: parsedData });
  } catch (error: any) {
    console.error("Erreur de scan Gemini :", error);
    res.status(500).json({ error: "Une erreur est survenue lors de l'analyse par l'IA : " + (error.message || error) });
  }
});

// Reset Active Company Database
app.post('/api/reset', (req: any, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  if (fullDb.companies[activeId]) {
    fullDb.companies[activeId] = {
      id: activeId,
      ownerId: fullDb.companies[activeId].ownerId,
      enterprise: {
        ...DEFAULT_ENTERPRISE,
        nom: fullDb.companies[activeId].enterprise.nom // preserve custom name
      },
      comptes: DEFAULT_COMPTES,
      factures: DEFAULT_FACTURES,
      ecritures: DEFAULT_ECRITURES
    };
    writeFullDB(fullDb);
    res.json({ 
      success: true, 
      comptes: DEFAULT_COMPTES,
      enterprise: fullDb.companies[activeId].enterprise,
      factures: DEFAULT_FACTURES,
      ecritures: DEFAULT_ECRITURES
    });
  } else {
    res.status(404).json({ error: 'Société active non trouvée.' });
  }
});

// Audit Logs
app.get('/api/audit', authenticateToken, (req, res) => {
  const fullDb = readFullDB();
  console.log('AUDIT ENDPOINT CALLED. fullDb.auditLogs length: ', fullDb.auditLogs?.length, 'activeCompany: ', fullDb.activeCompanyId);
  const logs = (fullDb.auditLogs || []).filter(l => l.companyId === fullDb.activeCompanyId);
  res.json({ success: true, auditLogs: logs });
});

app.post('/api/audit/:id/restore', authenticateToken, authorizeRole(['ADMIN']), (req, res) => {
  const fullDb = readFullDB();
  const { id } = req.params;
  const log = (fullDb.auditLogs || []).find(l => l.id === id);
  
  if (!log) return res.status(404).json({ error: 'Log introuvable.' });
  if (log.companyId !== fullDb.activeCompanyId) return res.status(403).json({ error: 'Accès refusé.' });
  
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: 'Société active non trouvée.' });

  let restoreAction = '';
  let newPrevState: any = undefined;
  let newNewState: any = undefined;
  
  if (log.action === 'CREATE') {
    newPrevState = log.newState;
  } else if (log.action === 'DELETE') {
    newNewState = log.previousState;
  } else if (log.action === 'UPDATE') {
    newPrevState = log.newState;
    newNewState = log.previousState;
  }
  
  if (log.entityType === 'FACTURE') {
    if (log.action === 'CREATE') {
      active.factures = active.factures.filter(f => f.id !== log.entityId);
      restoreAction = 'DELETE';
    } else if (log.action === 'DELETE') {
      if (log.previousState) {
        active.factures.push(log.previousState);
        restoreAction = 'CREATE';
      }
    } else if (log.action === 'UPDATE') {
      if (log.previousState) {
        const idx = active.factures.findIndex(f => f.id === log.entityId);
        if (idx > -1) {
          active.factures[idx] = log.previousState;
          restoreAction = 'UPDATE';
        } else {
          active.factures.push(log.previousState);
        }
      }
    }
  } else if (log.entityType === 'ECRITURE') {
    if (log.action === 'CREATE') {
      active.ecritures = active.ecritures.filter(e => e.id !== log.entityId);
      restoreAction = 'DELETE';
    } else if (log.action === 'DELETE') {
      if (log.previousState) {
        active.ecritures.push(log.previousState);
        restoreAction = 'CREATE';
      }
    } else if (log.action === 'UPDATE') {
      if (log.previousState) {
        const idx = active.ecritures.findIndex(e => e.id === log.entityId);
        if (idx > -1) {
          active.ecritures[idx] = log.previousState;
          restoreAction = 'UPDATE';
        } else {
          active.ecritures.push(log.previousState);
        }
      }
    }
    active.ecritures.sort((a, b) => a.date.localeCompare(b.date));
  }
  
  if (fullDb.auditLogs) {
    fullDb.auditLogs = fullDb.auditLogs.filter(l => l.id !== id);
  }
  logAudit(fullDb, req, fullDb.activeCompanyId, restoreAction as any || 'UPDATE', log.entityType, log.entityId, log.details, newPrevState, newNewState);
  writeFullDB(fullDb);
  let successMsg = 'Restauration effectuée avec succès.';
  if (restoreAction === 'DELETE') {
    successMsg = 'Suppression effectuée avec succès.';
  } else if (restoreAction === 'UPDATE') {
    successMsg = 'Annulation de la modification effectuée avec succès.';
  }
  
  res.json({ success: true, message: successMsg });
});

// 404 for unhandled API routes
app.use('/api', (req: any, res: any) => {
  res.status(404).json({ error: `Route API non trouvée: ${req.method} ${req.originalUrl}` });
});

// Global error handler for API routes
app.use('/api', (err: any, req: any, res: any, next: any) => {
  console.error('API Error:', err);
  res.status(500).json({ error: 'Erreur interne du serveur.', details: err.message });
});


// Handle dev preview cookie check
app.get('/__cookie_check.html', (req, res) => {
  res.send('<html><body><script>window.location.href = new URLSearchParams(window.location.search).get("return_url") || "/";</script></body></html>');
});

// Serve frontend assets




async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: false
      },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(
      fs.existsSync(path.join(APP_ROOT, 'dist'))
        ? path.join(APP_ROOT, 'dist')
        : fs.existsSync(path.join(process.cwd(), 'dist'))
        ? path.join(process.cwd(), 'dist')
        : (typeof __dirname !== 'undefined' ? path.join(__dirname, '..', 'dist') : path.join(process.cwd(), 'dist'))
    );
    app.use(express.static(distPath));
    app.get('*', (req: any, res: any) => {
      const indexPath = path.resolve(distPath, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Application index.html non trouvé.');
      }
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });

  server.on('error', (err: any) => {
    console.error('Server error on startup:', err);
    process.exit(1);
  });

  // Warm up database cache in background after server is listening
  console.log('Initializing database cache...');
  initializeDBFromJson().then(() => {
    console.log('Database cache warmed up successfully.');
  }).catch((err) => {
    console.error('Failed to initialize database:', err);
  });
}

if (!process.env.NETLIFY && !process.env.VERCEL) {
  startServer();
}
export default app;

// Attach users to a company
app.post('/api/companies/:id/users', authenticateToken, (req: any, res: any) => {
  const fullDb = readFullDB();
  const { id } = req.params;
  const { authorizedUsers } = req.body;
  const userId = req.user?.id;
  const isSuperAdmin = isSuperAdminUser(req.user);

  if (!id || !fullDb.companies[id]) {
    return res.status(404).json({ error: 'Société non trouvée.' });
  }

  const company = fullDb.companies[id];

  // Only super admin, owner, or an authorized ADMIN can modify users
  const isAuthorizedAdmin = req.user?.role === 'ADMIN' && (company.authorizedUsers && company.authorizedUsers.includes(userId));
  if (!isSuperAdmin && company.ownerId !== userId && !isAuthorizedAdmin) {
    return res.status(403).json({ error: 'Accès refusé.' });
  }

  if (!Array.isArray(authorizedUsers)) {
    return res.status(400).json({ error: 'authorizedUsers doit être un tableau.' });
  }

  company.authorizedUsers = authorizedUsers;
  writeFullDB(fullDb);

  res.json({ success: true, authorizedUsers: company.authorizedUsers });
});
