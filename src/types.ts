/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Compte {
  numero: string; // e.g. "101", "411", "707"
  libelle: string; // e.g. "Capital", "Clients", "Ventes"
  classe: number; // 1 to 7
}

export interface EcritureLigne {
  compteNumero: string;
  debit: number;
  credit: number;
}

export interface Ecriture {
  id: string;
  date: string;
  pieceRef: string;
  libelle: string;
  journal: 'ACHAT' | 'VENTE' | 'BANQUE' | 'CAISSE' | 'OD' | 'STOCKS';
  lignes: EcritureLigne[];
}

export interface FactureItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  tvaRate: number; // 0, 9, or 19
  categorieAchat?: string; // e.g. '380', '606', '2183'
  compteAchat?: string;
  categorieVente?: string; // e.g. '700', '701', '704', '705', '706', '708'
  compteVente?: string;
}

export interface Facture {
  id: string;
  numero: string;
  type: 'ACHAT' | 'VENTE';
  date: string;
  tiersNom: string; // client or supplier name
  tiersNIF?: string;
  tiersNIS?: string;
  tiersRC?: string;
  tiersAI?: string;
  items: FactureItem[];
  paymentMethod: 'CASH' | 'BANK' | 'CREDIT';
  timbre: number; // 1% stamp duty if CASH, max 10000, min 100 in Algeria
  totalHT: number;
  totalTVA: number;
  totalTTC: number;
  isAccounted: boolean;
  journalEntryId?: string;
  paymentJournalEntryId?: string;
  categorieAchat?: string; // e.g. '380', '381', '382', '604', '605', '606', '611', '613', '615', '616', '622', '623', '626', '204', '213', '215', '2182', '2183', '2184'
  compteAchat?: string; // Compte SCF principal d'imputation (ex: '380', '606', '2183')
  categorieVente?: string; // Compte SCF Classe 7 d'imputation de vente (ex: '700', '701', '704', '705', '706', '708')
  compteVente?: string;
  bonMagasinId?: string; // ID du BL d'achat ou BS de vente associé
  bonMagasinNumero?: string; // N° du BL d'achat ou BS de vente associé
}

export type BonMagasinType = 'BL_ACHAT' | 'BS_VENTE';

export interface BonMagasinItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number; // Prix unitaire ou coût unitaire de valorisation
  compteStock?: string; // Compte de stock classe 3 (ex: '30', '31', '32', '355')
  compteContrepartie?: string; // Compte contrepartie (ex: 380/381/382 pour BL, 600/601/603 pour BS)
}

export interface BonMagasin {
  id: string;
  numero: string; // Ex: BL-ACHAT-2026-001 ou BS-VENTE-2026-001
  type: BonMagasinType; // 'BL_ACHAT' (Entrée / Livraison fournisseur) ou 'BS_VENTE' (Sortie / Livraison client)
  date: string;
  tiersNom: string; // Nom Fournisseur ou Client
  tiersNIF?: string;
  tiersNIS?: string;
  tiersRC?: string;
  tiersAI?: string;
  magasinier?: string; // Magasinier ou responsable de stock
  depotNom?: string; // Ex: 'Dépôt Central Alger', 'Magasin Principal'
  motif?: string; // Ex: 'Réception commande fournisseur', 'Livraison client commande'
  items: BonMagasinItem[];
  totalQuantite: number;
  totalHT: number; // Valeur HT totale des marchandises entrées ou sorties
  isAccounted: boolean; // Si les écritures de mouvement de stock ont été approuvées et comptabilisées
  journalEntryId?: string; // ID de l'écriture en journal OD / STOCKS
  factureId?: string; // ID de la facture liée
  factureNumero?: string; // N° de la facture liée
  notes?: string;
}

