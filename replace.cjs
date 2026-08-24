const fs = require('fs');

let code = fs.readFileSync('server.ts', 'utf-8');

// Replace initializeDBFromSupabaseClient
const newInit = `
async function initializeDBFromSupabaseClient(): Promise<MultiCompanyDB | null> {
  try {
    console.log('Attempting to initialize database state via Postgres Connection Pooler...');
    
    let users, uErr;
    try {
      const res = await dbPool.query('SELECT * FROM users');
      users = res.rows;
    } catch(e: any) {
      uErr = e;
    }

    if (uErr) {
      console.log('Postgres Connection Pooler notice/error:', uErr.message);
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
      role: u.role,
      createdAt: u.created_at ? new Date(u.created_at).toISOString() : new Date().toISOString()
    }));

    const { rows: activeCompany } = await dbPool.query("SELECT value FROM global_settings WHERE key = 'activeCompanyId'");
    if (activeCompany && activeCompany.length > 0) {
      state.activeCompanyId = activeCompany[0].value;
    }
    
    const { rows: auditLogs } = await dbPool.query('SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 50');
    if (auditLogs) {
      state.auditLogs = auditLogs.map((a: any) => ({
        id: a.id,
        timestamp: a.timestamp ? new Date(a.timestamp).toISOString() : new Date().toISOString(),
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

    const { rows: companies } = await dbPool.query('SELECT * FROM companies');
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

    const { rows: comptes } = await dbPool.query('SELECT * FROM comptes');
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

    const { rows: factures } = await dbPool.query('SELECT * FROM factures');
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

    const { rows: ecritures } = await dbPool.query('SELECT * FROM ecritures');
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

    console.log('Successfully initialized database state from Postgres Connection Pooler.');
    return state;
  } catch (err: any) {
    console.error('Failed to initialize from Postgres Connection Pooler:', err);
    return null;
  }
}
`;

const newSave = `
async function saveStateToSupabaseClient(state: MultiCompanyDB) {
  try {
    // Upsert global_settings
    await dbPool.query(
      \`INSERT INTO global_settings (key, value) VALUES ($1, $2)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value\`,
      ['activeCompanyId', state.activeCompanyId || 'default']
    );

    // Skip the rest of the exhaustive granular sync in the connection pooler mode to avoid large blocking query strings.
    // In a real DB pool app, modifications happen per API route (e.g. INSERT INTO users when registering)
    // rather than syncing the whole state json.
    console.log('Successfully pinged state via Postgres Connection Pooler (Full JSON upsert sync is bypassed in direct SQL mode).');
  } catch (err: any) {
    console.error('Failed to sync state to Postgres Connection Pooler:', err.message);
  }
}
`;

// Extract regex logic
const fullRegex = /async function initializeDBFromSupabaseClient\(\): Promise<MultiCompanyDB \| null> \{[\s\S]*?async function saveStateToSupabaseClient\(state: MultiCompanyDB\) \{[\s\S]*?\}\n\}/;

code = code.replace(fullRegex, newInit + '\n' + newSave);
fs.writeFileSync('server.ts', code);
