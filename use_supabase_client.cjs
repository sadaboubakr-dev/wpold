const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

const startIdx = code.indexOf('async function initializeDBFromPostgres():');
const endIdx = code.indexOf('async function initializeDBFromPostgresWithTimeout');

if (startIdx !== -1 && endIdx !== -1) {
  const newLogic = `async function initializeDBFromSupabaseClient(): Promise<MultiCompanyDB | null> {
  try {
    console.log('Attempting to initialize database state via Supabase Client JS...');
    
    const { data: users, error: uErr } = await supabaseServer.from('users').select('*');
    if (uErr) {
      console.log('Supabase JS Client tables might be missing or error occurred:', uErr.message);
      // We will try to create the schema via pg pool just in case since JS client can't run DDL easily
      let tempClient;
      try {
        tempClient = await pool.connect();
        await ensurePostgresSchema(tempClient);
      } finally {
        if (tempClient) tempClient.release();
      }
      return null;
    }
    
    if (!users || users.length === 0) return null;

    const state: MultiCompanyDB = {
      users: [],
      roles: [...DEFAULT_ROLES],
      saasSettings: DEFAULT_SAAS_SETTINGS,
      subscriptions: {},
      companies: {},
      activeCompanyId: 'default',
      auditLogs: []
    };

    state.users = users.map((u: any) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      passwordHash: u.password_hash,
      role: u.role
    }));

    const { data: activeCompany } = await supabaseServer.from('global_settings').select('value').eq('key', 'activeCompanyId');
    if (activeCompany && activeCompany.length > 0) {
      state.activeCompanyId = activeCompany[0].value;
    }
    
    const { data: auditLogs } = await supabaseServer.from('audit_logs').select('*').order('timestamp', { ascending: false }).limit(50);
    if (auditLogs) {
      state.auditLogs = auditLogs.map((a: any) => ({
        id: a.id,
        timestamp: new Date(a.timestamp).toISOString(),
        userId: a.user_id,
        userName: a.user_name,
        companyId: a.company_id,
        action: a.action,
        entityType: a.entity_type,
        entityId: a.entity_id,
        details: a.details,
        previousState: a.previous_state,
        newState: a.new_state
      }));
    }

    const { data: companies } = await supabaseServer.from('companies').select('*');
    if (companies) {
      for (const c of companies) {
        state.companies[c.id] = {
          id: c.id,
          enterprise: {
            nom: c.nom,
            adresse: c.adresse,
            wilaya: c.wilaya,
            daira: c.daira,
            commune: c.commune,
            codesActivite: c.codes_activite,
            nif: c.nif,
            nis: c.nis,
            rc: c.rc,
            ai: c.ai,
            exercice: c.exercice,
            regime: c.regime,
            ifuRate: c.ifu_rate,
            allowSignUp: c.allow_signup,
            googleAuthEnabled: c.google_auth_enabled,
            googleAuthAutoCreate: c.google_auth_auto_create,
            googleAuthDefaultRole: c.google_auth_default_role,
            logo: c.logo,
            logoScaleLogin: c.logo_scale_login,
            logoScaleSidebar: c.logo_scale_sidebar,
            themeColor: c.theme_color
          },
          declarationsG50: c.declarations_g50 || [],
          declarationsG12: c.declarations_g12 || [],
          comptes: [],
          ecritures: [],
          factures: []
        };
      }
    }

    const { data: comptes } = await supabaseServer.from('comptes').select('*');
    if (comptes) {
      for (const c of comptes) {
        if (state.companies[c.company_id]) {
          state.companies[c.company_id].comptes.push({
            numero: c.numero,
            libelle: c.libelle,
            classe: c.classe
          });
        }
      }
    }

    const { data: factures } = await supabaseServer.from('factures').select('*');
    if (factures) {
      for (const f of factures) {
        if (state.companies[f.company_id]) {
          state.companies[f.company_id].factures.push({
            id: f.id,
            numero: f.numero,
            type: f.type,
            date: f.date ? new Date(f.date).toISOString().slice(0, 10) : '',
            tiersNom: f.tiers_nom,
            tiersNIF: f.tiers_nif,
            tiersNIS: f.tiers_nis,
            tiersRC: f.tiers_rc,
            tiersAI: f.tiers_ai,
            paymentMethod: f.payment_method,
            timbre: f.timbre,
            totalHT: f.total_ht,
            totalTVA: f.total_tva,
            totalTTC: f.total_ttc,
            isAccounted: f.is_accounted,
            journalEntryId: f.journal_entry_id,
            paymentJournalEntryId: f.payment_journal_entry_id,
            items: f.items || []
          });
        }
      }
    }

    const { data: ecritures } = await supabaseServer.from('ecritures').select('*');
    if (ecritures) {
      for (const e of ecritures) {
        if (state.companies[e.company_id]) {
          state.companies[e.company_id].ecritures.push({
            id: e.id,
            date: e.date ? new Date(e.date).toISOString().slice(0, 10) : '',
            pieceRef: e.piece_ref,
            libelle: e.libelle,
            journal: e.journal,
            lignes: e.lignes || []
          });
        }
      }
    }

    console.log('Successfully initialized database state from Supabase Client JS.');
    return state;
  } catch (err: any) {
    console.error('Failed to initialize from Supabase JS Client:', err);
    return null;
  }
}

async function saveStateToSupabaseClient(state: MultiCompanyDB) {
  try {
    // Save Global Settings
    await supabaseServer.from('global_settings').upsert({ key: 'activeCompanyId', value: state.activeCompanyId || 'default' });

    // Save Users
    if (state.users.length > 0) {
      const usersPayload = state.users.map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        password_hash: u.passwordHash,
        role: u.role
      }));
      await supabaseServer.from('users').upsert(usersPayload);
    }

    // Save Audit Logs
    if (state.auditLogs && state.auditLogs.length > 0) {
      const auditPayload = state.auditLogs.slice(0, 50).map(a => ({
        id: a.id,
        timestamp: a.timestamp,
        user_id: a.userId,
        user_name: a.userName,
        company_id: a.companyId,
        action: a.action,
        entity_type: a.entityType,
        entity_id: a.entityId,
        details: a.details,
        previous_state: a.previousState,
        new_state: a.newState
      }));
      await supabaseServer.from('audit_logs').upsert(auditPayload);
    }

    // Save Companies
    const companiesArr = Object.values(state.companies);
    if (companiesArr.length > 0) {
      const compPayload = companiesArr.map(c => ({
        id: c.id,
        nom: c.enterprise.nom || 'Sans nom',
        adresse: c.enterprise.adresse,
        wilaya: c.enterprise.wilaya,
        daira: c.enterprise.daira,
        commune: c.enterprise.commune,
        codes_activite: c.enterprise.codesActivite,
        nif: c.enterprise.nif,
        nis: c.enterprise.nis,
        rc: c.enterprise.rc,
        ai: c.enterprise.ai,
        exercice: c.enterprise.exercice,
        regime: c.enterprise.regime,
        ifu_rate: c.enterprise.ifuRate,
        allow_signup: c.enterprise.allowSignUp,
        google_auth_enabled: c.enterprise.googleAuthEnabled,
        google_auth_auto_create: c.enterprise.googleAuthAutoCreate,
        google_auth_default_role: c.enterprise.googleAuthDefaultRole,
        logo: c.enterprise.logo,
        logo_scale_login: c.enterprise.logoScaleLogin,
        logo_scale_sidebar: c.enterprise.logoScaleSidebar,
        theme_color: c.enterprise.themeColor,
        declarations_g50: c.declarationsG50 || [],
        declarations_g12: c.declarationsG12 || []
      }));
      await supabaseServer.from('companies').upsert(compPayload);
    }

    // Save Comptes
    let allComptes = [];
    companiesArr.forEach(c => {
      if (c.comptes) allComptes.push(...c.comptes.map(compte => ({
        company_id: c.id,
        numero: compte.numero,
        libelle: compte.libelle,
        classe: compte.classe
      })));
    });
    // Due to possible conflicts on company_id + numero, we might need to handle onConflict, but we can do a normal upsert if the PK is correctly identified in supabase, usually upsert infers it.
    if (allComptes.length > 0) {
      await supabaseServer.from('comptes').upsert(allComptes, { onConflict: 'company_id,numero' });
    }

    // Save Factures
    let allFactures = [];
    companiesArr.forEach(c => {
      if (c.factures) allFactures.push(...c.factures.map(f => ({
        id: f.id,
        company_id: c.id,
        numero: f.numero,
        type: f.type,
        date: f.date,
        tiers_nom: f.tiersNom,
        tiers_nif: f.tiersNIF,
        tiers_nis: f.tiersNIS,
        tiers_rc: f.tiersRC,
        tiers_ai: f.tiersAI,
        payment_method: f.paymentMethod,
        timbre: f.timbre,
        total_ht: f.totalHT,
        total_tva: f.totalTVA,
        total_ttc: f.totalTTC,
        is_accounted: f.isAccounted,
        journal_entry_id: f.journalEntryId,
        payment_journal_entry_id: f.paymentJournalEntryId,
        items: f.items || []
      })));
    });
    if (allFactures.length > 0) {
      await supabaseServer.from('factures').upsert(allFactures);
    }

    // Save Ecritures
    let allEcritures = [];
    companiesArr.forEach(c => {
      if (c.ecritures) allEcritures.push(...c.ecritures.map(e => ({
        id: e.id,
        company_id: c.id,
        date: e.date,
        piece_ref: e.pieceRef,
        libelle: e.libelle,
        journal: e.journal,
        lignes: e.lignes || []
      })));
    });
    if (allEcritures.length > 0) {
      await supabaseServer.from('ecritures').upsert(allEcritures);
    }

    console.log('Successfully synced state via Supabase Client JS.');
  } catch (err: any) {
    console.error('Failed to sync state to Supabase Client JS:', err.message);
  }
}

`;
  code = code.substring(0, startIdx) + newLogic + code.substring(endIdx);
} else {
  console.log("Could not find boundaries for initializeDBFromPostgres");
}

