/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Compte, EnterpriseInfo, Facture, Ecriture, SubscriptionPlan, SaaSPlatformSettings, UserSubscription, BonMagasin } from './types.js';

export const DEFAULT_COMPTES: Compte[] = [
  // Classe 1: Capitaux (Comptes de capitaux)
  { numero: '101', libelle: 'Capital émis (Capital social)', classe: 1 },
  { numero: '103', libelle: 'Primes liées au capital social', classe: 1 },
  { numero: '104', libelle: 'Écarts d\'évaluation', classe: 1 },
  { numero: '105', libelle: 'Écarts de réévaluation', classe: 1 },
  { numero: '106', libelle: 'Réserves (Légale, statutaires, contractuelles)', classe: 1 },
  { numero: '108', libelle: 'Compte de l\'exploitant', classe: 1 },
  { numero: '110', libelle: 'Report à nouveau (solde créditeur)', classe: 1 },
  { numero: '119', libelle: 'Report à nouveau (solde débiteur)', classe: 1 },
  { numero: '120', libelle: 'Résultat de l\'exercice (Bénéfice)', classe: 1 },
  { numero: '129', libelle: 'Résultat de l\'exercice (Perte)', classe: 1 },
  { numero: '131', libelle: 'Subventions d\'équipement / d\'investissement', classe: 1 },
  { numero: '133', libelle: 'Impôts différés actifs', classe: 1 },
  { numero: '134', libelle: 'Impôts différés passifs', classe: 1 },
  { numero: '164', libelle: 'Emprunts auprès des établissements de crédit', classe: 1 },
  { numero: '168', libelle: 'Autres emprunts et dettes assimilées', classe: 1 },

  // Classe 2: Immobilisations (Comptes d'immobilisations)
  { numero: '203', libelle: 'Frais de recherche et développement', classe: 2 },
  { numero: '204', libelle: 'Logiciels informatiques et assimilés', classe: 2 },
  { numero: '205', libelle: 'Concessions, brevets, licences, marques', classe: 2 },
  { numero: '207', libelle: 'Écart d\'acquisition (Goodwill)', classe: 2 },
  { numero: '211', libelle: 'Terrains', classe: 2 },
  { numero: '213', libelle: 'Constructions / Bâtiments', classe: 2 },
  { numero: '215', libelle: 'Installations techniques, matériel et outillage', classe: 2 },
  { numero: '218', libelle: 'Matériel de transport, de bureau et informatique', classe: 2 },
  { numero: '2182', libelle: 'Matériel de transport (Véhicules utilitaires/commerciaux)', classe: 2 },
  { numero: '2183', libelle: 'Matériel de bureau et matériel informatique', classe: 2 },
  { numero: '2184', libelle: 'Mobilier de bureau', classe: 2 },
  { numero: '232', libelle: 'Immobilisations corporelles en cours', classe: 2 },
  { numero: '238', libelle: 'Avances et acomptes sur commandes d\'immobilisations', classe: 2 },
  { numero: '261', libelle: 'Titres de participation', classe: 2 },
  { numero: '272', libelle: 'Prêts accordés', classe: 2 },
  { numero: '275', libelle: 'Dépôts et cautionnements versés', classe: 2 },
  { numero: '280', libelle: 'Amortissements des immobilisations incorporelles', classe: 2 },
  { numero: '281', libelle: 'Amortissements des immobilisations corporelles', classe: 2 },
  { numero: '291', libelle: 'Pertes de valeur des immobilisations corporelles', classe: 2 },

  // Classe 3: Stocks (Comptes de stocks et en-cours)
  { numero: '30', libelle: 'Stocks de marchandises', classe: 3 },
  { numero: '31', libelle: 'Matières premières et fournitures', classe: 3 },
  { numero: '32', libelle: 'Autres approvisionnements (Matières consommables, emballages)', classe: 3 },
  { numero: '33', libelle: 'En-cours de production de biens', classe: 3 },
  { numero: '34', libelle: 'En-cours de production de services', classe: 3 },
  { numero: '35', libelle: 'Stocks de produits (Finis, intermédiaires, sous-produits)', classe: 3 },
  { numero: '355', libelle: 'Stocks de produits finis', classe: 3 },
  { numero: '380', libelle: 'Achats de marchandises stockés', classe: 3 },
  { numero: '381', libelle: 'Achats de matières premières stockés', classe: 3 },
  { numero: '382', libelle: "Achats d'autres approvisionnements stockés (pièces de rechange, emballages)", classe: 3 },
  { numero: '390', libelle: 'Pertes de valeur des stocks de marchandises', classe: 3 },

  // Classe 4: Comptes de Tiers
  { numero: '401', libelle: 'Fournisseurs de stocks et services', classe: 4 },
  { numero: '404', libelle: 'Fournisseurs d\'immobilisations', classe: 4 },
  { numero: '408', libelle: 'Fournisseurs - Factures non parvenues', classe: 4 },
  { numero: '409', libelle: 'Fournisseurs débiteurs (Avances, acomptes, RRR à obtenir)', classe: 4 },
  { numero: '411', libelle: 'Clients (ordinaires)', classe: 4 },
  { numero: '413', libelle: 'Clients - Effets à recevoir', classe: 4 },
  { numero: '416', libelle: 'Clients douteux ou litigieux', classe: 4 },
  { numero: '418', libelle: 'Clients - Produits non encore facturés', classe: 4 },
  { numero: '419', libelle: 'Clients créditeurs (Avances reçues, RRR à accorder)', classe: 4 },
  { numero: '421', libelle: 'Personnel - Salaires dus', classe: 4 },
  { numero: '425', libelle: 'Personnel - Avances et acomptes consentis', classe: 4 },
  { numero: '431', libelle: 'Organismes sociaux - Sécurité Sociale (CNAS)', classe: 4 },
  { numero: '432', libelle: 'Organismes sociaux - CACOBATPH / Mutuelle', classe: 4 },
  { numero: '441', libelle: 'État - Subventions à recevoir', classe: 4 },
  { numero: '442', libelle: 'État - Impôts et taxes recouvrables sur des tiers', classe: 4 },
  { numero: '444', libelle: 'État - Impôt sur les bénéfices (IBS ou IRG)', classe: 4 },
  { numero: '4455', libelle: 'État - TVA à décaisser', classe: 4 },
  { numero: '44562', libelle: 'État - TVA déductible sur immobilisations', classe: 4 },
  { numero: '44566', libelle: 'État - TVA déductible sur biens et services', classe: 4 },
  { numero: '4457', libelle: 'État - TVA collectée', classe: 4 },
  { numero: '4458', libelle: 'État - TVA à régulariser / autres TVA', classe: 4 },
  { numero: '447', libelle: 'État - TAP (Taxe sur Activité Professionnelle)', classe: 4 },
  { numero: '448', libelle: 'État - Autres impôts, charges à payer / TAP à payer', classe: 4 },
  { numero: '455', libelle: 'Associés - Comptes courants', classe: 4 },
  { numero: '457', libelle: 'Associés - Dividendes à payer', classe: 4 },
  { numero: '467', libelle: 'Autres créditeurs ou débiteurs divers', classe: 4 },
  { numero: '486', libelle: 'Charges constatées d\'avance', classe: 4 },
  { numero: '487', libelle: 'Produits constatés d\'avance', classe: 4 },

  // Classe 5: Comptes Financiers
  { numero: '503', libelle: 'Valeurs mobilières de placement (Actions)', classe: 5 },
  { numero: '506', libelle: 'Valeurs mobilières de placement (Obligations)', classe: 5 },
  { numero: '512', libelle: 'Banques (Comptes courants)', classe: 5 },
  { numero: '515', libelle: 'CCP (Chèques Postaux)', classe: 5 },
  { numero: '53', libelle: 'Caisse', classe: 5 },
  { numero: '531', libelle: 'Caisse centrale', classe: 5 },
  { numero: '54', libelle: 'Régies d\'avances et accréditifs', classe: 5 },
  { numero: '585', libelle: 'Virements de fonds (Virements internes)', classe: 5 },

  // Classe 6: Charges (Comptes de charges)
  { numero: '600', libelle: 'Achats de marchandises vendues', classe: 6 },
  { numero: '601', libelle: 'Achats de matières premières consommées', classe: 6 },
  { numero: '602', libelle: 'Achats de fournitures et autres approvisionnements consommés', classe: 6 },
  { numero: '603', libelle: 'Variations des stocks (Approvisionnements et marchandises)', classe: 6 },
  { numero: '604', libelle: 'Achats d\'études et prestations de services', classe: 6 },
  { numero: '605', libelle: 'Achats de matériels, équipements et travaux (petit matériel non immobilisable)', classe: 6 },
  { numero: '606', libelle: 'Achats non stockés de matières et fournitures (Sonelgaz, ADE, bureau)', classe: 6 },
  { numero: '607', libelle: 'Achats d\'équipements, fournitures de bureau non stockés', classe: 6 },
  { numero: '608', libelle: 'Frais accessoires d\'achats', classe: 6 },
  { numero: '609', libelle: 'Rabais, remises et ristournes obtenus sur achats', classe: 6 },
  { numero: '611', libelle: 'Sous-traitance générale', classe: 6 },
  { numero: '613', libelle: 'Locations (Baux commerciaux, matériel, etc.)', classe: 6 },
  { numero: '615', libelle: 'Entretien, réparations et maintenance', classe: 6 },
  { numero: '616', libelle: 'Primes d\'assurances', classe: 6 },
  { numero: '618', libelle: 'Divers services extérieurs', classe: 6 },
  { numero: '621', libelle: 'Personnel extérieur à l\'entreprise (Intérim, etc.)', classe: 6 },
  { numero: '622', libelle: 'Rémunérations d\'intermédiaires et honoraires', classe: 6 },
  { numero: '623', libelle: 'Publicité, publications, relations publiques', classe: 6 },
  { numero: '624', libelle: 'Transports de biens et transports collectifs du personnel', classe: 6 },
  { numero: '625', libelle: 'Déplacements, missions et réceptions', classe: 6 },
  { numero: '626', libelle: 'Frais postaux et télécommunications', classe: 6 },
  { numero: '627', libelle: 'Services bancaires et assimilés (Frais et commissions)', classe: 6 },
  { numero: '628', libelle: 'Cotisations et divers autres services extérieurs', classe: 6 },
  { numero: '631', libelle: 'Rémunérations du personnel (Salaires de base)', classe: 6 },
  { numero: '635', libelle: 'Cotisations aux organismes sociaux (CNAS - part patronale)', classe: 6 },
  { numero: '637', libelle: 'Autres charges sociales et de personnel', classe: 6 },
  { numero: '641', libelle: 'Impôts directs et taxes assimilées (TAP, etc. hors IBS)', classe: 6 },
  { numero: '642', libelle: 'Impôts indirects', classe: 6 },
  { numero: '645', libelle: 'Droits d\'enregistrement et de timbre', classe: 6 },
  { numero: '656', libelle: 'Pertes sur créances irrécouvrables', classe: 6 },
  { numero: '658', libelle: 'Charges diverses de gestion courante', classe: 6 },
  { numero: '661', libelle: 'Charges d\'intérêts (Intérêts d\'emprunts)', classe: 6 },
  { numero: '665', libelle: 'Pertes de change', classe: 6 },
  { numero: '681', libelle: 'Dotations aux amortissements et provisions (DAP non courants)', classe: 6 },
  { numero: '685', libelle: 'Dotations aux amortissements et provisions (actifs courants)', classe: 6 },
  { numero: '695', libelle: 'Impôts sur les bénéfices (IBS de l\'exercice)', classe: 6 },
  { numero: '698', libelle: 'Autres impôts sur les résultats', classe: 6 },

  // Classe 7: Produits (Comptes de produits)
  { numero: '700', libelle: 'Ventes de marchandises (revente en l\'état)', classe: 7 },
  { numero: '701', libelle: 'Ventes de produits finis', classe: 7 },
  { numero: '703', libelle: 'Ventes de produits résiduels et sous-produits', classe: 7 },
  { numero: '704', libelle: 'Ventes de travaux et prestations de services', classe: 7 },
  { numero: '705', libelle: 'Études et prestations de services facturées', classe: 7 },
  { numero: '706', libelle: 'Autres produits des activités annexes', classe: 7 },
  { numero: '709', libelle: 'Rabais, remises et ristournes accordés', classe: 7 },
  { numero: '723', libelle: 'Variation des stocks de produits (En-cours et produits)', classe: 7 },
  { numero: '731', libelle: 'Production immobilisée d\'actifs incorporels', classe: 7 },
  { numero: '732', libelle: 'Production immobilisée d\'actifs corporels', classe: 7 },
  { numero: '741', libelle: 'Subventions d\'équilibre d\'exploitation', classe: 7 },
  { numero: '748', libelle: 'Autres subventions d\'exploitation', classe: 7 },
  { numero: '756', libelle: 'Gains sur créances irrécouvrables récupérées', classe: 7 },
  { numero: '758', libelle: 'Produits divers de gestion courante', classe: 7 },
  { numero: '761', libelle: 'Produits des participations', classe: 7 },
  { numero: '762', libelle: 'Produits des autres immobilisations financières (Intérêts)', classe: 7 },
  { numero: '765', libelle: 'Gains de change', classe: 7 },
  { numero: '767', libelle: 'Revenus nets sur cessions de valeurs mobilières de placement', classe: 7 },
  { numero: '768', libelle: 'Autres produits financiers', classe: 7 },
  { numero: '781', libelle: 'Reprises sur amortissements et provisions (actifs non courants)', classe: 7 },
  { numero: '785', libelle: 'Reprises sur amortissements et provisions (actifs courants)', classe: 7 }
];

