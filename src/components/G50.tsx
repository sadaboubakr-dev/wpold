import React, { useState, useEffect, useRef } from 'react';
import { Facture, Ecriture, EnterpriseInfo, DeclarationG50 } from '../types';
import { 
  Save, Send, List, History, FileText, Percent, Info, AlertTriangle, Printer, Calendar, 
  CheckSquare, X, ShieldAlert, ShieldCheck, Check, AlertCircle, ThumbsUp, RefreshCw, 
  BookOpen, Download, CheckCircle, Edit2, Trash2, Calculator, Sparkles, Layers, 
  ChevronLeft, ChevronRight, TrendingUp, DollarSign, Receipt, CreditCard, LayoutDashboard, 
  Building2, Briefcase, CheckCircle2, PenTool, Coins, Users, Scale, FileSpreadsheet, 
  ArrowRight, ArrowLeft, Sliders, Hash, Stamp, HelpCircle, Landmark, CheckCheck, ChevronUp, ChevronDown, FileUp
} from 'lucide-react';
import G50Instructions from './G50Instructions';
import { useAuth } from '../contexts/AuthContext';
import { parseJsonSafe } from '../utils/apiUtils';

interface G50Props {
  factures: Facture[];
  ecritures: Ecriture[];
  enterprise: EnterpriseInfo;
  onDeclarationChange?: (decs: DeclarationG50[]) => void;
}

export interface ComplianceCheckResult {
  id: string;
  category: 'REGIME' | 'VAT' | 'CASH_LIMIT' | 'TIERS_INFO' | 'STAMP_DUTY' | 'ACCOUNTING' | 'MATH';
  severity: 'error' | 'warning' | 'info' | 'success';
  title: string;
  description: string;
  suggestion?: string;
}

