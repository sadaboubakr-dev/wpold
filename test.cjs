var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// api/index.ts
var index_exports = {};
__export(index_exports, {
  default: () => handler
});
module.exports = __toCommonJS(index_exports);

// server.ts
var import_compression = __toESM(require("compression"), 1);
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_archiver = __toESM(require("archiver"), 1);
var import_bcryptjs = __toESM(require("bcryptjs"), 1);
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);
var import_multer = __toESM(require("multer"), 1);
var import_supabase_js = require("@supabase/supabase-js");
var import_cookie_parser = __toESM(require("cookie-parser"), 1);
var import_pg = __toESM(require("pg"), 1);

// src/defaultData.ts
var DEFAULT_COMPTES = [
  // Classe 1: Capitaux (Comptes de capitaux)
  { numero: "101", libelle: "Capital \xE9mis (Capital social)", classe: 1 },
  { numero: "103", libelle: "Primes li\xE9es au capital social", classe: 1 },
  { numero: "104", libelle: "\xC9carts d'\xE9valuation", classe: 1 },
  { numero: "105", libelle: "\xC9carts de r\xE9\xE9valuation", classe: 1 },
  { numero: "106", libelle: "R\xE9serves (L\xE9gale, statutaires, contractuelles)", classe: 1 },
  { numero: "108", libelle: "Compte de l'exploitant", classe: 1 },
  { numero: "110", libelle: "Report \xE0 nouveau (solde cr\xE9diteur)", classe: 1 },
  { numero: "119", libelle: "Report \xE0 nouveau (solde d\xE9biteur)", classe: 1 },
  { numero: "120", libelle: "R\xE9sultat de l'exercice (B\xE9n\xE9fice)", classe: 1 },
  { numero: "129", libelle: "R\xE9sultat de l'exercice (Perte)", classe: 1 },
  { numero: "131", libelle: "Subventions d'\xE9quipement / d'investissement", classe: 1 },
  { numero: "133", libelle: "Imp\xF4ts diff\xE9r\xE9s actifs", classe: 1 },
  { numero: "134", libelle: "Imp\xF4ts diff\xE9r\xE9s passifs", classe: 1 },
  { numero: "164", libelle: "Emprunts aupr\xE8s des \xE9tablissements de cr\xE9dit", classe: 1 },
  { numero: "168", libelle: "Autres emprunts et dettes assimil\xE9es", classe: 1 },
  // Classe 2: Immobilisations (Comptes d'immobilisations)
  { numero: "203", libelle: "Frais de recherche et d\xE9veloppement", classe: 2 },
  { numero: "204", libelle: "Logiciels informatiques et assimil\xE9s", classe: 2 },
  { numero: "205", libelle: "Concessions, brevets, licences, marques", classe: 2 },
  { numero: "207", libelle: "\xC9cart d'acquisition (Goodwill)", classe: 2 },
  { numero: "211", libelle: "Terrains", classe: 2 },
  { numero: "213", libelle: "Constructions / B\xE2timents", classe: 2 },
  { numero: "215", libelle: "Installations techniques, mat\xE9riel et outillage", classe: 2 },
  { numero: "218", libelle: "Mat\xE9riel de transport, de bureau et informatique", classe: 2 },
  { numero: "232", libelle: "Immobilisations corporelles en cours", classe: 2 },
  { numero: "238", libelle: "Avances et acomptes sur commandes d'immobilisations", classe: 2 },
  { numero: "261", libelle: "Titres de participation", classe: 2 },
  { numero: "272", libelle: "Pr\xEAts accord\xE9s", classe: 2 },
  { numero: "275", libelle: "D\xE9p\xF4ts et cautionnements vers\xE9s", classe: 2 },
  { numero: "280", libelle: "Amortissements des immobilisations incorporelles", classe: 2 },
  { numero: "281", libelle: "Amortissements des immobilisations corporelles", classe: 2 },
  { numero: "291", libelle: "Pertes de valeur des immobilisations corporelles", classe: 2 },
  // Classe 3: Stocks (Comptes de stocks et en-cours)
  { numero: "30", libelle: "Stocks de marchandises", classe: 3 },
  { numero: "31", libelle: "Mati\xE8res premi\xE8res et fournitures", classe: 3 },
  { numero: "32", libelle: "Autres approvisionnements (Mati\xE8res consommables, emballages)", classe: 3 },
  { numero: "33", libelle: "En-cours de production de biens", classe: 3 },
  { numero: "34", libelle: "En-cours de production de services", classe: 3 },
  { numero: "35", libelle: "Stocks de produits (Finis, interm\xE9diaires, sous-produits)", classe: 3 },
  { numero: "355", libelle: "Stocks de produits finis", classe: 3 },
  { numero: "380", libelle: "Achats de marchandises stock\xE9s", classe: 3 },
  { numero: "381", libelle: "Achats de mati\xE8res premi\xE8res stock\xE9s", classe: 3 },
  { numero: "390", libelle: "Pertes de valeur des stocks de marchandises", classe: 3 },
  // Classe 4: Comptes de Tiers
  { numero: "401", libelle: "Fournisseurs de stocks et services", classe: 4 },
  { numero: "404", libelle: "Fournisseurs d'immobilisations", classe: 4 },
  { numero: "408", libelle: "Fournisseurs - Factures non parvenues", classe: 4 },
  { numero: "409", libelle: "Fournisseurs d\xE9biteurs (Avances, acomptes, RRR \xE0 obtenir)", classe: 4 },
  { numero: "411", libelle: "Clients (ordinaires)", classe: 4 },
  { numero: "413", libelle: "Clients - Effets \xE0 recevoir", classe: 4 },
  { numero: "416", libelle: "Clients douteux ou litigieux", classe: 4 },
  { numero: "418", libelle: "Clients - Produits non encore factur\xE9s", classe: 4 },
  { numero: "419", libelle: "Clients cr\xE9diteurs (Avances re\xE7ues, RRR \xE0 accorder)", classe: 4 },
  { numero: "421", libelle: "Personnel - Salaires dus", classe: 4 },
  { numero: "425", libelle: "Personnel - Avances et acomptes consentis", classe: 4 },
  { numero: "431", libelle: "Organismes sociaux - S\xE9curit\xE9 Sociale (CNAS)", classe: 4 },
  { numero: "432", libelle: "Organismes sociaux - CACOBATPH / Mutuelle", classe: 4 },
  { numero: "441", libelle: "\xC9tat - Subventions \xE0 recevoir", classe: 4 },
  { numero: "442", libelle: "\xC9tat - Imp\xF4ts et taxes recouvrables sur des tiers", classe: 4 },
  { numero: "444", libelle: "\xC9tat - Imp\xF4t sur les b\xE9n\xE9fices (IBS ou IRG)", classe: 4 },
  { numero: "4455", libelle: "\xC9tat - TVA \xE0 d\xE9caisser", classe: 4 },
  { numero: "44562", libelle: "\xC9tat - TVA d\xE9ductible sur immobilisations", classe: 4 },
  { numero: "44566", libelle: "\xC9tat - TVA d\xE9ductible sur biens et services", classe: 4 },
  { numero: "4457", libelle: "\xC9tat - TVA collect\xE9e", classe: 4 },
  { numero: "4458", libelle: "\xC9tat - TVA \xE0 r\xE9gulariser / autres TVA", classe: 4 },
  { numero: "447", libelle: "\xC9tat - TAP (Taxe sur Activit\xE9 Professionnelle)", classe: 4 },
  { numero: "448", libelle: "\xC9tat - Autres imp\xF4ts, charges \xE0 payer / TAP \xE0 payer", classe: 4 },
  { numero: "455", libelle: "Associ\xE9s - Comptes courants", classe: 4 },
  { numero: "457", libelle: "Associ\xE9s - Dividendes \xE0 payer", classe: 4 },
  { numero: "467", libelle: "Autres cr\xE9diteurs ou d\xE9biteurs divers", classe: 4 },
  { numero: "486", libelle: "Charges constat\xE9es d'avance", classe: 4 },
  { numero: "487", libelle: "Produits constat\xE9s d'avance", classe: 4 },
  // Classe 5: Comptes Financiers
  { numero: "503", libelle: "Valeurs mobili\xE8res de placement (Actions)", classe: 5 },
  { numero: "506", libelle: "Valeurs mobili\xE8res de placement (Obligations)", classe: 5 },
  { numero: "512", libelle: "Banques (Comptes courants)", classe: 5 },
  { numero: "515", libelle: "CCP (Ch\xE8ques Postaux)", classe: 5 },
  { numero: "53", libelle: "Caisse", classe: 5 },
  { numero: "531", libelle: "Caisse centrale", classe: 5 },
  { numero: "54", libelle: "R\xE9gies d'avances et accr\xE9ditifs", classe: 5 },
  { numero: "585", libelle: "Virements de fonds (Virements internes)", classe: 5 },
  // Classe 6: Charges (Comptes de charges)
  { numero: "600", libelle: "Achats de marchandises vendues", classe: 6 },
  { numero: "601", libelle: "Achats de mati\xE8res premi\xE8res consomm\xE9es", classe: 6 },
  { numero: "602", libelle: "Achats de fournitures et autres approvisionnements consomm\xE9s", classe: 6 },
  { numero: "603", libelle: "Variations des stocks (Approvisionnements et marchandises)", classe: 6 },
  { numero: "604", libelle: "Achats d'\xE9tudes et prestations de services", classe: 6 },
  { numero: "605", libelle: "Achats d'\xE9lectricit\xE9, eau et gaz", classe: 6 },
  { numero: "607", libelle: "Achats d'\xE9quipements, fournitures de bureau non stock\xE9s", classe: 6 },
  { numero: "608", libelle: "Frais accessoires d'achats", classe: 6 },
  { numero: "609", libelle: "Rabais, remises et ristournes obtenus sur achats", classe: 6 },
  { numero: "611", libelle: "Sous-traitance g\xE9n\xE9rale", classe: 6 },
  { numero: "613", libelle: "Locations (Baux commerciaux, mat\xE9riel, etc.)", classe: 6 },
  { numero: "615", libelle: "Entretien, r\xE9parations et maintenance", classe: 6 },
  { numero: "616", libelle: "Primes d'assurances", classe: 6 },
  { numero: "618", libelle: "Divers services ext\xE9rieurs", classe: 6 },
  { numero: "621", libelle: "Personnel ext\xE9rieur \xE0 l'entreprise (Int\xE9rim, etc.)", classe: 6 },
  { numero: "622", libelle: "R\xE9mun\xE9rations d'interm\xE9diaires et honoraires", classe: 6 },
  { numero: "623", libelle: "Publicit\xE9, publications, relations publiques", classe: 6 },
  { numero: "624", libelle: "Transports de biens et transports collectifs du personnel", classe: 6 },
  { numero: "625", libelle: "D\xE9placements, missions et r\xE9ceptions", classe: 6 },
  { numero: "626", libelle: "Frais postaux et t\xE9l\xE9communications", classe: 6 },
  { numero: "627", libelle: "Services bancaires et assimil\xE9s (Frais et commissions)", classe: 6 },
  { numero: "628", libelle: "Cotisations et divers autres services ext\xE9rieurs", classe: 6 },
  { numero: "631", libelle: "R\xE9mun\xE9rations du personnel (Salaires de base)", classe: 6 },
  { numero: "635", libelle: "Cotisations aux organismes sociaux (CNAS - part patronale)", classe: 6 },
  { numero: "637", libelle: "Autres charges sociales et de personnel", classe: 6 },
  { numero: "641", libelle: "Imp\xF4ts directs et taxes assimil\xE9es (TAP, etc. hors IBS)", classe: 6 },
  { numero: "642", libelle: "Imp\xF4ts indirects", classe: 6 },
  { numero: "645", libelle: "Droits d'enregistrement et de timbre", classe: 6 },
  { numero: "656", libelle: "Pertes sur cr\xE9ances irr\xE9couvrables", classe: 6 },
  { numero: "658", libelle: "Charges diverses de gestion courante", classe: 6 },
  { numero: "661", libelle: "Charges d'int\xE9r\xEAts (Int\xE9r\xEAts d'emprunts)", classe: 6 },
  { numero: "665", libelle: "Pertes de change", classe: 6 },
  { numero: "681", libelle: "Dotations aux amortissements et provisions (DAP non courants)", classe: 6 },
  { numero: "685", libelle: "Dotations aux amortissements et provisions (actifs courants)", classe: 6 },
  { numero: "695", libelle: "Imp\xF4ts sur les b\xE9n\xE9fices (IBS de l'exercice)", classe: 6 },
  { numero: "698", libelle: "Autres imp\xF4ts sur les r\xE9sultats", classe: 6 },
  // Classe 7: Produits (Comptes de produits)
  { numero: "700", libelle: "Ventes de marchandises (revente en l'\xE9tat)", classe: 7 },
  { numero: "701", libelle: "Ventes de produits finis", classe: 7 },
  { numero: "703", libelle: "Ventes de produits r\xE9siduels et sous-produits", classe: 7 },
  { numero: "704", libelle: "Ventes de travaux et prestations de services", classe: 7 },
  { numero: "705", libelle: "\xC9tudes et prestations de services factur\xE9es", classe: 7 },
  { numero: "706", libelle: "Autres produits des activit\xE9s annexes", classe: 7 },
  { numero: "709", libelle: "Rabais, remises et ristournes accord\xE9s", classe: 7 },
  { numero: "723", libelle: "Variation des stocks de produits (En-cours et produits)", classe: 7 },
  { numero: "731", libelle: "Production immobilis\xE9e d'actifs incorporels", classe: 7 },
  { numero: "732", libelle: "Production immobilis\xE9e d'actifs corporels", classe: 7 },
  { numero: "741", libelle: "Subventions d'\xE9quilibre d'exploitation", classe: 7 },
  { numero: "748", libelle: "Autres subventions d'exploitation", classe: 7 },
  { numero: "756", libelle: "Gains sur cr\xE9ances irr\xE9couvrables r\xE9cup\xE9r\xE9es", classe: 7 },
  { numero: "758", libelle: "Produits divers de gestion courante", classe: 7 },
  { numero: "761", libelle: "Produits des participations", classe: 7 },
  { numero: "762", libelle: "Produits des autres immobilisations financi\xE8res (Int\xE9r\xEAts)", classe: 7 },
  { numero: "765", libelle: "Gains de change", classe: 7 },
  { numero: "767", libelle: "Revenus nets sur cessions de valeurs mobili\xE8res de placement", classe: 7 },
  { numero: "768", libelle: "Autres produits financiers", classe: 7 },
  { numero: "781", libelle: "Reprises sur amortissements et provisions (actifs non courants)", classe: 7 },
  { numero: "785", libelle: "Reprises sur amortissements et provisions (actifs courants)", classe: 7 }
];
var DEFAULT_ENTERPRISE = {
  nom: "Sarl El-Bahdja Import-Export",
  adresse: "12 Rue Didouche Mourad, Alger Centre, Alg\xE9rie",
  nif: "001516091000234",
  nis: "198816110009988",
  rc: "16/00-1234567B15",
  ai: "16010023445",
  exercice: "2026",
  regime: "REEL",
  ifuRate: 5,
  allowSignUp: true
};
var DEFAULT_FACTURES = [
  {
    id: "f-1",
    numero: "FACT-2026-001",
    type: "VENTE",
    date: "2026-06-15",
    tiersNom: "EURL Boumerdes Distribution",
    tiersNIF: "001213098765432",
    tiersNIS: "199513110001234",
    tiersRC: "35/00-9876543B15",
    tiersAI: "35010045678",
    items: [
      { id: "i-1", description: "Lot de t\xE9l\xE9phones mobiles", quantity: 50, unitPrice: 25e3, tvaRate: 19 },
      { id: "i-2", description: "Accessoires de protection (coques, vitres)", quantity: 100, unitPrice: 1200, tvaRate: 19 }
    ],
    paymentMethod: "BANK",
    timbre: 0,
    totalHT: 137e4,
    totalTVA: 260300,
    totalTTC: 1630300,
    isAccounted: true,
    journalEntryId: "ecr-f1"
  },
  {
    id: "f-2",
    numero: "FACT-2026-002",
    type: "ACHAT",
    date: "2026-06-10",
    tiersNom: "Grossiste Algiers Tech Spares",
    tiersNIF: "000516098112233",
    tiersNIS: "198516110005544",
    tiersRC: "16/00-5544332B15",
    tiersAI: "16010055443",
    items: [
      { id: "i-3", description: "Composants \xE9lectroniques divers", quantity: 200, unitPrice: 3500, tvaRate: 19 },
      { id: "i-4", description: "Frais de transport d'importation", quantity: 1, unitPrice: 45e3, tvaRate: 9 }
    ],
    paymentMethod: "BANK",
    timbre: 0,
    totalHT: 745e3,
    totalTVA: 137050,
    // 19% on 700000 + 9% on 45000 = 133000 + 4050 = 137050
    totalTTC: 882050,
    isAccounted: true,
    journalEntryId: "ecr-f2"
  },
  {
    id: "f-3",
    numero: "FACT-2026-003",
    type: "VENTE",
    date: "2026-06-22",
    tiersNom: "Client Comptant Alger",
    items: [
      { id: "i-5", description: "Mat\xE9riel informatique reconditionn\xE9", quantity: 5, unitPrice: 48e3, tvaRate: 19 }
    ],
    paymentMethod: "CASH",
    timbre: 2400,
    // 1% of 240000 = 2400 (which is within min 100 & max 10000)
    totalHT: 24e4,
    totalTVA: 45600,
    totalTTC: 288e3,
    // 288000 + 2400 timbre = 290400 TTC with timbre
    isAccounted: false
  }
];
var DEFAULT_ECRITURES = [
  // Capital investment
  {
    id: "ecr-0",
    date: "2026-01-01",
    pieceRef: "DEC-01",
    libelle: "Constitution du capital social",
    journal: "OD",
    lignes: [
      { compteNumero: "512", debit: 5e6, credit: 0 },
      { compteNumero: "101", debit: 0, credit: 5e6 }
    ]
  },
  // Invoiced transactions accounting
  {
    id: "ecr-f1",
    date: "2026-06-15",
    pieceRef: "FACT-2026-001",
    libelle: "Vente client Boumerdes Distribution",
    journal: "VENTE",
    lignes: [
      { compteNumero: "411", debit: 1630300, credit: 0 },
      { compteNumero: "700", debit: 0, credit: 137e4 },
      { compteNumero: "4457", debit: 0, credit: 260300 }
    ]
  },
  {
    id: "ecr-f2",
    date: "2026-06-10",
    pieceRef: "FACT-2026-002",
    libelle: "Achat grossiste Algiers Tech Spares",
    journal: "ACHAT",
    lignes: [
      { compteNumero: "600", debit: 7e5, credit: 0 },
      { compteNumero: "607", debit: 45e3, credit: 0 },
      { compteNumero: "44566", debit: 137050, credit: 0 },
      { compteNumero: "401", debit: 0, credit: 882050 }
    ]
  },
  // Other transactions (e.g., electricity bills, salaries)
  {
    id: "ecr-3",
    date: "2026-06-25",
    pieceRef: "CHQ-BEA-102",
    libelle: "Paiement facture d'\xE9lectricit\xE9 Sonelgaz",
    journal: "BANQUE",
    lignes: [
      { compteNumero: "605", debit: 35e3, credit: 0 },
      { compteNumero: "44566", debit: 6650, credit: 0 },
      // 19% TVA
      { compteNumero: "512", debit: 0, credit: 41650 }
    ]
  },
  {
    id: "ecr-4",
    date: "2026-06-28",
    pieceRef: "OD-SAL-06",
    libelle: "Salaires du personnel Juin 2026",
    journal: "OD",
    lignes: [
      { compteNumero: "631", debit: 45e4, credit: 0 },
      { compteNumero: "421", debit: 0, credit: 45e4 }
    ]
  }
];
var DEFAULT_SAAS_PLANS = [
  {
    id: "free",
    name: "Gratuit / D\xE9couverte",
    nameAr: "\u0645\u062C\u0627\u0646\u064A / \u062A\u062C\u0631\u064A\u0628\u064A",
    description: "Id\xE9al pour d\xE9couvrir l'application, tester les fonctionnalit\xE9s et les micro-entrepreneurs d\xE9butants.",
    priceMonthly: 0,
    priceYearly: 0,
    currency: "DZD",
    maxCompanies: 1,
    maxFacturesPerMonth: 20,
    maxUsers: 1,
    features: [
      "1 Soci\xE9t\xE9 / Dossier",
      "20 Factures par mois",
      "Plan Comptable SCF complet",
      "Journal des \xE9critures & Balance",
      "Sauvegarde cloud & locale"
    ],
    allowExportFEC: false,
    allowG50Export: false,
    allowBilanTCR: false,
    isPopular: false,
    isActive: true,
    badge: "Essai gratuit"
  },
  {
    id: "starter",
    name: "Starter PME",
    nameAr: "\u0633\u062A\u0627\u0631\u062A\u0631 \u0644\u0644\u0645\u0624\u0633\u0633\u0627\u062A \u0627\u0644\u0635\u063A\u064A\u0631\u0629",
    description: "Pour les petites entreprises, commerces et artisans recherchant simplicit\xE9 et automatisation.",
    priceMonthly: 3500,
    priceYearly: 35e3,
    currency: "DZD",
    maxCompanies: 3,
    maxFacturesPerMonth: 150,
    maxUsers: 3,
    features: [
      "Jusqu'\xE0 3 Soci\xE9t\xE9s",
      "150 Factures par mois",
      "D\xE9claration TVA G50 & IFU G12",
      "Grand Livre & Balance g\xE9n\xE9rale",
      "Exports PDF & Excel officiels",
      "Jusqu'\xE0 3 Utilisateurs (Comptable/Admin)"
    ],
    allowExportFEC: true,
    allowG50Export: true,
    allowBilanTCR: false,
    isPopular: false,
    isActive: true,
    badge: "PME & TPE"
  },
  {
    id: "pro",
    name: "Pro Cabinet & Entreprise",
    nameAr: "\u0627\u062D\u062A\u0631\u0627\u0641\u064A \u0644\u0644\u0634\u0631\u0643\u0627\u062A \u0648\u0627\u0644\u0645\u0643\u0627\u062A\u0628",
    description: "La formule la plus compl\xE8te pour les experts-comptables, cabinets et entreprises en pleine croissance.",
    priceMonthly: 8900,
    priceYearly: 89e3,
    currency: "DZD",
    maxCompanies: 20,
    maxFacturesPerMonth: -1,
    // Unlimited
    maxUsers: 10,
    features: [
      "Jusqu'\xE0 20 Soci\xE9t\xE9s distinctes",
      "Factures et \xE9critures illimit\xE9es",
      "Bilan comptable & TCR conforme SCF",
      "Fichier des \xC9critures Comptables (FEC)",
      "D\xE9clarations fiscales compl\xE8tes (G50/G12/DGI)",
      "Gestion avanc\xE9e des Tiers & Fournisseurs",
      "10 Utilisateurs & Gestion des r\xF4les",
      "Support technique prioritaire"
    ],
    allowExportFEC: true,
    allowG50Export: true,
    allowBilanTCR: true,
    isPopular: true,
    isActive: true,
    badge: "Le plus populaire"
  },
  {
    id: "enterprise",
    name: "Cabinet Illimit\xE9 / Groupe",
    nameAr: "\u063A\u064A\u0631 \u0645\u062D\u062F\u0648\u062F \u0644\u0644\u0645\u062C\u0645\u0639\u0627\u062A \u0648\u0645\u0643\u0627\u062A\u0628 \u0627\u0644\u0645\u062D\u0627\u0633\u0628\u0629",
    description: "Solution sur-mesure pour grands cabinets d'audit, fiduciaires et holdings multi-filiales.",
    priceMonthly: 19500,
    priceYearly: 195e3,
    currency: "DZD",
    maxCompanies: -1,
    // Unlimited
    maxFacturesPerMonth: -1,
    // Unlimited
    maxUsers: -1,
    // Unlimited
    features: [
      "Nombre de soci\xE9t\xE9s illimit\xE9",
      "Utilisateurs & Collaborateurs illimit\xE9s",
      "Toutes les fonctionnalit\xE9s SCF & Fiscales",
      "Pistes d'audit & Journal d'activit\xE9 complet",
      "Support VIP d\xE9di\xE9 7j/7 & Formation personnalis\xE9e",
      "Acc\xE8s prioritaire aux nouveaut\xE9s fiscales"
    ],
    allowExportFEC: true,
    allowG50Export: true,
    allowBilanTCR: true,
    isPopular: false,
    isActive: true,
    badge: "Sur-mesure"
  }
];
var DEFAULT_SAAS_SETTINGS = {
  platformName: "ComptaSCF SaaS Cloud",
  supportEmail: "contact@compta-algerie.dz",
  currency: "DZD",
  trialDays: 14,
  allowPublicRegistration: true,
  paymentInstructions: "Paiement par virement CCP / BaridiMob :\nRIP : 007 99999 0021345678 90\nCCP : 21345678 Cl\xE9 90\nEnvoyez votre re\xE7u par email \xE0 contact@compta-algerie.dz pour validation imm\xE9diate.",
  plans: DEFAULT_SAAS_PLANS,
  stripeEnabled: false,
  baridiMobEnabled: true,
  bankTransferEnabled: true
};
var DEFAULT_SUBSCRIPTION = {
  userId: "default",
  planId: "pro",
  planName: "Pro Cabinet & Entreprise",
  status: "ACTIVE",
  billingCycle: "YEARLY",
  startDate: "2026-01-01T00:00:00.000Z",
  expiresAt: "2027-01-01T00:00:00.000Z",
  autoRenew: true,
  monthlyFacturesCount: 4,
  paymentMethod: "BARIDIMOB",
  lastPaymentDate: "2026-01-01T00:00:00.000Z"
};