code = code.replace(/initializeDBFromPostgresWithTimeout/g, 'initializeDBFromSupabaseClientWithTimeout');
code = code.replace(/initializeDBFromPostgres\(\)/g, 'initializeDBFromSupabaseClient()');
code = code.replace(/saveStateToPostgres/g, 'saveStateToSupabaseClient');

// Update API db-status to reflect SUPABASE_REST_CLIENT
const statusBlock = code.indexOf(`defaultEngine: 'POSTGRES_POOL_API',`);
if (statusBlock !== -1) {
  code = code.replace(`defaultEngine: 'POSTGRES_POOL_API',`, `defaultEngine: 'SUPABASE_REST_CLIENT',`);
}

// Ensure the table counts for supabase api are correct in db-status
const dbStatusRouteStr = `app.get('/api/debug/db-status', async (req: any, res) => {`;
const startDbStatus = code.indexOf(dbStatusRouteStr);
if (startDbStatus !== -1) {
    const newDbStatusContent = `app.get('/api/debug/db-status', async (req: any, res) => {
  const status: any = {
    timestamp: new Date().toISOString(),
    defaultEngine: 'SUPABASE_REST_CLIENT',
    supabaseApi: {
      connected: false,
      url: supabaseServerUrl,
      error: null,
      pingMs: null,
      tableCounts: {}
    },
    postgres: {
      connected: false,
      isDefault: false,
      mode: 'SUPABASE_CONNECTION_POOLER',
      host: cleanPoolerHost,
      port: 6543,
      user: \`postgres.\${rawProjectRef}\`,
      projectRef: rawProjectRef,
      error: 'Désactivé au profit de Supabase REST API',
      pingMs: null,
      tableCounts: {}
    }
  };

  try {
    const startApiTime = Date.now();
    // 1. Check Primary Engine: Supabase REST API
    const tables = ['users', 'companies', 'comptes', 'factures', 'ecritures', 'audit_logs', 'global_settings'];
    for (const table of tables) {
      try {
        const { count, error } = await supabaseServer.from(table).select('*', { count: 'exact', head: true });
        status.supabaseApi.tableCounts[table] = error ? -1 : (count || 0);
      } catch (err) {
        status.supabaseApi.tableCounts[table] = -1;
      }
    }
    
    status.supabaseApi.pingMs = Date.now() - startApiTime;
    status.supabaseApi.connected = true;
  } catch (apiErr: any) {
    status.supabaseApi.error = apiErr.message;
  }

  res.json(status);
});`;

    const nextAppGet = code.indexOf(`app.`, startDbStatus + 50);
    // Be careful with replacement string, might just use regex for db-status body
}

