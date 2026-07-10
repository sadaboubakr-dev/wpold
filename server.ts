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

import { DEFAULT_COMPTES, DEFAULT_ENTERPRISE, DEFAULT_FACTURES, DEFAULT_ECRITURES } from './src/defaultData';
import { DatabaseState, Compte, Ecriture, EcritureLigne, Facture, EnterpriseInfo, User, UserRole } from './src/types';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key-do-not-use-in-production';

app.use(express.json({ limit: '10mb' }));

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

const DB_FILE_PATH = (isProduction || !isWorkspaceWritable) ? '/tmp/database.json' : INITIAL_DB_PATH;

interface CompanyData {
  id: string;
  enterprise: EnterpriseInfo;
  comptes: Compte[];
  ecritures: Ecriture[];
  factures: Facture[];
}

interface MultiCompanyDB {
  activeCompanyId: string;
  users: User[];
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

// Helper to read multi-company database with backwards compatibility / migration
function readFullDB(): MultiCompanyDB {
  if (cachedDb) {
    return cachedDb;
  }

  try {
    if (!fs.existsSync(DB_FILE_PATH) && isProduction && fs.existsSync(INITIAL_DB_PATH)) {
      try {
        fs.copyFileSync(INITIAL_DB_PATH, DB_FILE_PATH);
      } catch (e) {
        console.error('Failed to copy initial DB', e);
      }
    }

    if (fs.existsSync(DB_FILE_PATH)) {
      const rawData = fs.readFileSync(DB_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(rawData);
      
      // Migration from old single-company format
      if (parsed.comptes && parsed.enterprise) {
        const migrated: MultiCompanyDB = {
          activeCompanyId: 'default',
          users: [defaultAdmin],
          companies: {
            'default': {
              id: 'default',
              enterprise: parsed.enterprise,
              comptes: parsed.comptes,
              ecritures: parsed.ecritures || [],
              factures: parsed.factures || []
            }
          }
        };
        cachedDb = migrated;
        writeFullDB(migrated);
        return migrated;
      }
      
      // Ensure active company exists
      if (parsed.companies && Object.keys(parsed.companies).length > 0) {
        if (!parsed.activeCompanyId || !parsed.companies[parsed.activeCompanyId]) {
          parsed.activeCompanyId = Object.keys(parsed.companies)[0];
        }
        if (!parsed.users || parsed.users.length === 0) {
          parsed.users = [defaultAdmin];
        }
        cachedDb = parsed;
        return parsed;
      }
    }
  } catch (error) {
    console.error('Error reading database file, resetting to default.', error);
  }

  const defaultState: MultiCompanyDB = {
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
  cachedDb = defaultState;
  writeFullDB(defaultState);
  return defaultState;
}

// Debounce timer for async writing to prevent excessive I/O during rapid operations
let writeTimeout: NodeJS.Timeout | null = null;

// Helper to write database asynchronously and atomically to prevent corruption
function writeFullDB(state: MultiCompanyDB) {
  // Update the in-memory cache immediately so all subsequent reads are 100% up to date
  cachedDb = state;

  if (writeTimeout) {
    clearTimeout(writeTimeout);
  }

  // Debounce the physical disk writes slightly (50ms) to coalesce rapid sequential edits
  writeTimeout = setTimeout(() => {
    writeTimeout = null;
    const tempPath = DB_FILE_PATH + '.tmp';
    
    // Minify JSON output to save disk space and improve stringify performance
    const serialized = JSON.stringify(state);

    fs.writeFile(tempPath, serialized, 'utf-8', (writeError) => {
      if (writeError) {
        console.error('Error writing temporary database file:', writeError);
        return;
      }

      // Rename temp file to the target DB file atomically to prevent partial writes / corruption
      fs.rename(tempPath, DB_FILE_PATH, (renameError) => {
        if (renameError) {
          console.error('Error renaming database file atomically:', renameError);
        }
      });
    });
  }, 50);
}

// Ensure database file is initialized at startup
readFullDB();

// --- AUTHENTICATION & USERS ---
export const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Accès refusé. Token manquant.' });

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.status(403).json({ error: 'Session invalide ou expirée.' });
    req.user = user;
    next();
  });
};

export const authorizeRole = (roles: UserRole[]) => (req: any, res: any, next: any) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Autorisation refusée pour ce rôle.' });
  }
  next();
};

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/healthz', (req, res) => {
  res.status(200).send('OK');
});