export const DEFAULT_ENTERPRISE: EnterpriseInfo = {
  nom: 'Sarl El-Bahdja Import-Export',
  formeJuridique: 'SARL',
  adresse: '12 Rue Didouche Mourad, Alger Centre, Algérie',
  nif: '001516091000234',
  nis: '198816110009988',
  rc: '16/00-1234567B15',
  ai: '16010023445',
  exercice: '2026',
  regime: 'REEL',
  ifuRate: 5,
  allowSignUp: true,
  logoScaleLogin: 100,
  logoScaleSidebar: 100
};

export const DEFAULT_FACTURES: Facture[] = [
  {
    id: 'f-1',
    numero: 'FACT-2026-001',
    type: 'VENTE',
    date: '2026-06-15',
    tiersNom: 'EURL Boumerdes Distribution',
    tiersNIF: '001213098765432',
    tiersNIS: '199513110001234',
    tiersRC: '35/00-9876543B15',
    tiersAI: '35010045678',
    items: [
      { id: 'i-1', description: 'Lot de téléphones mobiles', quantity: 50, unitPrice: 25000, tvaRate: 19 },
      { id: 'i-2', description: 'Accessoires de protection (coques, vitres)', quantity: 100, unitPrice: 1200, tvaRate: 19 }
    ],
    paymentMethod: 'BANK',
    timbre: 0,
    totalHT: 1370000,
    totalTVA: 260300,
    totalTTC: 1630300,
    isAccounted: true,
    journalEntryId: 'ecr-f1'
  },
  {
    id: 'f-2',
    numero: 'FACT-2026-002',
    type: 'ACHAT',
    date: '2026-06-10',
    tiersNom: 'Grossiste Algiers Tech Spares',
    tiersNIF: '000516098112233',
    tiersNIS: '198516110005544',
    tiersRC: '16/00-5544332B15',
    tiersAI: '16010055443',
    items: [
      { id: 'i-3', description: 'Composants électroniques divers', quantity: 200, unitPrice: 3500, tvaRate: 19 },
      { id: 'i-4', description: 'Frais de transport d\'importation', quantity: 1, unitPrice: 45000, tvaRate: 9 }
    ],
    paymentMethod: 'BANK',
    timbre: 0,
    totalHT: 745000,
    totalTVA: 137050, // 19% on 700000 + 9% on 45000 = 133000 + 4050 = 137050
    totalTTC: 882050,
    isAccounted: true,
    journalEntryId: 'ecr-f2'
  },
  {
    id: 'f-3',
    numero: 'FACT-2026-003',
    type: 'VENTE',
    date: '2026-06-22',
    tiersNom: 'Client Comptant Alger',
    items: [
      { id: 'i-5', description: 'Matériel informatique reconditionné', quantity: 5, unitPrice: 48000, tvaRate: 19 }
    ],
    paymentMethod: 'CASH',
    timbre: 2400, // 1% of 240000 = 2400 (which is within min 100 & max 10000)
    totalHT: 240000,
    totalTVA: 45600,
    totalTTC: 288000, // 288000 + 2400 timbre = 290400 TTC with timbre
    isAccounted: false
  }
];