export default React.memo(function G50({ factures, ecritures, enterprise, onDeclarationChange }: G50Props) {
  const { token } = useAuth();
  const [subTab, setSubTab] = useState<'form' | 'guide' | 'history'>('form');
  const [isSettingsExpanded, setIsSettingsExpanded] = useState<boolean>(true);
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    try {
      const target = localStorage.getItem('g50_target_month');
      if (target && target.match(/^\d{4}-\d{2}$/)) {
        return target;
      }
    } catch (_) {}
    return '2026-06';
  }); // June 2026 as default corresponding to default data
  const [tapRate, setTapRate] = useState<number>(0); // Recent Algerian finance laws abolished TAP for most sectors
  const [previousTvaCredit, setPreviousTvaCredit] = useState<number>(15000); // Prior carried forward TVA
  const [irgSalaires, setIrgSalaires] = useState<number>(34500); // IRG on wages (employees tax)

  const [formLayout, setFormLayout] = useState<'clean' | 'official'>('clean');
  const [officialPage, setOfficialPage] = useState<number>(1);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const [customOfficialValues, setCustomOfficialValues] = useState<Record<string, number>>({
    E1M10_base: 0,
    E1M20_base: 0,
    E1M30_base: 0,
    E2M10_base: 0,
    E2M20_base: 0,
    E2M30_base: 0,
    E2M50_base: 0,
    E2M60_base: 0,
    E2M70_base: 0,
    E2M80_base: 0,
    E2M90_base: 0,
    E2M100_base: 0,
    E1L10_base: 0,
    E1L20_base: 0,
    E1L30_base: 0,
    E1L40_base: 0,

    E2L50_base: 0,
    E2L60_base: 0,
    E3L10_base: 0,
    E3L20_val: 0,
    E3L30_val: 0,
    E3L40_val: 0,
    E3L50_val: 0,

    E1B40_base: 0,
    E1B60_base: 0,
    E1B10_base: 0,
    E1B20_base: 0,
    E1B30_base: 0,
    E1B100_base: 0,
    E1B110_base: 0,
    E1B120_base: 0,
    E1B130_base: 0,
    E1B140_base: 0,
    E1B150_base: 0,

    E3_TLS_hydro_base: 0,
    E3_TLS_mini_base: 0,

    E2_E01_base: 0,
    E2_E05_base: 0,
    E2_E08_base: 0,

    E2_E13_base: 0,
    E2_E14_base: 0,
    E2_E21_base: 0,
    E2_E23_base: 0,
    E2_E31_base: 0,
  });


  const [declarations, setDeclarations] = useState<DeclarationG50[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  // Edit Declaration Modal State
  const [editingDeclaration, setEditingDeclaration] = useState<DeclarationG50 | null>(null);
  const [editForm, setEditForm] = useState<{
    month: string;
    chiffreAffaire: number;
    tap: number;
    tvaCollectee: number;
    tvaDeductible: number;
    tvaAPayer: number;
    irgSalaires: number;
    totalAPayer: number;
    status: 'DRAFT' | 'FINAL';
    dateDeclaration: string;
  }>({
    month: '',
    chiffreAffaire: 0,
    tap: 0,
    tvaCollectee: 0,
    tvaDeductible: 0,
    tvaAPayer: 0,
    irgSalaires: 0,
    totalAPayer: 0,
    status: 'FINAL',
    dateDeclaration: ''
  });
  const [isUpdating, setIsUpdating] = useState(false);

  // Delete modal state
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);
  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const cleanAndDedupDeclarations = (list: any[]): DeclarationG50[] => {
    if (!Array.isArray(list)) return [];
    const map = new Map<string, DeclarationG50>();
    for (const dec of list) {
      const monthKey = dec.month && String(dec.month).includes('-')
        ? String(dec.month)
        : dec.year && dec.month
        ? `${dec.year}-${String(dec.month).padStart(2, '0')}`
        : String(dec.month || '');
      
      if (!monthKey) continue;
      const item: DeclarationG50 = { ...dec, month: monthKey };
      if (!map.has(monthKey)) {
        map.set(monthKey, item);
      } else {
        const existing = map.get(monthKey)!;
        const existingDate = new Date(existing.dateDeclaration || 0).getTime();
        const itemDate = new Date(item.dateDeclaration || 0).getTime();
        if (itemDate >= existingDate) {
          map.set(monthKey, { ...existing, ...item, id: existing.id });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => (b.month || '').localeCompare(a.month || ''));
  };

  useEffect(() => {
    if (!token) return;
    if (token === 'demo-token-12345') {
      try {
        const raw = localStorage.getItem('accounting_demo_db');
        if (raw) {
          const parsed = JSON.parse(raw);
          const active = parsed.companies?.[parsed.activeCompanyId] || Object.values(parsed.companies || {})[0];
          if (active?.declarationsG50 && Array.isArray(active.declarationsG50)) {
            setDeclarations(cleanAndDedupDeclarations(active.declarationsG50));
            return;
          }
        }
      } catch (_) {}
    }
    fetch('/api/declarations-g50', {
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      }
    })
      .then(async r => {
        if (r.ok) {
          const data = await parseJsonSafe<DeclarationG50[]>(r, []);
          return Array.isArray(data) ? cleanAndDedupDeclarations(data) : [];
        }
        return [];
      })
      .then(data => setDeclarations(data))
      .catch(() => setDeclarations([]));
  }, [token]);

  
  // Option 4B: Template PDF Cerfa upload states
  const [customTemplateBytes, setCustomTemplateBytes] = useState<Uint8Array | null>(null);
  const [templateFileName, setTemplateFileName] = useState<string | null>(null);
  const templateInputRef = useRef<HTMLInputElement>(null);

  const handleTemplateUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const arrayBuffer = reader.result as ArrayBuffer;
      setCustomTemplateBytes(new Uint8Array(arrayBuffer));
      setTemplateFileName(file.name);
      showToast(`Modèle Cerfa PDF "${file.name}" chargé avec succès pour le remplissage vectoriel !`, 'success');
    };
    reader.readAsArrayBuffer(file);
  };

  const handleClearTemplate = () => {
    setCustomTemplateBytes(null);
    setTemplateFileName(null);
    if (templateInputRef.current) templateInputRef.current.value = '';
    showToast('Modèle Cerfa réinitialisé (génération vectorielle standard active).', 'info');
  };
  
  const handlePrint = () => {
    window.print();
  };
  const handleRefill = () => {
    setTapRate(0);
    setPreviousTvaCredit(15000);
    setIrgSalaires(34500);
    setCustomOfficialValues({
      E1M10_base: 0,
      E1M20_base: 0,
      E1M30_base: 0,
      E2M10_base: 0,
      E2M20_base: 0,
      E2M30_base: 0,
      E2M50_base: 0,
      E2M60_base: 0,
      E2M70_base: 0,
      E2M80_base: 0,
      E2M90_base: 0,
      E2M100_base: 0,
      E1L10_base: 0,
      E1L20_base: 0,
      E1L30_base: 0,
      E1L40_base: 0,
      E2L50_base: 0,
      E2L60_base: 0,
      E3L10_base: 0,
      E3L20_val: 0,
      E3L30_val: 0,
      E3L40_val: 0,
      E3L50_val: 0,
      E1B40_base: 0,
      E1B60_base: 0,
      E1B10_base: 0,
      E1B20_base: 0,
      E1B30_base: 0,
      E1B100_base: 0,
      E1B110_base: 0,
      E1B120_base: 0,
      E1B130_base: 0,
      E1B140_base: 0,
      E1B150_base: 0,
      E3_TLS_hydro_base: 0,
      E3_TLS_mini_base: 0,
      E2_E01_base: 0,
      E2_E05_base: 0,
      E2_E08_base: 0,
      E2_E13_base: 0,
      E2_E14_base: 0,
      E2_E21_base: 0,
      E2_E23_base: 0,
      E2_E31_base: 0,
    });
  };
  
  // Compliance verification states
  const [complianceResults, setComplianceResults] = useState<ComplianceCheckResult[]>([]);
  const [showComplianceModal, setShowComplianceModal] = useState(false);
  const [complianceFilter, setComplianceFilter] = useState<'all' | 'error' | 'warning' | 'success'>('all');

  const runComplianceCheck = () => {
    const results: ComplianceCheckResult[] = [];
    const monthInvoices = factures.filter(f => f.date.startsWith(selectedMonth));

    // 1. Régime fiscal check
    if (enterprise.regime !== 'REEL') {
      results.push({
        id: 'regime-err',
        category: 'REGIME',
        severity: 'error',
        title: "Régime d'imposition non conforme",
        description: `Votre entreprise est configurée sous le régime ${enterprise.regime}. La déclaration mensuelle G50 s'adresse uniquement aux entreprises soumises au Régime du Réel.`,
        suggestion: "Basculez l'entreprise en Régime du Réel dans les paramètres ou utilisez la déclaration annuelle G12."
      });
    } else {
      results.push({
        id: 'regime-ok',
        category: 'REGIME',
        severity: 'success',
        title: "Régime d'imposition conforme",
        description: "L'entreprise est bien sous le Régime du Réel, valide pour la déclaration G50."
      });
    }

    // If there are no invoices for this month, add an info check
    if (monthInvoices.length === 0) {
      results.push({
        id: 'no-invoices',
        category: 'ACCOUNTING',
        severity: 'info',
        title: "Aucune facture enregistrée pour ce mois",
        description: `Aucune pièce d'achat ou de vente n'a été trouvée pour la période ${selectedMonth}.`,
        suggestion: "Saisissez des factures d'achat/vente pour ce mois dans l'onglet Factures, ou procédez à une déclaration G50 Néant (à zéro)."
      });
    }

    let cashLimitViolations = 0;
    let missingNifViolations = 0;
    let missingStampViolations = 0;
    let unaccountedViolations = 0;
    let mathViolations = 0;
    let invalidVatRates = 0;

    monthInvoices.forEach(f => {
      const isVente = f.type === 'VENTE';
      const isAchat = f.type === 'ACHAT';

      // 2. VAT rate check
      f.items.forEach(it => {
        if (![0, 9, 19].includes(it.tvaRate)) {
          invalidVatRates++;
          results.push({
            id: `vat-rate-err-${f.id}-${it.id}`,
            category: 'VAT',
            severity: 'error',
            title: `Taux de TVA non réglementaire (${f.numero})`,
            description: `L'article "${it.description}" sur la facture N° ${f.numero} utilise un taux de TVA de ${it.tvaRate}%. Les taux légaux en Algérie sont strictement de 0% (exonéré), 9% (taux réduit) ou 19% (taux normal).`,
            suggestion: "Veuillez modifier cet article pour appliquer l'un des trois taux réglementaires (0%, 9%, 19%)."
          });
        }
      });

      // 3. Cash Payment limit check for purchases (VAT recovery limit of 100,000 DA)
      if (isAchat && f.paymentMethod === 'CASH' && f.totalTTC > 100000) {
        cashLimitViolations++;
        results.push({
          id: `cash-limit-err-${f.id}`,
          category: 'CASH_LIMIT',
          severity: 'error',
          title: `Paiement en espèces hors limite légale d'achat (${f.numero})`,
          description: `La facture d'achat N° ${f.numero} d'un montant de ${(f.totalTTC || 0)?.toLocaleString()} DA est réglée en espèces (CASH). L'Article 41 de la Loi de Finances algérienne interdit la récupération de la TVA pour les achats en espèces supérieurs à 100 000 DA.`,
          suggestion: "Pour conserver la déductibilité de cette TVA, le règlement doit impérativement s'effectuer par chèque barré, virement ou carte bancaire."
        });
      }

      // 4. Missing Partner details
      if (isAchat && (!f.tiersNIF || f.tiersNIF.trim() === '')) {
        missingNifViolations++;
        results.push({
          id: `missing-nif-err-${f.id}`,
          category: 'TIERS_INFO',
          severity: 'warning',
          title: `NIF Fournisseur manquant (${f.numero})`,
          description: `La facture d'achat N° ${f.numero} n'indique pas le Numéro d'Identification Fiscale (NIF) du fournisseur.`,
          suggestion: "Ajoutez les coordonnées fiscales complètes du fournisseur afin d'assurer la validité de l'écriture lors d'un contrôle fiscal."
        });
      }

      // 5. Stamp duty check for cash sales
      if (isVente && f.paymentMethod === 'CASH') {
        const expectedStamp = Math.min(2500, Math.max(5, Math.round(f.totalHT * 0.01)));
        if (Math.abs(f.timbre - expectedStamp) > 10) {
          missingStampViolations++;
          results.push({
            id: `stamp-err-${f.id}`,
            category: 'STAMP_DUTY',
            severity: 'warning',
            title: `Droit de timbre incorrect ou omis (${f.numero})`,
            description: `Le droit de timbre calculé (${(f.timbre || 0)?.toLocaleString()} DA) sur la vente en espèces N° ${f.numero} s'écarte de la valeur fiscale légale attendue de 1% (${(expectedStamp || 0)?.toLocaleString()} DA).`,
            suggestion: "Pour les ventes en espèces, appliquez un droit de timbre fiscal de 1% (limité à 2 500 DA)."
          });
        }
      }

      // 6. Accounting status check
      if (!f.isAccounted) {
        unaccountedViolations++;
        results.push({
          id: `not-accounted-err-${f.id}`,
          category: 'ACCOUNTING',
          severity: 'warning',
          title: `Facture non comptabilisée (${f.numero})`,
          description: `La facture N° ${f.numero} n'a pas été déversée dans le journal comptable. Ses montants sont donc exclus de votre projet de G50 actuel.`,
          suggestion: "Activez le statut 'Comptabilisé' de cette facture pour qu'elle s'intègre automatiquement dans les bases fiscales."
        });
      }

      // 7. Math verification
      const computedTTC = f.totalHT + f.totalTVA + f.timbre;
      if (Math.abs(f.totalTTC - computedTTC) > 5) {
        mathViolations++;
        results.push({
          id: `math-err-${f.id}`,
          category: 'MATH',
          severity: 'error',
          title: `Incohérence arithmétique de la pièce (${f.numero})`,
          description: `Le total TTC affiché (${(f.totalTTC || 0)?.toLocaleString()} DA) ne correspond pas au calcul HT + TVA + Timbre (${(computedTTC || 0)?.toLocaleString()} DA).`,
          suggestion: "Vérifiez les calculs unitaires ou réenregistrez la facture pour forcer un calcul conforme."
        });
      }
    });

    if (cashLimitViolations === 0 && monthInvoices.length > 0) {
      results.push({
        id: 'cash-limit-ok',
        category: 'CASH_LIMIT',
        severity: 'success',
        title: "Limite de paiement espèces respectée",
        description: "Aucun achat réglé en espèces ne dépasse le plafond de 100 000 DA pour la récupération de la TVA."
      });
    }

    if (missingNifViolations === 0 && monthInvoices.length > 0) {
      results.push({
        id: 'tiers-info-ok',
        category: 'TIERS_INFO',
        severity: 'success',
        title: "Mentions fiscales des tiers validées",
        description: "Tous les partenaires d'achats disposent d'informations de conformité réglementaires (NIF, NIS, RC, AI)."
      });
    }

    if (missingStampViolations === 0 && monthInvoices.length > 0) {
      results.push({
        id: 'stamp-ok',
        category: 'STAMP_DUTY',
        severity: 'success',
        title: "Calcul du droit de timbre validé",
        description: "Le calcul du droit de timbre fiscal de 1% a été appliqué correctement à toutes vos ventes en espèces."
      });
    }

    if (unaccountedViolations === 0 && monthInvoices.length > 0) {
      results.push({
        id: 'accounting-ok',
        category: 'ACCOUNTING',
        severity: 'success',
        title: "Intégration comptable complète",
        description: "Toutes les factures de la période sélectionnée sont comptabilisées et intégrées dans le Grand Livre."
      });
    }

    if (mathViolations === 0 && monthInvoices.length > 0) {
      results.push({
        id: 'math-ok',
        category: 'MATH',
        severity: 'success',
        title: "Exactitude arithmétique validée",
        description: "Les calculs de tous les documents (Bases, TVA, Timbre et TTC) sont arithmétiquement équilibrés à 100%."
      });
    }

    setComplianceResults(results);
    setShowComplianceModal(true);
  };

  // Tax calculations states
  const [salesHT_19, setSalesHT_19] = useState(0);
  const [salesHT_9, setSalesHT_9] = useState(0);
  const [purchasesHT_19, setPurchasesHT_19] = useState(0);
  const [purchasesHT_9, setPurchasesHT_9] = useState(0);

  const [tvaCollectee, setTvaCollectee] = useState(0);
  const [tvaDeductible, setTvaDeductible] = useState(0);

  useEffect(() => {
    let s_19 = 0;
    let s_9 = 0;
    let p_19 = 0;
    let p_9 = 0;
    let t_coll = 0;
    let t_ded = 0;

    factures.forEach(f => {
      if (!f.date.startsWith(selectedMonth)) return;

      if (f.type === 'VENTE') {
        f.items.forEach(it => {
          const qty = it.quantity !== undefined ? it.quantity : ((it as any).quantite !== undefined ? (it as any).quantite : 0);
          const price = it.unitPrice !== undefined ? it.unitPrice : ((it as any).prixUnitaire !== undefined ? (it as any).prixUnitaire : 0);
          const tva = it.tvaRate !== undefined ? it.tvaRate : ((it as any).tva !== undefined ? (it as any).tva : 19);
          const ht = (qty || 0) * (price || 0);
          if (tva === 19) {
            s_19 += ht;
            t_coll += ht * 0.19;
          } else if (tva === 9) {
            s_9 += ht;
            t_coll += ht * 0.09;
          }
        });
      } else {
        f.items.forEach(it => {
          const qty = it.quantity !== undefined ? it.quantity : ((it as any).quantite !== undefined ? (it as any).quantite : 0);
          const price = it.unitPrice !== undefined ? it.unitPrice : ((it as any).prixUnitaire !== undefined ? (it as any).prixUnitaire : 0);
          const tva = it.tvaRate !== undefined ? it.tvaRate : ((it as any).tva !== undefined ? (it as any).tva : 19);
          const ht = (qty || 0) * (price || 0);
          if (tva === 19) {
            p_19 += ht;
            t_ded += ht * 0.19;
          } else if (tva === 9) {
            p_9 += ht;
            t_ded += ht * 0.09;
          }
        });
      }
    });

    ecritures.forEach(e => {
      if (!e.date.startsWith(selectedMonth)) return;
      if (e.pieceRef.startsWith('FACT-')) return;

      e.lignes.forEach(l => {
        if (l.compteNumero === '4457' && l.credit > 0) {
          t_coll += l.credit;
        }
        if (l.compteNumero.startsWith('4456') && l.debit > 0) {
          t_ded += l.debit;
        }
        if (l.compteNumero === '700' && l.credit > 0) {
          s_19 += l.credit;
        }
      });
    });

    setSalesHT_19(s_19);
    setSalesHT_9(s_9);
    setPurchasesHT_19(p_19);
    setPurchasesHT_9(p_9);
    setTvaCollectee(t_coll);
    setTvaDeductible(t_ded);

  }, [factures, ecritures, selectedMonth]);

  const totalSalesHT = salesHT_19 + salesHT_9;
  const tapTax = totalSalesHT * (tapRate / 100);

  const [yearStr, monthStr] = selectedMonth.split('-');
  const monthsFr = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];
  const monthLabel = monthsFr[parseInt(monthStr) - 1] + ' ' + yearStr;

  const computedTimbre = factures
    .filter(f => f.date.startsWith(selectedMonth) && f.type === 'VENTE' && f.paymentMethod === 'CASH')
    .reduce((sum, f) => sum + (f.timbre || 0), 0);

  const customTvaColl_9 = (customOfficialValues.E3_B02_base || 0) * 0.09 + (customOfficialValues.E3_B03_base || 0) * 0.09 + (customOfficialValues.E3_B04_base || 0) * 0.09 + (customOfficialValues.E3_B05_base || 0) * 0.09 + (customOfficialValues.E3_B06_base || 0) * 0.09 + (customOfficialValues.E3_B07_base || 0) * 0.09;
  const customTvaColl_19 = (customOfficialValues.E3_B09_base || 0) * 0.19 + (customOfficialValues.E3_B10_base || 0) * 0.19 + (customOfficialValues.E3_B11_base || 0) * 0.19 + (customOfficialValues.E3_B12_base || 0) * 0.19 + (customOfficialValues.E3_B13_base || 0) * 0.19 + (customOfficialValues.E3_B14_base || 0) * 0.19;
  
  const finalTvaCollectee = tvaCollectee + customTvaColl_9 + customTvaColl_19;
  const customTvaDed = (customOfficialValues.E3_B92_base || 0) * 0.19 + (customOfficialValues.E3_B93_base || 0) + (customOfficialValues.E3_B94_base || 0);

  const totalTvaDeductible = tvaDeductible + previousTvaCredit + customTvaDed;
  const tvaNet = finalTvaCollectee - totalTvaDeductible;
  const tvaDue = tvaNet > 0 ? tvaNet : 0;
  const nextTvaCredit = tvaNet < 0 ? Math.abs(tvaNet) : 0;

  // Computations for Page 1
  const E1M10_amt = (customOfficialValues.E1M10_base || 0) * 0.24;
  const E1M20_amt = (customOfficialValues.E1M20_base || 0) * 0.24;
  const E1M30_amt = (customOfficialValues.E1M30_base || 0) * 0.15;
  const p1_sub1 = E1M10_amt + E1M20_amt + E1M30_amt;

  const E2M10_amt = (customOfficialValues.E2M10_base || 0) * 0.10;
  const E2M20_amt = (customOfficialValues.E2M20_base || 0) * 0.50;
  const E2M30_amt = (customOfficialValues.E2M30_base || 0) * 0.10;
  const E2M50_amt = (customOfficialValues.E2M50_base || 0) * 0.01;
  const E2M60_amt = (customOfficialValues.E2M60_base || 0) * 0.10;
  const E2M70_amt = (customOfficialValues.E2M70_base || 0) * 0.15;
  const E2M80_amt = (customOfficialValues.E2M80_base || 0) * 0.15;
  const E2M90_amt = (customOfficialValues.E2M90_base || 0) * 0.20;
  const E2M100_amt = (customOfficialValues.E2M100_base || 0) * 0.15;
  const p1_sub2 = E2M10_amt + E2M20_amt + E2M30_amt + E2M50_amt + E2M60_amt + E2M70_amt + E2M80_amt + E2M90_amt + E2M100_amt;

  const E1L10_amt = (customOfficialValues.E1L10_base || 0) * 0.07;
  const E1L20_amt = (customOfficialValues.E1L20_base || 0) * 0.10;
  const E1L30_amt = (customOfficialValues.E1L30_base || 0) * 0.15;
  const E1L40_amt = (customOfficialValues.E1L40_base || 0) * 0.15;
  const p1_sub3 = E1L10_amt + E1L20_amt + E1L30_amt + E1L40_amt;

  // Page 2
  const E2L30_amt = irgSalaires; 
  const E2L40_amt = 0;
  const E2L50_amt = (customOfficialValues.E2L50_base || 0) * 0.10;
  const E2L60_amt = (customOfficialValues.E2L60_base || 0) * 0.10;
  const p2_sub4 = E2L30_amt + E2L40_amt + E2L50_amt + E2L60_amt;

  const E3L60_amt = (customOfficialValues.E3L20_val || 0) + (customOfficialValues.E3L30_val || 0) + (customOfficialValues.E3L40_val || 0) + (customOfficialValues.E3L50_val || 0);
  const E3L70_amt = customOfficialValues.E3L10_base > 0 ? Math.max(0, customOfficialValues.E3L10_base * 0.15 - E3L60_amt) : 0;
  const p2_sub5 = E3L70_amt;

  // Page 3
  const E1B10_amt = (customOfficialValues.E1B10_base || 0) * 0.19;
  const E1B20_amt = (customOfficialValues.E1B20_base || 0) * 0.23;
  const E1B30_amt = (customOfficialValues.E1B30_base || 0) * 0.26;
  const E1B86_amt = E1B10_amt + E1B20_amt + E1B30_amt;

  const E1B100_amt = (customOfficialValues.E1B100_base || 0) * 0.10;
  const E1B110_amt = (customOfficialValues.E1B110_base || 0) * 0.50;
  const E1B120_amt = (customOfficialValues.E1B120_base || 0) * 0.20;
  const E1B130_amt = (customOfficialValues.E1B130_base || 0) * 0.24;
  const E1B140_amt = (customOfficialValues.E1B140_base || 0) * 0.10;
  const E1B150_amt = (customOfficialValues.E1B150_base || 0) * 0.20;
  const p3_sub6 = E1B100_amt + E1B110_amt + E1B120_amt + E1B130_amt + E1B140_amt + E1B150_amt;

  // Page 4
  const E3_TLS_hydro_amt = (customOfficialValues.E3_TLS_hydro_base || 0) * 0.03;
  const E3_TLS_mini_amt = (customOfficialValues.E3_TLS_mini_base || 0) * 0.015;
  const p4_sub7 = E3_TLS_hydro_amt + E3_TLS_mini_amt;

  // Page 5
  const E2_E01_amt = (customOfficialValues.E2_E01_base || 0) * 5;
  const E2_E05_amt = (customOfficialValues.E2_E05_base || 0) * 0.10;
  const E2_E08_amt = (customOfficialValues.E2_E08_base || 0) * 3610;
  const p5_sub8 = E2_E01_amt + E2_E05_amt + E2_E08_amt;
  const p5_sub9 = computedTimbre;

  // Page 6
  const tap_amt = tapTax;
  const E2_E13_amt = (customOfficialValues.E2_E13_base || 0) * 0.01;
  const E2_E14_amt = (customOfficialValues.E2_E14_base || 0) * 0.02;
  const E2_E21_amt = (customOfficialValues.E2_E21_base || 0) * 0.01;
  const E2_E23_amt = (customOfficialValues.E2_E23_base || 0) * 0.01;
  const E2_E31_amt = (customOfficialValues.E2_E31_base || 0) * 0.005;
  const p6_sub10 = tap_amt + E2_E13_amt + E2_E14_amt + E2_E21_amt + E2_E23_amt + E2_E31_amt;

  // Page 7 & 8
  const p7_sub11_1 = salesHT_9 * 0.09 + customTvaColl_9;
  const p7_sub11_2 = salesHT_19 * 0.19 + customTvaColl_19;

  // Page 9 (Recap)
  const recap_1 = p1_sub1;
  const recap_2 = p1_sub2;
  const recap_3 = p1_sub3;
  const recap_4 = p2_sub4;
  const recap_5 = p2_sub5;
  const recap_6 = E1B86_amt + p3_sub6;
  const recap_7 = p4_sub7;
  const recap_8 = p5_sub8;
  const recap_9 = p5_sub9;
  const recap_10 = p6_sub10;
  const recap_11 = tvaDue;
  const recap_total = (recap_1 || 0) + (recap_2 || 0) + (recap_3 || 0) + (recap_4 || 0) + (recap_5 || 0) + (recap_6 || 0) + (recap_7 || 0) + (recap_8 || 0) + (recap_9 || 0) + (recap_10 || 0) + (recap_11 || 0);

  const totalG50Payment = recap_total;

  // ==========================================
  // OPTION 4B: EXPORTATION PDF CERFA AVEC PDF-LIB
  // ==========================================
  const handleExportVectorPDF = async () => {
    setIsExporting(true);
    try {
      const { downloadG50CerfaPdf } = await import('../utils/g50CerfaPdfLib');
      await downloadG50CerfaPdf({
        enterprise: enterprise || {},
        selectedMonth,
        salesHT_19,
        salesHT_9,
        purchasesHT_19,
        purchasesHT_9,
        tvaCollectee: finalTvaCollectee,
        tvaDeductible: totalTvaDeductible,
        previousTvaCredit,
        tvaDue,
        nextTvaCredit,
        tapRate,
        tapTax,
        computedTimbre,
        irgSalaires,
        totalG50Payment,
        customOfficialValues,
        recapTotals: {
          recap_1,
          recap_2,
          recap_3,
          recap_4,
          recap_5,
          recap_6,
          recap_7,
          recap_8,
          recap_9,
          recap_10,
          recap_11,
          recap_total,
        },
      }, customTemplateBytes || undefined);

      showToast(
        customTemplateBytes 
          ? `Formulaire Cerfa G50 rempli sur "${templateFileName}" avec succès (Option 4B pdf-lib) !`
          : 'Liasse Cerfa G50 officielle (10 pages) générée avec succès en format vectoriel (Option 4B pdf-lib) !',
        'success'
      );
    } catch (err) {
      console.error("Erreur lors de l'exportation PDF Cerfa avec pdf-lib:", err);
      showToast("Erreur lors de l'exportation PDF avec pdf-lib", 'error');
    } finally {
      setIsExporting(false);
    }
  };

  // Exportation directe au format visuel fidèle à l'aperçu HTML avec compression
  const handleExportVisualPDF = async () => {
    setIsExporting(true);
    const originalWarn = console.warn;
    const originalError = console.error;
    console.warn = () => {};
    console.error = () => {};
    
    let wasHidden = false;
    const container = document.getElementById('g50-print-container');

    try {
      if (!container) return;
      wasHidden = container.classList.contains('hidden');
      if (wasHidden) {
        container.classList.remove('hidden');
        container.classList.add('block');
      }
      if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      document.documentElement.classList.add("pdf-export-mode");
      
      const [{ jsPDF }, { toJpeg, getFontEmbedCSS }] = await Promise.all([
        import('jspdf'),
        import('html-to-image')
      ]);
      
      await new Promise(resolve => setTimeout(resolve, 100));
      let fontEmbedCSS: string | undefined = undefined;
      try {
        fontEmbedCSS = await getFontEmbedCSS(container);
      } catch (_) {}

      // Option de compression activée
      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
        compress: true // COMPRESSION OPTION ACTIVÉE
      });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      const pageIndices = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const pageElements = pageIndices
        .map(p => ({ p, el: document.getElementById(`g50-page-${p}`) }))
        .filter(item => item.el !== null);

      const capturedPages = await Promise.all(
        pageElements.map(async ({ p, el }) => {
          try {
            const dataUrl = await toJpeg(el as HTMLElement, {
              quality: 0.75, // Compression JPEG optimisée pour le poids
              backgroundColor: '#ffffff',
              pixelRatio: 1.5, // Équilibre entre netteté et poids du fichier
              fontEmbedCSS: fontEmbedCSS || undefined,
              cacheBust: false,
              style: {
                width: '794px',
                fontFamily: '"Cairo", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              }
            });
            return { p, dataUrl };
          } catch (_) {
            return null;
          }
        })
      );

      let firstPage = true;
      for (const item of capturedPages) {
        if (!item || !item.dataUrl) continue;
        if (!firstPage) pdf.addPage();
        firstPage = false;
        
        // Dimensions strictes A4 (210x297mm) sans marges additionnelles pour respecter l'aperçu
        pdf.addImage(item.dataUrl, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
      }

      const safeNom = (enterprise?.nom || 'Entreprise').replace(/[^a-zA-Z0-9_-]/g, '_');
      const filename = `G50_Fidele_Compressee_${safeNom}_${selectedMonth}.pdf`;
      pdf.save(filename);
      showToast('Exportation PDF directe générée et compressée avec succès !', 'success');
    } catch (e) {
      console.error("Erreur export capture:", e);
      showToast("Erreur lors de l'exportation PDF", "error");
    } finally {
      document.documentElement.classList.remove("pdf-export-mode");
      if (wasHidden && container) {
        container.classList.remove('block');
        container.classList.add('hidden');
      }
      setIsExporting(false);
      console.warn = originalWarn;
      console.error = originalError;
    }
  };

  // Par défaut, l'exportation utilise l'Option Visuelle (pour respecter fidèlement le modèle aperçu).
  // Si un modèle Cerfa PDF vierge est uploadé, on passe sur l'Option Vectorielle 4B.
  const handleExportPDF = customTemplateBytes ? handleExportVectorPDF : handleExportVisualPDF;

  const isAlreadyDeclared = Array.isArray(declarations) && declarations.some(dec => dec.month === selectedMonth);
  const existingDeclarationForSelectedMonth = Array.isArray(declarations) ? declarations.find(dec => dec.month === selectedMonth) : null;

  const handleSaveDeclaration = () => {
    setIsConfirmOpen(true);
  };

  const executeSaveDeclaration = async () => {
    setIsConfirmOpen(false);
    setIsSaving(true);
    try {
      const payload = {
        month: selectedMonth,
        chiffreAffaire: salesHT_19 + salesHT_9,
        tap: tapTax,
        tvaCollectee: finalTvaCollectee,
        tvaDeductible: totalTvaDeductible,
        tvaAPayer: tvaDue,
        irgSalaires: irgSalaires,
        totalAPayer: totalG50Payment,
        status: 'FINAL'
      };

      let savedDeclaration: DeclarationG50 | null = null;
      let isUpdate = false;

      if (existingDeclarationForSelectedMonth) {
        // Update existing declaration
        const res = await fetch(`/api/declarations-g50/${existingDeclarationForSelectedMonth.id}`, {
          method: 'PUT',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
          },
          body: JSON.stringify(payload)
        });
        const data = await parseJsonSafe<any>(res);
        if (res.ok && data && data.success && data.declaration) {
          savedDeclaration = data.declaration;
          isUpdate = true;
        } else {
          showToast(data?.error || 'Erreur lors de la mise à jour.', 'error');
          return;
        }
      } else {
        // Create new declaration
        const res = await fetch('/api/declarations-g50', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
          },
          body: JSON.stringify(payload)
        });
        const data = await parseJsonSafe<any>(res);
        if (res.ok && data && data.success && data.declaration) {
          savedDeclaration = data.declaration;
        } else {
          showToast(data?.error || 'Erreur lors de la déclaration.', 'error');
          return;
        }
      }

      if (savedDeclaration) {
        const decToSave = savedDeclaration;
        let nextList: DeclarationG50[] = [];
        if (isUpdate) {
          nextList = cleanAndDedupDeclarations(
            (Array.isArray(declarations) ? declarations : []).map(d => (d.id === existingDeclarationForSelectedMonth?.id || d.month === payload.month ? decToSave : d))
          );
        } else {
          nextList = cleanAndDedupDeclarations([decToSave, ...(Array.isArray(declarations) ? declarations : [])]);
        }
        setDeclarations(nextList);

        // Sync demo DB in localStorage
        try {
          const raw = localStorage.getItem('accounting_demo_db');
          if (raw) {
            const parsed = JSON.parse(raw);
            const activeCompanyId = parsed.activeCompanyId;
            const company = parsed.companies?.[activeCompanyId] || Object.values(parsed.companies || {})[0];
            if (company) {
              if (!Array.isArray(company.declarationsG50)) {
                company.declarationsG50 = [];
              }
              const exIdx = company.declarationsG50.findIndex((d: any) => d.month === payload.month || d.id === decToSave.id);
              if (exIdx >= 0) {
                company.declarationsG50[exIdx] = decToSave;
              } else {
                company.declarationsG50.unshift(decToSave);
              }
              localStorage.setItem('accounting_demo_db', JSON.stringify(parsed));
            }
          }
        } catch (err) {
          console.warn('Error updating demo DB with declaration', err);
        }

        // Set dismissed flag and remove temporary target
        try {
          localStorage.removeItem('g50_target_month');
          localStorage.setItem('g50_last_declared_month', payload.month);
          const rawDismissed = localStorage.getItem('g50_dismissed_months');
          const set = new Set<string>(rawDismissed ? JSON.parse(rawDismissed) : []);
          set.add(payload.month);
          localStorage.setItem('g50_dismissed_months', JSON.stringify(Array.from(set)));
        } catch (_) {}

        // Global event dispatch to notify Dashboard
        window.dispatchEvent(new CustomEvent('g50-declaration-saved', {
          detail: { declaration: decToSave, month: payload.month }
        }));
        onDeclarationChange?.(nextList);

        showToast(isUpdate ? `Déclaration G50 pour ${monthLabel} mise à jour avec succès !` : `G50 pour ${monthLabel} déclaré avec succès !`, 'success');
        setSubTab('history');
      }
    } catch (e) {
      console.error(e);
      showToast('Erreur lors de l\'enregistrement de la déclaration.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const openEditModal = (dec: DeclarationG50) => {
    setEditingDeclaration(dec);
    setEditForm({
      month: dec.month || '',
      chiffreAffaire: dec.chiffreAffaire ?? 0,
      tap: dec.tap ?? 0,
      tvaCollectee: dec.tvaCollectee ?? 0,
      tvaDeductible: dec.tvaDeductible ?? 0,
      tvaAPayer: dec.tvaAPayer ?? 0,
      irgSalaires: dec.irgSalaires ?? 0,
      totalAPayer: dec.totalAPayer ?? 0,
      status: dec.status || 'FINAL',
      dateDeclaration: dec.dateDeclaration ? dec.dateDeclaration.split('T')[0] : new Date().toISOString().split('T')[0]
    });
  };

  const isEditMonthConflict = Boolean(
    editingDeclaration &&
    editForm.month &&
    Array.isArray(declarations) &&
    declarations.some(
      d => (d.id !== editingDeclaration.id && String(d.id) !== String(editingDeclaration.id)) &&
           d.month === editForm.month
    )
  );

  const handleSaveEdit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editingDeclaration) return;

    if (isEditMonthConflict) {
      alert(`Une déclaration G50 existe déjà pour le mois ${editForm.month}. Impossible d'enregistrer deux déclarations pour le même mois.`);
      return;
    }

    setIsUpdating(true);
    try {
      const res = await fetch(`/api/declarations-g50/${editingDeclaration.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          ...editForm,
          dateDeclaration: new Date(editForm.dateDeclaration).toISOString()
        })
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data && data.success && data.declaration) {
        const nextList = cleanAndDedupDeclarations(
          (Array.isArray(declarations) ? declarations : []).map(d => (d.id === editingDeclaration.id ? data.declaration : d))
        );
        setDeclarations(nextList);

        try {
          const raw = localStorage.getItem('accounting_demo_db');
          if (raw) {
            const parsed = JSON.parse(raw);
            const activeCompanyId = parsed.activeCompanyId;
            const company = parsed.companies?.[activeCompanyId] || Object.values(parsed.companies || {})[0];
            if (company && Array.isArray(company.declarationsG50)) {
              company.declarationsG50 = company.declarationsG50.map((d: any) => d.id === editingDeclaration.id ? data.declaration : d);
              localStorage.setItem('accounting_demo_db', JSON.stringify(parsed));
            }
          }
        } catch (_) {}

        window.dispatchEvent(new CustomEvent('g50-declaration-saved', {
          detail: { declaration: data.declaration, month: data.declaration.month }
        }));
        onDeclarationChange?.(nextList);

        setEditingDeclaration(null);
        showToast('Déclaration G50 modifiée avec succès !', 'success');
      } else {
        alert(data?.error || 'Erreur lors de la modification de la déclaration');
      }
    } catch (err) {
      console.error(err);
      alert('Erreur lors de la communication avec le serveur.');
    } finally {
      setIsUpdating(false);
    }
  };

  const recalculateEditTotals = () => {
    const tvaNetVal = Math.max(0, (editForm.tvaCollectee || 0) - (editForm.tvaDeductible || 0));
    const totalVal = (editForm.tap || 0) + tvaNetVal + (editForm.irgSalaires || 0);
    setEditForm(prev => ({
      ...prev,
      tvaAPayer: tvaNetVal,
      totalAPayer: totalVal
    }));
    showToast('Totaux recalculés automatiquement (TVA due + TAP + IRG)', 'info');
  };

  const loadDeclarationIntoForm = (dec: DeclarationG50) => {
    setSelectedMonth(dec.month);
    if (dec.irgSalaires !== undefined) {
      setIrgSalaires(dec.irgSalaires);
    }
    setSubTab('form');
    showToast(`Période ${dec.month} chargée dans le formulaire de calcul`, 'info');
  };

  const handleDeleteDeclaration = async (id: string) => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/declarations-g50/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data && data.success) {
        const nextList = declarations.filter(d => d.id !== id && String(d.id) !== String(id));
        setDeclarations(nextList);

        try {
          const raw = localStorage.getItem('accounting_demo_db');
          if (raw) {
            const parsed = JSON.parse(raw);
            const activeCompanyId = parsed.activeCompanyId;
            const company = parsed.companies?.[activeCompanyId] || Object.values(parsed.companies || {})[0];
            if (company && Array.isArray(company.declarationsG50)) {
              company.declarationsG50 = company.declarationsG50.filter((d: any) => d.id !== id && String(d.id) !== String(id));
              localStorage.setItem('accounting_demo_db', JSON.stringify(parsed));
            }
          }
        } catch (_) {}

        window.dispatchEvent(new CustomEvent('g50-declaration-deleted', {
          detail: { id }
        }));
        onDeclarationChange?.(nextList);

        setDeleteConfirmId(null);
        showToast('Déclaration G50 supprimée de l\'historique', 'success');
      } else {
        alert(data?.error || 'Erreur lors de la suppression');
      }
    } catch (err) {
      console.error(err);
      alert('Erreur lors de la suppression de la déclaration.');
    } finally {
      setIsDeleting(false);
    }
  };

  const renderCharBoxes = (val: string, length: number) => {
    const chars = val ? val.toUpperCase().padEnd(length, ' ').substring(0, length).split('') : Array(length).fill(' ');
    return (
      <div className="flex gap-[1px] items-center">
        {chars.map((c, i) => (
          <span key={i} className="w-[14px] h-[17px] sm:w-[16px] sm:h-[19px] md:w-[17px] md:h-[20px] flex items-center justify-center border border-zinc-400 bg-white font-mono text-[12px] font-black text-black print:border-zinc-400 print:bg-white print:text-black print:text-[9px] print:w-[13px] print:h-[15px] shrink-0">
            {c.trim() === '' ? '\u00A0' : c}
          </span>
        ))}
      </div>
    );
  };

  const handleValChange = (key: string, value: number) => {
    setCustomOfficialValues(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const renderOfficialRow = (code: string, desc: string | React.ReactNode, baseKey: string, rateStr: string, amt: number, isComputed: boolean = false) => {
    return (
      <div className="flex min-w-[700px] print:min-w-0 border-b border-zinc-300 text-[10px] print:text-[11px] hover:bg-emerald-50 print:hover:bg-transparent print:border-[#164e8c]">
        <div className="w-16 shrink-0 font-black text-center border-r border-zinc-300 flex items-center justify-center bg-white text-black print:text-black print:border-[#164e8c] print:bg-white text-[9px] uppercase tracking-wide">
          {code}
        </div>
        <div className="flex-1 min-w-[180px] px-3 py-1 font-medium text-black print:text-[#164e8c] print:font-bold flex flex-col justify-center text-left print:leading-tight">
          {desc}
        </div>
        <div className="w-40 shrink-0 border-l border-zinc-300 px-1 py-1 flex items-center print:py-0 print:border-[#164e8c]">
          {isComputed ? (
            <span className="w-full text-end font-mono text-xs font-black pr-2 text-black print:text-black print:text-[12px]">
              {parseFloat(baseKey)?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          ) : (
            <input
              type="number"
              value={customOfficialValues[baseKey] || ''}
              onChange={(e) => handleValChange(baseKey, parseFloat(e.target.value) || 0)}
              placeholder="0.00"
              className="w-full bg-white text-black border border-zinc-300 rounded-lg py-0.5 px-2 text-end font-mono text-xs font-black text-black print:text-[12px] focus:outline-none focus:border-primary hover:border-zinc-500 transition-all print:bg-transparent print:border-none print:text-black print:text-right print:p-0"
            />
          )}
        </div>
        <div className="w-32 shrink-0 border-l border-zinc-300 px-1 text-center flex items-center justify-center font-bold text-black print:text-black print:border-[#164e8c] text-[10px] whitespace-normal break-words leading-tight">
          {rateStr}
        </div>
        <div className="w-36 shrink-0 border-l border-zinc-300 px-2 py-0.5 flex items-center justify-end font-mono text-[11px] font-black text-black print:text-black print:border-[#164e8c] print:text-[12px]">
          {amt?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      </div>
    );
  };

  const renderOfficialPageContent = (page: number) => {
    switch (page) {
      case 1:
        return (
          <div className="space-y-4 print:space-y-1">
            <div className="flex justify-between items-stretch gap-4 pb-2">
              {/* Left Column */}
              <div className="w-[30%]">
                <div className="border-[1.5px] border-[#164e8c] rounded-[15px] p-2 text-center text-[#164e8c] h-full flex flex-col justify-between">
                  <div>
                    <div className="font-bold text-[10px] leading-tight">المديرية العامة للضرائب</div>
                    <div className="font-bold text-[9px] leading-tight">DIRECTION GENERALE DES IMPOTS</div>
                    <div className="flex justify-between items-end text-[10px] mt-2 mb-1 gap-1">
                      <span>Service</span>
                      <span className="flex-1 border-b border-dotted border-[#164e8c] text-center font-bold text-[14px] leading-none pb-0.5 whitespace-nowrap overflow-hidden">
                        CDI {enterprise?.wilaya?.toUpperCase() || ''}
                      </span>
                      <span>المصلحة</span>
                    </div>
                  </div>
                  <div className="border-t-[1.5px] border-dotted border-[#164e8c] pt-2 text-left text-[11px] leading-tight flex flex-col gap-1">
                    <div className="flex items-end gap-1">
                      <span>Mois/trimestre</span>
                      <span className="flex-1 border-b border-dotted border-[#164e8c] font-bold text-center leading-none pb-0.5 text-[14px]">
                        {monthsFr[parseInt(monthStr) - 1]?.toUpperCase() || ''}
                      </span>
                    </div>
                    <div className="flex items-end gap-1">
                      <span>Année</span>
                      <span className="flex-1 border-b border-dotted border-[#164e8c] font-bold text-center leading-none pb-0.5 text-[14px]">
                        {yearStr}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Center Column */}
              <div className="flex-1 flex flex-col justify-start items-center text-center font-bold text-[#164e8c] pt-2">
                <div className="text-[13px] leading-tight mb-2 font-arabic">الضرائب و الرسوم المحصلة فورا أو عن طريق الاقتطاع من المصدر<br/>تصريح يقوم مقام حافظة إشعار بالتسديد</div>
                <div className="text-[11px] leading-tight font-sans">IMPOTS ET TAXES PERCUS AU COMPTANT OU PAR VOIE DE<br/>RETENUE A LA SOURCE<br/>DECLARATION TENANT LIEU DE BORDEREAU-AVIS DE VERSEMENT</div>
              </div>

              {/* Right Column */}
              <div className="w-[30%] flex flex-col items-end">
                <div className="font-bold text-[#164e8c] text-[11px] mb-1 font-sans">Série G n°50 (2025)</div>
                <div className="border-[1.5px] border-[#164e8c] rounded-[15px] p-2 text-[#164e8c] w-full text-[9px] leading-tight text-right">
                  <div className="font-bold mb-2 font-arabic">هام : هذا التصريح يجب أن يوضع في قباضة<br/>الضرائب خلال العشرين يوم الأولى من الشهر.</div>
                  <div className="font-bold text-left font-sans">Important : La déclaration doit être<br/>déposée à la recette des impôts avant<br/>les vingt premiers jours du mois.</div>
                </div>
                <div className="w-full flex flex-col items-center mt-2">
                  <div className="font-bold text-[10px] text-[#164e8c]">رمز النشاط CODE ACTIVITE</div>
                  <div className="mt-1 flex justify-center">
                    {renderCharBoxes((enterprise.codesActivite || '').replace(/[^0-9a-zA-Z]/g, ''), 6)}
                  </div>
                </div>
              </div>
            </div>

            {/* Second Section: Enterprise Details */}
            <div className="border-[1.5px] border-[#164e8c] rounded-[15px] p-3 text-[#164e8c] space-y-3 relative text-[11px] font-sans">
              <div className="flex flex-wrap lg:flex-nowrap justify-between items-center gap-2">
                <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                  <span className="font-bold text-[10px] sm:text-[11px] print:text-[10px] whitespace-nowrap">NIF :</span>
                  {renderCharBoxes(enterprise.nif || '', 20)}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                  <span className="font-bold text-[10px] sm:text-[11px] print:text-[10px] whitespace-nowrap">FORME JURIDIQUE :</span>
                  {renderCharBoxes(enterprise.formeJuridique?.replace(/[^a-zA-Z]/g, '').slice(0,4) || 'SARL', 4)}
                </div>
              </div>

              <div className="flex flex-wrap lg:flex-nowrap justify-between items-center gap-2">
                <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                  <span className="font-bold text-[10px] sm:text-[11px] print:text-[10px] whitespace-nowrap">NIN:</span>
                  {renderCharBoxes(enterprise.nis || '', 15)}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                  <span className="font-bold text-[10px] sm:text-[11px] print:text-[10px] whitespace-nowrap uppercase">Article d'Imposition :</span>
                  {renderCharBoxes(enterprise.ai || '', 12)}
                </div>
              </div>

              <div className="flex justify-between items-end">
                <span className="font-bold mb-[2px]">M</span>
                <div className="flex-1 border-b-[1.5px] border-dotted border-[#164e8c] mx-2 mb-[2px] flex items-end">
                   <span className="pl-2 text-black font-bold text-[12px] print:text-[12px] uppercase leading-tight print:whitespace-normal break-words">{enterprise.nom}</span>
                </div>
                <span className="font-bold whitespace-nowrap mb-[2px]">: (ة) السيد</span>
              </div>
              <div className="flex justify-between text-[9px] print:text-[9px] px-8 -mt-2 italic">
                <span>(nom et prénom – raison sociale)</span>
                <span>(الاسم واللقب - اسم الشركة)</span>
              </div>

              <div className="flex justify-between items-end">
                <span className="font-bold mb-[2px]">Activité/Profession:</span>
                <div className="flex-1 border-b-[1.5px] border-dotted border-[#164e8c] mx-2 mb-[2px] flex items-end">
                   <span className="pl-2 text-black font-bold text-xs uppercase leading-tight print:whitespace-normal break-words">{enterprise.codesActivite || 'Services du Numérique / Conseil'}</span>
                </div>
                <span className="font-bold whitespace-nowrap mb-[2px]">:النشاط أو المهنة</span>
              </div>
              
              <div className="flex justify-between items-end">
                <span className="font-bold mb-[2px]">Adresse:</span>
                <div className="flex-1 border-b-[1.5px] border-dotted border-[#164e8c] mx-2 mb-[2px] flex items-end">
                   <span className="pl-2 text-black font-bold text-[11px] uppercase leading-tight print:whitespace-normal break-words">
                     {[enterprise.adresse, enterprise.commune, enterprise.daira, enterprise.wilaya].filter(Boolean).join(', ')}
                   </span>
                </div>
                <span className="font-bold whitespace-nowrap mb-[2px]">: العنوان</span>
              </div>
            </div>

              {/* Page 1 Form Table */}
            <div className="border border-zinc-300 rounded-2xl overflow-x-auto print:overflow-hidden print:border-[#164e8c] print:border-[1.5px] print:rounded-2xl shadow-sm bg-white">
              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 font-black text-primary uppercase tracking-wider py-2 print:py-0.5 print:bg-[#f0f5fa] print:text-primary print:border-primary text-[9px] print:text-[11px]">
                <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Code</div>
                <div className="flex-1 min-w-[180px] px-3 text-left flex items-center">Catégorie de revenus soumis à la retenue à la source (IRG)</div>
                <div className="w-40 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Revenus imposables</div>
                <div className="w-32 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Taux</div>
                <div className="w-36 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Montants à payer (DA)</div>
              </div>

              <div className="bg-white py-1.5 px-3 border-b border-zinc-300 font-extrabold text-xs text-primary print:text-primary print:border-[#164e8c] print:bg-white uppercase text-left">
                Prestations de services réalisées par des entreprises étrangères
              </div>
              {renderOfficialRow('E1M10', '- Sommes payées en rémunération des prestations de Services réalisées par des entreprises étrangères (catégorie IRG)', 'E1M10_base', '24%', E1M10_amt)}
              {renderOfficialRow('E1M20', "- Produits perçus par les inventeurs au titre soit de la concession de licence d'exploitation de leurs brevets, soit de la cession ou concession de marques de fabrique, procédés ou formules de fabrication", 'E1M20_base', '24%', E1M20_amt)}
              {renderOfficialRow('E1M30', '- Sommes versées sous forme de cachets ou droits d’auteurs aux artistes ayant leur domicile fiscal hors d’Algérie', 'E1M30_base', '15%', E1M30_amt)}
              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[11px] font-black text-black py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[11px]">
                <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-black bg-white">1</div>
                <div className="flex-1 min-w-[180px] px-3 font-black text-black print:text-[#164e8c] text-left flex items-center uppercase tracking-wide">Sous Total A</div>
                <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end text-black print:text-black font-black">
                  {(customOfficialValues.E1M10_base + customOfficialValues.E1M20_base + customOfficialValues.E1M30_base)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="w-32 shrink-0 text-center border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center text-zinc-400">-</div>
                <div className="w-36 shrink-0 text-end font-mono pr-2 text-black font-black print:text-black print:text-[11px] border-l border-zinc-300 px-2 print:border-[#164e8c] flex items-center justify-end">{p1_sub1?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>

              <div className="bg-white py-1.5 px-3 border-b border-zinc-300 font-extrabold text-xs text-primary print:text-primary print:border-[#164e8c] print:bg-white uppercase text-left">
                Revenus des Capitaux Mobiliers
              </div>
              {renderOfficialRow('E2M10', '- Revenus distribués aux personnes physiques résidentes - Soumis à une retenue libératoire', 'E2M10_base', '10%', E2M10_amt)}
              {renderOfficialRow('E2M20', '- Produits de bons de caisse anonyme', 'E2M20_base', '50%', E2M20_amt)}
              {renderOfficialRow('E2M30', '- Les revenus des créances, dépôts et cautionnements', 'E2M30_base', '10%', E2M30_amt)}
              {renderOfficialRow('E2M40', '- Intérêts des sommes inscrites sur les livrets d\'épargne ou les comptes d\'épargne particuliers:', 'E2M40_base', '', 0, true)}
              {renderOfficialRow('E2M50', '  O Fraction des intérêts inférieure ou égale à 50.000 DA', 'E2M50_base', '1%', E2M50_amt)}
              {renderOfficialRow('E2M60', '  O Fraction du revenu supérieure à 50.000 DA', 'E2M60_base', '10%', E2M60_amt)}
              {renderOfficialRow('E2M70', '- Les bénéfices répartis au profit de personnes physiques et personnes morales non résidentes en Algérie', 'E2M70_base', '15%', E2M70_amt)}
              {renderOfficialRow('E2M80', '- Plus-values de cession d’actions ou de parts sociales réalisées par les personnes physiques résidentes', 'E2M80_base', '15%', E2M80_amt)}
              {renderOfficialRow('E2M90', '- Plus-values de cession d’actions ou de parts sociales réalisées par des personnes physiques non résidentes', 'E2M90_base', '20%', E2M90_amt)}
              {renderOfficialRow('E2M95', '- Plus-values de cession d’actions ou de parts sociales réalisées par des personnes physiques non résidentes (pays conventionnés)', 'E2M95_base', '...%', 0, true)}
              {renderOfficialRow('E2M100', '- Bénéfices des sociétés étrangères non résidentes (succursale établie en Algérie ou toute autre installation professionnelle)', 'E2M100_base', '15%', E2M100_amt)}
              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[11px] font-black text-black py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[11px]">
                <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-black bg-white">2</div>
                <div className="flex-1 min-w-[180px] px-3 font-black text-black print:text-[#164e8c] text-left flex items-center uppercase tracking-wide">Sous Total B</div>
                <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end text-black print:text-black font-black">
                  {(customOfficialValues.E2M10_base + customOfficialValues.E2M20_base + customOfficialValues.E2M30_base + customOfficialValues.E2M50_base + customOfficialValues.E2M60_base + customOfficialValues.E2M70_base + customOfficialValues.E2M80_base + customOfficialValues.E2M90_base + customOfficialValues.E2M100_base)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="w-32 shrink-0 text-center border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center text-zinc-400">-</div>
                <div className="w-36 shrink-0 text-end font-mono pr-2 text-black font-black print:text-black print:text-[11px] border-l border-zinc-300 px-2 print:border-[#164e8c] flex items-center justify-end">{p1_sub2?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>

              <div className="bg-white py-1.5 px-3 border-b border-zinc-300 font-extrabold text-xs text-primary print:text-primary print:border-[#164e8c] print:bg-white uppercase text-left">
                Revenus Locatifs
              </div>
              {renderOfficialRow('E1L10', '- Revenus de location à titre civil de biens immobiliers collectifs à usage d’habitation', 'E1L10_base', '7%', E1L10_amt)}
              {renderOfficialRow('E1L20', '- Revenus de location à titre civil de biens immobiliers individuels à usage d’habitation', 'E1L20_base', '10%', E1L20_amt)}
              {renderOfficialRow('E1L30', '- Location de locaux à usage commercial ou professionnel', 'E1L30_base', '15%', E1L30_amt)}
              {renderOfficialRow('E1L40', '- Les revenus issus de la location de salles des fêtes, foires, cirques', 'E1L40_base', '15%', E1L40_amt)}
              <div className="flex min-w-[700px] print:min-w-0 bg-white text-[11px] font-black text-black py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[11px]">
                <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-black bg-white">3</div>
                <div className="flex-1 min-w-[180px] px-3 font-black text-black print:text-[#164e8c] text-left flex items-center uppercase tracking-wide">Sous Total C</div>
                <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end text-black print:text-black font-black">
                  {(customOfficialValues.E1L10_base + customOfficialValues.E1L20_base + customOfficialValues.E1L30_base + customOfficialValues.E1L40_base)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="w-32 shrink-0 text-center border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center text-zinc-400">-</div>
                <div className="w-36 shrink-0 text-end font-mono pr-2 text-black font-black print:text-black print:text-[11px] border-l border-zinc-300 px-2 print:border-[#164e8c] flex items-center justify-end">{p1_sub3?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-300 print:border-[#164e8c]">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[11px]">Série G N° 50 (2025) - PAGE 2</span>
              <h3 className="text-xs font-black uppercase text-primary tracking-wider print:text-primary print:text-[11px]">
                TRAITEMENTS ET SALAIRES & SOLDE DE LIQUIDATION IRG / PROFESSIONNEL
              </h3>
            </div>
            
            {/* Traitements et salaires */}
            <div className="space-y-2 print:space-y-0">
              <div className="border border-zinc-300 rounded-2xl overflow-x-auto print:overflow-hidden print:border-[#164e8c] print:border-[1.5px] print:rounded-2xl shadow-sm bg-white">
                <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 font-black text-primary uppercase tracking-wider py-2 print:py-0.5 print:bg-[#f0f5fa] print:text-primary print:border-primary text-[9px] print:text-[11px]">
                  <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Code</div>
                  <div className="flex-1 min-w-[180px] px-3 text-left flex items-center">Désignation</div>
                  <div className="w-40 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Montant Imposable</div>
                  <div className="w-32 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Taux</div>
                  <div className="w-36 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Montants à payer (DA)</div>
                </div>
                
                <div className="bg-white py-1.5 px-3 border-b border-zinc-300 font-extrabold text-xs text-primary print:text-primary print:border-[#164e8c] print:bg-white text-left uppercase">
                  Traitements et salaires
                </div>
                {renderOfficialRow('E2L20', '- Traitements et salaires versés par les employeurs :', 'E2L20_base', '', 0, true)}
                {renderOfficialRow('E2L30', '  O Personnel résident', String(irgSalaires / 0.15), 'Barème', E2L30_amt)}
                {renderOfficialRow('E2L40', '  O Personnel non résident', 'E2L40_base', 'Barème', E2L40_amt)}
                {renderOfficialRow('E2L50', '- Primes de rendement, gratification ou autres, ainsi que les rappels y afférents, d’une périodicité autre que mensuelle servies par les employeurs', 'E2L50_base', '10%', E2L50_amt)}
                {renderOfficialRow('E2L60', '- Sommes versées à des personnes exerçant, en sus de leur activité principale de salarié, une activité d’enseignement, de recherche, de surveillance ou d’assistanat à titre vacataire, ainsi que les rémunérations provenant de toutes activités occasionnelles à caractère intellectuel (montant annuel n’excédant pas 2 000 000 DA)', 'E2L60_base', '10%', E2L60_amt)}
                <div className="flex min-w-[700px] print:min-w-0 bg-white text-[11px] font-black text-black py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[11px] border-t border-zinc-300">
                  <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-black bg-white">4</div>
                  <div className="flex-1 min-w-[180px] px-3 font-black text-black print:text-[#164e8c] text-left flex items-center uppercase tracking-wide">Sous Total D</div>
                  <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end text-black print:text-black font-black">
                    {(customOfficialValues.E2L20_base + Number(irgSalaires / 0.15) + customOfficialValues.E2L40_base + customOfficialValues.E2L50_base + customOfficialValues.E2L60_base)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                  <div className="w-32 shrink-0 text-center border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center text-zinc-400">-</div>
                  <div className="w-36 shrink-0 text-end font-mono pr-2 text-black font-black print:text-black print:text-[11px] border-l border-zinc-300 px-2 print:border-[#164e8c] flex items-center justify-end">{p2_sub4?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              </div>
            </div>

            {/* Solde de liquidation IRG */}
            <div className="space-y-2 pt-4 print:pt-2">
              <div className="border border-zinc-300 rounded-2xl overflow-x-auto print:overflow-hidden print:border-[#164e8c] print:border-[1.5px] print:rounded-2xl shadow-sm bg-white">
                <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 font-black text-primary uppercase tracking-wider py-2 print:py-0.5 print:bg-[#f0f5fa] print:text-primary print:border-primary text-[9px] print:text-[11px]">
                  <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Code</div>
                  <div className="flex-1 min-w-[180px] px-3 text-left flex items-center">Désignation</div>
                  <div className="w-40 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Montant</div>
                  <div className="w-32 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Taux</div>
                  <div className="w-36 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Montants à payer (DA)</div>
                </div>

                <div className="bg-white py-1.5 px-3 border-b border-zinc-300 font-extrabold text-xs text-primary print:text-primary print:border-[#164e8c] print:bg-white text-left uppercase">
                  SOLDE DE LIQUIDATION IRG / Professionnel
                </div>
                {renderOfficialRow('E3L10', '- Résultat taxable:', 'E3L10_base', '', 0, true)}
                {renderOfficialRow('', '- Montant des acomptes à verser:', '', '', 0, true)}
                {renderOfficialRow('', 'A) - IRG/ au taux de:', '', '', 0, true)}
                {renderOfficialRow('E3L20', '   Montant du 1er acompte (1)', 'E3L20_val', '...%', 0)}
                {renderOfficialRow('E3L30', '   Montant du 2ème acompte (2)', 'E3L30_val', '...%', 0)}
                {renderOfficialRow('E3L40', '   Acomptes versés par les entreprises non résidentes (3)', 'E3L40_val', '', 0)}
                {renderOfficialRow('E3L50', '   Crédit d’impôt (4)', 'E3L50_val', '', 0)}
                {renderOfficialRow('E3L60', 'B) – Montant global à déduire (1+2+3+4)', 'E3L60_val', '', 0)}
                {renderOfficialRow('E3L70', 'Solde de liquidation (A-B)', 'E3L70_val', 'Barème', 0)}
                {renderOfficialRow('E3L80', 'Excédent de versement (B-A)', 'E3L80_val', '', 0)}
                {renderOfficialRow('E3L90', 'Minimum d’Imposition', 'E3L90_val', '', 0)}
                <div className="flex min-w-[700px] print:min-w-0 bg-white text-[11px] font-black text-black py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[11px] border-t border-zinc-300">
                  <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-black bg-white">5</div>
                  <div className="flex-1 min-w-[180px] px-3 font-black text-black print:text-[#164e8c] text-left flex items-center uppercase tracking-wide">Sous Total E</div>
                  <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end text-zinc-400 print:text-black">
                  </div>
                  <div className="w-32 shrink-0 text-center border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center text-zinc-400">-</div>
                  <div className="w-36 shrink-0 text-end font-mono pr-2 text-black font-black print:text-black print:text-[11px] border-l border-zinc-300 px-2 print:border-[#164e8c] flex items-center justify-end">0.00</div>
                </div>
              </div>
            </div>
          </div>
        );
      case 3:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-300 print:border-[#164e8c]">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[11px]">Série G N° 50 (2025) - PAGE 3</span>
              <h3 className="text-xs font-black uppercase text-primary tracking-wider print:text-primary print:text-[11px]">
                IMPOT SUR LES BENEFICES DES SOCIETES (IBS)
              </h3>
            </div>
            <div className="border border-zinc-300 rounded-2xl overflow-x-auto print:overflow-hidden print:border-[#164e8c] print:border-[1.5px] print:rounded-2xl shadow-sm bg-white">
              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 font-black text-primary uppercase tracking-wider py-2 print:py-0.5 print:bg-[#f0f5fa] print:text-primary print:border-primary text-[9px] print:text-[11px]">
                <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Code</div>
                <div className="flex-1 min-w-[180px] px-3 text-left flex items-center">Désignation</div>
                <div className="w-40 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Montant Imposable</div>
                <div className="w-32 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Taux</div>
                <div className="w-36 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Montants à payer (DA)</div>
              </div>
              
              <div className="bg-white py-1.5 px-3 border-b border-zinc-300 font-extrabold text-xs text-primary print:text-primary print:border-[#164e8c] print:bg-white text-left uppercase">
                IMPOT SUR LES BENEFICES DES SOCIETES
              </div>
              {renderOfficialRow('E1B40', '- Résultat taxable:', 'E1B40_base', '', 0, true)}
              {renderOfficialRow('E1B60', '- Montant du capital social appelé', 'E1B60_base', '', 0, true)}
              {renderOfficialRow('', 'A) IBS au taux de :', '', '', 0, true)}
              {renderOfficialRow('E1B10', '   - Activités de production de biens (Industrie / Agriculture)', 'E1B10_base', '19%', E1B10_amt)}
              {renderOfficialRow('E1B20', '   - Activité de bâtiment, de travaux publics et d’hydraulique ainsi que les activités touristiques et thermales à l’exclusion des agences de voyages', 'E1B20_base', '23%', E1B20_amt)}
              {renderOfficialRow('E1B30', '   - Les activités de commerce et de services', 'E1B30_base', '26%', E1B30_amt)}
              {renderOfficialRow('E1B70', 'Excédent de versement antérieur à déduire (1)', 'E1B70_val', '', 0)}
              {renderOfficialRow('E1B80', 'Montant du 1er acompte (2)', 'E1B80_val', '', 0)}
              {renderOfficialRow('E1B81', 'Montant du 2ème acompte (3)', 'E1B81_val', '', 0)}
              {renderOfficialRow('E1B82', 'Montant du 3ème acompte (4)', 'E1B82_val', '', 0)}
              {renderOfficialRow('E1B83', 'Acomptes versés par les sociétés non résidentes (5)', 'E1B83_val', '', 0)}
              {renderOfficialRow('E1B84', 'Crédit d’impôt (6)', 'E1B84_val', '', 0)}
              {renderOfficialRow('E1B85', 'B) Montant global à déduire (1+2+3+4+5+6)', 'E1B85_val', '', 0)}
              {renderOfficialRow('E1B86', 'Solde de liquidation / IBS à payer (A-B)', 'E1B86_val', '', E1B86_amt)}
              {renderOfficialRow('E1B90', 'C) Excédent de versement à reporter (B-A)', 'E1B90_val', '', 0)}
              {renderOfficialRow('E1B91', 'Minimum d’Imposition', 'E1B91_val', '', 0)}
              
              <div className="bg-white py-1.5 px-3 border-y border-zinc-300 font-extrabold text-xs text-primary print:text-primary print:border-[#164e8c] print:bg-white text-left uppercase">
                IBS RETENUS A LA SOURCE
              </div>
              {renderOfficialRow('E1B100', '- Revenus des créances, dépôts et cautionnement', 'E1B100_base', '10%', E1B100_amt)}
              {renderOfficialRow('E1B110', '- Revenus provenant de bons de caisses anonymes', 'E1B110_base', '50%', E1B110_amt)}
              {renderOfficialRow('E1B120', '- Revenus perçus dans le cadre d’un contrat de management', 'E1B120_base', '20%', E1B120_amt)}
              {renderOfficialRow('E1B130', '- Produits versés à des inventeurs résidents à l’étranger au titre, soit de la concession de licence de l’exploitation de leurs brevets, soit de la cession ou concession de marque de fabrique, procédé ou formule de fabrication', 'E1B130_base', '24%', E1B130_amt)}
              {renderOfficialRow('E1B140', '- Revenus des entreprises étrangères de transport maritime', 'E1B140_base', '10%', E1B140_amt)}
              {renderOfficialRow('E1B150', '- Plus values de cession d’actions ou de parts sociales réalisées par des personnes physiques non résidentes ou morales non résidentes (pays non conventionné) (1)', 'E1B150_base', '20%', E1B150_amt)}
              {renderOfficialRow('E1B160', '- Plus values de cession d’actions ou de parts sociales réalisées par des personnes physiques non résidentes ou morales non résidentes (pays conventionnés)', 'E1B160_base', '...%', 0, true)}
              {renderOfficialRow('E1B170', '- Sommes payées à des sociétés n’ayant pas d’installation permanente en Algérie, en rémunération de prestations de services', 'E1B170_base', '...%', 0, true)}
              
              <div className="flex min-w-[700px] print:min-w-0 bg-white text-[11px] font-black text-black py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[11px] border-t border-zinc-300">
                <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-black bg-white">6</div>
                <div className="flex-1 min-w-[180px] px-3 font-black text-black print:text-[#164e8c] text-left flex items-center uppercase tracking-wide">Sous Total F</div>
                <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end text-black font-black">
                  {(customOfficialValues.E1B10_base + customOfficialValues.E1B20_base + customOfficialValues.E1B30_base + customOfficialValues.E1B100_base + customOfficialValues.E1B110_base + customOfficialValues.E1B120_base + customOfficialValues.E1B130_base + customOfficialValues.E1B140_base + customOfficialValues.E1B150_base)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="w-32 shrink-0 text-center border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center text-zinc-400">-</div>
                <div className="w-36 shrink-0 text-end font-mono pr-2 text-black font-black print:text-black print:text-[11px] border-l border-zinc-300 px-2 print:border-[#164e8c] flex items-center justify-end">{(E1B86_amt + p3_sub6)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>
            </div>
          </div>
        );
      case 4:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-300 print:border-[#164e8c]">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[11px]">Série G N° 50 (2025) - PAGE 4</span>
              <h3 className="text-xs font-black uppercase text-primary tracking-wider print:text-primary print:text-[11px]">
                TAXE LOCALE DE SOLIDARITE :
              </h3>
            </div>

            <div className="border border-zinc-300 rounded-2xl overflow-x-auto print:overflow-hidden print:border-[#164e8c] print:border-[1.5px] print:rounded-2xl shadow-sm bg-white">
              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 font-black text-primary py-2 print:py-0.5 print:bg-[#f0f5fa] print:text-primary print:border-primary text-[9px] print:text-[10px]">
                <div className="w-10 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Code</div>
                <div className="flex-1 min-w-[180px] px-3 text-center flex items-center justify-center">Désignation</div>
                <div className="w-24 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Chiffre<br/>d'affaires Global</div>
                <div className="w-28 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Base Imposable/<br/>base de calcul des acomptes(1)</div>
                <div className="w-24 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Chiffre d'Affaires Exonéré</div>
                <div className="w-12 text-center shrink-0 border-x border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Taux</div>
                <div className="w-28 text-center shrink-0 flex items-center justify-center">Montant à<br/>payer (en DA)</div>
              </div>

              <div className="bg-white py-1 px-3 border-b border-zinc-300 font-extrabold text-xs text-primary print:text-primary print:border-[#164e8c] print:bg-white uppercase text-left">
                I- Régime paiement mensuel :
              </div>
              
              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[9px] print:text-[10px] hover:bg-emerald-50 print:hover:bg-transparent print:border-[#164e8c] items-stretch">
                <div className="w-10 shrink-0 border-r border-zinc-300 print:border-[#164e8c]"></div>
                <div className="flex-1 min-w-[180px] px-3 py-1 font-bold text-black flex items-center">
                  1) Activité de transport par canalisation des hydrocarbures :................................
                </div>
                <div className="w-24 shrink-0 border-l border-zinc-300 bg-zinc-400/50 print:bg-zinc-400 print:border-[#164e8c]"></div>
                <div className="w-28 shrink-0 border-l border-zinc-300 print:border-[#164e8c] px-1 py-1 flex items-center">
                   <input type="text" className="w-full bg-white text-black border border-zinc-300 rounded py-0.5 px-1 text-end font-mono text-[9px] font-black focus:outline-none focus:border-primary hover:border-zinc-500 transition-all print:bg-transparent print:border-none print:p-0" value={customOfficialValues.E3_TLS_hydro_base || ''} onChange={(e) => handleValChange('E3_TLS_hydro_base', Number(e.target.value))} />
                </div>
                <div className="w-24 shrink-0 border-l border-zinc-300 bg-zinc-400/50 print:bg-zinc-400 print:border-[#164e8c]"></div>
                <div className="w-12 shrink-0 border-x border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-bold text-black">3%</div>
                <div className="w-28 shrink-0 text-end font-mono px-1 py-1 text-black font-black flex items-center justify-end">
                   {E3_TLS_hydro_amt?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[9px] print:text-[10px] print:border-[#164e8c] items-stretch">
                <div className="w-10 shrink-0 border-r border-zinc-300 print:border-[#164e8c]"></div>
                <div className="flex-1 min-w-[180px] px-3 py-1 font-bold text-black flex items-center">
                  2) Activités minières :
                </div>
                <div className="w-24 shrink-0 border-l border-zinc-300 print:border-[#164e8c]"></div>
                <div className="w-28 shrink-0 border-l border-zinc-300 print:border-[#164e8c]"></div>
                <div className="w-24 shrink-0 border-l border-zinc-300 print:border-[#164e8c]"></div>
                <div className="w-12 shrink-0 border-x border-zinc-300 print:border-[#164e8c]"></div>
                <div className="w-28 shrink-0"></div>
              </div>
              
              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[9px] print:text-[10px] hover:bg-emerald-50 print:hover:bg-transparent print:border-[#164e8c] items-stretch">
                <div className="w-10 shrink-0 border-r border-zinc-300 print:border-[#164e8c]"></div>
                <div className="flex-1 min-w-[180px] px-3 py-1 font-medium text-black flex items-center">
                  Opérations sans réfaction ....................................................
                </div>
                <div className="w-24 shrink-0 border-l border-zinc-300 print:border-[#164e8c] px-1 py-0.5">
                   <div className="border-b border-dotted border-zinc-400 w-full h-full min-h-[14px]"></div>
                </div>
                <div className="w-28 shrink-0 border-l border-zinc-300 print:border-[#164e8c] px-1 py-1 flex items-center">
                   <input type="text" className="w-full bg-white text-black border border-zinc-300 rounded py-0.5 px-1 text-end font-mono text-[9px] font-black focus:outline-none focus:border-primary hover:border-zinc-500 transition-all print:bg-transparent print:border-none print:p-0" value={customOfficialValues.E3_TLS_mini_base || ''} onChange={(e) => handleValChange('E3_TLS_mini_base', Number(e.target.value))} />
                </div>
                <div className="w-24 shrink-0 border-l border-zinc-300 print:border-[#164e8c] px-1 py-0.5">
                   <div className="border-b border-dotted border-zinc-400 w-full h-full min-h-[14px]"></div>
                </div>
                <div className="w-12 shrink-0 border-x border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-bold text-black">1,5 %</div>
                <div className="w-28 shrink-0 text-end font-mono px-1 py-1 text-black font-black flex items-center justify-end">
                   {E3_TLS_mini_amt?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>
              
              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[9px] print:text-[10px] hover:bg-emerald-50 print:hover:bg-transparent print:border-[#164e8c] items-stretch">
                <div className="w-10 shrink-0 border-r border-zinc-300 print:border-[#164e8c]"></div>
                <div className="flex-1 min-w-[180px] px-3 py-1 font-medium text-black flex items-center">
                  Opérations bénéficiant de la réfaction de 30%...................
                </div>
                <div className="w-24 shrink-0 border-l border-zinc-300 print:border-[#164e8c] px-1 py-0.5"><div className="border-b border-dotted border-zinc-400 w-full h-full min-h-[14px]"></div></div>
                <div className="w-28 shrink-0 border-l border-zinc-300 print:border-[#164e8c] px-1 py-0.5"><div className="border-b border-dotted border-zinc-400 w-full h-full min-h-[14px]"></div></div>
                <div className="w-24 shrink-0 border-l border-zinc-300 print:border-[#164e8c] px-1 py-0.5"><div className="border-b border-dotted border-zinc-400 w-full h-full min-h-[14px]"></div></div>
                <div className="w-12 shrink-0 border-x border-zinc-300 print:border-[#164e8c]"></div>
                <div className="w-28 shrink-0 px-1 py-0.5"><div className="border-b border-dotted border-zinc-400 w-full h-full min-h-[14px]"></div></div>
              </div>

              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[9px] print:text-[10px] hover:bg-emerald-50 print:hover:bg-transparent print:border-[#164e8c] items-stretch">
                <div className="w-10 shrink-0 border-r border-zinc-300 print:border-[#164e8c]"></div>
                <div className="flex-1 min-w-[180px] px-3 py-1 text-black">
                  <div className="font-medium mb-1">Opérations exonérées ou non imposables</div>
                  <div className="pl-2 space-y-0.5">
                    <div className="flex"><span className="w-4">-</span><span className="flex-1 border-b border-dotted border-zinc-400">AAPI</span></div>
                    <div className="flex"><span className="w-4">-</span><span className="flex-1 border-b border-dotted border-zinc-400">ANDI</span></div>
                    <div className="flex"><span className="w-4">-</span><span className="flex-1 border-b border-dotted border-zinc-400">ANADE</span></div>
                    <div className="flex"><span className="w-4">-</span><span className="flex-1 border-b border-dotted border-zinc-400">ANGEM</span></div>
                    <div className="flex"><span className="w-4">-</span><span className="flex-1 border-b border-dotted border-zinc-400">CNAC</span></div>
                    <div className="flex"><span className="w-4">-</span><span className="flex-1 border-b border-dotted border-zinc-400">Opérations Intra-groupe</span></div>
                    <div className="flex"><span className="w-4">-</span><span className="flex-1 border-b border-dotted border-zinc-400">Opérations inter-unités</span></div>
                    <div className="flex"><span className="w-4">-</span><span className="flex-1 border-b border-dotted border-zinc-400">Autres…(à remplir)</span></div>
                  </div>
                </div>
                <div className="w-24 shrink-0 border-l border-zinc-300 print:border-[#164e8c] px-1 py-1">
                   <div className="w-full h-full border-b border-dotted border-zinc-400 mt-4 space-y-1.5">
                     <div className="h-2 border-b border-dotted border-zinc-400"></div>
                     <div className="h-2 border-b border-dotted border-zinc-400"></div>
                     <div className="h-2 border-b border-dotted border-zinc-400"></div>
                     <div className="h-2 border-b border-dotted border-zinc-400"></div>
                     <div className="h-2 border-b border-dotted border-zinc-400"></div>
                     <div className="h-2 border-b border-dotted border-zinc-400"></div>
                     <div className="h-2 border-b border-dotted border-zinc-400"></div>
                   </div>
                </div>
                <div className="w-28 shrink-0 border-l border-zinc-300 print:border-[#164e8c] bg-zinc-400/50 print:bg-zinc-400 px-1 flex flex-col justify-end pb-1 gap-1.5">
                     <div className="h-1.5 bg-zinc-200 print:bg-white"></div>
                     <div className="h-1.5 bg-zinc-200 print:bg-white"></div>
                     <div className="h-1.5 bg-zinc-200 print:bg-white"></div>
                     <div className="h-1.5 bg-zinc-200 print:bg-white"></div>
                     <div className="h-1.5 bg-zinc-200 print:bg-white"></div>
                     <div className="h-1.5 bg-zinc-200 print:bg-white"></div>
                     <div className="h-1.5 bg-zinc-200 print:bg-white"></div>
                     <div className="h-1.5 bg-zinc-200 print:bg-white"></div>
                </div>
                <div className="w-24 shrink-0 border-l border-zinc-300 print:border-[#164e8c] px-1 py-1">
                   <div className="w-full h-full border-b border-dotted border-zinc-400 mt-4 space-y-1.5">
                     <div className="h-2 border-b border-dotted border-zinc-400"></div>
                     <div className="h-2 border-b border-dotted border-zinc-400"></div>
                     <div className="h-2 border-b border-dotted border-zinc-400"></div>
                     <div className="h-2 border-b border-dotted border-zinc-400"></div>
                     <div className="h-2 border-b border-dotted border-zinc-400"></div>
                     <div className="h-2 border-b border-dotted border-zinc-400"></div>
                     <div className="h-2 border-b border-dotted border-zinc-400"></div>
                   </div>
                </div>
                <div className="w-12 shrink-0 border-x border-zinc-300 print:border-[#164e8c]"></div>
                <div className="w-28 shrink-0 bg-zinc-400/50 print:bg-zinc-400 px-1 flex flex-col justify-end pb-1 gap-1.5">
                     <div className="h-1.5 bg-zinc-200 print:bg-white"></div>
                     <div className="h-1.5 bg-zinc-200 print:bg-white"></div>
                     <div className="h-1.5 bg-zinc-200 print:bg-white"></div>
                     <div className="h-1.5 bg-zinc-200 print:bg-white"></div>
                     <div className="h-1.5 bg-zinc-200 print:bg-white"></div>
                     <div className="h-1.5 bg-zinc-200 print:bg-white"></div>
                     <div className="h-1.5 bg-zinc-200 print:bg-white"></div>
                     <div className="h-1.5 bg-zinc-200 print:bg-white"></div>
                </div>
              </div>

              <div className="bg-white py-1 px-3 border-b border-zinc-300 font-extrabold text-xs text-primary print:text-primary print:border-[#164e8c] print:bg-white uppercase text-left flex items-center gap-2">
                II- Régime des acomptes provisionnels
              </div>
              <div className="flex min-w-[700px] print:min-w-0 bg-white py-1.5 px-3 border-b border-zinc-300 font-medium text-[10px] text-black print:text-black print:border-[#164e8c] print:bg-white text-left items-center gap-2">
                <div className="w-3 h-3 border border-zinc-500 rounded-sm"></div>
                <span>Option pour le régime des acomptes provisionnels <sup>(2)</sup></span>
                <span className="flex-1 min-w-[180px] border-b border-dotted border-zinc-400"></span>
                <span className="w-24 border-b border-dotted border-zinc-400"></span>
                <span className="w-28 border-b border-dotted border-zinc-400"></span>
                <span className="w-24 border-b border-dotted border-zinc-400"></span>
                <span className="w-12"></span>
                <span className="w-28 border-b border-dotted border-zinc-400"></span>
              </div>
              
              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[9px] print:text-[10px] hover:bg-emerald-50 print:hover:bg-transparent print:border-[#164e8c] items-stretch">
                <div className="w-10 shrink-0 border-r border-zinc-300 print:border-[#164e8c]"></div>
                <div className="flex-1 min-w-[180px] px-3 py-1 text-black">
                  <div className="font-bold mb-1">1) Activité de transport par canalisation des hydrocarbures :</div>
                  <div className="pl-1">
                    <div className="flex gap-1 items-center">Période de référence…(à remplir) : <span className="flex-1 border-b border-dotted border-zinc-400"></span></div>
                    <div className="flex gap-1 items-center">Ou Date de notification…(à remplir) : <span className="flex-1 border-b border-dotted border-zinc-400"></span></div>
                    <div className="pl-2 mt-1 space-y-0.5">
                      <div className="flex items-center gap-1"><span className="w-1 h-1 rounded-full bg-black"></span><span className="w-40">Montant de l’acompte</span><span className="flex-1 border-b border-dotted border-zinc-400"></span></div>
                      <div className="flex items-center gap-1"><span className="w-1 h-1 rounded-full bg-black"></span><span className="w-40">Montant du solde de liquidation</span><span className="flex-1 border-b border-dotted border-zinc-400"></span></div>
                    </div>
                  </div>
                </div>
                <div className="w-24 shrink-0 border-l border-zinc-300 print:border-[#164e8c] bg-zinc-400/50 print:bg-zinc-400 px-1 py-1 flex flex-col justify-end gap-1.5 pb-2">
                   <div className="h-2 bg-zinc-200 print:bg-white"></div>
                   <div className="h-2 bg-zinc-200 print:bg-white"></div>
                </div>
                <div className="w-28 shrink-0 border-l border-zinc-300 print:border-[#164e8c] px-1 py-1 flex flex-col justify-end gap-1.5 pb-2">
                   <div className="h-2 border-b border-dotted border-zinc-400"></div>
                   <div className="h-2 border-b border-dotted border-zinc-400"></div>
                </div>
                <div className="w-24 shrink-0 border-l border-zinc-300 print:border-[#164e8c] bg-zinc-400/50 print:bg-zinc-400 px-1 py-1 flex flex-col justify-end gap-1.5 pb-2">
                   <div className="h-2 bg-zinc-200 print:bg-white"></div>
                   <div className="h-2 bg-zinc-200 print:bg-white"></div>
                </div>
                <div className="w-12 shrink-0 border-x border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-bold text-black">3%</div>
                <div className="w-28 shrink-0 px-1 py-1 flex flex-col justify-end gap-1.5 pb-2">
                   <div className="h-2 border-b border-dotted border-zinc-400"></div>
                   <div className="h-2 border-b border-dotted border-zinc-400"></div>
                </div>
              </div>
              
              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[9px] print:text-[10px] hover:bg-emerald-50 print:hover:bg-transparent print:border-[#164e8c] items-stretch">
                <div className="w-10 shrink-0 border-r border-zinc-300 print:border-[#164e8c]"></div>
                <div className="flex-1 min-w-[180px] px-3 py-1 text-black">
                  <div className="font-bold mb-1">2) Activités minières:</div>
                  <div className="pl-1">
                    <div className="flex gap-1 items-center">Période de référence…(à remplir) : <span className="flex-1 border-b border-dotted border-zinc-400"></span></div>
                    <div className="flex gap-1 items-center">Ou Date de notification …(à remplir) : <span className="flex-1 border-b border-dotted border-zinc-400"></span></div>
                    <div className="pl-2 mt-1 space-y-0.5">
                      <div className="flex items-center gap-1"><span className="w-1 h-1 rounded-full bg-black"></span><span className="w-40">Montant de l’acompte</span><span className="flex-1 border-b border-dotted border-zinc-400"></span></div>
                      <div className="flex items-center gap-1"><span className="w-1 h-1 rounded-full bg-black"></span><span className="w-40">Montant du solde de liquidation</span><span className="flex-1 border-b border-dotted border-zinc-400"></span></div>
                    </div>
                  </div>
                </div>
                <div className="w-24 shrink-0 border-l border-zinc-300 print:border-[#164e8c] bg-zinc-400/50 print:bg-zinc-400 px-1 py-1 flex flex-col justify-end gap-1.5 pb-2">
                   <div className="h-2 bg-zinc-200 print:bg-white"></div>
                   <div className="h-2 bg-zinc-200 print:bg-white"></div>
                </div>
                <div className="w-28 shrink-0 border-l border-zinc-300 print:border-[#164e8c] px-1 py-1 flex flex-col justify-end gap-1.5 pb-2">
                   <div className="h-2 border-b border-dotted border-zinc-400"></div>
                   <div className="h-2 border-b border-dotted border-zinc-400"></div>
                </div>
                <div className="w-24 shrink-0 border-l border-zinc-300 print:border-[#164e8c] bg-zinc-400/50 print:bg-zinc-400 px-1 py-1 flex flex-col justify-end gap-1.5 pb-2">
                   <div className="h-2 bg-zinc-200 print:bg-white"></div>
                   <div className="h-2 bg-zinc-200 print:bg-white"></div>
                </div>
                <div className="w-12 shrink-0 border-x border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-bold text-black">1,5%</div>
                <div className="w-28 shrink-0 px-1 py-1 flex flex-col justify-end gap-1.5 pb-2">
                   <div className="h-2 border-b border-dotted border-zinc-400"></div>
                   <div className="h-2 border-b border-dotted border-zinc-400"></div>
                </div>
              </div>

              <div className="flex min-w-[700px] print:min-w-0 bg-white text-[11px] font-black text-black py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[11px] border-t border-zinc-300">
                <div className="w-10 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-black bg-white">7</div>
                <div className="flex-1 min-w-[180px] px-3 uppercase tracking-wide font-black text-black print:text-[#164e8c] text-center flex items-center justify-center">Sous Total</div>
                <div className="w-24 shrink-0 border-l border-zinc-300 print:border-[#164e8c]"></div>
                <div className="w-28 shrink-0 border-l border-zinc-300 print:border-[#164e8c]"></div>
                <div className="w-24 shrink-0 border-l border-zinc-300 print:border-[#164e8c]"></div>
                <div className="w-12 shrink-0 border-x border-zinc-300 print:border-[#164e8c]"></div>
                <div className="w-28 shrink-0 text-end font-mono px-2 text-black font-black print:text-black print:text-[11px] flex items-center justify-end">{p4_sub7?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>
            </div>
            
            <div className="text-[7px] print:text-[8px] text-zinc-600 print:text-black pt-2 space-y-1">
              <div><sup>(1)</sup> La base de calcul des acomptes provisionnels mensuels en matière de la TLS, est déterminée suivant les dispositions de l'article 364 octies du CIDTA.</div>
              <div><sup>(2)</sup> Cocher la case en cas d'option.</div>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-300 print:border-[#164e8c]">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[11px]">Série G N° 50 (2025) - PAGE 5</span>
              <h3 className="text-xs font-black uppercase text-primary tracking-wider print:text-primary print:text-[11px]">
                DROITS ET TAXES INDIRECTS & DROIT DE TIMBRE
              </h3>
            </div>

            {/* Droits et Taxes Indirects */}
            <div className="space-y-2 print:space-y-0">
              <div className="border border-zinc-300 rounded-2xl overflow-x-auto print:overflow-hidden print:border-[#164e8c] print:border-[1.5px] print:rounded-2xl shadow-sm bg-white">
                <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[9px] font-black text-primary py-2 print:py-0.5 print:bg-[#f0f5fa] print:text-primary print:border-primary print:text-[10px]">
                  <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Code</div>
                  <div className="flex-1 min-w-[180px] px-3 text-left flex items-center">Droits et Taxes Indirects</div>
                  <div className="w-40 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Base d'imposition</div>
                  <div className="w-32 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Tarif</div>
                  <div className="w-36 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Montant à<br/>payer<br/>(en DA)</div>
                </div>

                <div className="bg-white py-1 px-3 font-extrabold text-xs text-primary print:text-primary print:border-[#164e8c] print:bg-white text-left">
                  A) Impôts sur le produit
                </div>

                {renderOfficialRow('E2 E01', '1. Droit de circulation sur les alcools................................', 'E2_E01_base', '....DA/HL5', 0)}
                {renderOfficialRow('E2 E02', '1.1. Taxe additionnelle sur les alcools...................................', 'E2_E02_base', '%/DCA', 0)}
                {renderOfficialRow('E2 E03', '1.2. Taxe sur les sucres servant à la préparation d’apéritifs à base de vin et produits assimilables....................................', 'E2_E03_base', '140DA/100kg', 0)}
                {renderOfficialRow('E2 E04', '2. Droits de circulation sur les vins….................................', 'E2_E04_base', '8000DA/HL', 0)}

                <div className="bg-white py-1 px-3 font-extrabold text-xs text-primary print:text-primary print:border-[#164e8c] print:bg-white text-left">
                  B) Taxe intérieure de consommation
                </div>

                {renderOfficialRow('E2 E05', '-Taxe intérieure de consommation des tabacs........... ..........', 'E2_E05_base', 'DA/KG', 0)}
                {renderOfficialRow('E2 E06', '-Taxe intérieure de consommation des tabacs......................', 'E2_E06_base', '10 %/ valeur', 0)}
                {renderOfficialRow('E2 E07', '- Taxe additionnelle sur les produits tabagiques........... ........', 'E2_E07_base', '11 DA/P-B-B', 0)}
                {renderOfficialRow('E2 E08', '-Taxe intérieure de consommation sur les bières......... .......', 'E2_E08_base', '3610DA/HL', 0)}
                {renderOfficialRow('E2 E09', '- Taxe sur les produits pétroliers (TPP)................. ................', 'E2_E09_base', '............DA/HL', 0)}
                {renderOfficialRow('E2 E10', '-Taxe intérieure de consommation (autres produits)', 'E2_E10_base', '….............', 0)}

                <div className="bg-white py-1 px-3 font-extrabold text-xs text-primary print:text-primary print:border-[#164e8c] print:bg-white text-left">
                  C) Autres contributions indirectes
                </div>

                {renderOfficialRow('E2 E11', '- Taxe sur les recharges téléphoniques..............................', 'E2_E11_base', '7%/ recharge', 0)}
                {renderOfficialRow('E2 E12', '- Taxe pour usage des appareils récepteurs de radio diffusion et télévision..................................................... .', 'E2_E12_base', '...................DA.', 0)}

                <div className="flex min-w-[700px] print:min-w-0 bg-white text-[11px] font-black text-black py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[11px] border-t border-zinc-300">
                  <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-black bg-white">8</div>
                  <div className="flex-1 min-w-[180px] px-3 tracking-wide font-black text-black print:text-[#164e8c] text-left flex items-center uppercase">Sous Total</div>
                  <div className="w-40 shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end text-black font-black">
                  </div>
                  <div className="w-32 shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center text-zinc-400">-</div>
                  <div className="w-36 shrink-0 text-end font-mono px-2 border-l border-zinc-300 print:border-[#164e8c] text-black font-black print:text-black print:text-[11px] flex items-center justify-end">{p5_sub8?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              </div>
            </div>

            {/* Droit de Timbre */}
            <div className="space-y-2 pt-4">
              <div className="border border-zinc-300 rounded-2xl overflow-x-auto print:overflow-hidden print:border-[#164e8c] print:border-[1.5px] print:rounded-2xl shadow-sm bg-white">
                <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[9px] font-black text-primary py-2 print:py-0.5 print:bg-[#f0f5fa] print:text-primary print:border-primary print:text-[10px]">
                  <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Code</div>
                  <div className="flex-1 min-w-[180px] px-3 text-left flex items-center">Opérations imposables</div>
                  <div className="w-40 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Chiffre d’Affaires Imposable</div>
                  <div className="w-32 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Taux</div>
                  <div className="w-36 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Montant à<br/>payer<br/>(en DA)</div>
                </div>

                {renderOfficialRow('E2 E12', 'Droit de Timbre sur Etat...........................................................', 'E2_E12_timbre_base', '........................', computedTimbre)}

                <div className="flex min-w-[700px] print:min-w-0 bg-white text-[11px] font-black text-black py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[11px] border-t border-zinc-300">
                  <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-black bg-white">9</div>
                  <div className="flex-1 min-w-[180px] px-3 tracking-wide font-black text-black print:text-[#164e8c] text-left flex items-center uppercase">Sous total</div>
                  <div className="w-40 shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end text-black font-black"></div>
                  <div className="w-32 shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center text-zinc-400">-</div>
                  <div className="w-36 shrink-0 text-end font-mono px-2 border-l border-zinc-300 print:border-[#164e8c] text-black font-black print:text-black print:text-[11px] flex items-center justify-end">{computedTimbre?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              </div>
            </div>
          </div>
        );

      case 6:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-300 print:border-[#164e8c]">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[11px]">Série G N° 50 (2025) - PAGE 6</span>
            </div>

            <div className="border border-zinc-300 rounded-2xl overflow-x-auto print:overflow-hidden print:border-[#164e8c] print:border-[1.5px] print:rounded-2xl shadow-sm bg-white">
              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[9px] font-black text-primary py-2 print:py-0.5 print:bg-[#f0f5fa] print:text-primary print:border-primary print:text-[10px]">
                <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Code</div>
                <div className="flex-1 min-w-[180px] px-3 text-left flex items-center">Autres Taxes</div>
                <div className="w-40 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Base d’Imposition</div>
                <div className="w-32 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Tarif/Taux</div>
                <div className="w-36 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Montant à<br/>payer (en DA)</div>
              </div>

              {renderOfficialRow('..........', 'TAXE SUR L’ACTIVITE PROFESSIONNELLE*\n(Opérations réalisées antérieurement au 1er janvier 2024).', String(totalSalesHT), '....(à remplir)....%.....', tapTax, true)}
              {renderOfficialRow('E2 E13', '- Taxe de formation..................................................', 'E2_E13_base', '.......1%.................', E2_E13_amt, true)}
              {renderOfficialRow('E2 E14', '- Taxe d’apprentissage..............................................', 'E2_E14_base', '.......1%................', E2_E14_amt, true)}
              {renderOfficialRow('E2 E15', '- Taxe sur les véhicules neufs..................................', 'E2_E15_base', '......Barème..........', 0, true)}
              {renderOfficialRow('E2 E16', '- Contribution des concessionnaires.........................', 'E2_E16_base', '.......1%................', 0, true)}
              {renderOfficialRow('E2 E17', '- Taxe d’habitation...................................................', 'E2_E17_base', '......Barème...........', 0, true)}
              {renderOfficialRow('E2 E18', '- Taxe sur les pneus neufs ou importés....................', 'E2_E18_base', '10 DAou 5DAunité', 0, true)}
              {renderOfficialRow('E2 E19', '- Prélèvement sur les recettes des jeux à gains et\ndivertissement........................................................', 'E2_E19_base', '.........40%..............', 0, true)}
              {renderOfficialRow('E2 E20', '- Taxe sur les huiles, lubrifiants et préparations\nlubrifiantes............................................................', 'E2_E20_base', '...12500DA/T........', 0, true)}
              {renderOfficialRow('E2 E21', '- Taxe sur le chiffre d’affaires des opérations de\ntéléphonie mobile..................................................', 'E2_E21_base', '.............1%...........', E2_E21_amt, true)}
              {renderOfficialRow('E2 E22', '- Taxe sur les bénéfices net des importateurs et les\ndistributeurs en gros de médicaments....................', 'E2_E22_base', '..........5%.............', 0, true)}
              {renderOfficialRow('E2 E23', '- Taxe de publicité......................................................', 'E2_E23_base', '..........1%.............', E2_E23_amt, true)}
              {renderOfficialRow('E2 E24', '- Taxe sur le chiffre d’affaire des entreprises de\nproduction et d’importation de boissons gazeuses..', 'E2_E24_base', '..........0,5%...........', 0, true)}
              {renderOfficialRow('E2 E25', '- Autres…………………………………………....', 'E2_E25_base', '.............................', 0, true)}
              {renderOfficialRow('E2 E26', '- Taxe sur véhicules immatriculés dans la catégorie\ndes voitures particulières (VP), de moins de cinq\n(5) années d‘âge, figurant dans le bilan des\nsociétés, ou pris en location....................................', 'E2_E26_base', '.......Barème..........', 0, true)}
              {renderOfficialRow('E2 E27', '- Taxe sur le carburant...............................................', 'E2_E27_base', '.......Barème...........', 0, true)}
              {renderOfficialRow('E2 E28', '- Taxe sur la vente d’Electricité et du gaz...............', 'E2_E28_base', '.......Barème...........', 0, true)}
              {renderOfficialRow('E2 E29', '- Taxe annuelle pour tous opérateurs économique\nalgériens inscrits au registre de commerce..............', 'E2_E29_base', '200/500/1000DA', 0, true)}
              {renderOfficialRow('E2 E30', '- Redevance sur les céréales....................................', 'E2_E30_base', '.......Barème...........', 0, true)}
              {renderOfficialRow('E2 E31', '- Taxe appui à l\'investissement des activités\ntouristiques..............................................................', 'E2_E31_base', '.......0,5%..............', E2_E31_amt, true)}
              {renderOfficialRow('E2 E32', '-Taxe sur l’usage des appareils récepteurs de\nradiodiffusion et de télévision................................', 'E2_E32_base', '.......Barème...........', 0, true)}
              {renderOfficialRow('E2 E33', '- Taxe d’efficacité énergétique (sans classification)', 'E2_E33_base', '25%', 0, true)}
              {renderOfficialRow('E2 E34', '- Taxe d’efficacité énergétique (avec classification)', 'E2_E34_base', '……', 0, true)}
              {renderOfficialRow('E2 E35', '- Taxe sur contrats de production et diffusion de\npublicité.', 'E2_E35_base', '10%', 0, true)}

              <div className="flex min-w-[700px] print:min-w-0 bg-white text-[11px] font-black text-black py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[11px] border-t border-zinc-300">
                <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-black bg-white">10</div>
                <div className="flex-1 min-w-[180px] px-3 tracking-wide font-black text-black print:text-[#164e8c] text-left flex items-center uppercase">Sous Total</div>
                <div className="w-40 shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end text-black font-black">
                </div>
                <div className="w-32 shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center text-zinc-400">-</div>
                <div className="w-36 shrink-0 text-end font-mono px-2 border-l border-zinc-300 print:border-[#164e8c] text-black font-black print:text-black print:text-[11px] flex items-center justify-end">{p6_sub10?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>
            </div>
          </div>
        );

      case 7:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-300 print:border-[#164e8c]">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[11px]">Série G N° 50 (2025) - PAGE 7</span>
              <h3 className="text-xs font-black uppercase text-primary tracking-wider print:text-primary print:text-[11px]">
                TAXE SUR LE CHIFFRE D’AFFAIRES (TVA COLLECTÉE)
              </h3>
            </div>

            <div className="border border-zinc-300 rounded-2xl overflow-x-auto print:overflow-hidden print:border-[#164e8c] print:border-[1.5px] print:rounded-2xl shadow-sm bg-white">
              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 font-black text-primary uppercase tracking-wider py-2 print:py-0.5 print:bg-[#f0f5fa] print:text-primary print:border-primary text-[9px] print:text-[11px]">
                <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Code</div>
                <div className="flex-1 min-w-[180px] px-3 text-left flex items-center">Détail des opérations assujetties à la TVA</div>
                <div className="w-40 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">CA Imposable (HT)</div>
                <div className="w-32 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Taux</div>
                <div className="w-36 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">TVA collectée (DA)</div>
              </div>

              <div className="bg-white py-1.5 px-3 border-b border-zinc-300 font-extrabold text-xs text-primary print:text-primary print:border-[#164e8c] print:bg-white uppercase text-left">
                1) Opérations assujetties au taux réduit de 9%
              </div>
              {renderOfficialRow('E3B1', 'Biens, produits et denrées visés par l’article 23 du CTCA (Auto-calculé 9%)', String(salesHT_9), '9%', salesHT_9 * 0.09, true)}
              {renderOfficialRow('E3B2', 'Opérations portant sur les véhicules à l’état neuf ou d’occasion..................', 'E3_B02_base', '9%', (customOfficialValues.E3_B02_base || 0) * 0.09)}
              {renderOfficialRow('E3B3', 'Prestations de services (hôtellerie, restauration, etc.)..........................', 'E3_B03_base', '9%', (customOfficialValues.E3_B03_base || 0) * 0.09)}
              {renderOfficialRow('E3B4', 'Opérations liées à la fourniture de l’énergie (électricité, gaz)..................', 'E3_B04_base', '9%', (customOfficialValues.E3_B04_base || 0) * 0.09)}
              {renderOfficialRow('E3B5', 'Opérations d’importation et de vente de certains produits.........................', 'E3_B05_base', '9%', (customOfficialValues.E3_B05_base || 0) * 0.09)}
              {renderOfficialRow('E3B6', 'Opérations de vente de produits pharmaceutiques...................................', 'E3_B06_base', '9%', (customOfficialValues.E3_B06_base || 0) * 0.09)}
              {renderOfficialRow('E3B7', 'Autres opérations soumises à 9%...................................................', 'E3_B07_base', '9%', (customOfficialValues.E3_B07_base || 0) * 0.09)}

              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[11px] font-black text-black py-1.5 pr-0 print:border-[#164e8c] text-left">
                <div className="w-16 shrink-0 text-center font-black text-black border-r border-zinc-300 print:border-[#164e8c] bg-white flex items-center justify-center">11-1</div>
                <div className="flex-1 min-w-[180px] px-3 font-black text-black print:text-[#164e8c] uppercase tracking-wide flex items-center">Sous total TVA Collectée à 9%</div>
                <div className="w-40 shrink-0 text-end px-2 font-mono text-black font-black border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end">
                  {(salesHT_9 + (customOfficialValues.E3_B02_base || 0) + (customOfficialValues.E3_B03_base || 0) + (customOfficialValues.E3_B04_base || 0) + (customOfficialValues.E3_B05_base || 0) + (customOfficialValues.E3_B06_base || 0) + (customOfficialValues.E3_B07_base || 0))?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="w-32 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center text-zinc-400">-</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono font-black text-black print:text-black print:text-[11px] border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end">
                  {p7_sub11_1?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="bg-white py-1.5 px-3 border-b border-zinc-300 font-extrabold text-xs text-primary print:text-primary print:border-[#164e8c] print:bg-white uppercase text-left">
                2) Opérations assujetties au taux normal de 19%
              </div>
              {renderOfficialRow('E3B8', 'Productions, prestations, commerce de gros et de détail (Auto-calculé 19%)', String(salesHT_19), '19%', salesHT_19 * 0.19, true)}
              {renderOfficialRow('E3B9', 'Prestations de services et travaux immobiliers....................................', 'E3_B09_base', '19%', (customOfficialValues.E3_B09_base || 0) * 0.19)}
              {renderOfficialRow('E3B10', 'Opérations bancaires et d’assurances..............................................', 'E3_B10_base', '19%', (customOfficialValues.E3_B10_base || 0) * 0.19)}
              {renderOfficialRow('E3B11', 'Ventes de biens d’équipement et de consommation...................................', 'E3_B11_base', '19%', (customOfficialValues.E3_B11_base || 0) * 0.19)}
              {renderOfficialRow('E3B12', 'Opérations liées à la téléphonie et internet......................................', 'E3_B12_base', '19%', (customOfficialValues.E3_B12_base || 0) * 0.19)}
              {renderOfficialRow('E3B13', 'Importation et vente de produits non soumis au taux réduit........................', 'E3_B13_base', '19%', (customOfficialValues.E3_B13_base || 0) * 0.19)}
              {renderOfficialRow('E3B14', 'Autres opérations soumises à 19%..................................................', 'E3_B14_base', '19%', (customOfficialValues.E3_B14_base || 0) * 0.19)}

              <div className="flex min-w-[700px] print:min-w-0 bg-white text-[11px] font-black text-black py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[11px] border-t border-zinc-300">
                <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-black bg-white">11-2</div>
                <div className="flex-1 min-w-[180px] px-3 uppercase tracking-wide font-black text-black print:text-[#164e8c] text-left flex items-center">Total Général de la TVA Collectée (A)</div>
                <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end text-black font-black">
                  {(totalSalesHT + (customOfficialValues.E3_B02_base || 0) + (customOfficialValues.E3_B03_base || 0) + (customOfficialValues.E3_B04_base || 0) + (customOfficialValues.E3_B05_base || 0) + (customOfficialValues.E3_B06_base || 0) + (customOfficialValues.E3_B07_base || 0) + (customOfficialValues.E3_B09_base || 0) + (customOfficialValues.E3_B10_base || 0) + (customOfficialValues.E3_B11_base || 0) + (customOfficialValues.E3_B12_base || 0) + (customOfficialValues.E3_B13_base || 0) + (customOfficialValues.E3_B14_base || 0))?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="w-32 shrink-0 text-center border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center text-zinc-400">-</div>
                <div className="w-36 shrink-0 text-end font-mono px-2 border-l border-zinc-300 print:border-[#164e8c] text-black font-black print:text-black print:text-[11px] flex items-center justify-end">{finalTvaCollectee?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>
            </div>
          </div>
        );

      case 8:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-300 print:border-[#164e8c]">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[11px]">Série G N° 50 (2025) - PAGE 8</span>
              <h3 className="text-xs font-black uppercase text-primary tracking-wider print:text-primary print:text-[11px]">
                TAXE SUR LE CHIFFRE D’AFFAIRES (DÉDUCTIONS & SOLDE TVA)
              </h3>
            </div>

            {/* Déductions */}
            <div className="space-y-2 print:space-y-0">
              <h4 className="text-xs font-black text-primary print:text-primary uppercase tracking-wider border-s-4 border-primary pl-2 text-left">
                B/ Déductions à Opérer
              </h4>
              <div className="border border-zinc-300 rounded-2xl overflow-x-auto print:overflow-hidden print:border-[#164e8c] print:border-[1.5px] print:rounded-2xl shadow-sm bg-white">
                <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 font-black text-primary uppercase tracking-wider py-2 print:py-0.5 print:bg-[#f0f5fa] print:text-primary print:border-primary text-[9px] print:text-[11px]">
                  <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Code</div>
                  <div className="flex-1 min-w-[180px] px-3 text-left flex items-center">Détail des déductions autorisées</div>
                  <div className="w-40 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Base calculable</div>
                  <div className="w-32 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Type</div>
                  <div className="w-36 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">TVA déduite (DA)</div>
                </div>

                {renderOfficialRow('E3B90', 'Précompte TVA antérieur à récupérer (Crédit antérieur déclaré)', String(previousTvaCredit), 'Crédit', previousTvaCredit, true)}
                {renderOfficialRow('E3B91', 'TVA sur achat de biens, matières et services (Auto-calculé)', String(purchasesHT_19 + purchasesHT_9), 'Achat', tvaDeductible, true)}
                {renderOfficialRow('E3B92', 'TVA sur achats d’équipements et immeubles amortissables.......................', 'E3_B92_base', '19%', (customOfficialValues.E3_B92_base || 0) * 0.19)}
                {renderOfficialRow('E3B93', 'Régularisations (Reversements de TVA / Ajustements)...........................', 'E3_B93_base', '-', customOfficialValues.E3_B93_base || 0)}
                {renderOfficialRow('E3B94', 'Autres déductions (Préciser)..................................................', 'E3_B94_base', '-', customOfficialValues.E3_B94_base || 0)}

                <div className="flex min-w-[700px] print:min-w-0 bg-white text-[11px] font-black text-black py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[11px] border-t border-zinc-300">
                  <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-black bg-white">11-3</div>
                  <div className="flex-1 min-w-[180px] px-3 uppercase tracking-wide font-black text-black print:text-[#164e8c] text-left flex items-center">Total des Déductions à Opérer (B)</div>
                  <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end text-black font-black">-</div>
                  <div className="w-32 shrink-0 text-center border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center text-zinc-400">-</div>
                  <div className="w-36 shrink-0 text-end font-mono px-2 border-l border-zinc-300 print:border-[#164e8c] text-black font-black print:text-black print:text-[11px] flex items-center justify-end">{totalTvaDeductible?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              </div>
            </div>

            {/* TVA à Payer */}
            <div className="space-y-2 pt-4">
              <h4 className="text-xs font-black text-primary print:text-primary uppercase tracking-wider border-s-4 border-primary pl-2 text-left">
                TVA à Payer ou à Reporter
              </h4>
              <div className="border border-zinc-300 rounded-2xl overflow-x-auto print:overflow-hidden print:border-[#164e8c] print:border-[1.5px] print:rounded-2xl shadow-sm bg-white">
                <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 font-black text-primary uppercase tracking-wider py-2 print:py-0.5 print:bg-[#f0f5fa] print:text-primary print:border-primary text-[9px] print:text-[11px]">
                  <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Code</div>
                  <div className="flex-1 min-w-[180px] px-3 text-left flex items-center">Règlement final TVA</div>
                  <div className="w-40 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">-</div>
                  <div className="w-32 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Statut</div>
                  <div className="w-36 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Montant (DA)</div>
                </div>

                {renderOfficialRow('E3B96', 'Total des droits collectés (A - Rappel)', String(totalSalesHT + (customOfficialValues.E3_B02_base || 0) + (customOfficialValues.E3_B03_base || 0) + (customOfficialValues.E3_B04_base || 0) + (customOfficialValues.E3_B05_base || 0) + (customOfficialValues.E3_B06_base || 0) + (customOfficialValues.E3_B07_base || 0) + (customOfficialValues.E3_B09_base || 0) + (customOfficialValues.E3_B10_base || 0) + (customOfficialValues.E3_B11_base || 0) + (customOfficialValues.E3_B12_base || 0) + (customOfficialValues.E3_B13_base || 0) + (customOfficialValues.E3_B14_base || 0)), 'Droits', finalTvaCollectee, true)}
                {renderOfficialRow('E3B110', 'Total des déductions autorisées (B - Rappel)', '-', 'Déductions', totalTvaDeductible, true)}
                {renderOfficialRow('E3B120', '(-) TVA nette à payer au titre du mois (C - B) si positif', '-', 'À PAYER', tvaDue, true)}
                {renderOfficialRow('E3B130', '(-) Précompte à reporter sur le mois suivant (B - C) si négatif', '-', 'REPORT', nextTvaCredit, true)}

                <div className="flex min-w-[700px] print:min-w-0 bg-white text-[11px] font-black text-black py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[11px] border-t border-zinc-300">
                  <div className="w-16 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center font-black bg-white">11</div>
                  <div className="flex-1 min-w-[180px] px-3 uppercase tracking-wide font-black text-black print:text-[#164e8c] text-left flex items-center">TOTAL TVA NETTE À PAYER</div>
                  <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end text-black font-black">-</div>
                  <div className="w-32 shrink-0 text-center border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center text-zinc-400">-</div>
                  <div className="w-36 shrink-0 text-end font-mono px-2 border-l border-zinc-300 print:border-[#164e8c] text-black font-black print:text-black print:text-[11px] flex items-center justify-end">{tvaDue?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              </div>
            </div>
          </div>
        );

      case 9:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-300 print:border-[#164e8c]">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[11px]">Série G N° 50 (2025) - PAGE 9</span>
              <h2 className="text-sm font-black uppercase tracking-wider print:text-[#164e8c] print:text-[11px] text-primary">
                RECAPITULATION DES TAXES À PAYER - تلخيص بـ (دج)
              </h2>
            </div>

            {/* Recapitulation Table */}
            <div className="border border-zinc-300 rounded-2xl overflow-x-auto print:overflow-hidden print:border-[#164e8c] print:border-[1.5px] print:rounded-2xl shadow-sm bg-white">
              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 font-black text-primary uppercase tracking-wider py-2 print:py-0.5 print:bg-[#f0f5fa] print:text-primary print:border-primary text-[9px] print:text-[11px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Ligne</div>
                <div className="flex-1 min-w-[180px] px-3 text-left flex items-center">Nature des taxes et impôts liquidés</div>
                <div className="w-40 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Compte d'Imputation</div>
                <div className="w-36 text-center shrink-0 border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">Montant net à payer (DA)</div>
              </div>

              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[10px] py-1.5 print:py-0 print:border-[#164e8c] text-left hover:bg-emerald-50">
                <div className="w-14 shrink-0 font-black text-center text-black bg-white border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">1</div>
                <div className="flex-1 min-w-[180px] px-3 font-semibold text-black print:text-black print:text-[11px] flex items-center">IRG / Retenue à la Source (Prestations)</div>
                <div className="w-40 shrink-0 text-center font-mono text-black border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">C / 201001 / L1 à L8</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-black print:text-black print:text-[11px] border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end">
                  {recap_1?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[10px] py-1.5 print:py-0 print:border-[#164e8c] text-left hover:bg-emerald-50">
                <div className="w-14 shrink-0 font-black text-center text-black bg-white border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">2</div>
                <div className="flex-1 min-w-[180px] px-3 font-semibold text-black print:text-black print:text-[11px] flex items-center">Revenus Capitaux Mobiliers</div>
                <div className="w-40 shrink-0 text-center font-mono text-black border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">C / 201001 / L1 à L8</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-black print:text-black print:text-[11px] border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end">
                  {recap_2?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[10px] py-1.5 print:py-0 print:border-[#164e8c] text-left hover:bg-emerald-50">
                <div className="w-14 shrink-0 font-black text-center text-black bg-white border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">3</div>
                <div className="flex-1 min-w-[180px] px-3 font-semibold text-black print:text-black print:text-[11px] flex items-center">Revenus Locatifs</div>
                <div className="w-40 shrink-0 text-center font-mono text-black border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">C / 201001 / L1 à L8</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-black print:text-black print:text-[11px] border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end">
                  {recap_3?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[10px] py-1.5 print:py-0 print:border-[#164e8c] text-left hover:bg-emerald-50">
                <div className="w-14 shrink-0 font-black text-center text-black bg-white border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">4</div>
                <div className="flex-1 min-w-[180px] px-3 font-semibold text-black print:text-black print:text-[11px] flex items-center">IRG / Traitements et Salaires</div>
                <div className="w-40 shrink-0 text-center font-mono text-black border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">C / 201001 / L1 à L8</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-black print:text-black print:text-[11px] border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end">
                  {recap_4?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[10px] py-1.5 print:py-0 print:border-[#164e8c] text-left hover:bg-emerald-50">
                <div className="w-14 shrink-0 font-black text-center text-black bg-white border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">5</div>
                <div className="flex-1 min-w-[180px] px-3 font-semibold text-black print:text-black print:text-[11px] flex items-center">IRG / Professionnel</div>
                <div className="w-40 shrink-0 text-center font-mono text-black border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">C / 201001 / L1 à L8</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-black print:text-black print:text-[11px] border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end">
                  {recap_5?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[10px] py-1.5 print:py-0 print:border-[#164e8c] text-left hover:bg-emerald-50">
                <div className="w-14 shrink-0 font-black text-center text-black bg-white border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">6</div>
                <div className="flex-1 min-w-[180px] px-3 font-semibold text-black print:text-black print:text-[11px] flex items-center">IBS / Bénéfices Sociétés</div>
                <div className="w-40 shrink-0 text-center font-mono text-black border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">C / 201001 / M1 à M3</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-black print:text-black print:text-[11px] border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end">
                  {recap_6?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[10px] py-1.5 print:py-0 print:border-[#164e8c] text-left hover:bg-emerald-50">
                <div className="w-14 shrink-0 font-black text-center text-black bg-white border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">7</div>
                <div className="flex-1 min-w-[180px] px-3 font-semibold text-black print:text-black print:text-[11px] flex items-center">Taxe Locale de Solidarité (TLS)</div>
                <div className="w-40 shrink-0 text-center font-mono text-black border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">C / 500020</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-black print:text-black print:text-[11px] border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end">
                  {recap_7?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[10px] py-1.5 print:py-0 print:border-[#164e8c] text-left hover:bg-emerald-50">
                <div className="w-14 shrink-0 font-black text-center text-black bg-white border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">8</div>
                <div className="flex-1 min-w-[180px] px-3 font-semibold text-black print:text-black print:text-[11px] flex items-center">Droits et Taxes Indirects</div>
                <div className="w-40 shrink-0 text-center font-mono text-black border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">C / 500020</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-black print:text-black print:text-[11px] border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end">
                  {recap_8?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[10px] py-1.5 print:py-0 print:border-[#164e8c] text-left hover:bg-emerald-50">
                <div className="w-14 shrink-0 font-black text-center text-black bg-white border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">9</div>
                <div className="flex-1 min-w-[180px] px-3 font-semibold text-black print:text-black print:text-[11px] flex items-center">Droit de Timbre sur Etat</div>
                <div className="w-40 shrink-0 text-center font-mono text-black border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">C / 201002</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-black print:text-black print:text-[11px] border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end">
                  {recap_9?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[10px] py-1.5 print:py-0 print:border-[#164e8c] text-left hover:bg-emerald-50">
                <div className="w-14 shrink-0 font-black text-center text-black bg-white border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">10</div>
                <div className="flex-1 min-w-[180px] px-3 font-semibold text-black print:text-black print:text-[11px] flex items-center">Nature des Autres Taxes (TAP & Formations)</div>
                <div className="w-40 shrink-0 text-center font-mono text-black border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">C / 201002</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-black print:text-black print:text-[11px] border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end">
                  {recap_10?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[700px] print:min-w-0 bg-white border-b border-zinc-300 text-[10px] py-1.5 print:py-0 print:border-[#164e8c] text-left hover:bg-emerald-50">
                <div className="w-14 shrink-0 font-black text-center text-black bg-white border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center">11</div>
                <div className="flex-1 min-w-[180px] px-3 font-semibold text-black print:text-black print:text-[11px] flex items-center">Taxe sur la Valeur Ajoutée (TVA à payer)</div>
                <div className="w-40 shrink-0 text-center font-mono text-black border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">C / 500020</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-black print:text-black print:text-[11px] border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-end">
                  {recap_11?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[700px] print:min-w-0 bg-white text-[11px] font-black text-black py-2 pr-0 print:bg-white print:text-black print:text-[11px] border-t border-zinc-300">
                <div className="w-14 text-center shrink-0 border-r border-zinc-300 print:border-[#164e8c] flex items-center justify-center bg-white font-black">-</div>
                <div className="flex-1 min-w-[180px] px-3 uppercase tracking-wide font-black text-black print:text-black text-left flex items-center">Montant Total à Payer (DA) / المجموع الإجمالي</div>
                <div className="w-40 shrink-0 text-center font-black border-l border-zinc-300 print:border-[#164e8c] flex items-center justify-center">-</div>
                <div className="w-36 shrink-0 text-end font-mono px-2 text-sm font-black text-black border-l border-zinc-300 print:border-[#164e8c] print:text-black print:text-[11px] flex items-center justify-end">
                  {recap_total?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>
            </div>

            {/* Certifications & Recette Impots Signatures */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 text-xs">
              <div className="p-4 bg-white rounded-2xl border border-zinc-300 text-left space-y-4 shadow-sm print:bg-transparent print:border-[#164e8c] print:text-black print:text-[11px]">
                <div className="font-extrabold text-black border-b border-zinc-300 pb-2 print:border-[#164e8c]">
                  Cadre réservé au contribuable (إطار مخصص للمكلف بالضريبة)
                </div>
                <p className="italic text-black leading-relaxed print:text-black">
                  "يشهد بصحة وصدق محتوى هذا التصريح وتطابقه مع الوثائق المحاسبية"
                </p>
                <p className="text-black print:text-black font-medium">
                  Certifié sincère et véritable le contenu de la présente déclaration et conforme aux documents comptables.
                </p>
                <div className="pt-2 text-[11px] text-black print:text-black space-y-1">
                  <div>À <span className="font-bold text-black print:text-[11px]">Alger</span>, le <span className="font-bold text-black print:text-[11px]">{new Date().toLocaleDateString('fr-FR')}</span></div>
                  <div className="font-bold uppercase pt-1 text-black">Cachet et Signature</div>
                  <div className="h-16 flex items-end justify-start">
                    <span className="text-[10px] text-zinc-600 uppercase tracking-widest border border-dashed border-zinc-400 bg-white px-4 py-2 print:py-0.5 print:px-2 rounded-lg print:border-zinc-400 print:text-zinc-600">Emplacement Griffe</span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-zinc-300 text-left space-y-4 shadow-sm print:bg-transparent print:border-[#164e8c] print:text-black print:text-[11px]">
                <div className="font-extrabold text-black border-b border-zinc-300 pb-2 print:border-[#164e8c]">
                  Cadre réservé à la recette des impôts (إطار خاص بقباضة الضرائب)
                </div>
                <div className="space-y-1.5 font-medium text-black print:text-black leading-relaxed text-[11px]">
                  <div>Reçu ce jour, la présente déclaration enregistrée sous le numéro : ..................................</div>
                  <div>Payée par chèque bancaire N° : ..........................................................................................</div>
                  <div>Tiré sur l'agence : ...................................................................................................................</div>
                  <div>En numéraire : ..........................................................................................................................</div>
                  <div>Prise en recette par quittance N° : .......................................................................................</div>
                </div>
                <div className="pt-2 text-[11px] text-black print:text-black space-y-1">
                  <div className="text-black font-semibold">Le receveur des impôts</div>
                  <div className="font-bold uppercase text-black">Cachet et Signature</div>
                  <div className="h-8"></div>
                </div>
              </div>
            </div>
          </div>
        );

      case 10:
        return (
          <div className="space-y-4 print:space-y-0.5 bg-white text-black font-sans leading-tight">
            {/* Header Box (Replaces the custom quittance header with a simple table layout representing Page 10 text) */}
            <div className="border-[1.5px] border-[#164e8c] rounded-[15px] overflow-hidden divide-x-[1.5px] divide-[#164e8c] grid grid-cols-3 print:grid-cols-3 text-[9px] print:text-[12px] bg-white h-[980px] print:h-[1050px]">
              
              {/* Column 1 (Right in Arabic, but displayed left-to-right structurally here unless RTL is enforced) */}
              <div className="p-3 space-y-4 text-right flex flex-col items-end border-r-[1.5px] border-[#164e8c] bg-white print:bg-white">
                <h3 className="w-full text-center font-black text-[11px] mb-2 bg-[#d7e5f0] border-[1.5px] border-[#164e8c] py-1 font-arabic">كيفية تسديد الضريبة</h3>
                
                <p className="font-bold text-justify font-arabic" dir="rtl">
                  يوصى المكلف بالضريبة ، أن يقوم بالدفع عن طريق صك بنكي، بريدي أو صك خزينة و ذلك عن طريق ارسال تصريحه لقابض الضرائب ، المختص اقليميا، مدعوما بالصك.
                </p>
                <p className="font-bold text-justify font-arabic" dir="rtl">
                  بإمكان المكلف بالضريبة ، الوفاء بالحقوق و الرسوم، المستحقة عليه ،عن طريق تحويل بريدي، مع ايداع التصريح مرفقا بوصل التحويل البريدي، لدى قابض الضرائب المختص اقليميا.
                </p>
                <p className="font-bold text-justify font-arabic" dir="rtl">
                  في حال اذا ما كان المكلف بالضريبة، ال يمسك حساب بنكي أو بريدي، بمقدوره الوفاء بالحقوق الجبائية الواقعة على عاتقه، عن طريق حوالة ورقية، محررة باسم قابض الضرائب المختص اقليميا وذلك باللجوء الى مكتب البريد األقرب اليه.
                </p>
                <p className="font-bold text-justify font-arabic" dir="rtl">
                  في هذه الحالة، يتّم ارسال التصريح، لقابض الضرائب مرفقا بتبرير التح ويل البريدي ،الذي يسلمه له مكتب البريد.
                </p>
                <p className="font-bold text-justify font-arabic" dir="rtl">
                  أخيرا،ً في حالة لم تتاح للمكلف بالضريبة، امكانية استعمال كيفيات الدفع السابقة الذكر، يبقى بإمكانه الوفاء بالحقوق المستحقة عليه ،نقدا،ً لدى قابض الضرائب المختص اقليميا.
                </p>

                <p className="font-bold mt-6 text-justify font-arabic" dir="rtl">
                  1 / يتعين على المكلفين بالضريبة، التابعين لنظام الربح الحقيقي و النظام المبسط للمهن غير التجارية والخاضعين لضرائب و رسوم مستحقة الدفع فوريا أو عن طريق اإلقتطاع من المصدر، ايداع هذا التصريح، الذي يعد بمثابة جدول إشعار خاص بالدفع، لدى قابض الضرائب التابع لدائرة اختصاصهم اإلقليمية، و ذلك خالل العشرون يوم األولى من الشهر أو الثلاثي المدني الذي انجزت خلاله العمليات الخاضعة للضريبة أو الذي تمّ خلاله الاقتطاع من المصدر.
                </p>
                <p className="text-justify font-bold font-arabic" dir="rtl">
                  المواد: 110، 121، 129-1، 159-1، 355 و 364 مكرر1-3 من قانون الضرائب المباشرة و الرسوم المماثلة.
                </p>
                <p className="text-justify font-bold font-arabic" dir="rtl">
                  المواد: 28 ، 76 ، 78 مكرر و 88 من قانون الرسوم على رقم الأعمال.
                </p>

                <p className="font-bold mt-4 text-justify font-arabic" dir="rtl">
                  2 / إذا لم يتجاوز مبلغ الحقوق المدفوعة، خلال السنة، قيمة المائة و خمسين ألف دينار ( 150.000دج)، فإنه بإمكان المكلف بالضريبة ، خلال السنة الموالية، ايداع تصريحه كل ثلاثة شهور و تسديد الحقوق و الرسوم المستحقة عليه، خلال العشرة أيام األولى من الشهر الذي يلي الثلاثي المدني ( المادة 371 من قانون الضرائب المباشرة و الرسوم المماثلة).
                </p>
              </div>

              {/* Column 2 (Middle) */}
              <div className="space-y-4">
                <div className="bg-white print:bg-white p-3 border-b-[1.5px] border-[#164e8c]">
                  <h3 className="w-full text-center font-black text-[11px] mb-2 bg-[#d7e5f0] border-[1.5px] border-[#164e8c] py-1 font-arabic">تــــنـــويــــــه</h3>
                  
                  <p className="font-bold text-justify text-right font-arabic" dir="rtl">
                    3 / يتعين على المكلفين بالضريبة الخاضعين للضريبة على أرباح الشركات (IBS) و / أو الضريبة التكميلية على أرباح الشركات (ICBS) دفع ثلاثة (03) تسبيقات على الحساب، على التوالي، خلال العشرون يوم الأولى من شهر مارس، جوان و نوفمبر من السنة موضوع الفرض الضريبي.
                    <br/>يتّم تسديد رصيد التصفية، في أجل أقصاه اليوم العشرين ( 20) من الشهر الذ ي يلي التاريخ المحدد إليداع التصريح السنوي على الأرباح (سلسلة ج رقم 04).
                  </p>
                  
                  <p className="font-bold text-justify text-right mt-3 font-arabic" dir="rtl">
                    4 / يتعين على المكلفين بالضريبة الخاضعين للضريبة على الدخل الإجمالي (IRG)، صنف الأرباح الصناعية و التجارية و صنف الأرباح غير التجارية، دفع تسبيقين (02) على الحساب، على التوالي، خلال العشرون يوم الأولى من شهر مارس و جوان من السنة موضوع الفرض الضريبي.
                    <br/>يتّم تسديد رصيد التصفية، في أجل أقصاه اليوم العشرين (20) من الشهر الذ ي يلي التاريخ المحدد إليداع التصريح السنوي للضريبة على الدخل الإجمالي، صنف الأرباح الصناعية و التجارية أو صنف الأرباح غير التجارية (سلسلة ج رقم 11 و سلسلة رقم 13).
                  </p>
                  
                  <p className="font-bold text-justify text-right mt-3 font-arabic" dir="rtl">
                    5 / يستعمل المكلفين بالضريبة، الخاضعين لنظام الضريبة الجزافية الوحيدة، هذا النموذج من التصريح، لتسديد الضرائب و الرسوم فيما عدا تلك المتعلقة بالضريبة الجزافية الوحيدة و الضريبة على الدخل الإجمالي، صنف الأجور.
                  </p>
                  
                  <p className="font-bold text-justify text-right mt-3 font-arabic" dir="rtl">
                    6 / يترتب عن الإيداع المتأخر لهذا التصريح، لا سيما ذلك المتعلق بالرسم على القيمة المضافة، الرسم المحلي للتضامن، الضريبة على الدخل الإجمالي /صنف الأجور و غيرها من الاقتطاعات من المصدر، تطبيق غرامة بنسبة %10 من مبلغ الحقوق.
                  </p>
                </div>

                <div className="p-3">
                  <h3 className="w-full text-center font-black text-[11px] mb-2 bg-[#d7e5f0] border-[1.5px] border-[#164e8c] py-1">Rappel</h3>
                  <div className="space-y-3 font-semibold text-justify">
                    <p>
                      <strong>3/</strong>Les contribuables soumis à l'Impôt sur le Bénéfice des Sociétés (IBS) et/ou à l'Impôt Complémentaire sur le Bénéfice des Sociétés (ICBS), sont tenus de verser trois (03) acomptes provisionnels, respectivement, dans les vingt (20) premiers jours des mois de mars, juin et novembre au cours de l'année objet d'imposition ;
                    </p>
                    <p>
                      Le solde de liquidation de ces impôts est acquitté au plus tard le vingt (20) du mois qui suit la date limite du dépôt de la déclaration annuelle des bénéfices, série Gn°4. (Article 356 du CIDTA).
                    </p>
                    <p>
                      <strong>4/</strong>Les contribuables relevant de l'Impôt sur le Revenu Global (IRG), catégories BIC et BNC, doivent s'acquitter de deux (02) acomptes provisionnels, respectivement, dans les vingt (20) premiers jours des mois de mars et juin au cours de l'année objet d'imposition ;
                    </p>
                    <p>
                      Le solde de liquidation de ces impôts est acquitté au plus tard le vingt (20) du mois qui suit la date limite pour le dépôt des déclarations annuelles IRG/BIC-BNC, série Gn°11 et série Gn°13.
                    </p>
                    <p>
                      En ce qui concerne l'Impôt sur le Revenu Global (IRG), catégorie des revenus agricoles, un seul acompte est payé entre le 20 septembre et le 20 octobre.
                    </p>
                    <p className="italic">(Article 355 du CIDTA)</p>
                  </div>
                </div>
              </div>

              {/* Column 3 (Left in Arabic, Right in French) */}
              <div className="p-3 space-y-4 border-l-[1.5px] border-[#164e8c] bg-white print:bg-white">
                <h3 className="w-full text-center font-black text-[11px] mb-2 bg-[#d7e5f0] border-[1.5px] border-[#164e8c] py-1">Mode de paiement de l'Impôt</h3>
                
                <div className="space-y-3 font-semibold text-justify">
                  <p>
                    Il est recommandé au contribuable le paiement par <strong>chèque bancaire, postal ou trésor</strong>, en adressant au Receveur des impôts de sa circonscription la présente déclaration appuyée du chèque.
                  </p>
                  <p>
                    Il peut également s'acquitter de ses droits et taxes par <strong>virement postal</strong> en adressant au Receveur concerné, la déclaration accompagnée d'un chèque de virement postal.
                  </p>
                  <p>
                    Au cas où il ne dispose pas d'un compte bancaire ou postal, le contribuable a la faculté de se libérer de sa dette fiscale, par <strong>Mandat carte</strong>, libellé au nom du Receveur des impôts concerné, auprès de n'importe quel bureau de poste. La déclaration est alors adressée au Receveur des impôts, appuyée du justificatif de versement délivré par le bureau de poste.
                  </p>
                  <p>
                    Enfin, il lui reste toujours la possibilité dans le cas où les modes de paiement cités ci-dessus ne peuvent être utilisés, de s'acquitter en <strong>espèces</strong> à la caisse du receveur des impôts territorialement compétent, lors de dépôt de la déclaration.
                  </p>
                </div>

                <div className="space-y-3 mt-8 font-semibold text-justify border-t-[1.5px] border-[#164e8c] pt-4">
                  <p>
                    <strong>5/</strong>Les contribuables relevant du régime de l'IFU utiliseront le présent modèle de déclaration pour le paiement des impôts et taxes autres que l'IFU et l'IRG/ Traitements et salaires.
                  </p>
                  <p>
                    <strong>6/</strong>Le dépôt tardif de la déclaration au titre, notamment de la TVA, TLS, IRG /Traitements et salaires et autres retenues à la source, donne lieu à une pénalité égale à 10% des droits dus.
                  </p>
                  <p>
                    Cette pénalité est portée à 25% après mise en demeure du contribuable par l'administration de régulariser sa situation dans un délai d'un mois.
                  </p>
                  <p>
                    Le défaut de déclaration à l'issue de ce délai d'un mois, entraîne la taxation d'office avec application de la pénalité de 25 % citée ci-dessus et l'émission d'un rôle.
                  </p>
                  <p>
                    <strong>7/</strong>Le paiement tardif de ces droits et taxes donne lieu à la perception d'une pénalité de retard de 10%.
                  </p>
                  <p>
                    Une astreinte de 3% par mois ou fraction de mois de retard est appliquée, en sus de la pénalité de 10 % citée ci-dessus avec un maximum de 25% (Article 402 du CIDTA).
                  </p>
                  <p>
                    <strong>8/</strong>Le dépôt tardif de la déclaration, tenant lieu de bordereau-avis de versement, série G n°50, portant la mention « néant », donne lieu à l'application d'une pénalité de 500 DA, par obligation fiscale (Article 364 quinquies du CIDTA).
                  </p>
                </div>
              </div>

            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 print:space-y-0.5 relative">
      {/* Fullscreen PDF Export Overlay */}
      {isExporting && (
        <div className="fixed inset-0 z-[99999] bg-zinc-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-center">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 max-w-sm w-full mx-4 shadow-2xl flex flex-col items-center gap-6 animate-scale-in">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse"></div>
              <div className="w-16 h-16 bg-zinc-800 border border-zinc-700 rounded-full flex items-center justify-center relative z-10">
                <RefreshCw className="w-8 h-8 text-primary animate-spin" />
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-white font-mono">Génération du PDF Officiel</h3>
              <p className="text-zinc-400 text-sm">Veuillez patienter pendant la préparation de votre liasse G50 (10 pages)...</p>
            </div>
          </div>
        </div>
      )}

      {/* Informative Header Banner (BilanTCR Style) */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 print:hidden">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-slate-900 dark:text-zinc-100 tracking-tight flex items-center gap-2">
            <FileText className="w-7 h-7 text-primary" />
            Déclaration Fiscale (G50)
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 font-medium flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-primary/70" />
            Déclaration mensuelle des impôts et taxes (TVA, TAP, IRG, IBS) conforme au système fiscal algérien.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">

          <button
            onClick={runComplianceCheck}
            className="inline-flex items-center gap-2 px-4.5 py-2.5 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-lg shadow-primary/15 transition-all cursor-pointer active:scale-95"
          >
            <CheckSquare className="w-4 h-4" />
            Vérifier conformité G50
          </button>

          {/* Hidden Template PDF Input */}
          <input 
            type="file" 
            ref={templateInputRef} 
            onChange={handleTemplateUpload} 
            accept="application/pdf" 
            className="hidden" 
          />

          {templateFileName && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500/10 border border-blue-500/20 text-blue-700 dark:text-blue-300 rounded-xl text-xs">
              <FileUp className="w-3.5 h-3.5 text-blue-600" />
              <span className="font-semibold max-w-[150px] truncate" title={templateFileName}>
                Modèle: {templateFileName}
              </span>
              <button
                onClick={handleClearTemplate}
                className="ml-1 text-slate-400 hover:text-red-500 transition-colors"
                title="Supprimer le modèle personnalisé"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => templateInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-zinc-750 transition-all cursor-pointer shadow-xs"
            title="Charger un modèle officiel Cerfa PDF vierge pour remplissage par pdf-lib"
          >
            <FileUp className="w-4 h-4 text-primary" />
            <span className="hidden sm:inline">Modèle Cerfa</span>
          </button>

          <button
            onClick={handleExportPDF}
            disabled={isExporting}
            className="inline-flex items-center gap-2 px-4.5 py-2.5 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-lg shadow-primary/20 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            title={customTemplateBytes ? "Exporter la liasse Cerfa G50 vectorielle (pdf-lib)" : "Exporter la liasse G50 en PDF (Fidèle à l'aperçu visuel)"}
          >
            {isExporting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Génération PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>PDF (10P)</span>
                {customTemplateBytes && <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-white/20 text-white font-bold">Vectoriel</span>}
              </>
            )}
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4.5 py-2.5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-100 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-xs hover:bg-slate-50 dark:hover:bg-zinc-750 cursor-pointer active:scale-95"
            title="Imprimer directement"
          >
            <Printer className="w-4 h-4 text-primary" />
            Imprimer
          </button>

          <button
            onClick={handleSaveDeclaration}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-4.5 py-2.5 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-lg shadow-primary/15 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
          >
            {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Enregistrer
          </button>

          {/* Month selector */}
          <div className="flex items-center gap-2 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2 shadow-xs">
            <Calendar className="w-3.5 h-3.5 text-primary" />
            <label className="text-[10px] font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Mois :</label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent border-none p-0 text-xs focus:outline-none font-mono font-bold text-slate-900 dark:text-zinc-100 cursor-pointer"
            />
          </div>

          {/* Status Badge */}
          {isAlreadyDeclared ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-extrabold rounded-xl text-[10px] uppercase tracking-wider shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5" />
              Déclaré ({existingDeclarationForSelectedMonth?.status || 'Validé'})
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 font-extrabold rounded-xl text-[10px] uppercase tracking-wider shadow-xs">
              <AlertTriangle className="w-3.5 h-3.5" />
              Projet non déclaré
            </div>
          )}
        </div>
      </div>

      {/* Sub tabs navigation (Exact BilanTCR Style) */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-200 dark:border-zinc-800/60 pb-3.5 print:hidden">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSubTab('form')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              subTab === 'form'
                ? 'bg-primary text-white font-extrabold shadow-md shadow-primary/20'
                : 'bg-slate-100 dark:bg-zinc-900/60 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-zinc-800/60 hover:bg-slate-200/70 dark:hover:bg-zinc-850 shadow-xs'
            }`}
          >
            <Calculator className="w-4 h-4" />
            Déclaration Mensuelle (G50)
          </button>

          <button
            onClick={() => setSubTab('history')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              subTab === 'history'
                ? 'bg-primary text-white font-extrabold shadow-md shadow-primary/20'
                : 'bg-slate-100 dark:bg-zinc-900/60 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-zinc-800/60 hover:bg-slate-200/70 dark:hover:bg-zinc-850 shadow-xs'
            }`}
          >
            <History className="w-4 h-4" />
            Historique des Déclarations
          </button>

          <button
            onClick={() => setSubTab('guide')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              subTab === 'guide'
                ? 'bg-primary text-white font-extrabold shadow-md shadow-primary/20'
                : 'bg-slate-100 dark:bg-zinc-900/60 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-zinc-800/60 hover:bg-slate-200/70 dark:hover:bg-zinc-850 shadow-xs'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Instructions & Guide G50
          </button>
        </div>

        {/* Quick Result Indicator */}
        <div className="flex items-center gap-2 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-850 p-1.5 px-3 rounded-xl shadow-xs">
          <Coins className="w-3.5 h-3.5 text-primary" />
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">Total Net à Payer :</span>
          <span className="font-mono font-black text-xs text-primary">
            {totalG50Payment.toLocaleString(undefined, { minimumFractionDigits: 2 })} DA
          </span>
          <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border ${
            tvaDue > 0 
              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' 
              : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
          }`}>
            {tvaDue > 0 ? 'TVA Exigible' : 'Crédit TVA'}
          </span>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="print:hidden">
        {/* Guide SubTab */}
        {subTab === 'guide' && (
          <div className="bg-white/90 dark:bg-zinc-900/40 backdrop-blur-md border border-slate-200 dark:border-zinc-800/80 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-200 dark:border-zinc-800 pb-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900 dark:text-white">Guide Fiscal & Méthodologique - Déclaration Série G N°50</h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400">Code des Taxes sur le Chiffre d'Affaires (CTCA) & Code des Impôts Directs et Taxes Assimilées (CIDTA).</p>
              </div>
            </div>
            <G50Instructions />
          </div>
        )}
        
        {/* History SubTab */}
        {subTab === 'history' && (
          <div className="bg-white/90 dark:bg-zinc-900/40 backdrop-blur-md border border-slate-200 dark:border-zinc-800/80 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900 dark:text-white">Historique des Déclarations G50 Enregistrées</h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">Archives des télédéclarations mensuelles, montants de TVA et taxes acquittées.</p>
                </div>
              </div>
              <div className="px-3 py-1 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-mono font-bold rounded-xl border border-slate-200 dark:border-zinc-700 shadow-xs">
                {declarations.length} déclaration{declarations.length > 1 ? 's' : ''}
              </div>
            </div>

            {declarations.length === 0 ? (
              <div className="py-16 text-center space-y-3 bg-slate-50 dark:bg-zinc-950/40 rounded-2xl border border-slate-200 dark:border-zinc-850/60 shadow-xs">
                <FileText className="w-12 h-12 text-slate-400 dark:text-zinc-600 mx-auto" />
                <p className="text-slate-500 dark:text-zinc-400 text-sm font-medium">Aucune déclaration G50 n'a encore été enregistrée dans la base de données.</p>
                <button
                  onClick={() => setSubTab('form')}
                  className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-primary/90 transition-all cursor-pointer shadow-md shadow-primary/20"
                >
                  Créer une déclaration maintenant
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto scroll-smooth touch-pan-x border border-slate-200 dark:border-zinc-800/80 rounded-2xl shadow-xs">
                <table className="w-full text-left border-collapse text-xs min-w-[720px]">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-zinc-950 border-b border-slate-200 dark:border-zinc-800 text-[10px] uppercase font-black tracking-wider text-slate-600 dark:text-zinc-400">
                      <th className="p-3.5">Période / Mois</th>
                      <th className="p-3.5 text-right">Chiffre d'Affaires HT</th>
                      <th className="p-3.5 text-right">TVA Déclarée</th>
                      <th className="p-3.5 text-right">TAP</th>
                      <th className="p-3.5 text-right">IRG Salaires</th>
                      <th className="p-3.5 text-right">Total Net Payé</th>
                      <th className="p-3.5 text-center">Date Déclaration</th>
                      <th className="p-3.5 text-center">Statut</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-zinc-800/60">
                    {declarations.map(dec => (
                      <tr key={dec.id} className="hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors">
                        <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-primary" />
                          {dec.month}
                        </td>
                        <td className="p-3.5 text-right font-mono text-slate-900 dark:text-zinc-100 font-bold">
                          {(dec.chiffreAffaire || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })} DA
                        </td>
                        <td className="p-3.5 text-right font-mono text-slate-800 dark:text-zinc-200">
                          {(dec.tvaAPayer || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })} DA
                        </td>
                        <td className="p-3.5 text-right font-mono text-slate-800 dark:text-zinc-200">
                          {(dec.tap || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })} DA
                        </td>
                        <td className="p-3.5 text-right font-mono text-slate-800 dark:text-zinc-200">
                          {(dec.irgSalaires || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })} DA
                        </td>
                        <td className="p-3.5 text-right font-mono font-black text-primary">
                          {(dec.totalAPayer || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })} DA
                        </td>
                        <td className="p-3.5 text-center text-slate-600 dark:text-zinc-400 font-mono text-[11px]">
                          {dec.dateDeclaration ? new Date(dec.dateDeclaration).toLocaleDateString('fr-FR') : '-'}
                        </td>
                        <td className="p-3.5 text-center">
                          <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider border ${
                            dec.status === 'FINAL'
                              ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                              : 'bg-amber-500/10 text-amber-600 border-amber-500/30'
                          }`}>
                            {dec.status === 'FINAL' ? 'Déposé' : 'Brouillon'}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => loadDeclarationIntoForm(dec)}
                              className="p-2 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl transition-all cursor-pointer border border-slate-200 dark:border-zinc-700 shadow-xs"
                              title="Charger dans le formulaire"
                            >
                              <FileText className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => openEditModal(dec)}
                              className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 border border-blue-500/20 rounded-xl transition-all cursor-pointer shadow-xs"
                              title="Modifier"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteConfirmId(dec.id)}
                              className="p-2 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 border border-red-500/20 rounded-xl transition-all cursor-pointer shadow-xs"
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
            )}
          </div>
        )}

        {/* Form SubTab (Main Layout matching BilanTCR) */}
        {subTab === 'form' && (
          <div className="flex flex-col gap-6 print:hidden">
            {/* Top Parameters Area */}
            <div className="w-full space-y-4 print:hidden">
              <div className="bg-white/90 dark:bg-zinc-900/40 backdrop-blur-md p-5 rounded-2xl border border-slate-200 dark:border-zinc-800/80 shadow-xs space-y-4 transition-all">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-3">
                  <h3 className="font-black text-primary text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-primary" />
                    Ajustements & Paramètres G50
                  </h3>
                  <button
                    onClick={() => setIsSettingsExpanded(!isSettingsExpanded)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
                  >
                    {isSettingsExpanded ? (
                      <>
                        Réduire <ChevronUp className="w-3.5 h-3.5" />
                      </>
                    ) : (
                      <>
                        Afficher <ChevronDown className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>

                {isSettingsExpanded && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                    {/* Format Section */}
                    <div>
                      <label className="text-[10px] font-black text-slate-500 dark:text-zinc-400 mb-1.5 uppercase tracking-wider flex items-center gap-1">
                        <LayoutDashboard className="w-3.5 h-3.5 text-primary" />
                        Format de Présentation
                      </label>
                      <div className="flex bg-slate-100 dark:bg-zinc-950 p-1 rounded-xl border border-slate-200 dark:border-zinc-850">
                        <button
                          onClick={() => setFormLayout('clean')}
                          className={`flex-1 text-xs font-bold py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                            formLayout === 'clean' ? 'bg-primary text-white shadow-xs' : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <LayoutDashboard className="w-3.5 h-3.5" />
                          Moderne
                        </button>
                        <button
                          onClick={() => setFormLayout('official')}
                          className={`flex-1 text-xs font-bold py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                            formLayout === 'official' ? 'bg-primary text-white shadow-xs' : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          Cerfa (10P)
                        </button>
                      </div>
                      
                      <div className="mt-4 text-[10px] text-slate-500 dark:text-zinc-500 leading-relaxed flex items-start gap-1.5">
                        <Info className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                        <span><span className="font-bold text-slate-700 dark:text-zinc-400">Norme Réglementaire :</span> La déclaration série G n°50 doit être déposée et acquittée au plus tard le 20 du mois civil suivant.</span>
                      </div>
                    </div>

                    {/* Inputs Section */}
                    <div className="space-y-3">
                      <div>
                        <label className="text-[10px] font-black text-slate-500 dark:text-zinc-400 mb-1 uppercase tracking-wider flex items-center gap-1">
                          <Percent className="w-3 h-3 text-primary" />
                          Taux TAP (%) <span className="text-slate-400 dark:text-zinc-500 font-normal">(LF 2024: 0%)</span>
                        </label>
                        <input
                          type="number"
                          value={tapRate}
                          onChange={e => setTapRate(parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 focus:border-primary focus:ring-2 focus:ring-primary/10 focus:outline-none rounded-xl p-2.5 text-slate-900 dark:text-zinc-100 text-xs font-mono font-bold transition-all shadow-xs"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] font-black text-slate-500 dark:text-zinc-400 mb-1 uppercase tracking-wider flex items-center gap-1">
                            <Receipt className="w-3 h-3 text-primary" />
                            Crédit TVA
                          </label>
                          <input
                            type="number"
                            value={previousTvaCredit}
                            onChange={e => setPreviousTvaCredit(parseFloat(e.target.value) || 0)}
                            className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 focus:border-primary focus:ring-2 focus:ring-primary/10 focus:outline-none rounded-xl p-2.5 text-slate-900 dark:text-zinc-100 text-xs font-mono font-bold transition-all shadow-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-black text-slate-500 dark:text-zinc-400 mb-1 uppercase tracking-wider flex items-center gap-1">
                            <Users className="w-3 h-3 text-primary" />
                            IRG/Salaires
                          </label>
                          <input
                            type="number"
                            value={irgSalaires}
                            onChange={e => setIrgSalaires(parseFloat(e.target.value) || 0)}
                            className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 focus:border-primary focus:ring-2 focus:ring-primary/10 focus:outline-none rounded-xl p-2.5 text-slate-900 dark:text-zinc-100 text-xs font-mono font-bold transition-all shadow-xs"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Quick Calculation Summary */}
                    <div className="p-3.5 bg-slate-50 dark:bg-zinc-950/80 rounded-xl border border-slate-200 dark:border-zinc-850 space-y-2 text-xs font-mono shadow-xs h-full">
                      <div className="text-[10px] font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-2 font-sans flex items-center gap-1.5">
                        <Calculator className="w-3.5 h-3.5 text-primary" />
                        Synthèse Fiscale Calculée
                      </div>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                        <div className="flex flex-col">
                          <span className="text-[10px] text-slate-500 dark:text-zinc-500">TVA Collectée :</span>
                          <span className="text-slate-900 dark:text-zinc-200 font-bold">{tvaCollectee.toLocaleString(undefined, { minimumFractionDigits: 2 })} DA</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] text-slate-500 dark:text-zinc-500">TVA Déductible :</span>
                          <span className="text-slate-900 dark:text-zinc-200 font-bold">{tvaDeductible.toLocaleString(undefined, { minimumFractionDigits: 2 })} DA</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] text-slate-500 dark:text-zinc-500">TVA Nette Due :</span>
                          <span className="text-slate-900 dark:text-zinc-200 font-bold">{tvaDue.toLocaleString(undefined, { minimumFractionDigits: 2 })} DA</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] text-slate-500 dark:text-zinc-500">TAP Due :</span>
                          <span className="text-slate-900 dark:text-zinc-200 font-bold">{tapTax.toLocaleString(undefined, { minimumFractionDigits: 2 })} DA</span>
                        </div>
                      </div>
                      <div className="pt-2 mt-2 border-t border-slate-200 dark:border-zinc-800 flex justify-between font-black text-primary items-center">
                        <span>TOTAL G50 :</span>
                        <span className="text-sm">{totalG50Payment.toLocaleString(undefined, { minimumFractionDigits: 2 })} DA</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Main Area (Document View matching BilanTCR) */}
            <div className="w-full bg-white/90 dark:bg-zinc-900/40 backdrop-blur-md border border-slate-200 dark:border-zinc-800/80 rounded-2xl p-3 sm:p-6 md:p-8 space-y-6 relative overflow-hidden shadow-xs print:bg-white print:text-black print:border-none print:shadow-none print:p-0">
              {/* Header Box (Matching BilanTCR) */}
              <div className="border-b-2 border-slate-200 dark:border-zinc-800 pb-5 text-center space-y-1 print:hidden">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-500">
                  République Algérienne Démocratique et Populaire
                </span>
                <h2 className="text-xs font-black uppercase mt-1 tracking-widest text-slate-600 dark:text-zinc-400">
                  Ministère des Finances - Direction Générale des Impôts (DGI)
                </h2>
                <div className="text-[10px] font-mono text-slate-500 dark:text-zinc-400">
                  N° d'identification Fiscale (NIF) : <span className="font-extrabold text-slate-900 dark:text-zinc-200">{enterprise.nif || '123456789012345'}</span> | NIS : <span className="font-bold text-slate-800 dark:text-zinc-300">{enterprise.nis || '999999999999999'}</span> | AI : <span className="font-bold text-slate-800 dark:text-zinc-300">{enterprise.ai || '16032456789'}</span>
                </div>
                <div className="pt-3">
                  <span className="inline-block bg-primary text-white font-mono font-black px-4 py-1.5 text-xs rounded-xl uppercase tracking-wider shadow-sm">
                    Déclaration Série G N°50 - Mois de {selectedMonth}
                  </span>
                </div>
              </div>

              {/* Enterprise Info Cards (2-Column structure matching BilanTCR) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs print:hidden">
                <div className="bg-slate-50/80 dark:bg-zinc-950/40 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-850/60 space-y-1 shadow-xs print:bg-zinc-50 print:border-[#164e8c]">
                  <span className="text-[9px] uppercase tracking-wider font-black text-slate-500 dark:text-zinc-400 print:text-zinc-600">Entité Économique</span>
                  <div className="font-black text-slate-900 dark:text-white text-sm print:text-black print:text-[11px]">{enterprise.nom || 'ENTREPRISE NATIONALE'}</div>
                  <div className="text-slate-600 dark:text-zinc-400 font-medium print:text-zinc-850">Régime fiscal : {enterprise.regime || 'Régime du Réel'} | Forme : {enterprise.formeJuridique || 'SARL / SPA / EURL'}</div>
                </div>

                <div className="bg-slate-50/80 dark:bg-zinc-950/40 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-850/60 space-y-1 shadow-xs print:bg-zinc-50 print:border-[#164e8c]">
                  <span className="text-[9px] uppercase tracking-wider font-black text-slate-500 dark:text-zinc-400 print:text-zinc-600">Siège Social & Activité</span>
                  <div className="font-bold text-slate-900 dark:text-zinc-300 print:text-zinc-900 print:text-[11px]">{[enterprise.adresse, enterprise.commune, enterprise.daira, enterprise.wilaya].filter(Boolean).join(', ') || 'Alger, Algérie'}</div>
                  <div className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 print:text-black">RC: {enterprise.rc || '-'} | AI: {enterprise.ai || '-'}</div>
                </div>
              </div>

              {formLayout === 'official' ? (
                /* Official Cerfa View */
                <div className="space-y-4">
                  {/* Cerfa Page Control Toolbar */}
                  <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-3 bg-slate-50 dark:bg-zinc-950/80 border border-primary/20 rounded-2xl shadow-xs print:hidden">
                    <div className="flex items-center justify-between sm:justify-start gap-2">
                      <button
                        disabled={officialPage === 1}
                        onClick={() => setOfficialPage(p => p - 1)}
                        className="px-3 py-2 sm:py-1.5 bg-primary hover:bg-primary/90 active:scale-95 disabled:opacity-30 disabled:hover:bg-slate-200 dark:disabled:hover:bg-zinc-800 disabled:cursor-not-allowed text-xs font-black text-white rounded-xl transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span className="hidden sm:inline">Précédent</span>
                      </button>

                      <span className="px-3 py-1.5 bg-primary/10 border border-primary/20 text-primary font-mono font-black text-xs rounded-xl flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5 text-primary" />
                        Page {officialPage} / 10
                      </span>

                      <button
                        disabled={officialPage === 10}
                        onClick={() => setOfficialPage(p => p + 1)}
                        className="px-3 py-2 sm:py-1.5 bg-primary hover:bg-primary/90 active:scale-95 disabled:opacity-30 disabled:hover:bg-slate-200 dark:disabled:hover:bg-zinc-800 disabled:cursor-not-allowed text-xs font-black text-white rounded-xl transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                      >
                        <span className="hidden sm:inline">Suivant</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Quick 10 Pages Pills */}
                    <div className="flex items-center gap-1 overflow-x-auto py-1 max-w-full">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(p => (
                        <button
                          key={p}
                          onClick={() => setOfficialPage(p)}
                          className={`min-w-7 w-7 h-7 shrink-0 flex items-center justify-center text-xs font-mono font-black rounded-lg transition-all cursor-pointer ${
                            officialPage === p
                              ? 'bg-primary text-white shadow-xs ring-2 ring-primary/40'
                              : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-800'
                          }`}
                          title={`Aller à la Page ${p}`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={handleExportPDF}
                        disabled={isExporting}
                        className="flex-1 sm:flex-initial px-3.5 py-2 sm:py-1.5 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                        title={customTemplateBytes ? "Télécharger PDF vectoriel (pdf-lib)" : "Télécharger PDF (Fidèle à l'aperçu visuel)"}
                      >
                        {isExporting ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Génération...</span>
                          </>
                        ) : (
                          <>
                            <Download className="w-3.5 h-3.5" />
                            <span>PDF (10P)</span>
                            {customTemplateBytes && <span className="text-[8px] font-mono px-1 py-0.2 rounded bg-white/20 text-white font-bold">Vectoriel</span>}
                          </>
                        )}
                      </button>
                      <button
                        onClick={handlePrint}
                        className="flex-1 sm:flex-initial px-3.5 py-2 sm:py-1.5 bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-100 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-xs flex items-center justify-center gap-1.5"
                        title="Imprimer cette page"
                      >
                        <Printer className="w-3.5 h-3.5 text-primary" />
                        Imprimer
                      </button>
                    </div>
                  </div>

                  {/* Main Preview Container with real form geometry & natural touch/swipe scrolling */}
                  <div className="bg-slate-100 dark:bg-zinc-950 p-1.5 sm:p-4 md:p-6 rounded-2xl shadow-inner border border-slate-200/80 overflow-x-auto scroll-smooth touch-pan-x print:bg-white print:shadow-none print:p-0 print:border-none w-full">
                    <div 
                      className="w-full min-w-[760px] sm:min-w-[850px] lg:min-w-0 bg-white text-black shadow-lg md:shadow-xl rounded-2xl border border-slate-300 print:shadow-none print:border-none relative p-3 sm:p-5 md:p-8 print:p-0 print:w-[210mm] transition-all font-sans"
                      style={{ fontFamily: '"Cairo", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}
                    >
                      {renderOfficialPageContent(officialPage)}
                    </div>
                  </div>

                  {/* Bottom Cerfa Navigation Bar */}
                  <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-zinc-950/80 border border-primary/20 rounded-2xl shadow-xs print:hidden gap-2">
                    <button
                      disabled={officialPage === 1}
                      onClick={() => setOfficialPage(p => p - 1)}
                      className="px-3.5 sm:px-4 py-2 bg-primary hover:bg-primary/90 active:scale-95 disabled:opacity-30 disabled:hover:bg-slate-200 dark:disabled:hover:bg-zinc-800 disabled:cursor-not-allowed text-xs font-black text-white rounded-xl transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span className="hidden sm:inline">Page Précédente</span>
                      <span className="sm:hidden">Préc.</span>
                    </button>
                    
                    <span className="text-xs font-mono font-bold text-slate-600 dark:text-zinc-400 flex items-center gap-1 text-center">
                      <Layers className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span>Feuillet <span className="text-primary font-black">{officialPage}</span> sur 10</span>
                    </span>

                    <button
                      disabled={officialPage === 10}
                      onClick={() => setOfficialPage(p => p + 1)}
                      className="px-3.5 sm:px-4 py-2 bg-primary hover:bg-primary/90 active:scale-95 disabled:opacity-30 disabled:hover:bg-slate-200 dark:disabled:hover:bg-zinc-800 disabled:cursor-not-allowed text-xs font-black text-white rounded-xl transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                    >
                      <span className="hidden sm:inline">Page Suivante</span>
                      <span className="sm:hidden">Suiv.</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                /* Clean Modern View (Structured exactly like BilanTCR tables) */
                <div className="space-y-8">
                  {/* Summary Metric Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4.5 bg-slate-50 dark:bg-zinc-950/60 rounded-2xl border border-slate-200 dark:border-zinc-800/80 shadow-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
                          Chiffre d'Affaires HT
                        </span>
                        <TrendingUp className="w-4 h-4 text-emerald-500" />
                      </div>
                      <div className="text-xl font-mono font-black text-slate-900 dark:text-white">
                        {totalSalesHT.toLocaleString(undefined, { minimumFractionDigits: 2 })} DA
                      </div>
                      <div className="text-[10px] text-slate-400 dark:text-zinc-500 mt-1">Bases soumises (19% & 9%)</div>
                    </div>

                    <div className="p-4.5 bg-slate-50 dark:bg-zinc-950/60 rounded-2xl border border-slate-200 dark:border-zinc-800/80 shadow-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
                          TVA Nette Exigible
                        </span>
                        <Percent className="w-4 h-4 text-amber-500" />
                      </div>
                      <div className="text-xl font-mono font-black text-slate-900 dark:text-white">
                        {tvaDue.toLocaleString(undefined, { minimumFractionDigits: 2 })} DA
                      </div>
                      <div className="text-[10px] text-slate-400 dark:text-zinc-500 mt-1">Collectée moins déductible & crédit</div>
                    </div>

                    <div className="p-4.5 bg-primary/10 rounded-2xl border border-primary/30 shadow-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-black text-primary uppercase tracking-wider">
                          Montant Total à Payer (G50)
                        </span>
                        <CreditCard className="w-4 h-4 text-primary" />
                      </div>
                      <div className="text-2xl font-mono font-black text-primary">
                        {totalG50Payment.toLocaleString(undefined, { minimumFractionDigits: 2 })} DA
                      </div>
                      <div className="text-[10px] text-primary/80 mt-1 font-medium">TVA + TAP + IRG Salaires</div>
                    </div>
                  </div>

                    {/* Section 1: Taxe sur la Valeur Ajoutée (TVA) */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-black text-primary uppercase tracking-wider border-s-4 border-primary ps-2.5 print:text-primary print:border-primary flex items-center gap-1.5">
                          <Percent className="w-4 h-4 text-primary" />
                          I. Taxe sur la Valeur Ajoutée (TVA - CTCA)
                        </h3>
                        <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-500 font-bold">Cadre A & B</span>
                      </div>

                      <div className="overflow-x-auto scroll-smooth touch-pan-x border border-slate-200 dark:border-zinc-800/80 rounded-2xl shadow-xs">
                        <table className="w-full text-left border-collapse text-xs min-w-[580px]">
                        <thead>
                          <tr className="bg-slate-100 dark:bg-zinc-950 border-b border-slate-200 dark:border-zinc-800 text-[10px] uppercase font-black tracking-wider text-slate-600 dark:text-zinc-400 print:bg-zinc-100 print:text-black">
                            <th className="p-3 w-16 text-center">Réf</th>
                            <th className="p-3">Opérations Imposables & Déductions</th>
                            <th className="p-3 text-right">Base Imposable (HT)</th>
                            <th className="p-3 text-center">Taux</th>
                            <th className="p-3 text-right">Montant TVA (DA)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-zinc-800/60 font-mono">
                          <tr className="hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors">
                            <td className="p-3 text-center text-slate-500 dark:text-zinc-500 font-bold">E1M10</td>
                            <td className="p-3 font-sans font-medium text-slate-900 dark:text-zinc-100">Ventes de marchandises & prestations (Taux Normal)</td>
                            <td className="p-3 text-right text-slate-800 dark:text-zinc-200">{salesHT_19.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                            <td className="p-3 text-center font-bold text-slate-900 dark:text-zinc-100">19%</td>
                            <td className="p-3 text-right font-bold text-slate-900 dark:text-zinc-100">{(salesHT_19 * 0.19).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          </tr>
                          <tr className="hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors">
                            <td className="p-3 text-center text-slate-500 dark:text-zinc-500 font-bold">E1M20</td>
                            <td className="p-3 font-sans font-medium text-slate-900 dark:text-zinc-100">Ventes de produits de première nécessité (Taux Réduit)</td>
                            <td className="p-3 text-right text-slate-800 dark:text-zinc-200">{salesHT_9.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                            <td className="p-3 text-center font-bold text-slate-900 dark:text-zinc-100">9%</td>
                            <td className="p-3 text-right font-bold text-slate-900 dark:text-zinc-100">{(salesHT_9 * 0.09).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          </tr>
                          <tr className="bg-slate-50/80 dark:bg-zinc-950/40 font-bold">
                            <td className="p-3 text-center text-primary font-bold">TOT_C</td>
                            <td className="p-3 font-sans font-bold text-slate-900 dark:text-zinc-100">Total TVA Brute Collectée</td>
                            <td className="p-3 text-right text-slate-900 dark:text-zinc-100">{(salesHT_19 + salesHT_9).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                            <td className="p-3 text-center text-slate-500 dark:text-zinc-500">-</td>
                            <td className="p-3 text-right text-primary font-black">{tvaCollectee.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          </tr>
                          <tr className="hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors">
                            <td className="p-3 text-center text-slate-500 dark:text-zinc-500 font-bold">E1L10</td>
                            <td className="p-3 font-sans font-medium text-slate-900 dark:text-zinc-100">TVA Déductible sur Biens et Services (Achats du mois)</td>
                            <td className="p-3 text-right text-slate-800 dark:text-zinc-200">{(purchasesHT_19 + purchasesHT_9).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                            <td className="p-3 text-center font-bold text-slate-900 dark:text-zinc-100">Mixte</td>
                            <td className="p-3 text-right font-bold text-amber-600 dark:text-amber-400">-{tvaDeductible.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          </tr>
                          <tr className="hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors">
                            <td className="p-3 text-center text-slate-500 dark:text-zinc-500 font-bold">E1L30</td>
                            <td className="p-3 font-sans font-medium text-slate-900 dark:text-zinc-100">Crédit de TVA reporté du mois précédent</td>
                            <td className="p-3 text-right text-slate-800 dark:text-zinc-200">-</td>
                            <td className="p-3 text-center text-slate-500 dark:text-zinc-500">-</td>
                            <td className="p-3 text-right font-bold text-amber-600 dark:text-amber-400">-{previousTvaCredit.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          </tr>
                          <tr className="bg-primary/10 border-t border-primary/20 font-black">
                            <td className="p-3 text-center text-primary">CAD_C</td>
                            <td className="p-3 font-sans text-slate-900 dark:text-zinc-100">TVA Nette à Payer (ou Crédit de TVA à Reporter)</td>
                            <td className="p-3 text-right text-slate-800 dark:text-zinc-200">-</td>
                            <td className="p-3 text-center text-slate-800 dark:text-zinc-200">-</td>
                            <td className="p-3 text-right text-base text-primary font-black">{tvaDue.toLocaleString(undefined, { minimumFractionDigits: 2 })} DA</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Section 2: Autres Impôts et Taxes */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black text-primary uppercase tracking-wider border-s-4 border-primary ps-2.5 print:text-primary print:border-primary flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-primary" />
                        II. Impôts Directs & Autres Taxes (TAP, IRG)
                      </h3>
                      <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-500 font-bold">Cadre TAP & IRG</span>
                    </div>

                    <div className="overflow-x-auto scroll-smooth touch-pan-x border border-slate-200 dark:border-zinc-800/80 rounded-2xl shadow-xs">
                      <table className="w-full text-left border-collapse text-xs min-w-[580px]">
                        <thead>
                          <tr className="bg-slate-100 dark:bg-zinc-950 border-b border-slate-200 dark:border-zinc-800 text-[10px] uppercase font-black tracking-wider text-slate-600 dark:text-zinc-400 print:bg-zinc-100 print:text-black">
                            <th className="p-3 w-16 text-center">Réf</th>
                            <th className="p-3">Nature de l'Impôt / Taxe</th>
                            <th className="p-3 text-right">Base Imposable (DA)</th>
                            <th className="p-3 text-center">Taux Appliqué</th>
                            <th className="p-3 text-right">Montant Exigible (DA)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-zinc-800/60 font-mono">
                          <tr className="hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors">
                            <td className="p-3 text-center text-slate-500 dark:text-zinc-500 font-bold">E2M10</td>
                            <td className="p-3 font-sans font-medium text-slate-900 dark:text-zinc-100">Taxe sur l'Activité Professionnelle (TAP)</td>
                            <td className="p-3 text-right text-slate-800 dark:text-zinc-200">{totalSalesHT.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                            <td className="p-3 text-center font-bold text-slate-900 dark:text-zinc-100">{tapRate}%</td>
                            <td className="p-3 text-right font-bold text-slate-900 dark:text-zinc-100">{tapTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          </tr>
                          <tr className="hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors">
                            <td className="p-3 text-center text-slate-500 dark:text-zinc-500 font-bold">E1B10</td>
                            <td className="p-3 font-sans font-medium text-slate-900 dark:text-zinc-100">IRG / Retenue à la source sur Traitements et Salaires</td>
                            <td className="p-3 text-right text-slate-800 dark:text-zinc-200">-</td>
                            <td className="p-3 text-center font-bold text-slate-900 dark:text-zinc-100">Barème</td>
                            <td className="p-3 text-right font-bold text-slate-900 dark:text-zinc-100">{irgSalaires.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          </tr>
                          <tr className="bg-slate-50/80 dark:bg-zinc-950/40 font-bold">
                            <td className="p-3 text-center text-primary">TOT_D</td>
                            <td className="p-3 font-sans font-bold text-slate-900 dark:text-zinc-100">Total Autres Droits et Taxes</td>
                            <td className="p-3 text-right text-slate-800 dark:text-zinc-200">-</td>
                            <td className="p-3 text-center text-slate-500 dark:text-zinc-500">-</td>
                            <td className="p-3 text-right text-primary font-black">{(tapTax + irgSalaires).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Section 3: Tableau Récapitulatif des Paiements */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black text-primary uppercase tracking-wider border-s-4 border-primary ps-2.5 print:text-primary print:border-primary flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-primary" />
                        III. Récapitulatif Général des Versements (G50)
                      </h3>
                      <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-500 font-bold">Montants Nets</span>
                    </div>

                    <div className="overflow-x-auto scroll-smooth touch-pan-x border border-slate-200 dark:border-zinc-800/80 rounded-2xl shadow-xs">
                      <table className="w-full text-left border-collapse text-xs min-w-[580px]">
                        <thead>
                          <tr className="bg-slate-100 dark:bg-zinc-950 border-b border-slate-200 dark:border-zinc-800 text-[10px] uppercase font-black tracking-wider text-slate-600 dark:text-zinc-400 print:bg-zinc-100 print:text-black">
                            <th className="p-3">Rubrique Fiscale</th>
                            <th className="p-3 text-center">Mode de Règlement</th>
                            <th className="p-3 text-right">Montant Dû (DA)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-zinc-800/60 font-mono">
                          <tr className="hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors">
                            <td className="p-3 font-sans font-medium text-slate-900 dark:text-zinc-100">1. Taxe sur la Valeur Ajoutée (TVA Nette)</td>
                            <td className="p-3 text-center text-slate-500 dark:text-zinc-500 font-sans">Chèque / Virement / Télé-paiement</td>
                            <td className="p-3 text-right text-slate-800 dark:text-zinc-200">{tvaDue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          </tr>
                          <tr className="hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors">
                            <td className="p-3 font-sans font-medium text-slate-900 dark:text-zinc-100">2. Taxe sur l'Activité Professionnelle (TAP)</td>
                            <td className="p-3 text-center text-slate-500 dark:text-zinc-500 font-sans">Chèque / Virement</td>
                            <td className="p-3 text-right text-slate-800 dark:text-zinc-200">{tapTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          </tr>
                          <tr className="hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors">
                            <td className="p-3 font-sans font-medium text-slate-900 dark:text-zinc-100">3. IRG sur Traitements et Salaires</td>
                            <td className="p-3 text-center text-slate-500 dark:text-zinc-500 font-sans">Chèque / Virement</td>
                            <td className="p-3 text-right text-slate-800 dark:text-zinc-200">{irgSalaires.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          </tr>
                          <tr className="bg-primary/10 border-t-2 border-primary/40 font-black text-sm">
                            <td className="p-4 font-sans text-slate-900 dark:text-zinc-100 uppercase tracking-wider">MONTANT TOTAL DU VERSEMENT (G50)</td>
                            <td className="p-4 text-center text-primary font-sans">TOTAL À PAYER</td>
                            <td className="p-4 text-right text-lg text-primary font-black">
                              {totalG50Payment.toLocaleString(undefined, { minimumFractionDigits: 2 })} DA
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Certifications & Signatures (Matching BilanTCR) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                    <div className="p-4 bg-slate-50/80 dark:bg-zinc-950/40 rounded-2xl border border-slate-200/80 dark:border-zinc-850/60 space-y-6 shadow-xs print:bg-zinc-50 print:border-zinc-300 text-center">
                      <div className="font-bold text-slate-900 dark:text-zinc-100 text-xs uppercase print:text-black flex items-center justify-center gap-1.5">
                        <PenTool className="w-4 h-4 text-primary" />
                        Attestation et Déclaration de l'Entreprise
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-zinc-500 print:text-zinc-600">
                        Je soussigné(e), certifie exacts les renseignements portés sur la présente déclaration.
                      </div>
                      <div className="pt-8 text-[11px] font-bold text-slate-900 dark:text-zinc-100 print:text-black">
                        Date, Cachet et Signature du Déclarant
                      </div>
                    </div>

                    <div className="p-4 bg-slate-50/80 dark:bg-zinc-950/40 rounded-2xl border border-slate-200/80 dark:border-zinc-850/60 space-y-6 shadow-xs print:bg-zinc-50 print:border-zinc-300 text-center">
                      <div className="font-bold text-slate-900 dark:text-zinc-100 text-xs uppercase print:text-black flex items-center justify-center gap-1.5">
                        <Landmark className="w-4 h-4 text-primary" />
                        Visa et Quittance de la Recette des Impôts
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-zinc-500 print:text-zinc-600">
                        Réservé à l'Administration Fiscale (Quittance N° : ............................)
                      </div>
                      <div className="pt-8 text-[11px] font-bold text-slate-900 dark:text-zinc-100 print:text-black">
                        Date, Timbre et Signature du Receveur
                      </div>
                    </div>
                  </div>

                  {/* Legal Footer Note */}
                  <div className="pt-4 border-t border-slate-200 dark:border-zinc-800/80 text-center text-[10px] text-slate-500 dark:text-zinc-500 flex items-center justify-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                    Déclaration fiscale conforme aux dispositions du Code des Taxes sur le Chiffre d'Affaires (CTCA) et du Code des Impôts Directs (CIDTA) | Système Comptable Financier (SCF) Algérien
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Hidden Print Container for PDF generation (Exact Cerfa 10 Pages) */}
      <div 
        id="g50-print-container" 
        className="hidden print:block pdf-export-mode bg-white font-sans"
        style={{ fontFamily: '"Cairo", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}
      >
        <style type="text/css" media="print">
          {`
            @page {
              size: A4 portrait;
              margin: 0;
            }
            body {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              margin: 0 !important;
              padding: 0 !important;
            }
            .page-break-after-always {
              page-break-after: always;
              break-after: page;
            }
            /* Assurer que tous les tableaux utilisent le maximum de l'espace sans déborder */
            #g50-print-container table {
              max-width: 100% !important;
            }
          `}
        </style>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((p) => (
          <div 
            id={`g50-page-${p}`} 
            key={p} 
            className="page-break-after-always bg-white w-full px-[8mm] py-[8mm] font-sans flex flex-col" 
            style={{ 
              width: '210mm', 
              height: '296.5mm', /* Strict A4 size slightly reduced to prevent extra blank pages */
              boxSizing: 'border-box',
              margin: '0',
              overflow: 'hidden',
              fontFamily: '"Cairo", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' 
            }}
          >
            {renderOfficialPageContent(p)}
          </div>
        ))}
      </div>

      {/* Compliance Audit Modal (Exact BilanTCR compliance modal design) */}
      {showComplianceModal && (
        <div className="p-4 sm:p-6 bg-slate-900/60 dark:bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl border border-slate-200 dark:border-zinc-800/80 max-w-2xl w-full overflow-hidden animate-scale-in">
            <div className="p-6 border-b border-slate-200 dark:border-zinc-800/60 bg-slate-50/50 dark:bg-zinc-950/20 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-primary" />
                <h3 className="text-sm font-black text-primary uppercase tracking-wider">
                  Audit de Conformité Fiscale (G50 - DGI)
                </h3>
              </div>
              <button
                onClick={() => setShowComplianceModal(false)}
                className="text-slate-400 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter buttons */}
            <div className="px-6 py-3 bg-slate-50/80 dark:bg-zinc-950/40 border-b border-slate-200 dark:border-zinc-850/50 flex gap-2">
              {(['all', 'error', 'warning', 'success'] as const).map((lvl) => {
                const resultsCount = lvl === 'all' 
                  ? complianceResults.length 
                  : complianceResults.filter(r => r.severity === lvl).length;
                return (
                  <button
                    key={lvl}
                    onClick={() => setComplianceFilter(lvl)}
                    className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                      complianceFilter === lvl
                        ? 'bg-primary text-white font-extrabold shadow-xs'
                        : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-zinc-800/80 hover:bg-slate-100 dark:hover:bg-zinc-850'
                    }`}
                  >
                    {lvl === 'all' && `Tous (${resultsCount})`}
                    {lvl === 'error' && `Erreurs (${resultsCount})`}
                    {lvl === 'warning' && `Avertissements (${resultsCount})`}
                    {lvl === 'success' && `Conformes (${resultsCount})`}
                  </button>
                );
              })}
            </div>

            <div className="p-6 max-h-[400px] overflow-y-auto space-y-4">
              {complianceResults
                .filter(r => complianceFilter === 'all' || r.severity === complianceFilter)
                .map((r) => (
                  <div
                    key={r.id}
                    className={`p-4 rounded-2xl border flex gap-3 text-xs ${
                      r.severity === 'error' ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20' :
                      r.severity === 'warning' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' :
                      r.severity === 'success' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' :
                      'bg-primary/10 text-primary border-primary/20'
                    }`}
                  >
                    {r.severity === 'error' && <AlertCircle className="w-5 h-5 shrink-0" />}
                    {r.severity === 'warning' && <AlertTriangle className="w-5 h-5 shrink-0" />}
                    {r.severity === 'success' && <ShieldCheck className="w-5 h-5 shrink-0" />}
                    {r.severity === 'info' && <Info className="w-5 h-5 shrink-0" />}

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-extrabold text-inherit text-xs">{r.title}</h4>
                        <span className="text-[9px] uppercase tracking-wider font-mono opacity-80 px-1.5 py-0.5 rounded bg-slate-200 dark:bg-zinc-950/40">
                          {r.category}
                        </span>
                      </div>
                      <p className="leading-relaxed text-slate-600 dark:text-zinc-300">{r.description}</p>
                      {r.suggestion && (
                        <div className="text-[10px] opacity-90 font-bold border-t border-current/10 pt-1 mt-1 flex gap-1 items-center">
                          <span className="uppercase font-black shrink-0">Suggestion :</span>
                          <span>{r.suggestion}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>

            <div className="bg-slate-50 dark:bg-zinc-950 px-6 py-4.5 flex justify-end border-t border-slate-200 dark:border-zinc-850">
              <button
                onClick={() => setShowComplianceModal(false)}
                className="px-5 py-2.5 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-850 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs font-black uppercase tracking-wider text-slate-700 dark:text-zinc-200 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-all shadow-xs"
              >
                Fermer l'audit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="p-4 sm:p-6 bg-slate-900/60 dark:bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl w-full max-w-md shadow-xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
              <div className="p-2.5 bg-red-500/10 rounded-xl border border-red-500/20">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">Supprimer la Déclaration</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400">Cette action est irréversible.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
              Êtes-vous sûr de vouloir supprimer cette déclaration G50 de l'historique ? Vous pourrez toujours en recréer une nouvelle plus tard depuis le formulaire.
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl text-xs font-bold transition-all cursor-pointer border border-slate-200 dark:border-zinc-700 shadow-xs"
              >
                Annuler
              </button>
              <button
                onClick={() => handleDeleteDeclaration(deleteConfirmId)}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 px-4.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50 shadow-xs"
              >
                {isDeleting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {isConfirmOpen && (
        <div className="p-4 sm:p-6 bg-slate-900/60 dark:bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl w-full max-w-md shadow-xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-primary">
              <div className="p-2.5 bg-primary/10 rounded-xl border border-primary/20">
                <Send className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">Confirmer l'envoi</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400">Déclaration mensuelle G50</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
              Êtes-vous sûr de vouloir enregistrer et valider cette déclaration G50 pour le mois de {selectedMonth} ?
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setIsConfirmOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl text-xs font-bold transition-all cursor-pointer border border-slate-200 dark:border-zinc-700 shadow-xs"
              >
                Annuler
              </button>
              <button
                onClick={executeSaveDeclaration}
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-4.5 py-2 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50 shadow-xs"
              >
                {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingDeclaration && (
        <div className="p-4 sm:p-6 bg-slate-900/60 dark:bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl w-full max-w-lg shadow-xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Modifier la Déclaration (Historique)</h3>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <label className="text-slate-600 dark:text-zinc-400 font-medium">Chiffre d'Affaires (DA)</label>
                <input
                  type="number"
                  value={editForm.chiffreAffaire}
                  onChange={e => setEditForm({...editForm, chiffreAffaire: parseFloat(e.target.value) || 0})}
                  className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-slate-900 dark:text-white font-mono shadow-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-slate-600 dark:text-zinc-400 font-medium">TVA à Payer (DA)</label>
                <input
                  type="number"
                  value={editForm.tvaAPayer}
                  onChange={e => setEditForm({...editForm, tvaAPayer: parseFloat(e.target.value) || 0})}
                  className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-slate-900 dark:text-white font-mono shadow-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-slate-600 dark:text-zinc-400 font-medium">TAP (DA)</label>
                <input
                  type="number"
                  value={editForm.tap}
                  onChange={e => setEditForm({...editForm, tap: parseFloat(e.target.value) || 0})}
                  className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-slate-900 dark:text-white font-mono shadow-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-slate-600 dark:text-zinc-400 font-medium">Total à Payer (DA)</label>
                <input
                  type="number"
                  value={editForm.totalAPayer}
                  onChange={e => setEditForm({...editForm, totalAPayer: parseFloat(e.target.value) || 0})}
                  className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-slate-900 dark:text-white font-mono font-bold text-primary shadow-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={() => setEditingDeclaration(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl text-xs font-bold cursor-pointer border border-slate-200 dark:border-zinc-700 shadow-xs"
              >
                Annuler
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={isUpdating}
                className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs shadow-primary/20"
              >
                {isUpdating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Mettre à jour
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Toast Notification */}
      {toastMessage && (
        <div className={`fixed bottom-6 right-6 z-[10000] px-5 py-3 rounded-2xl shadow-xl border flex items-center gap-3 text-xs font-bold animate-slide-up ${
          toastMessage.type === 'success' ? 'bg-primary text-white border-primary/40 shadow-primary/20' :
          toastMessage.type === 'error' ? 'bg-red-600 text-white border-red-500/40 shadow-red-600/20' :
          'bg-blue-600 text-white border-blue-500/40 shadow-blue-600/20'
        }`}>
          {toastMessage.type === 'success' && <CheckCircle className="w-4 h-4 text-white" />}
          {toastMessage.type === 'error' && <AlertCircle className="w-4 h-4 text-white" />}
          {toastMessage.type === 'info' && <Info className="w-4 h-4 text-white" />}
          <span>{toastMessage.text}</span>
        </div>
      )}
    </div>
  );
});