app.post('/api/auth/login', (req, res) => {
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

app.post('/api/auth/google', async (req, res) => {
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

app.post('/api/users', authenticateToken, authorizeRole(['ADMIN']), (req, res) => {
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

app.get('/api/users', authenticateToken, authorizeRole(['ADMIN']), (req, res) => {
  const fullDb = readFullDB();
  const usersList = fullDb.users.map(u => {
    const { passwordHash, ...rest } = u;
    return rest;
  });
  res.json({ success: true, users: usersList });
});

app.put('/api/users/:id/role', authenticateToken, authorizeRole(['ADMIN']), (req, res) => {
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

app.delete('/api/users/:id', authenticateToken, authorizeRole(['ADMIN']), (req, res) => {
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
  
  authenticateToken(req, res, (err?: any) => {
    if (err) return next(err);
    
    // RBAC logic for all routes below
    if (req.method === 'GET' || req.path === '/companies/select') return next();
    
    const userRole = req.user?.role;
    if (userRole === 'ADMIN') return next(); // Admin can do everything
    
    if (userRole === 'ACCOUNTANT') {
      // Accountants cannot manage enterprise info, companies, or reset
      if (req.path === '/enterprise' || req.path === '/companies' || req.path.startsWith('/companies/') || req.path === '/reset') {
        return res.status(403).json({ error: 'Action réservée aux administrateurs.' });
      }
      return next();
    }
    
    // VIEWER or unknown role
    return res.status(403).json({ error: 'Accès en lecture seule. Vous ne pouvez pas modifier les données.' });
  });
});

// API Routes
app.get('/api/download-zip', (req, res) => {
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

app.get('/api/db', (req, res) => {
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

// Update Enterprise Info (Per-Company)
app.post('/api/enterprise', (req, res) => {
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
app.post('/api/comptes', (req, res) => {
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

app.delete('/api/comptes/:numero', (req, res) => {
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
app.post('/api/ecritures', (req, res) => {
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
  if (existingIndex > -1) {
    active.ecritures[existingIndex] = newEntry;
  } else {
    active.ecritures.push(newEntry);
  }

  // Sort by date then id
  active.ecritures.sort((a, b) => a.date.localeCompare(b.date));
  writeFullDB(fullDb);
  res.json({ success: true, ecritures: active.ecritures });
});

app.delete('/api/ecritures/:id', (req, res) => {
  const fullDb = readFullDB();
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: 'Société active non trouvée.' });

  const { id } = req.params;

  active.ecritures = active.ecritures.filter(e => e.id !== id);

  // If this entry was generated from an invoice, release the invoice link
  active.factures = active.factures.map(f => {
    if (f.journalEntryId === id) {
      return { ...f, isAccounted: false, journalEntryId: undefined };
    }
    return f;
  });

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
app.post('/api/factures', (req, res) => {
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

  if (existingIndex > -1) {
    active.factures[existingIndex] = factureData;
  } else {
    active.factures.push(factureData);
  }

  writeFullDB(fullDb);
  res.json({ success: true, factures: active.factures, ecritures: active.ecritures });
});

// Accounting Generation for Invoice (Comptabiliser)
app.post('/api/factures/:id/comptabiliser', (req, res) => {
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

app.delete('/api/factures/:id', (req, res) => {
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

  active.factures = active.factures.filter(f => f.id !== id);
  writeFullDB(fullDb);
  res.json({ success: true, factures: active.factures, ecritures: active.ecritures });
});

// Company Select / Switch
app.post('/api/companies/select', (req, res) => {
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
app.post('/api/companies', (req, res) => {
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
app.post('/api/companies/new-exercice', (req, res) => {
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
app.delete('/api/companies/:id', (req, res) => {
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

// AI Invoice Scan with Gemini
app.post('/api/gemini/scan-invoice', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({
        error: "La clé API Gemini (GEMINI_API_KEY) n'est pas configurée. Veuillez l'ajouter dans les secrets de l'application."
      });
    }

    const { base64, mimeType } = req.body;
    if (!base64 || !mimeType) {
      return res.status(400).json({ error: "Le fichier de la facture (image ou PDF) au format base64 et son type mime sont requis." });
    }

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
    const modelsToTry = ["gemini-2.5-flash", "gemini-1.5-flash", "gemini-3.5-flash"];
    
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
    
    const parsedData = JSON.parse(response?.text || '{}');
    res.json({ success: true, data: parsedData });
  } catch (error: any) {
    console.error("Erreur de scan Gemini :", error);
    res.status(500).json({ error: "Une erreur est survenue lors de l'analyse par l'IA : " + (error.message || error) });
  }
});

// Reset Active Company Database
app.post('/api/reset', (req, res) => {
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
    const distPath = path.join(APP_ROOT, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