export const DEFAULT_BONS_MAGASIN: BonMagasin[] = [
  {
    id: 'bon-1',
    numero: 'BL-2026-001',
    type: 'BL_ACHAT',
    date: '2026-06-10',
    tiersNom: 'Grossiste Algiers Tech Spares',
    tiersNIF: '000516098112233',
    depotNom: 'Magasin Central Alger',
    magasinier: 'Ahmed K.',
    motif: 'Réception marchandises facture FACT-2026-002',
    items: [
      {
        id: 'bmi-1',
        description: 'Composants électroniques divers',
        quantity: 200,
        unitPrice: 3500,
        compteStock: '30',
        compteContrepartie: '380'
      }
    ],
    totalQuantite: 200,
    totalHT: 700000,
    isAccounted: false,
    factureId: 'f-2',
    factureNumero: 'FACT-2026-002'
  },
  {
    id: 'bon-2',
    numero: 'BS-2026-001',
    type: 'BS_VENTE',
    date: '2026-06-15',
    tiersNom: 'EURL Boumerdes Distribution',
    tiersNIF: '001213098765432',
    depotNom: 'Magasin Central Alger',
    magasinier: 'Ahmed K.',
    motif: 'Livraison commande facture FACT-2026-001',
    items: [
      {
        id: 'bmi-2',
        description: 'Lot de téléphones mobiles',
        quantity: 50,
        unitPrice: 25000,
        compteStock: '30',
        compteContrepartie: '600'
      },
      {
        id: 'bmi-3',
        description: 'Accessoires de protection (coques, vitres)',
        quantity: 100,
        unitPrice: 1200,
        compteStock: '30',
        compteContrepartie: '600'
      }
    ],
    totalQuantite: 150,
    totalHT: 1370000,
    isAccounted: false,
    factureId: 'f-1',
    factureNumero: 'FACT-2026-001'
  }
];

