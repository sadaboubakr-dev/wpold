const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

const oldDbStatus = `app.get('/api/debug/db-status', async (req: any, res) => {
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
      user: \`postgres.\${rawProjectRef}\`,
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
});`;

const newDbStatus = `app.get('/api/debug/db-status', async (req: any, res) => {
  const status: any = {
    timestamp: new Date().toISOString(),
    defaultEngine: 'POSTGRES_POOL_API',
    postgres: {
      connected: false,
      isDefault: true,
      mode: 'SUPABASE_CONNECTION_POOLER',
      host: cleanPoolerHost,
      port: 6543,
      user: \`postgres.\${rawProjectRef}\`,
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

  // 1. Check Primary Engine: Postgres Pool API
  try {
    const startTime = Date.now();
    const client = await pool.connect();
    status.postgres.pingMs = Date.now() - startTime;
    status.postgres.connected = true;

    const tables = ['users', 'companies', 'comptes', 'factures', 'ecritures', 'audit_logs', 'global_settings'];
    for (const table of tables) {
      try {
        const countRes = await client.query(\`SELECT COUNT(*) FROM \${table}\`);
        status.postgres.tableCounts[table] = parseInt(countRes.rows[0].count, 10);
      } catch (err) {
        status.postgres.tableCounts[table] = -1;
      }
    }
    client.release();
  } catch (pgErr: any) {
    status.postgres.error = pgErr.message;
  }

  // 2. Check Supabase REST API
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
});`;

if (code.includes(oldDbStatus)) {
  code = code.replace(oldDbStatus, newDbStatus);
} else {
  console.log("Could not find oldDbStatus in server.ts");
}

// Ensure Prisma references in /api/supabase/sync-push and /api/supabase/sync-pull are removed
code = code.replace(
  `// Force sync to Supabase via Prisma ORM (Push current state)
app.post('/api/supabase/sync-push', async (req: any, res: any) => {
  try {
    const fullDb = readFullDB();
    await saveStateToPostgres(fullDb);
    res.json({
      success: true,
      message: 'Base de données synchronisée avec succès vers Supabase via Prisma ORM.',
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    console.error('Error syncing push to Supabase via Prisma:', err);
    res.status(500).json({ success: false, error: err.message || 'Échec de la synchronisation Supabase via Prisma.' });
  }
});`,
  `// Force sync to Supabase via Postgres API (Push current state)
app.post('/api/supabase/sync-push', async (req: any, res: any) => {
  try {
    const fullDb = readFullDB();
    await saveStateToPostgres(fullDb);
    res.json({
      success: true,
      message: 'Base de données synchronisée avec succès vers Supabase via Postgres API.',
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    console.error('Error syncing push to Supabase via Postgres API:', err);
    res.status(500).json({ success: false, error: err.message || 'Échec de la synchronisation Supabase via API.' });
  }
});`
);

code = code.replace(
  `// Force sync from Supabase via Prisma ORM (Pull latest live data)
app.post('/api/supabase/sync-pull', async (req: any, res: any) => {
  try {
    const loadedDb = await initializeDBFromPostgres();
    if (!loadedDb) {
      return res.status(500).json({ success: false, error: 'Impossible de charger les données depuis Supabase via Prisma.' });
    }
    cachedDb = loadedDb;
    try {
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(loadedDb, null, 2), 'utf-8');
    } catch (_) {}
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
});`,
  `// Force sync from Supabase via Postgres API (Pull latest live data)
app.post('/api/supabase/sync-pull', async (req: any, res: any) => {
  try {
    const loadedDb = await initializeDBFromPostgres();
    if (!loadedDb) {
      return res.status(500).json({ success: false, error: 'Impossible de charger les données depuis Supabase via Postgres API.' });
    }
    cachedDb = loadedDb;
    try {
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(loadedDb, null, 2), 'utf-8');
    } catch (_) {}
    res.json({
      success: true,
      message: 'Dernières données chargées avec succès depuis Supabase via Postgres API.',
      timestamp: new Date().toISOString(),
      activeCompanyId: loadedDb.activeCompanyId,
      usersCount: loadedDb.users.length,
      companiesCount: Object.keys(loadedDb.companies).length
    });
  } catch (err: any) {
    console.error('Error syncing pull from Supabase via Postgres API:', err);
    res.status(500).json({ success: false, error: err.message || 'Échec de la récupération Supabase via Postgres API.' });
  }
});`
);

fs.writeFileSync('server.ts', code);