export interface EnterpriseInfo {
  nom: string;
  formeJuridique?: string;
  adresse: string;
  wilaya?: string;
  daira?: string;
  commune?: string;
  codesActivite?: string;
  nif: string;
  nis: string;
  rc: string;
  ai: string;
  articleImposition?: string;
  exercice: string;
  regime: 'REEL' | 'IFU';
  typeImpots?: 'IRG' | 'IBS';
  tauxIbs?: 19 | 23 | 26; // Réel is G50, IFU is G12
  ifuRate: number; // e.g. 5 for sales, 12 for services
  logo?: string; // Base64 logo
  logoScaleLogin?: number; // Size scale for the logo on login page (percentage)
  logoScaleSidebar?: number; // Size scale for the logo on sidebar (percentage)
  themeColor?: 'GREEN' | 'BLUE' | 'RED' | 'ORANGE' | 'VIOLET' | 'NARDO';
  allowSignUp?: boolean;
  googleAuthEnabled?: boolean;
  googleAuthAutoCreate?: boolean;
  googleAuthDefaultRole?: 'ADMIN' | 'ACCOUNTANT' | 'VIEWER';
}

export interface CompanyListItem {
  id: string;
  ownerId?: string;
  ownerName?: string;
  ownerEmail?: string;
  createdBy?: string;
  creatorName?: string;
  creatorEmail?: string;
  authorizedUsers?: string[];
  nom: string;
  formeJuridique?: string;
  nif: string;
  regime: 'REEL' | 'IFU';
  typeImpots?: 'IRG' | 'IBS';
  tauxIbs?: 19 | 23 | 26;
  exercice: string;
}

export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'ACCOUNTANT' | 'VIEWER' | string;

export interface CustomRole {
  id: string;
  name: string;
  description: string;
  isSystem: boolean;
  permissions: string[];
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  nameAr?: string;
  description: string;
  priceMonthly: number;
  priceYearly: number;
  currency: string; // 'DZD' | 'EUR' | 'USD'
  maxCompanies: number; // -1 for unlimited
  maxFacturesPerMonth: number; // -1 for unlimited
  maxUsers: number; // -1 for unlimited
  features: string[];
  allowExportFEC: boolean;
  allowG50Export: boolean;
  allowBilanTCR: boolean;
  allowModuleVentes?: boolean;
  allowModuleAchats?: boolean;
  isPopular?: boolean;
  isActive: boolean;
  badge?: string;
}

export interface UserSubscription {
  userId: string;
  planId: string;
  planName: string;
  status: 'ACTIVE' | 'TRIAL' | 'EXPIRED' | 'CANCELLED' | 'PENDING';
  billingCycle: 'MONTHLY' | 'YEARLY';
  startDate: string;
  expiresAt: string;
  autoRenew?: boolean;
  monthlyFacturesCount?: number;
  customMaxCompanies?: number;
  customMaxFactures?: number;
  customMaxUsers?: number;
  enableModuleVentes?: boolean;
  enableModuleAchats?: boolean;
  paymentMethod?: string;
  lastPaymentDate?: string;
}

export interface SaaSPlatformSettings {
  platformName: string;
  supportEmail: string;
  currency: string;
  trialDays: number;
  allowPublicRegistration: boolean;
  paymentInstructions: string;
  plans: SubscriptionPlan[];
  moduleVentesEnabled?: boolean;
  moduleAchatsEnabled?: boolean;
  stripeEnabled?: boolean;
  baridiMobEnabled?: boolean;
  bankTransferEnabled?: boolean;
  chargilyEnabled?: boolean;
  chargilyApiKey?: string;
  autoActivateEpayment?: boolean;
  recaptchaV3Enabled?: boolean;
  recaptchaV3SiteKey?: string;
  recaptchaV3SecretKey?: string;
  recaptchaV3MinScore?: number;
  recaptchaV3ProtectAuth?: boolean;
  recaptchaV3ProtectAdmin?: boolean;
  recaptchaV3ProtectCloud?: boolean;
}