export const DEFAULT_ECRITURES: Ecriture[] = [
  // Capital investment
  {
    id: 'ecr-0',
    date: '2026-01-01',
    pieceRef: 'DEC-01',
    libelle: 'Constitution du capital social',
    journal: 'OD',
    lignes: [
      { compteNumero: '512', debit: 5000000, credit: 0 },
      { compteNumero: '101', debit: 0, credit: 5000000 }
    ]
  },
  // Invoiced transactions accounting
  {
    id: 'ecr-f1',
    date: '2026-06-15',
    pieceRef: 'FACT-2026-001',
    libelle: 'Vente client Boumerdes Distribution',
    journal: 'VENTE',
    lignes: [
      { compteNumero: '411', debit: 1630300, credit: 0 },
      { compteNumero: '700', debit: 0, credit: 1370000 },
      { compteNumero: '4457', debit: 0, credit: 260300 }
    ]
  },
  {
    id: 'ecr-f2',
    date: '2026-06-10',
    pieceRef: 'FACT-2026-002',
    libelle: 'Achat grossiste Algiers Tech Spares',
    journal: 'ACHAT',
    lignes: [
      { compteNumero: '600', debit: 700000, credit: 0 },
      { compteNumero: '607', debit: 45000, credit: 0 },
      { compteNumero: '44566', debit: 137050, credit: 0 },
      { compteNumero: '401', debit: 0, credit: 882050 }
    ]
  },
  // Other transactions (e.g., electricity bills, salaries)
  {
    id: 'ecr-3',
    date: '2026-06-25',
    pieceRef: 'CHQ-BEA-102',
    libelle: 'Paiement facture d\'électricité Sonelgaz',
    journal: 'BANQUE',
    lignes: [
      { compteNumero: '605', debit: 35000, credit: 0 },
      { compteNumero: '44566', debit: 6650, credit: 0 }, // 19% TVA
      { compteNumero: '512', debit: 0, credit: 41650 }
    ]
  },
  {
    id: 'ecr-4',
    date: '2026-06-28',
    pieceRef: 'OD-SAL-06',
    libelle: 'Salaires du personnel Juin 2026',
    journal: 'OD',
    lignes: [
      { compteNumero: '631', debit: 450000, credit: 0 },
      { compteNumero: '421', debit: 0, credit: 450000 }
    ]
  }
];

