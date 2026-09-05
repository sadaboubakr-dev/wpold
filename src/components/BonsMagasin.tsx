/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { BonMagasin, BonMagasinItem, Facture, Compte, EnterpriseInfo, EcritureLigne } from '../types';
import { ConfirmationStockModal } from './ConfirmationStockModal';
import {
  Package,
  Plus,
  ArrowDownRight,
  ArrowUpRight,
  Search,
  CheckCircle2,
  AlertCircle,
  FileText,
  Printer,
  Trash2,
  Edit2,
  Eye,
  Warehouse,
  X,
  FileCheck2,
  RefreshCw,
  PlusCircle,
  TrendingDown,
  TrendingUp,
  Check,
  Building2,
  Calendar,
  Sparkles,
  Link2,
  Upload,
  Camera,
  Loader2
} from 'lucide-react';
import { parseJsonSafe } from '../utils/apiUtils';

interface BonsMagasinProps {
  type?: 'ALL' | 'BL_ACHAT' | 'BS_VENTE';
  bonsMagasin: BonMagasin[];
  factures?: Facture[];
  comptes: Compte[];
  enterprise?: EnterpriseInfo;
  onAddOrUpdateBon?: (bon: BonMagasin, generateFacture?: boolean) => Promise<boolean>;
  onAddOrUpdateBonMagasin?: (bon: BonMagasin, generateFacture?: boolean) => Promise<boolean>;
  onComptabiliserBon?: (id: string, customLignes?: EcritureLigne[]) => Promise<boolean>;
  onComptabiliserBonMagasin?: (id: string, customLignes?: EcritureLigne[]) => Promise<boolean>;
  onDeleteBon?: (id: string) => Promise<boolean>;
  onDeleteBonMagasin?: (id: string) => Promise<boolean>;
  onGenerateFactureFromBon?: (id: string) => Promise<boolean>;
  onSelectFacture?: (factureId: string) => void;
  onViewFacture?: (factureId: string) => void;
}

