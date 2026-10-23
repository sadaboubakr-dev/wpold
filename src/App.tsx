/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, lazy, Suspense } from 'react';
import { DatabaseState, Compte, Facture, Ecriture, EnterpriseInfo, BonMagasin, EcritureLigne } from './types';
const Dashboard = lazy(() => import('./components/Dashboard'));

// Code-split heavy tabs to drastically speed up mobile rendering & reduce RAM usage
const PlanComptable = lazy(() => import('./components/PlanComptable'));
const Factures = lazy(() => import('./components/Factures'));
const BonsMagasin = lazy(() => import('./components/BonsMagasin').then(m => ({ default: m.BonsMagasin })));
const GestionVentes = lazy(() => import('./components/GestionVentes'));
const GestionAchats = lazy(() => import('./components/GestionAchats'));
const Ecritures = lazy(() => import('./components/Ecritures'));
const GrandLivre = lazy(() => import('./components/GrandLivre'));
const BilanTCR = lazy(() => import('./components/BilanTCR'));
const G50 = lazy(() => import('./components/G50'));
const G12 = lazy(() => import('./components/G12'));
const Settings = lazy(() => import('./components/Settings'));
const ThemesSettings = lazy(() => import('./components/ThemesSettings'));
const AuditLogView = lazy(() => import('./components/AuditLogView'));
const Companies = lazy(() => import('./components/Companies'));
const Users = lazy(() => import('./components/Users'));
const Tiers = lazy(() => import('./components/Tiers'));
const SaaSPlans = lazy(() => import('./components/SaaSPlans'));
const SuperAdminSaaS = lazy(() => import('./components/SuperAdminSaaS'));
const InstallPWA = lazy(() => import('./components/InstallPWA'));
const SupportTicketsDialog = lazy(() => import('./components/SupportTicketsDialog'));
const MarketingLanding = lazy(() => import('./components/MarketingLanding').then(module => ({ default: module.MarketingLanding })));
import { Building2 } from 'lucide-react';
import UpgradePlanModal from './components/UpgradePlanModal';
import { useI18n } from './i18n';
import { useAuth } from './contexts/AuthContext';
import { DEFAULT_COMPTES, DEFAULT_ENTERPRISE, DEFAULT_FACTURES, DEFAULT_ECRITURES, DEFAULT_CATALOGUE_ARTICLES, DEFAULT_DEVIS_CLIENTS, DEFAULT_COMMANDES_CLIENTS, DEFAULT_REGLEMENTS_CLIENTS, DEFAULT_DEMANDES_ACHATS, DEFAULT_BONS_COMMANDE_FOURNISSEURS, DEFAULT_REGLEMENTS_FOURNISSEURS } from './defaultData';
import { parseJsonSafe } from './utils/apiUtils';
import { normalizeLogoScale, getCleanLogoUrl } from './utils/logoUtils';

// Emotion / RTL Imports
import { CacheProvider } from '@emotion/react';
import createCache from '@emotion/cache';
import { prefixer } from 'stylis';
import rtlPlugin from 'stylis-plugin-rtl';

// Material UI Imports
import {
  ThemeProvider,
  createTheme,
  Direction,
  CssBaseline,
  Box,
  Drawer as MuiDrawer,
  AppBar as MuiAppBar,
  Toolbar,
  Typography,
  IconButton,
  Button as MuiButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  CircularProgress,
  LinearProgress,
  Alert,
  Select,
  MenuItem,
  FormControl,
  Paper,
  useMediaQuery,
  Menu,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Collapse
} from '@mui/material';

import {
  Dashboard as DashboardIcon,
  MenuBook as BookIcon,
  ReceiptLong as FileIcon,
  Inventory as WarehouseIcon,
  People as UsersIcon,
  Calculate as CalcIcon,
  AccountBalance as LandmarkIcon,
  EmojiEvents as AwardIcon,
  Balance as ScaleIcon,
  VerifiedUser as ShieldIcon,
  Business as BuildingIcon,
  Settings as SettingsIcon,
  Group as GroupIcon,
  Menu as MenuIcon,
  HelpOutlined as HelpIcon,
  Close as CloseIcon,
  LightMode as SunIcon,
  DarkMode as MoonIcon,
  Info as InfoIcon,
  Sync as SyncIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  ArrowDropDown as ArrowDropDownIcon,
  Add as AddIcon,
  Logout as LogoutIcon,
  History as HistoryIcon,
  Stars as StarsIcon,
  AdminPanelSettings as SuperAdminIcon,
  ExpandLess,
  ExpandMore,
  Palette as PaletteIcon,
  Language as LanguageIcon,
  Home as HomeIcon,
  CheckCircle as CheckCircleIcon,
  ShoppingCart as ShoppingCartIcon,
  LocalShipping as LocalShippingIcon
} from '@mui/icons-material';

const drawerWidth = 280;

// High-fidelity SVG of the Algerian Flag
const AlgerianFlagIcon = () => (
  <svg width="24" height="16" viewBox="0 0 24 16" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ borderRadius: '3px', border: '1px solid rgba(0,0,0,0.15)', flexShrink: 0, display: 'inline-block', verticalAlign: 'middle' }}>
    <rect width="12" height="16" fill="#007A3D"/>
    <rect x="12" width="12" height="16" fill="#FFFFFF"/>
    {/* Crescent and Star in Red */}
    <path d="M14.5 11C16.1569 11 17.5 9.65685 17.5 8C17.5 6.34315 16.1569 5 14.5 5C13.5654 5 12.7383 5.42761 12.1931 6.10103C12.0691 5.9189 12 5.69837 12 5.46154C12 4.65438 12.8395 4 13.875 4C15.877 4 17.5 5.79086 17.5 8C17.5 10.2091 15.877 12 13.875 12C12.8395 12 12 11.3456 12 10.5385C12 10.3016 12.0691 10.0811 12.1931 9.89897C12.7383 10.5724 13.5654 11 14.5 11Z" fill="#D21034" transform="translate(-1, 0)"/>
    <polygon points="15.5,6.2 16,7.5 17.3,7.5 16.2,8.3 16.6,9.6 15.5,8.8 14.4,9.6 14.8,8.3 13.7,7.5 15,7.5" fill="#D21034" transform="translate(-0.5, 0.2)"/>
  </svg>
);

// Dynamic MUI Theme Builder matching Algerian SCF look
const getMuiTheme = (mode: 'light' | 'dark', direction: Direction = 'ltr', themeColor: string = 'GREEN') => {
  const primaryColors = {
    GREEN: '#007A3D',
    BLUE: '#2563eb',
    RED: '#dc2626',
    ORANGE: '#ea580c',
    VIOLET: '#7c3aed',
    NARDO: '#808487',
  };
  const mainColor = primaryColors[themeColor as keyof typeof primaryColors] || '#007A3D';

  return createTheme({
    direction,
    palette: {
      mode,
      primary: {
        main: mainColor,
        contrastText: '#ffffff',
      },
      secondary: {
        main: '#D21034', // Algerian Red
      },
      background: {
        default: mode === 'dark' ? '#09090b' : '#f8fafc',
        paper: mode === 'dark' ? '#18181b' : '#ffffff',
      },
      text: {
        primary: mode === 'dark' ? '#fafafa' : '#0f172a',
        secondary: mode === 'dark' ? '#a1a1aa' : '#475569',
      },
      divider: mode === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)',
    },
    shape: {
      borderRadius: 14,
    },
    typography: {
      fontFamily: '"Cairo", "Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      allVariants: {
        color: mode === 'dark' ? '#fafafa' : '#0f172a',
      },
      h1: {
        color: mode === 'dark' ? '#ffffff' : '#0f172a',
        fontWeight: 800,
      },
      h2: {
        color: mode === 'dark' ? '#ffffff' : '#0f172a',
        fontWeight: 800,
      },
      h3: {
        color: mode === 'dark' ? '#ffffff' : '#0f172a',
        fontWeight: 700,
      },
      h4: {
        color: mode === 'dark' ? '#ffffff' : '#0f172a',
        fontWeight: 700,
      },
      h5: {
        color: mode === 'dark' ? '#ffffff' : '#0f172a',
        fontWeight: 700,
      },
      h6: {
        color: mode === 'dark' ? '#ffffff' : '#0f172a',
        fontWeight: 800,
        letterSpacing: '-0.025em',
      },
      button: {
        textTransform: 'none',
        fontWeight: 600,
        fontSize: '0.85rem',
      },
      subtitle1: {
        color: mode === 'dark' ? 'rgba(255, 255, 255, 0.85)' : 'rgba(0, 0, 0, 0.7)',
        fontWeight: 600,
      },
      body1: {
        fontSize: '0.925rem',
      },
      body2: {
        fontSize: '0.825rem',
      },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          '::selection': {
            backgroundColor: 'var(--color-primary) !important',
            color: '#ffffff !important',
          },
          '::-moz-selection': {
            backgroundColor: 'var(--color-primary) !important',
            color: '#ffffff !important',
          },
          '*::selection': {
            backgroundColor: 'var(--color-primary) !important',
            color: '#ffffff !important',
          },
          '*::-moz-selection': {
            backgroundColor: 'var(--color-primary) !important',
            color: '#ffffff !important',
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            padding: '8px 16px',
            boxShadow: 'none',
            '&:hover': {
              boxShadow: 'none',
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            borderRadius: 16,
            border: mode === 'dark' ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)',
            boxShadow: mode === 'dark' 
              ? '0 4px 20px rgba(0,0,0,0.4)' 
              : '0 4px 20px rgba(0,0,0,0.03)',
          },
        },
      },
    },
  });
};

interface DemoDB {
  activeCompanyId: string;
  users: any[];
  companies: {
    [id: string]: {
      id: string;
      enterprise: any;
      comptes: any[];
      ecritures: any[];
      factures: any[];
      declarationsG50?: any[];
      declarationsG12?: any[];
    };
  };
}

const getDemoDB = (): DemoDB => {
  const stored = localStorage.getItem('accounting_demo_db');
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.error('Error parsing demo DB', e);
    }
  }
  const initial: DemoDB = {
    activeCompanyId: 'default',
    users: [{
      id: 'demo-admin',
      name: 'Utilisateur Démo',
      email: 'demo@accounting.local',
      role: 'ADMIN',
      createdAt: new Date().toISOString()
    }],
    companies: {
      default: {
        id: 'default',
        enterprise: DEFAULT_ENTERPRISE,
        comptes: DEFAULT_COMPTES,
        ecritures: DEFAULT_ECRITURES,
        factures: DEFAULT_FACTURES
      }
    }
  };
  localStorage.setItem('accounting_demo_db', JSON.stringify(initial));
  return initial;
};

const saveDemoDB = (db: DemoDB) => {
  localStorage.setItem('accounting_demo_db', JSON.stringify(db));
};