export const DEFAULT_SAAS_PLANS: SubscriptionPlan[] = [
  {
    id: 'free',
    name: 'Gratuit / Découverte',
    nameAr: 'مجاني / تجريبي',
    description: 'Idéal pour découvrir l\'application, tester les fonctionnalités et les micro-entrepreneurs débutants.',
    priceMonthly: 0,
    priceYearly: 0,
    currency: 'DZD',
    maxCompanies: 1,
    maxFacturesPerMonth: 20,
    maxUsers: 1,
    features: [
      '1 Société / Dossier',
      '20 Factures par mois',
      'Plan Comptable SCF complet',
      'Journal des écritures & Balance',
      'Sauvegarde cloud & locale'
    ],
    allowExportFEC: false,
    allowG50Export: false,
    allowBilanTCR: false,
    isPopular: false,
    isActive: true,
    badge: 'Essai gratuit'
  },
  {
    id: 'starter',
    name: 'Starter PME',
    nameAr: 'ستارتر للمؤسسات الصغيرة',
    description: 'Pour les petites entreprises, commerces et artisans recherchant simplicité et automatisation.',
    priceMonthly: 3500,
    priceYearly: 35000,
    currency: 'DZD',
    maxCompanies: 3,
    maxFacturesPerMonth: 150,
    maxUsers: 3,
    features: [
      'Jusqu\'à 3 Sociétés',
      '150 Factures par mois',
      'Déclaration TVA G50 & IFU G12',
      'Grand Livre & Balance générale',
      'Exports PDF & Excel officiels',
      'Jusqu\'à 3 Utilisateurs (Comptable/Admin)'
    ],
    allowExportFEC: true,
    allowG50Export: true,
    allowBilanTCR: false,
    isPopular: false,
    isActive: true,
    badge: 'PME & TPE'
  },
  {
    id: 'pro',
    name: 'Pro Cabinet & Entreprise',
    nameAr: 'احترافي للشركات والمكاتب',
    description: 'La formule la plus complète pour les experts-comptables, cabinets et entreprises en pleine croissance.',
    priceMonthly: 8900,
    priceYearly: 89000,
    currency: 'DZD',
    maxCompanies: 20,
    maxFacturesPerMonth: -1, // Unlimited
    maxUsers: 10,
    features: [
      'Jusqu\'à 20 Sociétés distinctes',
      'Factures et écritures illimitées',
      'Bilan comptable & TCR conforme SCF',
      'Fichier des Écritures Comptables (FEC)',
      'Déclarations fiscales complètes (G50/G12/DGI)',
      'Gestion avancée des Tiers & Fournisseurs',
      '10 Utilisateurs & Gestion des rôles',
      'Support technique prioritaire'
    ],
    allowExportFEC: true,
    allowG50Export: true,
    allowBilanTCR: true,
    isPopular: true,
    isActive: true,
    badge: 'Le plus populaire'
  },
  {
    id: 'enterprise',
    name: 'Cabinet Illimité / Groupe',
    nameAr: 'غير محدود للمجمعات ومكاتب المحاسبة',
    description: 'Solution sur-mesure pour grands cabinets d\'audit, fiduciaires et holdings multi-filiales.',
    priceMonthly: 19500,
    priceYearly: 195000,
    currency: 'DZD',
    maxCompanies: -1, // Unlimited
    maxFacturesPerMonth: -1, // Unlimited
    maxUsers: -1, // Unlimited
    features: [
      'Nombre de sociétés illimité',
      'Utilisateurs & Collaborateurs illimités',
      'Toutes les fonctionnalités SCF & Fiscales',
      'Pistes d\'audit & Journal d\'activité complet',
      'Support VIP dédié 7j/7 & Formation personnalisée',
      'Accès prioritaire aux nouveautés fiscales'
    ],
    allowExportFEC: true,
    allowG50Export: true,
    allowBilanTCR: true,
    isPopular: false,
    isActive: true,
    badge: 'Sur-mesure'
  }
];