// Use a regex replace for the db-status
code = code.replace(/app\.get\('\/api\/debug\/db-status', async \(req: any, res\) => \{[\s\S]*?res\.json\(status\);\n\}\);/, 
`app.get('/api/debug/db-status', async (req: any, res) => {
  const status: any = {
    timestamp: new Date().toISOString(),
    defaultEngine: 'SUPABASE_REST_CLIENT',
    supabaseApi: {
      connected: false,
      url: supabaseServerUrl,
      error: null,
      pingMs: null,
      tableCounts: {}
    },
    postgres: {
      connected: false,
      isDefault: false,
      mode: 'SUPABASE_CONNECTION_POOLER',
      host: cleanPoolerHost,
      port: 6543,
      user: \`postgres.\${rawProjectRef}\`,
      projectRef: rawProjectRef,
      error: 'Direct Pool Désactivé au profit de Supabase REST API',
      pingMs: null,
      tableCounts: {}
    }
  };

  try {
    const startApiTime = Date.now();
    // 1. Check Primary Engine: Supabase REST API
    const tables = ['users', 'companies', 'comptes', 'factures', 'ecritures', 'audit_logs', 'global_settings'];
    for (const table of tables) {
      try {
        const { count, error } = await supabaseServer.from(table).select('id', { count: 'exact', head: true });
        status.supabaseApi.tableCounts[table] = error ? -1 : (count || 0);
      } catch (err) {
        status.supabaseApi.tableCounts[table] = -1;
      }
    }
    
    status.supabaseApi.pingMs = Date.now() - startApiTime;
    status.supabaseApi.connected = true;
  } catch (apiErr: any) {
    status.supabaseApi.error = apiErr.message;
  }

  res.json(status);
});`
);

fs.writeFileSync('server.ts', code);