export interface ArticleCatalogue {
  id: string;
  reference: string;
  designation: string;
  categorie: 'MARCHANDISE' | 'PRODUIT_FINI' | 'MATIERE_PREMIERE' | 'SERVICE' | 'EQUIPEMENT';
  unite: string; // 'U', 'Lot', 'Kg', 'M', 'Forfait', 'Heure'
  prixAchatHT: number;
  prixVenteHT: number;
  tvaRate: number; // 0, 9, 19
  compteVente: string; // '700', '701', '704', '706'
  compteAchat: string; // '380', '381', '604', '606', '2183'
  stockActuel: number;
  stockMin: number;
}

export interface DevisClient {
  id: string;
  numero: string;
  date: string;
  dateValidite: string;
  clientNom: string;
  clientNIF?: string;
  clientNIS?: string;
  clientRC?: string;
  clientAI?: string;
  clientAdresse?: string;
  items: FactureItem[];
  totalHT: number;
  totalTVA: number;
  totalTTC: number;
  statut: 'BROUILLON' | 'ENVOYE' | 'ACCEPTE' | 'REFUSE' | 'CONVERTI';
  commandeId?: string;
  factureId?: string;
  conditionsReglement?: string;
  notes?: string;
}

export interface CommandeClient {
  id: string;
  numero: string;
  date: string;
  dateLivraisonPrevue?: string;
  clientNom: string;
  clientNIF?: string;
  clientNIS?: string;
  clientRC?: string;
  clientAI?: string;
  items: FactureItem[];
  totalHT: number;
  totalTVA: number;
  totalTTC: number;
  statut: 'EN_ATTENTE' | 'CONFIRMEE' | 'EN_PREPARATION' | 'LIVREE' | 'FACTUREE' | 'ANNULEE';
  devisId?: string;
  bonMagasinId?: string;
  bonMagasinNumero?: string;
  factureId?: string;
  factureNumero?: string;
  notes?: string;
}

export interface ReglementClient {
  id: string;
  numero: string;
  date: string;
  factureId?: string;
  factureNumero: string;
  clientNom: string;
  montant: number;
  modePaiement: 'CASH' | 'BANK' | 'CHEQUE' | 'VIREMENT' | 'CCP';
  referencePaiement?: string;
  compteTresorerie: string; // '512', '515', '53'
  journalEntryId?: string;
  notes?: string;
}

export interface DemandeAchatItem {
  id: string;
  description: string;
  quantity: number;
  estimatedPrice: number;
  categorieAchat?: string;
}

export interface DemandeAchat {
  id: string;
  numero: string;
  date: string;
  demandeur: string;
  departement: string;
  priorite: 'BASSE' | 'NORMALE' | 'HAUTE' | 'URGENTE';
  motif: string;
  fournisseurSuggere?: string;
  items: DemandeAchatItem[];
  totalEstimeHT: number;
  statut: 'EN_ATTENTE' | 'APPROUVEE' | 'COMMANDEE' | 'REJETEE';
  bonCommandeId?: string;
  bonCommandeNumero?: string;
  notes?: string;
}

export interface BonCommandeFournisseur {
  id: string;
  numero: string;
  date: string;
  dateLivraisonPrevue?: string;
  fournisseurNom: string;
  fournisseurNIF?: string;
  fournisseurNIS?: string;
  fournisseurRC?: string;
  fournisseurAI?: string;
  items: FactureItem[];
  categorieAchat?: string;
  totalHT: number;
  totalTVA: number;
  totalTTC: number;
  statut: 'BROUILLON' | 'ENVOYE' | 'CONFIRME' | 'RECEPTIONNE' | 'FACTURE' | 'ANNULE';
  demandeAchatId?: string;
  bonReceptionId?: string;
  bonReceptionNumero?: string;
  factureId?: string;
  factureNumero?: string;
  conditionsPaiement?: string;
  notes?: string;
}