export const DEFAULT_SAAS_SETTINGS: SaaSPlatformSettings = {
  platformName: 'ComptaSCF SaaS Cloud',
  supportEmail: 'contact@compta-algerie.dz',
  currency: 'DZD',
  trialDays: 14,
  allowPublicRegistration: true,
  paymentInstructions: 'Paiement par virement CCP / BaridiMob :\nRIP : 007 99999 0021345678 90\nCCP : 21345678 Clé 90\nEnvoyez votre reçu par email à contact@compta-algerie.dz pour validation immédiate.',
  plans: DEFAULT_SAAS_PLANS,
  stripeEnabled: false,
  baridiMobEnabled: true,
  bankTransferEnabled: true,
  chargilyEnabled: true,
  chargilyApiKey: '',
  autoActivateEpayment: true
};

export const DEFAULT_SUBSCRIPTION: UserSubscription = {
  userId: 'default',
  planId: 'free',
  planName: 'Gratuit / Découverte',
  status: 'ACTIVE',
  billingCycle: 'YEARLY',
  startDate: '2026-01-01T00:00:00.000Z',
  expiresAt: '2027-01-01T00:00:00.000Z',
  autoRenew: true,
  monthlyFacturesCount: 4,
  paymentMethod: 'BARIDIMOB',
  lastPaymentDate: '2026-01-01T00:00:00.000Z'
};