export const BonsMagasin: React.FC<BonsMagasinProps> = ({
  type,
  bonsMagasin = [],
  factures = [],
  comptes,
  enterprise,
  onAddOrUpdateBon,
  onAddOrUpdateBonMagasin,
  onComptabiliserBon,
  onComptabiliserBonMagasin,
  onDeleteBon,
  onDeleteBonMagasin,
  onGenerateFactureFromBon,
  onSelectFacture,
  onViewFacture
}) => {
  const addOrUpdate = onAddOrUpdateBon || onAddOrUpdateBonMagasin || (async () => false);
  const comptabiliser = onComptabiliserBon || onComptabiliserBonMagasin || (async () => false);
  const deleteBon = onDeleteBon || onDeleteBonMagasin || (async () => false);
  const selectFacture = onSelectFacture || onViewFacture;

  const [activeTabFilter, setActiveTabFilter] = useState<'ALL' | 'BL_ACHAT' | 'BS_VENTE'>(type || 'ALL');
  const [accountedFilter, setAccountedFilter] = useState<'ALL' | 'ACCOUNTED' | 'PENDING'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Modal states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBon, setEditingBon] = useState<BonMagasin | null>(null);
  const [selectedBonForView, setSelectedBonForView] = useState<BonMagasin | null>(null);
  const [bonToComptabiliser, setBonToComptabiliser] = useState<BonMagasin | null>(null);

  // Form Fields
  const [formType, setFormType] = useState<'BL_ACHAT' | 'BS_VENTE'>('BL_ACHAT');
  const [numero, setNumero] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [tiersNom, setTiersNom] = useState('');
  const [tiersNIF, setTiersNIF] = useState('');
  const [tiersNIS, setTiersNIS] = useState('');
  const [tiersRC, setTiersRC] = useState('');
  const [tiersAI, setTiersAI] = useState('');
  const [depotNom, setDepotNom] = useState('Magasin Central');
  const [magasinier, setMagasinier] = useState('');
  const [motif, setMotif] = useState('');
  const [items, setItems] = useState<BonMagasinItem[]>([]);
  const [generateFactureOption, setGenerateFactureOption] = useState(true);

  // Current item inputs
  const [itemDesc, setItemDesc] = useState('');
  const [itemQty, setItemQty] = useState(1);
  const [itemPrice, setItemPrice] = useState(0);
  const [itemStockAccount, setItemStockAccount] = useState('30');

  // Loading & Feedback
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProcessingAction, setIsProcessingAction] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // AI Delivery Note Scanner states & handlers
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [scanSuccess, setScanSuccess] = useState('');
  const [autoSaveOnScan, setAutoSaveOnScan] = useState(true);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Delete confirmation
  const [confirmDelete, setConfirmDelete] = useState<BonMagasin | null>(null);

  // Reset form
  const resetForm = (typeToSet: 'BL_ACHAT' | 'BS_VENTE' = 'BL_ACHAT') => {
    const isAchat = typeToSet === 'BL_ACHAT';
    const year = new Date().getFullYear();
    const count = (bonsMagasin || []).filter(b => b.type === typeToSet).length + 1;
    const prefix = isAchat ? 'BL' : 'BS';
    const num = `${prefix}-${year}-${String(count).padStart(3, '0')}`;

    setEditingBon(null);
    setFormType(typeToSet);
    setNumero(num);
    setDate(new Date().toISOString().split('T')[0]);
    setTiersNom('');
    setTiersNIF('');
    setTiersNIS('');
    setTiersRC('');
    setTiersAI('');
    setDepotNom('Magasin Central');
    setMagasinier('');
    setMotif(isAchat ? 'Réception marchandises fournisseur' : 'Livraison commande client');
    setItems([]);
    setItemDesc('');
    setItemQty(1);
    setItemPrice(0);
    setItemStockAccount('30');
    setGenerateFactureOption(true);
    setScanError('');
    setScanSuccess('');
    setPreviewImage(null);
  };

  const handleOpenCreateModal = (type: 'BL_ACHAT' | 'BS_VENTE' = 'BL_ACHAT') => {
    resetForm(type);
    setIsFormOpen(true);
  };

  // AI Scan Data Application & Auto-Save
  const applyScannedData = async (data: any, forceAutoSave?: boolean) => {
    const newType: 'BL_ACHAT' | 'BS_VENTE' = data.type === 'BS_VENTE' ? 'BS_VENTE' : 'BL_ACHAT';
    setFormType(newType);

    if (data.numero) setNumero(data.numero);
    if (data.date) setDate(data.date);
    if (data.tiersNom) setTiersNom(data.tiersNom);
    if (data.tiersNIF) setTiersNIF(data.tiersNIF);
    if (data.tiersNIS) setTiersNIS(data.tiersNIS);
    if (data.tiersRC) setTiersRC(data.tiersRC);
    if (data.tiersAI) setTiersAI(data.tiersAI);
    if (data.depotNom) setDepotNom(data.depotNom);
    if (data.magasinier) setMagasinier(data.magasinier);
    if (data.motif) setMotif(data.motif);

    const scannedItems: BonMagasinItem[] = Array.isArray(data.items) && data.items.length > 0
      ? data.items.map((it: any, idx: number) => ({
          id: 'it-scan-' + Date.now() + '-' + idx,
          description: it.description || 'Article scanné',
          quantity: typeof it.quantity === 'number' && it.quantity > 0 ? it.quantity : 1,
          unitPrice: typeof it.unitPrice === 'number' && it.unitPrice >= 0 ? it.unitPrice : 0,
          compteStock: it.compteStock || '30',
          compteContrepartie: newType === 'BL_ACHAT' ? '380' : '600'
        }))
      : [
          {
            id: 'it-scan-' + Date.now(),
            description: 'Marchandises réceptionnées',
            quantity: 1,
            unitPrice: 0,
            compteStock: '30',
            compteContrepartie: newType === 'BL_ACHAT' ? '380' : '600'
          }
        ];

    setItems(scannedItems);

    const shouldSave = forceAutoSave !== undefined ? forceAutoSave : autoSaveOnScan;
    if (shouldSave && data.tiersNom && data.numero) {
      const totalQ = scannedItems.reduce((s, it) => s + (Number(it.quantity) || 0), 0);
      const totalH = scannedItems.reduce((s, it) => s + ((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0)), 0);

      const bonToSave: BonMagasin = {
        id: 'bon-' + Date.now(),
        numero: data.numero.trim(),
        type: newType,
        date: data.date || new Date().toISOString().split('T')[0],
        tiersNom: data.tiersNom.trim(),
        tiersNIF: data.tiersNIF?.trim() || undefined,
        tiersNIS: data.tiersNIS?.trim() || undefined,
        tiersRC: data.tiersRC?.trim() || undefined,
        tiersAI: data.tiersAI?.trim() || undefined,
        depotNom: data.depotNom?.trim() || 'Magasin Central',
        magasinier: data.magasinier?.trim() || undefined,
        motif: data.motif?.trim() || (newType === 'BL_ACHAT' ? 'Réception marchandises (Scan IA)' : 'Sortie livraison client (Scan IA)'),
        items: scannedItems,
        totalQuantite: totalQ,
        totalHT: totalH,
        isAccounted: false
      };

      setIsSubmitting(true);
      try {
        const ok = await addOrUpdate(bonToSave, generateFactureOption);
        if (ok) {
          setScanSuccess(`✨ Le ${newType === 'BL_ACHAT' ? "Bon d'Entrée d'Achat" : "Bon de Sortie de Vente"} ${bonToSave.numero} a été analysé par l'IA et ENREGISTRÉ AUTOMATIQUEMENT dans la base de données ! ${generateFactureOption ? '(Facture liée créée)' : ''}`);
          setFeedbackMsg({
            type: 'success',
            text: `Bon ${bonToSave.numero} scanné et enregistré avec succès dans la base de données !`
          });
        } else {
          setScanSuccess("Données extraites avec succès ! Les champs ont été remplis, validez ci-dessous pour enregistrer.");
        }
      } catch {
        setScanSuccess("Données extraites ! Les champs sont pré-remplis, vous pouvez les ajuster avant validation.");
      } finally {
        setIsSubmitting(false);
      }
    } else {
      setScanSuccess("Analyse IA réussie ! Les informations et articles ont été extraits et complétés ci-dessous.");
    }
  };

  const handleFileScan = async (filesToProcess: FileList | File[] | null) => {
    if (!filesToProcess || filesToProcess.length === 0) return;

    setIsScanning(true);
    setScanError('');
    setScanSuccess('');

    try {
      const formData = new FormData();
      for (let i = 0; i < filesToProcess.length; i++) {
        const file = filesToProcess[i];
        const isImage = file.type.startsWith('image/');
        const isPdf = file.type === 'application/pdf';

        if (!isImage && !isPdf) {
          setScanError(`Le fichier ${file.name} n'est ni une image ni un PDF valide.`);
          setIsScanning(false);
          return;
        }

        let fileToSend: File | Blob = file;
        if (isImage) {
          const reader = new FileReader();
          reader.onload = () => setPreviewImage(reader.result as string);
          reader.readAsDataURL(file);

          try {
            const bitmap = await createImageBitmap(file);
            const canvas = document.createElement('canvas');
            let width = bitmap.width;
            let height = bitmap.height;
            const maxDim = 1280;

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
              const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.82));
              if (blob) {
                fileToSend = blob;
              }
            }
          } catch {
            fileToSend = file;
          }
        }
        formData.append('files', fileToSend, file.name);
      }

      const token = localStorage.getItem('token');
      const response = await fetch('/api/bons-magasin/scan', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: formData
      });

      const resData = await parseJsonSafe<any>(response);
      if (!response.ok || !resData || !resData.success) {
        throw new Error(resData?.error || "Une erreur est survenue lors du scannage du bon de livraison.");
      }

      const data = resData.data;
      await applyScannedData(data);
    } catch (err: any) {
      console.error("Scan BL error:", err);
      setScanError(err.message || "Erreur de communication avec le serveur d'intelligence artificielle.");
    } finally {
      setIsScanning(false);
    }
  };

  const triggerMockScanBL = (typeToMock?: 'BL_ACHAT' | 'BS_VENTE') => {
    setIsScanning(true);
    setScanError('');
    setScanSuccess('');
    const targetType = typeToMock || formType;

    setTimeout(() => {
      const isAchat = targetType === 'BL_ACHAT';
      const mockData = isAchat ? {
        numero: "BL-" + new Date().getFullYear() + "-088",
        type: "BL_ACHAT",
        date: new Date().toISOString().split('T')[0],
        tiersNom: "SARL SOUMMAM DISTRIBUTION",
        tiersNIF: "000216001234567",
        tiersNIS: "199416000054321",
        tiersRC: "16/00-1234567B16",
        tiersAI: "16010045678",
        depotNom: "Dépôt Central Alger",
        magasinier: "Mourad B.",
        motif: "Livraison réassort produits laitiers & jus",
        items: [
          { description: "Pack Lait Entier UHT 1L (Colis de 12)", quantity: 50, unitPrice: 1350, compteStock: "30" },
          { description: "Yaourt Brassé Panaché 110g (Plateau de 24)", quantity: 40, unitPrice: 960, compteStock: "30" },
          { description: "Jus d'Orange 100% Pur 1L (Carton de 8)", quantity: 25, unitPrice: 1600, compteStock: "30" }
        ]
      } : {
        numero: "BS-" + new Date().getFullYear() + "-045",
        type: "BS_VENTE",
        date: new Date().toISOString().split('T')[0],
        tiersNom: "ETS BOUALEM & FRERES",
        tiersNIF: "099815000112233",
        tiersNIS: "198816000099887",
        tiersRC: "16/00-9876543A15",
        tiersAI: "16020087654",
        depotNom: "Magasin Central Alger",
        magasinier: "Karim L.",
        motif: "Livraison commande client N° CMD-941",
        items: [
          { description: "Pack Lait Entier UHT 1L (Colis de 12)", quantity: 20, unitPrice: 1550, compteStock: "30" },
          { description: "Yaourt Brassé Panaché 110g (Plateau de 24)", quantity: 15, unitPrice: 1100, compteStock: "30" }
        ]
      };

      applyScannedData(mockData);
      setIsScanning(false);
    }, 900);
  };

  const handleOpenEditModal = (bon: BonMagasin) => {
    setEditingBon(bon);
    setFormType(bon.type);
    setNumero(bon.numero);
    setDate(bon.date);
    setTiersNom(bon.tiersNom);
    setTiersNIF(bon.tiersNIF || '');
    setTiersNIS(bon.tiersNIS || '');
    setTiersRC(bon.tiersRC || '');
    setTiersAI(bon.tiersAI || '');
    setDepotNom(bon.depotNom || 'Magasin Central');
    setMagasinier(bon.magasinier || '');
    setMotif(bon.motif || '');
    setItems(bon.items ? [...bon.items] : []);
    setGenerateFactureOption(false);
    setIsFormOpen(true);
  };

  const handleAddItem = () => {
    if (!itemDesc.trim()) return;
    const newItem: BonMagasinItem = {
      id: 'it-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      description: itemDesc.trim(),
      quantity: Number(itemQty) > 0 ? Number(itemQty) : 1,
      unitPrice: Number(itemPrice) >= 0 ? Number(itemPrice) : 0,
      compteStock: itemStockAccount.trim() || '30',
      compteContrepartie: formType === 'BL_ACHAT' ? '380' : '600'
    };

    setItems([...items, newItem]);
    setItemDesc('');
    setItemQty(1);
    setItemPrice(0);
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter(i => i.id !== id));
  };

  // Calculate totals
  const totalQuantite = useMemo(() => {
    return items.reduce((s, it) => s + (Number(it.quantity) || 0), 0);
  }, [items]);

  const totalHT = useMemo(() => {
    return items.reduce((s, it) => s + ((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0)), 0);
  }, [items]);

  const handleSaveBon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!numero.trim() || !tiersNom.trim()) {
      setFeedbackMsg({ type: 'error', text: 'Le numéro de bon et le nom du tiers sont obligatoires.' });
      return;
    }

    if (items.length === 0) {
      setFeedbackMsg({ type: 'error', text: 'Veuillez ajouter au moins un article dans le bon.' });
      return;
    }

    setIsSubmitting(true);
    setFeedbackMsg(null);

    const bonToSave: BonMagasin = {
      id: editingBon ? editingBon.id : 'bon-' + Date.now(),
      numero: numero.trim(),
      type: formType,
      date,
      tiersNom: tiersNom.trim(),
      tiersNIF: tiersNIF.trim() || undefined,
      tiersNIS: tiersNIS.trim() || undefined,
      tiersRC: tiersRC.trim() || undefined,
      tiersAI: tiersAI.trim() || undefined,
      depotNom: depotNom.trim() || 'Magasin Central',
      magasinier: magasinier.trim() || undefined,
      motif: motif.trim() || undefined,
      items,
      totalQuantite,
      totalHT,
      isAccounted: editingBon ? editingBon.isAccounted : false,
      journalEntryId: editingBon?.journalEntryId,
      factureId: editingBon?.factureId,
      factureNumero: editingBon?.factureNumero
    };

    try {
      const success = await addOrUpdate(bonToSave, !editingBon && generateFactureOption);
      if (success) {
        setFeedbackMsg({
          type: 'success',
          text: `Bon ${bonToSave.numero} enregistré avec succès ! ${!editingBon && generateFactureOption ? 'Facture générée automatiquement.' : ''}`
        });
        setIsFormOpen(false);
      } else {
        setFeedbackMsg({ type: 'error', text: 'Erreur lors de l\'enregistrement du bon de magasin.' });
      }
    } catch {
      setFeedbackMsg({ type: 'error', text: 'Une erreur est survenue lors de l\'enregistrement.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTriggerComptabilisation = (bon: BonMagasin) => {
    setBonToComptabiliser(bon);
  };

  const handleConfirmStockAccounting = async (customLignes?: EcritureLigne[]) => {
    if (!bonToComptabiliser) return;
    setIsProcessingAction(bonToComptabiliser.id);
    try {
      const ok = await comptabiliser(bonToComptabiliser.id, customLignes);
      if (ok) {
        setFeedbackMsg({
          type: 'success',
          text: `Bon ${bonToComptabiliser.numero} comptabilisé avec succès en journal OD !`
        });
        setBonToComptabiliser(null);
      } else {
        setFeedbackMsg({ type: 'error', text: 'Échec de la comptabilisation du bon.' });
      }
    } catch {
      setFeedbackMsg({ type: 'error', text: 'Erreur technique lors de la comptabilisation.' });
    } finally {
      setIsProcessingAction(null);
    }
  };

  const handleGenerateFacture = async (bon: BonMagasin) => {
    setIsProcessingAction(bon.id);
    try {
      const ok = await onGenerateFactureFromBon(bon.id);
      if (ok) {
        setFeedbackMsg({
          type: 'success',
          text: `Facture générée et liée avec succès pour le bon ${bon.numero} !`
        });
      } else {
        setFeedbackMsg({ type: 'error', text: 'Échec de la génération de la facture.' });
      }
    } catch {
      setFeedbackMsg({ type: 'error', text: 'Erreur lors de la génération de la facture.' });
    } finally {
      setIsProcessingAction(null);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!confirmDelete) return;
    setIsProcessingAction(confirmDelete.id);
    try {
      const ok = await deleteBon(confirmDelete.id);
      if (ok) {
        setFeedbackMsg({ type: 'success', text: `Bon ${confirmDelete.numero} supprimé.` });
        setConfirmDelete(null);
      } else {
        setFeedbackMsg({ type: 'error', text: 'Erreur lors de la suppression du bon.' });
      }
    } catch {
      setFeedbackMsg({ type: 'error', text: 'Erreur lors de la suppression.' });
    } finally {
      setIsProcessingAction(null);
    }
  };

  // Filtered Bons
  const filteredBons = useMemo(() => {
    return (bonsMagasin || []).filter(b => {
      const matchesType = activeTabFilter === 'ALL' || b.type === activeTabFilter;
      const matchesAccounted =
        accountedFilter === 'ALL' ||
        (accountedFilter === 'ACCOUNTED' && b.isAccounted) ||
        (accountedFilter === 'PENDING' && !b.isAccounted);

      const q = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !q ||
        b.numero.toLowerCase().includes(q) ||
        b.tiersNom.toLowerCase().includes(q) ||
        (b.factureNumero && b.factureNumero.toLowerCase().includes(q)) ||
        (b.depotNom && b.depotNom.toLowerCase().includes(q)) ||
        (b.items && b.items.some(i => i.description.toLowerCase().includes(q)));

      return matchesType && matchesAccounted && matchesSearch;
    });
  }, [bonsMagasin, activeTabFilter, accountedFilter, searchTerm]);

  // Statistics
  const stats = useMemo(() => {
    const list = bonsMagasin || [];
    const blList = list.filter(b => b.type === 'BL_ACHAT');
    const bsList = list.filter(b => b.type === 'BS_VENTE');

    const totalEntreesHT = blList.reduce((s, b) => s + (Number(b.totalHT) || 0), 0);
    const totalEntreesQty = blList.reduce((s, b) => s + (Number(b.totalQuantite) || 0), 0);

    const totalSortiesHT = bsList.reduce((s, b) => s + (Number(b.totalHT) || 0), 0);
    const totalSortiesQty = bsList.reduce((s, b) => s + (Number(b.totalQuantite) || 0), 0);

    const pendingCount = list.filter(b => !b.isAccounted).length;
    const accountedCount = list.filter(b => b.isAccounted).length;

    return {
      totalEntreesHT,
      totalEntreesQty,
      totalSortiesHT,
      totalSortiesQty,
      pendingCount,
      accountedCount,
      totalBons: list.length
    };
  }, [bonsMagasin]);

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Toast Feedback */}
      {feedbackMsg && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between border shadow-lg transition-all ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-950/80 border-rose-500/40 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
            )}
            <span className="text-sm font-semibold">{feedbackMsg.text}</span>
          </div>
          <button
            onClick={() => setFeedbackMsg(null)}
            className="p-1 rounded-lg hover:bg-black/30 text-current cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-primary/10 text-primary border border-primary/20 shadow-xs">
              <Warehouse className="w-6 h-6 text-primary" />
            </span>
            <h1 className="text-2xl font-black text-slate-900 dark:text-zinc-100 tracking-tight flex items-center gap-2">
              <span className="text-primary">Gestion</span> des Magasins & Stocks (SCF)
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
            Bons d'Entrée d'Achat (Entrées magasin) & Bons de Sortie (BS Ventes - Sorties magasin) avec écritures comptables vérifiables.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => handleOpenCreateModal('BL_ACHAT')}
            className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <ArrowDownRight className="w-4 h-4" />
            <span>Nouveau Bon d'Entrée d'Achat</span>
          </button>

          <button
            onClick={() => handleOpenCreateModal('BS_VENTE')}
            className="px-4 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-amber-600/20 transition-all cursor-pointer"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>Nouveau BS de Vente (Sortie)</span>
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Entrées (BL) */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800/80 shadow-xs hover:shadow-md hover:border-emerald-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-emerald-800 dark:text-emerald-400 uppercase tracking-wider">Entrées (Bons d'Entrée d'Achat)</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-zinc-100 mt-2 font-mono">
            {stats.totalEntreesHT.toLocaleString('fr-DZ')} <span className="text-xs text-slate-500 dark:text-zinc-400 font-sans font-bold">DA</span>
          </div>
          <div className="text-[11px] text-slate-600 dark:text-zinc-400 mt-1 flex items-center gap-1 font-medium">
            <Package className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{stats.totalEntreesQty} articles réceptionnés</span>
          </div>
        </div>

        {/* Sorties (BS) */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800/80 shadow-xs hover:shadow-md hover:border-amber-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider">Sorties (BS Ventes)</span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-zinc-100 mt-2 font-mono">
            {stats.totalSortiesHT.toLocaleString('fr-DZ')} <span className="text-xs text-slate-500 dark:text-zinc-400 font-sans font-bold">DA</span>
          </div>
          <div className="text-[11px] text-slate-600 dark:text-zinc-400 mt-1 flex items-center gap-1 font-medium">
            <Package className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>{stats.totalSortiesQty} articles expédiés</span>
          </div>
        </div>

        {/* En attente d'approbation */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800/80 shadow-xs hover:shadow-md hover:border-amber-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider">En attente d'approbation</span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-amber-700 dark:text-amber-400 mt-2 font-mono">
            {stats.pendingCount} <span className="text-xs text-slate-500 dark:text-zinc-400 font-sans font-bold">bons</span>
          </div>
          <div className="text-[11px] text-slate-600 dark:text-zinc-400 mt-1 font-medium">
            Écritures de stocks non encore postées
          </div>
        </div>

        {/* Comptabilisés */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800/80 shadow-xs hover:shadow-md hover:border-primary/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-primary uppercase tracking-wider">Écritures Approuvées</span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-primary mt-2 font-mono">
            {stats.accountedCount} <span className="text-xs text-slate-500 dark:text-zinc-400 font-sans font-bold">bons</span>
          </div>
          <div className="text-[11px] text-slate-600 dark:text-zinc-400 mt-1 font-medium">
            Validées et enregistrées en Journal OD
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-white dark:bg-zinc-900/80 p-3 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xs">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-primary" />
          <input
            type="text"
            placeholder="Rechercher par N° bon, tiers, article, dépôt..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 dark:bg-zinc-950/80 border border-slate-200 dark:border-zinc-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-900 dark:text-zinc-100 placeholder-slate-400 dark:placeholder-zinc-500 focus:border-primary focus:outline-none font-medium"
          />
        </div>

        {/* Type Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          <button
            onClick={() => setActiveTabFilter('ALL')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
              activeTabFilter === 'ALL'
                ? 'bg-primary text-white shadow-md shadow-primary/20'
                : 'text-slate-700 dark:text-zinc-300 hover:text-primary hover:bg-primary/10'
            }`}
          >
            Tous ({bonsMagasin.length})
          </button>
          <button
            onClick={() => setActiveTabFilter('BL_ACHAT')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTabFilter === 'BL_ACHAT'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                : 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10'
            }`}
          >
            <ArrowDownRight className="w-3.5 h-3.5" />
            Bons d'Entrée d'Achat ({bonsMagasin.filter(b => b.type === 'BL_ACHAT').length})
          </button>
          <button
            onClick={() => setActiveTabFilter('BS_VENTE')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTabFilter === 'BS_VENTE'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                : 'text-amber-700 dark:text-amber-400 hover:bg-amber-500/10'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            BS Ventes ({bonsMagasin.filter(b => b.type === 'BS_VENTE').length})
          </button>
        </div>

        {/* Accounting Filter */}
        <div className="flex items-center gap-1.5 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-zinc-800 pt-2 lg:pt-0 lg:pl-3">
          <select
            value={accountedFilter}
            onChange={e => setAccountedFilter(e.target.value as any)}
            className="bg-slate-50 dark:bg-zinc-950 text-xs font-bold text-slate-800 dark:text-zinc-200 px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-800 focus:border-primary focus:outline-none cursor-pointer"
          >
            <option value="ALL">Tous les statuts</option>
            <option value="PENDING">En attente d'approbation</option>
            <option value="ACCOUNTED">Comptabilisés (OD)</option>
          </select>
        </div>
      </div>

      {/* Main Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700 dark:text-zinc-300">
            <thead>
              <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50/90 dark:bg-zinc-900/70 text-[11px] font-black text-slate-700 dark:text-zinc-300 uppercase tracking-wider">
                <th className="py-3.5 px-4">Type & N° Bon</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Tiers (Fournisseur / Client)</th>
                <th className="py-3.5 px-4">Dépôt</th>
                <th className="py-3.5 px-4 text-center">Quantité</th>
                <th className="py-3.5 px-4 text-right">Valorisation HT</th>
                <th className="py-3.5 px-4 text-center">Facture Liée</th>
                <th className="py-3.5 px-4 text-center">Comptabilité (SCF)</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60">
              {filteredBons.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500 dark:text-zinc-500">
                    <Package className="w-12 h-12 mx-auto mb-3 opacity-30 text-slate-400 dark:text-zinc-500" />
                    <p className="font-bold text-sm text-slate-800 dark:text-zinc-200">Aucun bon de magasin trouvé.</p>
                    <p className="text-xs text-slate-500 dark:text-zinc-500 mt-1">
                      Créez un Bon d'Entrée d'Achat ou un Bon de Sortie pour suivre les flux physiques et générer vos écritures de stocks.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredBons.map(bon => {
                  const isAchat = bon.type === 'BL_ACHAT';
                  return (
                    <tr key={bon.id} className="hover:bg-slate-50/80 dark:hover:bg-zinc-900/40 transition-colors">
                      {/* Type & Numéro */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`p-1.5 rounded-lg border flex items-center justify-center shrink-0 ${
                              isAchat
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                                : 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {isAchat ? <ArrowDownRight className="w-3.5 h-3.5" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
                          </span>
                          <div>
                            <span className="font-mono font-bold text-slate-900 dark:text-zinc-100 block">
                              {bon.numero}
                            </span>
                            <span
                              className={`text-[10px] font-black uppercase tracking-wider ${
                                isAchat ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {isAchat ? "Bon d'Entrée d'Achat" : 'BS Sortie (Vente)'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Date */}
                      <td className="py-3.5 px-4 font-mono text-slate-700 dark:text-zinc-400 whitespace-nowrap font-medium">
                        {bon.date}
                      </td>

                      {/* Tiers */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 dark:text-zinc-100 truncate max-w-[200px]">
                          {bon.tiersNom}
                        </div>
                        {bon.tiersNIF && (
                          <div className="text-[10px] font-mono text-slate-500 dark:text-zinc-500">
                            NIF: {bon.tiersNIF}
                          </div>
                        )}
                      </td>

                      {/* Dépôt */}
                      <td className="py-3.5 px-4 text-slate-700 dark:text-zinc-400 font-medium">
                        <div className="flex items-center gap-1.5">
                          <Warehouse className="w-3.5 h-3.5 text-primary" />
                          <span className="truncate max-w-[120px]">{bon.depotNom || 'Magasin Central'}</span>
                        </div>
                      </td>

                      {/* Quantité */}
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-800 dark:text-zinc-200">
                        {bon.totalQuantite || bon.items?.reduce((s, i) => s + Number(i.quantity || 0), 0)} u.
                      </td>

                      {/* Total HT */}
                      <td className="py-3.5 px-4 text-right font-mono font-black text-slate-900 dark:text-zinc-100 whitespace-nowrap">
                        {Number(bon.totalHT || 0).toLocaleString('fr-DZ')} DA
                      </td>

                      {/* Facture Liée */}
                      <td className="py-3.5 px-4 text-center">
                        {bon.factureNumero ? (
                          <button
                            onClick={() => bon.factureId && selectFacture && selectFacture(bon.factureId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-primary font-mono text-[11px] font-bold border border-slate-300 dark:border-zinc-700 cursor-pointer transition-colors"
                            title="Voir la facture liée"
                          >
                            <FileText className="w-3 h-3 text-primary" />
                            {bon.factureNumero}
                          </button>
                        ) : (
                          <button
                            onClick={() => handleGenerateFacture(bon)}
                            disabled={isProcessingAction === bon.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary-600/10 hover:bg-primary-600/20 text-primary border border-primary-500/30 text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                            title="Générer automatiquement la facture correspondante"
                          >
                            <Plus className="w-3 h-3" />
                            Générer Facture
                          </button>
                        )}
                      </td>

                      {/* Statut Comptable & Bouton Vérifier */}
                      <td className="py-3.5 px-4 text-center">
                        {bon.isAccounted ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-black uppercase tracking-wider">
                            <CheckCircle2 className="w-3 h-3" />
                            Comptabilisé (OD)
                          </span>
                        ) : (
                          <button
                            onClick={() => handleTriggerComptabilisation(bon)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[10px] font-black uppercase tracking-wider transition-all shadow-sm cursor-pointer"
                            title="Vérifier les comptes et équilibre avant d'approuver l'écriture"
                          >
                            <FileCheck2 className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                            Vérifier & Approuver
                          </button>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Visualiser / Imprimer */}
                          <button
                            onClick={() => setSelectedBonForView(bon)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-slate-200 dark:border-zinc-800 transition-colors cursor-pointer"
                            title="Aperçu & Imprimer le Bon"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Modifier */}
                          <button
                            onClick={() => handleOpenEditModal(bon)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-slate-200 dark:border-zinc-800 transition-colors cursor-pointer"
                            title="Modifier le Bon"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Supprimer */}
                          <button
                            onClick={() => setConfirmDelete(bon)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 dark:bg-zinc-900 dark:hover:bg-rose-950/40 text-slate-600 hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400 border border-slate-200 hover:border-rose-200 dark:border-zinc-800 dark:hover:border-rose-900/50 transition-colors cursor-pointer"
                            title="Supprimer le Bon"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: Create / Edit Bon de Magasin */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div
            className="relative w-full max-w-4xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700/80 rounded-3xl shadow-2xl overflow-hidden my-6 text-slate-900 dark:text-zinc-100"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center border shadow-inner ${
                    formType === 'BL_ACHAT'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                      : 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {formType === 'BL_ACHAT' ? <ArrowDownRight className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <span className="text-primary">{editingBon ? 'Modifier' : 'Nouveau'}</span> Bon de Magasin
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    {formType === 'BL_ACHAT'
                      ? "Bon d'Entrée d'Achat (Entrée de stock en magasin)"
                      : 'Bon de Sortie de Vente (Livraison client / Déstockage)'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-slate-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveBon} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
              {/* Type Switcher (only for new) */}
              {!editingBon && (
                <div className="grid grid-cols-2 gap-3 p-1 bg-slate-100 dark:bg-zinc-950 rounded-2xl border border-slate-200 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      setFormType('BL_ACHAT');
                      resetForm('BL_ACHAT');
                    }}
                    className={`py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      formType === 'BL_ACHAT'
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <ArrowDownRight className="w-4 h-4" />
                    Bon d'Entrée d'Achat
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormType('BS_VENTE');
                      resetForm('BS_VENTE');
                    }}
                    className={`py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      formType === 'BS_VENTE'
                        ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    Bon de Sortie (Vente / Livraison)
                  </button>
                </div>
              )}

              {/* AI Scanner Container for Delivery Notes (BL / BS) */}
              {!editingBon && (
                <div id="bl-ai-scanner-section" className="bg-gradient-to-b from-primary/10 via-primary/5 to-slate-50/70 dark:to-zinc-950/40 p-5 rounded-2xl border border-primary/25 space-y-4 shadow-sm relative overflow-hidden">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-primary/15 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary border border-primary/30 flex items-center justify-center shadow-xs">
                        <Sparkles className="w-5 h-5 text-primary animate-pulse" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-black text-slate-900 dark:text-zinc-100">
                            Scan Intelligent IA du Bon d'Entrée (Achat) & Sortie (BS)
                          </h3>
                          <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30">
                            Gemini AI
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                          Prenez une photo ou déposez un fichier pour extraire et ajouter automatiquement le bon dans la base de données.
                        </p>
                      </div>
                    </div>

                    {isScanning && (
                      <div className="flex items-center gap-2 text-xs font-black text-primary animate-pulse bg-white/80 dark:bg-zinc-900/80 px-3 py-1.5 rounded-xl border border-primary/20">
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        <span>Analyse du bon en cours...</span>
                      </div>
                    )}
                  </div>

                  {/* Auto-Save Toggle */}
                  <div className="flex items-center justify-between p-3 bg-white/80 dark:bg-zinc-900/80 rounded-xl border border-primary/20 shadow-xs">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        id="autoSaveScanOption"
                        checked={autoSaveOnScan}
                        onChange={e => setAutoSaveOnScan(e.target.checked)}
                        className="w-4 h-4 rounded accent-primary cursor-pointer"
                      />
                      <label htmlFor="autoSaveScanOption" className="text-xs font-bold text-slate-800 dark:text-zinc-200 cursor-pointer select-none">
                        Ajouter automatiquement dans la base de données dès le scan terminé
                        <span className="block text-[11px] font-normal text-slate-500 dark:text-zinc-400">
                          Crée et enregistre directement le bon de magasin après l'extraction IA des informations et des articles.
                        </span>
                      </label>
                    </div>
                    <span className="hidden sm:inline-block text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                      Auto-Save Actif
                    </span>
                  </div>

                  {/* Drag & Drop Area */}
                  <div
                    onDragOver={e => { e.preventDefault(); setIsDragOver(true); }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={e => {
                      e.preventDefault();
                      setIsDragOver(false);
                      handleFileScan(e.dataTransfer.files);
                    }}
                    className={`relative border-2 border-dashed rounded-2xl p-4 text-center transition-all cursor-pointer flex flex-col justify-center min-h-[140px] ${
                      isDragOver
                        ? 'border-primary bg-primary/10 shadow-inner'
                        : 'border-slate-300 dark:border-zinc-700/80 bg-white/70 dark:bg-zinc-950/70 hover:border-primary/60 hover:bg-slate-50/90 dark:hover:bg-zinc-900/60'
                    }`}
                  >
                    <input
                      id="bl-ai-file-input"
                      type="file"
                      accept="image/*,application/pdf"
                      capture="environment"
                      onChange={e => handleFileScan(e.target.files)}
                      disabled={isScanning}
                      className="absolute inset-0 opacity-0 cursor-pointer z-10"
                    />

                    {previewImage ? (
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 py-1 relative z-20">
                        <img
                          src={previewImage}
                          alt="Aperçu Bon scanné"
                          className="w-20 h-20 object-cover rounded-xl border border-slate-300 dark:border-zinc-700 shadow-md"
                        />
                        <div className="text-left space-y-1">
                          <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 block">
                            Photo du bon chargée
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
                            Glissez un autre fichier pour remplacer
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewImage(null);
                            }}
                            className="text-[11px] text-rose-600 dark:text-rose-400 font-bold hover:underline cursor-pointer"
                          >
                            Supprimer la photo
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 relative z-0">
                        <div className="mx-auto w-10 h-10 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary">
                          <Camera className="w-5 h-5" />
                        </div>
                        <div className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                          Prenez une photo du bon ou glissez-déposez le document ici
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                          Formats acceptés : Photos smartphone, scans JPG, PNG ou PDF (Bon d'Entrée Fournisseur ou BS Client)
                        </p>
                        <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerMockScanBL('BL_ACHAT');
                            }}
                            className="relative z-20 inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3" />
                            Tester Exemple Bon d'Entrée d'Achat
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerMockScanBL('BS_VENTE');
                            }}
                            className="relative z-20 inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/30 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3" />
                            Tester Exemple BS Vente
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Scan Status & Feedback notifications */}
                  {scanSuccess && (
                    <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/30 rounded-xl flex items-start gap-2.5 text-emerald-800 dark:text-emerald-300 text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div className="flex-1 font-semibold leading-relaxed">
                        {scanSuccess}
                      </div>
                      <button
                        type="button"
                        onClick={() => setScanSuccess('')}
                        className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 cursor-pointer text-xs"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {scanError && (
                    <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-500/30 rounded-xl flex items-start gap-2.5 text-rose-800 dark:text-rose-300 text-xs">
                      <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      <div className="flex-1 space-y-1">
                        <p className="font-bold">{scanError}</p>
                        <p className="text-[11px] text-rose-700/80 dark:text-rose-400/80">
                          Vous pouvez réessayer avec une photo plus nette ou utiliser les boutons de démonstration pour tester la saisie automatique.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setScanError('')}
                        className="text-rose-600 dark:text-rose-400 hover:text-rose-800 cursor-pointer text-xs"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* General Document Info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-zinc-300 block mb-1">
                    Numéro du Bon *
                  </label>
                  <input
                    type="text"
                    required
                    value={numero}
                    onChange={e => setNumero(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-zinc-100 font-mono focus:border-primary focus:outline-none shadow-sm"
                    placeholder="Ex: BL-2026-001"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-zinc-300 block mb-1">
                    Date du Mouvement *
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-zinc-100 font-mono focus:border-primary focus:outline-none shadow-sm"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-zinc-300 block mb-1">
                    Dépôt / Magasin
                  </label>
                  <input
                    type="text"
                    value={depotNom}
                    onChange={e => setDepotNom(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-zinc-100 focus:border-primary focus:outline-none shadow-sm"
                    placeholder="Ex: Magasin Central Alger"
                  />
                </div>
              </div>

              {/* Tiers Information */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-950/80 border border-slate-200 dark:border-zinc-800 space-y-4">
                <span className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider block">
                  {formType === 'BL_ACHAT' ? 'Fournisseur (Provenance)' : 'Client (Destinataire)'}
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-zinc-300 block mb-1">
                      Nom / Raison Sociale *
                    </label>
                    <input
                      type="text"
                      required
                      value={tiersNom}
                      onChange={e => setTiersNom(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-zinc-100 focus:border-primary focus:outline-none shadow-sm"
                      placeholder="Ex: SARL Fournisseur Exemple"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-zinc-300 block mb-1">
                      NIF
                    </label>
                    <input
                      type="text"
                      value={tiersNIF}
                      onChange={e => setTiersNIF(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-zinc-100 font-mono focus:border-primary focus:outline-none shadow-sm"
                      placeholder="000123456789012"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-500 dark:text-zinc-400 block mb-1">
                      Magasinier / Responsable
                    </label>
                    <input
                      type="text"
                      value={magasinier}
                      onChange={e => setMagasinier(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-zinc-100 focus:border-primary focus:outline-none shadow-sm"
                      placeholder="Nom du magasinier"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-slate-500 dark:text-zinc-400 block mb-1">
                      Motif / Référence commande
                    </label>
                    <input
                      type="text"
                      value={motif}
                      onChange={e => setMotif(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-zinc-100 focus:border-primary focus:outline-none shadow-sm"
                      placeholder="Ex: Livraison commande N°..."
                    />
                  </div>
                </div>
              </div>

              {/* Items Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-primary" />
                    Articles et Marchandises du Bon ({items.length})
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-600 dark:text-zinc-400">
                    Total HT : {totalHT.toLocaleString('fr-DZ')} DA ({totalQuantite} u.)
                  </span>
                </div>

                {/* Add Item Bar */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-5">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-zinc-400 block mb-1">
                      Désignation de l'article *
                    </label>
                    <input
                      type="text"
                      value={itemDesc}
                      onChange={e => setItemDesc(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-zinc-100 focus:border-primary focus:outline-none shadow-sm"
                      placeholder="Description de la marchandise"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-zinc-400 block mb-1">
                      Quantité
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={itemQty}
                      onChange={e => setItemQty(parseFloat(e.target.value) || 1)}
                      className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-zinc-100 font-mono focus:border-primary focus:outline-none shadow-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-zinc-400 block mb-1">
                      Prix Unitaire HT
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={itemPrice}
                      onChange={e => setItemPrice(parseFloat(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-zinc-100 font-mono focus:border-primary focus:outline-none shadow-sm"
                      placeholder="0.00"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-zinc-400 block mb-1">
                      Compte SCF
                    </label>
                    <select
                      value={itemStockAccount}
                      onChange={e => setItemStockAccount(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 rounded-xl px-2 py-2 text-xs text-slate-900 dark:text-zinc-100 font-mono focus:border-primary focus:outline-none shadow-sm cursor-pointer"
                    >
                      <option value="30">30 - Marchandises</option>
                      <option value="31">31 - Matières premières</option>
                      <option value="32">32 - Approvisionnements</option>
                      <option value="355">355 - Produits finis</option>
                    </select>
                  </div>

                  <div className="sm:col-span-1">
                    <button
                      type="button"
                      onClick={handleAddItem}
                      disabled={!itemDesc.trim()}
                      className="w-full py-2 rounded-xl bg-primary hover:opacity-90 text-white flex items-center justify-center disabled:opacity-40 cursor-pointer transition-colors shadow-sm"
                      title="Ajouter l'article"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Items List */}
                {items.length > 0 && (
                  <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden divide-y divide-slate-100 dark:divide-zinc-800/60 shadow-sm">
                    {items.map((it, idx) => (
                      <div key={it.id || idx} className="p-3 flex items-center justify-between text-xs hover:bg-slate-50/70 dark:hover:bg-zinc-900/40 transition-colors">
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-slate-400 dark:text-zinc-500 font-mono">#{idx + 1}</span>
                          <div>
                            <span className="font-semibold text-slate-800 dark:text-zinc-200 block">{it.description}</span>
                            <span className="text-[10px] text-slate-500 dark:text-zinc-500 font-mono">Compte Stock: {it.compteStock || '30'}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 font-mono">
                          <span className="text-slate-600 dark:text-zinc-400">
                            {it.quantity} x {Number(it.unitPrice).toLocaleString('fr-DZ')} DA
                          </span>
                          <span className="font-bold text-slate-900 dark:text-zinc-100">
                            {(Number(it.quantity) * Number(it.unitPrice)).toLocaleString('fr-DZ')} DA
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(it.id)}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 dark:text-zinc-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Automatic Invoice Generation Option */}
              {!editingBon && (
                <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="genFactureOpt"
                    checked={generateFactureOption}
                    onChange={e => setGenerateFactureOption(e.target.checked)}
                    className="w-4 h-4 rounded mt-0.5 accent-primary cursor-pointer"
                  />
                  <label htmlFor="genFactureOpt" className="text-xs text-slate-700 dark:text-zinc-300 cursor-pointer select-none">
                    <span className="font-bold text-slate-900 dark:text-zinc-100 block">
                      {formType === 'BL_ACHAT'
                        ? 'Générer automatiquement la Facture d\'Achat associée'
                        : 'Générer automatiquement la Facture de Vente associée'}
                    </span>
                    <span className="text-slate-500 dark:text-zinc-400 text-[11px]">
                      Créera automatiquement la facture correspondante (TVA 19% calculée) et la reliera à ce bon de magasin.
                    </span>
                  </label>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting || items.length === 0}
                  className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white shadow-lg transition-all cursor-pointer ${
                    isSubmitting || items.length === 0
                      ? 'bg-slate-200 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed'
                      : formType === 'BL_ACHAT'
                      ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20'
                      : 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/20'
                  }`}
                >
                  {isSubmitting ? 'Enregistrement...' : editingBon ? 'Mettre à jour le Bon' : 'Créer le Bon de Magasin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Printable View Document */}
      {selectedBonForView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md overflow-y-auto">
          <div
            className="relative w-full max-w-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700/80 rounded-3xl shadow-2xl overflow-hidden my-6 text-slate-900 dark:text-zinc-100"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-primary" />
                <h3 className="text-sm font-black text-slate-900 dark:text-zinc-100 uppercase tracking-wider">
                  Document Officiel : {selectedBonForView.type === 'BL_ACHAT' ? "Bon d'Entrée d'Achat" : 'Bon de Sortie de Vente'}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs font-bold text-slate-800 dark:text-zinc-200 border border-slate-300 dark:border-zinc-700 flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Imprimer
                </button>
                <button
                  onClick={() => setSelectedBonForView(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Body (Printable format) */}
            <div className="p-8 bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 space-y-6 max-h-[75vh] overflow-y-auto font-sans border-t border-slate-100 dark:border-zinc-800/80" id="printable-bon">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-200 dark:border-zinc-800 pb-6">
                <div>
                  <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-zinc-100">
                    {enterprise?.nom || 'VOTRE ENTREPRISE'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">{enterprise?.formeJuridique || 'SARL'}</p>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 space-y-0.5 mt-2">
                    {enterprise?.nif && <div>NIF: {enterprise.nif}</div>}
                    {enterprise?.nis && <div>NIS: {enterprise.nis}</div>}
                    {enterprise?.rc && <div>RC: {enterprise.rc}</div>}
                    {(enterprise?.ai || enterprise?.articleImposition) && <div>AI: {enterprise.ai || enterprise.articleImposition}</div>}
                  </div>
                </div>

                <div className="text-right">
                  <div className={`inline-block px-3 py-1 rounded-xl text-xs font-black uppercase tracking-wider border ${
                    selectedBonForView.type === 'BL_ACHAT'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                      : 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
                  }`}>
                    {selectedBonForView.type === 'BL_ACHAT' ? "BON D'ENTRÉE (ACHAT)" : 'BON DE SORTIE (VENTE)'}
                  </div>
                  <div className="text-lg font-black font-mono mt-1 text-slate-900 dark:text-zinc-100">
                    N° {selectedBonForView.numero}
                  </div>
                  <div className="text-xs font-mono text-slate-500 dark:text-zinc-400 mt-0.5">
                    Date: {selectedBonForView.date}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                    Dépôt: {selectedBonForView.depotNom || 'Magasin Central'}
                  </div>
                </div>
              </div>

              {/* Tiers Box */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-900/80 border border-slate-200 dark:border-zinc-800">
                <span className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase block mb-1">
                  {selectedBonForView.type === 'BL_ACHAT' ? 'Fournisseur / Provenance :' : 'Client / Destinataire :'}
                </span>
                <div className="text-sm font-bold text-slate-900 dark:text-zinc-100">{selectedBonForView.tiersNom}</div>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-500 dark:text-zinc-400 mt-2">
                  {selectedBonForView.tiersNIF && <div>NIF: {selectedBonForView.tiersNIF}</div>}
                  {selectedBonForView.tiersRC && <div>RC: {selectedBonForView.tiersRC}</div>}
                </div>
              </div>

              {/* Table */}
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b-2 border-slate-300 dark:border-zinc-700 text-slate-600 dark:text-zinc-400 uppercase text-[11px] font-bold">
                    <th className="py-2.5 px-2">#</th>
                    <th className="py-2.5 px-2">Désignation</th>
                    <th className="py-2.5 px-2 text-center">Quantité</th>
                    <th className="py-2.5 px-2 text-right">Prix Unit. HT</th>
                    <th className="py-2.5 px-2 text-right">Montant HT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 font-mono">
                  {selectedBonForView.items?.map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-2 text-slate-400 dark:text-zinc-500">{idx + 1}</td>
                      <td className="py-2.5 px-2 font-sans font-medium text-slate-800 dark:text-zinc-200">{it.description}</td>
                      <td className="py-2.5 px-2 text-center text-slate-900 dark:text-zinc-100 font-bold">{it.quantity}</td>
                      <td className="py-2.5 px-2 text-right text-slate-700 dark:text-zinc-300">{Number(it.unitPrice).toLocaleString('fr-DZ')} DA</td>
                      <td className="py-2.5 px-2 text-right font-bold text-slate-900 dark:text-zinc-100">
                        {(Number(it.quantity) * Number(it.unitPrice)).toLocaleString('fr-DZ')} DA
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-300 dark:border-zinc-700 font-bold">
                    <td colSpan={2} className="py-3 px-2 uppercase text-slate-600 dark:text-zinc-400 text-[11px]">Totaux :</td>
                    <td className="py-3 px-2 text-center font-mono text-slate-900 dark:text-zinc-100">{selectedBonForView.totalQuantite} u.</td>
                    <td className="py-3 px-2 text-right text-slate-600 dark:text-zinc-400">Total HT :</td>
                    <td className="py-3 px-2 text-right font-mono text-slate-900 dark:text-zinc-100">
                      {Number(selectedBonForView.totalHT).toLocaleString('fr-DZ')} DA
                    </td>
                  </tr>
                </tfoot>
              </table>

              {/* Signatures */}
              <div className="grid grid-cols-3 gap-6 pt-10 border-t border-slate-200 dark:border-zinc-800 text-center text-xs">
                <div>
                  <div className="font-bold text-slate-700 dark:text-zinc-400">Le Magasinier</div>
                  <div className="h-16 border-b border-dashed border-slate-300 dark:border-zinc-700 mt-2"></div>
                  <div className="text-[10px] text-slate-500 dark:text-zinc-500 mt-1">{selectedBonForView.magasinier || 'Signature'}</div>
                </div>
                <div>
                  <div className="font-bold text-slate-700 dark:text-zinc-400">Le Transporteur</div>
                  <div className="h-16 border-b border-dashed border-slate-300 dark:border-zinc-700 mt-2"></div>
                  <div className="text-[10px] text-slate-500 dark:text-zinc-500 mt-1">Visa & Date</div>
                </div>
                <div>
                  <div className="font-bold text-slate-700 dark:text-zinc-400">Le Réceptionnaire</div>
                  <div className="h-16 border-b border-dashed border-slate-300 dark:border-zinc-700 mt-2"></div>
                  <div className="text-[10px] text-slate-500 dark:text-zinc-500 mt-1">Cachet & Signature</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Confirmation Stock Accounting Verification */}
      <ConfirmationStockModal
        isOpen={!!bonToComptabiliser}
        bon={bonToComptabiliser}
        comptes={comptes}
        isProcessing={!!isProcessingAction}
        onClose={() => setBonToComptabiliser(null)}
        onConfirm={handleConfirmStockAccounting}
      />

      {/* Confirm Delete Dialog */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-500 dark:text-rose-400">
              <AlertCircle className="w-6 h-6" />
              <h3 className="text-base font-bold text-slate-900 dark:text-zinc-100">Supprimer le Bon de Magasin ?</h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-zinc-400">
              Êtes-vous sûr de vouloir supprimer le bon <strong className="text-slate-900 dark:text-zinc-100 font-mono">{confirmDelete.numero}</strong> ?
              Si des écritures de stocks lui étaient associées, elles seront également supprimées.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                onClick={handleDeleteConfirmed}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer shadow-lg shadow-rose-600/20"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default BonsMagasin;
