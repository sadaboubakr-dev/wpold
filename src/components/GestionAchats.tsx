import React, { useState, useMemo } from 'react';
import {
  Facture,
  FactureItem,
  BonMagasin,
  Compte,
  EnterpriseInfo,
  ArticleCatalogue,
  DemandeAchat,
  BonCommandeFournisseur,
  ReglementFournisseur
} from '../types';
import {
  Plus,
  Search,
  FileText,
  ShoppingBag,
  Truck,
  CheckCircle2,
  Clock,
  ArrowRight,
  Printer,
  Trash2,
  Edit3,
  Package,
  CreditCard,
  TrendingDown,
  Building2,
  Receipt,
  X,
  ClipboardList,
  Check,
  Eye,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import {
  DEFAULT_CATALOGUE_ARTICLES,
  DEFAULT_DEMANDES_ACHATS,
  DEFAULT_BONS_COMMANDE_FOURNISSEURS,
  DEFAULT_REGLEMENTS_FOURNISSEURS
} from '../defaultData';
import { ProductQuickAddBar, ProductLineAutocompleteInput } from './ProductAutocomplete';
import { TiersAutocompleteInput, useAvailableTiers, saveCustomTierToStorage } from './TiersAutocomplete';
import { FacturePrintPreviewModal } from './FacturePrintPreviewModal';

interface GestionAchatsProps {
  factures: Facture[];
  bonsMagasin: BonMagasin[];
  comptes: Compte[];
  enterprise?: EnterpriseInfo;
  catalogueArticles?: ArticleCatalogue[];
  demandesAchats?: DemandeAchat[];
  bonsCommandeFournisseurs?: BonCommandeFournisseur[];
  reglementsFournisseurs?: ReglementFournisseur[];
  onAddOrUpdateFacture: (facture: Facture, options?: any) => Promise<boolean>;
  onComptabiliserFacture: (id: string) => Promise<boolean>;
  onDeleteFacture: (id: string) => Promise<boolean>;
  onAddOrUpdateBonMagasin: (bon: BonMagasin, options?: any) => Promise<boolean>;
  onSaveAchatsData: (payload: {
    catalogueArticles?: ArticleCatalogue[];
    demandesAchats?: DemandeAchat[];
    bonsCommandeFournisseurs?: BonCommandeFournisseur[];
    reglementsFournisseurs?: ReglementFournisseur[];
    createEcriture?: any;
  }) => Promise<boolean>;
  onNavigateToTab?: (tab: string) => void;
}

const SCF_CATEGORIES_ACHAT = [
  { code: '380', label: '380 — Achats de marchandises stockées (Revente)' },
  { code: '381', label: '381 — Achats de matières premières et fournitures' },
  { code: '382', label: '382 — Autres approvisionnements stockés' },
  { code: '604', label: '604 — Études et prestations de services' },
  { code: '605', label: '605 — Achats de petit matériel et équipements' },
  { code: '606', label: '606 — Achats non stockés (Électricité, Eau, Fournitures bureau)' },
  { code: '611', label: '611 — Sous-traitance générale' },
  { code: '613', label: '613 — Locations immobilières et matériels' },
  { code: '615', label: '615 — Entretien, réparations et maintenance' },
  { code: '616', label: '616 — Primes d\'assurances' },
  { code: '622', label: '622 — Honoraires et intermédiaires' },
  { code: '624', label: '624 — Transports de biens sur achats' },
  { code: '626', label: '626 — Frais postaux et télécommunications' },
  { code: '204', label: '204 — Immobilisation : Logiciels informatiques' },
  { code: '215', label: '215 — Immobilisation : Installations techniques & Outillage' },
  { code: '2182', label: '2182 — Immobilisation : Matériel de transport' },
  { code: '2183', label: '2183 — Immobilisation : Matériel informatique et de bureau' },
  { code: '2184', label: '2184 — Immobilisation : Mobilier de bureau' }
];

export default function GestionAchats({
  factures = [],
  bonsMagasin = [],
  comptes = [],
  enterprise,
  catalogueArticles: propCatalogue,
  demandesAchats: propDemandes,
  bonsCommandeFournisseurs: propBC,
  reglementsFournisseurs: propReglements,
  onAddOrUpdateFacture,
  onComptabiliserFacture,
  onDeleteFacture,
  onAddOrUpdateBonMagasin,
  onSaveAchatsData,
  onNavigateToTab
}: GestionAchatsProps) {
  const [activeSubTab, setActiveSubTab] = useState<'OVERVIEW' | 'DEMANDES' | 'COMMANDES' | 'FACTURES' | 'REGLEMENTS' | 'FOURNISSEURS'>('OVERVIEW');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const catalogue = propCatalogue && propCatalogue.length > 0 ? propCatalogue : DEFAULT_CATALOGUE_ARTICLES;
  const demandesList = propDemandes || DEFAULT_DEMANDES_ACHATS;
  const bcList = propBC || DEFAULT_BONS_COMMANDE_FOURNISSEURS;
  const reglementsList = propReglements || DEFAULT_REGLEMENTS_FOURNISSEURS;

  const facturesAchat = useMemo(() => factures.filter(f => f.type === 'ACHAT'), [factures]);
  const bonsReception = useMemo(() => bonsMagasin.filter(b => b.type === 'BL_ACHAT'), [bonsMagasin]);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3800);
  };

  // Suppliers Directory
  const fournisseursDirectory = useMemo(() => {
    const map = new Map<string, { nom: string; nif?: string; nis?: string; rc?: string; ai?: string; totalAchatsTTC: number; facturesCount: number; bcCount: number }>();
    facturesAchat.forEach(f => {
      const key = (f.tiersNom || '').trim().toLowerCase();
      if (!key) return;
      const cur = map.get(key) || { nom: f.tiersNom, nif: f.tiersNIF, nis: f.tiersNIS, rc: f.tiersRC, ai: f.tiersAI, totalAchatsTTC: 0, facturesCount: 0, bcCount: 0 };
      cur.totalAchatsTTC += Number(f.totalTTC) || 0;
      cur.facturesCount += 1;
      if (!cur.nif && f.tiersNIF) cur.nif = f.tiersNIF;
      if (!cur.rc && f.tiersRC) cur.rc = f.tiersRC;
      map.set(key, cur);
    });
    bcList.forEach(bc => {
      const key = (bc.fournisseurNom || '').trim().toLowerCase();
      if (!key) return;
      const cur = map.get(key) || { nom: bc.fournisseurNom, nif: bc.fournisseurNIF, nis: bc.fournisseurNIS, rc: bc.fournisseurRC, ai: bc.fournisseurAI, totalAchatsTTC: 0, facturesCount: 0, bcCount: 0 };
      cur.bcCount += 1;
      map.set(key, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.totalAchatsTTC - a.totalAchatsTTC);
  }, [facturesAchat, bcList]);

  // Financial KPIs for Purchasing
  const kpis = useMemo(() => {
    const achatsHT = facturesAchat.reduce((s, f) => s + (Number(f.totalHT) || 0), 0);
    const achatsTTC = facturesAchat.reduce((s, f) => s + (Number(f.totalTTC) || 0), 0);
    const tvaDeductible = facturesAchat.reduce((s, f) => s + (Number(f.totalTVA) || 0), 0);

    const regMap = new Map<string, number>();
    reglementsList.forEach(r => {
      if (r.factureId) {
        regMap.set(r.factureId, (regMap.get(r.factureId) || 0) + (Number(r.montant) || 0));
      }
    });

    let totalDecaisse = 0;
    facturesAchat.forEach(f => {
      const explicitPaid = regMap.get(f.id) || 0;
      if (explicitPaid > 0) {
        totalDecaisse += Math.min(f.totalTTC, explicitPaid);
      } else if (f.paymentMethod === 'CASH' || f.paymentMethod === 'BANK') {
        totalDecaisse += Number(f.totalTTC) || 0;
      }
    });

    const dettesFournisseurs = Math.max(0, achatsTTC - totalDecaisse);
    return { achatsHT, achatsTTC, tvaDeductible, totalDecaisse, dettesFournisseurs };
  }, [facturesAchat, reglementsList]);

  // Modals State
  const [isDemandeModalOpen, setIsDemandeModalOpen] = useState(false);
  const [editingDemande, setEditingDemande] = useState<DemandeAchat | null>(null);

  const [isBCModalOpen, setIsBCModalOpen] = useState(false);
  const [editingBC, setEditingBC] = useState<BonCommandeFournisseur | null>(null);
  const [previewBC, setPreviewBC] = useState<BonCommandeFournisseur | null>(null);

  const [isFactureAchatModalOpen, setIsFactureAchatModalOpen] = useState(false);
  const [previewFactureData, setPreviewFactureData] = useState<{ facture: Facture; autoPrint?: boolean } | null>(null);
  const factureAchatFormRef = React.useRef<HTMLDivElement>(null);

  const availableTiers = useAvailableTiers({
    factures,
    bonsMagasin,
    bonsCommandeFournisseurs: bcList,
  });

  const [newFactureAchatForm, setNewFactureAchatForm] = useState<{
    id?: string;
    numero: string;
    date: string;
    tiersNom: string;
    tiersNIF: string;
    tiersNIS?: string;
    tiersRC?: string;
    tiersAI?: string;
    categorieAchat: string;
    paymentMethod: 'CASH' | 'BANK' | 'CREDIT';
    isAccounted: boolean;
    generateBL: boolean;
    items: FactureItem[];
  }>({
    numero: `FA-${new Date().getFullYear()}-${String(facturesAchat.length + 1).padStart(3, '0')}`,
    date: new Date().toISOString().slice(0, 10),
    tiersNom: '',
    tiersNIF: '',
    tiersNIS: '',
    tiersRC: '',
    tiersAI: '',
    categorieAchat: '380',
    paymentMethod: 'CREDIT',
    isAccounted: true,
    generateBL: true,
    items: [{ id: 'fa-it-1', description: '', quantity: 1, unitPrice: 0, tvaRate: 19, categorieAchat: '380', compteAchat: '380' }]
  });

  const handleOpenNewFactureAchatSection = () => {
    if (activeSubTab !== 'FACTURES') {
      setActiveSubTab('FACTURES');
    } else if (isFactureAchatModalOpen && !newFactureAchatForm.id) {
      setIsFactureAchatModalOpen(false);
      return;
    }
    setNewFactureAchatForm({
      id: undefined,
      numero: `FA-${new Date().getFullYear()}-${String(facturesAchat.length + 1).padStart(3, '0')}`,
      date: new Date().toISOString().slice(0, 10),
      tiersNom: '',
      tiersNIF: '',
      tiersNIS: '',
      tiersRC: '',
      tiersAI: '',
      categorieAchat: '380',
      paymentMethod: 'CREDIT',
      isAccounted: true,
      generateBL: true,
      items: [{ id: `fa-it-${Date.now()}`, description: '', quantity: 1, unitPrice: 0, tvaRate: 19, categorieAchat: '380', compteAchat: '380' }]
    });
    setIsFactureAchatModalOpen(true);
    setTimeout(() => {
      factureAchatFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  };

  const handleEditFactureAchat = (fac: Facture) => {
    if (activeSubTab !== 'FACTURES') {
      setActiveSubTab('FACTURES');
    }
    setNewFactureAchatForm({
      id: fac.id,
      numero: fac.numero,
      date: fac.date,
      tiersNom: fac.tiersNom,
      tiersNIF: fac.tiersNIF || '',
      tiersNIS: fac.tiersNIS || '',
      tiersRC: fac.tiersRC || '',
      tiersAI: fac.tiersAI || '',
      categorieAchat: fac.categorieAchat || fac.compteAchat || '380',
      paymentMethod: fac.paymentMethod,
      isAccounted: fac.isAccounted,
      generateBL: false,
      items: fac.items.length > 0 ? fac.items.map(it => ({ ...it })) : [{ id: `fa-it-${Date.now()}`, description: '', quantity: 1, unitPrice: 0, tvaRate: 19 }]
    });
    setIsFactureAchatModalOpen(true);
    setTimeout(() => {
      factureAchatFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  };

  const [isReglementModalOpen, setIsReglementModalOpen] = useState(false);
  const [reglementForm, setReglementForm] = useState<{
    factureId: string;
    factureNumero: string;
    fournisseurNom: string;
    montant: number;
    date: string;
    modePaiement: 'VIREMENT' | 'CHEQUE' | 'CASH' | 'TRAITE' | 'BANK';
    referencePaiement: string;
    notes: string;
  }>({
    factureId: '',
    factureNumero: '',
    fournisseurNom: '',
    montant: 0,
    date: new Date().toISOString().slice(0, 10),
    modePaiement: 'VIREMENT',
    referencePaiement: '',
    notes: ''
  });

  const computeTotals = (items: FactureItem[], paymentMethod: 'CASH' | 'BANK' | 'CREDIT' = 'CREDIT') => {
    const totalHT = items.reduce((s, it) => s + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), 0);
    const totalTVA = items.reduce((s, it) => {
      const lineHT = (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0);
      return s + lineHT * ((Number(it.tvaRate) ?? 19) / 100);
    }, 0);
    const rawTTC = totalHT + totalTVA;
    let timbre = 0;
    if (paymentMethod === 'CASH' && rawTTC > 0) {
      timbre = Math.min(10000, Math.max(100, Math.ceil(rawTTC * 0.01)));
    }
    return { totalHT, totalTVA, timbre, totalTTC: rawTTC + timbre };
  };

  // --- DEMANDE D'ACHAT HANDLERS ---
  const handleOpenNewDemande = () => {
    setEditingDemande({
      id: `da-${Date.now()}`,
      numero: `DA-${new Date().getFullYear()}-${String(demandesList.length + 1).padStart(3, '0')}`,
      date: new Date().toISOString().slice(0, 10),
      demandeur: 'Responsable Approvisionnement',
      departement: 'Exploitation & Logistique',
      priorite: 'NORMALE',
      motif: '',
      fournisseurSuggere: '',
      items: [{ id: `dai-${Date.now()}`, description: '', quantity: 1, estimatedPrice: 0, categorieAchat: '380' }],
      totalEstimeHT: 0,
      statut: 'EN_ATTENTE'
    });
    setIsDemandeModalOpen(true);
  };

  const handleSaveDemande = async () => {
    if (!editingDemande || !editingDemande.motif.trim()) {
      showToast('Veuillez indiquer le motif de la demande d\'achat.', 'error');
      return;
    }
    const totalEstimeHT = editingDemande.items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.estimatedPrice) || 0), 0);
    const finalDA: DemandeAchat = { ...editingDemande, totalEstimeHT };
    const exists = demandesList.some(d => d.id === finalDA.id);
    const updated = exists ? demandesList.map(d => (d.id === finalDA.id ? finalDA : d)) : [finalDA, ...demandesList];
    await onSaveAchatsData({ demandesAchats: updated });
    setIsDemandeModalOpen(false);
    setEditingDemande(null);
    showToast(`Demande d'achat ${finalDA.numero} enregistrée.`);
  };

  const handleConvertDemandeToBC = async (da: DemandeAchat) => {
    const bcNum = `BC-FRN-${new Date().getFullYear()}-${String(bcList.length + 1).padStart(3, '0')}`;
    const items: FactureItem[] = da.items.map(it => ({
      id: `bcfi-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      description: it.description,
      quantity: Number(it.quantity) || 1,
      unitPrice: Number(it.estimatedPrice) || 0,
      tvaRate: 19,
      categorieAchat: it.categorieAchat || '380',
      compteAchat: it.categorieAchat || '380'
    }));
    const { totalHT, totalTVA, totalTTC } = computeTotals(items);
    const newBC: BonCommandeFournisseur = {
      id: `bcf-${Date.now()}`,
      numero: bcNum,
      date: new Date().toISOString().slice(0, 10),
      dateLivraisonPrevue: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      fournisseurNom: da.fournisseurSuggere || 'Fournisseur à préciser',
      categorieAchat: da.items[0]?.categorieAchat || '380',
      items,
      totalHT,
      totalTVA,
      totalTTC,
      statut: 'CONFIRME',
      demandeAchatId: da.id,
      conditionsPaiement: 'Paiement à réception de facture'
    };

    const updatedDA = demandesList.map(d =>
      d.id === da.id ? { ...d, statut: 'COMMANDEE' as const, bonCommandeId: newBC.id, bonCommandeNumero: bcNum } : d
    );
    await onSaveAchatsData({
      demandesAchats: updatedDA,
      bonsCommandeFournisseurs: [newBC, ...bcList]
    });
    showToast(`Demande ${da.numero} convertie en Bon de Commande Fournisseur ${bcNum} !`);
    setActiveSubTab('COMMANDES');
  };

  // --- BON DE COMMANDE FOURNISSEUR HANDLERS ---
  const handleOpenNewBC = () => {
    setEditingBC({
      id: `bcf-${Date.now()}`,
      numero: `BC-FRN-${new Date().getFullYear()}-${String(bcList.length + 1).padStart(3, '0')}`,
      date: new Date().toISOString().slice(0, 10),
      dateLivraisonPrevue: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      fournisseurNom: '',
      fournisseurNIF: '',
      fournisseurNIS: '',
      fournisseurRC: '',
      fournisseurAI: '',
      categorieAchat: '380',
      items: [{ id: `bcfi-${Date.now()}`, description: '', quantity: 1, unitPrice: 0, tvaRate: 19, categorieAchat: '380', compteAchat: '380' }],
      totalHT: 0,
      totalTVA: 0,
      totalTTC: 0,
      statut: 'CONFIRME',
      conditionsPaiement: 'Virement bancaire à 30 jours'
    });
    setIsBCModalOpen(true);
  };

  const handleSaveBC = async () => {
    if (!editingBC || !editingBC.fournisseurNom.trim()) {
      showToast('Veuillez renseigner le nom du fournisseur.', 'error');
      return;
    }
    const { totalHT, totalTVA, totalTTC } = computeTotals(editingBC.items);
    const finalBC: BonCommandeFournisseur = { ...editingBC, totalHT, totalTVA, totalTTC };
    const exists = bcList.some(b => b.id === finalBC.id);
    const updated = exists ? bcList.map(b => (b.id === finalBC.id ? finalBC : b)) : [finalBC, ...bcList];
    await onSaveAchatsData({ bonsCommandeFournisseurs: updated });
    setIsBCModalOpen(false);
    setEditingBC(null);
    showToast(`Bon de Commande Fournisseur ${finalBC.numero} enregistré.`);
  };

  const handleGenerateBLFromBC = async (bc: BonCommandeFournisseur) => {
    const blNum = `BL-${new Date().getFullYear()}-${String(bonsReception.length + 1).padStart(3, '0')}`;
    const totalQuantite = bc.items.reduce((s, it) => s + (Number(it.quantity) || 0), 0);
    const newBon: BonMagasin = {
      id: `bl-${Date.now()}`,
      numero: blNum,
      type: 'BL_ACHAT',
      date: new Date().toISOString().slice(0, 10),
      tiersNom: bc.fournisseurNom,
      tiersNIF: bc.fournisseurNIF,
      tiersNIS: bc.fournisseurNIS,
      tiersRC: bc.fournisseurRC,
      tiersAI: bc.fournisseurAI,
      depotNom: 'Magasin Central Alger',
      motif: `Réception commande fournisseur ${bc.numero}`,
      items: bc.items.map(it => ({
        id: `bmi-${Math.random().toString(36).slice(2, 8)}`,
        description: it.description,
        quantity: Number(it.quantity) || 1,
        unitPrice: Number(it.unitPrice) || 0,
        compteStock: '30',
        compteContrepartie: '380'
      })),
      totalQuantite,
      totalHT: bc.totalHT,
      isAccounted: false
    };
    const ok = await onAddOrUpdateBonMagasin(newBon);
    if (ok) {
      const updatedBCs = bcList.map(b =>
        b.id === bc.id ? { ...b, statut: 'RECEPTIONNE' as const, bonReceptionId: newBon.id, bonReceptionNumero: blNum } : b
      );
      await onSaveAchatsData({ bonsCommandeFournisseurs: updatedBCs });
      showToast(`Bon de Réception / Entrée Magasin (${blNum}) généré avec succès !`);
    }
  };

  const handleConvertBCToFacture = async (bc: BonCommandeFournisseur) => {
    const faNum = `FA-${new Date().getFullYear()}-${String(facturesAchat.length + 1).padStart(3, '0')}`;
    const newFacture: Facture = {
      id: `fa-${Date.now()}`,
      numero: faNum,
      type: 'ACHAT',
      date: new Date().toISOString().slice(0, 10),
      tiersNom: bc.fournisseurNom,
      tiersNIF: bc.fournisseurNIF,
      tiersNIS: bc.fournisseurNIS,
      tiersRC: bc.fournisseurRC,
      tiersAI: bc.fournisseurAI,
      categorieAchat: bc.categorieAchat || '380',
      compteAchat: bc.categorieAchat || '380',
      items: bc.items.map(it => ({
        ...it,
        categorieAchat: it.categorieAchat || bc.categorieAchat || '380',
        compteAchat: it.compteAchat || bc.categorieAchat || '380'
      })),
      paymentMethod: 'CREDIT',
      timbre: 0,
      totalHT: bc.totalHT,
      totalTVA: bc.totalTVA,
      totalTTC: bc.totalTTC,
      isAccounted: true,
      bonMagasinId: bc.bonReceptionId,
      bonMagasinNumero: bc.bonReceptionNumero
    };
    const ok = await onAddOrUpdateFacture(newFacture, {
      generateBonMagasin: !bc.bonReceptionId && (bc.categorieAchat || '380').startsWith('38'),
      linkBonMagasinId: bc.bonReceptionId,
      depotNom: 'Magasin Central'
    });
    if (ok) {
      const updatedBCs = bcList.map(b =>
        b.id === bc.id ? { ...b, statut: 'FACTURE' as const, factureId: newFacture.id, factureNumero: faNum } : b
      );
      await onSaveAchatsData({ bonsCommandeFournisseurs: updatedBCs });
      showToast(`Facture d'Achat ${faNum} générée et comptabilisée au journal des achats !`);
      setActiveSubTab('FACTURES');
    }
  };

  // --- CREATE OR UPDATE FACTURE ACHAT DIRECTLY ---
  const handleSaveNewFactureAchat = async () => {
    if (!newFactureAchatForm.tiersNom.trim()) {
      showToast('Veuillez renseigner le nom du fournisseur.', 'error');
      return;
    }
    const validItems = newFactureAchatForm.items
      .filter(i => i.description.trim() !== '')
      .map(i => ({
        ...i,
        categorieAchat: newFactureAchatForm.categorieAchat,
        compteAchat: newFactureAchatForm.categorieAchat
      }));
    if (validItems.length === 0) {
      showToast('Veuillez ajouter au moins une ligne d\'achat.', 'error');
      return;
    }
    saveCustomTierToStorage({
      nom: newFactureAchatForm.tiersNom.trim(),
      type: 'FOURNISSEUR',
      nif: newFactureAchatForm.tiersNIF,
      nis: newFactureAchatForm.tiersNIS,
      rc: newFactureAchatForm.tiersRC,
      ai: newFactureAchatForm.tiersAI,
    });

    const { totalHT, totalTVA, timbre, totalTTC } = computeTotals(validItems, newFactureAchatForm.paymentMethod);
    const isEditing = Boolean(newFactureAchatForm.id);
    const facturePayload: Facture = {
      id: newFactureAchatForm.id || `fa-${Date.now()}`,
      numero: newFactureAchatForm.numero,
      type: 'ACHAT',
      date: newFactureAchatForm.date,
      tiersNom: newFactureAchatForm.tiersNom,
      tiersNIF: newFactureAchatForm.tiersNIF || undefined,
      tiersNIS: newFactureAchatForm.tiersNIS || undefined,
      tiersRC: newFactureAchatForm.tiersRC || undefined,
      tiersAI: newFactureAchatForm.tiersAI || undefined,
      categorieAchat: newFactureAchatForm.categorieAchat,
      compteAchat: newFactureAchatForm.categorieAchat,
      items: validItems,
      paymentMethod: newFactureAchatForm.paymentMethod,
      timbre,
      totalHT,
      totalTVA,
      totalTTC,
      isAccounted: newFactureAchatForm.isAccounted
    };
    const ok = await onAddOrUpdateFacture(facturePayload, {
      generateBonMagasin: !isEditing && newFactureAchatForm.generateBL && newFactureAchatForm.categorieAchat.startsWith('38'),
      depotNom: 'Magasin Central'
    });
    if (ok) {
      setIsFactureAchatModalOpen(false);
      showToast(
        isEditing
          ? `Facture d'achat ${facturePayload.numero} modifiée avec succès.`
          : `Facture d'achat ${facturePayload.numero} enregistrée et imputée sur le compte ${facturePayload.compteAchat}.`
      );
    }
  };

  // --- REGLEMENT FOURNISSEUR HANDLER ---
  const handleOpenReglementFournisseur = (facture?: Facture) => {
    setReglementForm({
      factureId: facture?.id || '',
      factureNumero: facture?.numero || '',
      fournisseurNom: facture?.tiersNom || '',
      montant: facture?.totalTTC || 0,
      date: new Date().toISOString().slice(0, 10),
      modePaiement: 'VIREMENT',
      referencePaiement: `CHQ-${Date.now().toString().slice(-5)}`,
      notes: facture ? `Règlement fournisseur facture ${facture.numero}` : ''
    });
    setIsReglementModalOpen(true);
  };

  const handleSaveReglementFournisseur = async () => {
    if (!reglementForm.fournisseurNom.trim() || reglementForm.montant <= 0) {
      showToast('Veuillez renseigner le fournisseur et un montant valide.', 'error');
      return;
    }
    const regNum = `REG-FRN-${new Date().getFullYear()}-${String(reglementsList.length + 1).padStart(3, '0')}`;
    const compteTresorerie = reglementForm.modePaiement === 'CASH' ? '53' : '512';
    const journalType = reglementForm.modePaiement === 'CASH' ? 'CAISSE' : 'BANQUE';
    const ecritureId = `ecr-reg-frn-${Date.now()}`;

    const newReg: ReglementFournisseur = {
      id: `reg-f-${Date.now()}`,
      numero: regNum,
      date: reglementForm.date,
      factureId: reglementForm.factureId || undefined,
      factureNumero: reglementForm.factureNumero || 'ACOMPTE-FRN',
      fournisseurNom: reglementForm.fournisseurNom,
      montant: Number(reglementForm.montant),
      modePaiement: reglementForm.modePaiement,
      referencePaiement: reglementForm.referencePaiement,
      compteTresorerie,
      journalEntryId: ecritureId,
      notes: reglementForm.notes
    };

    const ecriture = {
      id: ecritureId,
      date: reglementForm.date,
      pieceRef: reglementForm.referencePaiement || regNum,
      libelle: `Décaissement Fournisseur ${reglementForm.fournisseurNom} (${reglementForm.factureNumero || regNum})`,
      journal: journalType,
      lignes: [
        { compteNumero: '401', debit: Number(reglementForm.montant), credit: 0 },
        { compteNumero: compteTresorerie, debit: 0, credit: Number(reglementForm.montant) }
      ]
    };

    const updatedRegs = [newReg, ...reglementsList];
    await onSaveAchatsData({ reglementsFournisseurs: updatedRegs, createEcriture: ecriture });
    setIsReglementModalOpen(false);
    showToast(`Décaissement ${regNum} enregistré et écriture comptable (401 / ${compteTresorerie}) générée !`);
  };

  return (
    <div className="space-y-6 pb-10">
      {toastMsg && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold transition-all ${
            toastMsg.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 mb-1">
              <span>Cycle d'Approvisionnement & Comptabilité Fournisseurs SCF</span>
              <span aria-hidden="true">·</span>
              <span>Comptes 38x / 60-62 / 2xx / 401-404 / 4456</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Module Complet de Gestion des Achats
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Demandes d'Achat, Bons de Commande Fournisseurs, Réceptions Magasin (BL), Factures d'Achat et Règlements Fournisseurs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleOpenNewDemande}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ClipboardList className="w-4 h-4 text-amber-600" />
              <span>Demande d'Achat (DA)</span>
            </button>
            <button
              onClick={handleOpenNewBC}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-blue-600" />
              <span>Bon de Commande (BC)</span>
            </button>
            <button
              onClick={handleOpenNewFactureAchatSection}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Ajouter une nouvelle facture</span>
              {activeSubTab === 'FACTURES' && isFactureAchatModalOpen && !newFactureAchatForm.id ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex items-center gap-1.5 mt-5 pt-4 border-t border-slate-100 overflow-x-auto no-scrollbar">
          {[
            { id: 'OVERVIEW', label: 'Vue d\'Ensemble & Flux Achats', icon: TrendingDown },
            { id: 'DEMANDES', label: `Demandes d'Achat (${demandesList.length})`, icon: ClipboardList },
            { id: 'COMMANDES', label: `Bons de Commande & BL (${bcList.length})`, icon: ShoppingBag },
            { id: 'FACTURES', label: `Factures d'Achat (${facturesAchat.length})`, icon: Receipt },
            { id: 'REGLEMENTS', label: `Décaissements & Dettes (${reglementsList.length})`, icon: CreditCard },
            { id: 'FOURNISSEURS', label: `Fournisseurs (${fournisseursDirectory.length})`, icon: Building2 }
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id as any)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeSubTab === 'OVERVIEW' && (
        <div className="space-y-6">
          {/* 4 KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Total Achats & Charges HT</span>
                <ShoppingBag className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {kpis.achatsHT.toLocaleString('fr-DZ')} <span className="text-xs font-normal text-slate-500">DZD</span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                <span>{facturesAchat.length} factures fournisseurs</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>TVA Déductible Récupérable (4456)</span>
                <Receipt className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-700 font-mono tabular-nums">
                {kpis.tvaDeductible.toLocaleString('fr-DZ')} <span className="text-xs font-normal text-slate-500">DZD</span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                <span>Déductible sur G50 mensuelle</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Décaissements Fournisseurs (512/53)</span>
                <CheckCircle2 className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {kpis.totalDecaisse.toLocaleString('fr-DZ')} <span className="text-xs font-normal text-slate-500">DZD</span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                <span>{reglementsList.length} règlements émis</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Dettes Fournisseurs (401 / 404)</span>
                <Clock className="w-4 h-4 text-red-600" />
              </div>
              <div className="text-2xl font-bold text-red-600 font-mono tabular-nums">
                {kpis.dettesFournisseurs.toLocaleString('fr-DZ')} <span className="text-xs font-normal text-slate-500">DZD</span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                <button
                  onClick={() => setActiveSubTab('REGLEMENTS')}
                  className="text-emerald-700 hover:underline font-medium cursor-pointer"
                >
                  Régler un fournisseur →
                </button>
              </div>
            </div>
          </div>

          {/* Procurement Pipeline */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="text-base font-bold text-slate-900">Chaîne d'Approvisionnement & Contrôle Interne</h2>
              <p className="text-xs text-slate-500">Traçabilité complète de la Demande d'Achat (DA) jusqu'au Règlement Fournisseur</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {[
                {
                  step: '01. Demandes d\'Achat',
                  count: demandesList.length,
                  amount: demandesList.reduce((s, d) => s + d.totalEstimeHT, 0),
                  sub: 'Expression de besoins',
                  tab: 'DEMANDES'
                },
                {
                  step: '02. Bons de Commande',
                  count: bcList.length,
                  amount: bcList.reduce((s, b) => s + b.totalTTC, 0),
                  sub: 'Engagements fournisseurs',
                  tab: 'COMMANDES'
                },
                {
                  step: '03. Bons Réception (BL)',
                  count: bonsReception.length,
                  amount: bonsReception.reduce((s, b) => s + b.totalHT, 0),
                  sub: 'Entrées magasin (30 / 380)',
                  tab: 'COMMANDES'
                },
                {
                  step: '04. Factures d\'Achat',
                  count: facturesAchat.length,
                  amount: kpis.achatsTTC,
                  sub: 'Imputation 38x / 6xx / 2xx',
                  tab: 'FACTURES'
                },
                {
                  step: '05. Décaissements',
                  count: reglementsList.length,
                  amount: kpis.totalDecaisse,
                  sub: 'Apurement dettes 401/404',
                  tab: 'REGLEMENTS'
                }
              ].map((stage, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveSubTab(stage.tab as any)}
                  className="text-left p-4 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/30 transition-all group cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 group-hover:text-emerald-700 mb-1.5">
                    <span>{stage.step}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <div className="text-lg font-bold text-slate-900 font-mono tabular-nums">
                    {stage.count} <span className="text-xs font-normal text-slate-500">pièce(s)</span>
                  </div>
                  <div className="text-xs font-semibold text-emerald-700 font-mono tabular-nums mt-1">
                    {stage.amount.toLocaleString('fr-DZ')} DZD
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">{stage.sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Two-Column Split: Pending Approvals & Top Suppliers */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-1">Demandes d'Achat & Commandes à Traiter</h3>
              <p className="text-xs text-slate-500 mb-4">Transformez vos demandes approuvées en Bons de Commande et vos BC en Factures</p>

              <div className="divide-y divide-slate-100">
                {demandesList.filter(d => d.statut !== 'COMMANDEE').map(da => (
                  <div key={da.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-amber-700 font-mono">{da.numero} · {da.departement}</div>
                      <div className="text-sm font-semibold text-slate-900 truncate">{da.motif}</div>
                      <div className="text-xs text-slate-500 font-mono">
                        Budget estimé : {da.totalEstimeHT.toLocaleString('fr-DZ')} DZD HT · Priorité {da.priorite}
                      </div>
                    </div>
                    <button
                      onClick={() => handleConvertDemandeToBC(da)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      → Créer BC
                    </button>
                  </div>
                ))}

                {bcList.filter(b => b.statut !== 'FACTURE').map(bc => (
                  <div key={bc.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-blue-700 font-mono">{bc.numero} · Bon de Commande</div>
                      <div className="text-sm font-semibold text-slate-900 truncate">{bc.fournisseurNom}</div>
                      <div className="text-xs text-slate-500 font-mono">
                        {bc.totalTTC.toLocaleString('fr-DZ')} DZD TTC · Statut : {bc.statut}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!bc.bonReceptionId && (
                        <button
                          onClick={() => handleGenerateBLFromBC(bc)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
                        >
                          + Réception BL
                        </button>
                      )}
                      <button
                        onClick={() => handleConvertBCToFacture(bc)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap cursor-pointer"
                      >
                        → Facture Achat
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-1">Principaux Fournisseurs (Comptes 401 / 404)</h3>
              <p className="text-xs text-slate-500 mb-4">Volume d'achats TTC et pièces enregistrées par fournisseur</p>

              <div className="divide-y divide-slate-100">
                {fournisseursDirectory.slice(0, 5).map((frn, idx) => (
                  <div key={idx} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">{frn.nom}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-2">
                        <span>NIF : {frn.nif || 'Non renseigné'}</span>
                        <span>·</span>
                        <span>{frn.facturesCount} facture(s)</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-mono tabular-nums text-sm font-bold text-slate-900">
                      {frn.totalAchatsTTC.toLocaleString('fr-DZ')} DZD
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DEMANDES D'ACHAT */}
      {activeSubTab === 'DEMANDES' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Demandes d'Achat Internes (DA)</h2>
              <p className="text-xs text-slate-500">Centralisez les besoins d'approvisionnement et convertissez-les en Bons de Commande</p>
            </div>
            <button
              onClick={handleOpenNewDemande}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nouvelle Demande d'Achat</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-3">N° DA</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Demandeur / Service</th>
                  <th className="py-3 px-3">Motif & Fournisseur suggéré</th>
                  <th className="py-3 px-3">Priorité</th>
                  <th className="py-3 px-3 text-right">Budget Estimé HT</th>
                  <th className="py-3 px-3">Statut</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {demandesList.map(da => (
                  <tr key={da.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-3 font-mono font-bold text-slate-900">{da.numero}</td>
                    <td className="py-3 px-3 font-mono text-slate-600">{da.date}</td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900">{da.demandeur}</div>
                      <div className="text-[11px] text-slate-500">{da.departement}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-slate-900">{da.motif}</div>
                      {da.fournisseurSuggere && <div className="text-[11px] text-slate-500">Fournisseur : {da.fournisseurSuggere}</div>}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-700">{da.priorite}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                      {da.totalEstimeHT.toLocaleString('fr-DZ')} DZD
                    </td>
                    <td className="py-3 px-3">
                      <span className={`font-semibold ${
                        da.statut === 'COMMANDEE' ? 'text-emerald-700' :
                        da.statut === 'APPROUVEE' ? 'text-blue-700' : 'text-amber-700'
                      }`}>
                        {da.statut}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      {da.statut !== 'COMMANDEE' ? (
                        <button
                          onClick={() => handleConvertDemandeToBC(da)}
                          className="px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap cursor-pointer"
                        >
                          → Convertir en BC
                        </button>
                      ) : (
                        <span className="font-mono text-emerald-700 font-semibold">{da.bonCommandeNumero}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: BONS DE COMMANDE FOURNISSEURS & RECEPTIONS BL */}
      {activeSubTab === 'COMMANDES' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Bons de Commande Fournisseurs (BC) & Réceptions (BL)</h2>
              <p className="text-xs text-slate-500">Gérez vos commandes d'achat, validez l'entrée en stock (BL) et générez la facture d'achat</p>
            </div>
            <button
              onClick={handleOpenNewBC}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nouveau Bon de Commande</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-3">N° BC</th>
                  <th className="py-3 px-3">Date / Livraison</th>
                  <th className="py-3 px-3">Fournisseur</th>
                  <th className="py-3 px-3">Compte SCF</th>
                  <th className="py-3 px-3 text-right">Montant HT</th>
                  <th className="py-3 px-3 text-right">Total TTC</th>
                  <th className="py-3 px-3">Réception BL</th>
                  <th className="py-3 px-3">Statut</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {bcList.map(bc => (
                  <tr key={bc.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-3 font-mono font-bold text-slate-900">{bc.numero}</td>
                    <td className="py-3 px-3 font-mono text-slate-600">{bc.date}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">{bc.fournisseurNom}</td>
                    <td className="py-3 px-3 font-mono text-slate-600">Cpt {bc.categorieAchat || '380'}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{bc.totalHT.toLocaleString('fr-DZ')} DZD</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-slate-900">{bc.totalTTC.toLocaleString('fr-DZ')} DZD</td>
                    <td className="py-3 px-3 font-mono">
                      {bc.bonReceptionNumero ? (
                        <span className="text-emerald-700 font-semibold">{bc.bonReceptionNumero}</span>
                      ) : (
                        <span className="text-slate-400">En attente</span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-700">{bc.statut}</td>
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setPreviewBC(bc)}
                          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                          title="Imprimer BC"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        {!bc.bonReceptionId && (
                          <button
                            onClick={() => handleGenerateBLFromBC(bc)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
                          >
                            + Réception BL
                          </button>
                        )}
                        {bc.statut !== 'FACTURE' && (
                          <button
                            onClick={() => handleConvertBCToFacture(bc)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap cursor-pointer"
                          >
                            → Facture Achat
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: FACTURES D'ACHAT */}
      {activeSubTab === 'FACTURES' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Factures d'Achat, Charges & Immobilisations (Journal ACHAT)</h2>
              <p className="text-xs text-slate-500">Débit 38x/6xx/2xx + Débit 44566/44562 TVA Déductible / Crédit 401-404 Fournisseurs</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onNavigateToTab && (
                <button
                  onClick={() => onNavigateToTab('FACTURES')}
                  className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl whitespace-nowrap cursor-pointer"
                >
                  Scanner Facture par IA
                </button>
              )}
              <button
                onClick={handleOpenNewFactureAchatSection}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-sm whitespace-nowrap cursor-pointer transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter une nouvelle facture</span>
                {isFactureAchatModalOpen && !newFactureAchatForm.id ? (
                  <ChevronUp className="w-4 h-4 ml-1" />
                ) : (
                  <ChevronDown className="w-4 h-4 ml-1" />
                )}
              </button>
            </div>
          </div>

          {/* SECTION DÉROULANTE D'AJOUT / ÉDITION DE FACTURE D'ACHAT */}
          {isFactureAchatModalOpen && (
            <div
              ref={factureAchatFormRef}
              className="bg-blue-50/40 rounded-2xl border-2 border-blue-600/30 p-5 sm:p-6 space-y-5 shadow-md animate-in fade-in slide-in-from-top-3 duration-200"
            >
              <div className="flex items-center justify-between border-b border-blue-200/70 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-700 text-white flex items-center justify-center font-bold">
                    <Receipt className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      {newFactureAchatForm.id
                        ? `Éditer la Facture d'Achat (${newFactureAchatForm.numero})`
                        : `Ajouter une Nouvelle Facture d'Achat (${newFactureAchatForm.numero})`}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Tapez la 1ère lettre du fournisseur pour afficher les suggestions ou ajoutez un nouveau tiers
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsFactureAchatModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-white rounded-xl cursor-pointer transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200/90 space-y-3">
                <label className="block text-xs font-bold text-slate-800">
                  Fournisseur (Suggestions dès la 1ère lettre ou bouton + Nouveau Fournisseur) *
                </label>
                <TiersAutocompleteInput
                  value={newFactureAchatForm.tiersNom}
                  onChange={val => setNewFactureAchatForm({ ...newFactureAchatForm, tiersNom: val })}
                  onSelectTiers={tier =>
                    setNewFactureAchatForm({
                      ...newFactureAchatForm,
                      tiersNom: tier.nom,
                      tiersNIF: tier.nif || '',
                      tiersNIS: tier.nis || '',
                      tiersRC: tier.rc || '',
                      tiersAI: tier.ai || '',
                    })
                  }
                  tiersList={availableTiers}
                  filterRole="FOURNISSEUR"
                  placeholder="Tapez la 1ère lettre du fournisseur (ex: C, I, S...) ou son NIF..."
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">NIF Fournisseur</label>
                    <input
                      type="text"
                      value={newFactureAchatForm.tiersNIF}
                      onChange={e => setNewFactureAchatForm({ ...newFactureAchatForm, tiersNIF: e.target.value })}
                      placeholder="15 chiffres"
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">RC Fournisseur</label>
                    <input
                      type="text"
                      value={newFactureAchatForm.tiersRC || ''}
                      onChange={e => setNewFactureAchatForm({ ...newFactureAchatForm, tiersRC: e.target.value })}
                      placeholder="Ex: 16/00-..."
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Imputation Comptable SCF</label>
                    <select
                      value={newFactureAchatForm.categorieAchat}
                      onChange={e => setNewFactureAchatForm({ ...newFactureAchatForm, categorieAchat: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg font-semibold"
                    >
                      {SCF_CATEGORIES_ACHAT.map(cat => (
                        <option key={cat.code} value={cat.code}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">N° Facture d'Achat</label>
                  <input
                    type="text"
                    value={newFactureAchatForm.numero}
                    onChange={e => setNewFactureAchatForm({ ...newFactureAchatForm, numero: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Date Facture</label>
                  <input
                    type="date"
                    value={newFactureAchatForm.date}
                    onChange={e => setNewFactureAchatForm({ ...newFactureAchatForm, date: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mode de Règlement</label>
                  <select
                    value={newFactureAchatForm.paymentMethod}
                    onChange={e => setNewFactureAchatForm({ ...newFactureAchatForm, paymentMethod: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-semibold"
                  >
                    <option value="CREDIT">À Terme / Crédit Fournisseur (401)</option>
                    <option value="BANK">Banque / Chèque / Virement (512)</option>
                    <option value="CASH">Espèces + Timbre Fiscal 1% (53)</option>
                  </select>
                </div>
              </div>

              {/* Ajout rapide par 1ère lettre ou Référence directe */}
              <ProductQuickAddBar
                catalogue={catalogue}
                mode="ACHAT"
                onCreateNewCatalogArticle={async newArt => {
                  const updated = [...catalogue, newArt];
                  await onSaveAchatsData({ catalogueArticles: updated });
                }}
                onSelectProduct={({ article, quantity, unitPrice, tvaRate, compteSCF }) => {
                  const cleanItems = newFactureAchatForm.items.filter(i => i.description.trim() !== '');
                  setNewFactureAchatForm({
                    ...newFactureAchatForm,
                    categorieAchat: compteSCF || newFactureAchatForm.categorieAchat || '380',
                    items: [
                      ...cleanItems,
                      {
                        id: `fa-it-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                        description: `[${article.reference}] ${article.designation}`,
                        quantity,
                        unitPrice,
                        tvaRate
                      }
                    ]
                  });
                }}
              />

              <div className="bg-white p-4 rounded-xl border border-slate-200/90 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">Lignes de la Facture d'Achat</span>
                  <button
                    type="button"
                    onClick={() =>
                      setNewFactureAchatForm({
                        ...newFactureAchatForm,
                        items: [...newFactureAchatForm.items, { id: `fa-it-${Date.now()}`, description: '', quantity: 1, unitPrice: 0, tvaRate: 19 }]
                      })
                    }
                    className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                  >
                    + Ajouter une ligne
                  </button>
                </div>
                {newFactureAchatForm.items.map((item, idx) => (
                  <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-5">
                      <ProductLineAutocompleteInput
                        value={item.description}
                        catalogue={catalogue}
                        mode="ACHAT"
                        placeholder="Tapez la 1ère lettre ou Réf (ex: ART-001)..."
                        className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                        onChange={val => {
                          const next = [...newFactureAchatForm.items];
                          next[idx] = { ...item, description: val };
                          setNewFactureAchatForm({ ...newFactureAchatForm, items: next });
                        }}
                        onSelectArticle={art => {
                          const next = [...newFactureAchatForm.items];
                          next[idx] = {
                            ...item,
                            description: `[${art.reference}] ${art.designation}`,
                            unitPrice: art.prixAchatHT || art.prixVenteHT,
                            tvaRate: art.tvaRate
                          };
                          setNewFactureAchatForm({
                            ...newFactureAchatForm,
                            categorieAchat: art.compteAchat || newFactureAchatForm.categorieAchat,
                            items: next
                          });
                        }}
                      />
                    </div>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={e => {
                        const next = [...newFactureAchatForm.items];
                        next[idx] = { ...item, quantity: Number(e.target.value) || 1 };
                        setNewFactureAchatForm({ ...newFactureAchatForm, items: next });
                      }}
                      className="col-span-2 px-2 py-1.5 text-xs border border-slate-200 rounded-lg text-right font-mono"
                    />
                    <input
                      type="number"
                      min="0"
                      value={item.unitPrice}
                      onChange={e => {
                        const next = [...newFactureAchatForm.items];
                        next[idx] = { ...item, unitPrice: Number(e.target.value) || 0 };
                        setNewFactureAchatForm({ ...newFactureAchatForm, items: next });
                      }}
                      className="col-span-3 px-2 py-1.5 text-xs border border-slate-200 rounded-lg text-right font-mono"
                    />
                    <select
                      value={item.tvaRate}
                      onChange={e => {
                        const next = [...newFactureAchatForm.items];
                        next[idx] = { ...item, tvaRate: Number(e.target.value) };
                        setNewFactureAchatForm({ ...newFactureAchatForm, items: next });
                      }}
                      className="col-span-1 px-1 py-1.5 text-xs border border-slate-200 rounded-lg font-mono"
                    >
                      <option value={19}>19%</option>
                      <option value={9}>9%</option>
                      <option value={0}>0%</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        if (newFactureAchatForm.items.length <= 1) return;
                        setNewFactureAchatForm({
                          ...newFactureAchatForm,
                          items: newFactureAchatForm.items.filter((_, i) => i !== idx)
                        });
                      }}
                      className="col-span-1 p-1.5 text-red-500 hover:bg-red-50 rounded-lg flex justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-blue-200/70">
                <div className="text-xs font-mono font-bold text-slate-900">
                  Total TTC : {computeTotals(newFactureAchatForm.items, newFactureAchatForm.paymentMethod).totalTTC.toLocaleString('fr-DZ')} DZD
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsFactureAchatModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-white rounded-xl cursor-pointer"
                  >
                    Fermer
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveNewFactureAchat}
                    className="px-5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-sm cursor-pointer"
                  >
                    {newFactureAchatForm.id ? 'Enregistrer les modifications' : 'Enregistrer & Comptabiliser'}
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-3">N° Pièce</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Fournisseur</th>
                  <th className="py-3 px-3">Imputation SCF</th>
                  <th className="py-3 px-3 text-right">Montant HT</th>
                  <th className="py-3 px-3 text-right">TVA Déductible</th>
                  <th className="py-3 px-3 text-right">Total TTC</th>
                  <th className="py-3 px-3">Comptabilité</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {facturesAchat.map(fac => (
                  <tr key={fac.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-3 font-mono font-bold text-slate-900">{fac.numero}</td>
                    <td className="py-3 px-3 font-mono text-slate-600">{fac.date}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">{fac.tiersNom}</td>
                    <td className="py-3 px-3 font-mono text-slate-600">
                      Compte {fac.compteAchat || fac.categorieAchat || '380'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{fac.totalHT.toLocaleString('fr-DZ')} DZD</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700">{fac.totalTVA.toLocaleString('fr-DZ')} DZD</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-slate-900">{fac.totalTTC.toLocaleString('fr-DZ')} DZD</td>
                    <td className="py-3 px-3">
                      {fac.isAccounted ? (
                        <span className="text-emerald-700 font-semibold">Comptabilisée</span>
                      ) : (
                        <button
                          onClick={async () => {
                            await onComptabiliserFacture(fac.id);
                            showToast(`Facture d'achat ${fac.numero} comptabilisée.`);
                          }}
                          className="text-amber-700 hover:underline font-semibold cursor-pointer"
                        >
                          Comptabiliser →
                        </button>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setPreviewFactureData({ facture: fac, autoPrint: false })}
                          className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                          title="Voir la facture"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Voir</span>
                        </button>
                        <button
                          onClick={() => handleEditFactureAchat(fac)}
                          className="px-2.5 py-1 text-[11px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                          title="Éditer la facture"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Éditer</span>
                        </button>
                        <button
                          onClick={() => setPreviewFactureData({ facture: fac, autoPrint: true })}
                          className="px-2.5 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                          title="Imprimer la facture"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Imprimer</span>
                        </button>
                        <button
                          onClick={() => handleOpenReglementFournisseur(fac)}
                          className="px-2.5 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg whitespace-nowrap cursor-pointer"
                        >
                          Régler
                        </button>
                        <button
                          onClick={() => onDeleteFacture(fac.id)}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: REGLEMENTS FOURNISSEURS */}
      {activeSubTab === 'REGLEMENTS' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Décaissements & Règlements Fournisseurs (401 / 404 → 512 / 53)</h2>
              <p className="text-xs text-slate-500">Suivez l'apurement de vos dettes fournisseurs et générez les écritures de trésorerie</p>
            </div>
            <button
              onClick={() => handleOpenReglementFournisseur()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Enregistrer un Règlement Fournisseur</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-3">N° Règlement</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Fournisseur</th>
                  <th className="py-3 px-3">Facture Réglée</th>
                  <th className="py-3 px-3">Mode / Référence</th>
                  <th className="py-3 px-3">Écriture SCF</th>
                  <th className="py-3 px-3 text-right">Montant Décaissé</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {reglementsList.map(reg => (
                  <tr key={reg.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-3 font-mono font-bold text-slate-900">{reg.numero}</td>
                    <td className="py-3 px-3 font-mono text-slate-600">{reg.date}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">{reg.fournisseurNom}</td>
                    <td className="py-3 px-3 font-mono text-blue-700 font-semibold">{reg.factureNumero}</td>
                    <td className="py-3 px-3 text-slate-600">
                      {reg.modePaiement} {reg.referencePaiement && <span className="font-mono text-slate-400">({reg.referencePaiement})</span>}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700">401 → {reg.compteTresorerie}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                      -{reg.montant.toLocaleString('fr-DZ')} DZD
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: FOURNISSEURS DIRECTORY */}
      {activeSubTab === 'FOURNISSEURS' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Répertoire des Fournisseurs & Partenaires (Comptes 401 / 404)</h2>
            <p className="text-xs text-slate-500">Fiches fiscales des fournisseurs et synthèse des achats</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-3">Raison Sociale Fournisseur</th>
                  <th className="py-3 px-3">NIF</th>
                  <th className="py-3 px-3">RC</th>
                  <th className="py-3 px-3 text-right">Bons de Commande</th>
                  <th className="py-3 px-3 text-right">Factures d'Achat</th>
                  <th className="py-3 px-3 text-right">Volume Total TTC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {fournisseursDirectory.map((frn, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80">
                    <td className="py-3 px-3 font-bold text-slate-900">{frn.nom}</td>
                    <td className="py-3 px-3 font-mono text-slate-600">{frn.nif || '—'}</td>
                    <td className="py-3 px-3 font-mono text-slate-600">{frn.rc || '—'}</td>
                    <td className="py-3 px-3 text-right font-mono">{frn.bcCount}</td>
                    <td className="py-3 px-3 text-right font-mono">{frn.facturesCount}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                      {frn.totalAchatsTTC.toLocaleString('fr-DZ')} DZD
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: DEMANDE D'ACHAT */}
      {isDemandeModalOpen && editingDemande && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Demande d'Achat Interne ({editingDemande.numero})</h3>
              <button onClick={() => setIsDemandeModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Demandeur"
                value={editingDemande.demandeur}
                onChange={e => setEditingDemande({ ...editingDemande, demandeur: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
              />
              <input
                type="text"
                placeholder="Service / Département"
                value={editingDemande.departement}
                onChange={e => setEditingDemande({ ...editingDemande, departement: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Motif de la demande *"
                value={editingDemande.motif}
                onChange={e => setEditingDemande({ ...editingDemande, motif: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
              />
              <input
                type="text"
                placeholder="Fournisseur suggéré"
                value={editingDemande.fournisseurSuggere || ''}
                onChange={e => setEditingDemande({ ...editingDemande, fournisseurSuggere: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
              />
            </div>
            {/* Ajout rapide par 1ère lettre ou Référence directe */}
            <ProductQuickAddBar
              catalogue={catalogue}
              mode="ACHAT"
              onCreateNewCatalogArticle={async newArt => {
                const updated = [...catalogue, newArt];
                await onSaveAchatsData({ catalogueArticles: updated });
              }}
              onSelectProduct={({ article, quantity, unitPrice, compteSCF }) => {
                const cleanItems = editingDemande.items.filter(i => i.description.trim() !== '');
                setEditingDemande({
                  ...editingDemande,
                  items: [
                    ...cleanItems,
                    {
                      id: `dai-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                      description: `[${article.reference}] ${article.designation}`,
                      quantity,
                      estimatedPrice: unitPrice,
                      categorieAchat: compteSCF || '380'
                    }
                  ]
                });
              }}
            />

            <div className="space-y-2">
              {editingDemande.items.map((item, idx) => (
                <div key={item.id} className="grid grid-cols-12 gap-2">
                  <div className="col-span-6">
                    <ProductLineAutocompleteInput
                      value={item.description}
                      catalogue={catalogue}
                      mode="ACHAT"
                      placeholder="Tapez la 1ère lettre ou Réf (ex: ART-001)..."
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                      onChange={val => {
                        const next = [...editingDemande.items];
                        next[idx] = { ...item, description: val };
                        setEditingDemande({ ...editingDemande, items: next });
                      }}
                      onSelectArticle={art => {
                        const next = [...editingDemande.items];
                        next[idx] = {
                          ...item,
                          description: `[${art.reference}] ${art.designation}`,
                          estimatedPrice: art.prixAchatHT || art.prixVenteHT,
                          categorieAchat: art.compteAchat || '380'
                        };
                        setEditingDemande({ ...editingDemande, items: next });
                      }}
                    />
                  </div>
                  <input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={e => {
                      const next = [...editingDemande.items];
                      next[idx] = { ...item, quantity: Number(e.target.value) || 1 };
                      setEditingDemande({ ...editingDemande, items: next });
                    }}
                    className="col-span-2 px-2 py-1.5 text-xs border border-slate-200 rounded-lg text-right font-mono"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Prix est."
                    value={item.estimatedPrice}
                    onChange={e => {
                      const next = [...editingDemande.items];
                      next[idx] = { ...item, estimatedPrice: Number(e.target.value) || 0 };
                      setEditingDemande({ ...editingDemande, items: next });
                    }}
                    className="col-span-4 px-2 py-1.5 text-xs border border-slate-200 rounded-lg text-right font-mono"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setEditingDemande({
                    ...editingDemande,
                    items: [...editingDemande.items, { id: `dai-${Date.now()}`, description: '', quantity: 1, estimatedPrice: 0, categorieAchat: '380' }]
                  })
                }
                className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                + Ajouter un article
              </button>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button onClick={() => setIsDemandeModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-xl cursor-pointer">
                Annuler
              </button>
              <button onClick={handleSaveDemande} className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-xl cursor-pointer">
                Enregistrer la Demande
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: BON DE COMMANDE FOURNISSEUR */}
      {isBCModalOpen && editingBC && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Bon de Commande Fournisseur ({editingBC.numero})</h3>
              <button onClick={() => setIsBCModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nom du Fournisseur *</label>
                <TiersAutocompleteInput
                  value={editingBC.fournisseurNom}
                  onChange={val => setEditingBC({ ...editingBC, fournisseurNom: val })}
                  onSelectTiers={tier =>
                    setEditingBC({
                      ...editingBC,
                      fournisseurNom: tier.nom,
                      fournisseurNIF: tier.nif || editingBC.fournisseurNIF,
                      fournisseurNIS: tier.nis || editingBC.fournisseurNIS,
                      fournisseurRC: tier.rc || editingBC.fournisseurRC,
                      fournisseurAI: tier.ai || editingBC.fournisseurAI,
                    })
                  }
                  tiersList={availableTiers}
                  filterRole="FOURNISSEUR"
                  placeholder="Tapez la 1ère lettre du fournisseur ou son NIF..."
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Catégorie Comptable SCF</label>
                <select
                  value={editingBC.categorieAchat || '380'}
                  onChange={e => setEditingBC({ ...editingBC, categorieAchat: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                >
                  {SCF_CATEGORIES_ACHAT.map(cat => (
                    <option key={cat.code} value={cat.code}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Ajout rapide par 1ère lettre ou Référence directe */}
            <ProductQuickAddBar
              catalogue={catalogue}
              mode="ACHAT"
              onCreateNewCatalogArticle={async newArt => {
                const updated = [...catalogue, newArt];
                await onSaveAchatsData({ catalogueArticles: updated });
              }}
              onSelectProduct={({ article, quantity, unitPrice, tvaRate, compteSCF }) => {
                const cleanItems = editingBC.items.filter(i => i.description.trim() !== '');
                setEditingBC({
                  ...editingBC,
                  categorieAchat: compteSCF || editingBC.categorieAchat || '380',
                  items: [
                    ...cleanItems,
                    {
                      id: `bcfi-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                      description: `[${article.reference}] ${article.designation}`,
                      quantity,
                      unitPrice,
                      tvaRate,
                      categorieAchat: compteSCF || '380',
                      compteAchat: compteSCF || '380'
                    }
                  ]
                });
              }}
            />

            <div className="space-y-2">
              {editingBC.items.map((item, idx) => (
                <div key={item.id} className="grid grid-cols-12 gap-2">
                  <div className="col-span-6">
                    <ProductLineAutocompleteInput
                      value={item.description}
                      catalogue={catalogue}
                      mode="ACHAT"
                      placeholder="Tapez la 1ère lettre ou Réf (ex: ART-001)..."
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                      onChange={val => {
                        const next = [...editingBC.items];
                        next[idx] = { ...item, description: val };
                        setEditingBC({ ...editingBC, items: next });
                      }}
                      onSelectArticle={art => {
                        const next = [...editingBC.items];
                        next[idx] = {
                          ...item,
                          description: `[${art.reference}] ${art.designation}`,
                          unitPrice: art.prixAchatHT || art.prixVenteHT,
                          tvaRate: art.tvaRate,
                          categorieAchat: art.compteAchat || '380',
                          compteAchat: art.compteAchat || '380'
                        };
                        setEditingBC({ ...editingBC, items: next });
                      }}
                    />
                  </div>
                  <input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={e => {
                      const next = [...editingBC.items];
                      next[idx] = { ...item, quantity: Number(e.target.value) || 1 };
                      setEditingBC({ ...editingBC, items: next });
                    }}
                    className="col-span-2 px-2 py-1.5 text-xs border border-slate-200 rounded-lg text-right font-mono"
                  />
                  <input
                    type="number"
                    min="0"
                    value={item.unitPrice}
                    onChange={e => {
                      const next = [...editingBC.items];
                      next[idx] = { ...item, unitPrice: Number(e.target.value) || 0 };
                      setEditingBC({ ...editingBC, items: next });
                    }}
                    className="col-span-4 px-2 py-1.5 text-xs border border-slate-200 rounded-lg text-right font-mono"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setEditingBC({
                    ...editingBC,
                    items: [...editingBC.items, { id: `bcfi-${Date.now()}`, description: '', quantity: 1, unitPrice: 0, tvaRate: 19 }]
                  })
                }
                className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                + Ajouter un article
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button onClick={() => setIsBCModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-xl cursor-pointer">
                Annuler
              </button>
              <button onClick={handleSaveBC} className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-xl cursor-pointer">
                Enregistrer le Bon de Commande
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PREVIEW BON DE COMMANDE */}
      {previewBC && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-xs font-bold text-blue-700 uppercase">BON DE COMMANDE FOURNISSEUR</div>
                <div className="text-lg font-bold text-slate-900 font-mono">{previewBC.numero}</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-xl cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimer</span>
                </button>
                <button onClick={() => setPreviewBC(null)} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs border-b border-slate-100 pb-4">
              <div>
                <div className="font-bold text-slate-900">{enterprise?.nom}</div>
                <div className="text-slate-500">{enterprise?.adresse}</div>
                <div className="text-slate-500 font-mono mt-1">NIF: {enterprise?.nif}</div>
              </div>
              <div className="text-right">
                <div className="text-slate-400">Fournisseur :</div>
                <div className="font-bold text-slate-900">{previewBC.fournisseurNom}</div>
                <div className="text-slate-500 mt-1">Date commande : {previewBC.date}</div>
              </div>
            </div>

            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 text-left">Désignation</th>
                  <th className="py-2 text-right">Qté</th>
                  <th className="py-2 text-right">P.U HT</th>
                  <th className="py-2 text-right">Total HT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewBC.items.map(it => (
                  <tr key={it.id}>
                    <td className="py-2 font-medium text-slate-900">{it.description}</td>
                    <td className="py-2 text-right font-mono">{it.quantity}</td>
                    <td className="py-2 text-right font-mono">{it.unitPrice.toLocaleString('fr-DZ')}</td>
                    <td className="py-2 text-right font-mono font-semibold">{(it.quantity * it.unitPrice).toLocaleString('fr-DZ')} DZD</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-end pt-3 border-t border-slate-200">
              <div className="w-64 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total HT :</span>
                  <span className="font-mono font-semibold">{previewBC.totalHT.toLocaleString('fr-DZ')} DZD</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">TVA (19%) :</span>
                  <span className="font-mono font-semibold">{previewBC.totalTVA.toLocaleString('fr-DZ')} DZD</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-100">
                  <span>Total TTC :</span>
                  <span className="font-mono text-emerald-700">{previewBC.totalTTC.toLocaleString('fr-DZ')} DZD</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PREVIEW & PRINT FACTURE ACHAT */}
      {previewFactureData && (
        <FacturePrintPreviewModal
          facture={previewFactureData.facture}
          companyConfig={enterprise}
          autoPrint={previewFactureData.autoPrint}
          onClose={() => setPreviewFactureData(null)}
          onEdit={fac => {
            setPreviewFactureData(null);
            handleEditFactureAchat(fac);
          }}
        />
      )}

      {/* MODAL: REGLEMENT FOURNISSEUR */}
      {isReglementModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Règlement Fournisseur (Décaissement)</h3>
              <button onClick={() => setIsReglementModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Facture d'Achat à régler</label>
                <select
                  value={reglementForm.factureId}
                  onChange={e => {
                    const f = facturesAchat.find(x => x.id === e.target.value);
                    setReglementForm({
                      ...reglementForm,
                      factureId: f?.id || '',
                      factureNumero: f?.numero || '',
                      fournisseurNom: f?.tiersNom || reglementForm.fournisseurNom,
                      montant: f?.totalTTC || reglementForm.montant
                    });
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                >
                  <option value="">-- Sélectionner une facture d'achat --</option>
                  {facturesAchat.map(f => (
                    <option key={f.id} value={f.id}>
                      {f.numero} — {f.tiersNom} ({f.totalTTC.toLocaleString('fr-DZ')} DZD)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fournisseur *</label>
                <input
                  type="text"
                  value={reglementForm.fournisseurNom}
                  onChange={e => setReglementForm({ ...reglementForm, fournisseurNom: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Montant Réglé (DZD)</label>
                  <input
                    type="number"
                    value={reglementForm.montant}
                    onChange={e => setReglementForm({ ...reglementForm, montant: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mode de Paiement</label>
                  <select
                    value={reglementForm.modePaiement}
                    onChange={e => setReglementForm({ ...reglementForm, modePaiement: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  >
                    <option value="VIREMENT">Virement Bancaire (512)</option>
                    <option value="CHEQUE">Chèque Bancaire (512)</option>
                    <option value="TRAITE">Effet / Traite (512)</option>
                    <option value="CASH">Espèces Caisse (53)</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button onClick={() => setIsReglementModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-xl cursor-pointer">
                Annuler
              </button>
              <button onClick={handleSaveReglementFournisseur} className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-xl cursor-pointer">
                Valider Décaissement
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