export const DEFAULT_CLOUDFLARE_CONFIG = {
  enabled: true,
  zoneId: 'dz_scf_cloudflare_zone_09827361',
  apiToken: 'cf_sec_89f02938472910394857201948572019',
  accountEmail: 'contact@compta-algerie.dz',
  accountId: 'cf_acc_algeria_scf_enterprise_01',
  domain: 'compta-algerie.dz',
  cdnEnabled: true,
  sslMode: 'strict' as const,
  underAttackMode: false,
  turnstileEnabled: true,
  turnstileSiteKey: '0x4AAAAAAAx_demo_turnstile_sitekey_algeria',
  turnstileSecretKey: '0x4AAAAAAAx_demo_turnstile_secret_scf',
  recaptchaV3Enabled: true,
  recaptchaV3SiteKey: '6Ld_demo_recaptcha_v3_site_key_dz_scf',
  recaptchaV3SecretKey: '6Ld_demo_recaptcha_v3_secret_key_dz_scf',
  recaptchaV3MinScore: 0.5,
  r2StorageEnabled: true,
  r2BucketName: 'scf-compta-backups',
  r2AccessKeyId: 'r2_key_dz_scf_storage_user',
  r2SecretAccessKey: 'r2_sec_99384829102938475620192837465019',
  r2PublicDomain: 'https://cdn.compta-algerie.dz',
  speedOptimizationEnabled: true,
  securityWafEnabled: true,
  geoRestrictionMode: 'OFF' as const,
  analyticsEnabled: true,
  devModeEnabled: false,
  lastPurgedAt: new Date().toISOString(),
  lastTestedAt: new Date().toISOString()
};

