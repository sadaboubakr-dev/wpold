/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Facture, FactureItem, Compte, BonMagasin, EcritureLigne, EnterpriseInfo, ArticleCatalogue } from '../types';
import { Plus, Trash2, CheckCircle, Eye, X, PlusCircle, Trash, Check, AlertCircle, FileSpreadsheet, Percent, Sparkles, Upload, Pencil, FileText, Tag, BookOpen, Filter, Package, Truck, Building2, Users, UserCheck, UserPlus, ChevronDown, ChevronUp, Printer, Download } from 'lucide-react';
import { parseJsonSafe } from '../utils/apiUtils';
import { GuideCategoriesAchatModal } from './GuideCategoriesAchatModal';
import { CategorieAchatSelector } from './CategorieAchatSelector';
import { ConfirmationComptabilisationModal } from './ConfirmationComptabilisationModal';
import { BonsMagasin } from './BonsMagasin';
import { getCategorieAchat, CATEGORIES_FACTURE_ACHAT, GROUPES_CATEGORIES_ACHAT } from '../data/categoriesFactureAchat';
import { SCF_CATEGORIES_VENTE, getCategorieVente } from '../utils/factureEcrituresHelper';
import { DEFAULT_CATALOGUE_ARTICLES } from '../defaultData';
import { ProductQuickAddBar, ProductLineAutocompleteInput } from './ProductAutocomplete';
import { TiersAutocompleteInput, useAvailableTiers, saveCustomTierToStorage } from './TiersAutocomplete';
import { FacturePrintPreviewModal, downloadFactureAsPDF, numberToFrenchWordsDZD } from './FacturePrintPreviewModal';

interface FacturesProps {
  factures: Facture[];
  comptes: Compte[];
  bonsMagasin?: BonMagasin[];
  enterprise?: EnterpriseInfo;
  catalogueArticles?: ArticleCatalogue[];
  onUpdateCatalogue?: (articles: ArticleCatalogue[]) => Promise<boolean>;
  onAddOrUpdateFacture: (facture: Facture, options?: { generateBonMagasin?: boolean; depotNom?: string; magasinier?: string; linkBonMagasinId?: string; unlinkBonMagasin?: boolean }) => Promise<boolean>;
  onComptabiliserFacture: (id: string) => Promise<boolean>;
  onDeleteFacture: (id: string) => Promise<boolean>;
  onAddOrUpdateBonMagasin?: (bon: BonMagasin, generateFacture?: boolean) => Promise<boolean>;
  onDeleteBonMagasin?: (id: string) => Promise<boolean>;
  onComptabiliserBonMagasin?: (id: string, customLignes?: EcritureLigne[]) => Promise<boolean>;
  onGenerateFactureFromBon?: (bonId: string) => Promise<boolean>;
  onGenerateBonFromFacture?: (factureId: string) => Promise<boolean>;
  onSelectBonMagasin?: (bonId: string) => void;
  initialViewFactureId?: string | null;
  onClearViewFactureId?: () => void;
}

