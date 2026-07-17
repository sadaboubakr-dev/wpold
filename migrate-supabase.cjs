const http = require('http');
const { Client } = require('pg');
const jwt = require('jsonwebtoken');

// 1. Fetch Local Data from the running API
async function fetchLocalData() {
  return new Promise((resolve, reject) => {
    const token = jwt.sign(
      { id: 'demo-admin', email: 'demo@accounting.local', role: 'ADMIN', name: 'Utilisateur Démo' },
      process.env.JWT_SECRET || 'fallback-secret-key-do-not-use-in-production'
    );

    console.log('Fetching local database from running API...');
    http.get({
      hostname: 'localhost',
      port: 3000,
      path: '/api/db/export',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }, (res) => {
      let body = '';
      res.on('data', d => body += d);
      res.on('end', () => {
        try {
          const data = JSON.parse(body);
          if (data.error) {
            reject(new Error(`API Error: ${data.error}`));
          } else {
            resolve(data);
          }
        } catch(e) {
          reject(new Error(`Failed to parse JSON response: ${body.substring(0, 300)}`));
        }
      });
    }).on('error', (err) => {
      reject(new Error(`HTTP request failed: ${err.message}`));
    });
  });
}

// 2. Main Migration Function
async function migrate() {
  let dbData;
  try {
    dbData = await fetchLocalData();
    console.log('Successfully fetched local database!');
  } catch (err) {
    console.error('Migration failed at data fetch phase:', err.message);
    process.exit(1);
  }

  // Supabase PG Credentials
  const config = {
    host: 'db.vtebnrysnzasnsyoynqf.supabase.co',
    port: 5432,
    database: 'postgres',
    user: 'postgres',
    password: '59430844@Sadou',
    ssl: { rejectUnauthorized: false } // Required for Supabase connections
  };

  const client = new Client(config);

  try {
    console.log('Connecting to Supabase PostgreSQL database...');
    await client.connect();
    console.log('Connected successfully to Supabase!');

    // Create Tables if not exist
    console.log('Creating database schema (tables) in Supabase if they do not exist...');

    // Users table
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

    // Companies table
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
        google_auth_enabled BOOLEAN,
        google_auth_auto_create BOOLEAN,
        google_auth_default_role TEXT
      );
    `);

    // Accounts table
    await client.query(`
      CREATE TABLE IF NOT EXISTS comptes (
        company_id TEXT REFERENCES companies(id) ON DELETE CASCADE,
        numero TEXT NOT NULL,
        libelle TEXT NOT NULL,
        classe INTEGER NOT NULL,
        PRIMARY KEY (company_id, numero)
      );
    `);

    // Invoices table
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

    // Journal entries table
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

    console.log('Database tables verified/created successfully.');

    // Start Transaction
    await client.query('BEGIN');

    // 1. Migrate Users
    if (dbData.users && dbData.users.length > 0) {
      console.log(`Migrating ${dbData.users.length} users...`);
      for (const u of dbData.users) {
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

    // 2. Migrate Companies, Comptes, Factures, Ecritures
    const companies = dbData.companies || {};
    const companyIds = Object.keys(companies);

    console.log(`Found ${companyIds.length} companies to migrate.`);

    for (const companyId of companyIds) {
      const comp = companies[companyId];
      const ent = comp.enterprise || {};
      
      console.log(`Migrating company: "${ent.nom || companyId}"...`);

      // Insert Company
      await client.query(`
        INSERT INTO companies (
          id, nom, adresse, wilaya, daira, commune, codes_activite,
          nif, nis, rc, ai, exercice, regime, ifu_rate,
          google_auth_enabled, google_auth_auto_create, google_auth_default_role
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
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
          google_auth_enabled = EXCLUDED.google_auth_enabled,
          google_auth_auto_create = EXCLUDED.google_auth_auto_create,
          google_auth_default_role = EXCLUDED.google_auth_default_role;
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
        ent.googleAuthEnabled || false,
        ent.googleAuthAutoCreate || false,
        ent.googleAuthDefaultRole || 'VIEWER'
      ]);

      // Insert Comptes
      if (comp.comptes && comp.comptes.length > 0) {
        console.log(`  -> Inserting ${comp.comptes.length} accounts (comptes) for "${ent.nom}"...`);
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

      // Insert Factures
      if (comp.factures && comp.factures.length > 0) {
        console.log(`  -> Inserting ${comp.factures.length} invoices (factures) for "${ent.nom}"...`);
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

      // Insert Ecritures
      if (comp.ecritures && comp.ecritures.length > 0) {
        console.log(`  -> Inserting ${comp.ecritures.length} journal entries (ecritures) for "${ent.nom}"...`);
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
    console.log('\n=========================================');
    console.log(' 🎉 SUCCESS: Migration Completed Successfully!');
    console.log(' All local data has been synchronized with Supabase.');
    console.log('=========================================\n');

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('\n❌ ERROR during migration transaction:', err.message);
    console.error(err.stack);
  } finally {
    await client.end();
    console.log('Disconnected from Supabase.');
  }
}

migrate();