const handleDemoRequest = async (urlStr: string, init?: RequestInit): Promise<Response> => {
  const method = init?.method?.toUpperCase() || 'GET';
  const db = getDemoDB();
  const activeCompany = db.companies[db.activeCompanyId] || Object.values(db.companies)[0];
  
  let body: any = {};
  if (init?.body) {
    try {
      if (typeof init.body === 'string') {
        body = JSON.parse(init.body);
      }
    } catch (e) {}
  }

  let responseData: any = null;
  let status = 200;

  if (urlStr.includes('/api/auth/me')) {
    responseData = {
      success: true,
      user: {
        id: 'demo-admin',
        name: 'Utilisateur Démo',
        email: 'demo@accounting.local',
        role: 'ADMIN',
        createdAt: new Date().toISOString()
      }
    };
  } else if (urlStr.includes('/api/db')) {
    responseData = {
      comptes: activeCompany.comptes,
      enterprise: activeCompany.enterprise,
      factures: activeCompany.factures,
      ecritures: activeCompany.ecritures,
      catalogueArticles: (activeCompany as any).catalogueArticles || DEFAULT_CATALOGUE_ARTICLES,
      devisClients: (activeCompany as any).devisClients || DEFAULT_DEVIS_CLIENTS,
      commandesClients: (activeCompany as any).commandesClients || DEFAULT_COMMANDES_CLIENTS,
      reglementsClients: (activeCompany as any).reglementsClients || DEFAULT_REGLEMENTS_CLIENTS,
      demandesAchats: (activeCompany as any).demandesAchats || DEFAULT_DEMANDES_ACHATS,
      bonsCommandeFournisseurs: (activeCompany as any).bonsCommandeFournisseurs || DEFAULT_BONS_COMMANDE_FOURNISSEURS,
      reglementsFournisseurs: (activeCompany as any).reglementsFournisseurs || DEFAULT_REGLEMENTS_FOURNISSEURS,
      activeCompanyId: db.activeCompanyId,
      companiesList: Object.values(db.companies).map(c => ({
        id: c.id,
        nom: c.enterprise.nom,
        nif: c.enterprise.nif,
        regime: c.enterprise.regime,
        exercice: c.enterprise.exercice
      }))
    };
  } else if (urlStr.includes('/api/enterprise')) {
    if (method === 'POST') {
      activeCompany.enterprise = { ...activeCompany.enterprise, ...body };
      saveDemoDB(db);
    }
    responseData = activeCompany.enterprise;
  } else if (urlStr.includes('/api/comptes')) {
    const parts = urlStr.split('/');
    const lastPart = parts[parts.length - 1];
    const isSingleCompte = lastPart !== 'comptes' && lastPart !== '';
    
    if (isSingleCompte) {
      const numero = lastPart.split('?')[0];
      if (method === 'DELETE') {
        activeCompany.comptes = activeCompany.comptes.filter(c => c.numero !== numero);
        saveDemoDB(db);
        responseData = { success: true };
      } else if (method === 'PUT') {
        activeCompany.comptes = activeCompany.comptes.map(c => c.numero === numero ? { ...c, ...body } : c);
        saveDemoDB(db);
        responseData = { success: true, compte: body };
      } else {
        responseData = activeCompany.comptes.find(c => c.numero === numero) || null;
      }
    } else {
      if (method === 'POST') {
        const exist = activeCompany.comptes.some(c => c.numero === body.numero);
        if (exist) {
          status = 400;
          responseData = { error: 'Compte existant.' };
        } else {
          activeCompany.comptes.push(body);
          saveDemoDB(db);
          responseData = { success: true, compte: body };
        }
      } else {
        responseData = activeCompany.comptes;
      }
    }
  } else if (urlStr.includes('/api/ecritures')) {
    const parts = urlStr.split('/');
    const lastPart = parts[parts.length - 1];
    const isSingleEcriture = lastPart !== 'ecritures' && lastPart !== '';
    
    if (isSingleEcriture) {
      const id = lastPart.split('?')[0];
      if (method === 'DELETE') {
        activeCompany.ecritures = activeCompany.ecritures.filter(e => e.id !== id);
        saveDemoDB(db);
        responseData = { success: true };
      } else if (method === 'PUT') {
        activeCompany.ecritures = activeCompany.ecritures.map(e => e.id === id ? { ...e, ...body } : e);
        saveDemoDB(db);
        responseData = { success: true, ecriture: body };
      } else {
        responseData = activeCompany.ecritures.find(e => e.id === id) || null;
      }
    } else {
      if (method === 'POST') {
        const newEcriture = { ...body, id: body.id || Math.random().toString(36).substr(2, 9) };
        activeCompany.ecritures.push(newEcriture);
        saveDemoDB(db);
        responseData = { success: true, ecriture: newEcriture };
      } else {
        responseData = activeCompany.ecritures;
      }
    }
  } else if (urlStr.includes('/api/factures')) {
    const parts = urlStr.split('/');
    const lastPart = parts[parts.length - 1];
    
    if (urlStr.includes('/comptabiliser')) {
      const id = parts[parts.indexOf('factures') + 1];
      const facture = activeCompany.factures.find(f => f.id === id);
      if (facture) {
        facture.comptabilisee = true;
        saveDemoDB(db);
        responseData = { success: true, facture };
      } else {
        status = 404;
        responseData = { error: 'Facture non trouvée' };
      }
    } else {
      const isSingleFacture = lastPart !== 'factures' && lastPart !== '';
      if (isSingleFacture) {
        const id = lastPart.split('?')[0];
        if (method === 'DELETE') {
          activeCompany.factures = activeCompany.factures.filter(f => f.id !== id);
          saveDemoDB(db);
          responseData = { success: true };
        } else if (method === 'PUT') {
          activeCompany.factures = activeCompany.factures.map(f => f.id === id ? { ...f, ...body } : f);
          saveDemoDB(db);
          responseData = { success: true, facture: body };
        } else {
          responseData = activeCompany.factures.find(f => f.id === id) || null;
        }
      } else {
        if (method === 'POST') {
          const newFacture = { ...body, id: body.id || Math.random().toString(36).substr(2, 9) };
          activeCompany.factures.push(newFacture);
          saveDemoDB(db);
          responseData = { success: true, facture: newFacture };
        } else {
          responseData = activeCompany.factures;
        }
      }
    }
  } else if (urlStr.includes('/api/declarations-g50')) {
    if (!activeCompany.declarationsG50) {
      activeCompany.declarationsG50 = [];
    }
    const parts = urlStr.split('/');
    const lastPart = parts[parts.length - 1];
    const isSingle = lastPart !== 'declarations-g50' && lastPart !== '' && !lastPart.includes('?');

    if (isSingle) {
      const id = lastPart.split('?')[0];
      if (method === 'DELETE') {
        activeCompany.declarationsG50 = activeCompany.declarationsG50.filter((d: any) => String(d.id) !== String(id));
        saveDemoDB(db);
        responseData = { success: true };
      } else if (method === 'PUT') {
        activeCompany.declarationsG50 = activeCompany.declarationsG50.map((d: any) => String(d.id) === String(id) ? { ...d, ...body } : d);
        saveDemoDB(db);
        responseData = { success: true, declaration: body };
      } else {
        responseData = activeCompany.declarationsG50.find((d: any) => String(d.id) === String(id)) || null;
      }
    } else {
      if (method === 'POST') {
        const newDec = { ...body, id: body.id || Date.now().toString(), dateDeclaration: body.dateDeclaration || new Date().toISOString() };
        // Check if month already exists
        const normMonth = newDec.month;
        const existingIndex = activeCompany.declarationsG50.findIndex((d: any) => d.month === normMonth);
        if (existingIndex !== -1) {
          activeCompany.declarationsG50[existingIndex] = { ...activeCompany.declarationsG50[existingIndex], ...newDec };
        } else {
          activeCompany.declarationsG50.push(newDec);
        }
        saveDemoDB(db);
        responseData = { success: true, declaration: newDec };
      } else {
        responseData = activeCompany.declarationsG50 || [];
      }
    }
  } else if (urlStr.includes('/api/declarations-g12')) {
    if (!activeCompany.declarationsG12) {
      activeCompany.declarationsG12 = [];
    }
    if (method === 'POST') {
      const newDec = { ...body, id: body.id || Date.now().toString(), dateDeclaration: body.dateDeclaration || new Date().toISOString() };
      activeCompany.declarationsG12.push(newDec);
      saveDemoDB(db);
      responseData = { success: true, declaration: newDec };
    } else {
      responseData = activeCompany.declarationsG12 || [];
    }
  } else if (urlStr.includes('/api/companies/select')) {
    db.activeCompanyId = body.companyId;
    saveDemoDB(db);
    responseData = { success: true };
  } else if (urlStr.includes('/api/companies')) {
    if (method === 'POST') {
      const newId = body.id || Math.random().toString(36).substr(2, 9);
      db.companies[newId] = {
        id: newId,
        enterprise: {
          nom: body.nom,
          nif: body.nif || '',
          regime: body.regime || 'REEL',
          exercice: body.exercice || new Date().getFullYear().toString(),
          adresse: '',
          nis: '',
          rc: '',
          ai: '',
          telephone: '',
          email: ''
        },
        comptes: DEFAULT_COMPTES,
        ecritures: [],
        factures: []
      };
      db.activeCompanyId = newId;
      saveDemoDB(db);
      responseData = { success: true, companyId: newId };
    } else {
      responseData = Object.values(db.companies);
    }
  } else if (urlStr.includes('/api/ventes/data')) {
    if (Array.isArray(body.catalogueArticles)) (activeCompany as any).catalogueArticles = body.catalogueArticles;
    if (Array.isArray(body.devisClients)) (activeCompany as any).devisClients = body.devisClients;
    if (Array.isArray(body.commandesClients)) (activeCompany as any).commandesClients = body.commandesClients;
    if (Array.isArray(body.reglementsClients)) (activeCompany as any).reglementsClients = body.reglementsClients;
    if (body.createEcriture) activeCompany.ecritures.push(body.createEcriture);
    saveDemoDB(db);
    responseData = {
      success: true,
      catalogueArticles: (activeCompany as any).catalogueArticles || DEFAULT_CATALOGUE_ARTICLES,
      devisClients: (activeCompany as any).devisClients || DEFAULT_DEVIS_CLIENTS,
      commandesClients: (activeCompany as any).commandesClients || DEFAULT_COMMANDES_CLIENTS,
      reglementsClients: (activeCompany as any).reglementsClients || DEFAULT_REGLEMENTS_CLIENTS,
      ecritures: activeCompany.ecritures
    };
  } else if (urlStr.includes('/api/achats/data')) {
    if (Array.isArray(body.demandesAchats)) (activeCompany as any).demandesAchats = body.demandesAchats;
    if (Array.isArray(body.bonsCommandeFournisseurs)) (activeCompany as any).bonsCommandeFournisseurs = body.bonsCommandeFournisseurs;
    if (Array.isArray(body.reglementsFournisseurs)) (activeCompany as any).reglementsFournisseurs = body.reglementsFournisseurs;
    if (body.createEcriture) activeCompany.ecritures.push(body.createEcriture);
    saveDemoDB(db);
    responseData = {
      success: true,
      demandesAchats: (activeCompany as any).demandesAchats || DEFAULT_DEMANDES_ACHATS,
      bonsCommandeFournisseurs: (activeCompany as any).bonsCommandeFournisseurs || DEFAULT_BONS_COMMANDE_FOURNISSEURS,
      reglementsFournisseurs: (activeCompany as any).reglementsFournisseurs || DEFAULT_REGLEMENTS_FOURNISSEURS,
      ecritures: activeCompany.ecritures
    };
  } else if (urlStr.includes('/api/reset')) {
    localStorage.removeItem('accounting_demo_db');
    responseData = { success: true };
  } else {
    responseData = { success: true };
  }

  return new Response(JSON.stringify(responseData), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
};

export default function App() {
  const { token, logout, user } = useAuth();

  const getFallbackDatabaseState = (): DatabaseState => {
    try {
      const cached = localStorage.getItem('accounting_last_cached_db');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.comptes && parsed.enterprise) {
          return parsed;
        }
      }
    } catch (_) {}

    try {
      const demoDb = getDemoDB();
      const active = demoDb.companies[demoDb.activeCompanyId] || Object.values(demoDb.companies)[0];
      return {
        comptes: active?.comptes || DEFAULT_COMPTES,
        enterprise: active?.enterprise || DEFAULT_ENTERPRISE,
        factures: active?.factures || DEFAULT_FACTURES,
        ecritures: active?.ecritures || DEFAULT_ECRITURES,
        declarationsG50: active?.declarationsG50 || [],
        activeCompanyId: demoDb.activeCompanyId || 'default',
        companiesList: Object.values(demoDb.companies || {}).map(c => ({
          id: c.id,
          nom: c.enterprise?.nom || 'Entreprise',
          nif: c.enterprise?.nif || '',
          regime: c.enterprise?.regime || 'REEL',
          exercice: c.enterprise?.exercice || '2026'
        }))
      };
    } catch (_) {
      return {
        comptes: DEFAULT_COMPTES,
        enterprise: DEFAULT_ENTERPRISE,
        factures: DEFAULT_FACTURES,
        ecritures: DEFAULT_ECRITURES,
        activeCompanyId: 'default',
        companiesList: [{
          id: 'default',
          nom: DEFAULT_ENTERPRISE.nom,
          nif: DEFAULT_ENTERPRISE.nif,
          regime: DEFAULT_ENTERPRISE.regime,
          exercice: DEFAULT_ENTERPRISE.exercice
        }]
      };
    }
  };

  const [db, setDb] = useState<DatabaseState | null>(null);

  const fetchWithAuth = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr = typeof input === 'string' ? input : (input as any).url || '';
    if (token === 'demo-token-12345') {
      return handleDemoRequest(urlStr, init);
    }

    const headers = new Headers(init?.headers);
    if (!headers.has('Accept')) {
      headers.set('Accept', 'application/json');
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    if (db?.activeCompanyId && !headers.has('X-Company-Id')) {
      headers.set('X-Company-Id', db.activeCompanyId);
    }

    try {
      const response = await fetch(input, { ...init, headers });
      const contentType = (response.headers.get('content-type') || '').toLowerCase();

      // Intercept HTML fallback/error pages for API requests to prevent JSON parse errors
      if (urlStr.includes('/api/')) {
        if (contentType.includes('text/html') || (!contentType.includes('application/json') && !response.ok)) {
          return new Response(JSON.stringify({ error: 'Service initializing' }), {
            status: response.status === 200 ? 503 : response.status,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }

      if (response.status === 403) {
        const cloned = response.clone();
        cloned.json().then(data => {
           if (data?.upgradeRequired) {
              window.dispatchEvent(new CustomEvent("upgrade-required", { detail: data }));
           }
        }).catch(() => {});
      }

      if (response.status === 401) {
        logout();
      }
      return response;
    } catch {
      return new Response(JSON.stringify({ error: 'Offline fallback active' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  };

  const { t, lang, setLang } = useI18n();
  let theme: any = 'light';
  const isMobile = useMediaQuery('(max-width: 899px)');
  const [activeTab, setActiveTab] = useState<string>('DASHBOARD');
  const [externalViewFactureId, setExternalViewFactureId] = useState<string | null>(null);
  const [externalViewBonId, setExternalViewBonId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);


  const [upgradeAlert, setUpgradeAlert] = useState<{
    show: boolean;
    message?: string;
    limitType?: string;
    currentLimit?: number;
    currentPlanName?: string;
  }>({ show: false, message: "" });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);

  const [companyMenuAnchor, setCompanyMenuAnchor] = useState<null | HTMLElement>(null);
  const isCompanyMenuOpen = Boolean(companyMenuAnchor);
  useEffect(() => {
    const handleUpgradeRequired = (e: any) => {
      const detail = e.detail;
      if (typeof detail === 'string') {
        setUpgradeAlert({ show: true, message: detail });
      } else if (detail && typeof detail === 'object') {
        setUpgradeAlert({
          show: true,
          message: detail.error || detail.message || '',
          limitType: detail.limitType,
          currentLimit: detail.currentLimit,
          currentPlanName: detail.currentPlan || detail.currentPlanName
        });
      } else {
        setUpgradeAlert({ show: true, message: "Limite de votre abonnement atteinte." });
      }
    };
    window.addEventListener("upgrade-required", handleUpgradeRequired);
    return () => window.removeEventListener("upgrade-required", handleUpgradeRequired);
  }, []);

  const handleOpenCompanyMenu = (event: React.MouseEvent<HTMLElement>) => {
    setCompanyMenuAnchor(event.currentTarget);
  };
  const handleCloseCompanyMenu = () => {
    setCompanyMenuAnchor(null);
  };

  const [exerciceMenuAnchor, setExerciceMenuAnchor] = useState<null | HTMLElement>(null);
  const isExerciceMenuOpen = Boolean(exerciceMenuAnchor);
  const handleOpenExerciceMenu = (event: React.MouseEvent<HTMLElement>) => {
    setExerciceMenuAnchor(event.currentTarget);
  };
  const handleCloseExerciceMenu = () => {
    setExerciceMenuAnchor(null);
  };

  const [languageMenuAnchor, setLanguageMenuAnchor] = useState<null | HTMLElement>(null);
  const isLanguageMenuOpen = Boolean(languageMenuAnchor);
  const handleOpenLanguageMenu = (event: React.MouseEvent<HTMLElement>) => {
    setLanguageMenuAnchor(event.currentTarget);
  };
  const handleCloseLanguageMenu = () => {
    setLanguageMenuAnchor(null);
  };
  const handleSelectLanguage = (selectedLang: 'fr' | 'ar') => {
    setLang(selectedLang);
    handleCloseLanguageMenu();
  };

  
  // High-performance cache for the stringified DB representation to skip redundant JSON serialization
  const dbStringCache = React.useRef<string>('');


  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const payment = params.get('payment');
      if (payment === 'success') {
        const planId = params.get('planId');
        const billingCycle = params.get('billingCycle');
        
        if (planId && token) {
          // Confirm the payment
          fetch('/api/saas/subscribe', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify({ planId, billingCycle, isPaymentConfirmed: true })
          }).then(res => res.json()).then(data => {
             console.log("Paiement confirmé, abonnement activé.", data);
             // Remove query params
             window.history.replaceState({}, document.title, window.location.pathname);
          }).catch(console.error);
        }
      } else if (payment === 'failure') {
        setError("Le paiement Chargily a échoué ou a été annulé.");
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, [token]);



  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('light');
    root.classList.remove('dark');
    localStorage.setItem('theme', 'light');

    // Remove any existing theme- classes
    const themeClasses = Array.from(root.classList).filter(c => c.startsWith('theme-'));
    themeClasses.forEach(c => root.classList.remove(c));

    // Apply the active company's theme color if it exists and isn't GREEN (the default)
    const currentThemeColor = db?.enterprise?.themeColor;
    if (currentThemeColor && currentThemeColor !== 'GREEN') {
      root.classList.add(`theme-${currentThemeColor.toLowerCase()}`);
    }
  }, [theme, db?.enterprise?.themeColor]);

  

  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'error'>('synced');
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');

  const handleGoToDashboard = React.useCallback(() => setActiveTab('DASHBOARD'), []);
  const handleGoToSubscription = React.useCallback(() => setActiveTab('SUBSCRIPTION'), []);

  // Background/silent DB synchronization function with optimized O(1) string comparison cache
  const syncDB = async (silent = true) => {
    if (!silent) {
      setSyncStatus('syncing');
    }
    try {
      const response = await fetchWithAuth('/api/db');
      if (response.ok) {
        const data = await parseJsonSafe<DatabaseState>(response);
        if (data && data.comptes && data.enterprise) {
          const newDbStr = JSON.stringify({
            factures: data.factures,
            ecritures: data.ecritures,
            comptes: data.comptes,
            enterprise: data.enterprise,
            activeCompanyId: data.activeCompanyId
          });

          if (dbStringCache.current !== newDbStr) {
            dbStringCache.current = newDbStr;
            setDb(data);
          }
          localStorage.setItem('accounting_last_cached_db', JSON.stringify(data));
          setSyncStatus('synced');
          const now = new Date();
          setLastSyncedAt(now.toLocaleTimeString(lang === 'ar' ? 'ar-DZ' : 'fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
          return;
        }
      }
      if (!silent) setSyncStatus('error');
    } catch {
      if (!silent) setSyncStatus('error');
    }
  };

  // Fetch full DB state from API with retry mechanism and graceful offline fallback
  const fetchDB = async (attemptsLeft = 3, delay = 1500) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetchWithAuth('/api/db');
      if (response.ok) {
        const data = await parseJsonSafe<DatabaseState>(response);
        if (data && data.comptes && data.enterprise) {
          const newDbStr = JSON.stringify({
            factures: data.factures,
            ecritures: data.ecritures,
            comptes: data.comptes,
            enterprise: data.enterprise,
            activeCompanyId: data.activeCompanyId
          });
          dbStringCache.current = newDbStr;
          setDb(data);
          localStorage.setItem('accounting_last_cached_db', JSON.stringify(data));
          setSyncStatus('synced');
          const now = new Date();
          setLastSyncedAt(now.toLocaleTimeString(lang === 'ar' ? 'ar-DZ' : 'fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
          setIsLoading(false);
          return;
        }
      }

      if (attemptsLeft > 1) {
        await new Promise(resolve => setTimeout(resolve, delay));
        return fetchDB(attemptsLeft - 1, delay * 1.5);
      }

      // Recover gracefully with cached/default database state
      const fallback = getFallbackDatabaseState();
      setDb(fallback);
      setSyncStatus('error');
    } catch {
      if (attemptsLeft > 1) {
        await new Promise(resolve => setTimeout(resolve, delay));
        return fetchDB(attemptsLeft - 1, delay * 1.5);
      }
      const fallback = getFallbackDatabaseState();
      setDb(fallback);
      setSyncStatus('error');
    } finally {
      setIsLoading(false);
    }
  };


  useEffect(() => {
    fetchDB();
  }, []);

  // Set up Server-Sent Events (SSE) for live synchronization

  useEffect(() => {
    if (!token) return;

    let eventSource: EventSource | null = null;
    let reconnectTimeout: ReturnType<typeof setTimeout>;

    const connectSSE = () => {
      eventSource = new EventSource(`/api/db/live?token=${encodeURIComponent(token)}`);

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.event === 'db_update') {
            // Fetch latest db state quietly
            if (document.visibilityState === 'visible') {
              syncDB(true);
            }
          }
        } catch {
          // Ignore SSE parse errors safely
        }
      };

      eventSource.onerror = () => {
        eventSource?.close();
        // Reconnect after 3 seconds
        reconnectTimeout = setTimeout(connectSSE, 3000);
      };
    };

    connectSSE();

    return () => {
      if (eventSource) eventSource.close();
      clearTimeout(reconnectTimeout);
    };
  }, [token, lang]);

  // Account Handlers
  const handleAddOrUpdateCompte = async (compte: Compte): Promise<boolean> => {
    try {
      const response = await fetchWithAuth('/api/comptes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(compte)
      });
      if (response.ok) {
        const data = await parseJsonSafe<any>(response);
        if (db && data && data.comptes) {
          setDb({ ...db, comptes: data.comptes });
        }
        return true;
      }
    } catch (err) {
      console.warn('handleAddOrUpdateCompte error:', err);
    }
    return false;
  };

  const handleDeleteCompte = async (numero: string): Promise<boolean> => {
    try {
      const response = await fetchWithAuth(`/api/comptes/${numero}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        const data = await parseJsonSafe<any>(response);
        if (db && data && data.comptes) {
          setDb({ ...db, comptes: data.comptes });
        }
        return true;
      }
    } catch (err) {
      console.warn('handleDeleteCompte error:', err);
    }
    return false;
  };

  // Facture Handlers
  const handleAddOrUpdateFacture = async (facture: Facture, options?: { generateBonMagasin?: boolean; depotNom?: string; magasinier?: string; linkBonMagasinId?: string; unlinkBonMagasin?: boolean }): Promise<boolean> => {
    try {
      const payload = {
        ...facture,
        generateBonMagasin: options?.generateBonMagasin,
        depotNom: options?.depotNom,
        magasinier: options?.magasinier,
        linkBonMagasinId: options?.linkBonMagasinId,
        unlinkBonMagasin: options?.unlinkBonMagasin
      };
      const response = await fetchWithAuth('/api/factures', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        const data = await parseJsonSafe<any>(response);
        if (db && data && data.factures) {
          setDb({
            ...db,
            factures: data.factures,
            bonsMagasin: data.bonsMagasin || db.bonsMagasin,
            ecritures: data.ecritures || db.ecritures
          });
        }
        return true;
      }
    } catch (err) {
      console.warn('handleAddOrUpdateFacture error:', err);
    }
    return false;
  };

  const handleComptabiliserFacture = async (id: string): Promise<boolean> => {
    try {
      const response = await fetchWithAuth(`/api/factures/${id}/comptabiliser`, {
        method: 'POST'
      });
      if (response.ok) {
        const data = await parseJsonSafe<any>(response);
        if (db && data) {
          if (data.factures) {
            setDb({ ...db, factures: data.factures, ecritures: data.ecritures || db.ecritures });
          } else if (data.facture) {
            setDb({
              ...db,
              factures: db.factures.map(f => f.id === id ? { ...f, isAccounted: true, ...data.facture } : f)
            });
          }
        }
        return true;
      }
    } catch (err) {
      console.warn('handleComptabiliserFacture error:', err);
    }
    return false;
  };

  const handleDeleteFacture = async (id: string): Promise<boolean> => {
    try {
      const response = await fetchWithAuth(`/api/factures/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        const data = await parseJsonSafe<any>(response);
        if (db && data && data.factures) {
          setDb({ ...db, factures: data.factures, ecritures: data.ecritures });
        }
        return true;
      }
    } catch (err) {
      console.warn('handleDeleteFacture error:', err);
    }
    return false;
  };

  // Bon de Magasin (BL Achat & BS Vente) Handlers
  const handleAddOrUpdateBonMagasin = async (bon: BonMagasin, generateFactureOrOptions?: boolean | { generateFacture?: boolean; linkFactureId?: string; unlinkFacture?: boolean }): Promise<boolean> => {
    try {
      const opts = typeof generateFactureOrOptions === 'object' 
        ? generateFactureOrOptions 
        : { generateFacture: !!generateFactureOrOptions };
      const response = await fetchWithAuth('/api/bons-magasin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          bon, 
          generateFacture: opts.generateFacture,
          linkFactureId: opts.linkFactureId,
          unlinkFacture: opts.unlinkFacture
        })
      });
      if (response.ok) {
        const data = await parseJsonSafe<any>(response);
        if (db && data) {
          setDb({
            ...db,
            bonsMagasin: data.bonsMagasin || db.bonsMagasin,
            factures: data.factures || db.factures,
            ecritures: data.ecritures || db.ecritures
          });
        }
        return true;
      }
    } catch (err) {
      console.warn('handleAddOrUpdateBonMagasin error:', err);
    }
    return false;
  };

  const handleDeleteBonMagasin = async (id: string): Promise<boolean> => {
    try {
      const response = await fetchWithAuth(`/api/bons-magasin/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        const data = await parseJsonSafe<any>(response);
        if (db && data && data.bonsMagasin) {
          setDb({
            ...db,
            bonsMagasin: data.bonsMagasin,
            ecritures: data.ecritures || db.ecritures,
            factures: data.factures || db.factures
          });
        }
        return true;
      }
    } catch (err) {
      console.warn('handleDeleteBonMagasin error:', err);
    }
    return false;
  };

  const handleComptabiliserBonMagasin = async (id: string, customLignes?: EcritureLigne[]): Promise<boolean> => {
    try {
      const response = await fetchWithAuth(`/api/bons-magasin/${id}/comptabiliser`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customLignes })
      });
      if (response.ok) {
        const data = await parseJsonSafe<any>(response);
        if (db && data && data.bonsMagasin) {
          setDb({
            ...db,
            bonsMagasin: data.bonsMagasin,
            ecritures: data.ecritures || db.ecritures
          });
        }
        return true;
      }
    } catch (err) {
      console.warn('handleComptabiliserBonMagasin error:', err);
    }
    return false;
  };

  const handleGenerateFactureFromBon = async (bonId: string): Promise<boolean> => {
    try {
      const response = await fetchWithAuth(`/api/bons-magasin/${bonId}/generate-facture`, {
        method: 'POST'
      });
      if (response.ok) {
        const data = await parseJsonSafe<any>(response);
        if (db && data && data.factures) {
          setDb({
            ...db,
            factures: data.factures,
            bonsMagasin: data.bonsMagasin || db.bonsMagasin
          });
        }
        return true;
      }
    } catch (err) {
      console.warn('handleGenerateFactureFromBon error:', err);
    }
    return false;
  };

  const handleGenerateBonFromFacture = async (factureId: string): Promise<boolean> => {
    try {
      const response = await fetchWithAuth(`/api/factures/${factureId}/generate-bon-magasin`, {
        method: 'POST'
      });
      if (response.ok) {
        const data = await parseJsonSafe<any>(response);
        if (db && data && data.bonsMagasin) {
          setDb({
            ...db,
            bonsMagasin: data.bonsMagasin,
            factures: data.factures || db.factures
          });
        }
        return true;
      }
    } catch (err) {
      console.warn('handleGenerateBonFromFacture error:', err);
    }
    return false;
  };

  // Ecriture Handlers
  const handleAddOrUpdateEcriture = async (ecriture: any): Promise<boolean> => {
    try {
      const response = await fetchWithAuth('/api/ecritures', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ecriture)
      });
      if (response.ok) {
        const data = await parseJsonSafe<any>(response);
        if (db && data && data.ecritures) {
          setDb({ ...db, ecritures: data.ecritures });
        }
        return true;
      }
    } catch (err) {
      console.warn('handleAddOrUpdateEcriture error:', err);
    }
    return false;
  };

  const handleDeleteEcriture = async (id: string): Promise<boolean> => {
    try {
      const response = await fetchWithAuth(`/api/ecritures/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        const data = await parseJsonSafe<any>(response);
        if (db && data && data.ecritures) {
          setDb({ ...db, ecritures: data.ecritures, factures: data.factures });
        }
        return true;
      }
    } catch (err) {
      console.warn('handleDeleteEcriture error:', err);
    }
    return false;
  };

  // Enterprise Handler
  const handleUpdateEnterprise = async (info: EnterpriseInfo): Promise<boolean> => {
    try {
      const response = await fetchWithAuth('/api/enterprise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(info)
      });
      if (response.ok) {
        const data = await parseJsonSafe<any>(response);
        if (db && data && data.enterprise) {
          setDb({ ...db, enterprise: data.enterprise });
        }
        return true;
      }
    } catch (err) {
      console.warn('handleUpdateEnterprise error:', err);
    }
    return false;
  };

  // DB Reset
  const handleResetDB = async (): Promise<boolean> => {
    try {
      const response = await fetchWithAuth('/api/reset', { method: 'POST' });
      if (response.ok) {
        const data = await parseJsonSafe<DatabaseState>(response);
        if (data) {
          setDb(data);
          return true;
        }
      }
    } catch (err) {
      console.warn('handleResetDB error:', err);
    }
    return false;
  };

  // Company Switcher & Provisioning Handlers
  const handleSelectCompany = async (id: string): Promise<boolean> => {
    try {
      const response = await fetchWithAuth('/api/companies/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (response.ok) {
        const data = await parseJsonSafe<DatabaseState>(response);
        if (data) {
          setDb(prev => prev ? { ...prev, ...data, noCompany: false } : data);
          return true;
        }
      }
    } catch (err) {
      console.warn('handleSelectCompany error:', err);
    }
    return false;
  };

  const handleCreateCompany = async (data: any): Promise<{success: boolean; error?: string}> => {
    try {
      const response = await fetchWithAuth("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (response.ok) {
        const resData = await parseJsonSafe<DatabaseState>(response);
        if (resData) {
          setDb(prev => prev ? { ...prev, ...resData, noCompany: false } : resData);
          return { success: true };
        }
      } else {
        const errData = await response.json().catch(() => null);
        return { success: false, error: errData?.error || "Erreur serveur" };
      }
    } catch (err: any) {
      return { success: false, error: err.message || "Erreur réseau" };
    }
    return { success: false, error: "Erreur inconnue" };
  };

  const handleCreateNewExercice = async (data: { sourceCompanyId: string; newExercice: string; carryOverBalances: boolean }): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await fetchWithAuth('/api/companies/new-exercice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const resData = await parseJsonSafe<any>(response);
      if (response.ok && resData) {
        setDb(prev => prev ? { ...prev, ...resData } : resData);
        return { success: true };
      } else {
        return { success: false, error: resData?.error || "Une erreur est survenue." };
      }
    } catch (err: any) {
      console.warn('handleCreateNewExercice error:', err);
      return { success: false, error: err?.message || "Erreur de connexion." };
    }
  };

  const handleDeleteCompany = async (id: string): Promise<boolean> => {
    try {
      const response = await fetchWithAuth(`/api/companies/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        const data = await parseJsonSafe<DatabaseState>(response);
        if (data) {
          setDb(prev => prev ? { ...prev, ...data } : data);
          return true;
        }
      }
    } catch (err) {
      console.warn('handleDeleteCompany error:', err);
    }
    return false;
  };

  // Sales & Purchasing ERP Modules Persistence Handlers
  const handleSaveVentesData = async (payload: {
    catalogueArticles?: any[];
    devisClients?: any[];
    commandesClients?: any[];
    reglementsClients?: any[];
    createEcriture?: Ecriture;
  }): Promise<boolean> => {
    // Optimistic update
    setDb(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        catalogueArticles: payload.catalogueArticles ?? prev.catalogueArticles,
        devisClients: payload.devisClients ?? prev.devisClients,
        commandesClients: payload.commandesClients ?? prev.commandesClients,
        reglementsClients: payload.reglementsClients ?? prev.reglementsClients,
        ecritures: payload.createEcriture ? [...(prev.ecritures || []), payload.createEcriture] : prev.ecritures
      };
    });
    try {
      const response = await fetchWithAuth('/api/ventes/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        const data = await parseJsonSafe<any>(response);
        if (data && data.success) {
          setDb(prev => prev ? {
            ...prev,
            catalogueArticles: data.catalogueArticles ?? prev.catalogueArticles,
            devisClients: data.devisClients ?? prev.devisClients,
            commandesClients: data.commandesClients ?? prev.commandesClients,
            reglementsClients: data.reglementsClients ?? prev.reglementsClients,
            ecritures: data.ecritures ?? prev.ecritures
          } : prev);
          return true;
        }
      }
    } catch (err) {
      console.warn('handleSaveVentesData error:', err);
    }
    return true;
  };

  const handleSaveAchatsData = async (payload: {
    catalogueArticles?: any[];
    demandesAchats?: any[];
    bonsCommandeFournisseurs?: any[];
    reglementsFournisseurs?: any[];
    createEcriture?: Ecriture;
  }): Promise<boolean> => {
    // Optimistic update
    setDb(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        catalogueArticles: payload.catalogueArticles ?? prev.catalogueArticles,
        demandesAchats: payload.demandesAchats ?? prev.demandesAchats,
        bonsCommandeFournisseurs: payload.bonsCommandeFournisseurs ?? prev.bonsCommandeFournisseurs,
        reglementsFournisseurs: payload.reglementsFournisseurs ?? prev.reglementsFournisseurs,
        ecritures: payload.createEcriture ? [...(prev.ecritures || []), payload.createEcriture] : prev.ecritures
      };
    });
    try {
      const response = await fetchWithAuth('/api/achats/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        const data = await parseJsonSafe<any>(response);
        if (data && data.success) {
          setDb(prev => prev ? {
            ...prev,
            catalogueArticles: data.catalogueArticles ?? prev.catalogueArticles,
            demandesAchats: data.demandesAchats ?? prev.demandesAchats,
            bonsCommandeFournisseurs: data.bonsCommandeFournisseurs ?? prev.bonsCommandeFournisseurs,
            reglementsFournisseurs: data.reglementsFournisseurs ?? prev.reglementsFournisseurs,
            ecritures: data.ecritures ?? prev.ecritures
          } : prev);
          return true;
        }
      }
    } catch (err) {
      console.warn('handleSaveAchatsData error:', err);
    }
    return true;
  };


  useEffect(() => {
    if (db?.noCompany && activeTab !== 'COMPANIES') {
      setActiveTab('COMPANIES');
    }
  }, [db?.noCompany, activeTab]);

  const cacheRtl = createCache({
    key: 'muirtl',
    stylisPlugins: [prefixer, rtlPlugin],
  });

  const cacheLtr = createCache({
    key: 'muiltr',
  });

  const direction = lang === 'ar' ? 'rtl' : 'ltr';

  const showG50 = db?.enterprise?.regime === 'REEL';
  const showG12 = db?.enterprise?.regime === 'IFU';
  const isSuperAdmin = user?.role === 'SUPER_ADMIN' || user?.email === 'sadou.aboubakr@gmail.com' || user?.email === 'sadaboubakr@gmail.com' || user?.email === 'admin@accounting.local';

  // SaaS Module Activation Computation (Global Platform && Subscription Plan && User Subscription)
  const activePlan = db?.saasSettings?.plans?.find(p => p.id === (db?.activeUserSubscription?.planId || 'pro'));
  const isVentesModuleActive =
    (db?.saasSettings?.moduleVentesEnabled !== false) &&
    (activePlan ? activePlan.allowModuleVentes !== false : true) &&
    (db?.activeUserSubscription ? db.activeUserSubscription.enableModuleVentes !== false : true);

  const isAchatsModuleActive =
    (db?.saasSettings?.moduleAchatsEnabled !== false) &&
    (activePlan ? activePlan.allowModuleAchats !== false : true) &&
    (db?.activeUserSubscription ? db.activeUserSubscription.enableModuleAchats !== false : true);

  const menuItems = [
    { id: 'DASHBOARD', label: t('nav.dashboard'), icon: DashboardIcon },
    ...(isVentesModuleActive ? [{ id: 'VENTES', label: t('nav.ventes', 'Gestion des Ventes'), icon: ShoppingCartIcon }] : []),
    ...(isAchatsModuleActive ? [{ id: 'ACHATS', label: t('nav.achats', 'Gestion des Achats'), icon: LocalShippingIcon }] : []),
    { id: 'PLAN_COMPTABLE', label: t('nav.planComptable'), icon: BookIcon },
    { id: 'FACTURES', label: t('nav.factures'), icon: FileIcon },
    { id: 'BONS_MAGASIN', label: 'Bons Magasin (BL/BS)', icon: WarehouseIcon },
    { id: 'TIERS', label: t('nav.tiers'), icon: UsersIcon },
    { id: 'ECRITURES', label: t('nav.ecritures'), icon: CalcIcon },
    { id: 'GRAND_LIVRE', label: t('nav.grandLivre'), icon: LandmarkIcon },
    { id: 'BILAN_TCR', label: t('nav.bilan'), icon: AwardIcon },
    ...(showG50 ? [{ id: 'G50', label: t('nav.g50'), icon: ScaleIcon }] : []),
    ...(showG12 ? [{ id: 'G12', label: t('nav.g12'), icon: ShieldIcon }] : []),
    { id: 'COMPANIES', label: 'Sociétés', icon: BuildingIcon },
    { id: 'SUBSCRIPTION', label: t('nav.subscription', 'Mon Abonnement'), icon: StarsIcon },
    { id: 'SETTINGS', label: t('nav.settings'), icon: SettingsIcon, hasSub: true },
    ...(user?.role === 'ADMIN' || isSuperAdmin ? [{ id: 'USERS', label: 'Utilisateurs', icon: GroupIcon }] : []),
    ...(isSuperAdmin ? [{ id: 'SAAS_SUPER_ADMIN', label: t('nav.superAdminSaaS', 'Super Admin SaaS'), icon: SuperAdminIcon }] : []),
  ];

  const activeComponent = React.useMemo(() => {
    switch (activeTab) {
      case 'DASHBOARD':
        return (
          <Dashboard 
            factures={db?.factures || []} 
            ecritures={db?.ecritures || []} 
            comptes={db?.comptes || []} 
            enterprise={db?.enterprise} 
            declarationsG50={db?.declarationsG50 || []}
            onSetTab={setActiveTab} 
          />
        );
      case 'PLAN_COMPTABLE':
        return <PlanComptable comptes={db?.comptes || []} onAddOrUpdateCompte={handleAddOrUpdateCompte} onDeleteCompte={handleDeleteCompte} />;
      case 'VENTES':
        if (!isVentesModuleActive) {
          return (
            <Paper sx={{ p: 4, textAlign: 'center', maxWidth: 560, mx: 'auto', mt: 4 }}>
              <ShoppingCartIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1.5 }} />
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>
                Module Gestion des Ventes désactivé depuis le SaaS
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2.5 }}>
                Ce module a été désactivé par l'administrateur SaaS ou n'est pas inclus dans votre forfait actuel.
              </Typography>
              {isSuperAdmin && (
                <MuiButton variant="contained" onClick={() => setActiveTab('SAAS_SUPER_ADMIN')}>
                  Ouvrir Super Admin SaaS pour l'activer
                </MuiButton>
              )}
            </Paper>
          );
        }
        return (
          <GestionVentes
            factures={db?.factures || []}
            bonsMagasin={db?.bonsMagasin || []}
            comptes={db?.comptes || []}
            enterprise={db?.enterprise}
            catalogueArticles={db?.catalogueArticles || DEFAULT_CATALOGUE_ARTICLES}
            devisClients={db?.devisClients || DEFAULT_DEVIS_CLIENTS}
            commandesClients={db?.commandesClients || DEFAULT_COMMANDES_CLIENTS}
            reglementsClients={db?.reglementsClients || DEFAULT_REGLEMENTS_CLIENTS}
            onAddOrUpdateFacture={handleAddOrUpdateFacture}
            onComptabiliserFacture={handleComptabiliserFacture}
            onDeleteFacture={handleDeleteFacture}
            onAddOrUpdateBonMagasin={handleAddOrUpdateBonMagasin}
            onSaveVentesData={handleSaveVentesData}
            onNavigateToTab={setActiveTab}
          />
        );
      case 'ACHATS':
        if (!isAchatsModuleActive) {
          return (
            <Paper sx={{ p: 4, textAlign: 'center', maxWidth: 560, mx: 'auto', mt: 4 }}>
              <LocalShippingIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1.5 }} />
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>
                Module Gestion des Achats désactivé depuis le SaaS
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2.5 }}>
                Ce module a été désactivé par l'administrateur SaaS ou n'est pas inclus dans votre forfait actuel.
              </Typography>
              {isSuperAdmin && (
                <MuiButton variant="contained" onClick={() => setActiveTab('SAAS_SUPER_ADMIN')}>
                  Ouvrir Super Admin SaaS pour l'activer
                </MuiButton>
              )}
            </Paper>
          );
        }
        return (
          <GestionAchats
            factures={db?.factures || []}
            bonsMagasin={db?.bonsMagasin || []}
            comptes={db?.comptes || []}
            enterprise={db?.enterprise}
            catalogueArticles={db?.catalogueArticles || DEFAULT_CATALOGUE_ARTICLES}
            demandesAchats={db?.demandesAchats || DEFAULT_DEMANDES_ACHATS}
            bonsCommandeFournisseurs={db?.bonsCommandeFournisseurs || DEFAULT_BONS_COMMANDE_FOURNISSEURS}
            reglementsFournisseurs={db?.reglementsFournisseurs || DEFAULT_REGLEMENTS_FOURNISSEURS}
            onAddOrUpdateFacture={handleAddOrUpdateFacture}
            onComptabiliserFacture={handleComptabiliserFacture}
            onDeleteFacture={handleDeleteFacture}
            onAddOrUpdateBonMagasin={handleAddOrUpdateBonMagasin}
            onSaveAchatsData={handleSaveAchatsData}
            onNavigateToTab={setActiveTab}
          />
        );
      case 'FACTURES':
        return (
          <Factures
            factures={db?.factures || []}
            comptes={db?.comptes || []}
            bonsMagasin={db?.bonsMagasin || []}
            enterprise={db?.enterprise}
            catalogueArticles={db?.catalogueArticles || DEFAULT_CATALOGUE_ARTICLES}
            onUpdateCatalogue={(articles) => handleSaveVentesData({ catalogueArticles: articles })}
            initialViewFactureId={externalViewFactureId}
            onClearViewFactureId={() => setExternalViewFactureId(null)}
            onAddOrUpdateFacture={handleAddOrUpdateFacture}
            onComptabiliserFacture={handleComptabiliserFacture}
            onDeleteFacture={handleDeleteFacture}
            onAddOrUpdateBonMagasin={handleAddOrUpdateBonMagasin}
            onDeleteBonMagasin={handleDeleteBonMagasin}
            onComptabiliserBonMagasin={handleComptabiliserBonMagasin}
            onGenerateFactureFromBon={handleGenerateFactureFromBon}
            onGenerateBonFromFacture={handleGenerateBonFromFacture}
            onSelectBonMagasin={(bonId) => {
              setExternalViewBonId(bonId);
              setActiveTab('BONS_MAGASIN');
            }}
          />
        );
      case 'BONS_MAGASIN':
        return (
          <BonsMagasin
            bonsMagasin={db?.bonsMagasin || []}
            factures={db?.factures || []}
            comptes={db?.comptes || []}
            enterprise={db?.enterprise}
            catalogueArticles={db?.catalogueArticles || DEFAULT_CATALOGUE_ARTICLES}
            onUpdateCatalogue={(articles) => handleSaveVentesData({ catalogueArticles: articles })}
            initialViewBonId={externalViewBonId}
            onClearViewBonId={() => setExternalViewBonId(null)}
            onAddOrUpdateBon={handleAddOrUpdateBonMagasin}
            onComptabiliserBon={handleComptabiliserBonMagasin}
            onDeleteBon={handleDeleteBonMagasin}
            onGenerateFactureFromBon={handleGenerateFactureFromBon}
            onSelectFacture={(factureId) => {
              setExternalViewFactureId(factureId);
              setActiveTab('FACTURES');
            }}
          />
        );
      case 'TIERS':
        return <Tiers factures={db?.factures || []} comptes={db?.comptes || []} />;
      case 'ECRITURES':
        return <Ecritures ecritures={db?.ecritures || []} comptes={db?.comptes || []} onAddOrUpdateEcriture={handleAddOrUpdateEcriture} onDeleteEcriture={handleDeleteEcriture} />;
      case 'GRAND_LIVRE':
        return <GrandLivre ecritures={db?.ecritures || []} comptes={db?.comptes || []} enterprise={db?.enterprise} />;
      case 'BILAN_TCR':
        return <BilanTCR ecritures={db?.ecritures || []} comptes={db?.comptes || []} enterprise={db?.enterprise} />;
      case 'G50':
        return (
          <G50 
            factures={db?.factures || []} 
            ecritures={db?.ecritures || []} 
            enterprise={db?.enterprise} 
            onDeclarationChange={(newDecs) => {
              setDb(prev => prev ? ({ ...prev, declarationsG50: newDecs }) : prev);
            }}
          />
        );
      case 'G12':
        return <G12 factures={db?.factures || []} enterprise={db?.enterprise} />;
      case 'COMPANIES':
        return (
          <Companies
            companiesList={db?.companiesList || []}
            usersList={db?.users || []}
            currentUserId={user?.id}
            currentUserRole={user?.role}
            activeCompanyId={db?.activeCompanyId || 'default'}
            subscription={db?.activeUserSubscription}
            saasSettings={db?.saasSettings}
            onSelectCompany={handleSelectCompany}
            onCreateCompany={handleCreateCompany}
            onDeleteCompany={handleDeleteCompany}
            onCreateNewExercice={handleCreateNewExercice}
            onCompaniesUpdate={(newList) => setDb(prev => prev ? ({ ...prev, companiesList: newList }) : prev)}
            onOpenUpgradeModal={(msg?: string) => {
              setUpgradeAlert({
                show: true,
                message: msg || "Vous avez atteint la limite de sociétés de votre forfait.",
                limitType: 'companies',
                currentPlanName: db?.activeUserSubscription?.planName
              });
            }}
          />
        );
      case 'SUBSCRIPTION':
        return (
          <SaaSPlans
            subscription={db?.activeUserSubscription}
            saasSettings={db?.saasSettings}
            enterprise={db?.enterprise}
            companiesCount={db?.companiesList?.length || 1}
            invoicesCount={db?.factures?.length || 0}
            usersCount={1}
            userRole={user?.role}
            onUpdateSubscription={(newSub) => {
              setDb(prev => prev ? ({ ...prev, activeUserSubscription: newSub }) : prev);
            }}
            onOpenSuperAdmin={() => setActiveTab('SAAS_SUPER_ADMIN')}
          />
        );
      case 'PRESENTATION':
        return (
          <MarketingLanding
            isEmbeddedInApp={true}
            onSetTab={setActiveTab}
            onGoToLogin={handleGoToDashboard}
            onGoToSignup={handleGoToSubscription}
            onStartDemo={handleGoToDashboard}
          />
        );
      case 'SAAS_SUPER_ADMIN':
        return (
          <SuperAdminSaaS
            saasSettings={db?.saasSettings}
            usersList={db?.users || []}
            allSubscriptions={db?.allSubscriptions || []}
            onSaveSettings={(newSettings) => {
              setDb(prev => prev ? ({ ...prev, saasSettings: newSettings }) : prev);
            }}
            onUpdateUserSubscription={(userId, updatedSub) => {
              setDb(prev => {
                if (!prev) return prev;
                const newAllSubs = (prev.allSubscriptions || []).map(s => s.userId === userId ? updatedSub : s);
                if (!newAllSubs.some(s => s.userId === userId)) newAllSubs.push(updatedSub);
                return {
                  ...prev,
                  allSubscriptions: newAllSubs,
                  activeUserSubscription: prev.activeUserSubscription?.userId === updatedSub.userId ? updatedSub : prev.activeUserSubscription
                };
              });
            }}
          />
        );
      case 'SETTINGS':
        return <Settings enterprise={db?.enterprise} onUpdateEnterprise={handleUpdateEnterprise} onResetDB={handleResetDB} />;
      case 'THEMES':
        return <ThemesSettings enterprise={db?.enterprise} onUpdateEnterprise={handleUpdateEnterprise} />;
      case 'AUDIT':
        return <AuditLogView />;
      case 'USERS':
        return (
          <Users
            subscription={db?.activeUserSubscription}
            saasSettings={db?.saasSettings}
            onOpenUpgradeModal={(msg?: string) => {
              setUpgradeAlert({
                show: true,
                message: msg || "Vous avez atteint la limite d'utilisateurs de votre forfait.",
                limitType: 'users',
                currentPlanName: db?.activeUserSubscription?.planName
              });
            }}
          />
        );
      default:
        return (
          <Dashboard 
            factures={db?.factures || []} 
            ecritures={db?.ecritures || []} 
            comptes={db?.comptes || []} 
            enterprise={db?.enterprise} 
            declarationsG50={db?.declarationsG50 || []}
            onSetTab={setActiveTab} 
          />
        );
    }
  }, [activeTab, db, user, isMobile, handleGoToDashboard, handleGoToSubscription]);

  const drawerContent = React.useMemo(() => (
    <Box sx={{ 
      display: 'flex', 
      flexDirection: 'column', 
      height: '100%', 
      background: theme === 'dark' 
        ? 'linear-gradient(180deg, rgba(20, 20, 24, 0.75) 0%, rgba(14, 14, 17, 0.85) 100%)' 
        : 'linear-gradient(180deg, rgba(255, 255, 255, 0.85) 0%, rgba(248, 250, 252, 0.8) 100%)',
      backdropFilter: 'blur(24px)',
      WebkitBackdropFilter: 'blur(24px)',
      borderRight: 1,
      borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(226, 232, 240, 0.85)',
      boxShadow: theme === 'dark'
        ? 'inset -1px 0 0 0 rgba(255, 255, 255, 0.06), 4px 0 24px -2px rgba(0, 0, 0, 0.35)'
        : 'inset -1px 0 0 0 rgba(255, 255, 255, 0.8), 4px 0 20px -2px rgba(15, 23, 42, 0.04)',
      position: 'relative'
    }}>
      {/* Drawer Header with Clean Glass Finish */}
      <Box sx={{ 
        p: 1.5, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        borderBottom: 1, 
        borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.07)' : 'rgba(226, 232, 240, 0.8)', 
        flexWrap: 'wrap', 
        gap: 1,
        background: theme === 'dark' ? 'rgba(255, 255, 255, 0.015)' : 'rgba(255, 255, 255, 0.4)',
        position: 'relative'
      }}>
        {/* Subtle Specular Highlight Line at the Top */}
        <Box sx={{
          position: 'absolute',
          top: 0,
          left: 16,
          right: 16,
          height: '1px',
          background: theme === 'dark' 
            ? 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.2) 50%, transparent 100%)' 
            : 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.9) 50%, transparent 100%)',
          pointerEvents: 'none'
        }} />

        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <img 
                src={getCleanLogoUrl(db?.enterprise?.logo)} 
                alt="Logo" 
                className="object-contain" 
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.src.includes('/pwa-logo.svg')) {
                    target.src = '/pwa-logo.svg';
                  }
                }}
                style={{ 
                  width: `${(normalizeLogoScale(db?.enterprise?.logoScaleSidebar, 100) / 100) * 2.5}rem`, 
                  height: `${(normalizeLogoScale(db?.enterprise?.logoScaleSidebar, 100) / 100) * 2.5}rem`,
                  maxHeight: '44px',
                  maxWidth: '44px'
                }}
              />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, textTransform: 'uppercase', fontSize: '0.875rem', letterSpacing: '0.05em', color: theme === 'dark' ? '#ffffff' : 'text.primary', lineHeight: 1.2 }}>
                Compta Algérie
              </Typography>
              {db?.enterprise?.nom && (
                <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '10px', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '140px' }}>
                  {db.enterprise.nom}
                </Typography>
              )}
            </Box>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          {!isMobile && (
            <>
              <InstallPWA />
              <IconButton 
                onClick={() => setActiveTab(activeTab === 'PRESENTATION' ? 'DASHBOARD' : 'PRESENTATION')}
                size="small" 
                sx={{ 
                  border: 1, 
                  borderColor: activeTab === 'PRESENTATION' ? 'primary.main' : (theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(226, 232, 240, 0.9)'), 
                  bgcolor: activeTab === 'PRESENTATION' ? 'color-mix(in srgb, var(--color-primary) 10%, transparent)' : (theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.6)'),
                  backdropFilter: 'blur(8px)',
                  color: activeTab === 'PRESENTATION' ? 'primary.main' : (theme === 'dark' ? '#ffffff' : 'text.primary'), 
                  borderRadius: 2,
                  boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.1)',
                  '&:hover': { 
                    borderColor: 'primary.main', 
                    color: 'primary.main',
                    bgcolor: 'color-mix(in srgb, var(--color-primary) 8%, transparent)'
                  } 
                }}                title={lang === 'ar' ? 'الصفحة الرئيسية والتقديم' : 'Page d\'accueil (Présentation)'}
              >
                <HomeIcon fontSize="small" />
              </IconButton>

              <IconButton 
                onClick={handleOpenLanguageMenu} 
                size="small" 
                sx={{ 
                  border: 1, 
                  borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(226, 232, 240, 0.9)', 
                  bgcolor: theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.6)',
                  backdropFilter: 'blur(8px)',
                  color: theme === 'dark' ? '#ffffff' : 'text.primary', 
                  borderRadius: 2,
                  boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.1)',
                  '&:hover': { 
                    borderColor: 'primary.main', 
                    color: 'primary.main',
                    bgcolor: 'color-mix(in srgb, var(--color-primary) 8%, transparent)'
                  } 
                }}                title={lang === 'fr' ? 'Changer de langue (Français)' : 'تغيير اللغة (العربية)'}
              >
                <LanguageIcon fontSize="small" />
              </IconButton>
              
              <IconButton 
                onClick={() => setIsLogoutDialogOpen(true)} 
                color="error" 
                size="small" 
                sx={{ 
                  border: 1, 
                  borderColor: theme === 'dark' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(239, 68, 68, 0.25)', 
                  bgcolor: theme === 'dark' ? 'rgba(239, 68, 68, 0.05)' : 'rgba(239, 68, 68, 0.04)',
                  backdropFilter: 'blur(8px)',
                  borderRadius: 2,
                  boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.1)',
                  '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.15)' }
                }}                title="Se déconnecter"
              >
                <LogoutIcon fontSize="small" />
              </IconButton>
              <IconButton 
                onClick={() => setIsSidebarOpen(false)} 
                color="inherit" 
                size="small" 
                sx={{ 
                  border: 1, 
                  borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(226, 232, 240, 0.9)', 
                  bgcolor: theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.6)',
                  color: theme === 'dark' ? '#ffffff' : 'inherit',
                  backdropFilter: 'blur(8px)',
                  borderRadius: 2,
                  boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.1)',
                  '&:hover': { bgcolor: 'action.hover' }
                }}                title="Masquer le menu"
              >
                <ChevronLeftIcon fontSize="small" sx={{ color: theme === 'dark' ? '#ffffff' : 'inherit' }} />
              </IconButton>
            </>
          )}
          {isMobile && (
            <>
              <IconButton 
                onClick={() => {
                  setActiveTab(activeTab === 'PRESENTATION' ? 'DASHBOARD' : 'PRESENTATION');
                  setIsMobileMenuOpen(false);
                }}                size="small" 
                sx={{ 
                  border: 1, 
                  borderColor: activeTab === 'PRESENTATION' ? 'primary.main' : (theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(226, 232, 240, 0.9)'), 
                  bgcolor: activeTab === 'PRESENTATION' ? 'color-mix(in srgb, var(--color-primary) 10%, transparent)' : (theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.6)'),
                  backdropFilter: 'blur(8px)',
                  color: activeTab === 'PRESENTATION' ? 'primary.main' : (theme === 'dark' ? '#ffffff' : 'text.primary'),
                  borderRadius: 2,
                  boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.1)'
                }}                title={lang === 'ar' ? 'الصفحة الرئيسية والتقديم' : 'Page d\'accueil (Présentation)'}
              >
                <HomeIcon fontSize="small" />
              </IconButton>

              <IconButton 
                onClick={handleOpenLanguageMenu} 
                size="small" 
                sx={{ 
                  border: 1, 
                  borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(226, 232, 240, 0.9)', 
                  bgcolor: theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.6)',
                  backdropFilter: 'blur(8px)',
                  color: theme === 'dark' ? '#ffffff' : 'text.primary',
                  borderRadius: 2,
                  boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.1)'
                }}                title={lang === 'fr' ? 'Changer de langue (Français)' : 'تغيير اللغة (العربية)'}
              >
                <LanguageIcon fontSize="small" />
              </IconButton>
            </>
          )}
        </Box>
      </Box>

      {/* Navigation Items with Clean Glass Pill Styling */}
      <Box sx={{ 
        flex: 1, 
        overflowY: 'auto', 
        p: 2,
        '&::-webkit-scrollbar': {
          width: '6px',
        },
        '&::-webkit-scrollbar-thumb': {
          background: theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
          borderRadius: '9999px',
        }
      }}>
        <List sx={{ p: 0, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id || (item.id === 'SETTINGS' && activeTab === 'AUDIT');
            return (
              <React.Fragment key={item.id}>
                <ListItem disablePadding>
                  <ListItemButton
                    onClick={() => {
                      if (db?.noCompany) { return; }
                      if (item.hasSub) {
                        setSettingsOpen(!settingsOpen);
                      } else {
                        setActiveTab(item.id);
                        if (isMobile) setIsMobileMenuOpen(false);
                      }
                }}                    sx={{
                      borderRadius: 3,
                      py: 1.2,
                      px: 2,
                      background: isActive 
                        ? 'linear-gradient(135deg, color-mix(in srgb, var(--color-primary) 92%, transparent) 0%, color-mix(in srgb, var(--color-primary-400) 88%, transparent) 100%)' 
                        : 'transparent',
                      backdropFilter: isActive ? 'blur(12px)' : 'none',
                      color: isActive ? '#ffffff' : theme === 'dark' ? 'rgba(255, 255, 255, 0.9)' : 'text.primary',
                      fontWeight: isActive ? 700 : 500,
                      border: 1,
                      borderColor: isActive 
                        ? 'color-mix(in srgb, var(--color-primary) 40%, transparent)' 
                        : 'transparent',
                      boxShadow: isActive 
                        ? '0 4px 16px color-mix(in srgb, var(--color-primary) 35%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.3)' 
                        : 'none',
                      transition: 'all 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
                      position: 'relative',
                      overflow: 'hidden',
                      '&:hover': {
                        bgcolor: isActive 
                          ? 'primary.dark' 
                          : theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)',
                        borderColor: isActive 
                          ? 'color-mix(in srgb, var(--color-primary) 50%, transparent)' 
                          : theme === 'dark' ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.06)',
                        color: isActive ? '#ffffff' : theme === 'dark' ? '#ffffff' : 'text.primary',
                        backdropFilter: 'blur(8px)',
                        boxShadow: isActive 
                          ? '0 6px 20px color-mix(in srgb, var(--color-primary) 45%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.35)' 
                          : theme === 'dark' ? 'inset 0 1px 0 0 rgba(255,255,255,0.06)' : 'inset 0 1px 0 0 rgba(255,255,255,0.8)',
                      },
                }}                  >
                    <ListItemIcon sx={{ minWidth: 36, color: isActive ? '#ffffff' : theme === 'dark' ? 'rgba(255, 255, 255, 0.85)' : 'inherit' }}>
                      <Icon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText 
                      primary={
                        <Typography sx={{ 
                          fontSize: '0.825rem', 
                          fontWeight: isActive ? 700 : 600,
                          letterSpacing: '0.01em',
                          color: isActive ? '#ffffff' : theme === 'dark' ? '#ffffff' : 'inherit'
                        }}>
                          {item.label}
                        </Typography>
                      } 
                    />
                    {item.hasSub && (settingsOpen ? <ExpandLess sx={{ color: isActive ? '#ffffff' : theme === 'dark' ? '#ffffff' : 'inherit' }} /> : <ExpandMore sx={{ color: isActive ? '#ffffff' : theme === 'dark' ? '#ffffff' : 'inherit' }} />)}
                  </ListItemButton>
                </ListItem>
                {item.hasSub && (
                  <Collapse in={settingsOpen} timeout="auto" unmountOnExit>
                    <List component="div" disablePadding sx={{ mt: 0.5, pl: 1, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                      <ListItemButton 
                        sx={{ 
                          pl: 4.5, 
                          py: 1, 
                          borderRadius: 2.5,
                          background: activeTab === 'SETTINGS' 
                            ? 'linear-gradient(135deg, color-mix(in srgb, var(--color-primary) 90%, transparent) 0%, color-mix(in srgb, var(--color-primary-400) 85%, transparent) 100%)' 
                            : 'transparent',
                          color: activeTab === 'SETTINGS' ? '#ffffff' : 'text.secondary',
                          border: 1,
                          borderColor: activeTab === 'SETTINGS' ? 'color-mix(in srgb, var(--color-primary) 30%, transparent)' : 'transparent',
                          boxShadow: activeTab === 'SETTINGS' ? '0 4px 14px color-mix(in srgb, var(--color-primary) 30%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.25)' : 'none',
                          '&:hover': {
                            bgcolor: activeTab === 'SETTINGS' ? 'primary.dark' : theme === 'dark' ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.03)',
                            color: activeTab === 'SETTINGS' ? '#ffffff' : 'text.primary',
                          }
                }}                        onClick={() => {
                          setActiveTab('SETTINGS');
                          if (isMobile) setIsMobileMenuOpen(false);
                }}                      >
                        <ListItemIcon sx={{ minWidth: 32, color: activeTab === 'SETTINGS' ? '#ffffff' : theme === 'dark' ? 'rgba(255, 255, 255, 0.8)' : 'inherit' }}>
                          <SettingsIcon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText primary={<Typography sx={{ fontSize: '0.8rem', fontWeight: activeTab === 'SETTINGS' ? 700 : 500, color: activeTab === 'SETTINGS' ? '#ffffff' : theme === 'dark' ? '#ffffff' : 'inherit' }}>Général</Typography>} />
                      </ListItemButton>
                      <ListItemButton 
                        sx={{ 
                          pl: 4.5, 
                          py: 1, 
                          borderRadius: 2.5,
                          background: activeTab === 'THEMES' 
                            ? 'linear-gradient(135deg, color-mix(in srgb, var(--color-primary) 90%, transparent) 0%, color-mix(in srgb, var(--color-primary-400) 85%, transparent) 100%)' 
                            : 'transparent',
                          color: activeTab === 'THEMES' ? '#ffffff' : theme === 'dark' ? 'rgba(255, 255, 255, 0.9)' : 'text.primary',
                          border: 1,
                          borderColor: activeTab === 'THEMES' ? 'color-mix(in srgb, var(--color-primary) 30%, transparent)' : 'transparent',
                          boxShadow: activeTab === 'THEMES' ? '0 4px 14px color-mix(in srgb, var(--color-primary) 30%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.25)' : 'none',
                          '&:hover': {
                            bgcolor: activeTab === 'THEMES' ? 'primary.dark' : theme === 'dark' ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.03)',
                            color: activeTab === 'THEMES' ? '#ffffff' : theme === 'dark' ? '#ffffff' : 'text.primary',
                          }
                }}                        onClick={() => {
                          setActiveTab('THEMES');
                          if (isMobile) setIsMobileMenuOpen(false);
                }}                      >
                        <ListItemIcon sx={{ minWidth: 32, color: activeTab === 'THEMES' ? '#ffffff' : theme === 'dark' ? 'rgba(255, 255, 255, 0.8)' : 'inherit' }}>
                          <PaletteIcon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText primary={<Typography sx={{ fontSize: '0.8rem', fontWeight: activeTab === 'THEMES' ? 700 : 500, color: activeTab === 'THEMES' ? '#ffffff' : theme === 'dark' ? '#ffffff' : 'inherit' }}>Thèmes</Typography>} />
                      </ListItemButton>
                      <ListItemButton 
                        sx={{ 
                          pl: 4.5, 
                          py: 1, 
                          borderRadius: 2.5,
                          background: activeTab === 'AUDIT' 
                            ? 'linear-gradient(135deg, color-mix(in srgb, var(--color-primary) 90%, transparent) 0%, color-mix(in srgb, var(--color-primary-400) 85%, transparent) 100%)' 
                            : 'transparent',
                          color: activeTab === 'AUDIT' ? '#ffffff' : theme === 'dark' ? 'rgba(255, 255, 255, 0.9)' : 'text.primary',
                          border: 1,
                          borderColor: activeTab === 'AUDIT' ? 'color-mix(in srgb, var(--color-primary) 30%, transparent)' : 'transparent',
                          boxShadow: activeTab === 'AUDIT' ? '0 4px 14px color-mix(in srgb, var(--color-primary) 30%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.25)' : 'none',
                          '&:hover': {
                            bgcolor: activeTab === 'AUDIT' ? 'primary.dark' : theme === 'dark' ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.03)',
                            color: activeTab === 'AUDIT' ? '#ffffff' : theme === 'dark' ? '#ffffff' : 'text.primary',
                          }
                }}                        onClick={() => {
                          setActiveTab('AUDIT');
                          if (isMobile) setIsMobileMenuOpen(false);
                }}                      >
                        <ListItemIcon sx={{ minWidth: 32, color: activeTab === 'AUDIT' ? '#ffffff' : theme === 'dark' ? 'rgba(255, 255, 255, 0.8)' : 'inherit' }}>
                          <HistoryIcon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText primary={<Typography sx={{ fontSize: '0.8rem', fontWeight: activeTab === 'AUDIT' ? 700 : 500, color: activeTab === 'AUDIT' ? '#ffffff' : theme === 'dark' ? '#ffffff' : 'inherit' }}>Journal d'Audit</Typography>} />
                      </ListItemButton>
                    </List>
                  </Collapse>
                )}
              </React.Fragment>
            );
          })}
        </List>
      </Box>

      {/* Drawer Footer with Glass Badge */}
      <Box sx={{ 
        p: 1.5, 
        borderTop: 1, 
        borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.07)' : 'rgba(226, 232, 240, 0.8)',
        background: theme === 'dark' ? 'rgba(255, 255, 255, 0.015)' : 'rgba(255, 255, 255, 0.4)'
      }}>

        {/* Profile Section */}
        <Box 
          title={user?.email || ''}
          sx={{ 
          display: { xs: 'flex', md: 'none' }, 
          alignItems: 'center', 
          gap: 1.5, 
          mb: 1.5 
        }}>
          <Box sx={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #00964b 0%, #10b981 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontWeight: 'bold',
            fontSize: '14px',
            boxShadow: '0 2px 10px color-mix(in srgb, var(--color-primary-400) 30%, transparent)',
            flexShrink: 0
          }}>
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </Box>
          <Box sx={{ overflow: 'hidden' }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', lineHeight: 1.2 }}>
              {lang === 'fr' ? 'Bonjour,' : 'مرحباً،'}
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.name || 'Utilisateur'}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          p: 0.75,
          px: 1,
          borderRadius: 2,
          bgcolor: theme === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(255, 255, 255, 0.7)',
          border: 1,
          borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(226, 232, 240, 0.8)',
          backdropFilter: 'blur(8px)',
          boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.1)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box 
              sx={{ 
                width: 6, 
                height: 6, 
                borderRadius: '50%', 
                bgcolor: syncStatus === 'synced' ? '#10b981' : syncStatus === 'syncing' ? '#3b82f6' : '#ef4444',
                boxShadow: syncStatus === 'synced' ? '0 0 6px #10b981' : syncStatus === 'syncing' ? '0 0 6px #3b82f6' : '0 0 6px #ef4444',
                animation: syncStatus === 'syncing' ? 'pulse 1.5s infinite' : 'none',
                '@keyframes pulse': {
                  '0%': { opacity: 0.4 },
                  '50%': { opacity: 1 },
                  '100%': { opacity: 0.4 },
                }}} 
            />
            <Typography variant="caption" sx={{ fontWeight: 700, color: syncStatus === 'error' ? 'error.main' : 'text.secondary', fontSize: '9px' }}>
              {syncStatus === 'synced' 
                ? `${t('app.synced')} (${lastSyncedAt})` 
                : syncStatus === 'syncing' 
                  ? t('app.syncing') 
                  : t('app.sync_error')}
            </Typography>
          </Box>
          <IconButton 
            onClick={() => syncDB(false)} 
            size="small" 
            sx={{ 
              p: 0.5,
              color: syncStatus === 'synced' ? 'success.main' : 'text.secondary',
              animation: syncStatus === 'syncing' ? 'spin 1.5s linear infinite' : 'none',
              '@keyframes spin': {
                '0%': { transform: 'rotate(0deg)' },
                '100%': { transform: 'rotate(360deg)' }
              },
              '&:hover': { bgcolor: 'action.hover' }
            }}
            title="Synchroniser"
          >
            <SyncIcon sx={{ fontSize: 14 }} />
          </IconButton>
        </Box>
      </Box>
    </Box>
  ), [theme, activeTab, isMobile, menuItems, user, syncStatus, lang]);

  const uniqueCompaniesList = React.useMemo(() => {
    return db?.companiesList ? db.companiesList.reduce<any[]>((acc, current) => {
      const exists = acc.some(item => item.nom === current.nom);
      if (!exists) {
        acc.push(current);
      }
      return acc;
    }, []) : [];
  }, [db?.companiesList]);

  const availableExercices = React.useMemo(() => {
    return db?.companiesList && db?.enterprise?.nom ? db.companiesList
      .filter(c => c.nom === db.enterprise.nom)
      .map(c => c.exercice)
      .sort((a, b) => b.localeCompare(a)) : [];
  }, [db?.companiesList, db?.enterprise?.nom]);

  const isPresentationTab = activeTab === 'PRESENTATION';

  if (error && !db) {
    return (
      <CacheProvider value={direction === 'rtl' ? cacheRtl : cacheLtr}>
        <ThemeProvider theme={getMuiTheme(theme, direction, db?.enterprise?.themeColor)}>
          <CssBaseline />
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', bgcolor: '#ffffff', p: 3 }}>
            <Paper sx={{ p: 4, maxWidth: 400, width: '100%', textAlign: 'center', border: 1, borderColor: 'divider' }}>
              <Box sx={{ mx: 'auto', mb: 2, width: 48, height: 48, bgcolor: 'rgba(239, 68, 68, 0.1)', color: 'error.main', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CloseIcon />
              </Box>
              <Typography variant="h6" sx={{ mb: 1, fontWeight: 800 }}>
                {t('app.error')}
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
                {error}
              </Typography>
              <MuiButton variant="contained" color="primary" fullWidth onClick={() => fetchDB()}>
                {t('app.retry')}
              </MuiButton>
            </Paper>
          </Box>
    </ThemeProvider>
      </CacheProvider>
    );
  }

  if (isLoading || !db) {
    return (
      <CacheProvider value={direction === 'rtl' ? cacheRtl : cacheLtr}>
        <ThemeProvider theme={getMuiTheme(theme, direction, db?.enterprise?.themeColor)}>
          <CssBaseline />
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', bgcolor: 'background.default', p: 3 }}>
            <Box className="animate-pulse" sx={{ mb: 4, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <img 
                src={getCleanLogoUrl(db?.enterprise?.logo)} 
                alt="Logo" 
                style={{ width: '80px', height: '80px', objectFit: 'contain' }} 
                onError={(e) => { e.currentTarget.src = '/pwa-logo.svg'; }}
              />
            </Box>
            <Box sx={{ width: '200px' }}>
              <LinearProgress sx={{ borderRadius: 2, height: 6, bgcolor: 'divider', '& .MuiLinearProgress-bar': { borderRadius: 2 } }} />
            </Box>
          </Box>
        </ThemeProvider>
      </CacheProvider>
    );
  }

  return (
    <CacheProvider value={direction === 'rtl' ? cacheRtl : cacheLtr}>
      <ThemeProvider theme={getMuiTheme(theme, direction, db?.enterprise?.themeColor)}>
        <CssBaseline />
        <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'transparent', color: 'text.primary', position: 'relative', overflow: 'hidden' }}>
          {/* Ambient Lighting Orbs with Smooth Clear Green & Red Atmosphere */}
          <div className="ambient-lighting-bg">
            <div className="ambient-light-orb ambient-light-primary" />
            <div className="ambient-light-orb ambient-light-secondary" />
            <div className="ambient-light-orb ambient-light-accent" />
            <div className="ambient-light-orb ambient-light-emerald-glow" />
            <div className="ambient-light-orb ambient-light-red" />
            <div className="ambient-light-orb ambient-light-subtle" />
          </div>

        {/* Mobile Header / AppBar */}
        {isMobile && !isPresentationTab && (
          <MuiAppBar position="fixed" color="default" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: theme === 'dark' ? 'rgba(18, 18, 20, 0.85)' : 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(16px)', boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.2)', zIndex: 1200 }}>
            <Toolbar sx={{ justifyContent: 'space-between' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box sx={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <img 
                    src={getCleanLogoUrl(db?.enterprise?.logo)} 
                    alt="Logo" 
                    className="object-contain" 
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.src.includes('/pwa-logo.svg')) {
                        target.src = '/pwa-logo.svg';
                      }
                    }}
                    style={{ 
                      width: `${(normalizeLogoScale(db?.enterprise?.logoScaleSidebar, 100) / 100) * 2.25}rem`, 
                      height: `${(normalizeLogoScale(db?.enterprise?.logoScaleSidebar, 100) / 100) * 2.25}rem`,
                      maxHeight: '38px',
                      maxWidth: '38px'
                    }}
                  />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', lineHeight: 1.2 }}>
                    Compta Algérie
                  </Typography>
                  {db?.enterprise?.nom && (
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '10px', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '120px' }}>
                      {db.enterprise.nom}
                    </Typography>
                  )}
                </Box>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <IconButton 
                  onClick={() => syncDB(false)} 
                  color={syncStatus === 'error' ? 'error' : 'inherit'} 
                  size="small" 
                  sx={{ 
                    border: 1, 
                    borderColor: 'divider', 
                    borderRadius: 2,
                    animation: syncStatus === 'syncing' ? 'spin 1.5s linear infinite' : 'none',
                    '@keyframes spin': {
                      '0%': { transform: 'rotate(0deg)' },
                      '100%': { transform: 'rotate(360deg)' }
                    }
                }}                  title={syncStatus === 'synced' ? `Synchronisé à ${lastSyncedAt}` : 'Synchroniser'}
                >
                  <SyncIcon fontSize="small" sx={{ color: syncStatus === 'synced' ? '#10b981' : syncStatus === 'error' ? '#ef4444' : 'inherit' }} />
                </IconButton>
                <InstallPWA />
                <IconButton 
                  onClick={() => setSupportOpen(true)} 
                  color="inherit" 
                  size="small" 
                  sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}
                  title={lang === 'fr' ? 'Support & Assistance' : 'الدعم الفني'}
                >
                  <HelpIcon fontSize="small" />
                </IconButton>
                <IconButton onClick={() => setIsLogoutDialogOpen(true)} color="error" size="small" sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}>
                  <LogoutIcon fontSize="small" />
                </IconButton>
                <IconButton onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} color="inherit" size="small" sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}>
                  {isMobileMenuOpen ? <CloseIcon fontSize="small" /> : <MenuIcon fontSize="small" />}
                </IconButton>
              </Box>
            </Toolbar>
          </MuiAppBar>
        )}

        {/* Sidebar Container */}
        {!isPresentationTab && (
          <Box component="nav" sx={{ width: { md: isSidebarOpen ? drawerWidth : 0 }, shrink: { md: 0 }, transition: 'width 0.2s ease-in-out', zIndex: 1100 }}>
            {isMobile ? (
              <MuiDrawer
                variant="temporary"
                open={isMobileMenuOpen}
                onClose={() => setIsMobileMenuOpen(false)}
                ModalProps={{ keepMounted: true }}
                sx={{
                  '& .MuiDrawer-paper': { 
                    boxSizing: 'border-box', 
                    width: drawerWidth, 
                    borderRight: 1, 
                    borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(226, 232, 240, 0.85)',
                    bgcolor: 'transparent',
                    backgroundImage: 'none',
                    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)'
                  },
                }}              >
                {drawerContent}
              </MuiDrawer>
            ) : (
              <MuiDrawer
                variant="permanent"
                sx={{
                  display: { xs: 'none', md: isSidebarOpen ? 'block' : 'none' },
                  '& .MuiDrawer-paper': { 
                    boxSizing: 'border-box', 
                    width: drawerWidth, 
                    borderRight: 0,
                    bgcolor: 'transparent',
                    backgroundImage: 'none',
                  },
                }}                open={isSidebarOpen}
              >
                {drawerContent}
              </MuiDrawer>
            )}
          </Box>
        )}

        {/* Main Content Pane */}
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            p: isPresentationTab ? 0 : { xs: 1.5, sm: 2, md: 3 },
            width: isPresentationTab ? '100%' : { md: isSidebarOpen ? `calc(100% - ${drawerWidth}px)` : '100%' },
            maxWidth: '100%',
            minWidth: 0,
            mt: isPresentationTab ? 0 : { xs: '56px', sm: '64px', md: 0 },
            display: 'flex',
            flexDirection: 'column',
            overflowX: 'hidden',
            transition: 'width 0.2s ease-in-out',
            position: 'relative',
            zIndex: 1
          }}
        >
          {/* Top Info Bar (Desktop & Tablet) - Classique & Simple */}
          {!isPresentationTab && (!isMobile ? (
            <Box className="print:hidden" sx={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', 
              flexWrap: 'wrap', 
              gap: 2, 
              mb: 3, 
              pb: 2, 
              borderBottom: 1, 
              borderColor: 'divider' 
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, minWidth: 0 }}>
                {!isSidebarOpen && (
                  <IconButton 
                    onClick={() => setIsSidebarOpen(true)} 
                    size="small" 
                    sx={{ 
                      border: 1, 
                      borderColor: 'divider', 
                      borderRadius: 1.5, 
                      bgcolor: 'background.paper',
                      '&:hover': { bgcolor: 'action.hover' }
                }}                    title="Afficher le menu"
                  >
                    <ChevronRightIcon fontSize="small" />
                  </IconButton>
                )}
                
                {/* Enterprise & Exercice Group */}
                <Box sx={{
                  display: 'flex',
                  alignItems: 'stretch',
                  bgcolor: 'background.paper',
                  borderRadius: 1.5,
                  border: 1,
                  borderColor: 'divider',
                  overflow: 'hidden'
                }}>
                  {/* Clean Enterprise Info */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 0.85 }}>
                    <AlgerianFlagIcon />
                    <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary', fontSize: '13px' }}>
                      {db.enterprise.nom}
                    </Typography>
                    <Box sx={{ borderLeft: 1, borderColor: 'divider', height: 14 }} />
                    <Box sx={{
                      px: 1,
                      py: 0.2,
                      bgcolor: theme === 'dark' ? 'color-mix(in srgb, var(--color-primary-400) 15%, transparent)' : 'color-mix(in srgb, var(--color-primary) 8%, transparent)',
                      color: theme === 'dark' ? '#34d399' : 'primary.main',
                      fontWeight: 700,
                      borderRadius: 1,
                      fontSize: '11px',
                      border: '1px solid',
                      borderColor: theme === 'dark' ? 'color-mix(in srgb, var(--color-primary-400) 30%, transparent)' : 'color-mix(in srgb, var(--color-primary) 20%, transparent)'
                    }}>
                      {db.enterprise.regime}
                    </Box>
                  </Box>
                  
                  {/* Switcher Dropdown Trigger Button */}
                  <MuiButton
                    size="small"
                    onClick={handleOpenCompanyMenu}
                    endIcon={<ArrowDropDownIcon />}
                    startIcon={<BuildingIcon />}
                    sx={{
                      borderRadius: 0,
                      border: 0,
                      borderLeft: 1,
                      borderColor: 'divider',
                      px: 1.5,
                      fontWeight: 600,
                      fontSize: '12px',
                      textTransform: 'none',
                      color: 'text.primary',
                      minWidth: 0,
                      '&:hover': {
                        bgcolor: 'action.hover'
                      }
                }}                  >
                    {t('app.switchFolder')}
                  </MuiButton>

                  {/* Exercice Year Dropdown Trigger Button */}
                  <MuiButton
                    size="small"
                    onClick={handleOpenExerciceMenu}
                    endIcon={<ArrowDropDownIcon />}
                    startIcon={<HistoryIcon />}
                    sx={{
                      borderRadius: 0,
                      border: 0,
                      borderLeft: 1,
                      borderColor: 'divider',
                      px: 1.5,
                      fontWeight: 600,
                      fontSize: '12px',
                      textTransform: 'none',
                      color: 'text.primary',
                      minWidth: 0,
                      '&:hover': {
                        bgcolor: 'action.hover'
                      }
                }}                  >
                    {lang === 'fr' ? 'Exercice' : 'سنة'} : {db.enterprise.exercice}
                  </MuiButton>
                </Box>
              </Box>

              {/* User Profile & Sync Button */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <MuiButton
                  variant="outlined"
                  size="small"
                  startIcon={<HelpIcon sx={{ fontSize: 16 }} />}
                  onClick={() => setSupportOpen(true)}
                  sx={{
                    borderRadius: 2,
                    textTransform: 'none',
                    fontWeight: 700,
                    fontSize: '12px',
                    borderColor: 'divider',
                    color: 'text.secondary',
                    px: 1.5,
                    py: 0.5,
                    '&:hover': {
                      borderColor: 'primary.main',
                      color: 'primary.main',
                      bgcolor: 'action.hover'
                    }
                }}                >
                  {lang === 'fr' ? 'Support' : 'المساعدة'}
                </MuiButton>
                <Box 
                  title={user?.email || ''}
                  sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pl: 2, borderLeft: 1, borderColor: 'divider' }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'center' }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.1, fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {lang === 'fr' ? 'Bonjour,' : 'مرحباً،'}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}>
                      {user?.name || 'Utilisateur'}
                    </Typography>
                  </Box>
                  <Box sx={{
                    width: 38,
                    height: 38,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, var(--color-primary-400) 0%, var(--color-primary) 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontWeight: 900,
                    fontSize: '15px',
                    boxShadow: '0 2px 10px color-mix(in srgb, var(--color-primary) 25%, transparent)',
                    border: '2px solid',
                    borderColor: 'background.paper',
                    outline: '2px solid color-mix(in srgb, var(--color-primary) 10%, transparent)',
                  }}>
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </Box>
                </Box>
              </Box>
            </Box>
          ) : (
            /* Mobile Quick Info Bar - Simple & Classique */
            <Box className="print:hidden" sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between', 
              gap: 1.5, 
              mb: 2, 
              p: 1.25, 
              bgcolor: 'background.paper',
              borderRadius: 1.5, 
              border: 1, 
              borderColor: 'divider'
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
                <Box sx={{
                  width: 32,
                  height: 32,
                  borderRadius: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: 'background.default',
                  border: 1,
                  borderColor: 'divider',
                  p: 0.25,
                  flexShrink: 0,
                  overflow: 'hidden'
                }}>
                  <img 
                    src={getCleanLogoUrl(db?.enterprise?.logo)} 
                    alt="Logo" 
                    className="object-contain w-full h-full" 
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.src.includes('/pwa-logo.svg')) {
                        target.src = '/pwa-logo.svg';
                      }
                    }}
                  />
                </Box>
                <AlgerianFlagIcon />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '13px' }}>
                    {db.enterprise.nom}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.2 }}>
                    <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 700, fontSize: '10px' }}>
                      {db.enterprise.regime}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: 'monospace', fontSize: '10px' }}>
                      • {db.enterprise.exercice}
                    </Typography>
                  </Box>
                </Box>
              </Box>
              
              <MuiButton
                variant="outlined"
                size="small"
                onClick={handleOpenCompanyMenu}
                sx={{
                  borderRadius: 1.5,
                  px: 1.25,
                  py: 0.4,
                  fontWeight: 600,
                  fontSize: '11px',
                  textTransform: 'none',
                  minWidth: 'auto'
                }}              >
                {t('app.switchFolder')}
              </MuiButton>
            </Box>
          ))}

          {/* Render Active Component */}
          <Box className="animate-fade-in" sx={{ position: 'relative', width: '100%', minWidth: 0 }}>
            <Suspense
              fallback={
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 8 }}>
                  <Box sx={{ width: '150px' }}>
                    <LinearProgress sx={{ borderRadius: 2, height: 4, bgcolor: 'divider', '& .MuiLinearProgress-bar': { borderRadius: 2 } }} />
                  </Box>
                </Box>
              }
            >
              {activeComponent}
            </Suspense>
          </Box>
        </Box>

      {/* Global Company Switcher Dropdown Menu */}
        {!(db?.noCompany) && (
      <Menu
        anchorEl={companyMenuAnchor}
        open={isCompanyMenuOpen}
        onClose={handleCloseCompanyMenu}
        slotProps={{
          paper: {
            sx: {
              mt: 1.5,
              width: 280,
              borderRadius: 3.5,
              border: '1px solid',
              borderColor: 'divider',
              boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
              p: 1,
              bgcolor: 'background.paper',
              backgroundImage: 'none'
            }
          }
        }}
        transformOrigin={{ horizontal: 'left', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
      >
        <Box sx={{ px: 2, py: 1, borderBottom: '1px solid', borderColor: 'divider', mb: 1 }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '9px' }}>
            {t('app.selectFolder')}
          </Typography>
        </Box>
        
        {uniqueCompaniesList.map((c) => {
          const isSelected = c.nom === db?.enterprise?.nom;
          return (
            <MenuItem 
              key={c.id} 
              onClick={async () => {
                handleCloseCompanyMenu();
                // Find company record with same name and matching current exercise year, fallback to first available
                const currentExercice = db?.enterprise?.exercice;
                let targetCompany = (db?.companiesList || []).find(item => item.nom === c.nom && item.exercice === currentExercice);
                if (!targetCompany) {
                  targetCompany = (db?.companiesList || []).find(item => item.nom === c.nom);
                }
                if (targetCompany) {
                  await handleSelectCompany(targetCompany.id);
                }}}
              selected={isSelected}
              sx={{
                borderRadius: 2.5,
                py: 1.25,
                px: 1.5,
                mb: 0.5,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'start',
                borderLeft: isSelected ? '4px solid var(--color-primary)' : '4px solid transparent',
                bgcolor: isSelected ? 'color-mix(in srgb, var(--color-primary) 5%, transparent)' : 'transparent',
                '&:hover': {
                  bgcolor: isSelected ? 'color-mix(in srgb, var(--color-primary) 8%, transparent)' : 'action.hover'
                }}}            >
              <Typography variant="body2" sx={{ fontWeight: isSelected ? 800 : 600, color: isSelected ? 'primary.main' : 'text.primary', lineClamp: 1, textOverflow: 'ellipsis', overflow: 'hidden', width: '100%' }}>
                {c.nom}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.25 }}>
                <Typography variant="caption" sx={{ color: isSelected ? 'primary.main' : 'text.secondary', fontSize: '9px', fontWeight: 800 }}>
                  {c.regime}
                </Typography>
              </Box>
            </MenuItem>
          );
        })}

        <Divider sx={{ my: 1 }} />
        
        <MenuItem 
          onClick={() => {
            handleCloseCompanyMenu();
            setActiveTab('COMPANIES');
          }}
          sx={{
            borderRadius: 2,
            py: 1,
            color: 'primary.main',
            fontWeight: 700,
            fontSize: '0.8rem',
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            '&:hover': {
              bgcolor: 'color-mix(in srgb, var(--color-primary) 5%, transparent)'
            }
          }}
        >
          <AddIcon fontSize="small" />
          {t('app.manageFolders')}
        </MenuItem>
      </Menu>
        )}

      {/* Global Exercice Switcher Dropdown Menu */}
      <Menu
        anchorEl={exerciceMenuAnchor}
        open={isExerciceMenuOpen}
        onClose={handleCloseExerciceMenu}
        slotProps={{
          paper: {
            sx: {
              mt: 1.5,
              width: 180,
              borderRadius: 3.5,
              border: '1px solid',
              borderColor: 'divider',
              boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
              p: 1,
              bgcolor: 'background.paper',
              backgroundImage: 'none'
            }
          }
        }}
        transformOrigin={{ horizontal: 'left', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
      >
        <Box sx={{ px: 2, py: 1, borderBottom: '1px solid', borderColor: 'divider', mb: 1 }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '9px' }}>
            {lang === 'fr' ? 'Année d\'exercice' : 'السنة المالية'}
          </Typography>
        </Box>
        
        {availableExercices.map((ex) => {
          const isSelected = ex === db?.enterprise?.exercice;
          return (
            <MenuItem 
              key={ex} 
              onClick={async () => {
                handleCloseExerciceMenu();
                const targetCompany = (db?.companiesList || []).find(item => item.nom === db?.enterprise?.nom && item.exercice === ex);
                if (targetCompany) {
                  await handleSelectCompany(targetCompany.id);
                }}}              selected={isSelected}
              sx={{
                borderRadius: 2,
                py: 1,
                px: 1.5,
                mb: 0.5,
                fontWeight: isSelected ? 800 : 500,
                color: isSelected ? 'primary.main' : 'text.primary',
                bgcolor: isSelected ? 'color-mix(in srgb, var(--color-primary) 5%, transparent)' : 'transparent',
                '&:hover': {
                  bgcolor: isSelected ? 'color-mix(in srgb, var(--color-primary) 8%, transparent)' : 'action.hover'
                }}}            >
              <Typography variant="body2" sx={{ fontWeight: isSelected ? 800 : 600, fontFamily: 'monospace' }}>
                {ex}
              </Typography>
            </MenuItem>
          );
        })}
      </Menu>

      {/* Global Language Selector Dropdown Menu */}
      <Menu
        anchorEl={languageMenuAnchor}
        open={isLanguageMenuOpen}
        onClose={handleCloseLanguageMenu}
        slotProps={{
          paper: {
            sx: {
              mt: 1.5,
              minWidth: 220,
              borderRadius: 3.5,
              border: '1px solid',
              borderColor: 'divider',
              boxShadow: '0 12px 36px rgba(0,0,0,0.18)',
              p: 1,
              bgcolor: 'background.paper',
              backgroundImage: 'none'
            }
          }
        }}
        transformOrigin={{ horizontal: 'left', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
      >
        <Box sx={{ px: 2, py: 1, borderBottom: '1px solid', borderColor: 'divider', mb: 1 }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '9.5px' }}>
            {lang === 'ar' ? 'اختر لغة الواجهة' : 'Sélectionner la langue'}
          </Typography>
        </Box>

        <MenuItem
          onClick={() => handleSelectLanguage('fr')}
          selected={lang === 'fr'}
          sx={{
            borderRadius: 2,
            py: 1.25,
            px: 1.5,
            mb: 0.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            bgcolor: lang === 'fr' ? 'color-mix(in srgb, var(--color-primary) 8%, transparent)' : 'transparent',
            '&:hover': {
              bgcolor: lang === 'fr' ? 'color-mix(in srgb, var(--color-primary) 12%, transparent)' : 'action.hover'
            }
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography sx={{ fontSize: '20px', lineHeight: 1 }}>🇫🇷</Typography>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: lang === 'fr' ? 800 : 600, fontSize: '13px', color: lang === 'fr' ? 'primary.main' : 'text.primary' }}>
                Français
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '10px', display: 'block' }}>
                Français (SCF Algérie)
              </Typography>
            </Box>
          </Box>
          {lang === 'fr' && <CheckCircleIcon sx={{ fontSize: 18, color: 'primary.main' }} />}
        </MenuItem>

        <MenuItem
          onClick={() => handleSelectLanguage('ar')}
          selected={lang === 'ar'}
          sx={{
            borderRadius: 2,
            py: 1.25,
            px: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            bgcolor: lang === 'ar' ? 'color-mix(in srgb, var(--color-primary) 8%, transparent)' : 'transparent',
            '&:hover': {
              bgcolor: lang === 'ar' ? 'color-mix(in srgb, var(--color-primary) 12%, transparent)' : 'action.hover'
            }
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography sx={{ fontSize: '20px', lineHeight: 1 }}>🇩🇿</Typography>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: lang === 'ar' ? 800 : 600, fontSize: '13px', color: lang === 'ar' ? 'primary.main' : 'text.primary' }}>
                العربية
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '10px', display: 'block' }}>
                اللغة العربية (الجزائر)
              </Typography>
            </Box>
          </Box>
          {lang === 'ar' && <CheckCircleIcon sx={{ fontSize: 18, color: 'primary.main' }} />}
        </MenuItem>
      </Menu>

      {/* Dialogue de mise à niveau enrichi avec sélection directe de forfaits */}
      <UpgradePlanModal
        open={upgradeAlert.show}
        onClose={() => setUpgradeAlert({ show: false, message: "" })}
        message={upgradeAlert.message}
        limitType={upgradeAlert.limitType}
        currentLimit={upgradeAlert.currentLimit}
        currentPlanName={upgradeAlert.currentPlanName || db?.activeUserSubscription?.planName}
        subscription={db?.activeUserSubscription}
        saasSettings={db?.saasSettings}
        onSubscriptionUpdated={(newSub) => {
          setDb(prev => prev ? ({ ...prev, activeUserSubscription: newSub }) : prev);
          fetchDB();
        }}
        onNavigateToFullPlans={() => setActiveTab('SUBSCRIPTION')}
      />

      {/* Dialogue de déconnexion */}
      <Dialog
        open={isLogoutDialogOpen}
        onClose={() => setIsLogoutDialogOpen(false)}
        aria-labelledby="logout-dialog-title"
        aria-describedby="logout-dialog-description"
        sx={{
          "& .MuiPaper-root": {
            borderRadius: 3,
            p: 1,
            bgcolor: "background.paper",
            backgroundImage: "none",
          }
        }}
      >

        <DialogTitle id="logout-dialog-title" sx={{ fontWeight: 800, pb: 1 }}>
          {lang === 'ar' ? 'تسجيل الخروج' : 'Se déconnecter'}
        </DialogTitle>

        <DialogContent>

          <DialogContentText id="logout-dialog-description" sx={{ color: 'text.secondary', fontSize: '0.9rem' }}>
            {lang === 'ar' 
              ? 'هل أنت متأكد أنك تريد تسجيل الخروج؟' 
              : 'Voulez-vous vraiment vous déconnecter de votre compte ?'}
          </DialogContentText>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <MuiButton 
            onClick={() => setIsLogoutDialogOpen(false)} 
            variant="outlined"
            color="inherit"
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
          >
            {lang === 'ar' ? 'إلغاء' : 'Annuler'}
          </MuiButton>
          <MuiButton 
            onClick={() => {
              setIsLogoutDialogOpen(false);
              logout();
            }} 
            variant="contained"
            color="error"
            autoFocus
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
          >
            {lang === 'ar' ? 'تسجيل الخروج' : 'Se déconnecter'}
          </MuiButton>
        </DialogActions>
      </Dialog>
      {/* Support Tickets Dialog */}
      <SupportTicketsDialog
        open={supportOpen}
        onClose={() => setSupportOpen(false)}
        token={token}
      />

      </Box>
    </ThemeProvider>
    </CacheProvider>
  );
}