export default React.memo(function Factures({
  factures,
  comptes,
  bonsMagasin = [],
  enterprise,
  catalogueArticles: propCatalogue,
  onUpdateCatalogue,
  onAddOrUpdateFacture,
  onComptabiliserFacture,
  onDeleteFacture,
  onAddOrUpdateBonMagasin,
  onDeleteBonMagasin,
  onComptabiliserBonMagasin,
  onGenerateFactureFromBon,
  onGenerateBonFromFacture,
  onSelectBonMagasin,
  initialViewFactureId,
  onClearViewFactureId
}: FacturesProps) {
  const catalogue = useMemo(() => {
    const base = propCatalogue && propCatalogue.length > 0 ? [...propCatalogue] : [...DEFAULT_CATALOGUE_ARTICLES];
    const seen = new Set(base.map(a => a.designation.toLowerCase()));
    factures.forEach((f, fIdx) => {
      (f.items || []).forEach((it, iIdx) => {
        const desc = (it.description || '').trim();
        if (!desc) return;
        const cleanDesc = desc.replace(/^\[[^\]]+\]\s*/, '');
        if (!seen.has(cleanDesc.toLowerCase()) && !seen.has(desc.toLowerCase())) {
          seen.add(cleanDesc.toLowerCase());
          base.push({
            id: `hist-${fIdx}-${iIdx}`,
            reference: `HIS-${String(base.length + 1).padStart(3, '0')}`,
            designation: cleanDesc,
            categorie: 'MARCHANDISE',
            unite: 'U',
            prixAchatHT: f.type === 'ACHAT' ? Number(it.unitPrice) || 0 : 0,
            prixVenteHT: f.type === 'VENTE' ? Number(it.unitPrice) || 0 : Number(it.unitPrice) || 0,
            tvaRate: Number(it.tvaRate) || 19,
            compteVente: '700',
            compteAchat: it.compteAchat || it.categorieAchat || '380',
            stockActuel: 10,
            stockMin: 2
          });
        }
      });
    });
    return base;
  }, [propCatalogue, factures]);
  const [activeTab, setActiveTab] = useState<'VENTE' | 'BS_VENTE' | 'ACHAT' | 'BL_ACHAT'>('VENTE');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedFacture, setSelectedFacture] = useState<Facture | null>(null);
  const [viewBonId, setViewBonId] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialViewFactureId && factures.length > 0) {
      const facture = factures.find(f => f.id === initialViewFactureId);
      if (facture) {
        setSelectedFacture(facture);
        setActiveTab(facture.type);
      }
    }
  }, [initialViewFactureId, factures]);

  // Form states
  const [numero, setNumero] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [tiersNom, setTiersNom] = useState('');
  const [tiersNIF, setTiersNIF] = useState('');
  const [tiersNIS, setTiersNIS] = useState('');
  const [tiersRC, setTiersRC] = useState('');
  const [tiersAI, setTiersAI] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'BANK' | 'CREDIT'>('CREDIT');
  const [items, setItems] = useState<FactureItem[]>([]);
  const [categorieAchat, setCategorieAchat] = useState<string>('380');
  const [categorieVente, setCategorieVente] = useState<string>('700');
  const [itemCategorie, setItemCategorie] = useState<string>('380');
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'STOCKED' | 'CHARGES' | 'INVESTISSEMENT'>('ALL');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isAccountedForm, setIsAccountedForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProcessingComptabiliser, setIsProcessingComptabiliser] = useState<string | null>(null);
  const [factureToComptabilise, setFactureToComptabilise] = useState<Facture | null>(null);
  const [pendingAuditFacture, setPendingAuditFacture] = useState<{ facture: Facture; options: any; bonNotice: string } | null>(null);

  // Bon Magasin options in Facture Form
  const [autoGenerateBon, setAutoGenerateBon] = useState(true);
  const [bonDepotNom, setBonDepotNom] = useState('Magasin Central');
  const [bonMagasinier, setBonMagasinier] = useState('');
  // Selected Bon Magasin mode: '__NEW__' (generate new), '__NONE__' (no bon), or bon.id (link existing bon)
  const [selectedBonId, setSelectedBonId] = useState<string>('__NEW__');
  const [generatingBonForFactureId, setGeneratingBonForFactureId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmBtnClass?: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    confirmBtnClass: 'bg-red-600 hover:bg-red-700',
    onConfirm: () => {},
  });

  // AI Invoice Scanner states & handler
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [scanSuccess, setScanSuccess] = useState('');

  // Reference to tiersNom input and collapsible form container
  const tiersNomInputRef = useRef<HTMLInputElement>(null);
  const formSectionRef = useRef<HTMLDivElement>(null);
  const [printPreviewData, setPrintPreviewData] = useState<{ facture: Facture; autoPrint?: boolean } | null>(null);

  // Selected Tier in dropdown ('', '__NEW__', or partner name)
  const [selectedTierValue, setSelectedTierValue] = useState<string>('');

  // Extract unique tiers list from all factures, bonsMagasin, and custom saved tiers
  const availableTiers = useAvailableTiers({ factures, bonsMagasin });

  // Primary tiers according to active tab (Clients for Vente, Fournisseurs for Achat)
  const primaryTiers = useMemo(() => {
    return activeTab === 'VENTE'
      ? availableTiers.filter(t => t.type === 'CLIENT' || t.type === 'MIXTE')
      : availableTiers.filter(t => t.type === 'FOURNISSEUR' || t.type === 'MIXTE');
  }, [availableTiers, activeTab]);

  // Other secondary tiers
  const otherTiers = useMemo(() => {
    return activeTab === 'VENTE'
      ? availableTiers.filter(t => t.type === 'FOURNISSEUR')
      : availableTiers.filter(t => t.type === 'CLIENT');
  }, [availableTiers, activeTab]);

  const handleSelectTier = (tierNomSelected: string) => {
    if (tierNomSelected === '__NEW__') {
      setSelectedTierValue('__NEW__');
      setTiersNom('');
      setTiersNIF('');
      setTiersNIS('');
      setTiersRC('');
      setTiersAI('');
      setTimeout(() => {
        tiersNomInputRef.current?.focus();
      }, 50);
    } else if (!tierNomSelected) {
      setSelectedTierValue('');
    } else {
      const tier = availableTiers.find(t => t.nom.toLowerCase() === tierNomSelected.toLowerCase());
      if (tier) {
        setSelectedTierValue(tier.nom);
        setTiersNom(tier.nom);
        setTiersNIF(tier.nif || '');
        setTiersNIS(tier.nis || '');
        setTiersRC(tier.rc || '');
        setTiersAI(tier.ai || '');
      } else {
        setSelectedTierValue(tierNomSelected);
        setTiersNom(tierNomSelected);
      }
    }
  };

  // Available Bons Magasin matching this invoice type (BL_ACHAT for ACHAT, BS_VENTE for VENTE)
  const availableBons = useMemo(() => {
    const isAchat = activeTab === 'ACHAT' || activeTab === 'BL_ACHAT';
    const targetType = isAchat ? 'BL_ACHAT' : 'BS_VENTE';
    return (bonsMagasin || []).filter(b => 
      b.type === targetType && (!b.factureId || b.factureId === selectedFacture?.id)
    );
  }, [bonsMagasin, activeTab, selectedFacture]);

  // Handle importing items and details from selected Bon Magasin into current invoice items
  const handleImportItemsFromBon = (bonId: string) => {
    const bon = (bonsMagasin || []).find(b => b.id === bonId);
    if (!bon || !bon.items || bon.items.length === 0) return;

    const isAchat = activeTab === 'ACHAT' || activeTab === 'BL_ACHAT';
    const importedItems: FactureItem[] = bon.items.map((it, idx) => ({
      id: 'it-import-' + Date.now() + '-' + idx,
      description: it.description,
      quantity: Number(it.quantity) || 1,
      unitPrice: Number(it.unitPrice) || 0,
      tvaRate: 19,
      categorieAchat: isAchat ? '380' : undefined,
      compteAchat: isAchat ? '380' : undefined,
    }));

    setItems(importedItems);
    if (bon.tiersNom && !tiersNom.trim()) {
      setTiersNom(bon.tiersNom);
      if (bon.tiersNIF) setTiersNIF(bon.tiersNIF);
      if (bon.tiersNIS) setTiersNIS(bon.tiersNIS);
      if (bon.tiersRC) setTiersRC(bon.tiersRC);
      if (bon.tiersAI) setTiersAI(bon.tiersAI);
    }
    setSuccessMsg(`✨ ${importedItems.length} article(s) importé(s) depuis le bon ${bon.numero} !`);
    setTimeout(() => setSuccessMsg(''), 3500);
  };

  const triggerMockScan = () => {
    setIsScanning(true);
    setScanError('');
    setScanSuccess('');
    
    setTimeout(() => {
      setNumero("FACT-2026-089");
      setDate("2026-07-08");
      setTiersNom("Sarl Al-Djazair Equipement");
      setTiersNIF("001516091000234");
      setTiersNIS("198816110009988");
      setTiersRC("16/00-1234567B15");
      setTiersAI("16010023445");
      setPaymentMethod("CREDIT");
      
      const mockItems = [
        {
          id: 'it-scan-' + Date.now() + '-0',
          description: "Ordinateur Portable de Bureau Pro",
          quantity: 2,
          unitPrice: 120000,
          tvaRate: 19
        },
        {
          id: 'it-scan-' + Date.now() + '-1',
          description: "Imprimante Laser Multifonction",
          quantity: 1,
          unitPrice: 45000,
          tvaRate: 19
        }
      ];
      setItems(mockItems);
      setIsScanning(false);
      setScanSuccess("Simulation réussie ! Les informations d'une facture d'équipement type ont été pré-remplies.");
    }, 1000);
  };

  const handleFileScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsScanning(true);
    setScanError('');
    setScanSuccess('');

    try {
      const formData = new FormData();
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const isImage = file.type.startsWith('image/');
        const isPdf = file.type === 'application/pdf';

        if (!isImage && !isPdf) {
          setScanError(`Le fichier ${file.name} n'est ni une image ni un PDF valide.`);
          setIsScanning(false);
          return;
        }

        let fileToSend: File | Blob = file;

        if (isImage) {
          // Compress image using Canvas
          const bitmap = await createImageBitmap(file);
          const canvas = document.createElement('canvas');
          let width = bitmap.width;
          let height = bitmap.height;
          const maxDim = 1200;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(bitmap, 0, 0, width, height);
            const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.8));
            if (blob) {
              fileToSend = blob;
            }
          }
        }
        formData.append('files', fileToSend, file.name);
      }

      const token = localStorage.getItem('token');
      const response = await fetch('/api/factures/scan', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: formData
      });

      const resData = await parseJsonSafe<any>(response);
      if (!response.ok || !resData || !resData.success) {
        throw new Error(resData?.error || "Une erreur est survenue lors du scannage de la facture.");
      }

      const data = resData.data;

        // Populate fields with fallback to current state if empty/null
        if (data.numero) setNumero(data.numero);
        if (data.date) setDate(data.date);
        if (data.tiersNom) {
          setTiersNom(data.tiersNom);
          const match = availableTiers.find(t => t.nom.toLowerCase() === data.tiersNom.trim().toLowerCase());
          if (match) {
            setSelectedTierValue(match.nom);
          } else {
            setSelectedTierValue('__NEW__');
          }
        }
        if (data.tiersNIF) setTiersNIF(data.tiersNIF);
        if (data.tiersNIS) setTiersNIS(data.tiersNIS);
        if (data.tiersRC) setTiersRC(data.tiersRC);
        if (data.tiersAI) setTiersAI(data.tiersAI);
        if (data.paymentMethod) {
          const method = data.paymentMethod.toUpperCase();
          if (method === 'CASH' || method === 'BANK' || method === 'CREDIT') {
            setPaymentMethod(method as any);
          }
        }

        if (Array.isArray(data.items) && data.items.length > 0) {
          const parsedItems = data.items.map((it: any, index: number) => ({
            id: 'it-scan-' + Date.now() + '-' + index,
            description: it.description || "Article scanné",
            quantity: typeof it.quantity === 'number' && it.quantity > 0 ? it.quantity : 1,
            unitPrice: typeof it.unitPrice === 'number' && it.unitPrice >= 0 ? it.unitPrice : 0,
            tvaRate: [0, 9, 19].includes(it.tvaRate) ? it.tvaRate : 19
          }));
          setItems(parsedItems);
        }

        setScanSuccess("Analyse réussie ! Les informations de la facture ont été extraites avec succès.");
      } catch (err: any) {
        console.error("Scan error:", err);
        setScanError(err.message || "Erreur de communication avec le serveur d'intelligence artificielle.");
      } finally {
        setIsScanning(false);
      }
  };

  // Item form state
  const [itemDesc, setItemDesc] = useState('');
  const [itemQty, setItemQty] = useState(1);
  const [itemPrice, setItemPrice] = useState(0);
  const [itemTva, setItemTva] = useState(19);

  // Totals calculations
  const [totalHT, setTotalHT] = useState(0);
  const [totalTVA, setTotalTVA] = useState(0);
  const [timbre, setTimbre] = useState(0);
  const [totalTTC, setTotalTTC] = useState(0);

  // Re-calculate totals when items or payment method change
  useEffect(() => {
    let ht = 0;
    let tva = 0;
    items.forEach(it => {
      const qty = it.quantity !== undefined ? it.quantity : ((it as any).quantite !== undefined ? (it as any).quantite : 0);
      const price = it.unitPrice !== undefined ? it.unitPrice : ((it as any).prixUnitaire !== undefined ? (it as any).prixUnitaire : 0);
      const rate = it.tvaRate !== undefined ? it.tvaRate : ((it as any).tva !== undefined ? (it as any).tva : 19);
      const lineHT = (qty || 0) * (price || 0);
      const lineTVA = lineHT * (rate / 100);
      ht += lineHT;
      tva += lineTVA;
    });

    // Timbre fiscal (stamp duty) rule in Algeria:
    // If payment is CASH, timbre is 1% of total TTC (HT + TVA).
    // Min timbre is 100 DA, Max timbre is 10,000 DA.
    // If payment is BANK or CREDIT, timbre is 0.
    let stamp = 0;
    const ttcBeforeStamp = ht + tva;
    if (paymentMethod === 'CASH' && ttcBeforeStamp > 0) {
      stamp = Math.round(ttcBeforeStamp * 0.01);
      if (stamp < 100) stamp = 100;
      if (stamp > 10000) stamp = 10000;
    }

    setTotalHT(ht);
    setTotalTVA(tva);
    setTimbre(stamp);
    setTotalTTC(ttcBeforeStamp + stamp);
  }, [items, paymentMethod]);

  const handleOpenNew = () => {
    const tabType = activeTab === 'ACHAT' || activeTab === 'BL_ACHAT' ? 'ACHAT' : 'VENTE';
    if (activeTab === 'BL_ACHAT') setActiveTab('ACHAT');
    if (activeTab === 'BS_VENTE') setActiveTab('VENTE');
    // Toggle off if already open on a new invoice
    if (isFormOpen && !selectedFacture) {
      setIsFormOpen(false);
      return;
    }
    setNumero(`FAC-${tabType}-${new Date().getFullYear()}-${String(factures.length + 1).padStart(3, '0')}`);
    setDate(new Date().toISOString().split('T')[0]);
    setSelectedTierValue('');
    setTiersNom('');
    setTiersNIF('');
    setTiersNIS('');
    setTiersRC('');
    setTiersAI('');
    setPaymentMethod('CREDIT');
    setCategorieAchat('380');
    setCategorieVente('700');
    setItemCategorie('380');
    setItems([]);
    setErrorMsg('');
    setSuccessMsg('');
    setIsAccountedForm(false);
    setSelectedBonId('__NEW__');
    setAutoGenerateBon(true);
    setBonDepotNom('Magasin Central');
    setBonMagasinier('');
    setIsFormOpen(true);
    setSelectedFacture(null);
    setTimeout(() => {
      formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  };

  const handleEditClick = (facture: Facture) => {
    setSelectedFacture(facture);
    setNumero(facture.numero);
    setDate(facture.date);
    setTiersNom(facture.tiersNom);
    const match = availableTiers.find(t => t.nom.toLowerCase() === facture.tiersNom.trim().toLowerCase());
    if (match) {
      setSelectedTierValue(match.nom);
    } else if (facture.tiersNom) {
      setSelectedTierValue('__NEW__');
    } else {
      setSelectedTierValue('');
    }
    setTiersNIF(facture.tiersNIF || '');
    setTiersNIS(facture.tiersNIS || '');
    setTiersRC(facture.tiersRC || '');
    setTiersAI(facture.tiersAI || '');
    setPaymentMethod(facture.paymentMethod);
    const cat = facture.categorieAchat || facture.compteAchat || '380';
    setCategorieAchat(cat);
    const catV = facture.categorieVente || facture.compteVente || '700';
    setCategorieVente(catV);
    setItemCategorie(cat);
    setItems(facture.items);
    setErrorMsg('');
    setSuccessMsg('');
    if (facture.bonMagasinId) {
      setSelectedBonId(facture.bonMagasinId);
      const linkedBon = (bonsMagasin || []).find(b => b.id === facture.bonMagasinId);
      if (linkedBon) {
        setBonDepotNom(linkedBon.depotNom || 'Magasin Central');
        setBonMagasinier(linkedBon.magasinier || '');
      }
      setAutoGenerateBon(false);
    } else {
      setSelectedBonId('__NONE__');
      setAutoGenerateBon(false);
      setBonDepotNom('Magasin Central');
      setBonMagasinier('');
    }
    setIsAccountedForm(facture.isAccounted);
    setIsFormOpen(true);
    setTimeout(() => {
      formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleAddItem = () => {
    if (!itemDesc.trim()) {
      setErrorMsg('La description de la ligne est requise.');
      return;
    }
    if (itemQty <= 0 || itemPrice <= 0) {
      setErrorMsg('La quantité et le prix unitaire doivent être supérieurs à 0.');
      return;
    }

    const newItem: FactureItem = {
      id: 'it-' + Date.now() + Math.random().toString(36).substr(2, 4),
      description: itemDesc.trim(),
      quantity: itemQty,
      unitPrice: itemPrice,
      tvaRate: itemTva,
      categorieAchat: activeTab === 'ACHAT' ? itemCategorie : undefined,
      compteAchat: activeTab === 'ACHAT' ? itemCategorie : undefined,
      categorieVente: activeTab === 'VENTE' ? categorieVente : undefined,
      compteVente: activeTab === 'VENTE' ? categorieVente : undefined,
    };

    setItems([...items, newItem]);
    setItemDesc('');
    setItemQty(1);
    setItemPrice(0);
    setErrorMsg('');
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter(it => it.id !== id));
  };

  const handleUpdateItem = (id: string, updates: Partial<FactureItem>) => {
    setItems(prev => prev.map(it => it.id === id ? { ...it, ...updates } : it));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMsg('');
    setSuccessMsg('');

    if (!numero.trim()) {
      setErrorMsg('Le numéro de facture est obligatoire.');
      return;
    }
    if (!tiersNom.trim()) {
      setErrorMsg('Le nom du tiers (client/fournisseur) est obligatoire.');
      return;
    }
    if (items.length === 0) {
      setErrorMsg('Veuillez ajouter au moins un produit ou service à la facture.');
      return;
    }

    setIsSubmitting(true);
    const invoiceType = (activeTab === 'ACHAT' || activeTab === 'BL_ACHAT') ? 'ACHAT' : 'VENTE';

    // Persist client/fournisseur in custom tiers storage so 1st-letter suggestions always include it
    saveCustomTierToStorage({
      nom: tiersNom.trim(),
      type: invoiceType === 'VENTE' ? 'CLIENT' : 'FOURNISSEUR',
      nif: tiersNIF.trim(),
      nis: tiersNIS.trim(),
      rc: tiersRC.trim(),
      ai: tiersAI.trim(),
    });

    const isNewBon = selectedBonId === '__NEW__';
    const isNoneBon = selectedBonId === '__NONE__';
    const linkedBon = (!isNewBon && !isNoneBon) ? (bonsMagasin || []).find(b => b.id === selectedBonId) : undefined;

    const newFacture: Facture = {
      id: selectedFacture ? selectedFacture.id : 'f-' + Date.now(),
      numero: numero.trim(),
      type: invoiceType,
      date,
      tiersNom: tiersNom.trim(),
      tiersNIF: tiersNIF.trim() || undefined,
      tiersNIS: tiersNIS.trim() || undefined,
      tiersRC: tiersRC.trim() || undefined,
      tiersAI: tiersAI.trim() || undefined,
      items,
      paymentMethod,
      timbre,
      totalHT,
      totalTVA,
      totalTTC,
      isAccounted: isAccountedForm,
      journalEntryId: selectedFacture ? selectedFacture.journalEntryId : undefined,
      bonMagasinId: linkedBon ? linkedBon.id : (isNoneBon ? undefined : (selectedFacture && !isNewBon ? selectedFacture.bonMagasinId : undefined)),
      bonMagasinNumero: linkedBon ? linkedBon.numero : (isNoneBon ? undefined : (selectedFacture && !isNewBon ? selectedFacture.bonMagasinNumero : undefined)),
      categorieAchat: invoiceType === 'ACHAT' ? categorieAchat : undefined,
      compteAchat: invoiceType === 'ACHAT' ? categorieAchat : undefined,
      categorieVente: invoiceType === 'VENTE' ? categorieVente : undefined,
      compteVente: invoiceType === 'VENTE' ? categorieVente : undefined,
    };

    const saveOptions = {
      generateBonMagasin: isNewBon,
      depotNom: bonDepotNom,
      magasinier: bonMagasinier,
      linkBonMagasinId: linkedBon ? linkedBon.id : undefined,
      unlinkBonMagasin: isNoneBon && !!selectedFacture?.bonMagasinId
    };
    const bonNotice = isNewBon
      ? (invoiceType === 'ACHAT' ? ' (Nouveau Bon de Livraison BL généré)' : ' (Nouveau Bon de Sortie BS généré)')
      : (linkedBon ? ` (Liée au Bon ${linkedBon.numero})` : '');

    // If user requested accounting, open the Audit & Journal Entries Confirmation Modal BEFORE saving!
    if (isAccountedForm) {
      setPendingAuditFacture({ facture: newFacture, options: saveOptions, bonNotice });
      setFactureToComptabilise(newFacture);
      setIsSubmitting(false);
      return;
    }

    try {
      const success = await onAddOrUpdateFacture(newFacture, saveOptions);
      if (success) {
        setSuccessMsg(`Facture enregistrée avec succès${bonNotice} !`);
        setTimeout(() => {
          setIsFormOpen(false);
          setSuccessMsg('');
          setSelectedFacture(null);
          setIsSubmitting(false);
        }, 1200);
      } else {
        setErrorMsg('Erreur lors de l\'enregistrement de la facture.');
        setIsSubmitting(false);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Une erreur s\'est produite.');
      setIsSubmitting(false);
    }
  };

  const handleComptabiliser = (id: string) => {
    if (isProcessingComptabiliser) return;
    const targetFacture = factures.find(f => f.id === id);
    if (!targetFacture) return;
    setFactureToComptabilise(targetFacture);
  };

  const handleConfirmComptabilisation = async () => {
    if (!factureToComptabilise || isProcessingComptabiliser) return;
    const targetFacture = factureToComptabilise;

    // If it was triggered from form submission (Audit before saving & accounting)
    if (pendingAuditFacture) {
      setErrorMsg('');
      setIsProcessingComptabiliser(targetFacture.id);
      try {
        const success = await onAddOrUpdateFacture(pendingAuditFacture.facture, pendingAuditFacture.options);
        if (success) {
          setSuccessMsg(`Facture ${pendingAuditFacture.facture.numero} auditée, enregistrée et comptabilisée avec succès${pendingAuditFacture.bonNotice} !`);
          setFactureToComptabilise(null);
          setPendingAuditFacture(null);
          setTimeout(() => {
            setIsFormOpen(false);
            setSuccessMsg('');
            setSelectedFacture(null);
          }, 1200);
        } else {
          setErrorMsg('Erreur lors de l\'enregistrement et de la comptabilisation de la facture.');
        }
      } catch (err) {
        console.error(err);
        setErrorMsg('Une erreur s\'est produite lors de la comptabilisation.');
      } finally {
        setIsProcessingComptabiliser(null);
      }
      return;
    }

    // If it was just a preview from the creation form
    if (targetFacture.id === 'temp-preview') {
      setFactureToComptabilise(null);
      return;
    }

    setErrorMsg('');
    setIsProcessingComptabiliser(targetFacture.id);
    try {
      const success = await onComptabiliserFacture(targetFacture.id);
      if (success) {
        setSuccessMsg(`Facture ${targetFacture.numero} comptabilisée et écritures SCF générées avec succès !`);
        setFactureToComptabilise(null);
        if (selectedFacture && selectedFacture.id === targetFacture.id) {
          setSelectedFacture(prev => prev ? { ...prev, isAccounted: true } : null);
        }
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setErrorMsg('Une erreur s\'est produite lors de la comptabilisation.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Une erreur s\'est produite lors de la comptabilisation.');
    } finally {
      setIsProcessingComptabiliser(null);
    }
  };

  const handleDelete = (id: string) => {
    setConfirmState({
      isOpen: true,
      title: 'Supprimer la facture',
      message: 'Êtes-vous sûr de vouloir supprimer cette facture ? Si elle est comptabilisée, les écritures associées seront également supprimées.',
      confirmBtnClass: 'bg-red-600 hover:bg-red-700',
      onConfirm: async () => {
        setErrorMsg('');
        const success = await onDeleteFacture(id);
        if (success) {
          setSuccessMsg('Facture supprimée avec succès.');
          if (selectedFacture && selectedFacture.id === id) {
            setSelectedFacture(null);
          }
          setTimeout(() => setSuccessMsg(''), 2000);
        } else {
          setErrorMsg('Erreur de suppression.');
        }
      }
    });
  };

  const currentFactureType = (activeTab === 'ACHAT' || activeTab === 'BL_ACHAT') ? 'ACHAT' : 'VENTE';
  const filteredFactures = (activeTab === 'VENTE' || activeTab === 'ACHAT')
    ? factures.filter(f => {
        if (f.type !== currentFactureType) return false;
        if (currentFactureType === 'ACHAT' && categoryFilter !== 'ALL') {
          const cat = getCategorieAchat(f.categorieAchat || f.compteAchat || '380');
          if (cat?.groupeId !== categoryFilter) return false;
        }
        return true;
      })
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-black dark: tracking-tight flex items-center gap-2">
            <FileText className="w-7 h-7 text-primary" />
            Facturation de l'Exercice
          </h1>
          <p className="text-sm text-zinc-400 font-medium">
            Saisissez vos factures de ventes et d'achats, calculez le timbre fiscal algérien, et comptabilisez-les en un clic.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {activeTab === 'ACHAT' && (
            <button
              type="button"
              onClick={() => setIsGuideModalOpen(true)}
              className="inline-flex items-center justify-center px-4 py-2.5 bg-zinc-900 hover:bg-zinc-850 text-emerald-400 border border-emerald-500/20 text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-sm gap-2 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-emerald-400" />
              Guide SCF des Achats
            </button>
          )}
          <button
            onClick={handleOpenNew}
            className="inline-flex items-center justify-center px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-primary/20 gap-2 cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter une nouvelle facture</span>
            {isFormOpen && !selectedFacture ? (
              <ChevronUp className="w-4 h-4 ml-1" />
            ) : (
              <ChevronDown className="w-4 h-4 ml-1" />
            )}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-danger/10 text-danger rounded-2xl text-xs font-bold border border-danger/20 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-success/10 text-success rounded-2xl text-xs font-bold border border-success/20 flex items-center gap-3">
          <Check className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap bg-zinc-950 p-1.5 rounded-2xl border border-zinc-800/60 gap-1.5">
          <button
            onClick={() => { setActiveTab('VENTE'); setIsFormOpen(false); }}
            className={`px-4 py-2.5 text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'VENTE'
                ? 'bg-zinc-900 text-emerald-400 shadow-lg border border-zinc-800/80 shadow-emerald-500/5'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <span>Factures de Vente</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-zinc-800 text-zinc-300 font-mono">
              {factures.filter(f => f.type === 'VENTE').length}
            </span>
          </button>

          <button
            onClick={() => { setActiveTab('BS_VENTE'); setIsFormOpen(false); }}
            className={`px-4 py-2.5 text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'BS_VENTE'
                ? 'bg-zinc-900 text-amber-400 shadow-lg border border-zinc-800/80 shadow-amber-500/5'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Truck className="w-3.5 h-3.5 text-amber-400" />
            <span>Bons de Sortie (BS Vente)</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-zinc-800 text-zinc-300 font-mono">
              {bonsMagasin.filter(b => b.type === 'BS_VENTE').length}
            </span>
          </button>

          <button
            onClick={() => { setActiveTab('ACHAT'); setIsFormOpen(false); }}
            className={`px-4 py-2.5 text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'ACHAT'
                ? 'bg-zinc-900 text-primary-400 shadow-lg border border-zinc-800/80 shadow-primary-500/5'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <span>Factures d'Achat</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-zinc-800 text-zinc-300 font-mono">
              {factures.filter(f => f.type === 'ACHAT').length}
            </span>
          </button>

          <button
            onClick={() => { setActiveTab('BL_ACHAT'); setIsFormOpen(false); }}
            className={`px-4 py-2.5 text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'BL_ACHAT'
                ? 'bg-zinc-900 text-emerald-400 shadow-lg border border-zinc-800/80 shadow-emerald-500/5'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Package className="w-3.5 h-3.5 text-emerald-400" />
            <span>Bons d'Entrée d'Achat</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-zinc-800 text-zinc-300 font-mono">
              {bonsMagasin.filter(b => b.type === 'BL_ACHAT').length}
            </span>
          </button>
        </div>

        {activeTab === 'ACHAT' && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider hidden sm:inline flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> Filtrer :
            </span>
            <div className="flex flex-wrap gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800/60 text-xs font-bold">
              <button
                type="button"
                onClick={() => setCategoryFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  categoryFilter === 'ALL'
                    ? 'bg-zinc-800 text-white font-black'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Toutes
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('STOCKED')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  categoryFilter === 'STOCKED'
                    ? 'bg-emerald-500/20 text-emerald-400 font-black border border-emerald-500/30'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                1. Stockés (38)
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('CHARGES')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  categoryFilter === 'CHARGES'
                    ? 'bg-amber-500/20 text-amber-400 font-black border border-amber-500/30'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                2. Charges (6)
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('INVESTISSEMENT')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  categoryFilter === 'INVESTISSEMENT'
                    ? 'bg-blue-500/20 text-blue-400 font-black border border-blue-500/30'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                3. Investissements (2)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bons de Magasin Views */}
      {activeTab === 'BL_ACHAT' && (
        <BonsMagasin
          type="BL_ACHAT"
          bonsMagasin={bonsMagasin}
          factures={factures}
          comptes={comptes}
          enterprise={enterprise}
          initialViewBonId={viewBonId}
          onClearViewBonId={() => setViewBonId(null)}
          onAddOrUpdateBonMagasin={onAddOrUpdateBonMagasin || (async () => false)}
          onDeleteBonMagasin={onDeleteBonMagasin || (async () => false)}
          onComptabiliserBonMagasin={onComptabiliserBonMagasin || (async () => false)}
          onGenerateFactureFromBon={onGenerateFactureFromBon}
          onViewFacture={(factureId) => {
            const targetFacture = factures.find(f => f.id === factureId);
            if (targetFacture) {
              setActiveTab(targetFacture.type);
              setSelectedFacture(targetFacture);
            }
          }}
        />
      )}

      {activeTab === 'BS_VENTE' && (
        <BonsMagasin
          type="BS_VENTE"
          bonsMagasin={bonsMagasin}
          factures={factures}
          comptes={comptes}
          enterprise={enterprise}
          initialViewBonId={viewBonId}
          onClearViewBonId={() => setViewBonId(null)}
          onAddOrUpdateBonMagasin={onAddOrUpdateBonMagasin || (async () => false)}
          onDeleteBonMagasin={onDeleteBonMagasin || (async () => false)}
          onComptabiliserBonMagasin={onComptabiliserBonMagasin || (async () => false)}
          onGenerateFactureFromBon={onGenerateFactureFromBon}
          onViewFacture={(factureId) => {
            const targetFacture = factures.find(f => f.id === factureId);
            if (targetFacture) {
              setActiveTab(targetFacture.type);
              setSelectedFacture(targetFacture);
            }
          }}
        />
      )}

      {/* Invoices View (Ventes & Achats) */}
      {(activeTab === 'VENTE' || activeTab === 'ACHAT') && (
        <>

      {/* New / Edit Invoice Collapsible Section */}
      {isFormOpen && (
        <div ref={formSectionRef} className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-emerald-500/40 shadow-2xl shadow-black/20 dark:shadow-black/50 ring-1 ring-emerald-500/20 overflow-hidden animate-in fade-in slide-in-from-top-3 duration-200">
          <div className="bg-zinc-950 px-6 py-4.5 flex justify-between items-center text-white border-b border-zinc-800/60">
            <h3 className="font-black text-sm uppercase tracking-wider text-[#007A3D] dark:text-[#007A3D]">
              {selectedFacture ? `Modifier : Facture de ${activeTab === 'VENTE' ? 'Vente' : 'Achat'} N° ${selectedFacture.numero}` : `Nouvelle Facture de ${activeTab === 'VENTE' ? 'Vente' : 'Achat'} (Section déroulante)`}
            </h3>
            <button onClick={() => { setIsFormOpen(false); setSelectedFacture(null); if (onClearViewFactureId) onClearViewFactureId(); }} className="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-zinc-850 transition-colors cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {selectedFacture?.isAccounted && (
              <div className={`p-4 rounded-2xl border text-xs flex gap-3 items-start transition-colors ${
                isAccountedForm 
                  ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20' 
                  : 'bg-warning/10 text-warning border-warning/20'
              }`}>
                {isAccountedForm ? (
                  <CheckCircle className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <span className="font-black uppercase tracking-widest text-[10px] block">
                    {isAccountedForm 
                      ? 'Facture comptabilisée (Synchronisation active)' 
                      : 'Facture repassée en brouillon (Annulation comptable)'
                    }
                  </span>
                  <p className="leading-relaxed text-zinc-400">
                    {isAccountedForm 
                      ? "Cette facture est intégrée dans votre journal d'écritures du SCF. Toute modification apportée ici sera automatiquement synchronisée avec l'écriture de journal correspondante (comptes 411, 700, 4457, 447, etc.)."
                      : "Vous avez choisi de repasser cette facture en brouillon. Lors de l'enregistrement, l'écriture de journal SCF correspondante sera automatiquement supprimée de vos livres."
                    }
                  </p>
                </div>
              </div>
            )}
            {/* Scan intelligent par IA */}
            <div id="ai-scan-container" className="bg-gradient-to-b from-primary/10 via-primary/5 to-transparent p-6 rounded-2xl border border-primary/25 space-y-5 shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 relative overflow-hidden">
              <div className="absolute -right-16 -top-16 w-32 h-32 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/15 text-[#10b981] border border-primary/30 shadow-md">
                    <Sparkles className="w-5.5 h-5.5" />
                  </span>
                  <div>
                    <h4 className="text-sm font-extrabold text-zinc-100 uppercase tracking-wider flex items-center gap-2">
                      Scan Intelligent par IA <span className="text-[10px] bg-primary/20 text-primary-400 border border-primary-500/20 px-2 py-0.5 rounded-full font-mono">GEMINI</span>
                    </h4>
                    <p className="text-xs text-zinc-400 mt-0.5 font-medium leading-relaxed">Importez un scan ou un PDF pour pré-remplir instantanément la facture.</p>
                  </div>
                </div>
                {isScanning && (
                  <div className="flex items-center gap-2 text-xs font-black text-primary">
                    <span className="inline-block animate-spin rounded-full h-3.5 w-3.5 border-2 border-primary border-t-transparent" />
                    Extraction IA...
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                <div className="relative border-2 border-dashed border-zinc-800/80 hover:border-primary-500/40 bg-zinc-950/45 hover:bg-zinc-900/40 rounded-2xl p-6 text-center cursor-pointer transition-all duration-300 group hover:shadow-xl hover:shadow-primary/5 flex flex-col justify-center min-h-[180px]">
                  <input
                    id="ai-scan-file-input"
                    type="file"
                    accept="image/*,application/pdf"
                    multiple
                    onChange={handleFileScan}
                    disabled={isScanning}
                    className="absolute inset-0 opacity-0 cursor-pointer z-10"
                  />
                  <div className="space-y-3.5 relative z-0">
                    <div className="mx-auto h-12 w-12 rounded-2xl bg-zinc-900/90 border border-zinc-800/80 flex items-center justify-center text-zinc-400 group-hover:text-primary-400 group-hover:border-primary-500/30 group-hover:bg-primary-500/5 group-hover:shadow-lg group-hover:shadow-primary/10 transition-all duration-300">
                      <Upload className="w-5 h-5 group-hover:scale-110 transition-transform duration-300" />
                    </div>
                    <div className="text-xs font-bold text-zinc-200 group-hover:text-white transition-colors">
                      Glissez-déposez ou cliquez pour importer (plusieurs images possibles)
                    </div>
                    <p className="text-[10px] text-zinc-500">PNG, JPG, PDF jusqu'à 10 Mo</p>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          triggerMockScan();
                        }}
                        className="relative z-20 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary-500/10 hover:bg-primary/25 text-primary-400 border border-primary/30 hover:border-primary-500/40 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all duration-200 active:scale-95"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Simulation de démo IA
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between bg-zinc-950/25 border border-zinc-900 rounded-2xl p-5 space-y-4">
                  <p className="font-extrabold text-zinc-400 uppercase tracking-widest text-[9px] leading-none">Champs extraits automatiquement :</p>
                  
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-2.5 bg-zinc-900/30 border border-zinc-900 rounded-xl flex items-center gap-2.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                      <div>
                        <p className="text-[10px] font-black text-zinc-200 uppercase tracking-wide">Facturation</p>
                        <p className="text-[9px] text-zinc-500 mt-0.5">Numéro & Date</p>
                      </div>
                    </div>
                    
                    <div className="p-2.5 bg-zinc-900/30 border border-zinc-900 rounded-xl flex items-center gap-2.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                      <div>
                        <p className="text-[10px] font-black text-zinc-200 uppercase tracking-wide">Tiers & NIF</p>
                        <p className="text-[9px] text-zinc-500 mt-0.5">NIS, RC & AI</p>
                      </div>
                    </div>

                    <div className="p-2.5 bg-zinc-900/30 border border-zinc-900 rounded-xl flex items-center gap-2.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                      <div>
                        <p className="text-[10px] font-black text-zinc-200 uppercase tracking-wide">Règlement</p>
                        <p className="text-[9px] text-zinc-500 mt-0.5">CASH, BANK, etc.</p>
                      </div>
                    </div>

                    <div className="p-2.5 bg-zinc-900/30 border border-zinc-900 rounded-xl flex items-center gap-2.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                      <div>
                        <p className="text-[10px] font-black text-zinc-200 uppercase tracking-wide">Lignes d'articles</p>
                        <p className="text-[9px] text-zinc-500 mt-0.5">Qte, Prix & TVA</p>
                      </div>
                    </div>
                  </div>

                  <p className="text-[10px] text-zinc-500 leading-relaxed font-medium">
                    Une fois le document analysé par l'IA, l'intégralité des champs sera complétée avec précision.
                  </p>
                </div>
              </div>

              {scanError && (
                <div id="ai-scan-error" className="p-3 bg-danger/10 text-danger rounded-xl text-xs border border-danger/20 flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{scanError}</span>
                  </div>
                  <div className="border-t border-danger/20 pt-2 flex items-center justify-between">
                    <p className="text-[10px] text-zinc-500 font-medium">Les serveurs de Google peuvent être momentanément surchargés.</p>
                    <button
                      type="button"
                      onClick={triggerMockScan}
                      className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-100 font-black rounded-lg text-[10px] uppercase tracking-wide transition-colors"
                    >
                      ⚡ Charger un exemple type (DÉMO)
                    </button>
                  </div>
                </div>
              )}

              {scanSuccess && (
                <div id="ai-scan-success" className="p-3 bg-success/10 text-success rounded-xl text-xs border border-success/20 flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 shrink-0 text-success" />
                  <span>{scanSuccess}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Numéro de Facture</label>
                <input
                  type="text"
                  required
                  value={numero}
                  onChange={(e) => setNumero(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Date Facture</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Mode de Règlement</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold"
                >
                  <option value="CREDIT">Crédit (Compte 401/411)</option>
                  <option value="BANK">Chèque / Virement (Compte 512)</option>
                  <option value="CASH">Espèces (Caisse 53 + Timbre 1%)</option>
                </select>
              </div>
            </div>

            {/* État de la Facture et Intégration SCF */}
            <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-zinc-850/60">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-zinc-300">
                    État de la facture & Comptabilisation SCF
                  </h4>
                  <p className="text-[10px] text-zinc-500 font-medium">
                    Déterminez si cette facture doit générer automatiquement ses écritures comptables dans le journal.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wide border ${isAccountedForm ? 'bg-success-500/10 text-success border-success-500/20' : 'bg-warning/10 text-warning border-warning/20'}`}>
                    {isAccountedForm ? (
                      <>
                        <CheckCircle className="w-3.5 h-3.5 text-success" />
                        Comptabilisée
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-3.5 h-3.5 text-warning" />
                        Brouillon (Non comptabilisée)
                      </>
                    )}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setIsAccountedForm(false)}
                  className={`flex flex-col items-start p-3.5 rounded-xl border text-start transition-all cursor-pointer ${
                    !isAccountedForm
                      ? 'bg-zinc-900 border-warning ring-1 ring-warning shadow-md shadow-warning/5'
                      : 'bg-zinc-950/40 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <span className="text-xs font-black text-zinc-200">Brouillon / Non comptabilisée</span>
                  <span className="text-[10px] text-zinc-500 mt-1 font-medium">La facture est stockée sans affecter le Grand Livre ni les journaux.</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAccountedForm(true)}
                  className={`flex flex-col items-start p-3.5 rounded-xl border text-start transition-all cursor-pointer ${
                    isAccountedForm
                      ? 'bg-zinc-900 border-primary ring-1 ring-primary shadow-md shadow-primary/5'
                      : 'bg-zinc-950/40 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <span className="text-xs font-black text-zinc-200 flex items-center gap-1">
                    Comptabiliser immédiatement
                    <Sparkles className="w-3.5 h-3.5 text-primary animate-pulse" />
                  </span>
                  <span className="text-[10px] text-zinc-500 mt-1 font-medium">Génère automatiquement les écritures SCF au débit/crédit correspondantes.</span>
                </button>
              </div>

              {isAccountedForm && (
                <div className="mt-3 p-3 rounded-xl bg-primary-500/10 border border-primary-500/20 flex flex-wrap items-center justify-between gap-3 animate-fade-in">
                  <div className="flex items-center gap-2 text-xs text-primary-300">
                    <Sparkles className="w-4 h-4 text-primary-400 shrink-0" />
                    <span>Prévisualisez les écritures (Débit/Crédit) qui seront générées pour cette facture :</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (items.length === 0) {
                        setErrorMsg('Veuillez ajouter au moins un article pour calculer les écritures proposées.');
                        return;
                      }
                      const previewFacture: Facture = {
                        id: selectedFacture ? selectedFacture.id : 'temp-preview',
                        numero: numero.trim() || 'FAC-BROUILLON',
                        type: activeTab,
                        date,
                        tiersNom: tiersNom.trim() || (activeTab === 'VENTE' ? 'Client' : 'Fournisseur'),
                        tiersNIF: tiersNIF.trim() || undefined,
                        tiersNIS: tiersNIS.trim() || undefined,
                        tiersRC: tiersRC.trim() || undefined,
                        tiersAI: tiersAI.trim() || undefined,
                        items,
                        paymentMethod,
                        timbre,
                        totalHT,
                        totalTVA,
                        totalTTC,
                        isAccounted: true,
                        categorieAchat: activeTab === 'ACHAT' ? categorieAchat : undefined,
                        compteAchat: activeTab === 'ACHAT' ? categorieAchat : undefined,
                        categorieVente: activeTab === 'VENTE' ? categorieVente : undefined,
                        compteVente: activeTab === 'VENTE' ? categorieVente : undefined,
                      };
                      setFactureToComptabilise(previewFacture);
                    }}
                    className="px-3.5 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Voir les écritures proposées
                  </button>
                </div>
              )}
            </div>

            {/* Partner Details */}
            <div className="bg-zinc-950/40 p-5 rounded-2xl border border-zinc-850 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-zinc-850/80 pb-3">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-widest text-zinc-300 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-primary" />
                    Informations du Tiers ({activeTab === 'VENTE' ? 'Client' : 'Fournisseur'})
                  </h4>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    Sélectionnez un tiers existant pour pré-remplir automatiquement ses identifiants fiscaux, ou ajoutez-en un nouveau.
                  </p>
                </div>
                {availableTiers.length > 0 && (
                  <span className="text-[11px] font-mono text-zinc-400 bg-zinc-900 px-2.5 py-1 rounded-lg border border-zinc-800 self-start sm:self-auto">
                    {availableTiers.length} tiers en base
                  </span>
                )}
              </div>

              {/* Dropdown Selector for Existing or New Partner */}
              <div className="bg-zinc-900/70 p-4 rounded-xl border border-zinc-800 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                  <label htmlFor="tier-select-dropdown" className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-primary" />
                    Sélectionner dans la liste déroulante :
                  </label>
                  {selectedTierValue && selectedTierValue !== '__NEW__' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                      <UserCheck className="w-3 h-3" />
                      Tiers existant sélectionné
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <select
                      id="tier-select-dropdown"
                      value={selectedTierValue}
                      onChange={(e) => handleSelectTier(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 font-medium focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors cursor-pointer appearance-none pr-10"
                    >
                      <option value="">
                        -- Choisir un {activeTab === 'VENTE' ? 'client' : 'fournisseur'} existant ({availableTiers.length} disponible{availableTiers.length > 1 ? 's' : ''}) --
                      </option>
                      <option value="__NEW__" className="font-bold text-primary">
                        ➕ + Ajouter un nouveau {activeTab === 'VENTE' ? 'client' : 'fournisseur'}
                      </option>

                      {primaryTiers.length > 0 && (
                        <optgroup label={activeTab === 'VENTE' ? "Clients enregistrés" : "Fournisseurs enregistrés"}>
                          {primaryTiers.map((t) => (
                            <option key={`primary-${t.nom}`} value={t.nom}>
                              {t.nom} {t.nif ? `• NIF: ${t.nif}` : ''} {t.type === 'MIXTE' ? '[Client & Fournisseur]' : ''}
                            </option>
                          ))}
                        </optgroup>
                      )}

                      {otherTiers.length > 0 && (
                        <optgroup label={activeTab === 'VENTE' ? "Autres partenaires (Fournisseurs)" : "Autres partenaires (Clients)"}>
                          {otherTiers.map((t) => (
                            <option key={`other-${t.nom}`} value={t.nom}>
                              {t.nom} {t.nif ? `• NIF: ${t.nif}` : ''}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-zinc-500">
                      <ChevronDown className="w-4 h-4" />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectTier('__NEW__')}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer border ${
                      selectedTierValue === '__NEW__'
                        ? 'bg-primary text-white border-primary shadow-sm shadow-primary/30'
                        : 'bg-zinc-800 hover:bg-zinc-750 text-zinc-200 hover:text-white border-zinc-700'
                    }`}
                    title="Ajouter un nouveau tiers"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>+ Nouveau</span>
                  </button>
                </div>

                {/* Status indicator / quick feedback */}
                {selectedTierValue && selectedTierValue !== '__NEW__' ? (
                  <div className="flex items-center justify-between text-[11px] text-zinc-400 bg-zinc-950/80 px-3 py-2 rounded-lg border border-zinc-850">
                    <div className="flex items-center gap-1.5 truncate">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">
                        Coordonnées de <strong>{selectedTierValue}</strong> pré-remplies. Vous pouvez les ajuster ci-dessous si nécessaire.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectTier('__NEW__')}
                      className="text-xs text-primary hover:underline font-semibold ml-2 shrink-0 cursor-pointer"
                    >
                      Effacer / Nouveau
                    </button>
                  </div>
                ) : selectedTierValue === '__NEW__' ? (
                  <div className="flex items-center gap-1.5 text-[11px] text-primary-400 bg-primary-500/10 px-3 py-2 rounded-lg border border-primary-500/20">
                    <UserPlus className="w-3.5 h-3.5 shrink-0" />
                    <span>Nouveau {activeTab === 'VENTE' ? 'client' : 'fournisseur'} : saisissez les coordonnées complètes ci-dessous. Elles seront mémorisées pour vos prochaines factures.</span>
                  </div>
                ) : null}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-black text-emerald-400 mb-1.5 uppercase tracking-wider">
                    Dénomination / Nom du {activeTab === 'VENTE' ? 'Client' : 'Fournisseur'} (Suggestions dès la 1ère lettre ou ajout rapide) <span className="text-red-400">*</span>
                  </label>
                  <TiersAutocompleteInput
                    value={tiersNom}
                    onChange={(val) => {
                      setTiersNom(val);
                      const match = availableTiers.find(t => t.nom.toLowerCase() === val.trim().toLowerCase());
                      if (match) {
                        setSelectedTierValue(match.nom);
                      } else if (val.trim()) {
                        setSelectedTierValue('__NEW__');
                      } else {
                        setSelectedTierValue('');
                      }
                    }}
                    onSelectTiers={(tier) => {
                      setTiersNom(tier.nom);
                      setSelectedTierValue(tier.nom);
                      setTiersNIF(tier.nif || '');
                      setTiersNIS(tier.nis || '');
                      setTiersRC(tier.rc || '');
                      setTiersAI(tier.ai || '');
                    }}
                    tiersList={availableTiers}
                    filterRole={activeTab === 'VENTE' ? 'CLIENT' : 'FOURNISSEUR'}
                    darkTheme={true}
                    placeholder={`Tapez la 1ère lettre du ${activeTab === 'VENTE' ? 'client' : 'fournisseur'} (ex: S, E, B...) ou son NIF`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">NIF (Identifiant Fiscal)</label>
                  <input
                    type="text"
                    placeholder="15 chiffres"
                    value={tiersNIF}
                    onChange={(e) => setTiersNIF(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">NIS</label>
                  <input
                    type="text"
                    placeholder="N° Statistique"
                    value={tiersNIS}
                    onChange={(e) => setTiersNIS(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Registre de Commerce (RC)</label>
                  <input
                    type="text"
                    placeholder="Ex: 16/00-098877B15"
                    value={tiersRC}
                    onChange={(e) => setTiersRC(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Article d'Imposition (AI)</label>
                  <input
                    type="text"
                    placeholder="Ex: 16010098765"
                    value={tiersAI}
                    onChange={(e) => setTiersAI(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Purchase Category Selector for ACHAT */}
            {activeTab === 'ACHAT' && (
              <CategorieAchatSelector
                selectedCategorieId={categorieAchat}
                onSelectCategorie={(newCatId) => {
                  setCategorieAchat(newCatId);
                  setItemCategorie(newCatId);
                }}
                onOpenGuide={() => setIsGuideModalOpen(true)}
              />
            )}

            {/* Sales Category Selector for VENTE */}
            {activeTab === 'VENTE' && (
              <div className="bg-zinc-950/60 p-4 rounded-2xl border border-indigo-500/30 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-widest text-indigo-400 flex items-center gap-2">
                      <Tag className="w-4 h-4 text-indigo-400" />
                      Catégorie de Compte SCF — Facture de Vente (Classe 7)
                    </h4>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Sélectionnez le compte produit SCF qui sera crédité pour le montant HT lors de la comptabilisation.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 text-xs font-mono font-bold">
                    Compte {categorieVente} • {getCategorieVente(categorieVente)?.shortTitle || 'Ventes'}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                  <select
                    value={categorieVente}
                    onChange={e => {
                      const code = e.target.value;
                      setCategorieVente(code);
                      setItems(prev => prev.map(it => ({ ...it, categorieVente: code, compteVente: code })));
                    }}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm font-bold text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  >
                    {SCF_CATEGORIES_VENTE.map(cat => (
                      <option key={cat.code} value={cat.code}>
                        [{cat.code}] {cat.title} ({cat.subtitle})
                      </option>
                    ))}
                  </select>
                  <div className="flex flex-wrap gap-1.5">
                    {SCF_CATEGORIES_VENTE.map(cat => (
                      <button
                        key={cat.code}
                        type="button"
                        onClick={() => {
                          setCategorieVente(cat.code);
                          setItems(prev => prev.map(it => ({ ...it, categorieVente: cat.code, compteVente: cat.code })));
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                          categorieVente === cat.code
                            ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                            : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-indigo-500/40'
                        }`}
                      >
                        {cat.code} • {cat.shortTitle}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Line Items Manager */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h4 className="text-xs font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                  Lignes d'Articles / Prestations
                  <span className="text-[10px] bg-primary-500/10 text-primary-400 border border-primary-500/20 px-2 py-0.5 rounded-full font-bold">
                    {items.length} {items.length <= 1 ? 'article' : 'articles'}
                  </span>
                </h4>
                <span className="text-[11px] text-zinc-400 font-medium flex items-center gap-1.5 bg-zinc-900/60 px-2.5 py-1 rounded-lg border border-zinc-800/60">
                  <Pencil className="w-3 h-3 text-primary-400" />
                  Désignation et valeurs modifiables directement
                </span>
              </div>
              
              {/* Ajout Rapide par 1ère lettre ou Référence directe */}
              <ProductQuickAddBar
                catalogue={catalogue}
                mode={activeTab === 'ACHAT' ? 'ACHAT' : 'VENTE'}
                darkTheme={true}
                onCreateNewCatalogArticle={async newArt => {
                  if (onUpdateCatalogue) {
                    const current = propCatalogue && propCatalogue.length > 0 ? propCatalogue : DEFAULT_CATALOGUE_ARTICLES;
                    await onUpdateCatalogue([...current, newArt]);
                  }
                }}
                onSelectProduct={({ article, quantity, unitPrice, tvaRate, compteSCF }) => {
                  const isAchat = activeTab === 'ACHAT';
                  const catInfo = isAchat ? getCategorieAchat(compteSCF || itemCategorie || categorieAchat) : undefined;
                  const newItem: FactureItem = {
                    id: 'it-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
                    description: `[${article.reference}] ${article.designation}`,
                    quantity,
                    unitPrice,
                    tvaRate,
                    categorieAchat: isAchat ? (catInfo?.id || compteSCF || '380') : undefined,
                    compteAchat: isAchat ? (catInfo?.compteNumero || compteSCF || '380') : undefined
                  };
                  setItems(prev => [...prev, newItem]);
                }}
              />

              {/* Item Adder Form */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-3 items-end p-4 bg-zinc-950/40 border border-zinc-850 rounded-2xl">
                <div className={activeTab === 'ACHAT' ? 'sm:col-span-2 md:col-span-4' : 'sm:col-span-2 md:col-span-5'}>
                  <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">
                    Désignation (1ère lettre ou Réf)
                  </label>
                  <ProductLineAutocompleteInput
                    value={itemDesc}
                    catalogue={catalogue}
                    mode={activeTab === 'ACHAT' ? 'ACHAT' : 'VENTE'}
                    darkTheme={true}
                    placeholder={activeTab === 'ACHAT' ? "Tapez 1ère lettre ou Réf (ex: ART-001)..." : "Tapez 1ère lettre ou Réf (ex: ART-001)..."}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold"
                    onChange={val => setItemDesc(val)}
                    onSelectArticle={art => {
                      setItemDesc(`[${art.reference}] ${art.designation}`);
                      setItemPrice(activeTab === 'ACHAT' ? (art.prixAchatHT || art.prixVenteHT) : art.prixVenteHT);
                      setItemTva(art.tvaRate ?? 19);
                      if (activeTab === 'ACHAT' && art.compteAchat) {
                        setItemCategorie(art.compteAchat);
                      }
                    }}
                  />
                </div>
                {activeTab === 'ACHAT' && (
                  <div className="sm:col-span-2 md:col-span-3">
                    <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Compte SCF Ligne</label>
                    <select
                      value={itemCategorie}
                      onChange={(e) => setItemCategorie(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold"
                    >
                      {GROUPES_CATEGORIES_ACHAT.map(grp => (
                        <optgroup key={grp.id} label={grp.titre}>
                          {CATEGORIES_FACTURE_ACHAT.filter(c => c.groupeId === grp.id).map(cat => (
                            <option key={cat.id} value={cat.id}>
                              {cat.compteNumero} - {cat.nom}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                )}
                <div className={activeTab === 'ACHAT' ? 'md:col-span-1' : 'md:col-span-1'}>
                  <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Quantité</label>
                  <input
                    type="number"
                    min="1"
                    value={itemQty}
                    onChange={(e) => setItemQty(parseInt(e.target.value) || 1)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Prix Unit. (DA)</label>
                  <input
                    type="number"
                    min="0"
                    value={itemPrice}
                    onChange={(e) => setItemPrice(parseFloat(e.target.value) || 0)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono"
                  />
                </div>
                <div className={activeTab === 'ACHAT' ? 'md:col-span-1' : 'md:col-span-2'}>
                  <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">TVA (%)</label>
                  <select
                    value={itemTva}
                    onChange={(e) => setItemTva(parseInt(e.target.value))}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold"
                  >
                    <option value="19">19% (Standard)</option>
                    <option value="9">9% (Réduit)</option>
                    <option value="0">0% (Exonéré)</option>
                  </select>
                </div>
                <div className={activeTab === 'ACHAT' ? 'sm:col-span-2 md:col-span-1' : 'sm:col-span-2 md:col-span-2'}>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="w-full bg-primary hover:bg-primary/90 text-white p-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all h-[42px] cursor-pointer shadow-md shadow-primary/10"
                    title="Ajouter la ligne"
                  >
                    <PlusCircle className="w-4.5 h-4.5" />
                    <span>Ajouter</span>
                  </button>
                </div>
              </div>

              {/* Items List (Mobile Friendly Card View for small screens & Full Editable Table for desktop) */}
              <div className="space-y-3">
                {/* Mobile View (Cards) */}
                <div className="block md:hidden space-y-3">
                  {items.length > 0 ? (
                    items.map((it, idx) => {
                      const desc = it.description || (it as any).libelle || "";
                      const qty = it.quantity !== undefined ? it.quantity : ((it as any).quantite !== undefined ? (it as any).quantite : 0);
                      const price = it.unitPrice !== undefined ? it.unitPrice : ((it as any).prixUnitaire !== undefined ? (it as any).prixUnitaire : 0);
                      const tva = it.tvaRate !== undefined ? it.tvaRate : ((it as any).tva !== undefined ? (it as any).tva : 19);
                      const lineTotal = (qty || 0) * (price || 0);

                      return (
                        <div key={it.id || idx} className="bg-zinc-950/60 border border-zinc-850 rounded-2xl p-4 space-y-3 shadow-md">
                          <div className="flex items-center justify-between gap-2 border-b border-zinc-850/60 pb-2.5">
                            <span className="text-[11px] font-black uppercase tracking-wider text-primary-400 bg-primary-500/10 px-2 py-0.5 rounded-lg border border-primary-500/20">
                              Ligne #{idx + 1}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black font-mono text-zinc-100">
                                {lineTotal.toLocaleString()} DA HT
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveItem(it.id)}
                                className="text-red-400 hover:text-red-300 p-1.5 rounded-lg hover:bg-red-500/10 transition-all cursor-pointer"
                                title="Supprimer la ligne"
                              >
                                <Trash className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider mb-1 flex items-center gap-1">
                              <Pencil className="w-3 h-3 text-primary-400" />
                              Désignation (Modifiable)
                            </label>
                            <input
                              type="text"
                              value={desc}
                              onChange={(e) => handleUpdateItem(it.id, { description: e.target.value })}
                              placeholder="Désignation de l'article"
                              className="w-full bg-zinc-900 border border-zinc-800 focus:border-primary-500 rounded-xl px-3 py-2 text-zinc-100 font-bold text-xs focus:outline-none transition-colors"
                            />
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="block text-[10px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider mb-1">
                                Qté
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={qty}
                                onChange={(e) => handleUpdateItem(it.id, { quantity: Math.max(1, parseInt(e.target.value) || 1) })}
                                className="w-full bg-zinc-900 border border-zinc-800 focus:border-primary-500 rounded-xl px-2 py-1.5 text-center font-mono font-bold text-xs text-zinc-100 focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider mb-1">
                                Prix U. (DA)
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={price}
                                onChange={(e) => handleUpdateItem(it.id, { unitPrice: Math.max(0, parseFloat(e.target.value) || 0) })}
                                className="w-full bg-zinc-900 border border-zinc-800 focus:border-primary-500 rounded-xl px-2 py-1.5 text-end font-mono font-bold text-xs text-zinc-100 focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider mb-1">
                                TVA
                              </label>
                              <select
                                value={tva}
                                onChange={(e) => handleUpdateItem(it.id, { tvaRate: parseInt(e.target.value) })}
                                className="w-full bg-zinc-900 border border-zinc-800 focus:border-primary-500 rounded-xl px-1.5 py-1.5 text-center font-mono font-bold text-xs text-zinc-100 focus:outline-none"
                              >
                                <option value="19">19%</option>
                                <option value="9">9%</option>
                                <option value="0">0%</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-6 text-center text-zinc-500 font-bold bg-zinc-950/30 rounded-2xl border border-zinc-850 text-xs">
                      Aucun article saisi. Ajoutez des lignes ci-dessus.
                    </div>
                  )}
                </div>

                {/* Desktop View (Table with inline editable Designation & values) */}
                <div className="hidden md:block border border-zinc-850 rounded-2xl overflow-hidden bg-zinc-950/20">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-start text-xs text-zinc-300 min-w-[650px]">
                      <thead className="bg-zinc-900/60 text-[10px] font-black uppercase text-zinc-400 border-b border-zinc-850 tracking-wider">
                        <tr>
                          <th className="px-4 py-3 text-start min-w-[240px]">Désignation / Article</th>
                          <th className="px-3 py-3 text-center w-24">Quantité</th>
                          <th className="px-3 py-3 text-end w-36">Prix Unitaire</th>
                          <th className="px-3 py-3 text-center w-24">TVA</th>
                          <th className="px-4 py-3 text-end w-36">Montant HT</th>
                          <th className="px-3 py-3 text-end w-16">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/40">
                        {items.length > 0 ? (
                          items.map((it, idx) => {
                            const desc = it.description || (it as any).libelle || "";
                            const qty = it.quantity !== undefined ? it.quantity : ((it as any).quantite !== undefined ? (it as any).quantite : 0);
                            const price = it.unitPrice !== undefined ? it.unitPrice : ((it as any).prixUnitaire !== undefined ? (it as any).prixUnitaire : 0);
                            const tva = it.tvaRate !== undefined ? it.tvaRate : ((it as any).tva !== undefined ? (it as any).tva : 19);
                            return (
                              <tr key={it.id || idx} className="hover:bg-zinc-800/20 transition-colors group">
                                <td className="px-4 py-2.5">
                                  <div className="relative flex items-center">
                                    <ProductLineAutocompleteInput
                                      value={desc}
                                      catalogue={catalogue}
                                      mode={activeTab === 'ACHAT' ? 'ACHAT' : 'VENTE'}
                                      darkTheme={true}
                                      placeholder="Tapez 1ère lettre ou Réf (ex: ART-001)..."
                                      className="w-full bg-zinc-900/60 border border-zinc-800/80 hover:border-zinc-700 focus:border-primary-500 rounded-lg px-2.5 py-1.5 text-zinc-100 font-bold text-xs focus:outline-none transition-all"
                                      onChange={val => handleUpdateItem(it.id, { description: val })}
                                      onSelectArticle={art =>
                                        handleUpdateItem(it.id, {
                                          description: `[${art.reference}] ${art.designation}`,
                                          unitPrice: activeTab === 'ACHAT' ? (art.prixAchatHT || art.prixVenteHT) : art.prixVenteHT,
                                          tvaRate: art.tvaRate ?? 19
                                        })
                                      }
                                    />
                                    <Pencil className="w-3 h-3 text-zinc-600 group-hover:text-zinc-400 absolute end-2.5 pointer-events-none transition-colors" />
                                  </div>
                                </td>
                                <td className="px-3 py-2.5 text-center">
                                  <input
                                    type="number"
                                    min="1"
                                    value={qty}
                                    onChange={(e) => handleUpdateItem(it.id, { quantity: Math.max(1, parseInt(e.target.value) || 1) })}
                                    className="w-16 bg-zinc-900/60 border border-zinc-800/80 hover:border-zinc-700 focus:border-primary-500 rounded-lg px-2 py-1.5 text-center font-mono font-bold text-xs text-zinc-100 focus:outline-none transition-all mx-auto"
                                  />
                                </td>
                                <td className="px-3 py-2.5 text-end">
                                  <div className="flex items-center justify-end gap-1">
                                    <input
                                      type="number"
                                      min="0"
                                      value={price}
                                      onChange={(e) => handleUpdateItem(it.id, { unitPrice: Math.max(0, parseFloat(e.target.value) || 0) })}
                                      className="w-24 bg-zinc-900/60 border border-zinc-800/80 hover:border-zinc-700 focus:border-primary-500 rounded-lg px-2 py-1.5 text-end font-mono font-bold text-xs text-zinc-100 focus:outline-none transition-all"
                                    />
                                    <span className="text-[10px] text-zinc-500 font-bold font-mono">DA</span>
                                  </div>
                                </td>
                                <td className="px-3 py-2.5 text-center">
                                  <select
                                    value={tva}
                                    onChange={(e) => handleUpdateItem(it.id, { tvaRate: parseInt(e.target.value) })}
                                    className="bg-zinc-900/60 border border-zinc-800/80 hover:border-zinc-700 focus:border-primary-500 rounded-lg px-2 py-1.5 text-center font-mono font-bold text-xs text-zinc-200 focus:outline-none transition-all"
                                  >
                                    <option value="19">19%</option>
                                    <option value="9">9%</option>
                                    <option value="0">0%</option>
                                  </select>
                                </td>
                                <td className="px-4 py-2.5 text-end font-mono font-bold text-primary-400">
                                  {((qty || 0) * (price || 0))?.toLocaleString()} DA
                                </td>
                                <td className="px-3 py-2.5 text-end">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveItem(it.id)}
                                    className="text-zinc-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-zinc-800/60 transition-all cursor-pointer"
                                    title="Supprimer la ligne"
                                  >
                                    <Trash className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td colSpan={6} className="px-4 py-8 text-center text-zinc-500 font-bold">
                              Aucun article saisi. Ajoutez des lignes ci-dessus.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* Calculations & Totals Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-5 border-t border-zinc-800/60">
              <div className="text-[11px] text-zinc-500 space-y-2.5 font-medium leading-relaxed">
                <h5 className="font-black uppercase tracking-wider text-zinc-400 text-xs">Réglementations & Règles Algériennes</h5>
                <p>
                  <strong className="text-zinc-400 font-bold">Timbre Fiscal (Espèces) :</strong> Conformément au code des impôts algérien, les paiements en espèces sont soumis à un droit de timbre de 1% calculé sur le TTC. Le minimum est fixé à 100 DA et le maximum à 10 000 DA.
                </p>
                <p>
                  <strong className="text-zinc-400 font-bold">Taux de TVA standard :</strong> 19% pour les marchandises et services généraux. 9% pour les produits de première nécessité, services de transport ou de télécommunication agréés.
                </p>
              </div>

              <div className="bg-zinc-950/40 p-5 rounded-2xl border border-zinc-800/80 space-y-3 shadow-inner">
                <div className="flex justify-between text-xs font-bold text-zinc-400">
                  <span>Total HT :</span>
                  <span className="font-mono text-zinc-100 text-sm">{totalHT?.toLocaleString()} DA</span>
                </div>
                <div className="flex justify-between text-xs font-bold text-zinc-400">
                  <span>Montant TVA :</span>
                  <span className="font-mono text-zinc-100 text-sm">{totalTVA?.toLocaleString()} DA</span>
                </div>
                {paymentMethod === 'CASH' && (
                  <div className="flex justify-between text-xs font-black text-warning bg-warning/5 border border-warning/10 p-2 rounded-xl">
                    <span className="flex items-center gap-1">
                      <Percent className="w-3.5 h-3.5" />
                      Timbre fiscal (1% CASH) :
                    </span>
                    <span className="font-mono font-black">+{timbre?.toLocaleString()} DA</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-black text-white pt-2.5 border-t border-zinc-800">
                  <span>Total TTC {paymentMethod === 'CASH' ? 'avec Timbre' : ''} :</span>
                  <span className="font-mono text-base text-success font-black">{(totalTTC)?.toLocaleString()} DA</span>
                </div>
                <div className="pt-2.5 border-t border-zinc-850/80">
                  <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">
                    Arrêté la présente facture à la somme de :
                  </p>
                  <p className="text-xs font-black text-zinc-200 uppercase leading-relaxed">
                    {numberToFrenchWordsDZD(totalTTC || 0)}
                  </p>
                </div>
              </div>
            </div>

            {/* Gestion & Association du Bon de Magasin (Entrée BL / Sortie BS) */}
            <div className="p-4 bg-zinc-950/80 rounded-2xl border border-zinc-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-850">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl border shrink-0 ${
                    activeTab === 'ACHAT'
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                  }`}>
                    <Package className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-white flex items-center gap-2">
                      {activeTab === 'ACHAT'
                        ? "Bon de Magasin Associé (Bon d'Entrée en Stock BL)"
                        : "Bon de Magasin Associé (Bon de Sortie / Déstockage BS)"}
                      {selectedBonId === '__NEW__' && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          Nouveau Bon
                        </span>
                      )}
                      {selectedBonId !== '__NEW__' && selectedBonId !== '__NONE__' && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                          Bon Existant Lié
                        </span>
                      )}
                      {selectedBonId === '__NONE__' && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-zinc-800 text-zinc-400 border border-zinc-700">
                          Aucun Bon
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      {activeTab === 'ACHAT'
                        ? "Sélectionnez un Bon d'Entrée existant ou générez-en un nouveau automatiquement pour justifier la réception des stocks."
                        : "Sélectionnez un Bon de Sortie existant ou générez-en un nouveau automatiquement pour justifier le déstockage client."}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => setSelectedBonId('__NEW__')}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      selectedBonId === '__NEW__'
                        ? 'bg-primary text-black shadow-sm font-black'
                        : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800'
                    }`}
                    title="Générer un nouveau bon automatique"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Nouveau Bon
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedBonId('__NONE__')}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      selectedBonId === '__NONE__'
                        ? 'bg-zinc-700 text-white font-black'
                        : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 border border-zinc-800'
                    }`}
                    title="Ne pas associer de bon de magasin"
                  >
                    <X className="w-3.5 h-3.5" />
                    Aucun
                  </button>
                </div>
              </div>

              {/* Dropdown Selector */}
              <div>
                <label className="block text-[11px] font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                  Sélectionner ou Créer le Bon de Magasin :
                </label>
                <div className="relative">
                  <select
                    value={selectedBonId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedBonId(val);
                      if (val !== '__NEW__' && val !== '__NONE__') {
                        const b = (bonsMagasin || []).find(item => item.id === val);
                        if (b) {
                          setBonDepotNom(b.depotNom || 'Magasin Central');
                          setBonMagasinier(b.magasinier || '');
                        }
                      }
                    }}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-primary-500 appearance-none font-medium cursor-pointer"
                  >
                    <option value="__NEW__">
                      ➕ + Générer un nouveau Bon {activeTab === 'ACHAT' ? "d'Entrée d'Achat (BL)" : "de Sortie de Vente (BS)"}
                    </option>
                    <option value="__NONE__">
                      ❌ Ne pas associer de Bon de Magasin (Facture de prestation / sans mouvement de stock)
                    </option>

                    {/* Matching tier's existing available bons */}
                    {(() => {
                      const currentTiersLower = tiersNom.trim().toLowerCase();
                      const matchingBons = availableBons.filter(b => currentTiersLower && b.tiersNom?.trim().toLowerCase() === currentTiersLower);
                      const otherBons = availableBons.filter(b => !currentTiersLower || b.tiersNom?.trim().toLowerCase() !== currentTiersLower);

                      return (
                        <>
                          {matchingBons.length > 0 && (
                            <optgroup label={`Bons de magasin correspondant à "${tiersNom.trim()}" (${matchingBons.length})`}>
                              {matchingBons.map(b => (
                                <option key={b.id} value={b.id}>
                                  🔗 {b.numero} • {b.date} • {Number(b.totalHT || 0).toLocaleString('fr-DZ')} DA ({b.items?.length || 0} art.) - {b.depotNom || 'Magasin Central'}
                                </option>
                              ))}
                            </optgroup>
                          )}
                          {otherBons.length > 0 && (
                            <optgroup label={`Autres bons de magasin disponibles (${otherBons.length})`}>
                              {otherBons.map(b => (
                                <option key={b.id} value={b.id}>
                                  📦 {b.numero} • {b.tiersNom} • {b.date} • {Number(b.totalHT || 0).toLocaleString('fr-DZ')} DA
                                </option>
                              ))}
                            </optgroup>
                          )}
                        </>
                      );
                    })()}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400">
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Case 1: Mode Nouveau Bon */}
              {selectedBonId === '__NEW__' && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-500/5 border border-emerald-500/15 text-[11px] text-emerald-400">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>
                      À l'enregistrement de cette facture, un nouveau <strong>{activeTab === 'ACHAT' ? "Bon d'Entrée BL" : "Bon de Sortie BS"}</strong> sera automatiquement généré avec les articles, quantités et montants saisis ci-dessus.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">
                        Dépôt / Magasin de Stockage
                      </label>
                      <input
                        type="text"
                        value={bonDepotNom}
                        onChange={(e) => setBonDepotNom(e.target.value)}
                        placeholder="Ex: Magasin Central, Entrepôt Alger"
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">
                        Magasinier / Responsable Stock (Optionnel)
                      </label>
                      <input
                        type="text"
                        value={bonMagasinier}
                        onChange={(e) => setBonMagasinier(e.target.value)}
                        placeholder="Ex: Responsable Magasin"
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-primary-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Case 2: Mode Bon Existant Sélectionné */}
              {selectedBonId !== '__NEW__' && selectedBonId !== '__NONE__' && (() => {
                const linkedBon = (bonsMagasin || []).find(b => b.id === selectedBonId);
                if (!linkedBon) return null;
                return (
                  <div className="p-3.5 rounded-xl bg-blue-500/5 border border-blue-500/20 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center font-bold text-xs">
                          {linkedBon.type === 'BL_ACHAT' ? 'BL' : 'BS'}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-2">
                            <span>{linkedBon.numero}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono">
                              Date : {linkedBon.date}
                            </span>
                          </div>
                          <div className="text-[11px] text-zinc-400">
                            Tiers : <span className="text-zinc-200 font-medium">{linkedBon.tiersNom}</span> • Dépôt : <span className="text-zinc-200">{linkedBon.depotNom || 'Magasin Central'}</span> • Total HT : <span className="font-mono text-zinc-200 font-bold">{Number(linkedBon.totalHT || 0).toLocaleString('fr-DZ')} DA</span> ({linkedBon.items?.length || 0} article(s))
                          </div>
                        </div>
                      </div>

                      {linkedBon.items && linkedBon.items.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleImportItemsFromBon(linkedBon.id)}
                          className="px-3 py-1.5 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-blue-300 hover:text-white text-xs font-bold transition-all flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                          title="Recopier les articles et prix du bon dans la facture"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Importer les articles du bon ({linkedBon.items.length})
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Case 3: Mode Aucun Bon */}
              {selectedBonId === '__NONE__' && (
                <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 text-[11px] text-zinc-400 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-zinc-500 shrink-0" />
                  <span>
                    Cette facture sera enregistrée sans aucun Bon de Magasin (recommandé pour les prestations de services, honoraires, frais généraux ou transactions sans impact direct de stockage physique).
                  </span>
                </div>
              )}
            </div>

            {/* Form actions */}
            <div className="flex justify-end gap-3 pt-5 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => { setIsFormOpen(false); setSelectedFacture(null); if (onClearViewFactureId) onClearViewFactureId(); }}
                className="px-5 py-2.5 bg-zinc-850 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className={`px-5 py-2.5 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer ${
                  isSubmitting 
                    ? 'bg-success/50 cursor-not-allowed opacity-80 shadow-none' 
                    : 'bg-success hover:bg-success/90 shadow-success/15'
                }`}
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Enregistrement...
                  </>
                ) : (
                  'Enregistrer la Facture'
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Invoice Detail Visualizer */}
      {selectedFacture && !isFormOpen && (
        <div className="bg-zinc-900/50 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 p-6 space-y-6 relative print:border-none print:shadow-none animate-scale-in">
          <button
            onClick={() => { setSelectedFacture(null); if (onClearViewFactureId) onClearViewFactureId(); }}
            className="absolute end-4 top-4 text-zinc-500 hover:text-white p-1.5 hover:bg-zinc-800 rounded-lg transition-all cursor-pointer print:hidden"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col sm:flex-row justify-between border-b border-zinc-800/60 pb-5">
            <div>
              <div className="text-[10px] font-black text-primary uppercase tracking-widest mb-1.5">Facture de {selectedFacture.type === 'VENTE' ? 'Vente' : 'Achat'}</div>
              <h3 className="text-xl font-black text-[#007A3D] dark:text-[#007A3D] font-mono">{selectedFacture.numero}</h3>
              <p className="text-xs text-zinc-500 font-bold mt-1">Date d'émission : {selectedFacture.date}</p>
            </div>
            <div className="mt-4 sm:mt-0 text-start sm:text-end text-xs space-y-2">
              <div className="font-bold text-zinc-400 text-[10px] uppercase tracking-wider">Mode de règlement :</div>
              <div className="bg-zinc-950 border border-zinc-800 text-zinc-300 px-3 py-1.5 rounded-lg inline-block font-mono font-black text-xs">
                {selectedFacture.paymentMethod === 'CASH' ? 'CASH (ESPÈCES)' : selectedFacture.paymentMethod === 'BANK' ? 'BANQUE' : 'CRÉDIT'}
              </div>
              <div className="pt-1">
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide border ${
                  selectedFacture.isAccounted ? 'bg-success-500/10 text-success border-success-500/20' : 'bg-warning/10 text-warning border-warning/20'
                }`}>
                  {selectedFacture.isAccounted ? 'Comptabilisé SCF' : 'Brouillon'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-zinc-950/40 p-5 rounded-2xl border border-zinc-850 text-sm">
            <div>
              <h4 className="text-[10px] font-black uppercase tracking-wider text-zinc-500 mb-2">Tiers ({selectedFacture.type === 'VENTE' ? 'Acheteur' : 'Vendeur'})</h4>
              <div className="font-extrabold text-zinc-100 text-base mb-2">{selectedFacture.tiersNom}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-zinc-400 font-mono">
                {selectedFacture.tiersNIF && <div><span className="font-bold text-zinc-600 uppercase tracking-wider text-[9px] me-1">NIF:</span>{selectedFacture.tiersNIF}</div>}
                {selectedFacture.tiersNIS && <div><span className="font-bold text-zinc-600 uppercase tracking-wider text-[9px] me-1">NIS:</span>{selectedFacture.tiersNIS}</div>}
                {selectedFacture.tiersRC && <div><span className="font-bold text-zinc-600 uppercase tracking-wider text-[9px] me-1">RC:</span>{selectedFacture.tiersRC}</div>}
                {selectedFacture.tiersAI && <div><span className="font-bold text-zinc-600 uppercase tracking-wider text-[9px] me-1">AI:</span>{selectedFacture.tiersAI}</div>}
              </div>
            </div>
            <div className="space-y-1.5 text-start md:text-end flex flex-col justify-end">
              <div className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mb-1">Calcul du timbre fiscal d'Algérie</div>
              <div className="text-xs text-zinc-400 font-bold">
                HT: <span className="font-mono font-medium text-zinc-200">{(selectedFacture.totalHT || 0)?.toLocaleString()} DA</span>
              </div>
              <div className="text-xs text-zinc-400 font-bold">
                TVA: <span className="font-mono font-medium text-zinc-200">{(selectedFacture.totalTVA || 0)?.toLocaleString()} DA</span>
              </div>
              {selectedFacture.timbre > 0 && (
                <div className="text-xs text-warning font-bold">
                  Timbre (1%): <span className="font-mono">+{(selectedFacture.timbre || 0)?.toLocaleString()} DA</span>
                </div>
              )}
              <div className="text-base font-black text-white pt-1.5 border-t border-zinc-850/60 mt-1">
                Net à payer: <span className="font-mono text-success">{((selectedFacture.totalTTC) || 0)?.toLocaleString()} DA</span>
              </div>
            </div>
          </div>

          {/* Purchase Category SCF Details in visualizer */}
          {selectedFacture.type === 'ACHAT' && (() => {
            const cat = getCategorieAchat(selectedFacture.categorieAchat || selectedFacture.compteAchat || '380');
            if (!cat) return null;
            return (
              <div className="bg-zinc-950/60 p-4 rounded-2xl border border-zinc-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-lg font-mono text-xs font-black ${cat.badgeBg} ${cat.badgeText} border ${cat.badgeBorder}`}>
                      Compte {cat.compteNumero}
                    </span>
                    <span className="text-xs font-bold text-zinc-100">{cat.nom}</span>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 bg-zinc-900 px-2.5 py-1 rounded-lg border border-zinc-850">
                    {cat.groupeTitre}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed font-medium">{cat.description}</p>
                <div className="text-[11px] text-zinc-400 font-mono flex flex-wrap gap-4 pt-1 border-t border-zinc-850/60">
                  <span>Débit principal: <strong className="text-zinc-200">{cat.compteNumero}</strong> ({cat.nom})</span>
                  <span>TVA déductible: <strong className="text-zinc-200">{cat.compteTva}</strong> ({cat.compteTvaNom})</span>
                  <span>Fournisseur: <strong className="text-zinc-200">{cat.compteContrepartie}</strong> ({cat.compteContrepartieNom})</span>
                </div>
              </div>
            );
          })()}

          {/* Invoice detail items on mobile (cards) and desktop (table) */}
          <div className="block md:hidden space-y-2">
            <div className="text-[10px] font-black uppercase tracking-wider text-zinc-500 mb-1">Articles & Prestations</div>
            {selectedFacture.items.map((it, i) => {
              const desc = it.description || (it as any).libelle || "Article sans nom";
              const qty = it.quantity !== undefined ? it.quantity : ((it as any).quantite !== undefined ? (it as any).quantite : 0);
              const price = it.unitPrice !== undefined ? it.unitPrice : ((it as any).prixUnitaire !== undefined ? (it as any).prixUnitaire : 0);
              const tva = it.tvaRate !== undefined ? it.tvaRate : ((it as any).tva !== undefined ? (it as any).tva : 19);
              return (
                <div key={it.id || i} className="p-3 bg-zinc-950/60 border border-zinc-850 rounded-xl space-y-1.5 text-xs">
                  <div className="flex justify-between items-start">
                    <span className="font-bold text-zinc-100">{desc}</span>
                    <span className="font-mono font-bold text-primary-400">{((qty || 0) * (price || 0))?.toLocaleString()} DA HT</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-zinc-400 font-mono">
                    <span>{qty} × {(price || 0)?.toLocaleString()} DA</span>
                    <span className="bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800 text-[10px]">TVA {tva}%</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block border border-zinc-850 rounded-2xl overflow-hidden bg-zinc-950/20">
            <table className="w-full text-start text-xs">
              <thead className="bg-zinc-900/50 text-[10px] font-black uppercase tracking-wider text-zinc-400 border-b border-zinc-850">
                <tr>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3 text-center">Quantité</th>
                  <th className="px-4 py-3 text-end">Prix Unitaire</th>
                  <th className="px-4 py-3 text-center">Taux TVA</th>
                  <th className="px-4 py-3 text-end">Montant HT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/40 text-zinc-300">
                {selectedFacture.items.map((it, i) => {
                  const desc = it.description || (it as any).libelle || "Article sans nom";
                  const qty = it.quantity !== undefined ? it.quantity : ((it as any).quantite !== undefined ? (it as any).quantite : 0);
                  const price = it.unitPrice !== undefined ? it.unitPrice : ((it as any).prixUnitaire !== undefined ? (it as any).prixUnitaire : 0);
                  const tva = it.tvaRate !== undefined ? it.tvaRate : ((it as any).tva !== undefined ? (it as any).tva : 19);
                  return (
                    <tr key={it.id || i} className="hover:bg-zinc-800/20 transition-all">
                      <td className="px-4 py-3 text-zinc-100 font-bold">{desc}</td>
                      <td className="px-4 py-3 text-center font-mono font-semibold">{qty}</td>
                      <td className="px-4 py-3 text-end font-mono">{(price || 0)?.toLocaleString()} DA</td>
                      <td className="px-4 py-3 text-center font-mono text-zinc-400">{tva}%</td>
                      <td className="px-4 py-3 text-end font-mono font-bold text-zinc-100">
                        {((qty || 0) * (price || 0))?.toLocaleString()} DA
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-850">
            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">
              Arrêté la présente facture à la somme de :
            </p>
            <p className="text-xs sm:text-sm font-black text-zinc-100 uppercase leading-relaxed">
              {numberToFrenchWordsDZD(selectedFacture.totalTTC || 0)}
            </p>
          </div>

          <div className="flex justify-between items-center pt-4 border-t border-zinc-800/60 print:hidden">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleEditClick(selectedFacture)}
                className="px-4 py-2 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
                Éditer
              </button>
              <button
                onClick={() => setPrintPreviewData({ facture: selectedFacture, autoPrint: true })}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
                title="Imprimer uniquement la facture"
              >
                <Printer className="w-4 h-4" />
                Imprimer
              </button>
              <button
                onClick={() => downloadFactureAsPDF(selectedFacture, enterprise)}
                className="px-4 py-2 bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/40 text-indigo-300 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
                title="Télécharger la facture en PDF"
              >
                <Download className="w-4 h-4" />
                Télécharger PDF
              </button>

              {(() => {
                const linkedBon = (bonsMagasin || []).find(b => 
                  (selectedFacture.bonMagasinId && b.id === selectedFacture.bonMagasinId) || 
                  (selectedFacture.bonMagasinNumero && b.numero === selectedFacture.bonMagasinNumero) ||
                  b.factureId === selectedFacture.id
                );
                const bonNum = selectedFacture.bonMagasinNumero || linkedBon?.numero;
                const targetBonId = linkedBon?.id || selectedFacture.bonMagasinId;

                if (bonNum && targetBonId) {
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        if (onSelectBonMagasin) {
                          onSelectBonMagasin(targetBonId);
                        } else {
                          setViewBonId(targetBonId);
                          setActiveTab(selectedFacture.type === 'ACHAT' ? 'BL_ACHAT' : 'BS_VENTE');
                        }
                      }}
                      className="px-4 py-2 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 text-purple-400 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer hover:scale-105"
                      title="Ouvrir le Bon de Magasin dans le tableau de bord"
                    >
                      <Package className="w-4 h-4" />
                      <span>{selectedFacture.type === 'ACHAT' ? 'BL' : 'BS'} : {bonNum}</span>
                    </button>
                  );
                }

                return (
                  <button
                    type="button"
                    onClick={async () => {
                      if (onGenerateBonFromFacture) {
                        setGeneratingBonForFactureId(selectedFacture.id);
                        try {
                          await onGenerateBonFromFacture(selectedFacture.id);
                          setSuccessMsg(`Bon de magasin généré avec succès !`);
                          setTimeout(() => setSuccessMsg(''), 3000);
                        } finally {
                          setGeneratingBonForFactureId(null);
                        }
                      }
                    }}
                    disabled={generatingBonForFactureId === selectedFacture.id}
                    className="px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
                    title={selectedFacture.type === 'ACHAT' ? "Créer le Bon de Livraison d'Entrée" : "Créer le Bon de Sortie Déstockage"}
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>{generatingBonForFactureId === selectedFacture.id ? 'Génération...' : (selectedFacture.type === 'ACHAT' ? 'Générer Bon de Livraison (BL)' : 'Générer Bon de Sortie (BS)')}</span>
                  </button>
                );
              })()}

              <button
                onClick={() => handleDelete(selectedFacture.id)}
                className="px-4 py-2 bg-danger/10 hover:bg-danger/20 border border-danger/20 text-danger rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Supprimer
              </button>
            </div>
            
            {!selectedFacture.isAccounted ? (
              <button
                onClick={() => handleComptabiliser(selectedFacture.id)}
                disabled={!!isProcessingComptabiliser}
                className={`px-5 py-2 bg-warning text-zinc-950 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-warning/10 transition-all cursor-pointer hover:bg-warning/90 ${
                  isProcessingComptabiliser 
                    ? 'opacity-80 cursor-not-allowed shadow-none' 
                    : ''
                }`}
              >
                {isProcessingComptabiliser === selectedFacture.id ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-zinc-950" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Comptabilisation...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Comptabiliser en Écritures SCF
                  </>
                )}
              </button>
            ) : (
              <div className="flex flex-col items-end gap-1.5">
                <span className="text-success text-xs font-black uppercase tracking-wide flex items-center gap-1.5 bg-success-500/10 px-3 py-2 rounded-xl border border-success-500/20 shadow-md">
                  <Check className="w-4 h-4" />
                  Comptabilisée {selectedFacture.type === 'VENTE' ? 'VENTE' : 'ACHAT'}
                </span>
                {selectedFacture.paymentMethod !== 'CREDIT' && (
                  <span className="text-primary text-[10px] font-black uppercase tracking-wide flex items-center gap-1.5 bg-primary/10 px-3 py-1.5 rounded-lg border border-primary/20 shadow-sm">
                    <Check className="w-3.5 h-3.5" />
                    {selectedFacture.type === 'VENTE' ? 'Encaissement Auto généré' : 'Décaissement Auto généré'} ({selectedFacture.paymentMethod === 'CASH' ? 'Caisse 53' : 'Banque 512'})
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Invoices List (Mobile Cards & Desktop Table) */}
      <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-xl overflow-hidden">
        <div className="px-6 py-4.5 border-b border-zinc-800/80 flex items-center justify-between bg-zinc-900/20">
          <h3 className="font-black text-[#007A3D] dark:text-[#007A3D] text-xs uppercase tracking-widest flex items-center gap-2">
            Registre des Factures de {activeTab === 'VENTE' ? 'Vente' : 'Achat'} ({filteredFactures.length})
          </h3>
        </div>

        {/* Mobile View (Cards) */}
        <div className="block md:hidden divide-y divide-zinc-800/60">
          {filteredFactures.length > 0 ? (
            filteredFactures.map((facture) => (
              <div key={facture.id} className="p-4 space-y-3 hover:bg-zinc-900/30 transition-colors">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-mono font-black text-zinc-100 text-sm block">{facture.numero}</span>
                    <span className="text-zinc-500 font-medium text-[11px]">{facture.date}</span>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wide border ${
                      facture.isAccounted ? 'bg-success-500/10 text-success border-success-500/20' : 'bg-warning/10 text-warning border-warning/20'
                    }`}>
                      {facture.isAccounted ? 'Comptabilisé' : 'Brouillon'}
                    </span>
                    {facture.isAccounted && facture.paymentMethod !== 'CREDIT' && (
                      <span className="text-[8px] bg-primary/10 text-primary font-black uppercase tracking-wider px-2 py-0.5 rounded-md border border-primary/20">
                        {facture.type === 'VENTE' ? 'Encaissé auto' : 'Décaissé auto'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-xs font-bold text-zinc-200">
                  <span className="text-zinc-500 text-[10px] uppercase font-bold block">Tiers / Client</span>
                  {facture.tiersNom}
                </div>

                {facture.type === 'ACHAT' && (() => {
                  const cat = getCategorieAchat(facture.categorieAchat || facture.compteAchat || '380');
                  if (!cat) return null;
                  return (
                    <div className="flex items-center gap-1.5">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold border ${cat.badgeBg} ${cat.badgeText} ${cat.badgeBorder}`}>
                        <Tag className="w-3 h-3" />
                        <span>Compte {cat.compteNumero} - {cat.nom}</span>
                      </span>
                    </div>
                  );
                })()}

                {/* Linked Bon Magasin (BL / BS) */}
                <div className="flex items-center justify-between bg-zinc-950/50 p-2.5 rounded-xl border border-zinc-850 text-xs">
                  <span className="text-zinc-500 font-bold text-[10px] uppercase">
                    {facture.type === 'ACHAT' ? "Bon de Livraison (BL)" : "Bon de Sortie (BS)"} :
                  </span>
                  {facture.bonMagasinNumero ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (onSelectBonMagasin && facture.bonMagasinId) {
                          onSelectBonMagasin(facture.bonMagasinId);
                        } else {
                          setViewBonId(facture.bonMagasinId || null);
                          setActiveTab(facture.type === 'ACHAT' ? 'BL_ACHAT' : 'BS_VENTE');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20 hover:bg-purple-500/20 transition-colors cursor-pointer"
                    >
                      <Package className="w-3.5 h-3.5" />
                      <span>{facture.bonMagasinNumero}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        if (onGenerateBonFromFacture) {
                          setGeneratingBonForFactureId(facture.id);
                          try {
                            await onGenerateBonFromFacture(facture.id);
                            setSuccessMsg(`Bon généré avec succès !`);
                            setTimeout(() => setSuccessMsg(''), 3000);
                          } finally {
                            setGeneratingBonForFactureId(null);
                          }
                        }
                      }}
                      disabled={generatingBonForFactureId === facture.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 cursor-pointer disabled:opacity-60 transition-colors"
                    >
                      <PlusCircle className="w-3 h-3" />
                      <span>{generatingBonForFactureId === facture.id ? 'Génération...' : (facture.type === 'ACHAT' ? '+ Générer BL' : '+ Générer BS')}</span>
                    </button>
                  )}
                </div>

                <div className="flex justify-between items-center bg-zinc-950/60 p-3 rounded-xl border border-zinc-850">
                  <div>
                    <span className="text-zinc-500 text-[10px] uppercase font-bold block">Total TTC</span>
                    <span className={`font-mono font-black text-sm ${
                      facture.type === 'VENTE' 
                        ? 'text-emerald-500 dark:text-emerald-400' 
                        : 'text-orange-500 dark:text-orange-400'
                    }`}>
                      {(facture.totalTTC || 0)?.toLocaleString()} DA
                    </span>
                  </div>
                  <span className="inline-flex items-center rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1 text-[10px] font-black text-zinc-300 font-mono uppercase">
                    {facture.paymentMethod}
                  </span>
                </div>

                <div className="flex flex-wrap justify-end gap-2 pt-1 border-t border-zinc-850/60">
                  <button
                    onClick={() => { setSelectedFacture(facture); setIsFormOpen(false); }}
                    className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Voir
                  </button>
                  <button
                    onClick={() => handleEditClick(facture)}
                    className="px-3 py-1.5 bg-primary-500/10 hover:bg-primary-500/20 text-primary-400 border border-primary-500/20 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Éditer
                  </button>
                  <button
                    onClick={() => setPrintPreviewData({ facture, autoPrint: true })}
                    className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    title="Imprimer uniquement la facture"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Imprimer
                  </button>
                  <button
                    onClick={() => downloadFactureAsPDF(facture, enterprise)}
                    className="px-3 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    title="Télécharger la facture en PDF"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PDF
                  </button>
                  {!facture.isAccounted && (
                    <button
                      onClick={() => handleComptabiliser(facture.id)}
                      disabled={isProcessingComptabiliser === facture.id}
                      className="px-3 py-1.5 bg-warning/10 hover:bg-warning/20 text-warning border border-warning/20 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      SCF
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(facture.id)}
                    className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg cursor-pointer transition-colors"
                    title="Supprimer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-zinc-500 font-bold text-xs">
              Aucune facture enregistrée dans cette catégorie.
            </div>
          )}
        </div>

        {/* Desktop View (Table) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse text-start text-xs text-zinc-300">
            <thead className="bg-zinc-900/50 text-[10px] font-black uppercase tracking-widest text-zinc-400 border-b border-zinc-800/80">
              <tr>
                <th scope="col" className="px-6 py-4">N° Facture</th>
                <th scope="col" className="px-6 py-4">Date</th>
                <th scope="col" className="px-6 py-4">Tiers / Partenaire</th>
                {activeTab === 'ACHAT' && (
                  <th scope="col" className="px-6 py-4">Catégorie SCF</th>
                )}
                <th scope="col" className="px-6 py-4 text-end">Total HT</th>
                <th scope="col" className="px-6 py-4 text-end">Total TTC</th>
                <th scope="col" className="px-6 py-4 text-center">Règlement</th>
                <th scope="col" className="px-6 py-4 text-center">Statut</th>
                <th scope="col" className="px-6 py-4 text-center">Bon Magasin</th>
                <th scope="col" className="px-6 py-4 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/40">
              {filteredFactures.length > 0 ? (
                filteredFactures.map((facture) => (
                  <tr key={facture.id} className="hover:bg-zinc-800/30 transition-all border-b border-zinc-800/40 text-zinc-300">
                    <td className="px-6 py-4 font-mono text-zinc-100 font-bold">{facture.numero}</td>
                    <td className="px-6 py-4 text-zinc-400 font-medium">{facture.date}</td>
                    <td className="px-6 py-4 font-extrabold text-zinc-200">{facture.tiersNom}</td>
                    {activeTab === 'ACHAT' && (
                      <td className="px-6 py-4">
                        {(() => {
                          const cat = getCategorieAchat(facture.categorieAchat || facture.compteAchat || '380');
                          if (!cat) return <span className="font-mono text-zinc-500 text-xs">Compte 380</span>;
                          return (
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold border ${cat.badgeBg} ${cat.badgeText} ${cat.badgeBorder}`}>
                              <Tag className="w-3 h-3" />
                              <span>Compte {cat.compteNumero}</span>
                              <span className="hidden xl:inline font-sans text-[11px] font-medium text-zinc-300 truncate max-w-[130px]">
                                - {cat.nom}
                              </span>
                            </span>
                          );
                        })()}
                      </td>
                    )}
                    <td className="px-6 py-4 text-end font-mono text-zinc-300">{(facture.totalHT || 0)?.toLocaleString()} DA</td>
                    <td className={`px-6 py-4 text-end font-mono font-black ${
                      facture.type === 'VENTE' 
                        ? 'text-emerald-500 dark:text-emerald-400' 
                        : 'text-orange-500 dark:text-orange-400'
                    }`}>
                      {(facture.totalTTC || 0)?.toLocaleString()} DA
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-zinc-850 border border-zinc-800 px-2.5 py-1 text-[10px] font-black text-zinc-300 font-mono uppercase tracking-wide">
                        {facture.paymentMethod}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-black uppercase tracking-wide border ${
                          facture.isAccounted ? 'bg-success-500/10 text-success border-success-500/20' : 'bg-warning/10 text-warning border-warning/20'
                        }`}>
                          {facture.isAccounted ? 'Comptabilisé' : 'Brouillon'}
                        </span>
                        {facture.isAccounted && facture.paymentMethod !== 'CREDIT' && (
                          <span className="inline-flex items-center gap-0.5 text-[8px] bg-primary/10 text-primary font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border border-primary/20">
                            {facture.type === 'VENTE' ? 'Encaissé auto' : 'Décaissé auto'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {(() => {
                        const linkedBon = (bonsMagasin || []).find(b => 
                          (facture.bonMagasinId && b.id === facture.bonMagasinId) || 
                          (facture.bonMagasinNumero && b.numero === facture.bonMagasinNumero) ||
                          b.factureId === facture.id
                        );
                        const bonNum = facture.bonMagasinNumero || linkedBon?.numero;
                        const targetBonId = linkedBon?.id || facture.bonMagasinId;

                        if (bonNum && targetBonId) {
                          return (
                            <button
                              type="button"
                              onClick={() => {
                                if (onSelectBonMagasin) {
                                  onSelectBonMagasin(targetBonId);
                                } else {
                                  setViewBonId(targetBonId);
                                  setActiveTab(facture.type === 'ACHAT' ? 'BL_ACHAT' : 'BS_VENTE');
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20 hover:bg-purple-500/20 hover:scale-105 transition-all cursor-pointer"
                              title={`Accéder au ${facture.type === 'ACHAT' ? "Bon d'Entrée" : "Bon de Sortie"} ${bonNum} dans le tableau de bord des bons de magasin`}
                            >
                              <Package className="w-3.5 h-3.5" />
                              <span>{bonNum}</span>
                            </button>
                          );
                        }

                        return (
                          <button
                            type="button"
                            onClick={async () => {
                              if (onGenerateBonFromFacture) {
                                setGeneratingBonForFactureId(facture.id);
                                try {
                                  await onGenerateBonFromFacture(facture.id);
                                  setSuccessMsg(`Bon généré avec succès pour la facture ${facture.numero} !`);
                                  setTimeout(() => setSuccessMsg(''), 3000);
                                } finally {
                                  setGeneratingBonForFactureId(null);
                                }
                              }
                            }}
                            disabled={generatingBonForFactureId === facture.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-zinc-850 hover:bg-zinc-800 text-zinc-300 border border-zinc-750 hover:text-white transition-colors cursor-pointer disabled:opacity-60"
                            title={facture.type === 'ACHAT' ? "Générer le Bon de Livraison (BL d'Entrée en Stock)" : "Générer le Bon de Sortie (BS de Vente Déstockage)"}
                          >
                            <PlusCircle className="w-3 h-3 text-emerald-400" />
                            <span>{generatingBonForFactureId === facture.id ? '...' : (facture.type === 'ACHAT' ? '+ BL' : '+ BS')}</span>
                          </button>
                        );
                      })()}
                    </td>
                    <td className="px-6 py-4 text-end">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => {
                            setSelectedFacture(facture);
                            setIsFormOpen(false);
                            setPrintPreviewData({ facture, autoPrint: false });
                          }}
                          className="px-2 py-1.5 hover:text-primary hover:bg-zinc-800 rounded-lg transition-colors text-zinc-300 flex items-center gap-1 cursor-pointer text-[11px] font-bold"
                          title="Aperçu officiel de la facture"
                        >
                          <Eye className="w-4 h-4" />
                          <span className="hidden xl:inline">Voir</span>
                        </button>
                        <button
                          onClick={() => handleEditClick(facture)}
                          className="px-2 py-1.5 hover:text-amber-400 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-300 flex items-center gap-1 cursor-pointer text-[11px] font-bold"
                          title="Éditer la facture"
                        >
                          <Pencil className="w-4 h-4" />
                          <span className="hidden xl:inline">Éditer</span>
                        </button>
                        <button
                          onClick={() => setPrintPreviewData({ facture, autoPrint: true })}
                          className="px-2 py-1.5 hover:text-emerald-400 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-300 flex items-center gap-1 cursor-pointer text-[11px] font-bold"
                          title="Imprimer uniquement la facture"
                        >
                          <Printer className="w-4 h-4" />
                          <span className="hidden xl:inline">Imprimer</span>
                        </button>
                        <button
                          onClick={() => downloadFactureAsPDF(facture, enterprise)}
                          className="px-2 py-1.5 hover:text-indigo-400 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-300 flex items-center gap-1 cursor-pointer text-[11px] font-bold"
                          title="Télécharger la facture en PDF"
                        >
                          <Download className="w-4 h-4" />
                          <span className="hidden xl:inline">PDF</span>
                        </button>
                        {!facture.isAccounted && (
                          <button
                            onClick={() => handleComptabiliser(facture.id)}
                            disabled={isProcessingComptabiliser === facture.id}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isProcessingComptabiliser === facture.id 
                                ? 'text-warning cursor-not-allowed opacity-60' 
                                : 'text-warning hover:bg-zinc-800'
                            }`}
                            title="Comptabiliser automatiquement"
                          >
                            {isProcessingComptabiliser === facture.id ? (
                              <svg className="animate-spin h-4.5 w-4.5 text-warning" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                              </svg>
                            ) : (
                              <CheckCircle className="w-4.5 h-4.5" />
                            )}
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(facture.id)}
                          className="p-1.5 hover:text-danger hover:bg-zinc-800 rounded-lg transition-colors text-zinc-500 cursor-pointer"
                          title="Supprimer la facture"
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={activeTab === 'ACHAT' ? 10 : 9} className="px-6 py-12 text-center text-zinc-500 font-bold">
                    Aucune facture enregistrée dans cette catégorie.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      </>
      )}

      {confirmState.isOpen && (
        <div className="p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-zinc-900 rounded-2xl shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 border border-zinc-800/80 max-w-md w-full overflow-hidden animate-scale-in">
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-warning/10 rounded-xl text-warning shrink-0 border border-warning/20">
                  <AlertCircle className="w-6 h-6 animate-pulse" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-black text-[#007A3D] dark:text-[#007A3D] uppercase tracking-wider">{confirmState.title}</h3>
                  <p className="text-xs text-zinc-400 font-medium leading-relaxed">{confirmState.message}</p>
                </div>
              </div>
            </div>
            <div className="bg-zinc-950 px-6 py-4.5 flex justify-end gap-3 border-t border-zinc-850">
              <button
                type="button"
                onClick={() => setConfirmState(prev => ({ ...prev, isOpen: false }))}
                className="px-4.5 py-2.5 border border-zinc-800 bg-zinc-900 hover:bg-zinc-850 rounded-xl text-xs font-black uppercase tracking-wider text-zinc-300 hover:text-white cursor-pointer transition-all"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmState(prev => ({ ...prev, isOpen: false }));
                  confirmState.onConfirm();
                }}
                className={`px-4.5 py-2.5 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg cursor-pointer transition-all ${confirmState.confirmBtnClass === 'bg-primary-600 hover:bg-primary-700' ? 'bg-success hover:bg-success/90 shadow-success/15' : 'bg-danger hover:bg-danger/90 shadow-danger/15'}`}
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Guide SCF des Achats Modal */}
      <GuideCategoriesAchatModal
        isOpen={isGuideModalOpen}
        onClose={() => setIsGuideModalOpen(false)}
        onSelectCategory={(cat) => {
          setCategorieAchat(cat.id);
          setItemCategorie(cat.id);
          if (!isFormOpen) {
            handleOpenNew();
            setCategorieAchat(cat.id);
            setItemCategorie(cat.id);
          }
        }}
      />

      {/* Confirmation de Comptabilisation et Proposition des Écritures Modal */}
      <ConfirmationComptabilisationModal
        isOpen={!!factureToComptabilise}
        facture={factureToComptabilise}
        comptes={comptes}
        isProcessing={!!isProcessingComptabiliser}
        allowConfirm={!!pendingAuditFacture}
        customTitle={pendingAuditFacture ? 'Audit Préalable des Écritures SCF avant Enregistrement' : undefined}
        confirmButtonLabel={pendingAuditFacture ? 'Valider l\'Audit, Enregistrer & Comptabiliser' : undefined}
        onClose={() => {
          if (!isProcessingComptabiliser) {
            setFactureToComptabilise(null);
            setPendingAuditFacture(null);
          }
        }}
        onConfirm={handleConfirmComptabilisation}
      />

      {/* Print / Full Preview Modal */}
      {printPreviewData && (
        <FacturePrintPreviewModal
          facture={printPreviewData.facture}
          companyConfig={enterprise}
          autoPrint={printPreviewData.autoPrint}
          onClose={() => setPrintPreviewData(null)}
          onEdit={(fac) => {
            setPrintPreviewData(null);
            handleEditClick(fac);
          }}
        />
      )}
    </div>
  );
});