// server.ts
var { Pool } = import_pg.default;
var upload = (0, import_multer.default)({ storage: import_multer.default.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });
process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception caught:", err?.message || err);
});
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection caught:", reason);
});
var isRunningFromDist = typeof __filename !== "undefined" && (__filename.endsWith("server.cjs") || __filename.endsWith("server.js")) || typeof __dirname !== "undefined" && import_path.default.basename(__dirname) === "dist";
var isServerlessEnv = !!(process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NOW_REGION);
var isProduction = process.env.NODE_ENV === "production" || isRunningFromDist || isServerlessEnv;
if (isProduction) {
  process.env.NODE_ENV = "production";
}
var getAppRoot = () => {
  const cwd = process.cwd();
  if (import_fs.default.existsSync(import_path.default.join(cwd, "database.json")) || import_fs.default.existsSync(import_path.default.join(cwd, "dist"))) {
    return cwd;
  }
  if (typeof __dirname !== "undefined") {
    if (import_path.default.basename(__dirname) === "dist") {
      return import_path.default.join(__dirname, "..");
    }
    if (import_fs.default.existsSync(import_path.default.join(__dirname, "database.json"))) {
      return __dirname;
    }
    return import_path.default.join(__dirname, "..");
  }
  return cwd;
};
var APP_ROOT = getAppRoot();
var app = (0, import_express.default)();
var PORT = 3e3;
var JWT_SECRET = process.env.JWT_SECRET || "fallback-secret-key-do-not-use-in-production";
app.get("/sw.js", (req, res) => {
  res.setHeader("Content-Type", "application/javascript");
  res.send(`
    self.addEventListener('install', function(e) { self.skipWaiting(); });
    self.addEventListener('activate', function(e) {
      self.registration.unregister().then(function() { return self.clients.matchAll(); }).then(function(clients) { clients.forEach(client => client.navigate(client.url)) });
    });
  `);
});
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With");
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }
  next();
});
app.get(["/health", "/api/health", "/_health", "/api"], (req, res) => {
  res.json({ status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
});
app.use((0, import_compression.default)());
app.use(import_express.default.json({ limit: "50mb" }));
app.use((0, import_cookie_parser.default)());
var dbInitPromise = null;
app.use(async (req, res, next) => {
  if (!cachedDb && req.url.startsWith("/api") && !req.url.startsWith("/api/health")) {
    if (!dbInitPromise) {
      dbInitPromise = initializeDBFromJson();
    }
    try {
      await dbInitPromise;
    } catch (e) {
      console.error("Failed to await db init", e);
    }
  }
  next();
});
app.use((req, res, next) => {
  if (req.url && !req.url.startsWith("/api") && !req.url.startsWith("/assets") && !req.url.startsWith("/favicon") && !req.url.startsWith("/@")) {
    const isApiRoute = req.url.startsWith("/auth") || req.url.startsWith("/debug") || req.url.startsWith("/db") || req.url.startsWith("/companies") || req.url.startsWith("/users") || req.url.startsWith("/roles") || req.url.startsWith("/factures") || req.url.startsWith("/comptes") || req.url.startsWith("/ecritures") || req.url.startsWith("/declarations") || req.url.startsWith("/saas") || req.url.startsWith("/storage") || req.url.startsWith("/enterprise") || req.url.startsWith("/audit") || req.url.startsWith("/health");
    if (isApiRoute) {
      req.url = "/api" + req.url;
    }
  }
  next();
});
var pendingWrites = [];
var isDBInitialized = false;
var dbInitializationPromise = null;
var apiDebugLogs = [];
var MAX_DEBUG_LOGS = 150;
function addApiDebugLog(log) {
  apiDebugLogs.unshift(log);
  if (apiDebugLogs.length > MAX_DEBUG_LOGS) {
    apiDebugLogs.length = MAX_DEBUG_LOGS;
  }
}
app.use((req, res, next) => {
  if (req.url && (req.url.startsWith("/api") || req.url.startsWith("/health"))) {
    const startTime = Date.now();
    const originalEnd = res.end;
    res.end = function(...args) {
      try {
        const durationMs = Date.now() - startTime;
        const cleanUrl = req.originalUrl || req.url || "";
        if (!cleanUrl.includes("/api/debug/logs") && !cleanUrl.includes("/api/health") && !cleanUrl.includes("/health")) {
          const authHeader = req.headers ? req.headers["authorization"] : void 0;
          const userHint = req.user?.email || req.user?.name || (authHeader ? "Bearer Token" : "Public / Anonyme");
          const clientIp = req.headers && (req.headers["x-forwarded-for"] || req.headers["x-real-ip"]) || req.socket && req.socket.remoteAddress || "127.0.0.1";
          addApiDebugLog({
            id: "log-" + Date.now() + "-" + Math.random().toString(36).substring(2, 7),
            timestamp: (/* @__PURE__ */ new Date()).toISOString(),
            method: req.method || "GET",
            url: cleanUrl,
            statusCode: res.statusCode || 200,
            durationMs,
            ip: Array.isArray(clientIp) ? clientIp[0] : String(clientIp),
            user: userHint,
            error: res.statusCode >= 400 ? res.statusMessage || `HTTP ${res.statusCode}` : void 0
          });
        }
      } catch (logErr) {
      }
      return originalEnd.apply(res, args);
    };
  }
  next();
});
async function ensureDBInitialized() {
  if (isDBInitialized && cachedDb) {
    return cachedDb;
  }
  if (!dbInitializationPromise) {
    dbInitializationPromise = initializeDBFromJson().then((db) => {
      isDBInitialized = true;
      return db;
    }).catch((err) => {
      console.error("Failed to initialize database:", err);
      isDBInitialized = true;
      const fallback = createDefaultState();
      cachedDb = fallback;
      return fallback;
    });
  }
  return dbInitializationPromise;
}
app.use(async (req, res, next) => {
  if (req.url && (req.url.startsWith("/api") || req.url === "/api")) {
    if (req.url === "/api/health" || req.url === "/health") return next();
    try {
      await ensureDBInitialized();
    } catch (err) {
      console.error("Lazy DB Warmup error:", err);
    }
  }
  next();
});
app.use((req, res, next) => {
  const originalJson = res.json;
  const originalSend = res.send;
  res.json = function(body) {
    if (pendingWrites.length > 0) {
      const currentWrites = [...pendingWrites];
      pendingWrites = [];
      Promise.all(currentWrites).then(() => {
        originalJson.call(res, body);
      }).catch((err) => {
        console.error("Error awaiting pending database writes:", err);
        originalJson.call(res, body);
      });
    } else {
      originalJson.call(res, body);
    }
    return res;
  };
  res.send = function(body) {
    if (pendingWrites.length > 0) {
      const currentWrites = [...pendingWrites];
      pendingWrites = [];
      Promise.all(currentWrites).then(() => {
        originalSend.call(res, body);
      }).catch((err) => {
        console.error("Error awaiting pending database writes:", err);
        originalSend.call(res, body);
      });
    } else {
      originalSend.call(res, body);
    }
    return res;
  };
  next();
});
var INITIAL_DB_PATH = import_path.default.join(APP_ROOT, "database.json");
var isWorkspaceWritable = true;
try {
  const testFile = import_path.default.join(APP_ROOT, ".write-test");
  import_fs.default.writeFileSync(testFile, "test");
  import_fs.default.unlinkSync(testFile);
} catch (e) {
  isWorkspaceWritable = false;
}
var DB_FILE_PATH = isWorkspaceWritable ? INITIAL_DB_PATH : "/tmp/database.json";
var defaultAdminHash = import_bcryptjs.default.hashSync("admin123", 10);
var DEFAULT_ROLES = [
  { id: "SUPER_ADMIN", name: "Super Administrateur", description: "Acc\xE8s total \xE0 la plateforme", isSystem: true, permissions: ["*"] },
  { id: "ADMIN", name: "Administrateur", description: "Gestion compl\xE8te de l'entreprise", isSystem: true, permissions: ["MANAGE_COMPANY", "MANAGE_USERS", "MANAGE_ACCOUNTING"] },
  { id: "ACCOUNTANT", name: "Comptable", description: "Saisie comptable", isSystem: true, permissions: ["MANAGE_ACCOUNTING"] },
  { id: "VIEWER", name: "Lecteur", description: "Consultation uniquement", isSystem: true, permissions: ["VIEW_REPORTS"] }
];
var defaultAdmin = {
  id: "admin",
  name: "Super Admin",
  email: "admin@accounting.local",
  passwordHash: defaultAdminHash,
  role: "SUPER_ADMIN",
  createdAt: (/* @__PURE__ */ new Date()).toISOString()
};
var adminCompta = {
  id: "admin_compta",
  name: "Admin SCF",
  email: "admin@compta-algerie.dz",
  passwordHash: defaultAdminHash,
  role: "SUPER_ADMIN",
  createdAt: (/* @__PURE__ */ new Date()).toISOString()
};
var adminSadouHash = import_bcryptjs.default.hashSync("5943Sad", 10);
var adminSadou = {
  id: "0a8861c1-34df-460d-ba8c-a43140c349d3",
  name: "Sadou Aboubakr",
  email: "sadaboubakr@gmail.com",
  passwordHash: adminSadouHash,
  role: "SUPER_ADMIN",
  createdAt: (/* @__PURE__ */ new Date()).toISOString()
};
var adminSadou2 = {
  id: "user_sadou_direct",
  name: "Sadou Aboubakr",
  email: "sadou.aboubakr@gmail.com",
  passwordHash: adminSadouHash,
  role: "SUPER_ADMIN",
  createdAt: (/* @__PURE__ */ new Date()).toISOString()
};
var cachedDb = null;
var sseClients = /* @__PURE__ */ new Set();
function broadcastDbUpdate(state) {
  const data = JSON.stringify({
    event: "db_update",
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    activeCompanyId: state.activeCompanyId
  });
  sseClients.forEach((client) => {
    try {
      client.write(`data: ${data}

`);
    } catch (e) {
      sseClients.delete(client);
    }
  });
}
function createDefaultState() {
  return {
    activeCompanyId: "default",
    users: [defaultAdmin, adminCompta, adminSadou, adminSadou2],
    roles: DEFAULT_ROLES,
    saasSettings: DEFAULT_SAAS_SETTINGS,
    subscriptions: {
      "default": DEFAULT_SUBSCRIPTION
    },
    companies: {
      "default": {
        id: "default",
        enterprise: DEFAULT_ENTERPRISE,
        comptes: DEFAULT_COMPTES,
        ecritures: DEFAULT_ECRITURES,
        factures: DEFAULT_FACTURES
      }
    }
  };
}
var resolvedUrl = process.env.DIRECT_URL && !process.env.DIRECT_URL.includes("aws-0-") ? process.env.DIRECT_URL : process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("aws-0-") ? process.env.DATABASE_URL : process.env.SUPABASE_DB_HOST ? `postgres://${encodeURIComponent(process.env.SUPABASE_DB_USER || "postgres")}:${encodeURIComponent(process.env.SUPABASE_DB_PASSWORD || "59430844@Sadou")}@${process.env.SUPABASE_DB_HOST}:${process.env.SUPABASE_DB_PORT || "6543"}/${process.env.SUPABASE_DB_NAME || "postgres"}` : "postgres://postgres:59430844%40Sadou@db.vtebnrysnzasnsyoynqf.supabase.co:6543/postgres";
var PG_CONNECTION_STRING = resolvedUrl.replace(":5432/", ":6543/");
var pool = new Pool({
  connectionString: PG_CONNECTION_STRING,
  ssl: {
    rejectUnauthorized: false
  },
  // Adaptive pool sizing: serverless functions need smaller pools, persistent servers can hold more
  max: isServerlessEnv ? 3 : 15,
  min: isServerlessEnv ? 0 : 2,
  idleTimeoutMillis: isServerlessEnv ? 1e4 : 3e4,
  connectionTimeoutMillis: 8e3,
  allowExitOnIdle: isServerlessEnv
});
pool.on("error", (err) => {
  console.error("Unexpected error on idle PostgreSQL client:", err.message || err);
});
async function ensurePostgresSchema(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS global_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'VIEWER',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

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
      google_auth_enabled BOOLEAN DEFAULT FALSE,
      google_auth_auto_create BOOLEAN DEFAULT FALSE,
      google_auth_default_role TEXT DEFAULT 'VIEWER',
      logo TEXT,
      logo_scale_login NUMERIC DEFAULT 1,
      logo_scale_sidebar NUMERIC DEFAULT 1,
      theme_color TEXT DEFAULT 'GREEN',
      declarations_g50 JSONB DEFAULT '[]'::jsonb,
      declarations_g12 JSONB DEFAULT '[]'::jsonb
    );

    CREATE TABLE IF NOT EXISTS comptes (
      company_id TEXT REFERENCES companies(id) ON DELETE CASCADE,
      numero TEXT NOT NULL,
      libelle TEXT NOT NULL,
      classe INTEGER NOT NULL,
      PRIMARY KEY (company_id, numero)
    );

    CREATE TABLE IF NOT EXISTS factures (
      id TEXT PRIMARY KEY,
      company_id TEXT REFERENCES companies(id) ON DELETE CASCADE,
      numero TEXT NOT NULL,
      type TEXT NOT NULL,
      date DATE,
      tiers_nom TEXT,
      tiers_nif TEXT,
      tiers_nis TEXT,
      tiers_rc TEXT,
      tiers_ai TEXT,
      payment_method TEXT,
      timbre NUMERIC DEFAULT 0,
      total_ht NUMERIC DEFAULT 0,
      total_tva NUMERIC DEFAULT 0,
      total_ttc NUMERIC DEFAULT 0,
      is_accounted BOOLEAN DEFAULT TRUE,
      journal_entry_id TEXT,
      payment_journal_entry_id TEXT,
      items JSONB DEFAULT '[]'::jsonb
    );

    CREATE TABLE IF NOT EXISTS ecritures (
      id TEXT PRIMARY KEY,
      company_id TEXT REFERENCES companies(id) ON DELETE CASCADE,
      date DATE,
      piece_ref TEXT,
      libelle TEXT,
      journal TEXT,
      lignes JSONB DEFAULT '[]'::jsonb
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      timestamp TIMESTAMPTZ DEFAULT NOW(),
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
}
async function initializeDBFromPostgres() {
  let client = null;
  try {
    console.log("Attempting to initialize database state via Postgres Pool...");
    client = await pool.connect();
    const { rows: tableCheck } = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'users'
      );
    `);
    if (!tableCheck[0] || !tableCheck[0].exists) {
      console.log("Postgres public tables missing, creating schema...");
      await ensurePostgresSchema(client);
      return null;
    }
    const { rows: users } = await client.query("SELECT id, name, email, password_hash, role, created_at FROM users");
    if (users.length === 0) {
      console.log("No users found in Postgres, skipping init.");
      return null;
    }
    const state = {
      users: [],
      roles: [...DEFAULT_ROLES],
      saasSettings: DEFAULT_SAAS_SETTINGS,
      subscriptions: {},
      companies: {},
      activeCompanyId: "default",
      auditLogs: []
    };
    state.users = users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      passwordHash: u.password_hash,
      role: u.role,
      createdAt: u.created_at ? new Date(u.created_at).toISOString() : (/* @__PURE__ */ new Date()).toISOString()
    }));
    const { rows: settings } = await client.query("SELECT key, value FROM global_settings");
    for (const row of settings) {
      if (row.key === "activeCompanyId" && row.value) {
        state.activeCompanyId = row.value;
      } else if (row.key === "saasSettings" && row.value) {
        try {
          state.saasSettings = JSON.parse(row.value);
        } catch (_) {
        }
      } else if (row.key === "roles" && row.value) {
        try {
          state.roles = JSON.parse(row.value);
        } catch (_) {
        }
      } else if (row.key === "subscriptions" && row.value) {
        try {
          state.subscriptions = JSON.parse(row.value);
        } catch (_) {
        }
      }
    }
    try {
      const { rows: auditLogs } = await client.query("SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 100");
      state.auditLogs = auditLogs.map((a) => ({
        id: a.id,
        timestamp: a.timestamp ? new Date(a.timestamp).toISOString() : (/* @__PURE__ */ new Date()).toISOString(),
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
    } catch (_) {
    }
    const { rows: companies } = await client.query("SELECT * FROM companies");
    for (const c of companies) {
      state.companies[c.id] = {
        id: c.id,
        enterprise: {
          nom: c.nom || "",
          adresse: c.adresse || "",
          wilaya: c.wilaya || "",
          daira: c.daira || "",
          commune: c.commune || "",
          codesActivite: c.codes_activite || "",
          nif: c.nif || "",
          nis: c.nis || "",
          rc: c.rc || "",
          ai: c.ai || "",
          exercice: c.exercice || "2026",
          regime: c.regime || "reel",
          ifuRate: Number(c.ifu_rate) || 5,
          allowSignUp: c.allow_signup ?? true,
          googleAuthEnabled: c.google_auth_enabled ?? false,
          googleAuthAutoCreate: c.google_auth_auto_create ?? false,
          googleAuthDefaultRole: c.google_auth_default_role || "VIEWER",
          logo: c.logo || "",
          logoScaleLogin: Number(c.logo_scale_login) || 1,
          logoScaleSidebar: Number(c.logo_scale_sidebar) || 1,
          themeColor: c.theme_color || "GREEN"
        },
        declarationsG50: c.declarations_g50 || [],
        declarationsG12: c.declarations_g12 || [],
        comptes: [],
        ecritures: [],
        factures: []
      };
    }
    const { rows: comptes } = await client.query("SELECT company_id, numero, libelle, classe FROM comptes");
    for (const c of comptes) {
      if (state.companies[c.company_id]) {
        state.companies[c.company_id].comptes.push({
          numero: c.numero,
          libelle: c.libelle,
          classe: Number(c.classe)
        });
      }
    }
    const { rows: factures } = await client.query("SELECT * FROM factures");
    for (const f of factures) {
      if (state.companies[f.company_id]) {
        state.companies[f.company_id].factures.push({
          id: f.id,
          numero: f.numero,
          type: f.type,
          date: f.date ? new Date(f.date).toISOString().slice(0, 10) : "",
          tiersNom: f.tiers_nom || "",
          tiersNIF: f.tiers_nif || "",
          tiersNIS: f.tiers_nis || "",
          tiersRC: f.tiers_rc || "",
          tiersAI: f.tiers_ai || "",
          paymentMethod: f.payment_method || "VIREMENT",
          timbre: Number(f.timbre) || 0,
          totalHT: Number(f.total_ht) || 0,
          totalTVA: Number(f.total_tva) || 0,
          totalTTC: Number(f.total_ttc) || 0,
          isAccounted: f.is_accounted ?? true,
          journalEntryId: f.journal_entry_id || null,
          paymentJournalEntryId: f.payment_journal_entry_id || null,
          items: f.items || []
        });
      }
    }
    const { rows: ecritures } = await client.query("SELECT * FROM ecritures");
    for (const e of ecritures) {
      if (state.companies[e.company_id]) {
        state.companies[e.company_id].ecritures.push({
          id: e.id,
          date: e.date ? new Date(e.date).toISOString().slice(0, 10) : "",
          pieceRef: e.piece_ref || "",
          libelle: e.libelle || "",
          journal: e.journal || "OD",
          lignes: e.lignes || []
        });
      }
    }
    console.log(`Successfully initialized database state from PostgreSQL (${state.users.length} users, ${Object.keys(state.companies).length} companies).`);
    return state;
  } catch (err) {
    console.error("Failed to initialize from Postgres:", err.message || err);
    return null;
  } finally {
    if (client) {
      try {
        client.release();
      } catch (_) {
      }
    }
  }
}
async function saveStateToPostgres(state) {
  let client = null;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    await client.query(`
      INSERT INTO global_settings (key, value) VALUES 
        ('activeCompanyId', $1),
        ('saasSettings', $2),
        ('roles', $3),
        ('subscriptions', $4)
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
    `, [
      state.activeCompanyId || "default",
      JSON.stringify(state.saasSettings || DEFAULT_SAAS_SETTINGS),
      JSON.stringify(state.roles || DEFAULT_ROLES),
      JSON.stringify(state.subscriptions || {})
    ]);
    if (state.users && state.users.length > 0) {
      for (const u of state.users) {
        await client.query(`
          INSERT INTO users (id, name, email, password_hash, role, created_at)
          VALUES ($1, $2, $3, $4, $5, $6)
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            email = EXCLUDED.email,
            password_hash = EXCLUDED.password_hash,
            role = EXCLUDED.role;
        `, [
          u.id,
          u.name || "",
          u.email || "",
          u.passwordHash || "",
          u.role || "VIEWER",
          u.createdAt ? new Date(u.createdAt) : /* @__PURE__ */ new Date()
        ]);
      }
    }
    for (const compId of Object.keys(state.companies || {})) {
      const c = state.companies[compId];
      const ent = c.enterprise || {};
      await client.query(`
        INSERT INTO companies (
          id, nom, adresse, wilaya, daira, commune, codes_activite,
          nif, nis, rc, ai, exercice, regime, ifu_rate,
          allow_signup, google_auth_enabled, google_auth_auto_create, google_auth_default_role,
          logo, logo_scale_login, logo_scale_sidebar, theme_color,
          declarations_g50, declarations_g12
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12, $13, $14,
          $15, $16, $17, $18,
          $19, $20, $21, $22,
          $23, $24
        ) ON CONFLICT (id) DO UPDATE SET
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
          logo = EXCLUDED.logo,
          logo_scale_login = EXCLUDED.logo_scale_login,
          logo_scale_sidebar = EXCLUDED.logo_scale_sidebar,
          theme_color = EXCLUDED.theme_color,
          declarations_g50 = EXCLUDED.declarations_g50,
          declarations_g12 = EXCLUDED.declarations_g12;
      `, [
        c.id,
        ent.nom || "",
        ent.adresse || "",
        ent.wilaya || "",
        ent.daira || "",
        ent.commune || "",
        ent.codesActivite || "",
        ent.nif || "",
        ent.nis || "",
        ent.rc || "",
        ent.ai || "",
        ent.exercice || "2026",
        ent.regime || "reel",
        ent.ifuRate || 5,
        ent.allowSignUp ?? true,
        ent.googleAuthEnabled ?? false,
        ent.googleAuthAutoCreate ?? false,
        ent.googleAuthDefaultRole || "VIEWER",
        ent.logo || "",
        ent.logoScaleLogin || 1,
        ent.logoScaleSidebar || 1,
        ent.themeColor || "GREEN",
        JSON.stringify(c.declarationsG50 || []),
        JSON.stringify(c.declarationsG12 || [])
      ]);
      for (const comp of c.comptes || []) {
        await client.query(`
          INSERT INTO comptes (company_id, numero, libelle, classe)
          VALUES ($1, $2, $3, $4)
          ON CONFLICT (company_id, numero) DO UPDATE SET
            libelle = EXCLUDED.libelle,
            classe = EXCLUDED.classe;
        `, [c.id, comp.numero, comp.libelle, comp.classe]);
      }
      for (const f of c.factures || []) {
        await client.query(`
          INSERT INTO factures (
            id, company_id, numero, type, date,
            tiers_nom, tiers_nif, tiers_nis, tiers_rc, tiers_ai,
            payment_method, timbre, total_ht, total_tva, total_ttc,
            is_accounted, journal_entry_id, payment_journal_entry_id, items
          ) VALUES (
            $1, $2, $3, $4, $5,
            $6, $7, $8, $9, $10,
            $11, $12, $13, $14, $15,
            $16, $17, $18, $19
          ) ON CONFLICT (id) DO UPDATE SET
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
          c.id,
          f.numero,
          f.type,
          f.date ? new Date(f.date) : /* @__PURE__ */ new Date(),
          f.tiersNom || "",
          f.tiersNIF || "",
          f.tiersNIS || "",
          f.tiersRC || "",
          f.tiersAI || "",
          f.paymentMethod || "VIREMENT",
          f.timbre || 0,
          f.totalHT || 0,
          f.totalTVA || 0,
          f.totalTTC || 0,
          f.isAccounted ?? true,
          f.journalEntryId || null,
          f.paymentJournalEntryId || null,
          JSON.stringify(f.items || [])
        ]);
      }
      for (const e of c.ecritures || []) {
        await client.query(`
          INSERT INTO ecritures (
            id, company_id, date, piece_ref, libelle, journal, lignes
          ) VALUES ($1, $2, $3, $4, $5, $6, $7)
          ON CONFLICT (id) DO UPDATE SET
            date = EXCLUDED.date,
            piece_ref = EXCLUDED.piece_ref,
            libelle = EXCLUDED.libelle,
            journal = EXCLUDED.journal,
            lignes = EXCLUDED.lignes;
        `, [
          e.id,
          c.id,
          e.date ? new Date(e.date) : /* @__PURE__ */ new Date(),
          e.pieceRef || "",
          e.libelle || "",
          e.journal || "OD",
          JSON.stringify(e.lignes || [])
        ]);
      }
    }
    if (state.auditLogs && state.auditLogs.length > 0) {
      for (const a of state.auditLogs.slice(0, 100)) {
        await client.query(`
          INSERT INTO audit_logs (
            id, timestamp, user_id, user_name, company_id,
            action, entity_type, entity_id, details, previous_state, new_state
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
          ON CONFLICT (id) DO NOTHING;
        `, [
          a.id,
          a.timestamp ? new Date(a.timestamp) : /* @__PURE__ */ new Date(),
          a.userId || "system",
          a.userName || "Syst\xE8me",
          a.companyId || "default",
          a.action,
          a.entityType,
          a.entityId,
          a.details || "",
          a.previousState ? JSON.stringify(a.previousState) : null,
          a.newState ? JSON.stringify(a.newState) : null
        ]);
      }
    }
    await client.query("COMMIT");
    console.log("Successfully saved state directly to PostgreSQL.");
  } catch (err) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (_) {
      }
    }
    console.error("Failed to sync state to PostgreSQL:", err.message || err);
  } finally {
    if (client) {
      try {
        client.release();
      } catch (_) {
      }
    }
    try {
      import_fs.default.writeFileSync(DB_FILE_PATH, JSON.stringify(state, null, 2), "utf-8");
    } catch (_) {
    }
  }
}
async function initializeDBFromPostgresWithTimeout(timeoutMs = 6e3) {
  let timer;
  const timeoutPromise = new Promise((resolve) => {
    timer = setTimeout(() => {
      console.warn(`Postgres initialization timed out after ${timeoutMs}ms.`);
      resolve(null);
    }, timeoutMs);
  });
  try {
    const res = await Promise.race([initializeDBFromPostgres(), timeoutPromise]);
    clearTimeout(timer);
    return res;
  } catch (err) {
    clearTimeout(timer);
    return null;
  }
}
var DEFAULT_PROJECT_REF = "vtebnrysnzasnsyoynqf";
var rawProjectRef = process.env.SUPABASE_PROJECT_REF || (process.env.SUPABASE_URL ? process.env.SUPABASE_URL.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1] : null) || DEFAULT_PROJECT_REF;
var supabaseServerUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || `https://${rawProjectRef}.supabase.co`).replace(/\/+$/, "").trim();
var supabaseServerKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ0ZWJucnlzbnphc25zeW95bnFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQyNTY0MjIsImV4cCI6MjA5OTgzMjQyMn0.ZSCNWxNdwlTHuvSTiZcy9o31Tk7omp_82zZ1qGOFqyo").trim();
var supabaseServer = (0, import_supabase_js.createClient)(supabaseServerUrl, supabaseServerKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
});
async function fetchAllComptesFromSupabase() {
  let allComptes = [];
  let from = 0;
  const step = 1e3;
  while (true) {
    const { data, error } = await supabaseServer.from("comptes").select("*").range(from, from + step - 1);
    if (error || !data || data.length === 0) break;
    allComptes = allComptes.concat(data);
    if (data.length < step) break;
    from += step;
  }
  return allComptes;
}
async function initializeDBFromSupabaseClient() {
  try {
    console.log("Attempting to initialize database state via Server-Side Admin REST API Client...");
    const { data: users, error: uErr } = await supabaseServer.from("users").select("*");
    if (uErr) {
      console.log("Supabase Admin REST API notice/error:", uErr.message);
      return null;
    }
    if (!users || users.length === 0) return null;
    const state = {
      users: [],
      roles: [...DEFAULT_ROLES],
      saasSettings: DEFAULT_SAAS_SETTINGS,
      subscriptions: {},
      companies: {},
      activeCompanyId: "default",
      auditLogs: []
    };
    state.users = users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      passwordHash: u.password_hash,
      role: u.role,
      createdAt: u.created_at ? new Date(u.created_at).toISOString() : (/* @__PURE__ */ new Date()).toISOString()
    }));
    const { data: activeCompanyData } = await supabaseServer.from("global_settings").select("value").eq("key", "activeCompanyId").limit(1);
    if (activeCompanyData && activeCompanyData.length > 0) {
      state.activeCompanyId = activeCompanyData[0].value;
    }
    const { data: auditLogs } = await supabaseServer.from("audit_logs").select("*").order("timestamp", { ascending: false }).limit(50);
    if (auditLogs) {
      state.auditLogs = auditLogs.map((a) => ({
        id: a.id,
        timestamp: a.timestamp ? new Date(a.timestamp).toISOString() : (/* @__PURE__ */ new Date()).toISOString(),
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
    const { data: companies } = await supabaseServer.from("companies").select("*");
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
    const comptes = await fetchAllComptesFromSupabase();
    if (comptes && comptes.length > 0) {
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
    const { data: factures } = await supabaseServer.from("factures").select("*");
    if (factures) {
      for (const f of factures) {
        if (state.companies[f.company_id]) {
          state.companies[f.company_id].factures.push({
            id: f.id,
            numero: f.numero,
            type: f.type,
            date: f.date ? new Date(f.date).toISOString().slice(0, 10) : "",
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
    const { data: ecritures } = await supabaseServer.from("ecritures").select("*");
    if (ecritures) {
      for (const e of ecritures) {
        if (state.companies[e.company_id]) {
          state.companies[e.company_id].ecritures.push({
            id: e.id,
            date: e.date ? new Date(e.date).toISOString().slice(0, 10) : "",
            pieceRef: e.piece_ref,
            libelle: e.libelle,
            journal: e.journal,
            lignes: e.lignes || []
          });
        }
      }
    }
    console.log("Successfully initialized database state from Supabase Admin REST API.");
    return state;
  } catch (err) {
    console.error("Failed to initialize from Supabase Admin REST API:", err);
    return null;
  }
}
async function saveStateToSupabaseClient(state) {
  try {
    await supabaseServer.from("global_settings").upsert({
      key: "activeCompanyId",
      value: state.activeCompanyId || "default"
    });
    if (state.users && state.users.length > 0) {
      const userRows = state.users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        password_hash: u.passwordHash,
        role: u.role,
        created_at: u.createdAt ? new Date(u.createdAt) : /* @__PURE__ */ new Date()
      }));
      await supabaseServer.from("users").upsert(userRows);
    }
    const compRows = Object.keys(state.companies || {}).map((compId) => {
      const c = state.companies[compId];
      const ent = c.enterprise || {};
      return {
        id: c.id,
        nom: ent.nom || "",
        adresse: ent.adresse || "",
        wilaya: ent.wilaya || "",
        daira: ent.daira || "",
        commune: ent.commune || "",
        codes_activite: ent.codesActivite || "",
        nif: ent.nif || "",
        nis: ent.nis || "",
        rc: ent.rc || "",
        ai: ent.ai || "",
        exercice: ent.exercice || "",
        regime: ent.regime || "reel",
        ifu_rate: ent.ifuRate || 5,
        allow_signup: ent.allowSignUp ?? true,
        google_auth_enabled: ent.googleAuthEnabled ?? false,
        google_auth_auto_create: ent.googleAuthAutoCreate ?? false,
        google_auth_default_role: ent.googleAuthDefaultRole || "VIEWER",
        logo: ent.logo || "",
        logo_scale_login: ent.logoScaleLogin || 1,
        logo_scale_sidebar: ent.logoScaleSidebar || 1,
        theme_color: ent.themeColor || "emerald",
        declarations_g50: c.declarationsG50 || [],
        declarations_g12: c.declarationsG12 || []
      };
    });
    if (compRows.length > 0) {
      await supabaseServer.from("companies").upsert(compRows);
    }
    const factureRows = [];
    for (const compId of Object.keys(state.companies || {})) {
      const c = state.companies[compId];
      for (const f of c.factures || []) {
        factureRows.push({
          id: f.id,
          company_id: compId,
          numero: f.numero,
          type: f.type,
          date: f.date ? new Date(f.date) : /* @__PURE__ */ new Date(),
          tiers_nom: f.tiersNom || "",
          tiers_nif: f.tiersNIF || "",
          tiers_nis: f.tiersNIS || "",
          tiers_rc: f.tiersRC || "",
          tiers_ai: f.tiersAI || "",
          payment_method: f.paymentMethod || "VIREMENT",
          timbre: f.timbre || 0,
          total_ht: f.totalHT || 0,
          total_tva: f.totalTVA || 0,
          total_ttc: f.totalTTC || 0,
          is_accounted: f.isAccounted ?? true,
          journal_entry_id: f.journalEntryId || null,
          payment_journal_entry_id: f.paymentJournalEntryId || null,
          items: f.items || []
        });
      }
    }
    if (factureRows.length > 0) {
      await supabaseServer.from("factures").upsert(factureRows);
    }
    const ecritureRows = [];
    for (const compId of Object.keys(state.companies || {})) {
      const c = state.companies[compId];
      for (const e of c.ecritures || []) {
        ecritureRows.push({
          id: e.id,
          company_id: compId,
          date: e.date ? new Date(e.date) : /* @__PURE__ */ new Date(),
          piece_ref: e.pieceRef || "",
          libelle: e.libelle || "",
          journal: e.journal || "OD",
          lignes: e.lignes || []
        });
      }
    }
    if (ecritureRows.length > 0) {
      await supabaseServer.from("ecritures").upsert(ecritureRows);
    }
    try {
      import_fs.default.writeFileSync(DB_FILE_PATH, JSON.stringify(state, null, 2), "utf-8");
    } catch (_) {
    }
    console.log("Successfully saved state via Supabase Admin REST API Client.");
  } catch (err) {
    console.error("Failed to sync state to Supabase Admin REST API:", err.message);
    try {
      import_fs.default.writeFileSync(DB_FILE_PATH, JSON.stringify(state, null, 2), "utf-8");
    } catch (_) {
    }
  }
}
async function saveStateToJson(state) {
  try {
    await saveStateToPostgres(state);
  } catch (err) {
    console.error("saveStateToPostgres failed:", err.message || err);
  }
  try {
    await saveStateToSupabaseClient(state);
  } catch (_) {
  }
}
async function initializeDBFromSupabaseClientWithTimeout(timeoutMs = 6e3) {
  let timer;
  const timeoutPromise = new Promise((resolve) => {
    timer = setTimeout(() => {
      console.warn(`Supabase Admin REST API initialization timed out after ${timeoutMs}ms.`);
      resolve(null);
    }, timeoutMs);
  });
  try {
    const res = await Promise.race([initializeDBFromSupabaseClient(), timeoutPromise]);
    clearTimeout(timer);
    return res;
  } catch (err) {
    clearTimeout(timer);
    return null;
  }
}
async function initializeDBFromJson() {
  try {
    const dbFromPostgres = await initializeDBFromPostgresWithTimeout(6e3);
    if (dbFromPostgres && (dbFromPostgres.users?.length > 0 || Object.keys(dbFromPostgres.companies || {}).length > 0)) {
      cachedDb = dbFromPostgres;
      try {
        import_fs.default.writeFileSync(DB_FILE_PATH, JSON.stringify(dbFromPostgres, null, 2), "utf-8");
      } catch (_) {
      }
      return dbFromPostgres;
    }
  } catch (err) {
    console.warn("PostgreSQL initialization skipped/failed:", err.message || err);
  }
  try {
    const dbFromSupabase = await initializeDBFromSupabaseClientWithTimeout(5e3);
    if (dbFromSupabase && (dbFromSupabase.users?.length > 0 || Object.keys(dbFromSupabase.companies || {}).length > 0)) {
      cachedDb = dbFromSupabase;
      return dbFromSupabase;
    }
  } catch (err) {
    console.warn("Supabase REST initialization skipped/failed:", err.message || err);
  }
  console.log("Falling back to local disk backup cache...");
  if (import_fs.default.existsSync(DB_FILE_PATH)) {
    try {
      const raw = import_fs.default.readFileSync(DB_FILE_PATH, "utf-8");
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.users?.length > 0 || Object.keys(parsed.companies || {}).length > 0)) {
        console.log("Loaded database state from local cache backup.");
        cachedDb = parsed;
        return parsed;
      }
    } catch (_) {
    }
  }
  console.warn("Database servers unavailable, initializing default state.");
  const defState = createDefaultState();
  cachedDb = defState;
  return defState;
}
function readFullDB() {
  if (cachedDb) {
    return cachedDb;
  }
  const defState = createDefaultState();
  cachedDb = defState;
  return defState;
}
var writeTimeout = null;
var lastStateToSave = null;
var isWriting = false;
function writeFullDB(state) {
  cachedDb = state;
  broadcastDbUpdate(state);
  const isServerless = !!(process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);
  if (isServerless) {
    const writePromise = saveStateToJson(state).catch((err) => {
      console.error("Serverless save error:", err);
    });
    pendingWrites.push(writePromise);
    return;
  }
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
        console.error("DB Error:", err);
        console.error("Failed to save state:", err);
      } finally {
        isWriting = false;
        if (lastStateToSave) {
          writeFullDB(lastStateToSave);
        }
      }
    }
  }, 1500);
}
readFullDB();
function logAudit(fullDb, req, companyId, action, entityType, entityId, details, previousState, newState) {
  if (!fullDb.auditLogs) fullDb.auditLogs = [];
  const userName = req.user ? req.user.name : "Syst\xE8me";
  const userId = req.user ? req.user.id : "system";
  fullDb.auditLogs.unshift({
    id: "audit-" + Date.now() + "-" + Math.random().toString(36).substring(2, 9),
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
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
  if (fullDb.auditLogs.length > 1e3) fullDb.auditLogs = fullDb.auditLogs.slice(0, 1e3);
}
var authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Acc\xE8s refus\xE9. Token manquant." });
  if (token === "demo-token-12345") {
    req.user = {
      id: "demo-admin",
      email: "demo@accounting.local",
      role: "ADMIN",
      name: "Utilisateur D\xE9mo"
    };
    return next();
  }
  import_jsonwebtoken.default.verify(token, JWT_SECRET, (err, decodedUser) => {
    if (err) {
      try {
        const decoded = import_jsonwebtoken.default.decode(token);
        if (decoded && (decoded.iss?.includes("supabase") || decoded.role === "anon" || decoded.role === "authenticated" || decoded.aud === "authenticated")) {
          const email = decoded.email || decoded.user_metadata?.email || "supabase-user@example.com";
          const id = decoded.sub || decoded.id;
          const fullDb2 = readFullDB();
          let dbUser2 = fullDb2.users.find((u) => u.id === id || u.email === email);
          if (!dbUser2) {
            dbUser2 = {
              id,
              name: email.split("@")[0],
              email,
              passwordHash: "",
              role: "ADMIN",
              createdAt: (/* @__PURE__ */ new Date()).toISOString()
            };
            fullDb2.users.push(dbUser2);
            writeFullDB(fullDb2);
            console.log(`Auto-provisioned Supabase user in backend: ${email}`);
          }
          req.user = { id: dbUser2.id, email: dbUser2.email, role: dbUser2.role, name: dbUser2.name };
          return next();
        }
      } catch (decodeErr) {
        console.error("Error decoding Supabase token:", decodeErr);
      }
      return res.status(401).json({ error: "Session invalide ou expir\xE9e." });
    }
    const fullDb = readFullDB();
    const dbUser = fullDb.users.find((u) => u.id === decodedUser.id || u.email === decodedUser.email);
    if (dbUser) {
      if (false) {
        dbUser.role = "ADMIN";
        writeFullDB(fullDb);
      }
      req.user = { ...decodedUser, role: dbUser.role };
    } else {
      req.user = decodedUser;
    }
    next();
  });
};
var authenticateTokenQuery = (req, res, next) => {
  const token = req.query.token;
  if (!token) return res.status(401).json({ error: "Acc\xE8s refus\xE9. Token manquant." });
  if (token === "demo-token-12345") {
    req.user = {
      id: "demo-admin",
      email: "demo@accounting.local",
      role: "ADMIN",
      name: "Utilisateur D\xE9mo"
    };
    return next();
  }
  import_jsonwebtoken.default.verify(token, JWT_SECRET, (err, decodedUser) => {
    if (err) {
      try {
        const decoded = import_jsonwebtoken.default.decode(token);
        if (decoded && (decoded.iss?.includes("supabase") || decoded.role === "anon" || decoded.role === "authenticated" || decoded.aud === "authenticated")) {
          const email = decoded.email || decoded.user_metadata?.email || "supabase-user@example.com";
          const id = decoded.sub || decoded.id;
          const fullDb2 = readFullDB();
          let dbUser2 = fullDb2.users.find((u) => u.id === id || u.email === email);
          if (!dbUser2) {
            dbUser2 = {
              id,
              name: email.split("@")[0],
              email,
              passwordHash: "",
              role: "ADMIN",
              createdAt: (/* @__PURE__ */ new Date()).toISOString()
            };
            fullDb2.users.push(dbUser2);
            writeFullDB(fullDb2);
            console.log(`Auto-provisioned Supabase user in backend via query token: ${email}`);
          }
          req.user = { id: dbUser2.id, email: dbUser2.email, role: dbUser2.role, name: dbUser2.name };
          return next();
        }
      } catch (decodeErr) {
        console.error("Error decoding Supabase token:", decodeErr);
      }
      return res.status(401).json({ error: "Session invalide ou expir\xE9e." });
    }
    const fullDb = readFullDB();
    const dbUser = fullDb.users.find((u) => u.id === decodedUser.id || u.email === decodedUser.email);
    if (dbUser) {
      if (false) {
        dbUser.role = "ADMIN";
        writeFullDB(fullDb);
      }
      req.user = { ...decodedUser, role: dbUser.role };
    } else {
      req.user = decodedUser;
    }
    next();
  });
};
var isSuperAdminUser = (user) => {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN") return true;
  if (user.email === "sadou.aboubakr@gmail.com" || user.email === "sadaboubakr@gmail.com" || user.email === "admin@accounting.local" || user.email === "admin@compta-algerie.dz") {
    return true;
  }
  return false;
};
var authorizeRole = (roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role) && req.user.role !== "SUPER_ADMIN" && !isSuperAdminUser(req.user)) {
    return res.status(400).json({ error: "Autorisation refus\xE9e pour ce r\xF4le." });
  }
  next();
};
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});
app.get("/api/debug/logs", (req, res) => {
  res.json({
    success: true,
    total: apiDebugLogs.length,
    environment: {
      isServerless: !!(process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME),
      platform: process.env.VERCEL ? "Vercel Serverless" : process.env.NETLIFY ? "Netlify Functions" : process.env.K_SERVICE ? "Google Cloud Run" : "Node.js Container / Localhost",
      nodeVersion: process.version,
      hasSupabaseUrl: !!(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL),
      hasServiceRoleKey: !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY),
      hasJwtSecret: !!process.env.JWT_SECRET,
      dbFilePath: DB_FILE_PATH,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    },
    logs: apiDebugLogs
  });
});
app.delete("/api/debug/logs", (req, res) => {
  apiDebugLogs.length = 0;
  res.json({ success: true, message: "Logs de d\xE9bogage API r\xE9initialis\xE9s." });
});
app.get("/api/debug/db-status", async (req, res) => {
  const status = {
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    primaryEngine: "POSTGRESQL_DIRECT_TCP_SSL_POOL",
    postgres: {
      connected: false,
      protocol: "TCP / PostgreSQL Native Wire Protocol",
      ssl: true,
      connectionTarget: PG_CONNECTION_STRING.split("@")[1] ? PG_CONNECTION_STRING.split("@")[1].split("/")[0] : "db.vtebnrysnzasnsyoynqf.supabase.co:6543",
      poolMax: isServerlessEnv ? 3 : 15,
      pingMs: null,
      error: null,
      tableCounts: {}
    },
    supabaseApi: {
      connected: false,
      url: supabaseServerUrl,
      error: null,
      pingMs: null,
      authMode: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY ? "SERVICE_ROLE (Admin Full Bypass)" : process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY ? "ANON_KEY (Public/Client Key)" : "HARDCODED_DEFAULT_KEY",
      tableCounts: {}
    },
    environment: {
      isServerless: !!(process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME),
      platform: process.env.VERCEL ? "Vercel Serverless" : process.env.NETLIFY ? "Netlify Functions" : process.env.K_SERVICE ? "Google Cloud Run" : "Node.js Container / Localhost",
      hasDatabaseUrl: !!(process.env.DATABASE_URL || process.env.DIRECT_URL),
      hasSupabaseUrl: !!(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL),
      hasServiceRoleKey: !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY),
      hasAnonKey: !!(process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY),
      hasJwtSecret: !!process.env.JWT_SECRET,
      nodeVersion: process.version,
      dbFilePath: DB_FILE_PATH
    }
  };
  const tables = ["users", "companies", "comptes", "factures", "ecritures", "audit_logs", "global_settings"];
  let client = null;
  const startPgTime = Date.now();
  try {
    client = await pool.connect();
    for (const table of tables) {
      try {
        const { rows } = await client.query(`SELECT count(*)::int as count FROM ${table}`);
        status.postgres.tableCounts[table] = rows[0]?.count ?? 0;
      } catch (err) {
        status.postgres.tableCounts[table] = -1;
      }
    }
    status.postgres.connected = true;
    status.postgres.pingMs = Date.now() - startPgTime;
  } catch (pgErr) {
    status.postgres.connected = false;
    status.postgres.error = pgErr.message || "Postgres connection failed";
  } finally {
    if (client) {
      try {
        client.release();
      } catch (_) {
      }
    }
  }
  try {
    const startApiTime = Date.now();
    for (const table of tables) {
      try {
        const { count, error } = await supabaseServer.from(table).select("*", { count: "exact", head: true });
        if (error) {
          status.supabaseApi.tableCounts[table] = -1;
        } else {
          status.supabaseApi.tableCounts[table] = count ?? 0;
        }
      } catch (err) {
        status.supabaseApi.tableCounts[table] = -1;
      }
    }
    const allFailed = Object.values(status.supabaseApi.tableCounts).every((v) => v === -1);
    if (allFailed) {
      status.supabaseApi.connected = false;
      status.supabaseApi.error = "Supabase Admin REST API Client error: unable to reach endpoint.";
    } else {
      status.supabaseApi.connected = true;
    }
    status.supabaseApi.pingMs = Date.now() - startApiTime;
  } catch (apiErr) {
    status.supabaseApi.error = apiErr.message;
  }
  res.json(status);
});
app.post("/api/supabase/sync-push", async (req, res) => {
  try {
    const fullDb = readFullDB();
    await saveStateToSupabaseClient(fullDb);
    res.json({
      success: true,
      message: "Base de donn\xE9es synchronis\xE9e avec succ\xE8s vers Supabase via Admin REST API Client.",
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  } catch (err) {
    console.error("Error syncing push to Supabase:", err);
    res.status(500).json({ success: false, error: err.message || "\xC9chec de la synchronisation Supabase via Admin REST API." });
  }
});
app.post("/api/supabase/sync-pull", async (req, res) => {
  try {
    const loadedDb = await initializeDBFromSupabaseClient();
    if (!loadedDb) {
      return res.status(500).json({ success: false, error: "Impossible de charger les donn\xE9es depuis Supabase via Admin REST API Client." });
    }
    cachedDb = loadedDb;
    try {
      import_fs.default.writeFileSync(DB_FILE_PATH, JSON.stringify(loadedDb, null, 2), "utf-8");
    } catch (_) {
    }
    broadcastDbUpdate(loadedDb);
    res.json({
      success: true,
      message: "Derni\xE8res donn\xE9es charg\xE9es avec succ\xE8s depuis Supabase via Admin REST API Client.",
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      activeCompanyId: loadedDb.activeCompanyId,
      usersCount: loadedDb.users.length,
      companiesCount: Object.keys(loadedDb.companies).length
    });
  } catch (err) {
    console.error("Error syncing pull from Supabase:", err);
    res.status(500).json({ success: false, error: err.message || "\xC9chec de la r\xE9cup\xE9ration Supabase via Admin REST API." });
  }
});
var SUPABASE_STORAGE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "https://vtebnrysnzasnsyoynqf.supabase.co";
var SUPABASE_STORAGE_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ0ZWJucnlzbnphc25zeW95bnFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQyNTY0MjIsImV4cCI6MjA5OTgzMjQyMn0.ZSCNWxNdwlTHuvSTiZcy9o31Tk7omp_82zZ1qGOFqyo";
var supabaseStorageClient = null;
function getSupabaseStorage() {
  if (!supabaseStorageClient) {
    supabaseStorageClient = (0, import_supabase_js.createClient)(SUPABASE_STORAGE_URL, SUPABASE_STORAGE_KEY);
  }
  return supabaseStorageClient;
}
async function initDefaultStorageBuckets() {
  try {
    const supabase = getSupabaseStorage();
    const { data: buckets } = await supabase.storage.listBuckets();
    const existingNames = (buckets || []).map((b) => b.name);
    const defaults = ["documents", "factures", "attachments", "backups"];
    for (const name of defaults) {
      if (!existingNames.includes(name)) {
        await supabase.storage.createBucket(name, { public: true, fileSizeLimit: 52428800 });
      }
    }
  } catch (err) {
    console.warn("Could not auto-initialize default Supabase storage buckets:", err.message || err);
  }
}
initDefaultStorageBuckets().catch(() => {
});
app.get("/api/storage/status", async (req, res) => {
  try {
    const supabase = getSupabaseStorage();
    const { data: buckets, error } = await supabase.storage.listBuckets();
    if (error) {
      return res.status(500).json({ status: "error", url: SUPABASE_STORAGE_URL, error: error.message });
    }
    return res.json({
      status: "ok",
      url: SUPABASE_STORAGE_URL,
      bucketCount: buckets ? buckets.length : 0,
      buckets: buckets || []
    });
  } catch (err) {
    return res.status(500).json({ status: "error", url: SUPABASE_STORAGE_URL, error: err.message || err });
  }
});
app.get("/api/storage/buckets", async (req, res) => {
  try {
    const supabase = getSupabaseStorage();
    const { data: buckets, error } = await supabase.storage.listBuckets();
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.json({ buckets: buckets || [] });
  } catch (err) {
    return res.status(500).json({ error: err.message || err });
  }
});
app.post("/api/storage/buckets", async (req, res) => {
  try {
    const { name, public: isPublic = true } = req.body;
    if (!name) return res.status(400).json({ error: "Bucket name required" });
    const supabase = getSupabaseStorage();
    const { data, error } = await supabase.storage.createBucket(name, { public: isPublic, fileSizeLimit: 52428800 });
    if (error) return res.status(500).json({ error: error.message });
    return res.json({ success: true, bucket: data });
  } catch (err) {
    return res.status(500).json({ error: err.message || err });
  }
});
app.get("/api/storage/files", async (req, res) => {
  try {
    const bucket = req.query.bucket || "documents";
    const folderPath = req.query.path || "";
    const supabase = getSupabaseStorage();
    const { data, error } = await supabase.storage.from(bucket).list(folderPath, {
      limit: 100,
      offset: 0,
      sortBy: { column: "name", order: "asc" }
    });
    if (error) return res.status(500).json({ error: error.message });
    const files = (data || []).map((item) => {
      const fullPath = folderPath ? `${folderPath}/${item.name}` : item.name;
      const { data: pubData } = supabase.storage.from(bucket).getPublicUrl(fullPath);
      return {
        ...item,
        path: fullPath,
        publicUrl: pubData?.publicUrl || `${SUPABASE_STORAGE_URL}/storage/v1/object/public/${bucket}/${fullPath}`
      };
    });
    return res.json({ bucket, path: folderPath, files });
  } catch (err) {
    return res.status(500).json({ error: err.message || err });
  }
});
app.post("/api/storage/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Fichier manquant." });
    const bucket = req.body.bucket || "documents";
    const reqPath = req.body.path || `${Date.now()}_${req.file.originalname.replace(/\s+/g, "_")}`;
    const supabase = getSupabaseStorage();
    try {
      await supabase.storage.createBucket(bucket, { public: true, fileSizeLimit: 52428800 });
    } catch (_) {
    }
    const { data, error } = await supabase.storage.from(bucket).upload(reqPath, req.file.buffer, {
      contentType: req.file.mimetype || "application/octet-stream",
      upsert: true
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
      mimeType: req.file.mimetype
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || err });
  }
});
app.delete("/api/storage/files", async (req, res) => {
  try {
    const { bucket = "documents", path: filePath } = req.body;
    if (!filePath) return res.status(400).json({ error: "Chemin du fichier requis." });
    const supabase = getSupabaseStorage();
    const { data, error } = await supabase.storage.from(bucket).remove([filePath]);
    if (error) return res.status(500).json({ error: error.message });
    return res.json({ success: true, deleted: data });
  } catch (err) {
    return res.status(500).json({ error: err.message || err });
  }
});
app.get("/healthz", (req, res) => {
  res.status(200).send("OK");
});
app.get("/api/auth/signup-status", (req, res) => {
  try {
    const fullDb = readFullDB();
    const activeComp = fullDb.companies[fullDb.activeCompanyId] || Object.values(fullDb.companies)[0];
    const allowSignUp = activeComp?.enterprise?.allowSignUp !== false;
    const logo = activeComp?.enterprise?.logo;
    const logoScaleLogin = activeComp?.enterprise?.logoScaleLogin || 100;
    res.json({ allowSignUp, logo, logoScaleLogin });
  } catch (err) {
    res.json({ allowSignUp: true });
  }
});
app.post("/api/auth/register", (req, res) => {
  const fullDb = readFullDB();
  const activeComp = fullDb.companies[fullDb.activeCompanyId] || Object.values(fullDb.companies)[0];
  if (activeComp?.enterprise?.allowSignUp === false) {
    return res.status(403).json({ error: "Les inscriptions sont actuellement d\xE9sactiv\xE9es par l'administrateur." });
  }
  const { name, email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "Email et mot de passe requis." });
  const exist = fullDb.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (exist) return res.status(400).json({ error: "Un compte avec cet email existe d\xE9j\xE0." });
  const newUser = {
    id: "user_" + Date.now(),
    name: name || email.split("@")[0],
    email: email.toLowerCase(),
    passwordHash: import_bcryptjs.default.hashSync(password, 10),
    role: "ADMIN",
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  fullDb.users.push(newUser);
  if (!fullDb.subscriptions) fullDb.subscriptions = {};
  const settings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;
  const freePlan = settings.plans.find((p) => p.priceMonthly === 0) || settings.plans[0];
  fullDb.subscriptions[newUser.id] = {
    userId: newUser.id,
    planId: freePlan.id,
    planName: freePlan.name,
    status: "ACTIVE",
    billingCycle: "YEARLY",
    startDate: (/* @__PURE__ */ new Date()).toISOString(),
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1e3).toISOString(),
    // 1 year by default
    autoRenew: true,
    monthlyFacturesCount: 0,
    lastPaymentDate: (/* @__PURE__ */ new Date()).toISOString()
  };
  writeFullDB(fullDb);
  const token = import_jsonwebtoken.default.sign({ id: newUser.id, email: newUser.email, role: newUser.role, name: newUser.name }, JWT_SECRET, { expiresIn: "24h" });
  const { passwordHash, ...userWithoutPassword } = newUser;
  res.json({ success: true, token, user: userWithoutPassword });
});
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "Email et mot de passe requis." });
  const cleanEmail = email.trim().toLowerCase();
  const fullDb = readFullDB();
  const user = fullDb.users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (!user) return res.status(401).json({ error: "Identifiants incorrects." });
  const isMatch = import_bcryptjs.default.compareSync(password, user.passwordHash);
  if (!isMatch) return res.status(401).json({ error: "Identifiants incorrects." });
  let effectiveRole = user.role;
  if (isSuperAdminUser(user)) {
    effectiveRole = "SUPER_ADMIN";
  }
  const token = import_jsonwebtoken.default.sign({ id: user.id, email: user.email, role: effectiveRole, name: user.name }, JWT_SECRET, { expiresIn: "24h" });
  const { passwordHash, ...userWithoutPassword } = user;
  res.json({ success: true, token, user: { ...userWithoutPassword, role: effectiveRole } });
});
app.post("/api/auth/google", (req, res) => {
  res.status(501).json({ error: "L'authentification Google n'est pas activ\xE9e." });
});
app.post("/api/auth/link-google", authenticateToken, (req, res) => {
  res.status(501).json({ error: "L'association Google n'est pas activ\xE9e." });
});
app.post("/api/auth/unlink-google", authenticateToken, (req, res) => {
  res.status(501).json({ error: "La dissociation Google n'est pas activ\xE9e." });
});
app.get("/api/auth/me", authenticateToken, (req, res) => {
  const fullDb = readFullDB();
  const user = fullDb.users.find((u) => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: "Utilisateur non trouv\xE9." });
  }
  const { passwordHash, ...userWithoutPassword } = user;
  let effectiveRole = user.role;
  if (isSuperAdminUser(user)) {
    effectiveRole = "SUPER_ADMIN";
  }
  res.json({ success: true, user: { ...userWithoutPassword, role: effectiveRole } });
});
app.get("/api/roles", authenticateToken, (req, res) => {
  const fullDb = readFullDB();
  res.json({ success: true, roles: fullDb.roles || DEFAULT_ROLES });
});
app.post("/api/roles", authenticateToken, authorizeRole(["ADMIN"]), (req, res) => {
  const fullDb = readFullDB();
  if (!fullDb.roles) fullDb.roles = [...DEFAULT_ROLES];
  const { name, description, permissions } = req.body;
  if (!name || !permissions) return res.status(400).json({ error: "Champs requis manquants." });
  const newRole = {
    id: "ROLE_" + Date.now(),
    name,
    description: description || "",
    isSystem: false,
    permissions
  };
  fullDb.roles.push(newRole);
  writeFullDB(fullDb);
  res.json({ success: true, roles: fullDb.roles });
});
app.put("/api/roles/:id", authenticateToken, authorizeRole(["ADMIN"]), (req, res) => {
  const fullDb = readFullDB();
  const { id } = req.params;
  const { name, description, permissions } = req.body;
  if (!fullDb.roles) fullDb.roles = [...DEFAULT_ROLES];
  const roleIndex = fullDb.roles.findIndex((r) => r.id === id);
  if (roleIndex === -1) return res.status(404).json({ error: "R\xF4le non trouv\xE9." });
  if (fullDb.roles[roleIndex].isSystem) {
    return res.status(403).json({ error: "Impossible de modifier un r\xF4le syst\xE8me." });
  }
  fullDb.roles[roleIndex] = {
    ...fullDb.roles[roleIndex],
    name: name || fullDb.roles[roleIndex].name,
    description: description !== void 0 ? description : fullDb.roles[roleIndex].description,
    permissions: permissions || fullDb.roles[roleIndex].permissions
  };
  writeFullDB(fullDb);
  res.json({ success: true, roles: fullDb.roles });
});
app.delete("/api/roles/:id", authenticateToken, authorizeRole(["ADMIN"]), (req, res) => {
  const fullDb = readFullDB();
  const { id } = req.params;
  if (!fullDb.roles) fullDb.roles = [...DEFAULT_ROLES];
  const roleIndex = fullDb.roles.findIndex((r) => r.id === id);
  if (roleIndex === -1) return res.status(404).json({ error: "R\xF4le non trouv\xE9." });
  if (fullDb.roles[roleIndex].isSystem) {
    return res.status(403).json({ error: "Impossible de supprimer un r\xF4le syst\xE8me." });
  }
  const isUsed = fullDb.users.some((u) => u.role === id);
  if (isUsed) {
    return res.status(400).json({ error: "Ce r\xF4le est actuellement assign\xE9 \xE0 un ou plusieurs utilisateurs." });
  }
  fullDb.roles = fullDb.roles.filter((r) => r.id !== id);
  writeFullDB(fullDb);
  res.json({ success: true, roles: fullDb.roles });
});
app.post("/api/users", authenticateToken, authorizeRole(["ADMIN"]), (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !role) return res.status(400).json({ error: "Champs requis manquants." });
  if (role === "SUPER_ADMIN" && !isSuperAdminUser(req.user)) {
    return res.status(403).json({ error: "Seul un Super Administrateur peut cr\xE9er un compte SUPER_ADMIN." });
  }
  const fullDb = readFullDB();
  if (fullDb.users.find((u) => u.email === email)) {
    return res.status(400).json({ error: "Cet email est d\xE9j\xE0 utilis\xE9." });
  }
  const newUser = {
    id: "user-" + Date.now(),
    name,
    email,
    passwordHash: import_bcryptjs.default.hashSync(password, 10),
    role,
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    createdBy: req.user?.id
  };
  fullDb.users.push(newUser);
  if (!fullDb.subscriptions) fullDb.subscriptions = {};
  const settings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;
  const freePlan = settings.plans.find((p) => p.priceMonthly === 0) || settings.plans[0];
  fullDb.subscriptions[newUser.id] = {
    userId: newUser.id,
    planId: freePlan.id,
    planName: freePlan.name,
    status: "ACTIVE",
    billingCycle: "YEARLY",
    startDate: (/* @__PURE__ */ new Date()).toISOString(),
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1e3).toISOString(),
    autoRenew: true,
    monthlyFacturesCount: 0,
    lastPaymentDate: (/* @__PURE__ */ new Date()).toISOString()
  };
  if (req.user?.id) {
    Object.values(fullDb.companies).forEach((company) => {
      if (company.ownerId === req.user.id || company.authorizedUsers && company.authorizedUsers.includes(req.user.id)) {
        if (!company.authorizedUsers) company.authorizedUsers = [];
        if (!company.authorizedUsers.includes(newUser.id)) {
          company.authorizedUsers.push(newUser.id);
        }
      }
    });
  }
  writeFullDB(fullDb);
  const isSuperAdmin = isSuperAdminUser(req.user) || req.user?.role === "SUPER_ADMIN";
  const visibleUsers = isSuperAdmin ? fullDb.users : fullDb.users.filter((u) => u.createdBy === req.user?.id || u.id === req.user?.id);
  res.json({ success: true, user: { id: newUser.id, name, email, role, createdAt: newUser.createdAt }, users: visibleUsers.map((u) => {
    const { passwordHash: _, ...rest } = u;
    return rest;
  }) });
});
app.get("/api/users", authenticateToken, authorizeRole(["ADMIN"]), (req, res) => {
  const fullDb = readFullDB();
  const isSuperAdmin = isSuperAdminUser(req.user) || req.user?.role === "SUPER_ADMIN";
  const visibleUsers = isSuperAdmin ? fullDb.users : fullDb.users.filter((u) => u.createdBy === req.user?.id || u.id === req.user?.id);
  const usersList = visibleUsers.map((u) => {
    const { passwordHash, ...rest } = u;
    return rest;
  });
  res.json({ success: true, users: usersList });
});
app.put("/api/users/:id/role", authenticateToken, authorizeRole(["ADMIN"]), (req, res) => {
  const { id } = req.params;
  const { role } = req.body;
  if (!role) return res.status(400).json({ error: "Nouveau r\xF4le manquant." });
  const fullDb = readFullDB();
  if (role === "SUPER_ADMIN" && !isSuperAdminUser(req.user)) {
    return res.status(403).json({ error: "Seul un Super Administrateur peut assigner le r\xF4le SUPER_ADMIN." });
  }
  const userIndex = fullDb.users.findIndex((u) => u.id === id);
  if (userIndex === -1) return res.status(404).json({ error: "Utilisateur non trouv\xE9." });
  const targetUser = fullDb.users[userIndex];
  const isSuperAdmin = isSuperAdminUser(req.user) || req.user?.role === "SUPER_ADMIN";
  if (!isSuperAdmin && targetUser.createdBy !== req.user?.id) {
    return res.status(403).json({ error: "Vous ne pouvez modifier que les utilisateurs que vous avez cr\xE9\xE9s." });
  }
  fullDb.users[userIndex].role = role;
  writeFullDB(fullDb);
  const visibleUsers = isSuperAdmin ? fullDb.users : fullDb.users.filter((u) => u.createdBy === req.user?.id || u.id === req.user?.id);
  const usersList = visibleUsers.map((u) => {
    const { passwordHash, ...rest } = u;
    return rest;
  });
  res.json({ success: true, users: usersList });
});
app.delete("/api/users/:id", authenticateToken, authorizeRole(["ADMIN"]), (req, res) => {
  const { id } = req.params;
  const fullDb = readFullDB();
  if (fullDb.users.length <= 1) return res.status(400).json({ error: "Impossible de supprimer le seul utilisateur." });
  const targetUser = fullDb.users.find((u) => u.id === id);
  if (!targetUser) return res.status(404).json({ error: "Utilisateur non trouv\xE9." });
  const isSuperAdmin = isSuperAdminUser(req.user) || req.user?.role === "SUPER_ADMIN";
  if (!isSuperAdmin && targetUser.createdBy !== req.user?.id) {
    return res.status(403).json({ error: "Vous ne pouvez supprimer que les utilisateurs que vous avez cr\xE9\xE9s." });
  }
  fullDb.users = fullDb.users.filter((u) => u.id !== id);
  writeFullDB(fullDb);
  const visibleUsers = isSuperAdmin ? fullDb.users : fullDb.users.filter((u) => u.createdBy === req.user?.id || u.id === req.user?.id);
  const usersList = visibleUsers.map((u) => {
    const { passwordHash, ...rest } = u;
    return rest;
  });
  res.json({ success: true, users: usersList });
});
app.use("/api", (req, res, next) => {
  if (req.path === "/download-zip" || req.path === "/health" || req.path === "/debug/db-status" || req.path === "/cache/clear" || req.path === "/clear-cache" || req.path === "/saas/settings" || req.path.startsWith("/auth/")) {
    return next();
  }
  if (req.path === "/db/live") {
    return authenticateTokenQuery(req, res, next);
  }
  authenticateToken(req, res, (err) => {
    if (err) return next(err);
    if (req.method === "GET" || req.path === "/companies/select" || req.path === "/factures/scan" || req.path === "/saas/subscribe") return next();
    const userRole = req.user?.role;
    if (userRole === "ADMIN" || userRole === "SUPER_ADMIN" || isSuperAdminUser(req.user)) return next();
    if (userRole === "ACCOUNTANT") {
      if (req.path === "/enterprise" || req.path === "/companies" || req.path.startsWith("/companies/") || req.path === "/reset" || req.path === "/db/import" || req.path === "/db/import-json" || req.path.startsWith("/saas/")) {
        return res.status(400).json({ error: "Action r\xE9serv\xE9e aux administrateurs." });
      }
      return next();
    }
    return res.status(400).json({ error: "Acc\xE8s en lecture seule. Vous ne pouvez pas modifier les donn\xE9es." });
  });
});
app.get("/api/download-zip", (req, res) => {
  res.attachment("project.zip");
  const archive = (0, import_archiver.default)("zip", { zlib: { level: 9 } });
  archive.on("error", (err) => {
    res.status(500).send({ error: err.message });
  });
  archive.pipe(res);
  archive.glob("**/*", {
    cwd: APP_ROOT,
    ignore: ["node_modules/**", "dist/**", ".git/**"]
  });
  archive.finalize();
});
app.get("/api/db/live", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
  sseClients.add(res);
  const keepalive = setInterval(() => {
    try {
      res.write(": keepalive\n\n");
    } catch (e) {
    }
  }, 15e3);
  req.on("close", () => {
    clearInterval(keepalive);
    sseClients.delete(res);
  });
});
app.get(["/api/db", "/api/db/"], (req, res) => {
  try {
    const fullDb = readFullDB();
    const userId = req.user?.id;
    const isSuperAdmin = isSuperAdminUser(req.user);
    let userCompanies = Object.values(fullDb.companies || {}).filter(
      (c) => isSuperAdmin || c.ownerId === userId || c.authorizedUsers && c.authorizedUsers.includes(userId)
    );
    let activeId = fullDb.activeCompanyId;
    let active = userCompanies.find((c) => c.id === activeId);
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
      users: fullDb.users.filter((u) => isSuperAdmin || u.createdBy === userId || u.id === userId).map((u) => ({ id: u.id, email: u.email, name: u.name, role: u.role, createdAt: u.createdAt })),
      companiesList: userCompanies.map((c) => ({
        id: c.id,
        ownerId: c.ownerId,
        authorizedUsers: c.authorizedUsers || [],
        nom: c.enterprise?.nom || "Entreprise",
        nif: c.enterprise?.nif || "",
        regime: c.enterprise?.regime || "REEL",
        exercice: c.enterprise?.exercice || "2026"
      }))
    });
  } catch (err) {
    console.error("Error serving /api/db:", err);
    res.status(500).json({ error: "Erreur lors de la lecture de la base de donn\xE9es" });
  }
});
app.get("/api/saas/settings", (req, res) => {
  try {
    const fullDb = readFullDB();
    const settings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;
    res.json({ success: true, settings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/saas/settings", authenticateToken, (req, res) => {
  if (!isSuperAdminUser(req.user)) {
    return res.status(403).json({ error: "Acc\xE8s r\xE9serv\xE9 au Super Administrateur de la plateforme." });
  }
  try {
    const updatedSettings = req.body;
    if (!updatedSettings || !Array.isArray(updatedSettings.plans)) {
      return res.status(400).json({ error: "Donn\xE9es de configuration SaaS invalides." });
    }
    const fullDb = readFullDB();
    fullDb.saasSettings = updatedSettings;
    writeFullDB(fullDb);
    broadcastDbUpdate(fullDb);
    res.json({ success: true, settings: fullDb.saasSettings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.get("/api/saas/subscriptions", authenticateToken, (req, res) => {
  if (!isSuperAdminUser(req.user)) {
    return res.status(403).json({ error: "Acc\xE8s r\xE9serv\xE9 au Super Administrateur de la plateforme." });
  }
  try {
    const fullDb = readFullDB();
    const subs = fullDb.subscriptions || {};
    const list = (fullDb.users || []).map((user) => {
      if (subs[user.id]) return subs[user.id];
      return {
        userId: user.id,
        planId: "pro",
        planName: "Pro Cabinet & Entreprise",
        status: "ACTIVE",
        billingCycle: "YEARLY",
        startDate: "2026-01-01T00:00:00.000Z",
        expiresAt: "2027-01-01T00:00:00.000Z",
        autoRenew: true,
        monthlyFacturesCount: 0
      };
    });
    res.json({ success: true, subscriptions: list, users: fullDb.users || [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/saas/subscriptions/:userId", authenticateToken, (req, res) => {
  if (!isSuperAdminUser(req.user)) {
    return res.status(403).json({ error: "Acc\xE8s r\xE9serv\xE9 au Super Administrateur de la plateforme." });
  }
  try {
    const { userId } = req.params;
    const updatedSub = req.body;
    const fullDb = readFullDB();
    if (!fullDb.subscriptions) fullDb.subscriptions = {};
    fullDb.subscriptions[userId] = {
      ...updatedSub,
      userId
    };
    writeFullDB(fullDb);
    broadcastDbUpdate(fullDb);
    res.json({ success: true, subscription: fullDb.subscriptions[userId] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/saas/subscribe", authenticateToken, (req, res) => {
  try {
    const { planId, billingCycle } = req.body;
    const fullDb = readFullDB();
    const userId = req.user?.id || "system";
    const settings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;
    const targetPlan = settings.plans.find((p) => p.id === planId) || settings.plans[0];
    const days = billingCycle === "YEARLY" ? 365 : 30;
    const now = /* @__PURE__ */ new Date();
    const expiresAt = new Date(now.getTime() + days * 864e5);
    if (!fullDb.subscriptions) fullDb.subscriptions = {};
    const newSub = {
      userId,
      planId: targetPlan.id,
      planName: targetPlan.name,
      status: targetPlan.priceMonthly > 0 ? "PENDING" : "ACTIVE",
      billingCycle: billingCycle || "YEARLY",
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
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.all(["/api/cache/clear", "/api/clear-cache"], async (req, res) => {
  try {
    console.log("Clearing server cache and reloading state from persistent storage...");
    cachedDb = null;
    const freshDb = await initializeDBFromJson();
    cachedDb = freshDb;
    broadcastDbUpdate(freshDb);
    res.json({
      success: true,
      message: "Cache du serveur vid\xE9 et donn\xE9es recharg\xE9es avec succ\xE8s.",
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  } catch (error) {
    console.error("Error while clearing server cache:", error);
    res.status(500).json({ success: false, error: "Erreur lors du vidage du cache serveur: " + error.message });
  }
});
app.get("/api/db/export", (req, res) => {
  try {
    const fullDb = readFullDB();
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", `attachment; filename=scf_sauvegarde_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`);
    res.json(fullDb);
  } catch (error) {
    console.error("Erreur lors de l'export de la sauvegarde:", error);
    res.status(500).json({ error: "Erreur lors de l'export de la base de donn\xE9es." });
  }
});
app.post("/api/db/import", upload.single("file"), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Aucun fichier fourni." });
    }
    const rawData = req.file.buffer.toString("utf-8");
    const importedDb = JSON.parse(rawData);
    if (!importedDb || typeof importedDb !== "object") {
      return res.status(400).json({ error: "Format de fichier de sauvegarde invalide (non-objet)." });
    }
    if (!importedDb.companies || typeof importedDb.companies !== "object" || !importedDb.users || !Array.isArray(importedDb.users)) {
      return res.status(400).json({ error: "Fichier de sauvegarde invalide : structure manquante (entreprises ou utilisateurs)." });
    }
    writeFullDB(importedDb);
    res.json({ success: true, message: "La base de donn\xE9es a \xE9t\xE9 restaur\xE9e avec succ\xE8s." });
  } catch (error) {
    console.error("Erreur lors de l'import de la sauvegarde:", error);
    res.status(500).json({ error: "\xC9chec de la restauration de la sauvegarde : " + error.message });
  }
});
app.post("/api/db/import-json", (req, res) => {
  try {
    const { backupData } = req.body;
    if (!backupData) {
      return res.status(400).json({ error: "Donn\xE9es de sauvegarde manquantes." });
    }
    if (typeof backupData !== "object") {
      return res.status(400).json({ error: "Format de fichier de sauvegarde invalide (non-objet)." });
    }
    if (!backupData.companies || typeof backupData.companies !== "object" || !backupData.users || !Array.isArray(backupData.users)) {
      return res.status(400).json({ error: "Fichier de sauvegarde invalide : structure manquante (entreprises ou utilisateurs)." });
    }
    writeFullDB(backupData);
    res.json({ success: true, message: "La base de donn\xE9es a \xE9t\xE9 restaur\xE9e avec succ\xE8s." });
  } catch (error) {
    console.error("Erreur lors de la restauration JSON:", error);
    res.status(500).json({ error: "\xC9chec de la restauration de la sauvegarde : " + error.message });
  }
});
app.get("/api/enterprise", (req, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId || "default";
  const activeComp = fullDb.companies[activeId] || fullDb.companies["default"];
  if (activeComp) {
    res.json(activeComp.enterprise || DEFAULT_ENTERPRISE);
  } else {
    res.json(DEFAULT_ENTERPRISE);
  }
});
app.post("/api/enterprise", (req, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  if (fullDb.companies[activeId]) {
    fullDb.companies[activeId].enterprise = { ...fullDb.companies[activeId].enterprise, ...req.body };
    writeFullDB(fullDb);
    res.json({ success: true, enterprise: fullDb.companies[activeId].enterprise });
  } else {
    res.status(404).json({ error: "Soci\xE9t\xE9 active non trouv\xE9e." });
  }
});
app.post("/api/comptes", (req, res) => {
  const fullDb = readFullDB();
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: "Soci\xE9t\xE9 active non trouv\xE9e." });
  const newCompte = req.body;
  if (!newCompte.numero || !newCompte.libelle || !newCompte.classe) {
    return res.status(400).json({ error: "Champs obligatoires manquants." });
  }
  const existingIndex = active.comptes.findIndex((c) => c.numero === newCompte.numero);
  if (existingIndex > -1) {
    active.comptes[existingIndex] = newCompte;
  } else {
    active.comptes.push(newCompte);
  }
  active.comptes.sort((a, b) => a.numero.localeCompare(b.numero));
  writeFullDB(fullDb);
  res.json({ success: true, comptes: active.comptes });
});
app.delete("/api/comptes/:numero", (req, res) => {
  const fullDb = readFullDB();
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: "Soci\xE9t\xE9 active non trouv\xE9e." });
  const { numero } = req.params;
  const isUsed = active.ecritures.some((e) => e.lignes.some((l) => l.compteNumero === numero));
  if (isUsed) {
    return res.status(400).json({ error: "Ce compte ne peut pas \xEAtre supprim\xE9 car il est utilis\xE9 dans des \xE9critures." });
  }
  active.comptes = active.comptes.filter((c) => c.numero !== numero);
  writeFullDB(fullDb);
  res.json({ success: true, comptes: active.comptes });
});
app.post("/api/ecritures", (req, res) => {
  const fullDb = readFullDB();
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: "Soci\xE9t\xE9 active non trouv\xE9e." });
  const { date, pieceRef, libelle, journal, lignes } = req.body;
  if (!date || !libelle || !journal || !lignes || lignes.length < 2) {
    return res.status(400).json({ error: "Une \xE9criture n\xE9cessite au moins deux lignes et tous les en-t\xEAtes." });
  }
  const totalDebit = lignes.reduce((sum, l) => sum + (Number(l.debit) || 0), 0);
  const totalCredit = lignes.reduce((sum, l) => sum + (Number(l.credit) || 0), 0);
  if (Math.abs(totalDebit - totalCredit) > 0.01) {
    return res.status(400).json({ error: `L'\xE9criture n'est pas \xE9quilibr\xE9e (D\xE9bit: ${totalDebit}, Cr\xE9dit: ${totalCredit}).` });
  }
  const newEntry = {
    id: req.body.id || "ecr-" + Date.now(),
    date,
    pieceRef: pieceRef || "",
    libelle,
    journal,
    lignes: lignes.map((l) => ({
      compteNumero: l.compteNumero,
      debit: Number(l.debit) || 0,
      credit: Number(l.credit) || 0
    }))
  };
  const existingIndex = active.ecritures.findIndex((e) => e.id === newEntry.id);
  const action = existingIndex > -1 ? "UPDATE" : "CREATE";
  const previousState = existingIndex > -1 ? active.ecritures[existingIndex] : void 0;
  if (existingIndex > -1) {
    active.ecritures[existingIndex] = newEntry;
  } else {
    active.ecritures.push(newEntry);
  }
  active.ecritures.sort((a, b) => a.date.localeCompare(b.date));
  logAudit(fullDb, req, fullDb.activeCompanyId, action, "ECRITURE", newEntry.id, `\xC9criture ${newEntry.pieceRef}`, previousState, newEntry);
  writeFullDB(fullDb);
  res.json({ success: true, ecritures: active.ecritures });
});
app.delete("/api/ecritures/:id", (req, res) => {
  const fullDb = readFullDB();
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: "Soci\xE9t\xE9 active non trouv\xE9e." });
  const { id } = req.params;
  const previousState = active.ecritures.find((e) => e.id === id);
  active.ecritures = active.ecritures.filter((e) => e.id !== id);
  active.factures = active.factures.map((f) => {
    if (f.journalEntryId === id) {
      return { ...f, isAccounted: false, journalEntryId: void 0 };
    }
    return f;
  });
  if (previousState) {
    logAudit(fullDb, req, fullDb.activeCompanyId, "DELETE", "ECRITURE", id, `Suppression de l'\xE9criture ${previousState.pieceRef || id}`, previousState, void 0);
  }
  writeFullDB(fullDb);
  res.json({ success: true, ecritures: active.ecritures, factures: active.factures });
});
function generateEcritureLines(facture) {
  const lines = [];
  if (facture.type === "VENTE") {
    const ttc = facture.totalTTC;
    lines.push({
      compteNumero: "411",
      debit: ttc,
      credit: 0
    });
    lines.push({
      compteNumero: "700",
      debit: 0,
      credit: facture.totalHT
    });
    if (facture.totalTVA > 0) {
      lines.push({
        compteNumero: "4457",
        debit: 0,
        credit: facture.totalTVA
      });
    }
    if (facture.timbre > 0) {
      lines.push({
        compteNumero: "447",
        debit: 0,
        credit: facture.timbre
      });
    }
  } else {
    lines.push({
      compteNumero: "600",
      debit: facture.totalHT,
      credit: 0
    });
    if (facture.totalTVA > 0) {
      lines.push({
        compteNumero: "44566",
        debit: facture.totalTVA,
        credit: 0
      });
    }
    lines.push({
      compteNumero: "401",
      debit: 0,
      credit: facture.totalTTC
    });
  }
  return lines;
}
function generatePaymentEcriture(facture) {
  if (facture.paymentMethod === "CREDIT") return null;
  const journal = facture.paymentMethod === "CASH" ? "CAISSE" : "BANQUE";
  const isVente = facture.type === "VENTE";
  const labelPrefix = isVente ? "Encaissement" : "D\xE9caissement";
  const methodLabel = facture.paymentMethod === "CASH" ? "Esp\xE8ces" : "Banque";
  const libelle = `${labelPrefix} ${methodLabel} - Facture ${facture.numero} - ${facture.tiersNom} (Automatique)`;
  const accountPayableReceivable = isVente ? "411" : "401";
  const accountCashBank = facture.paymentMethod === "CASH" ? "53" : "512";
  const lines = [];
  if (isVente) {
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
    id: facture.paymentJournalEntryId || "pay-auto-" + Date.now(),
    date: facture.date,
    pieceRef: facture.numero,
    libelle,
    journal,
    lignes: lines
  };
}
app.post("/api/factures", (req, res) => {
  const fullDb = readFullDB();
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: "Soci\xE9t\xE9 active non trouv\xE9e." });
  const factureData = req.body;
  if (!factureData.numero || !factureData.type || !factureData.date || !factureData.tiersNom || !factureData.items || factureData.items.length === 0) {
    return res.status(400).json({ error: "Champs requis manquants pour la facture." });
  }
  const existingIndex = active.factures.findIndex((f) => f.id === factureData.id);
  if (factureData.isAccounted) {
    const journalType = factureData.type === "VENTE" ? "VENTE" : "ACHAT";
    if (!factureData.journalEntryId) {
      active.ecritures = active.ecritures.filter((e) => !(e.pieceRef === factureData.numero && e.journal === journalType));
      const entryId = "ecr-auto-" + Date.now();
      factureData.journalEntryId = entryId;
      const newEntry = {
        id: entryId,
        date: factureData.date,
        pieceRef: factureData.numero,
        libelle: `${factureData.type === "VENTE" ? "Vente" : "Achat"} - ${factureData.tiersNom} (Automatique)`,
        journal: journalType,
        lignes: generateEcritureLines(factureData)
      };
      active.ecritures.push(newEntry);
    } else {
      active.ecritures = active.ecritures.filter((e) => e.id === factureData.journalEntryId || !(e.pieceRef === factureData.numero && e.journal === journalType));
      const entryIndex = active.ecritures.findIndex((e) => e.id === factureData.journalEntryId);
      if (entryIndex > -1) {
        active.ecritures[entryIndex] = {
          ...active.ecritures[entryIndex],
          date: factureData.date,
          pieceRef: factureData.numero,
          libelle: `${factureData.type === "VENTE" ? "Vente" : "Achat"} - ${factureData.tiersNom} (Automatique)`,
          lignes: generateEcritureLines(factureData)
        };
      }
    }
    active.ecritures = active.ecritures.filter(
      (e) => factureData.paymentJournalEntryId && e.id === factureData.paymentJournalEntryId ? false : !(e.pieceRef === factureData.numero && (e.journal === "BANQUE" || e.journal === "CAISSE") && (e.libelle.includes("Encaissement") || e.libelle.includes("D\xE9caissement")) && e.libelle.includes("(Automatique)"))
    );
    if (factureData.paymentMethod !== "CREDIT") {
      const payEntryId = factureData.paymentJournalEntryId || "pay-auto-" + Date.now();
      factureData.paymentJournalEntryId = payEntryId;
      const payEntry = generatePaymentEcriture(factureData);
      if (payEntry) {
        payEntry.id = payEntryId;
        active.ecritures.push(payEntry);
      }
    } else {
      factureData.paymentJournalEntryId = void 0;
    }
    active.ecritures.sort((a, b) => a.date.localeCompare(b.date));
  } else {
    if (factureData.journalEntryId) {
      active.ecritures = active.ecritures.filter((e) => e.id !== factureData.journalEntryId);
      factureData.journalEntryId = void 0;
    }
    if (factureData.paymentJournalEntryId) {
      active.ecritures = active.ecritures.filter((e) => e.id !== factureData.paymentJournalEntryId);
      factureData.paymentJournalEntryId = void 0;
    }
    const journalType = factureData.type === "VENTE" ? "VENTE" : "ACHAT";
    active.ecritures = active.ecritures.filter((e) => !(e.pieceRef === factureData.numero && e.journal === journalType));
    active.ecritures = active.ecritures.filter((e) => !(e.pieceRef === factureData.numero && (e.journal === "BANQUE" || e.journal === "CAISSE") && (e.libelle.includes("Encaissement") || e.libelle.includes("D\xE9caissement")) && e.libelle.includes("(Automatique)")));
  }
  const action = existingIndex > -1 ? "UPDATE" : "CREATE";
  const previousState = existingIndex > -1 ? active.factures[existingIndex] : void 0;
  if (existingIndex > -1) {
    active.factures[existingIndex] = factureData;
  } else {
    active.factures.push(factureData);
  }
  logAudit(fullDb, req, fullDb.activeCompanyId, action, "FACTURE", factureData.id, `Facture ${factureData.numero} (${factureData.type})`, previousState, factureData);
  writeFullDB(fullDb);
  res.json({ success: true, factures: active.factures, ecritures: active.ecritures });
});
app.post("/api/factures/:id/comptabiliser", (req, res) => {
  const fullDb = readFullDB();
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: "Soci\xE9t\xE9 active non trouv\xE9e." });
  const { id } = req.params;
  const facture = active.factures.find((f) => f.id === id);
  if (!facture) {
    return res.status(404).json({ error: "Facture non trouv\xE9e." });
  }
  if (facture.isAccounted) {
    return res.status(400).json({ error: "Cette facture est d\xE9j\xE0 comptabilis\xE9e." });
  }
  const entryId = "ecr-auto-" + Date.now();
  const lines = generateEcritureLines(facture);
  const journalType = facture.type === "VENTE" ? "VENTE" : "ACHAT";
  active.ecritures = active.ecritures.filter((e) => !(e.pieceRef === facture.numero && e.journal === journalType));
  const newEntry = {
    id: entryId,
    date: facture.date,
    pieceRef: facture.numero,
    libelle: `${facture.type === "VENTE" ? "Vente" : "Achat"} - ${facture.tiersNom} (Automatique)`,
    journal: journalType,
    lignes: lines
  };
  active.ecritures.push(newEntry);
  facture.isAccounted = true;
  facture.journalEntryId = entryId;
  if (facture.paymentMethod !== "CREDIT") {
    active.ecritures = active.ecritures.filter((e) => !(e.pieceRef === facture.numero && (e.journal === "BANQUE" || e.journal === "CAISSE") && (e.libelle.includes("Encaissement") || e.libelle.includes("D\xE9caissement")) && e.libelle.includes("(Automatique)")));
    const payEntryId = "pay-auto-" + Date.now();
    facture.paymentJournalEntryId = payEntryId;
    const payEntry = generatePaymentEcriture(facture);
    if (payEntry) {
      payEntry.id = payEntryId;
      active.ecritures.push(payEntry);
    }
  } else {
    facture.paymentJournalEntryId = void 0;
  }
  active.ecritures.sort((a, b) => a.date.localeCompare(b.date));
  writeFullDB(fullDb);
  res.json({ success: true, factures: active.factures, ecritures: active.ecritures });
});
app.delete("/api/factures/:id", (req, res) => {
  const fullDb = readFullDB();
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: "Soci\xE9t\xE9 active non trouv\xE9e." });
  const { id } = req.params;
  const facture = active.factures.find((f) => f.id === id);
  if (facture) {
    if (facture.journalEntryId) {
      active.ecritures = active.ecritures.filter((e) => e.id !== facture.journalEntryId);
    }
    if (facture.paymentJournalEntryId) {
      active.ecritures = active.ecritures.filter((e) => e.id !== facture.paymentJournalEntryId);
    }
    const journalType = facture.type === "VENTE" ? "VENTE" : "ACHAT";
    active.ecritures = active.ecritures.filter((e) => !(e.pieceRef === facture.numero && e.journal === journalType));
    active.ecritures = active.ecritures.filter((e) => !(e.pieceRef === facture.numero && (e.journal === "BANQUE" || e.journal === "CAISSE") && (e.libelle.includes("Encaissement") || e.libelle.includes("D\xE9caissement")) && e.libelle.includes("(Automatique)")));
  }
  const previousState = active.factures.find((f) => f.id === id);
  active.factures = active.factures.filter((f) => f.id !== id);
  if (previousState) logAudit(fullDb, req, fullDb.activeCompanyId, "DELETE", "FACTURE", id, `Facture ${previousState.numero}`, previousState, void 0);
  writeFullDB(fullDb);
  res.json({ success: true, factures: active.factures, ecritures: active.ecritures });
});
app.post("/api/companies/select", (req, res) => {
  const fullDb = readFullDB();
  const { id } = req.body;
  if (!id || !fullDb.companies[id]) {
    return res.status(400).json({ error: "Soci\xE9t\xE9 non valide ou inexistante." });
  }
  const userId = req.user?.id;
  const isSuperAdmin = isSuperAdminUser(req.user);
  const company = fullDb.companies[id];
  if (!isSuperAdmin && company.ownerId !== userId && !(company.authorizedUsers || []).includes(userId)) {
    return res.status(403).json({ error: "Acc\xE8s non autoris\xE9 \xE0 cette soci\xE9t\xE9." });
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
    companiesList: Object.values(fullDb.companies).filter((c) => isSuperAdmin || c.ownerId === userId || c.authorizedUsers && c.authorizedUsers.includes(userId)).map((c) => ({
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
app.post("/api/companies", (req, res) => {
  const fullDb = readFullDB();
  const { nom, regime, copyAccountsFrom, copyAllFrom, nif, exercice, adresse, wilaya, daira, commune, codesActivite, nis, rc, ai } = req.body;
  if (!nom) {
    return res.status(400).json({ error: "Le nom de la soci\xE9t\xE9 est requis." });
  }
  const id = "comp-" + Date.now();
  let accounts = DEFAULT_COMPTES;
  if (copyAccountsFrom && fullDb.companies[copyAccountsFrom]) {
    accounts = JSON.parse(JSON.stringify(fullDb.companies[copyAccountsFrom].comptes));
  }
  let invoices = [];
  let journalEntries = [];
  if (copyAllFrom) {
    invoices = DEFAULT_FACTURES;
    journalEntries = DEFAULT_ECRITURES;
  }
  const newEnterprise = {
    nom,
    adresse: adresse || "Adresse \xE0 renseigner, Alg\xE9rie",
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
    ownerId: req.user?.id || "system",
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
    companiesList: Object.values(fullDb.companies).filter((c) => isSuperAdminUser(req.user) || c.ownerId === req.user?.id || c.authorizedUsers && c.authorizedUsers.includes(req.user?.id)).map((c) => ({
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
app.post("/api/companies/new-exercice", (req, res) => {
  const fullDb = readFullDB();
  const { sourceCompanyId, newExercice, carryOverBalances } = req.body;
  if (!sourceCompanyId || !fullDb.companies[sourceCompanyId]) {
    return res.status(404).json({ error: "Soci\xE9t\xE9 source non trouv\xE9e." });
  }
  if (!newExercice || !/^\d{4}$/.test(newExercice)) {
    return res.status(400).json({ error: "L'ann\xE9e d'exercice doit comporter 4 chiffres (ex: 2027)." });
  }
  const sourceCompany = fullDb.companies[sourceCompanyId];
  const duplicate = Object.values(fullDb.companies).find(
    (c) => c.enterprise.nom.toLowerCase() === sourceCompany.enterprise.nom.toLowerCase() && c.enterprise.exercice === newExercice
  );
  if (duplicate) {
    return res.status(400).json({ error: `L'exercice ${newExercice} existe d\xE9j\xE0 pour la soci\xE9t\xE9 "${sourceCompany.enterprise.nom}".` });
  }
  const id = "comp-" + Date.now();
  const newEnterprise = {
    ...sourceCompany.enterprise,
    exercice: newExercice
  };
  const accounts = JSON.parse(JSON.stringify(sourceCompany.comptes));
  const ecritures = [];
  if (carryOverBalances) {
    const balances = {};
    accounts.forEach((acc) => {
      const classNum = parseInt(acc.numero.charAt(0), 10);
      if (classNum >= 1 && classNum <= 5) {
        balances[acc.numero] = 0;
      }
    });
    sourceCompany.ecritures.forEach((ecr) => {
      ecr.lignes.forEach((lig) => {
        const classNum = parseInt(lig.compteNumero.charAt(0), 10);
        if (classNum >= 1 && classNum <= 5) {
          if (balances[lig.compteNumero] === void 0) {
            balances[lig.compteNumero] = 0;
          }
          balances[lig.compteNumero] += lig.debit - lig.credit;
        }
      });
    });
    const lines = [];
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
        id: "ecr-" + Date.now() + "-ran",
        date: `${newExercice}-01-01`,
        pieceRef: `RAN-${newExercice}`,
        libelle: `Bilan d'ouverture / Report \xE0 nouveau ${newExercice}`,
        journal: "OD",
        lignes: lines
      });
    }
  }
  fullDb.companies[id] = {
    id,
    ownerId: req.user?.id || "system",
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
    companiesList: Object.values(fullDb.companies).filter((c) => isSuperAdminUser(req.user) || c.ownerId === req.user?.id || c.authorizedUsers && c.authorizedUsers.includes(req.user?.id)).map((c) => ({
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
app.delete("/api/companies/:id", (req, res) => {
  const fullDb = readFullDB();
  const { id } = req.params;
  if (!fullDb.companies[id]) {
    return res.status(404).json({ error: "Soci\xE9t\xE9 non trouv\xE9e." });
  }
  const keys = Object.keys(fullDb.companies);
  if (keys.length <= 1) {
    return res.status(400).json({ error: "Impossible de supprimer la seule soci\xE9t\xE9 de la base." });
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
    companiesList: Object.values(fullDb.companies).filter((c) => isSuperAdminUser(req.user) || c.ownerId === req.user?.id || c.authorizedUsers && c.authorizedUsers.includes(req.user?.id)).map((c) => ({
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
app.get("/api/declarations-g12", (req, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  const company = fullDb.companies[activeId];
  if (!company) return res.json([]);
  res.json(company.declarationsG12 || []);
});
app.post("/api/declarations-g12", (req, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  if (!fullDb.companies[activeId]) return res.json({ success: false });
  if (!fullDb.companies[activeId].declarationsG12) {
    fullDb.companies[activeId].declarationsG12 = [];
  }
  const newDec = { ...req.body, id: Date.now().toString(), dateDeclaration: (/* @__PURE__ */ new Date()).toISOString() };
  fullDb.companies[activeId].declarationsG12.push(newDec);
  writeFullDB(fullDb);
  res.json({ success: true, id: newDec.id, declaration: newDec });
});
function normalizeG50Month(dec) {
  if (!dec) return "";
  if (typeof dec.month === "string" && dec.month.includes("-")) {
    return dec.month;
  }
  if (dec.year && dec.month) {
    return `${dec.year}-${String(dec.month).padStart(2, "0")}`;
  }
  return String(dec.month || "");
}
function deduplicateG50Declarations(list) {
  if (!Array.isArray(list)) return [];
  const map = /* @__PURE__ */ new Map();
  for (const dec of list) {
    const normMonth = normalizeG50Month(dec);
    const item = { ...dec, month: normMonth };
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
  return Array.from(map.values()).sort((a, b) => (b.month || "").localeCompare(a.month || ""));
}
app.get("/api/declarations-g50", (req, res) => {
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
app.post("/api/declarations-g50", (req, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  const company = fullDb.companies[activeId];
  if (!company) return res.status(404).json({ success: false, error: "Entreprise introuvable" });
  if (!company.declarationsG50) {
    company.declarationsG50 = [];
  }
  const normMonth = normalizeG50Month(req.body);
  if (!normMonth) {
    return res.status(400).json({ success: false, error: "Mois de d\xE9claration invalide" });
  }
  const existingIndex = company.declarationsG50.findIndex((d) => normalizeG50Month(d) === normMonth);
  if (existingIndex !== -1) {
    const existing = company.declarationsG50[existingIndex];
    const updatedDec = {
      ...existing,
      ...req.body,
      month: normMonth,
      id: existing.id,
      dateDeclaration: existing.dateDeclaration || (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    company.declarationsG50[existingIndex] = updatedDec;
    company.declarationsG50 = deduplicateG50Declarations(company.declarationsG50);
    writeFullDB(fullDb);
    return res.json({ success: true, id: updatedDec.id, declaration: updatedDec, updated: true, message: `D\xE9claration du mois ${normMonth} mise \xE0 jour avec succ\xE8s` });
  }
  const newDec = {
    ...req.body,
    month: normMonth,
    id: Date.now().toString(),
    dateDeclaration: req.body.dateDeclaration || (/* @__PURE__ */ new Date()).toISOString(),
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  company.declarationsG50.push(newDec);
  company.declarationsG50 = deduplicateG50Declarations(company.declarationsG50);
  writeFullDB(fullDb);
  res.json({ success: true, id: newDec.id, declaration: newDec, message: `G50 du mois ${normMonth} enregistr\xE9 avec succ\xE8s` });
});
app.put("/api/declarations-g50/:id", (req, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  const company = fullDb.companies[activeId];
  if (!company) return res.status(404).json({ success: false, error: "Entreprise introuvable" });
  if (!company.declarationsG50) {
    company.declarationsG50 = [];
  }
  const { id } = req.params;
  const index = company.declarationsG50.findIndex((d) => d.id === id || String(d.id) === String(id));
  if (index === -1) {
    return res.status(404).json({ success: false, error: "D\xE9claration G50 non trouv\xE9e" });
  }
  const targetMonth = normalizeG50Month(req.body) || normalizeG50Month(company.declarationsG50[index]);
  const conflict = company.declarationsG50.find((d) => d.id !== id && String(d.id) !== String(id) && normalizeG50Month(d) === targetMonth);
  if (conflict) {
    return res.status(400).json({
      success: false,
      error: `Une d\xE9claration G50 existe d\xE9j\xE0 pour le mois ${targetMonth}. Une seule d\xE9claration par mois est autoris\xE9e.`
    });
  }
  const existingDec = company.declarationsG50[index];
  const updatedDec = {
    ...existingDec,
    ...req.body,
    month: targetMonth,
    id: existingDec.id,
    // preserve id
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  company.declarationsG50[index] = updatedDec;
  company.declarationsG50 = deduplicateG50Declarations(company.declarationsG50);
  writeFullDB(fullDb);
  res.json({ success: true, declaration: updatedDec });
});
app.delete("/api/declarations-g50/:id", (req, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  const company = fullDb.companies[activeId];
  if (!company) return res.status(404).json({ success: false, error: "Entreprise introuvable" });
  if (!company.declarationsG50) {
    company.declarationsG50 = [];
  }
  const { id } = req.params;
  const initialLength = company.declarationsG50.length;
  company.declarationsG50 = company.declarationsG50.filter((d) => d.id !== id && String(d.id) !== String(id));
  if (company.declarationsG50.length === initialLength) {
    return res.status(404).json({ success: false, error: "D\xE9claration non trouv\xE9e" });
  }
  writeFullDB(fullDb);
  res.json({ success: true, message: "D\xE9claration supprim\xE9e avec succ\xE8s" });
});
app.post("/api/factures/scan", upload.array("files", 10), async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({
        error: "La cl\xE9 API Gemini (GEMINI_API_KEY) n'est pas configur\xE9e. Veuillez l'ajouter dans les secrets de l'application."
      });
    }
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "Le(s) fichier(s) de la facture (image ou PDF) sont requis." });
    }
    const fileContents = req.files.map((file) => ({
      inlineData: {
        mimeType: file.mimetype,
        data: file.buffer.toString("base64")
      }
    }));
    const { GoogleGenAI, Type } = await import("@google/genai");
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
    let response;
    let lastError = null;
    const modelsToTry = ["gemini-2.5-flash", "gemini-2.5-flash", "gemini-2.5-flash"];
    for (const model of modelsToTry) {
      try {
        console.log(`Tentative d'analyse de facture avec le mod\xE8le Gemini : ${model}`);
        response = await ai.models.generateContent({
          model,
          contents: [
            ...fileContents,
            "Analyse cette facture d'achat ou de vente sous les r\xE9glementations fiscales alg\xE9riennes (Syst\xE8me Comptable Financier - SCF). Extrais les informations requises de mani\xE8re tr\xE8s pr\xE9cise. Si des taxes de type timbre fiscal ou TAP sont pr\xE9sentes, ne les inclus pas dans les articles, mais assure-toi que les taux de TVA (0, 9 ou 19) sont correctement extraits pour chaque article."
          ],
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                numero: {
                  type: Type.STRING,
                  description: "Le num\xE9ro de la facture. S'il n'y en a pas, g\xE9n\xE8re une cha\xEEne vide ou devine un num\xE9ro."
                },
                date: {
                  type: Type.STRING,
                  description: "La date de la facture au format YYYY-MM-DD. Si l'ann\xE9e n'est pas claire, utilise l'ann\xE9e en cours (ex: 2026)."
                },
                tiersNom: {
                  type: Type.STRING,
                  description: "Le nom ou raison sociale du partenaire/tiers (fournisseur ou client)."
                },
                tiersNIF: {
                  type: Type.STRING,
                  description: "Le NIF (Num\xE9ro d'Identification Fiscale) \xE0 15 chiffres du tiers s'il est mentionn\xE9."
                },
                tiersNIS: {
                  type: Type.STRING,
                  description: "Le NIS (Num\xE9ro d'Identification Statistique) du tiers s'il est mentionn\xE9."
                },
                tiersRC: {
                  type: Type.STRING,
                  description: "Le RC (Registre de Commerce) du tiers s'il est mentionn\xE9."
                },
                tiersAI: {
                  type: Type.STRING,
                  description: "L'article d'imposition (AI) du tiers s'il est mentionn\xE9."
                },
                paymentMethod: {
                  type: Type.STRING,
                  description: "Le mode de r\xE8glement probable : 'CASH' (esp\xE8ces), 'BANK' (ch\xE8que, virement, versement), ou 'CREDIT' (cr\xE9dit / \xE0 terme)."
                },
                items: {
                  type: Type.ARRAY,
                  description: "La liste des articles ou prestations pr\xE9sents sur la facture.",
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      description: {
                        type: Type.STRING,
                        description: "La d\xE9signation claire de l'article."
                      },
                      quantity: {
                        type: Type.NUMBER,
                        description: "La quantit\xE9."
                      },
                      unitPrice: {
                        type: Type.NUMBER,
                        description: "Le prix unitaire hors taxes en dinars alg\xE9riens (DA)."
                      },
                      tvaRate: {
                        type: Type.NUMBER,
                        description: "Le taux de TVA applicable (doit \xEAtre l'un des nombres suivants : 0, 9, ou 19)."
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
          break;
        }
      } catch (err) {
        console.warn(`\xC9chec d'analyse avec le mod\xE8le ${model} :`, err.message || err);
        lastError = err;
        await new Promise((resolve) => setTimeout(resolve, 1e3));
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
      console.error("Erreur de parsing de la r\xE9ponse de Gemini :", parseError, response?.text);
      return res.status(500).json({
        error: "La r\xE9ponse de l'IA n'\xE9tait pas au format JSON valide. Veuillez r\xE9essayer ou remplir la facture manuellement."
      });
    }
    res.json({ success: true, data: parsedData });
  } catch (error) {
    console.error("Erreur de scan Gemini :", error);
    res.status(500).json({ error: "Une erreur est survenue lors de l'analyse par l'IA : " + (error.message || error) });
  }
});
app.post("/api/reset", (req, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  if (fullDb.companies[activeId]) {
    fullDb.companies[activeId] = {
      id: activeId,
      ownerId: fullDb.companies[activeId].ownerId,
      enterprise: {
        ...DEFAULT_ENTERPRISE,
        nom: fullDb.companies[activeId].enterprise.nom
        // preserve custom name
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
    res.status(404).json({ error: "Soci\xE9t\xE9 active non trouv\xE9e." });
  }
});
app.get("/api/audit", authenticateToken, (req, res) => {
  const fullDb = readFullDB();
  console.log("AUDIT ENDPOINT CALLED. fullDb.auditLogs length: ", fullDb.auditLogs?.length, "activeCompany: ", fullDb.activeCompanyId);
  const logs = (fullDb.auditLogs || []).filter((l) => l.companyId === fullDb.activeCompanyId);
  res.json({ success: true, auditLogs: logs });
});
app.post("/api/audit/:id/restore", authenticateToken, authorizeRole(["ADMIN"]), (req, res) => {
  const fullDb = readFullDB();
  const { id } = req.params;
  const log = (fullDb.auditLogs || []).find((l) => l.id === id);
  if (!log) return res.status(404).json({ error: "Log introuvable." });
  if (log.companyId !== fullDb.activeCompanyId) return res.status(403).json({ error: "Acc\xE8s refus\xE9." });
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: "Soci\xE9t\xE9 active non trouv\xE9e." });
  let restoreAction = "";
  let newPrevState = void 0;
  let newNewState = void 0;
  if (log.action === "CREATE") {
    newPrevState = log.newState;
  } else if (log.action === "DELETE") {
    newNewState = log.previousState;
  } else if (log.action === "UPDATE") {
    newPrevState = log.newState;
    newNewState = log.previousState;
  }
  if (log.entityType === "FACTURE") {
    if (log.action === "CREATE") {
      active.factures = active.factures.filter((f) => f.id !== log.entityId);
      restoreAction = "DELETE";
    } else if (log.action === "DELETE") {
      if (log.previousState) {
        active.factures.push(log.previousState);
        restoreAction = "CREATE";
      }
    } else if (log.action === "UPDATE") {
      if (log.previousState) {
        const idx = active.factures.findIndex((f) => f.id === log.entityId);
        if (idx > -1) {
          active.factures[idx] = log.previousState;
          restoreAction = "UPDATE";
        } else {
          active.factures.push(log.previousState);
        }
      }
    }
  } else if (log.entityType === "ECRITURE") {
    if (log.action === "CREATE") {
      active.ecritures = active.ecritures.filter((e) => e.id !== log.entityId);
      restoreAction = "DELETE";
    } else if (log.action === "DELETE") {
      if (log.previousState) {
        active.ecritures.push(log.previousState);
        restoreAction = "CREATE";
      }
    } else if (log.action === "UPDATE") {
      if (log.previousState) {
        const idx = active.ecritures.findIndex((e) => e.id === log.entityId);
        if (idx > -1) {
          active.ecritures[idx] = log.previousState;
          restoreAction = "UPDATE";
        } else {
          active.ecritures.push(log.previousState);
        }
      }
    }
    active.ecritures.sort((a, b) => a.date.localeCompare(b.date));
  }
  if (fullDb.auditLogs) {
    fullDb.auditLogs = fullDb.auditLogs.filter((l) => l.id !== id);
  }
  logAudit(fullDb, req, fullDb.activeCompanyId, restoreAction || "UPDATE", log.entityType, log.entityId, log.details, newPrevState, newNewState);
  writeFullDB(fullDb);
  let successMsg = "Restauration effectu\xE9e avec succ\xE8s.";
  if (restoreAction === "DELETE") {
    successMsg = "Suppression effectu\xE9e avec succ\xE8s.";
  } else if (restoreAction === "UPDATE") {
    successMsg = "Annulation de la modification effectu\xE9e avec succ\xE8s.";
  }
  res.json({ success: true, message: successMsg });
});
app.post("/api/companies/:id/users", authenticateToken, (req, res) => {
  const fullDb = readFullDB();
  const { id } = req.params;
  const { authorizedUsers } = req.body;
  const userId = req.user?.id;
  const isSuperAdmin = isSuperAdminUser(req.user);
  if (!id || !fullDb.companies[id]) {
    return res.status(404).json({ error: "Soci\xE9t\xE9 non trouv\xE9e." });
  }
  const company = fullDb.companies[id];
  const isAuthorizedAdmin = req.user?.role === "ADMIN" && (company.authorizedUsers && company.authorizedUsers.includes(userId));
  if (!isSuperAdmin && company.ownerId !== userId && !isAuthorizedAdmin) {
    return res.status(403).json({ error: "Acc\xE8s refus\xE9." });
  }
  if (!Array.isArray(authorizedUsers)) {
    return res.status(400).json({ error: "authorizedUsers doit \xEAtre un tableau." });
  }
  company.authorizedUsers = authorizedUsers;
  writeFullDB(fullDb);
  res.json({ success: true, authorizedUsers: company.authorizedUsers });
});
app.use("/api", (req, res) => {
  res.status(404).json({ error: `Route API non trouv\xE9e: ${req.method} ${req.originalUrl}` });
});
app.use("/api", (err, req, res, next) => {
  console.error("API Error:", err);
  res.status(500).json({ error: "Erreur interne du serveur.", details: err.message });
});
app.get("/__cookie_check.html", (req, res) => {
  res.send('<html><body><script>window.location.href = new URLSearchParams(window.location.search).get("return_url") || "/";</script></body></html>');
});
async function startServer() {
  if (!isProduction) {
    const vitePkg = "vite";
    const { createServer: createViteServer } = await import(vitePkg);
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.resolve(
      import_fs.default.existsSync(import_path.default.join(APP_ROOT, "dist")) ? import_path.default.join(APP_ROOT, "dist") : import_fs.default.existsSync(import_path.default.join(process.cwd(), "dist")) ? import_path.default.join(process.cwd(), "dist") : typeof __dirname !== "undefined" ? import_path.default.join(__dirname, "..", "dist") : import_path.default.join(process.cwd(), "dist")
    );
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      const indexPath = import_path.default.resolve(distPath, "index.html");
      if (import_fs.default.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send("Application index.html non trouv\xE9.");
      }
    });
  }
  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
  server.on("error", (err) => {
    console.error("Server error on startup:", err);
    process.exit(1);
  });
  console.log("Initializing database cache...");
  initializeDBFromJson().then(() => {
    console.log("Database cache warmed up successfully.");
  }).catch((err) => {
    console.error("Failed to initialize database:", err);
  });
}
function startServerIfStandalone() {
  const isServerless = !!(process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NOW_REGION);
  if (!isServerless) {
    startServer();
  }
}
if (!process.env.VERCEL && !process.env.NETLIFY && !process.env.AWS_LAMBDA_FUNCTION_NAME && !process.env.NOW_REGION) {
  startServerIfStandalone();
}
var server_default = app;

// api/index.ts
function handler(req, res) {
  try {
    return server_default(req, res);
  } catch (err) {
    console.error("Unhandled Vercel function error:", err);
    if (!res.headersSent) {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Content-Type", "application/json");
      res.status(500).json({
        error: "SERVERLESS_FUNCTION_ERROR",
        message: err?.message || "Internal Server Error"
      });
    }
  }
}
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
