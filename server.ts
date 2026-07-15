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
import { eq, notInArray } from 'drizzle-orm';
import multer from 'multer';
import { db, schema } from './src/db/index.ts';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

// Safe global wrappers for robust handling of rate limit (Rate exceeded) text responses on server-side
if (typeof global !== 'undefined' && typeof global.fetch === 'function') {
  const originalFetch = global.fetch;
  global.fetch = async function (...args) {
    const response = await originalFetch(...args);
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

import { DEFAULT_COMPTES, DEFAULT_ENTERPRISE, DEFAULT_FACTURES, DEFAULT_ECRITURES } from './src/defaultData';
import { Compte, Ecriture, EcritureLigne, Facture, EnterpriseInfo, User, UserRole, AuditLog } from './src/types';

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key-do-not-use-in-production';

app.use(express.json({ limit: '50mb' }));

let pendingWrites: Promise<any>[] = [];
let isDBInitialized = false;
let dbInitializationPromise: Promise<MultiCompanyDB> | null = null;

async function ensureDBInitialized() {
  if (isDBInitialized && cachedDb) {
    return cachedDb;
  }
  if (!dbInitializationPromise) {
    dbInitializationPromise = initializeDBFromPostgres().then((db) => {
      isDBInitialized = true;
      return db;
    });
  }
  return dbInitializationPromise;
}

// 1. Lazy DB Warmup Middleware
app.use(async (req: any, res: any, next: any) => {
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

const isESM = typeof require === 'undefined';
const isProduction = process.env.NODE_ENV === 'production' || !isESM;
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
  if (isESM) {
    const metaUrl = typeof import.meta !== 'undefined' ? import.meta.url : undefined;
    if (metaUrl) {
      const filename = fileURLToPath(metaUrl);
      const dirname = path.dirname(filename);
      if (path.basename(dirname) === 'dist') {
        return path.join(dirname, '..');
      }
      return dirname;
    }
  }
  return cwd;
};

const APP_ROOT = getAppRoot();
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
  enterprise: EnterpriseInfo;
  comptes: Compte[];
  ecritures: Ecriture[];
  factures: Facture[];
  declarationsG50?: any[];
  declarationsG12?: any[];
}

interface MultiCompanyDB {
  activeCompanyId: string;
  users: User[];
  auditLogs?: AuditLog[];
  companies: {
    [id: string]: CompanyData;
  };
}

const defaultAdminHash = bcrypt.hashSync('admin123', 10);
const defaultAdmin: User = {
  id: 'admin',
  name: 'Admin User',
  email: 'admin@accounting.local',
  passwordHash: defaultAdminHash,
  role: 'ADMIN',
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
    users: [defaultAdmin],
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

async function saveStateToPostgres(state: MultiCompanyDB) {
  try {
    const currentCompanyIds = Object.keys(state.companies);

    // 1. Delete companies from the database that no longer exist in memory
    if (currentCompanyIds.length > 0) {
      await db.delete(schema.companies).where(notInArray(schema.companies.id, currentCompanyIds));
    } else {
      await db.delete(schema.companies);
    }

    // 2. Insert or update existing companies
    for (const companyId of currentCompanyIds) {
      const comp = state.companies[companyId];
      const ent = comp.enterprise;
      const compValues = {
        id: companyId,
        nom: ent.nom,
        adresse: ent.adresse,
        wilaya: ent.wilaya || null,
        daira: ent.daira || null,
        commune: ent.commune || null,
        codesActivite: ent.codesActivite || null,
        nif: ent.nif,
        nis: ent.nis,
        rc: ent.rc,
        ai: ent.ai,
        exercice: ent.exercice,
        regime: ent.regime || 'REEL',
        ifuRate: ent.ifuRate || 0,
        googleAuthEnabled: ent.googleAuthEnabled || false,
        googleAuthAutoCreate: ent.googleAuthAutoCreate || false,
        googleAuthDefaultRole: ent.googleAuthDefaultRole || 'ADMIN',
        declarationsG50: comp.declarationsG50 ? JSON.stringify(comp.declarationsG50) : null,
        declarationsG12: comp.declarationsG12 ? JSON.stringify(comp.declarationsG12) : null,
      };

      await db.insert(schema.companies)
        .values(compValues)
        .onConflictDoUpdate({
          target: schema.companies.id,
          set: compValues
        });

      // 3. Comptes
      await db.delete(schema.comptes).where(eq(schema.comptes.companyId, companyId));
      if (comp.comptes && comp.comptes.length > 0) {
        await db.insert(schema.comptes).values(comp.comptes.map(c => ({
          numero: c.numero,
          libelle: c.libelle,
          classe: Number(c.classe),
          companyId: companyId,
        })));
      }

      // 4. Ecritures and EcritureLignes (cascaded delete)
      await db.delete(schema.ecritures).where(eq(schema.ecritures.companyId, companyId));
      if (comp.ecritures && comp.ecritures.length > 0) {
        for (const e of comp.ecritures) {
          await db.insert(schema.ecritures).values({
            id: e.id,
            date: e.date,
            pieceRef: e.pieceRef,
            libelle: e.libelle,
            journal: e.journal,
            companyId: companyId,
          });

          if (e.lignes && e.lignes.length > 0) {
            await db.insert(schema.ecritureLignes).values(e.lignes.map(l => ({
              ecritureId: e.id,
              compteNumero: l.compteNumero,
              debit: l.debit || 0,
              credit: l.credit || 0,
            })));
          }
        }
      }

      // 5. Factures and FactureItems (cascaded delete)
      await db.delete(schema.factures).where(eq(schema.factures.companyId, companyId));
      if (comp.factures && comp.factures.length > 0) {
        for (const f of comp.factures) {
          await db.insert(schema.factures).values({
            id: f.id,
            numero: f.numero,
            type: f.type,
            date: f.date,
            tiersNom: f.tiersNom,
            tiersNIF: f.tiersNIF || null,
            tiersNIS: f.tiersNIS || null,
            tiersRC: f.tiersRC || null,
            tiersAI: f.tiersAI || null,
            paymentMethod: f.paymentMethod || 'CASH',
            timbre: f.timbre || 0,
            totalHT: f.totalHT || 0,
            totalTVA: f.totalTVA || 0,
            totalTTC: f.totalTTC || 0,
            isAccounted: f.isAccounted || false,
            journalEntryId: f.journalEntryId || null,
            paymentJournalEntryId: f.paymentJournalEntryId || null,
            companyId: companyId,
          });

          if (f.items && f.items.length > 0) {
            await db.insert(schema.factureItems).values(f.items.map(it => ({
              id: it.id,
              factureId: f.id,
              description: it.description,
              quantity: it.quantity || 1,
              unitPrice: it.unitPrice || 0,
              tvaRate: it.tvaRate || 0,
            })));
          }
        }
      }
    }

    // 6. Users
    await db.delete(schema.users);
    if (state.users && state.users.length > 0) {
      await db.insert(schema.users).values(state.users.map(u => ({
        id: (u.id && !isNaN(Number(u.id))) ? Number(u.id) : undefined,
        uid: u.email, // Use email as unique uid
        email: u.email,
        name: u.name,
        role: u.role,
        passwordHash: u.passwordHash,
        googleEmail: u.googleEmail || null,
        createdAt: u.createdAt || null,
      })));
    }

    // 7. Audit Logs
    await db.delete(schema.auditLogs);
    if (state.auditLogs && state.auditLogs.length > 0) {
      const logs = state.auditLogs;
      const chunkSize = 100;
      for (let i = 0; i < logs.length; i += chunkSize) {
        const chunk = logs.slice(i, i + chunkSize);
        await db.insert(schema.auditLogs).values(chunk.map(log => ({
          id: log.id,
          timestamp: log.timestamp,
          userId: log.userId,
          userName: log.userName,
          companyId: log.companyId,
          action: log.action,
          entityType: log.entityType,
          entityId: log.entityId,
          details: log.details || '',
          previousState: log.previousState ? JSON.parse(JSON.stringify(log.previousState)) : null,
          newState: log.newState ? JSON.parse(JSON.stringify(log.newState)) : null,
        })));
      }
    }

    // 8. Active Company ID
    await db.insert(schema.globalSettings).values({
      key: 'activeCompanyId',
      value: state.activeCompanyId || 'default',
    }).onConflictDoUpdate({
      target: schema.globalSettings.key,
      set: { value: state.activeCompanyId || 'default' }
    });

  } catch (error) {
    console.error('Error in saveStateToPostgres:', error);
  }
}

async function initializeDBFromPostgres(): Promise<MultiCompanyDB> {
  try {
    const dbCompanies = await db.select().from(schema.companies);

    if (dbCompanies.length === 0) {
      let initialDB: MultiCompanyDB;
      if (fs.existsSync(DB_FILE_PATH)) {
        try {
          const raw = fs.readFileSync(DB_FILE_PATH, 'utf-8');
          initialDB = JSON.parse(raw);
          console.log('Seeding PostgreSQL with existing database.json...');
        } catch (e) {
          console.error('Failed to read database.json for seeding', e);
          initialDB = createDefaultState();
        }
      } else {
        initialDB = createDefaultState();
      }

      await saveStateToPostgres(initialDB);

      try {
        if (fs.existsSync(DB_FILE_PATH)) {
          fs.unlinkSync(DB_FILE_PATH);
          console.log('Deleted database.json after seeding PostgreSQL.');
        }
        const minPath = path.join(APP_ROOT, 'database.min.json');
        if (fs.existsSync(minPath)) {
          fs.unlinkSync(minPath);
          console.log('Deleted database.min.json after seeding PostgreSQL.');
        }
      } catch (err) {
        console.error('Failed to delete legacy files', err);
      }

      cachedDb = initialDB;
      return initialDB;
    }

    const dbComptes = await db.select().from(schema.comptes);
    const dbEcritures = await db.select().from(schema.ecritures);
    const dbLignes = await db.select().from(schema.ecritureLignes);
    const dbFactures = await db.select().from(schema.factures);
    const dbFactureItems = await db.select().from(schema.factureItems);
    const dbUsers = await db.select().from(schema.users);
    const dbAuditLogs = await db.select().from(schema.auditLogs);
    const activeCompSetting = await db.select().from(schema.globalSettings).where(eq(schema.globalSettings.key, 'activeCompanyId'));

    const activeCompanyId = activeCompSetting[0]?.value || dbCompanies[0].id;

    const usersList: User[] = dbUsers.map(u => ({
      id: String(u.id),
      email: u.email,
      name: u.name,
      role: u.role as 'ADMIN' | 'ACCOUNTANT' | 'VIEWER',
      passwordHash: u.passwordHash,
      googleEmail: u.googleEmail || undefined,
      createdAt: u.createdAt || new Date().toISOString(),
    }));

    const auditLogsList = dbAuditLogs.map(log => ({
      id: log.id,
      timestamp: log.timestamp,
      userId: log.userId,
      userName: log.userName,
      companyId: log.companyId,
      action: log.action as 'CREATE' | 'UPDATE' | 'DELETE',
      entityType: log.entityType as 'FACTURE' | 'ECRITURE',
      entityId: log.entityId,
      details: log.details,
      previousState: log.previousState || undefined,
      newState: log.newState || undefined,
    }));

    const companiesObj: { [companyId: string]: CompanyData } = {};

    for (const c of dbCompanies) {
      const companyComptes = dbComptes.filter(cp => cp.companyId === c.id).map(cp => ({
        id: cp.id,
        numero: cp.numero,
        libelle: cp.libelle,
        classe: cp.classe,
      }));

      const companyEcritures = dbEcritures.filter(e => e.companyId === c.id).map(e => {
        const lignes = dbLignes.filter(l => l.ecritureId === e.id).map(l => ({
          compteNumero: l.compteNumero,
          debit: l.debit,
          credit: l.credit,
        }));
        return {
          id: e.id,
          date: e.date,
          pieceRef: e.pieceRef,
          libelle: e.libelle,
          journal: e.journal as any,
          lignes,
        };
      });

      const companyFactures = dbFactures.filter(f => f.companyId === c.id).map(f => {
        const items = dbFactureItems.filter(it => it.factureId === f.id).map(it => ({
          id: it.id,
          description: it.description,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          tvaRate: it.tvaRate,
        }));
        return {
          id: f.id,
          numero: f.numero,
          type: f.type as 'ACHAT' | 'VENTE',
          date: f.date,
          tiersNom: f.tiersNom,
          tiersNIF: f.tiersNIF || undefined,
          tiersNIS: f.tiersNIS || undefined,
          tiersRC: f.tiersRC || undefined,
          tiersAI: f.tiersAI || undefined,
          paymentMethod: f.paymentMethod as any,
          timbre: f.timbre,
          totalHT: f.totalHT,
          totalTVA: f.totalTVA,
          totalTTC: f.totalTTC,
          isAccounted: f.isAccounted,
          journalEntryId: f.journalEntryId || undefined,
          paymentJournalEntryId: f.paymentJournalEntryId || undefined,
          items,
        };
      });

      const declarationsG50 = c.declarationsG50 ? JSON.parse(c.declarationsG50) : [];
      const declarationsG12 = c.declarationsG12 ? JSON.parse(c.declarationsG12) : [];

      companiesObj[c.id] = {
        id: c.id,
        enterprise: {
          nom: c.nom,
          adresse: c.adresse,
          wilaya: c.wilaya || undefined,
          daira: c.daira || undefined,
          commune: c.commune || undefined,
          codesActivite: c.codesActivite || undefined,
          nif: c.nif,
          nis: c.nis,
          rc: c.rc,
          ai: c.ai,
          exercice: c.exercice,
          regime: c.regime as 'REEL' | 'IFU',
          ifuRate: c.ifuRate,
          googleAuthEnabled: c.googleAuthEnabled || undefined,
          googleAuthAutoCreate: c.googleAuthAutoCreate || undefined,
          googleAuthDefaultRole: c.googleAuthDefaultRole as any || undefined,
        },
        comptes: companyComptes,
        ecritures: companyEcritures,
        factures: companyFactures,
        declarationsG50,
        declarationsG12,
      };
    }

    const loadedDB: MultiCompanyDB = {
      activeCompanyId,
      users: usersList,
      auditLogs: auditLogsList,
      companies: companiesObj,
    };

    try {
      if (fs.existsSync(DB_FILE_PATH)) {
        fs.unlinkSync(DB_FILE_PATH);
        console.log('Deleted database.json after successful load.');
      }
      const minPath = path.join(APP_ROOT, 'database.min.json');
      if (fs.existsSync(minPath)) {
        fs.unlinkSync(minPath);
        console.log('Deleted database.min.json after successful load.');
      }
    } catch (_) {}

    cachedDb = loadedDB;
    return loadedDB;
  } catch (error) {
    console.error('Error loading database from PostgreSQL:', error);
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

// Helper to write database asynchronously and atomically to prevent corruption
function writeFullDB(state: MultiCompanyDB) {
  // Update the in-memory cache immediately so all subsequent reads are 100% up to date
  cachedDb = state;
  
  // Broadcast update to all connected SSE clients
  broadcastDbUpdate(state);

  if (process.env.NETLIFY === "true") {
    const p = saveStateToPostgres(state).catch(err => {
      console.error('Failed to save state to PostgreSQL on Netlify:', err);
    });
    pendingWrites.push(p);
  } else {
    if (writeTimeout) {
      clearTimeout(writeTimeout);
    }

    // Debounce the physical database flushes slightly (100ms) to coalesce rapid sequential edits
    writeTimeout = setTimeout(() => {
      writeTimeout = null;
      saveStateToPostgres(state).catch(err => {
        console.error('Failed to save state to PostgreSQL in background', err);
      });
    }, 100);
  }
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

  jwt.verify(token, JWT_SECRET, (err: any, decodedUser: any) => {
    if (err) return res.status(401).json({ error: 'Session invalide ou expirée.' });
    
    // Fetch latest user from DB to get the most up-to-date role
    const fullDb = readFullDB();
    const dbUser = fullDb.users.find(u => u.id === decodedUser.id || u.email === decodedUser.email);
    
    if (dbUser) {
      if (dbUser.role === 'VIEWER') {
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

  jwt.verify(token as string, JWT_SECRET, (err: any, decodedUser: any) => {
    if (err) return res.status(401).json({ error: 'Session invalide ou expirée.' });
    
    const fullDb = readFullDB();
    const dbUser = fullDb.users.find(u => u.id === decodedUser.id || u.email === decodedUser.email);
    
    if (dbUser) {
      if (dbUser.role === 'VIEWER') {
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

export const authorizeRole = (roles: UserRole[]) => (req: any, res: any, next: any) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(400).json({ error: 'Autorisation refusée pour ce rôle.' });
  }
  next();
};

app.get('/api/health', (req: any, res) => {
  res.json({ status: 'ok' });
});

app.get('/healthz', (req: any, res) => {
  res.status(200).send('OK');
});

app.post('/api/auth/login', (req: any, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email et mot de passe requis.' });

  const fullDb = readFullDB();
  const user = fullDb.users.find(u => u.email === email);
  if (!user) return res.status(401).json({ error: 'Identifiants incorrects.' });

  const isMatch = bcrypt.compareSync(password, user.passwordHash);
  if (!isMatch) return res.status(401).json({ error: 'Identifiants incorrects.' });

  const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '24h' });
  const { passwordHash, ...userWithoutPassword } = user;
  res.json({ success: true, token, user: userWithoutPassword });
});

app.post('/api/auth/google', async (req: any, res) => {
  const { idToken } = req.body;
  if (!idToken) {
    return res.status(400).json({ error: 'ID Token requis.' });
  }

  try {
    let email: string | undefined;
    let name: string | undefined;

    const googleRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`);
    if (googleRes.ok) {
      const payload: any = await googleRes.json();
      email = payload.email;
      name = payload.name;
    } else {
      // Fallback: decode token safely if it's a Firebase ID Token or direct Google account token
      try {
        const decoded = jwt.decode(idToken) as any;
        if (decoded && (decoded.iss?.includes('securetoken.google.com') || decoded.iss?.includes('accounts.google.com'))) {
          email = decoded.email;
          name = decoded.name;
        }
      } catch (err) {
        console.error('Error decoding token fallback:', err);
      }
    }

    if (!email) {
      return res.status(401).json({ error: 'Token Google invalide ou expiré.' });
    }

    const fullDb = readFullDB();
    const activeCompany = fullDb.companies[fullDb.activeCompanyId];
    const googleAuthEnabled = activeCompany?.enterprise?.googleAuthEnabled !== false;
    const googleAuthAutoCreate = activeCompany?.enterprise?.googleAuthAutoCreate !== false;
    const googleAuthDefaultRole = activeCompany?.enterprise?.googleAuthDefaultRole || 'ADMIN';

    if (!googleAuthEnabled) {
      return res.status(403).json({ error: "L'authentification Google est désactivée pour cette entreprise." });
    }

    let user = fullDb.users.find(u => u.googleEmail === email || u.email === email);

    if (!user) {
      if (!googleAuthAutoCreate) {
        return res.status(403).json({ error: "La création automatique de compte via Google est désactivée. Veuillez demander à un administrateur de vous ajouter." });
      }

      // Create user if not exists
      user = {
        id: 'user-' + Date.now(),
        name: name || email.split('@')[0],
        email: email,
        googleEmail: email,
        passwordHash: '', // Google users don't have a password hash
        role: googleAuthDefaultRole as UserRole,
        createdAt: new Date().toISOString()
      };
      fullDb.users.push(user);
      writeFullDB(fullDb);
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    const { passwordHash, ...userWithoutPassword } = user;
    res.json({ success: true, token, user: userWithoutPassword });
  } catch (error: any) {
    console.error('Erreur authentification Google:', error);
    res.status(500).json({ error: 'Une erreur est survenue lors de l\'authentification Google.' });
  }
});

// Link Google account to existing user
app.post('/api/auth/link-google', authenticateToken, async (req: any, res) => {
  const { idToken } = req.body;
  if (!idToken) {
    return res.status(400).json({ error: 'ID Token requis.' });
  }

  try {
    let email: string | undefined;

    const googleRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`);
    if (googleRes.ok) {
      const payload: any = await googleRes.json();
      email = payload.email;
    } else {
      try {
        const decoded = jwt.decode(idToken) as any;
        if (decoded && (decoded.iss?.includes('securetoken.google.com') || decoded.iss?.includes('accounts.google.com'))) {
          email = decoded.email;
        }
      } catch (err) {
        console.error('Error decoding token fallback:', err);
      }
    }

    if (!email) {
      return res.status(401).json({ error: 'Token Google invalide ou expiré.' });
    }

    const fullDb = readFullDB();
    
    // Check if this Google account is already linked to another user
    const existingLink = fullDb.users.find(u => u.googleEmail === email && u.id !== req.user.id);
    if (existingLink) {
      return res.status(400).json({ error: `Ce compte Google est déjà associé à l'utilisateur : ${existingLink.name}` });
    }

    // Find current user and update
    const userIndex = fullDb.users.findIndex(u => u.id === req.user.id);
    if (userIndex === -1) {
      return res.status(404).json({ error: 'Utilisateur non trouvé.' });
    }

    fullDb.users[userIndex].googleEmail = email;
    writeFullDB(fullDb);

    const { passwordHash, ...userWithoutPassword } = fullDb.users[userIndex];
    res.json({ success: true, message: 'Compte Google associé avec succès.', user: userWithoutPassword });
  } catch (error: any) {
    console.error('Erreur association Google:', error);
    res.status(500).json({ error: 'Une erreur est survenue lors de l\'association du compte Google.' });
  }
});

// Unlink Google account from user
app.post('/api/auth/unlink-google', authenticateToken, (req: any, res) => {
  try {
    const fullDb = readFullDB();
    const userIndex = fullDb.users.findIndex(u => u.id === req.user.id);
    if (userIndex === -1) {
      return res.status(404).json({ error: 'Utilisateur non trouvé.' });
    }

    const user = fullDb.users[userIndex];
    
    // Validate we don't lock out the user
    if (!user.passwordHash && (!user.email || user.email === user.googleEmail)) {
      return res.status(400).json({ error: "Vous ne pouvez pas dissocier votre compte Google car vous n'avez pas de mot de passe configuré pour la connexion standard." });
    }

    user.googleEmail = undefined;
    writeFullDB(fullDb);

    const { passwordHash, ...userWithoutPassword } = user;
    res.json({ success: true, message: 'Compte Google dissocié avec succès.', user: userWithoutPassword });
  } catch (error: any) {
    console.error('Erreur dissociation Google:', error);
    res.status(500).json({ error: 'Une erreur est survenue lors de la dissociation.' });
  }
});

app.get('/api/auth/me', authenticateToken, (req: any, res) => {
  const fullDb = readFullDB();
  const user = fullDb.users.find(u => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'Utilisateur non trouvé.' });
  }
  const { passwordHash, ...userWithoutPassword } = user;
  res.json({ success: true, user: userWithoutPassword });
});

app.post('/api/users', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !role) return res.status(400).json({ error: 'Champs requis manquants.' });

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
    createdAt: new Date().toISOString()
  };

  fullDb.users.push(newUser);
  writeFullDB(fullDb);

  const { passwordHash, ...userWithoutPassword } = newUser;
  res.json({ success: true, user: userWithoutPassword, users: fullDb.users.map(u => {
    const { passwordHash: _, ...rest } = u;
    return rest;
  }) });
});

app.get('/api/users', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const fullDb = readFullDB();
  const usersList = fullDb.users.map(u => {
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
  const userIndex = fullDb.users.findIndex(u => u.id === id);
  if (userIndex === -1) return res.status(404).json({ error: 'Utilisateur non trouvé.' });

  fullDb.users[userIndex].role = role as UserRole;
  writeFullDB(fullDb);

  const usersList = fullDb.users.map(u => {
    const { passwordHash, ...rest } = u;
    return rest;
  });
  res.json({ success: true, users: usersList });
});

app.delete('/api/users/:id', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const { id } = req.params;
  const fullDb = readFullDB();
  
  if (fullDb.users.length <= 1) return res.status(400).json({ error: 'Impossible de supprimer le seul utilisateur.' });
  
  const initialLen = fullDb.users.length;
  fullDb.users = fullDb.users.filter(u => u.id !== id);
  
  if (fullDb.users.length === initialLen) return res.status(404).json({ error: 'Utilisateur non trouvé.' });

  writeFullDB(fullDb);
  const usersList = fullDb.users.map(u => {
    const { passwordHash, ...rest } = u;
    return rest;
  });
  res.json({ success: true, users: usersList });
});

// Protect all API routes below this point
app.use('/api', (req: any, res: any, next: any) => {
  // Allow download-zip without auth for now (or protect if needed, but it might be accessed via direct link)
  if (req.path === '/download-zip') return next();
  
  if (req.path === '/db/live') {
    return authenticateTokenQuery(req, res, next);
  }
  
  authenticateToken(req, res, (err?: any) => {
    if (err) return next(err);
    
    // RBAC logic for all routes below
    if (req.method === 'GET' || req.path === '/companies/select' || req.path === '/factures/scan') return next();
    
    const userRole = req.user?.role;
    if (userRole === 'ADMIN') return next(); // Admin can do everything
    
    if (userRole === 'ACCOUNTANT') {
      // Accountants cannot manage enterprise info, companies, reset, or backup imports
      if (req.path === '/enterprise' || req.path === '/companies' || req.path.startsWith('/companies/') || req.path === '/reset' || req.path === '/db/import' || req.path === '/db/import-json') {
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

app.get('/api/db', (req: any, res) => {
  const fullDb = readFullDB();
  const active = fullDb.companies[fullDb.activeCompanyId] || Object.values(fullDb.companies)[0];
  res.json({
    comptes: active.comptes,
    enterprise: active.enterprise,
    factures: active.factures,
    ecritures: active.ecritures,
    activeCompanyId: fullDb.activeCompanyId,
    companiesList: Object.values(fullDb.companies).map(c => ({
      id: c.id,
      nom: c.enterprise.nom,
      nif: c.enterprise.nif,
      regime: c.enterprise.regime,
      exercice: c.enterprise.exercice
    }))
  });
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
    companiesList: Object.values(fullDb.companies).map(c => ({
      id: c.id,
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
    companiesList: Object.values(fullDb.companies).map(c => ({
      id: c.id,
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
    companiesList: Object.values(fullDb.companies).map(c => ({
      id: c.id,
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
    companiesList: Object.values(fullDb.companies).map(c => ({
      id: c.id,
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

app.get('/api/declarations-g50', (req: any, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  const company = fullDb.companies[activeId];
  if (!company) return res.json([]);
  res.json(company.declarationsG50 || []);
});

app.post('/api/declarations-g50', (req: any, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  if (!fullDb.companies[activeId]) return res.json({ success: false });
  if (!fullDb.companies[activeId].declarationsG50) {
    fullDb.companies[activeId].declarationsG50 = [];
  }
  const newDec = { ...req.body, id: Date.now().toString(), dateDeclaration: new Date().toISOString() };
  fullDb.companies[activeId].declarationsG50.push(newDec);
  writeFullDB(fullDb);
  res.json({ success: true, id: newDec.id, declaration: newDec });
});

// AI Invoice Scan with Gemini

app.post('/api/factures/scan', upload.single('file'), async (req: any, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({
        error: "La clé API Gemini (GEMINI_API_KEY) n'est pas configurée. Veuillez l'ajouter dans les secrets de l'application."
      });
    }

    if (!req.file) {
      return res.status(400).json({ error: "Le fichier de la facture (image ou PDF) est requis." });
    }
    const base64 = req.file.buffer.toString('base64');
    const mimeType = req.file.mimetype;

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
            {
              inlineData: {
                mimeType: mimeType,
                data: base64
              }
            },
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

// Serve frontend assets



async function startServer() {
  console.log('Initializing database cache from PostgreSQL...');
  try {
    await initializeDBFromPostgres();
    console.log('Database cache warmed up successfully from PostgreSQL.');
  } catch (err) {
    console.error('Failed to initialize database from PostgreSQL:', err);
  }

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
    const distPath = path.join(APP_ROOT, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: any, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

if (process.env.NETLIFY !== "true") {
  startServer();
}
export default app;
