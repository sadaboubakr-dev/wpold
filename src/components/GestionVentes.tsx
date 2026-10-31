import React, { useState, useMemo } from 'react';
import {
  Facture,
  FactureItem,
  BonMagasin,
  Compte,
  EnterpriseInfo,
  ArticleCatalogue,
  DevisClient,
  CommandeClient,
  ReglementClient
} from '../types';
import {
  Plus,
  Search,
  FileText,
  ShoppingCart,
  Truck,
  CheckCircle2,
  Clock,
  ArrowRight,
  Printer,
  Trash2,
  Edit3,
  Package,
  CreditCard,
  TrendingUp,
  Users,
  Eye,
  X,
  Check,
  Building2,
  Receipt,
  Sparkles,
  Filter,
  ChevronDown,
  ChevronUp,
  Download,
  PlusCircle,
  BookCheck,
  CheckCircle,
  Tag,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { DEFAULT_CATALOGUE_ARTICLES, DEFAULT_DEVIS_CLIENTS, DEFAULT_COMMANDES_CLIENTS, DEFAULT_REGLEMENTS_CLIENTS } from '../defaultData';
import { ProductQuickAddBar, ProductLineAutocompleteInput } from './ProductAutocomplete';
import { TiersAutocompleteInput, useAvailableTiers, saveCustomTierToStorage } from './TiersAutocomplete';
import { FacturePrintPreviewModal, downloadFactureAsPDF, numberToFrenchWordsDZD } from './FacturePrintPreviewModal';
import { BonMagasinPrintPreviewModal } from './BonMagasinPrintPreviewModal';
import { AiInvoiceScannerBox } from './AiInvoiceScannerBox';
import { ConfirmationComptabilisationModal } from './ConfirmationComptabilisationModal';
import { SCF_CATEGORIES_VENTE, getCategorieVente, genererPropositionsEcritures } from '../utils/factureEcrituresHelper';

interface GestionVentesProps {
  factures: Facture[];
  bonsMagasin: BonMagasin[];
  comptes: Compte[];
  enterprise?: EnterpriseInfo;
  catalogueArticles?: ArticleCatalogue[];
  devisClients?: DevisClient[];
  commandesClients?: CommandeClient[];
  reglementsClients?: ReglementClient[];
  onAddOrUpdateFacture: (facture: Facture, options?: any) => Promise<boolean>;
  onComptabiliserFacture: (id: string) => Promise<boolean>;
  onDeleteFacture: (id: string) => Promise<boolean>;
  onAddOrUpdateBonMagasin: (bon: BonMagasin, options?: any) => Promise<boolean>;
  onGenerateBonFromFacture?: (factureId: string) => Promise<boolean>;
  onSelectBonMagasin?: (bonId: string) => void;
  onSaveVentesData: (payload: {
    catalogueArticles?: ArticleCatalogue[];
    devisClients?: DevisClient[];
    commandesClients?: CommandeClient[];
    reglementsClients?: ReglementClient[];
    createEcriture?: any;
  }) => Promise<boolean>;
  onNavigateToTab?: (tab: string) => void;
}

export default function GestionVentes({
  factures = [],
  bonsMagasin = [],
  comptes = [],
  enterprise,
  catalogueArticles: propCatalogue,
  devisClients: propDevis,
  commandesClients: propCommandes,
  reglementsClients: propReglements,
  onAddOrUpdateFacture,
  onComptabiliserFacture,
  onDeleteFacture,
  onAddOrUpdateBonMagasin,
  onGenerateBonFromFacture,
  onSelectBonMagasin,
  onSaveVentesData,
  onNavigateToTab
}: GestionVentesProps) {
  const [activeSubTab, setActiveSubTab] = useState<'OVERVIEW' | 'DEVIS' | 'COMMANDES' | 'FACTURES' | 'REGLEMENTS' | 'CATALOGUE'>('OVERVIEW');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const catalogue = propCatalogue && propCatalogue.length > 0 ? propCatalogue : DEFAULT_CATALOGUE_ARTICLES;
  const devisList = propDevis || DEFAULT_DEVIS_CLIENTS;
  const commandesList = propCommandes || DEFAULT_COMMANDES_CLIENTS;
  const reglementsList = propReglements || DEFAULT_REGLEMENTS_CLIENTS;

  const facturesVente = useMemo(() => factures.filter(f => f.type === 'VENTE'), [factures]);
  const bonsSortie = useMemo(() => bonsMagasin.filter(b => b.type === 'BS_VENTE'), [bonsMagasin]);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3800);
  };

  // Extract unique clients from factures, devis, commandes, BS
  const clientsDirectory = useMemo(() => {
    const map = new Map<string, { nom: string; nif?: string; nis?: string; rc?: string; ai?: string; adresse?: string; totalCA: number; facturesCount: number }>();
    facturesVente.forEach(f => {
      const key = (f.tiersNom || '').trim().toLowerCase();
      if (!key) return;
      const cur = map.get(key) || { nom: f.tiersNom, nif: f.tiersNIF, nis: f.tiersNIS, rc: f.tiersRC, ai: f.tiersAI, totalCA: 0, facturesCount: 0 };
      cur.totalCA += Number(f.totalTTC) || 0;
      cur.facturesCount += 1;
      if (!cur.nif && f.tiersNIF) cur.nif = f.tiersNIF;
      if (!cur.rc && f.tiersRC) cur.rc = f.tiersRC;
      map.set(key, cur);
    });
    devisList.forEach(d => {
      const key = (d.clientNom || '').trim().toLowerCase();
      if (!key || map.has(key)) return;
      map.set(key, { nom: d.clientNom, nif: d.clientNIF, nis: d.clientNIS, rc: d.clientRC, ai: d.clientAI, adresse: d.clientAdresse, totalCA: 0, facturesCount: 0 });
    });
    return Array.from(map.values()).sort((a, b) => b.totalCA - a.totalCA);
  }, [facturesVente, devisList]);

  // Financial KPIs
  const kpis = useMemo(() => {
    const caHT = facturesVente.reduce((s, f) => s + (Number(f.totalHT) || 0), 0);
    const caTTC = facturesVente.reduce((s, f) => s + (Number(f.totalTTC) || 0), 0);
    const tvaCollectee = facturesVente.reduce((s, f) => s + (Number(f.totalTVA) || 0), 0);

    // Calculate total paid from CASH/BANK invoices + explicit reglementsClients
    const reglementsMap = new Map<string, number>();
    reglementsList.forEach(r => {
      if (r.factureId) {
        reglementsMap.set(r.factureId, (reglementsMap.get(r.factureId) || 0) + (Number(r.montant) || 0));
      }
    });

    let totalEncaisse = 0;
    facturesVente.forEach(f => {
      const explicitPaid = reglementsMap.get(f.id) || 0;
      if (explicitPaid > 0) {
        totalEncaisse += Math.min(f.totalTTC, explicitPaid);
      } else if (f.paymentMethod === 'CASH' || f.paymentMethod === 'BANK') {
        totalEncaisse += Number(f.totalTTC) || 0;
      }
    });

    const creancesClients = Math.max(0, caTTC - totalEncaisse);
    const tauxRecouvrement = caTTC > 0 ? Math.round((totalEncaisse / caTTC) * 100) : 100;
    const devisEnCours = devisList.filter(d => d.statut === 'ENVOYE' || d.statut === 'ACCEPTE' || d.statut === 'BROUILLON').length;
    const commandesEnCours = commandesList.filter(c => c.statut !== 'FACTUREE' && c.statut !== 'ANNULEE').length;

    return { caHT, caTTC, tvaCollectee, totalEncaisse, creancesClients, tauxRecouvrement, devisEnCours, commandesEnCours };
  }, [facturesVente, reglementsList, devisList, commandesList]);

  // --- MODAL STATES ---
  // 1. Devis Modal
  const [isDevisModalOpen, setIsDevisModalOpen] = useState(false);
  const [editingDevis, setEditingDevis] = useState<DevisClient | null>(null);
  const [previewDevis, setPreviewDevis] = useState<DevisClient | null>(null);

  // 2. Commande Client Modal & Bon de Sortie Preview Modal
  const [isCommandeModalOpen, setIsCommandeModalOpen] = useState(false);
  const [editingCommande, setEditingCommande] = useState<CommandeClient | null>(null);
  const [previewBonSortieData, setPreviewBonSortieData] = useState<{
    bon: BonMagasin;
    commandeNumero?: string;
    autoPrint?: boolean;
  } | null>(null);

  // 3. Facture Vente Inline Collapsible Form & Print Preview & SCF Accounting Modal
  const [isFactureModalOpen, setIsFactureModalOpen] = useState(false);
  const [previewFactureData, setPreviewFactureData] = useState<{ facture: Facture; autoPrint?: boolean } | null>(null);
  const [factureToComptabilise, setFactureToComptabilise] = useState<Facture | null>(null);
  const [isProcessingComptabiliser, setIsProcessingComptabiliser] = useState<string | null>(null);
  const [generatingBonForFactureId, setGeneratingBonForFactureId] = useState<string | null>(null);
  const factureFormRef = React.useRef<HTMLDivElement>(null);

  const findLinkedBonSortieForFacture = (fac: Facture): BonMagasin | undefined => {
    const directBon = (bonsMagasin || []).find(
      b =>
        (fac.bonMagasinId && b.id === fac.bonMagasinId) ||
        (fac.bonMagasinNumero && b.numero === fac.bonMagasinNumero) ||
        b.factureId === fac.id ||
        (b.factureNumero && b.factureNumero === fac.numero)
    );
    if (directBon) return directBon;

    const linkedCmd = commandesList.find(
      c => c.factureId === fac.id || (c.factureNumero && c.factureNumero === fac.numero)
    );
    if (linkedCmd) {
      const cmdBon = (bonsMagasin || []).find(
        b =>
          (linkedCmd.bonMagasinId && b.id === linkedCmd.bonMagasinId) ||
          (linkedCmd.bonMagasinNumero && b.numero === linkedCmd.bonMagasinNumero)
      );
      if (cmdBon) return cmdBon;
    }

    if (fac.bonMagasinNumero) {
      const totalQuantite = (fac.items || []).reduce((s, it) => s + (Number(it.quantity) || 0), 0);
      return {
        id: fac.bonMagasinId || `bs-${fac.id}`,
        numero: fac.bonMagasinNumero,
        type: 'BS_VENTE',
        date: fac.date,
        tiersNom: fac.tiersNom,
        tiersNIF: fac.tiersNIF,
        tiersNIS: fac.tiersNIS,
        tiersRC: fac.tiersRC,
        tiersAI: fac.tiersAI,
        depotNom: 'Magasin Central Alger',
        magasinier: 'Ahmed K.',
        motif: `Livraison client suivant Facture ${fac.numero}`,
        items: (fac.items || []).map((it, idx) => ({
          id: it.id || `bmi-fac-${idx}`,
          description: it.description,
          quantity: Number(it.quantity) || 1,
          unitPrice: Number(it.unitPrice) || 0,
          compteStock: '30',
          compteContrepartie: '600'
        })),
        totalQuantite,
        totalHT: fac.totalHT,
        isAccounted: fac.isAccounted,
        factureId: fac.id,
        factureNumero: fac.numero
      };
    }

    return undefined;
  };

  const handleGenerateBSForFacture = async (fac: Facture) => {
    setGeneratingBonForFactureId(fac.id);
    try {
      const bsNum = `BS-${new Date().getFullYear()}-${String(bonsSortie.length + 1).padStart(3, '0')}`;
      const totalQuantite = (fac.items || []).reduce((s, it) => s + (Number(it.quantity) || 0), 0);
      const newBon: BonMagasin = {
        id: `bs-${Date.now()}`,
        numero: bsNum,
        type: 'BS_VENTE',
        date: fac.date || new Date().toISOString().slice(0, 10),
        tiersNom: fac.tiersNom,
        tiersNIF: fac.tiersNIF,
        tiersNIS: fac.tiersNIS,
        tiersRC: fac.tiersRC,
        tiersAI: fac.tiersAI,
        depotNom: 'Magasin Central Alger',
        magasinier: 'Ahmed K.',
        motif: `Sortie de stock suivant Facture ${fac.numero}`,
        items: (fac.items || []).map((it, idx) => ({
          id: `bmi-${Date.now()}-${idx}`,
          description: it.description,
          quantity: Number(it.quantity) || 1,
          unitPrice: Number(it.unitPrice) || 0,
          compteStock: '30',
          compteContrepartie: '600'
        })),
        totalQuantite,
        totalHT: fac.totalHT,
        isAccounted: false,
        factureId: fac.id,
        factureNumero: fac.numero
      };

      if (onGenerateBonFromFacture) {
        const ok = await onGenerateBonFromFacture(fac.id);
        if (ok) {
          showToast(`Bon de Sortie généré avec succès pour la facture ${fac.numero} !`);
          setPreviewBonSortieData({ bon: newBon });
          return;
        }
      }

      const ok = await onAddOrUpdateBonMagasin(newBon);
      if (ok) {
        await onAddOrUpdateFacture(
          { ...fac, bonMagasinId: newBon.id, bonMagasinNumero: newBon.numero },
          { linkBonMagasinId: newBon.id }
        );
        showToast(`Bon de Sortie ${bsNum} généré et lié à la facture ${fac.numero} !`);
        setPreviewBonSortieData({ bon: newBon });
      }
    } finally {
      setGeneratingBonForFactureId(null);
    }
  };

  const [pendingAuditFactureVente, setPendingAuditFactureVente] = useState<{
    facture: Facture;
    isEditing: boolean;
    generateBS: boolean;
  } | null>(null);

  const handleConfirmComptabilisationVente = async () => {
    if (!factureToComptabilise || isProcessingComptabiliser) return;

    // Cas 1 : Confirmation de l'audit avant enregistrement d'une nouvelle facture ou modification
    if (pendingAuditFactureVente && pendingAuditFactureVente.facture.id === factureToComptabilise.id) {
      setIsProcessingComptabiliser(factureToComptabilise.id);
      try {
        const ok = await onAddOrUpdateFacture(pendingAuditFactureVente.facture, {
          generateBonMagasin: !pendingAuditFactureVente.isEditing && pendingAuditFactureVente.generateBS,
          depotNom: 'Magasin Central'
        });
        if (ok) {
          setFactureToComptabilise(null);
          setPendingAuditFactureVente(null);
          setIsFactureModalOpen(false);
          showToast(
            pendingAuditFactureVente.isEditing
              ? `Facture de vente ${pendingAuditFactureVente.facture.numero} modifiée et écritures SCF validées après audit !`
              : `Facture de vente ${pendingAuditFactureVente.facture.numero} créée et écritures SCF comptabilisées après audit !`
          );
        } else {
          showToast('Erreur lors de l\'enregistrement et de la comptabilisation.', 'error');
        }
      } finally {
        setIsProcessingComptabiliser(null);
      }
      return;
    }

    // Cas 2 : Comptabilisation d'une facture brouillon existante depuis la liste
    if (factureToComptabilise.isAccounted) {
      setFactureToComptabilise(null);
      return;
    }
    const target = factureToComptabilise;
    setIsProcessingComptabiliser(target.id);
    try {
      const ok = await onComptabiliserFacture(target.id);
      if (ok) {
        showToast(`Facture ${target.numero} comptabilisée et écritures SCF générées avec succès !`);
        setFactureToComptabilise(null);
      } else {
        showToast('Erreur lors de la comptabilisation de la facture.', 'error');
      }
    } finally {
      setIsProcessingComptabiliser(null);
    }
  };

  const availableTiers = useAvailableTiers({
    factures,
    bonsMagasin,
    devisClients: devisList,
    commandesClients: commandesList,
  });

  const [newFactureForm, setNewFactureForm] = useState<{
    id?: string;
    numero: string;
    date: string;
    tiersNom: string;
    tiersNIF: string;
    tiersNIS: string;
    tiersRC: string;
    tiersAI: string;
    categorieVente: string;
    paymentMethod: 'CASH' | 'BANK' | 'CREDIT';
    isAccounted: boolean;
    generateBS: boolean;
    items: FactureItem[];
  }>({
    numero: `FV-${new Date().getFullYear()}-${String(facturesVente.length + 1).padStart(3, '0')}`,
    date: new Date().toISOString().slice(0, 10),
    tiersNom: '',
    tiersNIF: '',
    tiersNIS: '',
    tiersRC: '',
    tiersAI: '',
    categorieVente: '700',
    paymentMethod: 'CREDIT',
    isAccounted: true,
    generateBS: true,
    items: [{ id: 'it-1', description: '', quantity: 1, unitPrice: 0, tvaRate: 19, categorieVente: '700', compteVente: '700' }]
  });

  const scanVenteInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleOpenNewFactureSection = () => {
    if (activeSubTab !== 'FACTURES') {
      setActiveSubTab('FACTURES');
    } else if (isFactureModalOpen && !newFactureForm.id) {
      setIsFactureModalOpen(false);
      return;
    }
    setNewFactureForm({
      id: undefined,
      numero: `FV-${new Date().getFullYear()}-${String(facturesVente.length + 1).padStart(3, '0')}`,
      date: new Date().toISOString().slice(0, 10),
      tiersNom: '',
      tiersNIF: '',
      tiersNIS: '',
      tiersRC: '',
      tiersAI: '',
      categorieVente: '700',
      paymentMethod: 'CREDIT',
      isAccounted: true,
      generateBS: true,
      items: [{ id: `it-${Date.now()}`, description: '', quantity: 1, unitPrice: 0, tvaRate: 19, categorieVente: '700', compteVente: '700' }]
    });
    setIsFactureModalOpen(true);
    setTimeout(() => {
      factureFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  };

  const handleOpenAiScanVente = () => {
    if (activeSubTab !== 'FACTURES') {
      setActiveSubTab('FACTURES');
    }
    if (!isFactureModalOpen) {
      setNewFactureForm({
        id: undefined,
        numero: `FV-${new Date().getFullYear()}-${String(facturesVente.length + 1).padStart(3, '0')}`,
        date: new Date().toISOString().slice(0, 10),
        tiersNom: '',
        tiersNIF: '',
        tiersNIS: '',
        tiersRC: '',
        tiersAI: '',
        categorieVente: '700',
        paymentMethod: 'CREDIT',
        isAccounted: true,
        generateBS: true,
        items: [{ id: `it-${Date.now()}`, description: '', quantity: 1, unitPrice: 0, tvaRate: 19, categorieVente: '700', compteVente: '700' }]
      });
      setIsFactureModalOpen(true);
    }
    setTimeout(() => {
      factureFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      scanVenteInputRef.current?.click();
    }, 120);
  };

  const handleEditFactureVente = (fac: Facture) => {
    if (activeSubTab !== 'FACTURES') {
      setActiveSubTab('FACTURES');
    }
    const defaultCat = fac.categorieVente || fac.compteVente || fac.items?.[0]?.compteVente || fac.items?.[0]?.categorieVente || '700';
    setNewFactureForm({
      id: fac.id,
      numero: fac.numero,
      date: fac.date,
      tiersNom: fac.tiersNom,
      tiersNIF: fac.tiersNIF || '',
      tiersNIS: fac.tiersNIS || '',
      tiersRC: fac.tiersRC || '',
      tiersAI: fac.tiersAI || '',
      categorieVente: defaultCat,
      paymentMethod: fac.paymentMethod,
      isAccounted: fac.isAccounted,
      generateBS: false,
      items: fac.items.length > 0
        ? fac.items.map(it => ({
            ...it,
            categorieVente: it.categorieVente || it.compteVente || defaultCat,
            compteVente: it.compteVente || it.categorieVente || defaultCat
          }))
        : [{ id: `it-${Date.now()}`, description: '', quantity: 1, unitPrice: 0, tvaRate: 19, categorieVente: defaultCat, compteVente: defaultCat }]
    });
    setIsFactureModalOpen(true);
    setTimeout(() => {
      factureFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  };

  // 4. Reglement Client Modal
  const [isReglementModalOpen, setIsReglementModalOpen] = useState(false);
  const [reglementForm, setReglementForm] = useState<{
    factureId: string;
    factureNumero: string;
    clientNom: string;
    montant: number;
    date: string;
    modePaiement: 'VIREMENT' | 'CHEQUE' | 'CASH' | 'CCP' | 'BANK';
    referencePaiement: string;
    compteTresorerie: string;
    notes: string;
  }>({
    factureId: '',
    factureNumero: '',
    clientNom: '',
    montant: 0,
    date: new Date().toISOString().slice(0, 10),
    modePaiement: 'VIREMENT',
    referencePaiement: '',
    compteTresorerie: '512',
    notes: ''
  });

  // 5. Article Catalogue Modal
  const [isArticleModalOpen, setIsArticleModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<ArticleCatalogue | null>(null);

  // Helper to calculate totals on items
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
    const totalTTC = rawTTC + timbre;
    return { totalHT, totalTVA, timbre, totalTTC };
  };

  // --- DEVIS HANDLERS ---
  const handleOpenNewDevis = () => {
    const nextNum = `DEV-${new Date().getFullYear()}-${String(devisList.length + 1).padStart(3, '0')}`;
    const today = new Date().toISOString().slice(0, 10);
    const validUntil = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    setEditingDevis({
      id: `dev-${Date.now()}`,
      numero: nextNum,
      date: today,
      dateValidite: validUntil,
      clientNom: '',
      clientNIF: '',
      clientNIS: '',
      clientRC: '',
      clientAI: '',
      clientAdresse: '',
      items: [{ id: `di-${Date.now()}`, description: '', quantity: 1, unitPrice: 0, tvaRate: 19 }],
      totalHT: 0,
      totalTVA: 0,
      totalTTC: 0,
      statut: 'BROUILLON',
      conditionsReglement: 'Paiement par virement bancaire ou chèque certifié'
    });
    setIsDevisModalOpen(true);
  };

  const handleSaveDevis = async () => {
    if (!editingDevis || !editingDevis.clientNom.trim()) {
      showToast('Veuillez renseigner le nom du client.', 'error');
      return;
    }
    const { totalHT, totalTVA, totalTTC } = computeTotals(editingDevis.items);
    const finalDevis: DevisClient = { ...editingDevis, totalHT, totalTVA, totalTTC };
    const exists = devisList.some(d => d.id === finalDevis.id);
    const updated = exists ? devisList.map(d => (d.id === finalDevis.id ? finalDevis : d)) : [finalDevis, ...devisList];
    await onSaveVentesData({ devisClients: updated });
    setIsDevisModalOpen(false);
    setEditingDevis(null);
    showToast(`Devis / Proforma ${finalDevis.numero} enregistré avec succès.`);
  };

  const handleConvertDevisToCommande = async (devis: DevisClient) => {
    const cmdNum = `BC-CLI-${new Date().getFullYear()}-${String(commandesList.length + 1).padStart(3, '0')}`;
    const bsNum = `BS-${new Date().getFullYear()}-${String(bonsSortie.length + 1).padStart(3, '0')}`;
    const totalQuantite = devis.items.reduce((s, it) => s + (Number(it.quantity) || 0), 0);
    const newBon: BonMagasin = {
      id: `bs-${Date.now()}`,
      numero: bsNum,
      type: 'BS_VENTE',
      date: new Date().toISOString().slice(0, 10),
      tiersNom: devis.clientNom,
      tiersNIF: devis.clientNIF,
      tiersNIS: devis.clientNIS,
      tiersRC: devis.clientRC,
      tiersAI: devis.clientAI,
      depotNom: 'Magasin Central Alger',
      magasinier: 'Ahmed K.',
      motif: `Livraison client suivant Commande ${cmdNum}`,
      items: devis.items.map(it => ({
        id: `bmi-${Math.random().toString(36).slice(2, 8)}`,
        description: it.description,
        quantity: Number(it.quantity) || 1,
        unitPrice: Number(it.unitPrice) || 0,
        compteStock: '30',
        compteContrepartie: '600'
      })),
      totalQuantite,
      totalHT: devis.totalHT,
      isAccounted: false
    };
    await onAddOrUpdateBonMagasin(newBon);

    const newCmd: CommandeClient = {
      id: `cmd-c-${Date.now()}`,
      numero: cmdNum,
      date: new Date().toISOString().slice(0, 10),
      dateLivraisonPrevue: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
      clientNom: devis.clientNom,
      clientNIF: devis.clientNIF,
      clientNIS: devis.clientNIS,
      clientRC: devis.clientRC,
      clientAI: devis.clientAI,
      items: devis.items.map(it => ({ ...it })),
      totalHT: devis.totalHT,
      totalTVA: devis.totalTVA,
      totalTTC: devis.totalTTC,
      statut: 'LIVREE',
      devisId: devis.id,
      bonMagasinId: newBon.id,
      bonMagasinNumero: bsNum,
      notes: `Générée depuis le Devis ${devis.numero}`
    };
    const updatedDevis = devisList.map(d => (d.id === devis.id ? { ...d, statut: 'CONVERTI' as const, commandeId: newCmd.id } : d));
    const updatedCommandes = [newCmd, ...commandesList];
    await onSaveVentesData({ devisClients: updatedDevis, commandesClients: updatedCommandes });
    showToast(`Devis ${devis.numero} converti en Commande Client ${cmdNum} avec Bon de Sortie ${bsNum} !`);
    setActiveSubTab('COMMANDES');
  };

  const handleConvertDevisToFacture = async (devis: DevisClient) => {
    const invNum = `FV-${new Date().getFullYear()}-${String(facturesVente.length + 1).padStart(3, '0')}`;
    const newFacture: Facture = {
      id: `fv-${Date.now()}`,
      numero: invNum,
      type: 'VENTE',
      date: new Date().toISOString().slice(0, 10),
      tiersNom: devis.clientNom,
      tiersNIF: devis.clientNIF,
      tiersNIS: devis.clientNIS,
      tiersRC: devis.clientRC,
      tiersAI: devis.clientAI,
      items: devis.items.map(it => ({ ...it })),
      paymentMethod: 'CREDIT',
      timbre: 0,
      totalHT: devis.totalHT,
      totalTVA: devis.totalTVA,
      totalTTC: devis.totalTTC,
      isAccounted: true
    };
    const ok = await onAddOrUpdateFacture(newFacture, { generateBonMagasin: true, depotNom: 'Magasin Central' });
    if (ok) {
      const updatedDevis = devisList.map(d => (d.id === devis.id ? { ...d, statut: 'CONVERTI' as const, factureId: newFacture.id } : d));
      await onSaveVentesData({ devisClients: updatedDevis });
      showToast(`Devis ${devis.numero} converti en Facture de Vente ${invNum} et comptabilisé !`);
      setActiveSubTab('FACTURES');
    }
  };

  const handleDeleteDevis = async (id: string) => {
    const updated = devisList.filter(d => d.id !== id);
    await onSaveVentesData({ devisClients: updated });
    showToast('Devis supprimé.');
  };

  // --- COMMANDE CLIENT HANDLERS ---
  const handleOpenNewCommande = () => {
    const nextNum = `BC-CLI-${new Date().getFullYear()}-${String(commandesList.length + 1).padStart(3, '0')}`;
    setEditingCommande({
      id: `cmd-c-${Date.now()}`,
      numero: nextNum,
      date: new Date().toISOString().slice(0, 10),
      dateLivraisonPrevue: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      clientNom: '',
      clientNIF: '',
      clientNIS: '',
      clientRC: '',
      clientAI: '',
      items: [{ id: `ci-${Date.now()}`, description: '', quantity: 1, unitPrice: 0, tvaRate: 19 }],
      totalHT: 0,
      totalTVA: 0,
      totalTTC: 0,
      statut: 'CONFIRMEE'
    });
    setIsCommandeModalOpen(true);
  };

  const resolveBonSortieForCommande = (cmd: CommandeClient, index = 0): BonMagasin => {
    const existing = bonsSortie.find(
      b =>
        (cmd.bonMagasinId && b.id === cmd.bonMagasinId) ||
        (cmd.bonMagasinNumero && b.numero === cmd.bonMagasinNumero) ||
        (cmd.factureId && b.factureId === cmd.factureId) ||
        (b.motif && b.motif.includes(cmd.numero))
    );
    if (existing) return existing;

    const derivedBsNum =
      cmd.bonMagasinNumero ||
      (cmd.numero.startsWith('BC-CLI-')
        ? cmd.numero.replace(/^BC-CLI-/, 'BS-')
        : `BS-${new Date().getFullYear()}-${String(index + 1).padStart(3, '0')}`);

    const totalQuantite = cmd.items.reduce((s, it) => s + (Number(it.quantity) || 0), 0);
    return {
      id: cmd.bonMagasinId || `bs-${cmd.id}`,
      numero: derivedBsNum,
      type: 'BS_VENTE',
      date: cmd.dateLivraisonPrevue || cmd.date,
      tiersNom: cmd.clientNom,
      tiersNIF: cmd.clientNIF,
      tiersNIS: cmd.clientNIS,
      tiersRC: cmd.clientRC,
      tiersAI: cmd.clientAI,
      depotNom: 'Magasin Central Alger',
      magasinier: 'Ahmed K.',
      motif: `Livraison client suivant Commande ${cmd.numero}`,
      items: cmd.items.map((it, idx) => ({
        id: it.id || `bmi-${idx}`,
        description: it.description,
        quantity: Number(it.quantity) || 1,
        unitPrice: Number(it.unitPrice) || 0,
        compteStock: '30',
        compteContrepartie: '600'
      })),
      totalQuantite,
      totalHT: cmd.totalHT,
      isAccounted: cmd.statut === 'FACTUREE',
      factureId: cmd.factureId,
      factureNumero: cmd.factureNumero
    };
  };

  const handleSaveCommande = async () => {
    if (!editingCommande || !editingCommande.clientNom.trim()) {
      showToast('Veuillez renseigner le client de la commande.', 'error');
      return;
    }
    const { totalHT, totalTVA, totalTTC } = computeTotals(editingCommande.items);
    let bonId = editingCommande.bonMagasinId;
    let bonNum = editingCommande.bonMagasinNumero;

    if (!bonNum) {
      bonNum = editingCommande.numero.startsWith('BC-CLI-')
        ? editingCommande.numero.replace(/^BC-CLI-/, 'BS-')
        : `BS-${new Date().getFullYear()}-${String(bonsSortie.length + 1).padStart(3, '0')}`;
      bonId = `bs-${Date.now()}`;
      const totalQuantite = editingCommande.items.reduce((s, it) => s + (Number(it.quantity) || 0), 0);
      const newBon: BonMagasin = {
        id: bonId,
        numero: bonNum,
        type: 'BS_VENTE',
        date: editingCommande.date,
        tiersNom: editingCommande.clientNom,
        tiersNIF: editingCommande.clientNIF,
        tiersNIS: editingCommande.clientNIS,
        tiersRC: editingCommande.clientRC,
        tiersAI: editingCommande.clientAI,
        depotNom: 'Magasin Central Alger',
        magasinier: 'Ahmed K.',
        motif: `Livraison client suivant Commande ${editingCommande.numero}`,
        items: editingCommande.items.map(it => ({
          id: `bmi-${Math.random().toString(36).slice(2, 8)}`,
          description: it.description,
          quantity: Number(it.quantity) || 1,
          unitPrice: Number(it.unitPrice) || 0,
          compteStock: '30',
          compteContrepartie: '600'
        })),
        totalQuantite,
        totalHT,
        isAccounted: false
      };
      await onAddOrUpdateBonMagasin(newBon);
    }

    const finalCmd: CommandeClient = {
      ...editingCommande,
      totalHT,
      totalTVA,
      totalTTC,
      bonMagasinId: bonId,
      bonMagasinNumero: bonNum
    };
    const exists = commandesList.some(c => c.id === finalCmd.id);
    const updated = exists ? commandesList.map(c => (c.id === finalCmd.id ? finalCmd : c)) : [finalCmd, ...commandesList];
    await onSaveVentesData({ commandesClients: updated });
    setIsCommandeModalOpen(false);
    setEditingCommande(null);
    showToast(`Commande Client ${finalCmd.numero} enregistrée avec Bon de Sortie lié (${bonNum}).`);
  };

  const handleGenerateBSFromCommande = async (cmd: CommandeClient) => {
    const bsNum = cmd.bonMagasinNumero || `BS-${new Date().getFullYear()}-${String(bonsSortie.length + 1).padStart(3, '0')}`;
    const totalQuantite = cmd.items.reduce((s, it) => s + (Number(it.quantity) || 0), 0);
    const newBon: BonMagasin = {
      id: cmd.bonMagasinId || `bs-${Date.now()}`,
      numero: bsNum,
      type: 'BS_VENTE',
      date: new Date().toISOString().slice(0, 10),
      tiersNom: cmd.clientNom,
      tiersNIF: cmd.clientNIF,
      tiersNIS: cmd.clientNIS,
      tiersRC: cmd.clientRC,
      tiersAI: cmd.clientAI,
      depotNom: 'Magasin Central Alger',
      magasinier: 'Ahmed K.',
      motif: `Livraison client suivant Commande ${cmd.numero}`,
      items: cmd.items.map(it => ({
        id: `bmi-${Math.random().toString(36).slice(2, 8)}`,
        description: it.description,
        quantity: Number(it.quantity) || 1,
        unitPrice: Number(it.unitPrice) || 0,
        compteStock: '30',
        compteContrepartie: '600'
      })),
      totalQuantite,
      totalHT: cmd.totalHT,
      isAccounted: false
    };
    const ok = await onAddOrUpdateBonMagasin(newBon);
    if (ok) {
      const updatedCmds = commandesList.map(c =>
        c.id === cmd.id ? { ...c, statut: 'LIVREE' as const, bonMagasinId: newBon.id, bonMagasinNumero: bsNum } : c
      );
      await onSaveVentesData({ commandesClients: updatedCmds });
      showToast(`Bon de Sortie / Livraison ${bsNum} généré avec succès !`);
      setPreviewBonSortieData({ bon: newBon, commandeNumero: cmd.numero });
    }
  };

  const handleConvertCommandeToFacture = async (cmd: CommandeClient) => {
    const invNum = `FV-${new Date().getFullYear()}-${String(facturesVente.length + 1).padStart(3, '0')}`;
    const newFacture: Facture = {
      id: `fv-${Date.now()}`,
      numero: invNum,
      type: 'VENTE',
      date: new Date().toISOString().slice(0, 10),
      tiersNom: cmd.clientNom,
      tiersNIF: cmd.clientNIF,
      tiersNIS: cmd.clientNIS,
      tiersRC: cmd.clientRC,
      tiersAI: cmd.clientAI,
      items: cmd.items.map(it => ({ ...it })),
      paymentMethod: 'CREDIT',
      timbre: 0,
      totalHT: cmd.totalHT,
      totalTVA: cmd.totalTVA,
      totalTTC: cmd.totalTTC,
      isAccounted: true,
      bonMagasinId: cmd.bonMagasinId,
      bonMagasinNumero: cmd.bonMagasinNumero
    };
    const ok = await onAddOrUpdateFacture(newFacture, {
      generateBonMagasin: !cmd.bonMagasinId,
      linkBonMagasinId: cmd.bonMagasinId,
      depotNom: 'Magasin Central'
    });
    if (ok) {
      const updatedCmds = commandesList.map(c =>
        c.id === cmd.id ? { ...c, statut: 'FACTUREE' as const, factureId: newFacture.id, factureNumero: invNum } : c
      );
      await onSaveVentesData({ commandesClients: updatedCmds });
      showToast(`Facture de Vente ${invNum} créée et comptabilisée depuis la commande ${cmd.numero} !`);
      setActiveSubTab('FACTURES');
    }
  };

  // --- CREATE OR UPDATE FACTURE VENTE (WITH AUDIT BEFORE CONFIRMATION IF ACCOUNTED) ---
  const handleSaveNewFactureVente = async (forceDraft?: boolean) => {
    if (!newFactureForm.tiersNom.trim()) {
      showToast('Veuillez saisir le nom du client.', 'error');
      return;
    }
    const validItems = newFactureForm.items
      .filter(i => i.description.trim() !== '')
      .map(i => ({
        ...i,
        categorieVente: i.categorieVente || newFactureForm.categorieVente || '700',
        compteVente: i.compteVente || i.categorieVente || newFactureForm.categorieVente || '700'
      }));
    if (validItems.length === 0) {
      showToast('Veuillez ajouter au moins une ligne d\'article.', 'error');
      return;
    }
    // Persist client in custom storage so 1st-letter suggestions always include it
    saveCustomTierToStorage({
      nom: newFactureForm.tiersNom.trim(),
      type: 'CLIENT',
      nif: newFactureForm.tiersNIF,
      nis: newFactureForm.tiersNIS,
      rc: newFactureForm.tiersRC,
      ai: newFactureForm.tiersAI,
    });

    const { totalHT, totalTVA, timbre, totalTTC } = computeTotals(validItems, newFactureForm.paymentMethod);
    const isEditing = Boolean(newFactureForm.id);
    const shouldAccount = forceDraft ? false : newFactureForm.isAccounted;
    const existingFacture = isEditing ? facturesVente.find(f => f.id === newFactureForm.id) : undefined;

    const facturePayload: Facture = {
      id: newFactureForm.id || `fv-${Date.now()}`,
      numero: newFactureForm.numero,
      type: 'VENTE',
      date: newFactureForm.date,
      tiersNom: newFactureForm.tiersNom,
      tiersNIF: newFactureForm.tiersNIF || undefined,
      tiersNIS: newFactureForm.tiersNIS || undefined,
      tiersRC: newFactureForm.tiersRC || undefined,
      tiersAI: newFactureForm.tiersAI || undefined,
      categorieVente: newFactureForm.categorieVente || '700',
      compteVente: newFactureForm.categorieVente || '700',
      items: validItems,
      paymentMethod: newFactureForm.paymentMethod,
      timbre,
      totalHT,
      totalTVA,
      totalTTC,
      isAccounted: shouldAccount,
      journalEntryId: existingFacture?.journalEntryId,
      paymentJournalEntryId: existingFacture?.paymentJournalEntryId,
      bonMagasinId: existingFacture?.bonMagasinId,
      bonMagasinNumero: existingFacture?.bonMagasinNumero
    };

    // Avant la comptabilisation, ouvrir l'aperçu de la liste des écritures dans l'Audit avant confirmation !
    if (shouldAccount) {
      setPendingAuditFactureVente({
        facture: facturePayload,
        isEditing,
        generateBS: newFactureForm.generateBS
      });
      setFactureToComptabilise(facturePayload);
      return;
    }

    // Si enregistrement en Brouillon (non comptabilisée), enregistrer directement
    const ok = await onAddOrUpdateFacture(facturePayload, {
      generateBonMagasin: !isEditing && newFactureForm.generateBS,
      depotNom: 'Magasin Central'
    });
    if (ok) {
      setIsFactureModalOpen(false);
      showToast(
        isEditing
          ? `Facture de vente ${facturePayload.numero} enregistrée en Brouillon.`
          : `Facture de vente ${facturePayload.numero} créée en Brouillon (non comptabilisée).`
      );
    }
  };

  // --- REGLEMENT CLIENT HANDLER ---
  const handleOpenReglementForFacture = (facture?: Facture) => {
    const alreadyPaid = facture
      ? reglementsList.filter(r => r.factureId === facture.id).reduce((s, r) => s + (Number(r.montant) || 0), 0)
      : 0;
    const remaining = facture ? Math.max(0, facture.totalTTC - alreadyPaid) : 0;

    setReglementForm({
      factureId: facture?.id || '',
      factureNumero: facture?.numero || '',
      clientNom: facture?.tiersNom || '',
      montant: remaining || facture?.totalTTC || 0,
      date: new Date().toISOString().slice(0, 10),
      modePaiement: 'VIREMENT',
      referencePaiement: `VIR-${Date.now().toString().slice(-5)}`,
      compteTresorerie: '512',
      notes: facture ? `Règlement client sur facture ${facture.numero}` : ''
    });
    setIsReglementModalOpen(true);
  };

  const handleSaveReglementClient = async () => {
    if (!reglementForm.clientNom.trim() || reglementForm.montant <= 0) {
      showToast('Veuillez renseigner le client et un montant valide.', 'error');
      return;
    }
    const regNum = `REG-CLI-${new Date().getFullYear()}-${String(reglementsList.length + 1).padStart(3, '0')}`;
    const compteTresorerie = reglementForm.modePaiement === 'CASH' ? '53' : reglementForm.modePaiement === 'CCP' ? '515' : '512';
    const journalType = reglementForm.modePaiement === 'CASH' ? 'CAISSE' : 'BANQUE';
    const ecritureId = `ecr-reg-cli-${Date.now()}`;

    const newReg: ReglementClient = {
      id: `reg-c-${Date.now()}`,
      numero: regNum,
      date: reglementForm.date,
      factureId: reglementForm.factureId || undefined,
      factureNumero: reglementForm.factureNumero || 'ACOMPTE',
      clientNom: reglementForm.clientNom,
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
      libelle: `Encaissement Client ${reglementForm.clientNom} (${reglementForm.factureNumero || regNum})`,
      journal: journalType,
      lignes: [
        { compteNumero: compteTresorerie, debit: Number(reglementForm.montant), credit: 0 },
        { compteNumero: '411', debit: 0, credit: Number(reglementForm.montant) }
      ]
    };

    const updatedRegs = [newReg, ...reglementsList];
    await onSaveVentesData({ reglementsClients: updatedRegs, createEcriture: ecriture });
    setIsReglementModalOpen(false);
    showToast(`Encaissement ${regNum} enregistré et écriture comptable (${compteTresorerie} / 411) générée !`);
  };

  // --- CATALOGUE HANDLERS ---
  const handleOpenNewArticle = () => {
    setEditingArticle({
      id: `art-${Date.now()}`,
      reference: `REF-${String(catalogue.length + 1).padStart(3, '0')}`,
      designation: '',
      categorie: 'MARCHANDISE',
      unite: 'U',
      prixAchatHT: 0,
      prixVenteHT: 0,
      tvaRate: 19,
      compteVente: '700',
      compteAchat: '380',
      stockActuel: 10,
      stockMin: 2
    });
    setIsArticleModalOpen(true);
  };

  const handleSaveArticle = async () => {
    if (!editingArticle || !editingArticle.designation.trim()) {
      showToast('Veuillez saisir la désignation de l\'article.', 'error');
      return;
    }
    const exists = catalogue.some(a => a.id === editingArticle.id);
    const updated = exists ? catalogue.map(a => (a.id === editingArticle.id ? editingArticle : a)) : [editingArticle, ...catalogue];
    await onSaveVentesData({ catalogueArticles: updated });
    setIsArticleModalOpen(false);
    setEditingArticle(null);
    showToast(`Article "${editingArticle.designation}" enregistré dans le catalogue.`);
  };

  const handleDeleteArticle = async (id: string) => {
    const updated = catalogue.filter(a => a.id !== id);
    await onSaveVentesData({ catalogueArticles: updated });
    showToast('Article retiré du catalogue.');
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Toast Notification */}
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

      {/* Top Module Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-1">
              <span>Cycle Commercial & Comptabilité Clients SCF</span>
              <span aria-hidden="true">·</span>
              <span>Comptes 700 / 701 / 704 / 411 / 4457</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Module Complet de Gestion des Ventes
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Devis & Proforma, Commandes Clients, Bons de Sortie (BS), Facturation conforme DGI et Suivi des Encaissements.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleOpenNewDevis}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-4 h-4 text-emerald-700" />
              <span>Nouveau Devis / Proforma</span>
            </button>
            <button
              onClick={handleOpenNewCommande}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4 text-blue-600" />
              <span>Nouvelle Commande</span>
            </button>
            <button
              onClick={handleOpenAiScanVente}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Scanner une facture de vente (Image ou PDF) avec l'IA Gemini"
            >
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>Scanner Facture par IA</span>
            </button>
            <button
              onClick={handleOpenNewFactureSection}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Ajouter une nouvelle facture</span>
              {activeSubTab === 'FACTURES' && isFactureModalOpen && !newFactureForm.id ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Sub-navigation Segmented Tabs */}
        <div className="flex items-center gap-1.5 mt-5 pt-4 border-t border-slate-100 overflow-x-auto no-scrollbar">
          {[
            { id: 'OVERVIEW', label: 'Vue d\'Ensemble & Pipeline', icon: TrendingUp },
            { id: 'DEVIS', label: `Devis & Proforma (${devisList.length})`, icon: FileText },
            { id: 'COMMANDES', label: `Commandes & BS (${commandesList.length})`, icon: ShoppingCart },
            { id: 'FACTURES', label: `Factures de Vente (${facturesVente.length})`, icon: Receipt },
            { id: 'REGLEMENTS', label: `Encaissements & Créances (${reglementsList.length})`, icon: CreditCard },
            { id: 'CATALOGUE', label: `Catalogue & Tarifs (${catalogue.length})`, icon: Package }
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveSubTab(tab.id as any);
                  setStatusFilter('ALL');
                }}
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

      {/* TAB 1: OVERVIEW & COMMERCIAL PIPELINE */}
      {activeSubTab === 'OVERVIEW' && (
        <div className="space-y-6">
          {/* 4 KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Chiffre d'Affaires HT (Cl. 70)</span>
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {kpis.caHT.toLocaleString('fr-DZ')} <span className="text-xs font-normal text-slate-500">DZD</span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                <span>{facturesVente.length} factures émises</span>
                <span>·</span>
                <span>TVA : {kpis.tvaCollectee.toLocaleString('fr-DZ')} DZD</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Total Facturé TTC</span>
                <Receipt className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {kpis.caTTC.toLocaleString('fr-DZ')} <span className="text-xs font-normal text-slate-500">DZD</span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                <span>Recouvrement : {kpis.tauxRecouvrement}%</span>
                <span>·</span>
                <span>Compte 411 Clients</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Encaissements Reçus (512 / 53)</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-700 font-mono tabular-nums">
                {kpis.totalEncaisse.toLocaleString('fr-DZ')} <span className="text-xs font-normal text-slate-500">DZD</span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                <span>{reglementsList.length} règlements enregistrés</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Créances Clients à Recouvrer</span>
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-bold text-amber-600 font-mono tabular-nums">
                {kpis.creancesClients.toLocaleString('fr-DZ')} <span className="text-xs font-normal text-slate-500">DZD</span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                <button
                  onClick={() => setActiveSubTab('REGLEMENTS')}
                  className="text-emerald-700 hover:underline font-medium cursor-pointer"
                >
                  Enregistrer un règlement →
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Commercial Pipeline */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Chaîne Commerciale & Flux des Ventes</h2>
                <p className="text-xs text-slate-500">Cliquez sur une étape pour gérer les pièces ou transformer vos documents en 1 clic</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {[
                {
                  step: '01. Devis & Proforma',
                  count: devisList.length,
                  amount: devisList.reduce((s, d) => s + d.totalTTC, 0),
                  sub: `${kpis.devisEnCours} en cours de validation`,
                  tab: 'DEVIS'
                },
                {
                  step: '02. Commandes Clients',
                  count: commandesList.length,
                  amount: commandesList.reduce((s, c) => s + c.totalTTC, 0),
                  sub: `${kpis.commandesEnCours} à livrer / facturer`,
                  tab: 'COMMANDES'
                },
                {
                  step: '03. Bons de Sortie (BS)',
                  count: bonsSortie.length,
                  amount: bonsSortie.reduce((s, b) => s + b.totalHT, 0),
                  sub: 'Sorties de stock (600 / 30)',
                  tab: 'COMMANDES'
                },
                {
                  step: '04. Factures de Vente',
                  count: facturesVente.length,
                  amount: kpis.caTTC,
                  sub: `${facturesVente.filter(f => f.isAccounted).length} comptabilisées SCF`,
                  tab: 'FACTURES'
                },
                {
                  step: '05. Encaissements Clients',
                  count: reglementsList.length,
                  amount: kpis.totalEncaisse,
                  sub: `Taux recouvrement ${kpis.tauxRecouvrement}%`,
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

          {/* Two-Column Split: Top Clients & Recent Sales Documents */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Top Clients */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Portefeuille Clients (Compte 411)</h3>
                    <p className="text-xs text-slate-500">Répartition du chiffre d'affaires TTC par client</p>
                  </div>
                  {onNavigateToTab && (
                    <button
                      onClick={() => onNavigateToTab('TIERS')}
                      className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                    >
                      Voir tous les tiers
                    </button>
                  )}
                </div>

                <div className="divide-y divide-slate-100">
                  {clientsDirectory.slice(0, 5).map((client, idx) => (
                    <div key={idx} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">{client.nom}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-2">
                          <span>NIF : {client.nif || 'Non renseigné'}</span>
                          <span>·</span>
                          <span>{client.facturesCount} facture(s)</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                          {client.totalCA.toLocaleString('fr-DZ')} DZD
                        </div>
                      </div>
                    </div>
                  ))}
                  {clientsDirectory.length === 0 && (
                    <div className="py-8 text-center text-xs text-slate-400">Aucun client enregistré</div>
                  )}
                </div>
              </div>
            </div>

            {/* Devis & Commandes en attente d'action */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Actions Commerciales Rapides</h3>
                    <p className="text-xs text-slate-500">Devis acceptés et commandes prêtes à être facturées</p>
                  </div>
                </div>

                <div className="divide-y divide-slate-100">
                  {devisList.filter(d => d.statut !== 'CONVERTI').slice(0, 3).map(dev => (
                    <div key={dev.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-emerald-700 font-mono">{dev.numero} · Devis Proforma</div>
                        <div className="text-sm font-semibold text-slate-900 truncate">{dev.clientNom}</div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {dev.totalTTC.toLocaleString('fr-DZ')} DZD TTC · Statut : {dev.statut}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleConvertDevisToCommande(dev)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          → Commande
                        </button>
                        <button
                          onClick={() => handleConvertDevisToFacture(dev)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          → Facturer
                        </button>
                      </div>
                    </div>
                  ))}

                  {commandesList.filter(c => c.statut !== 'FACTUREE').slice(0, 3).map(cmd => (
                    <div key={cmd.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-blue-700 font-mono">{cmd.numero} · Commande Client</div>
                        <div className="text-sm font-semibold text-slate-900 truncate">{cmd.clientNom}</div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {cmd.totalTTC.toLocaleString('fr-DZ')} DZD TTC · Statut : {cmd.statut}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!cmd.bonMagasinId && (
                          <button
                            onClick={() => handleGenerateBSFromCommande(cmd)}
                            className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            + Bon Sortie (BS)
                          </button>
                        )}
                        <button
                          onClick={() => handleConvertCommandeToFacture(cmd)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          → Facturer
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DEVIS & FACTURES PROFORMA */}
      {activeSubTab === 'DEVIS' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Devis & Factures Proforma Clients</h2>
              <p className="text-xs text-slate-500">Créez vos offres commerciales et convertissez-les en Commande ou Facture en 1 clic</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Rechercher devis, client..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-600"
                />
              </div>
              <button
                onClick={handleOpenNewDevis}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nouveau Devis</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-3">N° Devis</th>
                  <th className="py-3 px-3">Date / Validité</th>
                  <th className="py-3 px-3">Client</th>
                  <th className="py-3 px-3 text-right">Montant HT</th>
                  <th className="py-3 px-3 text-right">TVA</th>
                  <th className="py-3 px-3 text-right">Total TTC</th>
                  <th className="py-3 px-3">Statut</th>
                  <th className="py-3 px-3 text-right">Actions Commerciales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {devisList
                  .filter(d => !searchQuery || d.numero.toLowerCase().includes(searchQuery.toLowerCase()) || d.clientNom.toLowerCase().includes(searchQuery.toLowerCase()))
                  .map(devis => (
                    <tr key={devis.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3 font-mono font-bold text-slate-900">{devis.numero}</td>
                      <td className="py-3 px-3 font-mono text-slate-600">
                        {devis.date} <span className="text-slate-400">→ {devis.dateValidite}</span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{devis.clientNom}</div>
                        {devis.clientNIF && <div className="text-[11px] text-slate-500 font-mono">NIF: {devis.clientNIF}</div>}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                        {devis.totalHT.toLocaleString('fr-DZ')} DZD
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                        {devis.totalTVA.toLocaleString('fr-DZ')} DZD
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                        {devis.totalTTC.toLocaleString('fr-DZ')} DZD
                      </td>
                      <td className="py-3 px-3">
                        <span className={`font-semibold ${
                          devis.statut === 'CONVERTI' ? 'text-emerald-700' :
                          devis.statut === 'ACCEPTE' ? 'text-blue-700' :
                          devis.statut === 'REFUSE' ? 'text-red-600' : 'text-amber-700'
                        }`}>
                          {devis.statut}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => setPreviewDevis(devis)}
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
                            title="Aperçu & Imprimer Proforma"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          {devis.statut !== 'CONVERTI' && (
                            <>
                              <button
                                onClick={() => handleConvertDevisToCommande(devis)}
                                className="px-2.5 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg whitespace-nowrap cursor-pointer"
                              >
                                → BC Client
                              </button>
                              <button
                                onClick={() => handleConvertDevisToFacture(devis)}
                                className="px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap cursor-pointer"
                              >
                                → Facturer
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => {
                              setEditingDevis(devis);
                              setIsDevisModalOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg cursor-pointer"
                            title="Modifier"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteDevis(devis.id)}
                            className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                            title="Supprimer"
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

      {/* TAB 3: COMMANDES CLIENTS & BONS DE SORTIE (BS) */}
      {activeSubTab === 'COMMANDES' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Commandes Clients & Livraisons (BS)</h2>
              <p className="text-xs text-slate-500">Suivez l'exécution des commandes, générez les Bons de Sortie (BS) et facturez</p>
            </div>
            <button
              onClick={handleOpenNewCommande}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nouvelle Commande Client</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-3">N° Commande</th>
                  <th className="py-3 px-3">Date / Livraison</th>
                  <th className="py-3 px-3">Client</th>
                  <th className="py-3 px-3 text-right">Total HT</th>
                  <th className="py-3 px-3 text-right">Total TTC</th>
                  <th className="py-3 px-3">Bon de Sortie (BS)</th>
                  <th className="py-3 px-3">Statut</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {commandesList.map((cmd, idx) => {
                  const linkedBon = resolveBonSortieForCommande(cmd, idx);
                  return (
                    <tr key={cmd.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3 font-mono font-bold text-slate-900">{cmd.numero}</td>
                      <td className="py-3 px-3 font-mono text-slate-600">
                        {cmd.date} {cmd.dateLivraisonPrevue && <span className="text-slate-400">· Liv: {cmd.dateLivraisonPrevue}</span>}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900">{cmd.clientNom}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{cmd.totalHT.toLocaleString('fr-DZ')} DZD</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-slate-900">{cmd.totalTTC.toLocaleString('fr-DZ')} DZD</td>
                      <td className="py-3 px-3 font-mono">
                        <button
                          type="button"
                          onClick={() => setPreviewBonSortieData({ bon: linkedBon, commandeNumero: cmd.numero })}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-mono font-bold text-xs transition-all cursor-pointer group"
                          title={`Cliquer pour ouvrir et voir le Bon de Sortie ${linkedBon.numero}`}
                        >
                          <Truck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="underline decoration-emerald-400/70 underline-offset-2 group-hover:decoration-emerald-700">
                            {linkedBon.numero}
                          </span>
                          <Eye className="w-3.5 h-3.5 text-emerald-600 opacity-75 group-hover:opacity-100 shrink-0" />
                        </button>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`font-semibold ${
                          cmd.statut === 'FACTUREE' ? 'text-emerald-700' :
                          cmd.statut === 'LIVREE' ? 'text-blue-700' : 'text-amber-700'
                        }`}>
                          {cmd.statut}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewBonSortieData({ bon: linkedBon, commandeNumero: cmd.numero })}
                            className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                            title="Voir et imprimer le Bon de Sortie (BS)"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Voir BS</span>
                          </button>
                          {cmd.statut !== 'FACTUREE' && (
                            <button
                              onClick={() => handleConvertCommandeToFacture(cmd)}
                              className="px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap cursor-pointer"
                            >
                              → Facturer
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: FACTURES DE VENTE */}
      {activeSubTab === 'FACTURES' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Factures de Vente & Imputation SCF (Journal VENTE)</h2>
              <p className="text-xs text-slate-500">Débit 411 Clients / Crédit 700-704 Ventes / Crédit 4457 TVA Collectée</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleOpenAiScanVente}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl whitespace-nowrap cursor-pointer transition-colors"
              >
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>Scanner Facture par IA</span>
              </button>
              <button
                onClick={handleOpenNewFactureSection}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-sm whitespace-nowrap cursor-pointer transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter une nouvelle facture</span>
                {isFactureModalOpen && !newFactureForm.id ? (
                  <ChevronUp className="w-4 h-4 ml-1" />
                ) : (
                  <ChevronDown className="w-4 h-4 ml-1" />
                )}
              </button>
            </div>
          </div>

          {/* SECTION DÉROULANTE D'AJOUT / ÉDITION DE FACTURE DE VENTE */}
          {isFactureModalOpen && (
            <div
              ref={factureFormRef}
              className="bg-emerald-50/40 rounded-2xl border-2 border-emerald-600/30 p-5 sm:p-6 space-y-5 shadow-md animate-in fade-in slide-in-from-top-3 duration-200"
            >
              <div className="flex items-center justify-between border-b border-emerald-200/70 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-bold">
                    <Receipt className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      {newFactureForm.id
                        ? `Éditer la Facture de Vente (${newFactureForm.numero})`
                        : `Ajouter une Nouvelle Facture de Vente (${newFactureForm.numero})`}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Scannez votre facture par IA, ou tapez la 1ère lettre du client pour voir les suggestions
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsFactureModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-white rounded-xl cursor-pointer transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* SCAN INTELLIGENT PAR IA (GEMINI) */}
              <AiInvoiceScannerBox
                mode="VENTE"
                fileInputRef={scanVenteInputRef}
                onScanResult={scanned => {
                  setNewFactureForm(prev => ({
                    ...prev,
                    numero: scanned.numero || prev.numero,
                    date: scanned.date || prev.date,
                    tiersNom: scanned.tiersNom || prev.tiersNom,
                    tiersNIF: scanned.tiersNIF ?? prev.tiersNIF,
                    tiersNIS: scanned.tiersNIS ?? prev.tiersNIS,
                    tiersRC: scanned.tiersRC ?? prev.tiersRC,
                    tiersAI: scanned.tiersAI ?? prev.tiersAI,
                    paymentMethod: scanned.paymentMethod || prev.paymentMethod,
                    items: scanned.items && scanned.items.length > 0 ? scanned.items : prev.items,
                  }));
                }}
              />

              {/* Client Autocomplete + Add New Client directly */}
              <div className="bg-white p-4 rounded-xl border border-slate-200/90 space-y-3">
                <label className="block text-xs font-bold text-slate-800">
                  Client (Suggestions dès la 1ère lettre ou bouton + Nouveau Client) *
                </label>
                <TiersAutocompleteInput
                  value={newFactureForm.tiersNom}
                  onChange={val => setNewFactureForm({ ...newFactureForm, tiersNom: val })}
                  onSelectTiers={tier =>
                    setNewFactureForm({
                      ...newFactureForm,
                      tiersNom: tier.nom,
                      tiersNIF: tier.nif || '',
                      tiersNIS: tier.nis || '',
                      tiersRC: tier.rc || '',
                      tiersAI: tier.ai || '',
                    })
                  }
                  tiersList={availableTiers}
                  filterRole="CLIENT"
                  placeholder="Tapez la 1ère lettre du client (ex: S, E, B...) ou son NIF..."
                />

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">NIF Client</label>
                    <input
                      type="text"
                      value={newFactureForm.tiersNIF}
                      onChange={e => setNewFactureForm({ ...newFactureForm, tiersNIF: e.target.value })}
                      placeholder="15 chiffres"
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">RC Client</label>
                    <input
                      type="text"
                      value={newFactureForm.tiersRC}
                      onChange={e => setNewFactureForm({ ...newFactureForm, tiersRC: e.target.value })}
                      placeholder="Ex: 16/00-..."
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Article d'Imposition (AI)</label>
                    <input
                      type="text"
                      value={newFactureForm.tiersAI}
                      onChange={e => setNewFactureForm({ ...newFactureForm, tiersAI: e.target.value })}
                      placeholder="11 chiffres"
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">NIS Client</label>
                    <input
                      type="text"
                      value={newFactureForm.tiersNIS}
                      onChange={e => setNewFactureForm({ ...newFactureForm, tiersNIS: e.target.value })}
                      placeholder="15 chiffres"
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Invoice Metadata + Catégorie SCF */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">N° Facture</label>
                  <input
                    type="text"
                    value={newFactureForm.numero}
                    onChange={e => setNewFactureForm({ ...newFactureForm, numero: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Date d'émission</label>
                  <input
                    type="date"
                    value={newFactureForm.date}
                    onChange={e => setNewFactureForm({ ...newFactureForm, date: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mode de Règlement</label>
                  <select
                    value={newFactureForm.paymentMethod}
                    onChange={e => setNewFactureForm({ ...newFactureForm, paymentMethod: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-semibold"
                  >
                    <option value="CREDIT">À Crédit (Compte 411)</option>
                    <option value="BANK">Banque / Virement / Chèque (512)</option>
                    <option value="CASH">Espèces + Timbre Fiscal 1% (53)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-emerald-800 mb-1 flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Catégorie de Compte SCF (Classe 7)</span>
                  </label>
                  <select
                    value={newFactureForm.categorieVente}
                    onChange={e => {
                      const code = e.target.value;
                      setNewFactureForm(prev => ({
                        ...prev,
                        categorieVente: code,
                        items: prev.items.map(it => ({
                          ...it,
                          categorieVente: code,
                          compteVente: code
                        }))
                      }));
                    }}
                    className="w-full px-3 py-2 text-xs bg-white border-2 border-emerald-300 rounded-xl font-bold text-slate-900"
                  >
                    {SCF_CATEGORIES_VENTE.map(cat => (
                      <option key={cat.code} value={cat.code}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* BLOC CATÉGORIE SCF & OPTION DE COMPTABILISATION */}
              <div className="bg-white p-4 rounded-xl border border-emerald-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <BookCheck className="w-4 h-4 text-emerald-700" />
                    <div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                        Option de Comptabilisation & Catégorie d'Imputation SCF
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Compte sélectionné : <span className="font-mono font-bold text-emerald-700">{newFactureForm.categorieVente} — {getCategorieVente(newFactureForm.categorieVente).nom}</span> ({getCategorieVente(newFactureForm.categorieVente).description})
                      </p>
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                    newFactureForm.isAccounted
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}>
                    {newFactureForm.isAccounted ? (
                      <>
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Comptabilisation SCF activée (avec Audit préalable)</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                        <span>Brouillon (Non comptabilisée)</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Boutons rapides Catégorie SCF Classe 7 */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                    Sélection rapide de la catégorie de compte SCF (Classe 7) :
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SCF_CATEGORIES_VENTE.map(cat => {
                      const active = newFactureForm.categorieVente === cat.code;
                      return (
                        <button
                          key={cat.code}
                          type="button"
                          onClick={() =>
                            setNewFactureForm(prev => ({
                              ...prev,
                              categorieVente: cat.code,
                              items: prev.items.map(it => ({
                                ...it,
                                categorieVente: cat.code,
                                compteVente: cat.code
                              }))
                            }))
                          }
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                            active
                              ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                              : 'bg-slate-50 hover:bg-emerald-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          <span className="font-mono font-black">{cat.code}</span> · {cat.nom}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Choix Comptabiliser vs Brouillon + Option Bon de Sortie */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setNewFactureForm(prev => ({ ...prev, isAccounted: true }))}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      newFactureForm.isAccounted
                        ? 'bg-emerald-50/90 border-2 border-emerald-600 shadow-xs'
                        : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-900">1. Comptabiliser dans le SCF</span>
                      {newFactureForm.isAccounted && <CheckCircle className="w-4 h-4 text-emerald-600" />}
                    </div>
                    <p className="text-[10px] text-slate-600 mt-1">
                      Ouvre l'<strong>Audit de la liste des écritures</strong> (411 / {newFactureForm.categorieVente} / 4457) avant confirmation.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewFactureForm(prev => ({ ...prev, isAccounted: false }))}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      !newFactureForm.isAccounted
                        ? 'bg-amber-50/90 border-2 border-amber-500 shadow-xs'
                        : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-900">2. Enregistrer en Brouillon</span>
                      {!newFactureForm.isAccounted && <CheckCircle className="w-4 h-4 text-amber-600" />}
                    </div>
                    <p className="text-[10px] text-slate-600 mt-1">
                      Sauvegarde la facture sans générer d'écriture comptable (comptabilisable plus tard).
                    </p>
                  </button>

                  <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex items-start gap-2.5 cursor-pointer hover:bg-slate-100 transition-colors">
                    <input
                      type="checkbox"
                      checked={newFactureForm.generateBS}
                      onChange={e => setNewFactureForm(prev => ({ ...prev, generateBS: e.target.checked }))}
                      className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Générer le Bon de Sortie (BS)</span>
                      <span className="text-[10px] text-slate-500">
                        Crée et lie automatiquement le Bon de Sortie Magasin à cette facture.
                      </span>
                    </div>
                  </label>
                </div>

                {/* Aperçu en direct de l'Audit des écritures proposées */}
                {newFactureForm.isAccounted && (() => {
                  const validPreviewItems = newFactureForm.items.filter(i => i.description.trim() !== '' && i.unitPrice > 0);
                  const previewTotals = computeTotals(validPreviewItems.length > 0 ? validPreviewItems : newFactureForm.items, newFactureForm.paymentMethod);
                  const previewFac: Facture = {
                    id: newFactureForm.id || 'preview-fv',
                    numero: newFactureForm.numero || 'FV-APERCU',
                    type: 'VENTE',
                    date: newFactureForm.date,
                    tiersNom: newFactureForm.tiersNom || 'Client',
                    categorieVente: newFactureForm.categorieVente || '700',
                    compteVente: newFactureForm.categorieVente || '700',
                    items: (validPreviewItems.length > 0 ? validPreviewItems : newFactureForm.items).map(it => ({
                      ...it,
                      categorieVente: it.categorieVente || newFactureForm.categorieVente || '700',
                      compteVente: it.compteVente || it.categorieVente || newFactureForm.categorieVente || '700'
                    })),
                    paymentMethod: newFactureForm.paymentMethod,
                    timbre: previewTotals.timbre,
                    totalHT: previewTotals.totalHT,
                    totalTVA: previewTotals.totalTVA,
                    totalTTC: previewTotals.totalTTC,
                    isAccounted: true
                  };
                  const prop = genererPropositionsEcritures(previewFac, comptes);
                  const allLines = [
                    ...prop.ecritureFacture.lignes.map(l => ({ journal: prop.ecritureFacture.journal, ...l })),
                    ...(prop.ecritureReglement ? prop.ecritureReglement.lignes.map(l => ({ journal: prop.ecritureReglement!.journal, ...l })) : [])
                  ];
                  return (
                    <div className="bg-slate-900 text-white rounded-xl p-3.5 space-y-2.5 border border-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-emerald-400" />
                          <span className="text-[11px] font-black uppercase tracking-wider text-emerald-300">
                            Aperçu en Direct de l'Audit des Écritures SCF ({allLines.length} lignes)
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-300">
                          Équilibre : Débit {prop.totalGeneralDebit.toLocaleString('fr-DZ')} DZD = Crédit {prop.totalGeneralCredit.toLocaleString('fr-DZ')} DZD
                        </span>
                      </div>
                      <div className="overflow-x-auto rounded-lg border border-slate-800">
                        <table className="w-full text-[11px] text-left">
                          <thead className="bg-slate-950 text-slate-400 uppercase text-[9px] font-black">
                            <tr>
                              <th className="py-1.5 px-2.5">Journal</th>
                              <th className="py-1.5 px-2.5">Compte SCF</th>
                              <th className="py-1.5 px-2.5">Intitulé du Compte</th>
                              <th className="py-1.5 px-2.5 text-right">Débit (DZD)</th>
                              <th className="py-1.5 px-2.5 text-right">Crédit (DZD)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80 font-mono">
                            {allLines.map((lg, i) => (
                              <tr key={i}>
                                <td className="py-1.5 px-2.5 text-indigo-300 font-bold">{lg.journal}</td>
                                <td className="py-1.5 px-2.5 font-black text-emerald-300">{lg.compteNumero}</td>
                                <td className="py-1.5 px-2.5 font-sans text-slate-200">{lg.compteLibelle}</td>
                                <td className="py-1.5 px-2.5 text-right font-bold text-emerald-400">
                                  {lg.debit > 0 ? lg.debit.toLocaleString('fr-DZ') : '—'}
                                </td>
                                <td className="py-1.5 px-2.5 text-right font-bold text-amber-400">
                                  {lg.credit > 0 ? lg.credit.toLocaleString('fr-DZ') : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Ajout rapide par 1ère lettre ou Référence directe */}
              <ProductQuickAddBar
                catalogue={catalogue}
                mode="VENTE"
                onCreateNewCatalogArticle={async newArt => {
                  const updated = [...catalogue, newArt];
                  await onSaveVentesData({ catalogueArticles: updated });
                }}
                onSelectProduct={({ article, quantity, unitPrice, tvaRate, compteSCF }) => {
                  const cleanItems = newFactureForm.items.filter(i => i.description.trim() !== '');
                  const acc = compteSCF || article.compteVente || newFactureForm.categorieVente || '700';
                  setNewFactureForm({
                    ...newFactureForm,
                    items: [
                      ...cleanItems,
                      {
                        id: `it-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                        description: `[${article.reference}] ${article.designation}`,
                        quantity,
                        unitPrice,
                        tvaRate,
                        categorieVente: acc,
                        compteVente: acc
                      }
                    ]
                  });
                }}
              />

              {/* Lignes de la facture */}
              <div className="bg-white p-4 rounded-xl border border-slate-200/90 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">Lignes de la Facture & Imputation SCF par ligne</span>
                  <button
                    type="button"
                    onClick={() =>
                      setNewFactureForm({
                        ...newFactureForm,
                        items: [
                          ...newFactureForm.items,
                          {
                            id: `it-${Date.now()}`,
                            description: '',
                            quantity: 1,
                            unitPrice: 0,
                            tvaRate: 19,
                            categorieVente: newFactureForm.categorieVente || '700',
                            compteVente: newFactureForm.categorieVente || '700'
                          }
                        ]
                      })
                    }
                    className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                  >
                    + Ajouter une ligne
                  </button>
                </div>

                {newFactureForm.items.map((item, idx) => (
                  <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-4">
                      <ProductLineAutocompleteInput
                        value={item.description}
                        catalogue={catalogue}
                        mode="VENTE"
                        placeholder="Tapez la 1ère lettre ou Réf (ex: ART-001)..."
                        className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                        onChange={val => {
                          const next = [...newFactureForm.items];
                          next[idx] = { ...item, description: val };
                          setNewFactureForm({ ...newFactureForm, items: next });
                        }}
                        onSelectArticle={art => {
                          const next = [...newFactureForm.items];
                          const acc = art.compteVente || newFactureForm.categorieVente || '700';
                          next[idx] = {
                            ...item,
                            description: `[${art.reference}] ${art.designation}`,
                            unitPrice: art.prixVenteHT,
                            tvaRate: art.tvaRate,
                            categorieVente: acc,
                            compteVente: acc
                          };
                          setNewFactureForm({ ...newFactureForm, items: next });
                        }}
                      />
                    </div>
                    <select
                      value={item.compteVente || item.categorieVente || newFactureForm.categorieVente || '700'}
                      onChange={e => {
                        const next = [...newFactureForm.items];
                        next[idx] = { ...item, categorieVente: e.target.value, compteVente: e.target.value };
                        setNewFactureForm({ ...newFactureForm, items: next });
                      }}
                      title="Compte SCF Classe 7 de la ligne"
                      className="col-span-2 px-2 py-1.5 text-xs border border-emerald-200 bg-emerald-50/40 rounded-lg font-mono font-bold text-emerald-900"
                    >
                      {SCF_CATEGORIES_VENTE.map(cat => (
                        <option key={cat.code} value={cat.code}>
                          {cat.code} - {cat.nom}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={e => {
                        const next = [...newFactureForm.items];
                        next[idx] = { ...item, quantity: Number(e.target.value) || 1 };
                        setNewFactureForm({ ...newFactureForm, items: next });
                      }}
                      className="col-span-2 px-2 py-1.5 text-xs border border-slate-200 rounded-lg text-right font-mono"
                    />
                    <input
                      type="number"
                      min="0"
                      value={item.unitPrice}
                      onChange={e => {
                        const next = [...newFactureForm.items];
                        next[idx] = { ...item, unitPrice: Number(e.target.value) || 0 };
                        setNewFactureForm({ ...newFactureForm, items: next });
                      }}
                      className="col-span-2 px-2 py-1.5 text-xs border border-slate-200 rounded-lg text-right font-mono"
                    />
                    <select
                      value={item.tvaRate}
                      onChange={e => {
                        const next = [...newFactureForm.items];
                        next[idx] = { ...item, tvaRate: Number(e.target.value) };
                        setNewFactureForm({ ...newFactureForm, items: next });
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
                        if (newFactureForm.items.length <= 1) return;
                        setNewFactureForm({
                          ...newFactureForm,
                          items: newFactureForm.items.filter((_, i) => i !== idx)
                        });
                      }}
                      className="col-span-1 p-1.5 text-red-500 hover:bg-red-50 rounded-lg flex justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="bg-white/80 p-3 rounded-xl border border-emerald-200/80">
                <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Arrêté la présente facture à la somme de :
                </div>
                <div className="text-xs font-black text-slate-900 uppercase mt-0.5">
                  {numberToFrenchWordsDZD(computeTotals(newFactureForm.items, newFactureForm.paymentMethod).totalTTC)}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-emerald-200/70">
                <div className="flex items-center gap-4">
                  <div className="text-xs font-mono font-bold text-slate-900">
                    Total HT : {computeTotals(newFactureForm.items, newFactureForm.paymentMethod).totalHT.toLocaleString('fr-DZ')} DZD
                  </div>
                  <div className="text-sm font-mono font-black text-emerald-800">
                    Total TTC : {computeTotals(newFactureForm.items, newFactureForm.paymentMethod).totalTTC.toLocaleString('fr-DZ')} DZD
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setIsFactureModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-white rounded-xl cursor-pointer"
                  >
                    Fermer
                  </button>
                  {newFactureForm.isAccounted && (
                    <button
                      type="button"
                      onClick={() => handleSaveNewFactureVente(true)}
                      className="px-4 py-2 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl cursor-pointer"
                    >
                      Enregistrer en Brouillon
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleSaveNewFactureVente(false)}
                    className="px-5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-sm cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <BookCheck className="w-4 h-4" />
                    <span>
                      {newFactureForm.isAccounted
                        ? (newFactureForm.id ? 'Aperçu Audit SCF & Valider Modifications' : 'Aperçu Audit SCF & Comptabiliser')
                        : (newFactureForm.id ? 'Enregistrer le Brouillon modifié' : 'Enregistrer en Brouillon')}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-3">N° Facture</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Client</th>
                  <th className="py-3 px-3">Catégorie SCF</th>
                  <th className="py-3 px-3 text-right">Total HT</th>
                  <th className="py-3 px-3 text-right">TVA (4457)</th>
                  <th className="py-3 px-3 text-right">Total TTC</th>
                  <th className="py-3 px-3 text-center">Règlement</th>
                  <th className="py-3 px-3 text-center">Statut & Compta SCF</th>
                  <th className="py-3 px-3 text-center">Bon de Sortie (BS)</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {facturesVente.map(fac => {
                  const linkedBon = findLinkedBonSortieForFacture(fac);
                  const catVente = getCategorieVente(fac.categorieVente || fac.compteVente || '700');
                  return (
                    <tr key={fac.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3 font-mono font-bold text-slate-900">{fac.numero}</td>
                      <td className="py-3 px-3 font-mono text-slate-600">{fac.date}</td>
                      <td className="py-3 px-3 font-semibold text-slate-900">{fac.tiersNom}</td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <Tag className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span>Compte {catVente.compteNumero}</span>
                          <span className="hidden xl:inline font-sans text-[11px] font-medium text-slate-600 truncate max-w-[120px]">
                            - {catVente.nom}
                          </span>
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{fac.totalHT.toLocaleString('fr-DZ')} DZD</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{fac.totalTVA.toLocaleString('fr-DZ')} DZD</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-emerald-700">{fac.totalTTC.toLocaleString('fr-DZ')} DZD</td>
                      <td className="py-3 px-3 text-center">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-1 text-[10px] font-black text-slate-700 font-mono uppercase tracking-wide">
                          {fac.paymentMethod}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide border ${
                              fac.isAccounted
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {fac.isAccounted ? 'Comptabilisée' : 'Brouillon'}
                          </span>
                          {fac.isAccounted && fac.paymentMethod !== 'CREDIT' && (
                            <span className="inline-flex items-center gap-0.5 text-[9px] bg-teal-50 text-teal-700 font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border border-teal-200">
                              Encaissé auto
                            </span>
                          )}
                          {!fac.isAccounted ? (
                            <button
                              type="button"
                              onClick={() => setFactureToComptabilise(fac)}
                              disabled={isProcessingComptabiliser === fac.id}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:text-amber-900 bg-amber-50/80 hover:bg-amber-100 border border-amber-200 px-2.5 py-0.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                              title="Prévisualiser les écritures SCF (411 / 70x / 4457) et comptabiliser"
                            >
                              <BookCheck className="w-3.5 h-3.5" />
                              <span>Comptabiliser SCF →</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setFactureToComptabilise(fac)}
                              className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-emerald-700 hover:underline cursor-pointer"
                              title="Consulter le détail de l'écriture comptable SCF"
                            >
                              <BookCheck className="w-3 h-3" />
                              <span>Écritures SCF</span>
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        {linkedBon ? (
                          <button
                            type="button"
                            onClick={() => setPreviewBonSortieData({ bon: linkedBon })}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-mono font-bold text-xs transition-all cursor-pointer group"
                            title={`Aperçu direct du Bon de Sortie / Livraison ${linkedBon.numero} (Impression, PDF, Magasin)`}
                          >
                            <Package className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="underline decoration-emerald-400/70 underline-offset-2 group-hover:decoration-emerald-700">
                              {linkedBon.numero}
                            </span>
                            <Eye className="w-3.5 h-3.5 text-emerald-600 opacity-75 group-hover:opacity-100 shrink-0" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleGenerateBSForFacture(fac)}
                            disabled={generatingBonForFactureId === fac.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 hover:border-emerald-200 transition-colors cursor-pointer disabled:opacity-60"
                            title="Générer le Bon de Sortie / Livraison (BS) pour cette facture et afficher son aperçu"
                          >
                            <PlusCircle className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{generatingBonForFactureId === fac.id ? '...' : '+ BS'}</span>
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() =>
                              setPreviewFactureData({
                                facture: {
                                  ...fac,
                                  bonMagasinNumero: fac.bonMagasinNumero || linkedBon?.numero,
                                },
                                autoPrint: false,
                              })
                            }
                            className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                            title="Aperçu officiel de la facture"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Voir</span>
                          </button>
                          <button
                            onClick={() => handleEditFactureVente(fac)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                            title="Éditer la facture"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Éditer</span>
                          </button>
                          <button
                            onClick={() =>
                              setPreviewFactureData({
                                facture: {
                                  ...fac,
                                  bonMagasinNumero: fac.bonMagasinNumero || linkedBon?.numero,
                                },
                                autoPrint: true,
                              })
                            }
                            className="px-2.5 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                            title="Imprimer uniquement la facture"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Imprimer</span>
                          </button>
                          <button
                            onClick={() =>
                              downloadFactureAsPDF(
                                {
                                  ...fac,
                                  bonMagasinNumero: fac.bonMagasinNumero || linkedBon?.numero,
                                },
                                enterprise
                              )
                            }
                            className="px-2.5 py-1 text-[11px] font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                            title="Télécharger la facture en PDF"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>PDF</span>
                          </button>
                          {!fac.isAccounted && (
                            <button
                              onClick={() => setFactureToComptabilise(fac)}
                              disabled={isProcessingComptabiliser === fac.id}
                              className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                              title="Comptabiliser automatiquement (SCF)"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleOpenReglementForFacture(fac)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg whitespace-nowrap cursor-pointer"
                          >
                            Encaisser
                          </button>
                          <button
                            onClick={() => onDeleteFacture(fac.id)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                            title="Supprimer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: REGLEMENTS & ENCAISSEMENTS CLIENTS */}
      {activeSubTab === 'REGLEMENTS' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Encaissements & Règlements Clients (512 / 53 → 411)</h2>
              <p className="text-xs text-slate-500">Enregistrez les règlements reçus et générez automatiquement les écritures de trésorerie</p>
            </div>
            <button
              onClick={() => handleOpenReglementForFacture()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Enregistrer un Encaissement</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-3">N° Règlement</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Client</th>
                  <th className="py-3 px-3">Facture Associée</th>
                  <th className="py-3 px-3">Mode / Référence</th>
                  <th className="py-3 px-3">Compte SCF</th>
                  <th className="py-3 px-3 text-right">Montant Encaissé</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {reglementsList.map(reg => (
                  <tr key={reg.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-3 font-mono font-bold text-slate-900">{reg.numero}</td>
                    <td className="py-3 px-3 font-mono text-slate-600">{reg.date}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">{reg.clientNom}</td>
                    <td className="py-3 px-3 font-mono text-emerald-700 font-semibold">{reg.factureNumero}</td>
                    <td className="py-3 px-3 text-slate-600">
                      {reg.modePaiement} {reg.referencePaiement && <span className="font-mono text-slate-400">({reg.referencePaiement})</span>}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700">{reg.compteTresorerie} → 411</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-emerald-700">
                      +{reg.montant.toLocaleString('fr-DZ')} DZD
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: CATALOGUE PRODUITS & SERVICES */}
      {activeSubTab === 'CATALOGUE' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Catalogue Produits, Prestations & Grille Tarifaire</h2>
              <p className="text-xs text-slate-500">Référentiel utilisé pour la saisie rapide des Devis, Commandes et Factures</p>
            </div>
            <button
              onClick={handleOpenNewArticle}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nouvel Article / Service</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-3">Référence</th>
                  <th className="py-3 px-3">Désignation</th>
                  <th className="py-3 px-3">Type / Compte SCF</th>
                  <th className="py-3 px-3 text-right">Prix Achat HT</th>
                  <th className="py-3 px-3 text-right">Prix Vente HT</th>
                  <th className="py-3 px-3 text-right">Marge HT</th>
                  <th className="py-3 px-3 text-right">TVA</th>
                  <th className="py-3 px-3 text-right">Stock</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {catalogue.map(art => {
                  const marge = art.prixVenteHT - art.prixAchatHT;
                  return (
                    <tr key={art.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3 font-mono font-bold text-slate-900">{art.reference}</td>
                      <td className="py-3 px-3 font-semibold text-slate-900">{art.designation}</td>
                      <td className="py-3 px-3 text-slate-600">
                        {art.categorie} · <span className="font-mono">Cpt {art.compteVente}</span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                        {art.prixAchatHT.toLocaleString('fr-DZ')} DZD
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                        {art.prixVenteHT.toLocaleString('fr-DZ')} DZD
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                        +{marge.toLocaleString('fr-DZ')} DZD
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{art.tvaRate}%</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">
                        {art.categorie === 'SERVICE' ? '—' : `${art.stockActuel} ${art.unite}`}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => {
                              setEditingArticle(art);
                              setIsArticleModalOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteArticle(art.id)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: CREATE / EDIT DEVIS */}
      {isDevisModalOpen && editingDevis && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Devis / Facture Proforma ({editingDevis.numero})</h3>
                <p className="text-xs text-slate-500">Proposition commerciale conforme aux normes algériennes</p>
              </div>
              <button onClick={() => setIsDevisModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">N° Devis / Proforma</label>
                <input
                  type="text"
                  value={editingDevis.numero}
                  onChange={e => setEditingDevis({ ...editingDevis, numero: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date d'émission</label>
                <input
                  type="date"
                  value={editingDevis.date}
                  onChange={e => setEditingDevis({ ...editingDevis, date: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Valable jusqu'au</label>
                <input
                  type="date"
                  value={editingDevis.dateValidite}
                  onChange={e => setEditingDevis({ ...editingDevis, dateValidite: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Client (Suggestions dès la 1ère lettre ou + Nouveau Client) *
                </label>
                <TiersAutocompleteInput
                  value={editingDevis.clientNom}
                  onChange={val => setEditingDevis({ ...editingDevis, clientNom: val })}
                  onSelectTiers={tier =>
                    setEditingDevis({
                      ...editingDevis,
                      clientNom: tier.nom,
                      clientNIF: tier.nif || editingDevis.clientNIF,
                      clientNIS: tier.nis || editingDevis.clientNIS,
                      clientRC: tier.rc || editingDevis.clientRC,
                      clientAI: tier.ai || editingDevis.clientAI,
                      clientAdresse: tier.adresse || editingDevis.clientAdresse,
                    })
                  }
                  tiersList={availableTiers}
                  filterRole="CLIENT"
                  placeholder="Tapez la 1ère lettre du client (ex: S, E, B...) ou son NIF..."
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">NIF Client</label>
                <input
                  type="text"
                  placeholder="001516..."
                  value={editingDevis.clientNIF || ''}
                  onChange={e => setEditingDevis({ ...editingDevis, clientNIF: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Adresse Client</label>
                <input
                  type="text"
                  placeholder="Zone Industrielle, Alger..."
                  value={editingDevis.clientAdresse || ''}
                  onChange={e => setEditingDevis({ ...editingDevis, clientAdresse: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            {/* Ajout rapide par 1ère lettre ou Référence directe */}
            <ProductQuickAddBar
              catalogue={catalogue}
              mode="VENTE"
              onCreateNewCatalogArticle={async newArt => {
                const updated = [...catalogue, newArt];
                await onSaveVentesData({ catalogueArticles: updated });
              }}
              onSelectProduct={({ article, quantity, unitPrice, tvaRate }) => {
                const cleanItems = editingDevis.items.filter(i => i.description.trim() !== '');
                setEditingDevis({
                  ...editingDevis,
                  items: [
                    ...cleanItems,
                    {
                      id: `di-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                      description: `[${article.reference}] ${article.designation}`,
                      quantity,
                      unitPrice,
                      tvaRate
                    }
                  ]
                });
              }}
            />

            {/* Items */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">Lignes du Devis (tapez la 1ère lettre ou réf dans une ligne)</span>
                <button
                  type="button"
                  onClick={() =>
                    setEditingDevis({
                      ...editingDevis,
                      items: [...editingDevis.items, { id: `di-${Date.now()}`, description: '', quantity: 1, unitPrice: 0, tvaRate: 19 }]
                    })
                  }
                  className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  + Ajouter une ligne
                </button>
              </div>
              {editingDevis.items.map((item, idx) => (
                <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-5">
                    <ProductLineAutocompleteInput
                      value={item.description}
                      catalogue={catalogue}
                      mode="VENTE"
                      placeholder="Tapez la 1ère lettre ou Réf (ex: ART-001)..."
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                      onChange={val => {
                        const next = [...editingDevis.items];
                        next[idx] = { ...item, description: val };
                        setEditingDevis({ ...editingDevis, items: next });
                      }}
                      onSelectArticle={art => {
                        const next = [...editingDevis.items];
                        next[idx] = {
                          ...item,
                          description: `[${art.reference}] ${art.designation}`,
                          unitPrice: art.prixVenteHT,
                          tvaRate: art.tvaRate
                        };
                        setEditingDevis({ ...editingDevis, items: next });
                      }}
                    />
                  </div>
                  <input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={e => {
                      const next = [...editingDevis.items];
                      next[idx] = { ...item, quantity: Number(e.target.value) || 1 };
                      setEditingDevis({ ...editingDevis, items: next });
                    }}
                    className="col-span-2 px-2 py-1.5 text-xs border border-slate-200 rounded-lg text-right font-mono"
                  />
                  <input
                    type="number"
                    min="0"
                    value={item.unitPrice}
                    onChange={e => {
                      const next = [...editingDevis.items];
                      next[idx] = { ...item, unitPrice: Number(e.target.value) || 0 };
                      setEditingDevis({ ...editingDevis, items: next });
                    }}
                    className="col-span-3 px-2 py-1.5 text-xs border border-slate-200 rounded-lg text-right font-mono"
                  />
                  <select
                    value={item.tvaRate}
                    onChange={e => {
                      const next = [...editingDevis.items];
                      next[idx] = { ...item, tvaRate: Number(e.target.value) };
                      setEditingDevis({ ...editingDevis, items: next });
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
                      if (editingDevis.items.length <= 1) return;
                      setEditingDevis({ ...editingDevis, items: editingDevis.items.filter((_, i) => i !== idx) });
                    }}
                    className="col-span-1 p-1.5 text-red-500 hover:bg-red-50 rounded-lg flex justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <div className="text-xs text-slate-600">
                Total TTC estimé :{' '}
                <span className="font-bold text-slate-900 font-mono">
                  {computeTotals(editingDevis.items).totalTTC.toLocaleString('fr-DZ')} DZD
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsDevisModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  onClick={handleSaveDevis}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl cursor-pointer"
                >
                  Enregistrer le Devis
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PREVIEW & PRINT PROFORMA */}
      {previewDevis && (
        <div
          className="fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewDevis(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-xs font-bold text-emerald-700 uppercase">
                  APERÇU OFFICIEL · FACTURE PROFORMA / DEVIS
                </div>
                <div className="text-lg font-bold text-slate-900 font-mono">{previewDevis.numero}</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl cursor-pointer shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimer</span>
                </button>
                <button
                  onClick={() => setPreviewDevis(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs border-b-2 border-slate-900 pb-4">
              <div>
                <div className="font-black text-slate-900 uppercase">{enterprise?.nom || 'Entreprise'}</div>
                <div className="text-slate-500">{enterprise?.adresse}</div>
                <div className="text-slate-500 font-mono mt-1">
                  NIF: {enterprise?.nif} · RC: {enterprise?.rc}
                </div>
              </div>
              <div className="text-right">
                <div className="text-slate-400 uppercase font-bold text-[10px]">Adressé au Client :</div>
                <div className="font-black text-slate-900 uppercase">{previewDevis.clientNom}</div>
                {previewDevis.clientNIF && (
                  <div className="text-slate-500 font-mono">NIF: {previewDevis.clientNIF}</div>
                )}
                <div className="text-slate-500 mt-1">
                  Date : {previewDevis.date} (Valide jusqu'au {previewDevis.dateValidite})
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-white text-black border-b-2 border-slate-900 text-[10px] font-black uppercase tracking-wider">
                    <th className="py-2.5 px-3 text-left rounded-tl-2xl">Désignation</th>
                    <th className="py-2.5 px-3 text-right">Qté</th>
                    <th className="py-2.5 px-3 text-right">P.U HT</th>
                    <th className="py-2.5 px-3 text-right">TVA</th>
                    <th className="py-2.5 px-3 text-right rounded-tr-2xl">Total HT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {previewDevis.items.map(it => (
                    <tr key={it.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-bold text-slate-900">{it.description}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">{it.quantity}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{it.unitPrice.toLocaleString('fr-DZ')}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{it.tvaRate}%</td>
                      <td className="py-2.5 px-3 text-right font-mono font-black text-slate-900">
                        {(it.quantity * it.unitPrice).toLocaleString('fr-DZ')} DZD
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start pt-3 border-t border-slate-200">
              <div className="sm:col-span-7 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                  Arrêté le présent devis à la somme de :
                </p>
                <p className="text-xs font-black text-slate-900 uppercase leading-relaxed">
                  {numberToFrenchWordsDZD(previewDevis.totalTTC)}
                </p>
              </div>
              <div className="sm:col-span-5 bg-white text-black border border-slate-300 rounded-2xl p-4 space-y-1.5 text-xs">
                <div className="flex justify-between text-black">
                  <span className="font-bold text-black">Total HT :</span>
                  <span className="font-mono font-bold text-black">
                    {previewDevis.totalHT.toLocaleString('fr-DZ')} DZD
                  </span>
                </div>
                <div className="flex justify-between text-black">
                  <span className="font-bold text-black">Total TVA :</span>
                  <span className="font-mono font-bold text-black">
                    {previewDevis.totalTVA.toLocaleString('fr-DZ')} DZD
                  </span>
                </div>
                <div className="flex justify-between text-sm font-black text-black pt-2 border-t-2 border-slate-900">
                  <span className="text-black">Net à Payer TTC :</span>
                  <span className="font-mono text-black">
                    {previewDevis.totalTTC.toLocaleString('fr-DZ')} DZD
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREATE COMMANDE CLIENT */}
      {isCommandeModalOpen && editingCommande && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Bon de Commande Client ({editingCommande.numero})</h3>
              <button onClick={() => setIsCommandeModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Client (Suggestions dès la 1ère lettre ou + Nouveau Client) *
                </label>
                <TiersAutocompleteInput
                  value={editingCommande.clientNom}
                  onChange={val => setEditingCommande({ ...editingCommande, clientNom: val })}
                  onSelectTiers={tier =>
                    setEditingCommande({
                      ...editingCommande,
                      clientNom: tier.nom,
                      clientNIF: tier.nif || editingCommande.clientNIF,
                    })
                  }
                  tiersList={availableTiers}
                  filterRole="CLIENT"
                  placeholder="Tapez la 1ère lettre du client (ex: S, E, B...) ou son NIF..."
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Date de commande</label>
                  <input
                    type="date"
                    value={editingCommande.date}
                    onChange={e => setEditingCommande({ ...editingCommande, date: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Livraison prévue</label>
                  <input
                    type="date"
                    value={editingCommande.dateLivraisonPrevue || ''}
                    onChange={e => setEditingCommande({ ...editingCommande, dateLivraisonPrevue: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            </div>

            {/* Ajout rapide par 1ère lettre ou Référence directe */}
            <ProductQuickAddBar
              catalogue={catalogue}
              mode="VENTE"
              onCreateNewCatalogArticle={async newArt => {
                const updated = [...catalogue, newArt];
                await onSaveVentesData({ catalogueArticles: updated });
              }}
              onSelectProduct={({ article, quantity, unitPrice, tvaRate }) => {
                const cleanItems = editingCommande.items.filter(i => i.description.trim() !== '');
                setEditingCommande({
                  ...editingCommande,
                  items: [
                    ...cleanItems,
                    {
                      id: `ci-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                      description: `[${article.reference}] ${article.designation}`,
                      quantity,
                      unitPrice,
                      tvaRate
                    }
                  ]
                });
              }}
            />

            <div className="space-y-2">
              {editingCommande.items.map((item, idx) => (
                <div key={item.id} className="grid grid-cols-12 gap-2">
                  <div className="col-span-6">
                    <ProductLineAutocompleteInput
                      value={item.description}
                      catalogue={catalogue}
                      mode="VENTE"
                      placeholder="Tapez la 1ère lettre ou Réf (ex: ART-001)..."
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                      onChange={val => {
                        const next = [...editingCommande.items];
                        next[idx] = { ...item, description: val };
                        setEditingCommande({ ...editingCommande, items: next });
                      }}
                      onSelectArticle={art => {
                        const next = [...editingCommande.items];
                        next[idx] = {
                          ...item,
                          description: `[${art.reference}] ${art.designation}`,
                          unitPrice: art.prixVenteHT,
                          tvaRate: art.tvaRate
                        };
                        setEditingCommande({ ...editingCommande, items: next });
                      }}
                    />
                  </div>
                  <input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={e => {
                      const next = [...editingCommande.items];
                      next[idx] = { ...item, quantity: Number(e.target.value) || 1 };
                      setEditingCommande({ ...editingCommande, items: next });
                    }}
                    className="col-span-2 px-2 py-1.5 text-xs border border-slate-200 rounded-lg text-right font-mono"
                  />
                  <input
                    type="number"
                    min="0"
                    value={item.unitPrice}
                    onChange={e => {
                      const next = [...editingCommande.items];
                      next[idx] = { ...item, unitPrice: Number(e.target.value) || 0 };
                      setEditingCommande({ ...editingCommande, items: next });
                    }}
                    className="col-span-4 px-2 py-1.5 text-xs border border-slate-200 rounded-lg text-right font-mono"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setEditingCommande({
                    ...editingCommande,
                    items: [...editingCommande.items, { id: `ci-${Date.now()}`, description: '', quantity: 1, unitPrice: 0, tvaRate: 19 }]
                  })
                }
                className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                + Ajouter un article
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button onClick={() => setIsCommandeModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-xl cursor-pointer">
                Annuler
              </button>
              <button onClick={handleSaveCommande} className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-xl cursor-pointer">
                Enregistrer la Commande
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PREVIEW & PRINT FACTURE VENTE */}
      {previewFactureData && (
        <FacturePrintPreviewModal
          facture={previewFactureData.facture}
          companyConfig={enterprise}
          autoPrint={previewFactureData.autoPrint}
          onClose={() => setPreviewFactureData(null)}
          onEdit={fac => {
            setPreviewFactureData(null);
            handleEditFactureVente(fac);
          }}
        />
      )}

      {/* MODAL: PREVIEW & PRINT BON DE SORTIE (BS) */}
      {previewBonSortieData && (
        <BonMagasinPrintPreviewModal
          bon={previewBonSortieData.bon}
          commandeNumero={previewBonSortieData.commandeNumero}
          companyConfig={enterprise}
          autoPrint={previewBonSortieData.autoPrint}
          onClose={() => setPreviewBonSortieData(null)}
          onNavigateToMagasin={
            onSelectBonMagasin || onNavigateToTab
              ? () => {
                  const targetBonId = previewBonSortieData.bon.id;
                  setPreviewBonSortieData(null);
                  if (onSelectBonMagasin) {
                    onSelectBonMagasin(targetBonId);
                  } else if (onNavigateToTab) {
                    onNavigateToTab('BONS_MAGASIN');
                  }
                }
              : undefined
          }
        />
      )}

      {/* MODAL: CONFIRMATION DE COMPTABILISATION SCF */}
      <ConfirmationComptabilisationModal
        isOpen={!!factureToComptabilise}
        facture={factureToComptabilise}
        comptes={comptes}
        isProcessing={!!isProcessingComptabiliser}
        allowConfirm={!!pendingAuditFactureVente}
        customTitle={
          pendingAuditFactureVente
            ? 'Audit des Écritures SCF avant Enregistrement & Comptabilisation'
            : undefined
        }
        confirmButtonLabel={
          pendingAuditFactureVente
            ? (pendingAuditFactureVente.isEditing
                ? 'Confirmer l\'Audit & Enregistrer les Modifications SCF'
                : 'Confirmer l\'Audit & Comptabiliser la Facture')
            : undefined
        }
        onClose={() => {
          if (!isProcessingComptabiliser) {
            setFactureToComptabilise(null);
            setPendingAuditFactureVente(null);
          }
        }}
        onConfirm={handleConfirmComptabilisationVente}
      />

      {/* MODAL: REGLEMENT CLIENT */}
      {isReglementModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Enregistrer un Encaissement Client</h3>
              <button onClick={() => setIsReglementModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Facture Client concernée</label>
                <select
                  value={reglementForm.factureId}
                  onChange={e => {
                    const f = facturesVente.find(x => x.id === e.target.value);
                    setReglementForm({
                      ...reglementForm,
                      factureId: f?.id || '',
                      factureNumero: f?.numero || '',
                      clientNom: f?.tiersNom || reglementForm.clientNom,
                      montant: f?.totalTTC || reglementForm.montant
                    });
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                >
                  <option value="">-- Sélectionner une facture ou acompte libre --</option>
                  {facturesVente.map(f => (
                    <option key={f.id} value={f.id}>
                      {f.numero} — {f.tiersNom} ({f.totalTTC.toLocaleString('fr-DZ')} DZD)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Client *</label>
                <input
                  type="text"
                  value={reglementForm.clientNom}
                  onChange={e => setReglementForm({ ...reglementForm, clientNom: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Montant Encaissé (DZD)</label>
                  <input
                    type="number"
                    value={reglementForm.montant}
                    onChange={e => setReglementForm({ ...reglementForm, montant: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mode de Règlement</label>
                  <select
                    value={reglementForm.modePaiement}
                    onChange={e => setReglementForm({ ...reglementForm, modePaiement: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  >
                    <option value="VIREMENT">Virement Bancaire (512)</option>
                    <option value="CHEQUE">Chèque Bancaire (512)</option>
                    <option value="CCP">Compte CCP (515)</option>
                    <option value="CASH">Espèces Caisse (53)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Référence Pièce (N° Chèque / Virement)</label>
                <input
                  type="text"
                  value={reglementForm.referencePaiement}
                  onChange={e => setReglementForm({ ...reglementForm, referencePaiement: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button onClick={() => setIsReglementModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-xl cursor-pointer">
                Annuler
              </button>
              <button onClick={handleSaveReglementClient} className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-xl cursor-pointer">
                Valider & Comptabiliser
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ARTICLE CATALOGUE */}
      {isArticleModalOpen && editingArticle && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Fiche Article / Prestation Catalogue</h3>
              <button onClick={() => setIsArticleModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Référence</label>
                  <input
                    type="text"
                    value={editingArticle.reference}
                    onChange={e => setEditingArticle({ ...editingArticle, reference: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Catégorie</label>
                  <select
                    value={editingArticle.categorie}
                    onChange={e => setEditingArticle({ ...editingArticle, categorie: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  >
                    <option value="MARCHANDISE">Marchandise (700)</option>
                    <option value="PRODUIT_FINI">Produit Fini (701)</option>
                    <option value="SERVICE">Prestation Service (704)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Désignation *</label>
                <input
                  type="text"
                  value={editingArticle.designation}
                  onChange={e => setEditingArticle({ ...editingArticle, designation: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Prix d'Achat HT (DZD)</label>
                  <input
                    type="number"
                    value={editingArticle.prixAchatHT}
                    onChange={e => setEditingArticle({ ...editingArticle, prixAchatHT: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Prix de Vente HT (DZD)</label>
                  <input
                    type="number"
                    value={editingArticle.prixVenteHT}
                    onChange={e => setEditingArticle({ ...editingArticle, prixVenteHT: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono font-bold"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button onClick={() => setIsArticleModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-xl cursor-pointer">
                Annuler
              </button>
              <button onClick={handleSaveArticle} className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-xl cursor-pointer">
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
