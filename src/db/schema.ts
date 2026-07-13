import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp, doublePrecision, boolean, pgEnum, jsonb } from 'drizzle-orm/pg-core';

// Enums
export const roleEnum = pgEnum('user_role', ['ADMIN', 'ACCOUNTANT', 'VIEWER']);
export const journalEnum = pgEnum('journal_type', ['ACHAT', 'VENTE', 'BANQUE', 'CAISSE', 'OD']);
export const factureTypeEnum = pgEnum('facture_type', ['ACHAT', 'VENTE']);
export const paymentMethodEnum = pgEnum('payment_method', ['CASH', 'BANK', 'CREDIT']);
export const regimeEnum = pgEnum('regime_type', ['REEL', 'IFU']);
export const logActionEnum = pgEnum('log_action', ['CREATE', 'UPDATE', 'DELETE']);
export const logEntityTypeEnum = pgEnum('log_entity_type', ['FACTURE', 'ECRITURE']);

// 1. Users Table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID / Email fallback
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').notNull().default('VIEWER'), // Use text or roleEnum
  passwordHash: text('password_hash').notNull().default(''),
  googleEmail: text('google_email'),
  createdAt: text('created_at'),
});

// 2. Companies Table
export const companies = pgTable('companies', {
  id: text('id').primaryKey(), // We can use uuid or custom string ids
  nom: text('nom').notNull(),
  adresse: text('adresse').notNull(),
  wilaya: text('wilaya'),
  daira: text('daira'),
  commune: text('commune'),
  codesActivite: text('codes_activite'),
  nif: text('nif').notNull(),
  nis: text('nis').notNull(),
  rc: text('rc').notNull(),
  ai: text('ai').notNull(),
  exercice: text('exercice').notNull(),
  regime: text('regime').notNull().default('REEL'), // REEL or IFU
  ifuRate: doublePrecision('ifu_rate').notNull().default(0),
  googleAuthEnabled: boolean('google_auth_enabled').default(false),
  googleAuthAutoCreate: boolean('google_auth_auto_create').default(false),
  googleAuthDefaultRole: text('google_auth_default_role').default('VIEWER'),
  declarationsG50: text('declarations_g50'), // Store JSON string of G50 declarations
  declarationsG12: text('declarations_g12'), // Store JSON string of G12 declarations
});

// New table for global app configuration/settings
export const globalSettings = pgTable('global_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

// 3. Comptes Table (Chart of Accounts)
export const comptes = pgTable('comptes', {
  id: serial('id').primaryKey(),
  numero: text('numero').notNull(),
  libelle: text('libelle').notNull(),
  classe: integer('classe').notNull(),
  companyId: text('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
});

// 4. Ecritures Table (Journal Entries)
export const ecritures = pgTable('ecritures', {
  id: text('id').primaryKey(),
  date: text('date').notNull(),
  pieceRef: text('piece_ref').notNull(),
  libelle: text('libelle').notNull(),
  journal: text('journal').notNull(), // ACHAT, VENTE, BANQUE, etc.
  companyId: text('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 5. Ecriture Lignes Table
export const ecritureLignes = pgTable('ecriture_lignes', {
  id: serial('id').primaryKey(),
  ecritureId: text('ecriture_id').references(() => ecritures.id, { onDelete: 'cascade' }).notNull(),
  compteNumero: text('compte_numero').notNull(),
  debit: doublePrecision('debit').notNull().default(0),
  credit: doublePrecision('credit').notNull().default(0),
});

// 6. Factures Table (Invoices)
export const factures = pgTable('factures', {
  id: text('id').primaryKey(),
  numero: text('numero').notNull(),
  type: text('type').notNull(), // ACHAT or VENTE
  date: text('date').notNull(),
  tiersNom: text('tiers_nom').notNull(),
  tiersNIF: text('tiers_nif'),
  tiersNIS: text('tiers_nis'),
  tiersRC: text('tiers_rc'),
  tiersAI: text('tiers_ai'),
  paymentMethod: text('payment_method').notNull().default('CASH'),
  timbre: doublePrecision('timbre').notNull().default(0),
  totalHT: doublePrecision('total_ht').notNull().default(0),
  totalTVA: doublePrecision('total_tva').notNull().default(0),
  totalTTC: doublePrecision('total_ttc').notNull().default(0),
  isAccounted: boolean('is_accounted').notNull().default(false),
  journalEntryId: text('journal_entry_id'),
  paymentJournalEntryId: text('payment_journal_entry_id'),
  companyId: text('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 7. Facture Items Table
export const factureItems = pgTable('facture_items', {
  id: text('id').primaryKey(),
  factureId: text('facture_id').references(() => factures.id, { onDelete: 'cascade' }).notNull(),
  description: text('description').notNull(),
  quantity: doublePrecision('quantity').notNull().default(1),
  unitPrice: doublePrecision('unit_price').notNull().default(0),
  tvaRate: doublePrecision('tva_rate').notNull().default(0),
});

// 8. Audit Logs Table
export const auditLogs = pgTable('audit_logs', {
  id: text('id').primaryKey(),
  timestamp: text('timestamp').notNull(),
  userId: text('user_id').notNull(),
  userName: text('user_name').notNull(),
  companyId: text('company_id').notNull(),
  action: text('action').notNull(), // CREATE, UPDATE, DELETE
  entityType: text('entity_type').notNull(), // FACTURE, ECRITURE
  entityId: text('entity_id').notNull(),
  details: text('details').notNull(),
  previousState: jsonb('previous_state'),
  newState: jsonb('new_state'),
});

// Relationships
export const usersRelations = relations(users, ({}) => ({}));

export const companiesRelations = relations(companies, ({ many }) => ({
  comptes: many(comptes),
  ecritures: many(ecritures),
  factures: many(factures),
}));

export const comptesRelations = relations(comptes, ({ one }) => ({
  company: one(companies, {
    fields: [comptes.companyId],
    references: [companies.id],
  }),
}));

export const ecrituresRelations = relations(ecritures, ({ one, many }) => ({
  company: one(companies, {
    fields: [ecritures.companyId],
    references: [companies.id],
  }),
  lignes: many(ecritureLignes),
}));

export const ecritureLignesRelations = relations(ecritureLignes, ({ one }) => ({
  ecriture: one(ecritures, {
    fields: [ecritureLignes.ecritureId],
    references: [ecritures.id],
  }),
}));

export const facturesRelations = relations(factures, ({ one, many }) => ({
  company: one(companies, {
    fields: [factures.companyId],
    references: [companies.id],
  }),
  items: many(factureItems),
}));

export const factureItemsRelations = relations(factureItems, ({ one }) => ({
  facture: one(factures, {
    fields: [factureItems.factureId],
    references: [factures.id],
  }),
}));