export interface ReglementFournisseur {
  id: string;
  numero: string;
  date: string;
  factureId?: string;
  factureNumero: string;
  fournisseurNom: string;
  montant: number;
  modePaiement: 'CASH' | 'BANK' | 'CHEQUE' | 'VIREMENT' | 'TRAITE';
  referencePaiement?: string;
  compteTresorerie: string; // '512', '515', '53'
  journalEntryId?: string;
  notes?: string;
}

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  phone?: string;
  role: UserRole;
  createdAt: string;
  googleEmail?: string;
  createdBy?: string;
}

export interface DatabaseState {
  comptes: Compte[];
  ecritures: Ecriture[];
  factures: Facture[];
  bonsMagasin?: BonMagasin[];
  catalogueArticles?: ArticleCatalogue[];
  devisClients?: DevisClient[];
  commandesClients?: CommandeClient[];
  reglementsClients?: ReglementClient[];
  demandesAchats?: DemandeAchat[];
  bonsCommandeFournisseurs?: BonCommandeFournisseur[];
  reglementsFournisseurs?: ReglementFournisseur[];
  enterprise: EnterpriseInfo;
  declarationsG50?: DeclarationG50[];
  activeCompanyId?: string;
  noCompany?: boolean;
  companiesList?: CompanyListItem[];
  users?: Omit<User, 'passwordHash'>[];
  roles?: CustomRole[];
  saasSettings?: SaaSPlatformSettings;
  activeUserSubscription?: UserSubscription;
  allSubscriptions?: UserSubscription[];
  cloudflare?: CloudflareServiceConfig;
}

export interface CloudflareServiceConfig {
  enabled: boolean;
  zoneId?: string;
  apiToken?: string;
  accountEmail?: string;
  accountId?: string;
  domain?: string;
  cdnEnabled: boolean;
  sslMode: 'off' | 'flexible' | 'full' | 'strict';
  underAttackMode: boolean;
  turnstileEnabled: boolean;
  turnstileSiteKey?: string;
  turnstileSecretKey?: string;
  recaptchaV3Enabled?: boolean;
  recaptchaV3SiteKey?: string;
  recaptchaV3SecretKey?: string;
  recaptchaV3MinScore?: number;
  r2StorageEnabled: boolean;
  r2BucketName?: string;
  r2AccessKeyId?: string;
  r2SecretAccessKey?: string;
  r2PublicDomain?: string;
  speedOptimizationEnabled: boolean;
  securityWafEnabled: boolean;
  geoRestrictionMode: 'OFF' | 'ALGERIA_ONLY' | 'BLOCK_HIGH_RISK';
  analyticsEnabled: boolean;
  devModeEnabled?: boolean;
  lastPurgedAt?: string;
  lastTestedAt?: string;
}

export interface DeclarationG50 {
  id: string;
  month: string;
  dateDeclaration: string;
  chiffreAffaire: number;
  tap: number;
  tvaCollectee: number;
  tvaDeductible: number;
  tvaAPayer: number;
  irgSalaires: number;
  totalAPayer: number;
  status: 'DRAFT' | 'FINAL';
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  companyId: string;
  action: "CREATE" | "UPDATE" | "DELETE";
  entityType: "FACTURE" | "ECRITURE";
  entityId: string;
  details: string;
  previousState?: any;
  newState?: any;
}

export interface DeclarationG12 {
  id: string;
  year: string;
  dateDeclaration: string;
  salesTurnover: number;
  servicesTurnover: number;
  salesTax: number;
  servicesTax: number;
  totalTax: number;
  status: 'FINAL';
}

export interface SupportTicketMessage {
  id: string;
  senderId: string;
  senderName: string;
  message: string;
  createdAt: string;
  isAdminResponse: boolean;
}

export interface SupportTicket {
  id: string;
  companyId: string;
  userId: string;
  userName: string;
  subject: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  messages: SupportTicketMessage[];
  createdAt: string;
  updatedAt: string;
}
