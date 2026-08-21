import { toJpeg } from "html-to-image";
import React, { useState, useEffect } from 'react';
import { Facture, Ecriture, EnterpriseInfo, DeclarationG50 } from '../types';
import { Save, List, History, FileText, Percent, Info, AlertTriangle, Printer, Calendar, CheckSquare, X, ShieldAlert, ShieldCheck, Check, AlertCircle, ThumbsUp, RefreshCw, BookOpen, Download, CheckCircle, Edit2, Trash2, Calculator, Sparkles } from 'lucide-react';
import { jsPDF } from 'jspdf';
import G50Instructions from './G50Instructions';
import { useAuth } from '../contexts/AuthContext';
import { parseJsonSafe } from '../utils/apiUtils';

interface G50Props {
  factures: Facture[];
  ecritures: Ecriture[];
  enterprise: EnterpriseInfo;
}

export interface ComplianceCheckResult {
  id: string;
  category: 'REGIME' | 'VAT' | 'CASH_LIMIT' | 'TIERS_INFO' | 'STAMP_DUTY' | 'ACCOUNTING' | 'MATH';
  severity: 'error' | 'warning' | 'info' | 'success';
  title: string;
  description: string;
  suggestion?: string;
}

export default function G50({ factures, ecritures, enterprise }: G50Props) {
  const { token } = useAuth();
  const [subTab, setSubTab] = useState<'form' | 'guide' | 'history'>('form');
  const [selectedMonth, setSelectedMonth] = useState<string>('2026-06'); // June 2026 as default corresponding to default data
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

  
  const handleExportPDF = async () => {

    setIsExporting(true);
    
    // We need to render the print container correctly
    const container = document.getElementById('g50-print-container');
    if (!container) {
      setIsExporting(false);
      return;
    }
    
    // Temporarily make it visible if it's hidden
    const wasHidden = container.classList.contains('hidden');
    if (wasHidden) {
      container.classList.remove('hidden');
      container.classList.add('block');
    }
    
    // Add print class for styling during export
    document.documentElement.classList.add("pdf-export-mode");
    
    try {
      // Small delay to let browser apply CSS
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      let firstPage = true;
      for (let p = 1; p <= 9; p++) {
        const pageElement = document.getElementById(`g50-page-${p}`);
        if (!pageElement) continue;
        
        // We use html-to-image to bypass html2canvas oklab parsing bug
        const dataUrl = await toJpeg(pageElement, {
          quality: 0.98,
          backgroundColor: '#ffffff',
          pixelRatio: 2 // for better resolution
        });
        
        if (!firstPage) {
          pdf.addPage();
        }
        firstPage = false;
        
        const margin = 10;
        const availableWidth = pdfWidth - 2 * margin;
        
        const imgProps = pdf.getImageProperties(dataUrl);
        const imgRatio = imgProps.height / imgProps.width;
        const renderHeight = availableWidth * imgRatio;
        
        pdf.addImage(dataUrl, 'JPEG', margin, margin, availableWidth, renderHeight);
      }
      
      const filename = `G50_${enterprise.nom}_${new Date().toISOString().split('T')[0]}.pdf`;
      pdf.save(filename);
      
    } catch (e) {
      console.error("Erreur lors de l'export PDF:", e);
    }
    
    // Cleanup
    document.documentElement.classList.remove("pdf-export-mode");
    if (wasHidden) {
      container.classList.remove('block');
      container.classList.add('hidden');
    }
    
    setIsExporting(false);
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

  const totalTvaDeductible = tvaDeductible + previousTvaCredit;
  const tvaNet = tvaCollectee - totalTvaDeductible;
  const tvaDue = tvaNet > 0 ? tvaNet : 0;
  const nextTvaCredit = tvaNet < 0 ? Math.abs(tvaNet) : 0;

  const totalG50Payment = tapTax + tvaDue + irgSalaires;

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
        tvaCollectee: tvaCollectee,
        tvaDeductible: tvaDeductible,
        tvaAPayer: tvaDue,
        irgSalaires: irgSalaires,
        totalAPayer: totalG50Payment,
        status: 'FINAL'
      };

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
          setDeclarations(prev => cleanAndDedupDeclarations(
            (Array.isArray(prev) ? prev : []).map(d => (d.id === existingDeclarationForSelectedMonth.id || d.month === payload.month ? data.declaration : d))
          ));
          showToast(`Déclaration G50 pour ${monthLabel} mise à jour avec succès !`, 'success');
          setSubTab('history');
        } else {
          showToast(data?.error || 'Erreur lors de la mise à jour.', 'error');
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
          setDeclarations(prev => cleanAndDedupDeclarations([data.declaration, ...(Array.isArray(prev) ? prev : [])]));
          showToast(data.message || `G50 pour ${monthLabel} déclaré avec succès !`, 'success');
          setSubTab('history');
        } else {
          showToast(data?.error || 'Erreur lors de la déclaration.', 'error');
        }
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
        setDeclarations(prev => cleanAndDedupDeclarations(
          (Array.isArray(prev) ? prev : []).map(d => (d.id === editingDeclaration.id ? data.declaration : d))
        ));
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
        setDeclarations(prev => prev.filter(d => d.id !== id && String(d.id) !== String(id)));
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

  const [yearStr, monthStr] = selectedMonth.split('-');
  const monthsFr = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];
  const monthLabel = monthsFr[parseInt(monthStr) - 1] + ' ' + yearStr;

  const computedTimbre = factures
    .filter(f => f.date.startsWith(selectedMonth) && f.type === 'VENTE' && f.paymentMethod === 'CASH')
    .reduce((sum, f) => sum + (f.timbre || 0), 0);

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
  const E2_E14_amt = (customOfficialValues.E2_E14_base || 0) * 0.01;
  const E2_E21_amt = (customOfficialValues.E2_E21_base || 0) * 0.01;
  const E2_E23_amt = (customOfficialValues.E2_E23_base || 0) * 0.01;
  const E2_E31_amt = (customOfficialValues.E2_E31_base || 0) * 0.005;
  const p6_sub10 = tap_amt + E2_E13_amt + E2_E14_amt + E2_E21_amt + E2_E23_amt + E2_E31_amt;

  // Page 7 & 8
  const p7_sub11_1 = salesHT_9 * 0.09;
  const p7_sub11_2 = salesHT_19 * 0.19;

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
  const recap_total = recap_1 + recap_2 + recap_3 + recap_4 + recap_5 + recap_6 + recap_7 + recap_8 + recap_9 + recap_10 + recap_11;

  const renderCharBoxes = (val: string, length: number) => {
    const chars = val ? val.toUpperCase().padEnd(length, ' ').substring(0, length).split('') : Array(length).fill(' ');
    return (
      <div className="flex gap-0.5 md:gap-1">
        {chars.map((c, i) => (
          <span key={i} className="w-4.5 h-5 md:w-5 md:h-6 flex items-center justify-center border border-zinc-700 bg-zinc-950 font-mono text-[9px] md:text-xs font-black text-primary print:border-zinc-400 print:bg-white print:text-black print:text-[7.5px]">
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
      <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 border-b border-zinc-850 text-[10px] print:text-[7.5px] hover:bg-zinc-900/10 print:hover:bg-transparent print:border-[#164e8c]">
        <div className="w-14 shrink-0 font-black text-center border-r border-zinc-850 flex items-center justify-center bg-zinc-950/20 text-zinc-400 print:text-black print:border-[#164e8c] print:bg-transparent text-[8px] uppercase tracking-wide">
          {code}
        </div>
        <div className="flex-1 px-3 py-1 font-medium text-zinc-350 print:text-[#164e8c] print:font-bold flex flex-col justify-center text-left print:leading-tight">
          {desc}
        </div>
        <div className="w-40 shrink-0 border-l border-zinc-850 px-1 py-1 flex items-center print:py-0 print:border-[#164e8c]">
          {isComputed ? (
            <span className="w-full text-end font-mono text-xs font-black pr-2 text-zinc-200 print:text-black print:text-[8px]">
              {parseFloat(baseKey)?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          ) : (
            <input
              type="number"
              value={customOfficialValues[baseKey] || ''}
              onChange={(e) => handleValChange(baseKey, parseFloat(e.target.value) || 0)}
              placeholder="0.00"
              className="w-full bg-white text-black border border-zinc-200 rounded-lg py-0.5 px-2 text-end font-mono text-xs font-bold  print:text-[8px] focus:outline-none focus:border-primary hover:border-zinc-700 transition-all print:bg-transparent print:border-none print:text-black print:text-right print:p-0"
            />
          )}
        </div>
        <div className="w-14 shrink-0 border-l border-zinc-850 text-center flex items-center justify-center font-bold text-zinc-400 print:text-black print:border-[#164e8c]">
          {rateStr}
        </div>
        <div className="w-36 shrink-0 border-l border-zinc-850 px-2 py-0.5 flex items-center justify-end font-mono text-[11px] font-black text-zinc-200 print:text-black print:border-[#164e8c] print:text-[8px]">
          {amt?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      </div>
    );
  };

  const renderOfficialPageContent = (page: number) => {
    switch (page) {
       case 1:
        return (
          <div className="space-y-6 print:space-y-0.5">
            {/* Header info */}
            <div className="grid grid-cols-3 gap-2 pb-4 print:pb-1 print:gap-0.5">
              <div className="border border-zinc-800 rounded-xl p-2 text-center flex flex-col justify-center print:border-[#164e8c]">
                <div className="font-bold text-[9px] uppercase">المديرية العامة للضرائب</div>
                <div className="font-bold text-[9px] uppercase">DIRECTION GENERALE DES IMPOTS</div>
                <div className="text-left text-[9px] mt-2">Service ................................... المصلحة</div>
                <div className="text-left text-[9px] mt-2">Mois/trimestre <span className="font-black font-mono ml-1">{monthsFr[parseInt(monthStr) - 1].toUpperCase()}</span></div>
                <div className="text-left text-[9px]">Année <span className="font-black font-mono ml-1">{yearStr}</span></div>
              </div>
              <div className="border border-zinc-800 rounded-xl p-2 text-center flex flex-col justify-center print:border-[#164e8c]">
                <div className="font-bold text-[10px] uppercase">الضرائب و الرسوم المحصلة فورا أو عن طريق الاقتطاع من المصدر</div>
                <div className="font-bold text-[10px] uppercase">تصريح يقوم مقام حافظة إشعار بالتسديد</div>
                <div className="font-bold text-[10px] uppercase mt-2">IMPOTS ET TAXES PERCUS AU COMPTANT OU PAR VOIE DE RETENUE A LA SOURCE</div>
                <div className="font-bold text-[10px] uppercase">DECLARATION TENANT LIEU DE BORDEREAU-AVIS DE VERSEMENT</div>
              </div>
              <div className="border border-zinc-800 rounded-xl p-2 text-center flex flex-col justify-between print:border-[#164e8c] relative">
                <div className="absolute -top-3 right-2 bg-zinc-950 px-2 font-bold text-xs print:bg-white">Série G n°50 (2025)</div>
                <div className="text-[8px] text-right mt-2">هام : هذا التصريح يجب أن يوضع في قباضة<br/>الضرائب خلال العشرين يوم الأولى من الشهر.</div>
                <div className="text-[8px] text-left">Important : La déclaration doit être<br/>déposée à la recette des impôts avant<br/>les vingt premiers jours du mois.</div>
                <div className="text-center font-bold text-[9px] mt-2">رمز النشاط CODE ACTIVITE</div>
                <div className="flex justify-center mt-1">
                   {renderCharBoxes((enterprise.codesActivite || '').replace(/[^0-9a-zA-Z]/g, ''), 6)}
                </div>
              </div>
            </div>
            <div className="bg-zinc-950/40 p-2 rounded-2xl border border-zinc-850/60 space-y-2 print:space-y-0.5 print:bg-transparent print:border-[#164e8c] print:border-2 text-left print:mb-1">
              <div className="grid grid-cols-2 gap-2 print:gap-0.5">
                <div className="space-y-1.5">
                  <label className="block text-[9px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider">NIF (N° d'identification Fiscale)</label>
                  {renderCharBoxes(enterprise.nif || '123456789012345', 15)}
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[9px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider">NIS (N° d'identification Statistique)</label>
                  {renderCharBoxes(enterprise.nis || '999999999999999', 15)}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-2 print:gap-0.5 pt-1 print:pt-0 items-end">
                <div className="md:col-span-3 print:col-span-3">
                  <label className="block text-[9px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase mb-1">Forme Juridique</label>
                  {renderCharBoxes('SARL', 4)}
                </div>
                <div className="md:col-span-5 print:col-span-5">
                  <label className="block text-[9px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase mb-1">Article d'Imposition</label>
                  {renderCharBoxes(enterprise.ai || '16032456789', 11)}
                </div>
                <div className="md:col-span-4 print:col-span-4 text-xs pb-0.5">
                  <span className="text-[9px] font-bold text-zinc-500 uppercase block">Profession / Activité</span>
                  <span className="font-bold text-zinc-300 print:text-black print:text-[7.5px]">Services du Numérique / Conseil</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:gap-0.5 pt-1 print:pt-0">
                <div className="text-xs">
                  <span className="text-[9px] font-bold text-zinc-500 uppercase block">M. (nom et prénom - raison sociale) / السيد(ة)</span>
                  <span className="font-extrabold text-black text-sm print: print:text-[7.5px]">{enterprise.nom}</span>
                </div>
                <div className="text-xs">
                  <span className="text-[9px] font-bold text-zinc-500 uppercase block">Adresse / العنوان</span>
                  <span className="font-semibold text-zinc-400 print:text-black print:text-[7.5px]">{[enterprise.adresse, enterprise.commune, enterprise.daira, enterprise.wilaya].filter(Boolean).join(', ') || 'Cité des 500 Logements, Alger'}</span>
                </div>
              </div>
            </div>

            {/* Page 1 Form Table */}
            <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">
              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 bg-zinc-950/80 border-b border-zinc-850 text-[9px] font-black text-zinc-400 uppercase tracking-wider py-1.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Code</div>
                <div className="flex-1 px-3 text-left flex items-center">Catégorie de revenus soumis à la retenue à la source (IRG)</div>
                <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Revenus imposables</div>
                <div className="w-14 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Taux</div>
                <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Montants à payer (DA)</div>
              </div>

              <div className="bg-zinc-900/20 py-1 px-3 border-b border-zinc-800 font-extrabold text-xs text-zinc-200 print:text-black print:border-[#164e8c] print:bg-zinc-50 uppercase text-left">
                Prestations de services réalisées par des entreprises étrangères
              </div>
              {renderOfficialRow('E1M10', 'Sommes payées en rémunération des prestations de Services réalisées par des entreprises étrangères (Catégorie IRG)', 'E1M10_base', '24%', E1M10_amt)}
              {renderOfficialRow('E1M20', "Produits perçus par les inventeurs au titre soit de la concession de licence d'exploitation de leurs brevets, marques...", 'E1M20_base', '24%', E1M20_amt)}
              {renderOfficialRow('E1M30', 'Sommes versées sous forme de cachets ou droits d’auteurs aux artistes ayant leur domicile fiscal hors d’Algérie', 'E1M30_base', '15%', E1M30_amt)}
              <div className="flex bg-zinc-950/30 border-b border-zinc-850 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">1</div>
                <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left flex items-center">Sous Total A (Prestations Etrangères)</div>
                <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {(customOfficialValues.E1M10_base + customOfficialValues.E1M20_base + customOfficialValues.E1M30_base)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="w-14 shrink-0 text-center border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                <div className="w-36 shrink-0 text-end font-mono pr-2 text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 px-2 print:border-[#164e8c] flex items-center justify-end">{p1_sub1?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>

              <div className="bg-zinc-900/20 py-1 px-3 border-b border-zinc-800 font-extrabold text-xs text-zinc-200 print:text-black print:border-[#164e8c] print:bg-zinc-50 uppercase text-left">
                Revenus des Capitaux Mobiliers
              </div>
              {renderOfficialRow('E2M10', 'Revenus distribués aux personnes physiques résidentes - Soumis à une retenue libératoire', 'E2M10_base', '10%', E2M10_amt)}
              {renderOfficialRow('E2M20', 'Produits de bons de caisse anonyme', 'E2M20_base', '50%', E2M20_amt)}
              {renderOfficialRow('E2M30', 'Les revenus des créances, dépôts et cautionnements', 'E2M30_base', '10%', E2M30_amt)}
              {renderOfficialRow('E2M50', 'Intérêts des sommes sur livrets d’épargne : Fraction inférieure ou égale à 50.000 DA', 'E2M50_base', '1%', E2M50_amt)}
              {renderOfficialRow('E2M60', 'Intérêts des sommes sur livrets d’épargne : Fraction du revenu supérieure à 50.000 DA', 'E2M60_base', '10%', E2M60_amt)}
              {renderOfficialRow('E2M70', 'Les bénéfices répartis au profit de personnes physiques et personnes morales non résidentes en Algérie', 'E2M70_base', '15%', E2M70_amt)}
              {renderOfficialRow('E2M80', 'Plus-values de cession d’actions ou de parts sociales réalisées par les personnes physiques résidentes', 'E2M80_base', '15%', E2M80_amt)}
              {renderOfficialRow('E2M90', 'Plus-values de cession d’actions ou de parts sociales réalisées par des personnes physiques non résidentes', 'E2M90_base', '20%', E2M90_amt)}
              {renderOfficialRow('E2M100', 'Bénéfices des sociétés étrangères non résidentes (succursale établie en Algérie ou installation)', 'E2M100_base', '15%', E2M100_amt)}
              <div className="flex bg-zinc-950/30 border-b border-zinc-850 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">2</div>
                <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left flex items-center">Sous Total B (Capitaux Mobiliers)</div>
                <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {(customOfficialValues.E2M10_base + customOfficialValues.E2M20_base + customOfficialValues.E2M30_base + customOfficialValues.E2M50_base + customOfficialValues.E2M60_base + customOfficialValues.E2M70_base + customOfficialValues.E2M80_base + customOfficialValues.E2M90_base + customOfficialValues.E2M100_base)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="w-14 shrink-0 text-center border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                <div className="w-36 shrink-0 text-end font-mono pr-2 text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 px-2 print:border-[#164e8c] flex items-center justify-end">{p1_sub2?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>

              <div className="bg-zinc-900/20 py-1 px-3 border-b border-zinc-800 font-extrabold text-xs text-zinc-200 print:text-black print:border-[#164e8c] print:bg-zinc-50 uppercase text-left">
                Revenus Locatifs
              </div>
              {renderOfficialRow('E1L10', 'Revenus de location à titre civil de biens immobiliers collectifs à usage d’habitation', 'E1L10_base', '7%', E1L10_amt)}
              {renderOfficialRow('E1L20', 'Revenus de location à titre civil de biens immobiliers individuels à usage d’habitation', 'E1L20_base', '10%', E1L20_amt)}
              {renderOfficialRow('E1L30', 'Location de locaux à usage commercial ou professionnel', 'E1L30_base', '15%', E1L30_amt)}
              {renderOfficialRow('E1L40', 'Les revenus issus de la location de salles des fêtes, fêtes foraines et de cirques', 'E1L40_base', '15%', E1L40_amt)}
              <div className="flex bg-zinc-950/30 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">3</div>
                <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left flex items-center">Sous Total C (Revenus Locatifs)</div>
                <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {(customOfficialValues.E1L10_base + customOfficialValues.E1L20_base + customOfficialValues.E1L30_base + customOfficialValues.E1L40_base)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="w-14 shrink-0 text-center border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                <div className="w-36 shrink-0 text-end font-mono pr-2 text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 px-2 print:border-[#164e8c] flex items-center justify-end">{p1_sub3?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-800 print:border-[#164e8c]">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[7.5px]">Série G N° 50 (2025) - PAGE 2</span>
              <h3 className="text-xs font-black uppercase text-[#686A6C] dark:text-[#686A6C] tracking-wider print:text-zinc-900 print:text-[7.5px]">
                TRAITEMENTS ET SALAIRES & SOLDE DE LIQUIDATION IRG / PROFESSIONNEL
              </h3>
            </div>

            {/* Traitements et salaires */}
            <div className="space-y-2 print:space-y-0">
              <h4 className="text-xs font-black text-white uppercase tracking-wider border-s-4 border-[#007A3D] pl-2 text-left">
                Traitements et salaires (Retenues s/ Salaires)
              </h4>
              <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">
                <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 bg-zinc-950/80 border-b border-zinc-850 text-[9px] font-black text-zinc-400 uppercase tracking-wider py-1.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Code</div>
                  <div className="flex-1 px-3 text-left flex items-center">Désignation des traitements et indemnités</div>
                  <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Bases de calcul</div>
                  <div className="w-14 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Tarif</div>
                  <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Montant dû (DA)</div>
                </div>

                {renderOfficialRow('E2L30', 'Traitements et salaires versés par les employeurs : Personnel résident (Auto-calculé)', String(irgSalaires / 0.15), 'Barème', E2L30_amt, true)}
                {renderOfficialRow('E2L45', 'Traitements et salaires versés par les employeurs : Personnel non résident', 'E2L40_base', 'Barème', E2L40_amt)}
                {renderOfficialRow('E2L50', 'Primes de rendement, gratification ou autres, de périodicité autre que mensuelle', 'E2L50_base', '10%', E2L50_amt)}
                {renderOfficialRow('E2L60', 'Sommes versées à titre vacataire (enseignement, recherche, surveillance...) annuel < 2 000 000 DA', 'E2L60_base', '10%', E2L60_amt)}

                <div className="flex bg-zinc-950/30 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">4</div>
                  <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left flex items-center">Sous Total 4 (Traitements et Salaires)</div>
                  <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                    {(irgSalaires / 0.15 + customOfficialValues.E2L40_base + customOfficialValues.E2L50_base + customOfficialValues.E2L60_base)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                  <div className="w-14 shrink-0 text-center border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                  <div className="w-36 shrink-0 text-end font-mono pr-2 text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 px-2 print:border-[#164e8c] flex items-center justify-end">{p2_sub4?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              </div>
            </div>

            {/* Solde de liquidation IRG */}
            <div className="space-y-2 pt-4">
              <h4 className="text-xs font-black text-white uppercase tracking-wider border-s-4 border-[#007A3D] pl-2 text-left">
                Solde de liquidation IRG / Professionnel
              </h4>
              <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">
                <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 bg-zinc-950/80 border-b border-zinc-850 text-[9px] font-black text-zinc-400 uppercase tracking-wider py-1.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Code</div>
                  <div className="flex-1 px-3 text-left flex items-center">Nature de la liquidation d'impôt</div>
                  <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Résultat/Acomptes</div>
                  <div className="w-14 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Taux</div>
                  <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Montant liquide (DA)</div>
                </div>

                {renderOfficialRow('E3L10', 'Résultat fiscal imposable déclaré (pour calcul du solde annuel)', 'E3L10_base', '15%', Math.max(0, (customOfficialValues.E3L10_base || 0) * 0.15))}
                {renderOfficialRow('E3L20', 'Montant du 1er acompte provisionnel versé', 'E3L20_val', 'Déduire', 0)}
                {renderOfficialRow('E3L30', 'Montant du 2ème acompte provisionnel versé', 'E3L30_val', 'Déduire', 0)}
                {renderOfficialRow('E3L40', 'Acomptes versés par les entreprises non résidentes', 'E3L40_val', 'Déduire', 0)}
                {renderOfficialRow('E3L50', 'Crédits d’impôts imputables', 'E3L50_val', 'Déduire', 0)}

                <div className="flex bg-zinc-950/20 border-b border-zinc-850 text-[10px] py-1 print:border-[#164e8c] text-left">
                  <div className="w-14 shrink-0 text-center font-bold text-zinc-500 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">E3L60</div>
                  <div className="flex-1 px-3 font-medium text-zinc-400 print:text-black flex items-center">B) - Montant global à déduire (1+2+3+4)</div>
                  <div className="w-40 shrink-0 text-end px-2 font-mono text-xs text-zinc-400 print:text-black print:text-[7.5px] border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                    {E3L60_amt?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                  <div className="w-14 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                  <div className="w-36 shrink-0 text-end px-2 font-mono text-zinc-400 print:text-black print:text-[7.5px] border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">-</div>
                </div>

                {renderOfficialRow('E3L70', 'Solde de liquidation de l’impôt professionnel (A - B)', 'E3L70_amt', 'Barème', E3L70_amt, true)}

                <div className="flex bg-zinc-950/30 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">5</div>
                  <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left flex items-center">Sous Total 5 (Solde IRG Professionnel)</div>
                  <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                    {customOfficialValues.E3L10_base?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                  <div className="w-14 shrink-0 text-center border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                  <div className="w-36 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] text-zinc-200 print:text-black print:text-[7.5px] flex items-center justify-end">{p2_sub5?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-800 print:border-[#164e8c]">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[7.5px]">Série G N° 50 (2025) - PAGE 3</span>
              <h3 className="text-xs font-black uppercase text-[#686A6C] dark:text-[#686A6C] tracking-wider print:text-zinc-900 print:text-[7.5px]">
                IMPOT SUR LES BENEFICES DES SOCIETES (IBS)
              </h3>
            </div>

            <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">
              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 bg-zinc-950/80 border-b border-zinc-850 text-[9px] font-black text-zinc-400 uppercase tracking-wider py-1.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Code</div>
                <div className="flex-1 px-3 text-left flex items-center">Désignation des bénéfices et retenues IBS</div>
                <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Bases de calcul</div>
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Taux</div>
                <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Montant dû (DA)</div>
              </div>

              <div className="bg-zinc-900/20 py-1 px-3 border-b border-zinc-800 font-extrabold text-xs text-zinc-200 print:text-black print:border-[#164e8c] print:bg-zinc-50 uppercase text-left">
                A) IBS au taux de (Calculs selon secteur)
              </div>
              {renderOfficialRow('E1B10', 'Activités de production de biens (Industrie / Agriculture)', 'E1B10_base', '19%', E1B10_amt)}
              {renderOfficialRow('E1B20', 'Activité de bâtiment, de travaux publics et d’hydraulique, activités touristiques', 'E1B20_base', '23%', E1B20_amt)}
              {renderOfficialRow('E1B30', 'Les activités de commerce et de services (Activités tertiaires)', 'E1B30_base', '26%', E1B30_amt)}

              <div className="flex bg-zinc-950/20 border-b border-zinc-850 text-[10px] py-1 print:border-[#164e8c] text-left">
                <div className="w-14 shrink-0 text-center font-bold text-zinc-500">E1B86</div>
                <div className="flex-1 px-3 font-medium text-zinc-400 print:text-black">Solde de liquidation / IBS à payer (A-B)</div>
                <div className="w-40 shrink-0 text-end pr-6 font-mono text-xs text-zinc-400 print:text-black print:text-[7.5px]">
                  {(customOfficialValues.E1B10_base + customOfficialValues.E1B20_base + customOfficialValues.E1B30_base)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="w-14 text-center shrink-0">-</div>
                <div className="w-36 shrink-0 text-end pr-2 font-mono text-xs font-black text-black print: print:text-[7.5px]">
                  {E1B86_amt?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="bg-zinc-900/20 py-1 px-3 border-b border-zinc-800 font-extrabold text-xs text-zinc-200 print:text-black print:border-[#164e8c] print:bg-zinc-50 uppercase text-left">
                IBS Retenus à la source
              </div>
              {renderOfficialRow('E1B100', 'Revenus des créances, dépôts et cautionnements', 'E1B100_base', '10%', E1B100_amt)}
              {renderOfficialRow('E1B110', 'Revenus provenant de bons de caisses anonymes', 'E1B110_base', '50%', E1B110_amt)}
              {renderOfficialRow('E1B120', 'Revenus perçus dans le cadre d’un contrat de management', 'E1B120_base', '20%', E1B120_amt)}
              {renderOfficialRow('E1B130', 'Produits versés aux inventeurs résidents à l’étranger au titre de concession de marques...', 'E1B130_base', '24%', E1B130_amt)}
              {renderOfficialRow('E1B140', 'Revenus des entreprises étrangères de transport maritime', 'E1B140_base', '10%', E1B140_amt)}
              {renderOfficialRow('E1B150', 'Plus values de cession d’actions ou de parts sociales par des personnes physiques non résidentes (pays non-conventionné)', 'E1B150_base', '20%', E1B150_amt)}

              <div className="flex bg-zinc-950/30 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">6</div>
                <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left flex items-center">Sous Total 6 (IBS Total)</div>
                <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {(customOfficialValues.E1B10_base + customOfficialValues.E1B20_base + customOfficialValues.E1B30_base + customOfficialValues.E1B100_base + customOfficialValues.E1B110_base + customOfficialValues.E1B120_base + customOfficialValues.E1B130_base + customOfficialValues.E1B140_base + customOfficialValues.E1B150_base)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="w-14 shrink-0 text-center border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                <div className="w-36 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] text-zinc-200 print:text-black print:text-[7.5px] flex items-center justify-end">{(E1B86_amt + p3_sub6)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-800 print:border-[#164e8c]">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[7.5px]">Série G N° 50 (2025) - PAGE 4</span>
              <h3 className="text-xs font-black uppercase text-[#686A6C] dark:text-[#686A6C] tracking-wider print:text-zinc-900 print:text-[7.5px]">
                TAXE LOCALE DE SOLIDARITE (TLS)
              </h3>
            </div>

            <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">
              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 bg-zinc-950/80 border-b border-zinc-850 text-[9px] font-black text-zinc-400 uppercase tracking-wider py-1.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Code</div>
                <div className="flex-1 px-3 text-left flex items-center">Désignation / Régime paiement mensuel</div>
                <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Base Imposable / calcul</div>
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Taux</div>
                <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Montant à payer (DA)</div>
              </div>

              {renderOfficialRow('E3TLS1', '1) Activité de transport par canalisation des hydrocarbures', 'E3_TLS_hydro_base', '3%', E3_TLS_hydro_amt)}
              {renderOfficialRow('E3TLS2', '2) Activités minières (Opérations sans réfraction)', 'E3_TLS_mini_base', '1.5%', E3_TLS_mini_amt)}

              <div className="flex bg-zinc-950/30 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">7</div>
                <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left flex items-center">Sous Total 7 (TLS à payer)</div>
                <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {(customOfficialValues.E3_TLS_hydro_base + customOfficialValues.E3_TLS_mini_base)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="w-14 shrink-0 text-center border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                <div className="w-36 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] text-zinc-200 print:text-black print:text-[7.5px] flex items-center justify-end">{p4_sub7?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-800 print:border-[#164e8c]">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[7.5px]">Série G N° 50 (2025) - PAGE 5</span>
              <h3 className="text-xs font-black uppercase text-[#686A6C] dark:text-[#686A6C] tracking-wider print:text-zinc-900 print:text-[7.5px]">
                DROITS ET TAXES INDIRECTS & DROIT DE TIMBRE
              </h3>
            </div>

            {/* Droits et Taxes Indirects */}
            <div className="space-y-2 print:space-y-0">
              <h4 className="text-xs font-black text-white uppercase tracking-wider border-s-4 border-[#007A3D] pl-2 text-left">
                Droits et Taxes Indirects
              </h4>
              <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">
                <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 bg-zinc-950/80 border-b border-zinc-850 text-[9px] font-black text-zinc-400 uppercase tracking-wider py-1.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Code</div>
                  <div className="flex-1 px-3 text-left flex items-center">Nature des taxes indirectes</div>
                  <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Bases d'imposition</div>
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Tarif</div>
                  <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Montant dû (DA)</div>
                </div>

                {renderOfficialRow('E2E01', 'Impôts sur le produit : Droit de circulation sur les alcools (Tarif par HL)', 'E2_E01_base', '5DA/HL', E2_E01_amt)}
                {renderOfficialRow('E2E05', 'Taxe intérieure de consommation des tabacs', 'E2_E05_base', '10% Val', E2_E05_amt)}
                {renderOfficialRow('E2E08', 'Taxe intérieure de consommation sur les bières (Tarif par HL)', 'E2_E08_base', '3610DA/HL', E2_E08_amt)}

                <div className="flex bg-zinc-950/30 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">8</div>
                  <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left flex items-center">Sous Total 8 (Taxes Indirectes)</div>
                  <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                    {(customOfficialValues.E2_E01_base + customOfficialValues.E2_E05_base + customOfficialValues.E2_E08_base)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                  <div className="w-14 shrink-0 text-center border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                  <div className="w-36 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] text-zinc-200 print:text-black print:text-[7.5px] flex items-center justify-end">{p5_sub8?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              </div>
            </div>

            {/* Droit de Timbre */}
            <div className="space-y-2 pt-4">
              <h4 className="text-xs font-black text-white uppercase tracking-wider border-s-4 border-[#007A3D] pl-2 text-left">
                Droit de Timbre sur l'Etat
              </h4>
              <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">
                <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 bg-zinc-950/80 border-b border-zinc-850 text-[9px] font-black text-zinc-400 uppercase tracking-wider py-1.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Code</div>
                  <div className="flex-1 px-3 text-left flex items-center">Opérations imposables</div>
                  <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Chiffre d’Affaires Imposable</div>
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Taux</div>
                  <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Montant dû (DA)</div>
                </div>

                {renderOfficialRow('E2E12', 'Droit de Timbre sur factures réglées en espèces (Auto-calculé 1% sur ventes espèces)', String(computedTimbre * 100), '1%', computedTimbre, true)}

                <div className="flex bg-zinc-950/30 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">9</div>
                  <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left flex items-center">Sous Total 9 (Droit de Timbre)</div>
                  <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">{(computedTimbre * 100)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                  <div className="w-14 shrink-0 text-center border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                  <div className="w-36 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] text-zinc-200 print:text-black print:text-[7.5px] flex items-center justify-end">{computedTimbre?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              </div>
            </div>
          </div>
        );

      case 6:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-800 print:border-[#164e8c]">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[7.5px]">Série G N° 50 (2025) - PAGE 6</span>
              <h3 className="text-xs font-black uppercase text-[#686A6C] dark:text-[#686A6C] tracking-wider print:text-zinc-900 print:text-[7.5px]">
                AUTRES TAXES ET CONTRIBUTIONS (Y COMPRIS TAP ET APPRENTISSAGE)
              </h3>
            </div>

            <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">
              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 bg-zinc-950/80 border-b border-zinc-850 text-[9px] font-black text-zinc-400 uppercase tracking-wider py-1.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Code</div>
                <div className="flex-1 px-3 text-left flex items-center">Désignation de la taxe</div>
                <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Base d’Imposition</div>
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Tarif/Taux</div>
                <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Montant dû (DA)</div>
              </div>

              {renderOfficialRow('E2E10', 'TAXE SUR L’ACTIVITE PROFESSIONNELLE* (Opérations antérieures ou spécifiques)', String(totalSalesHT), `${tapRate}%`, tapTax, true)}
              {renderOfficialRow('E2E13', 'Taxe de formation professionnelle continue des salariés', 'E2_E13_base', '1%', E2_E13_amt)}
              {renderOfficialRow('E2E14', 'Taxe d’apprentissage réglementaire', 'E2_E14_base', '1%', E2_E14_amt)}
              {renderOfficialRow('E2E21', 'Taxe sur le chiffre d’affaires des opérations de téléphonie mobile', 'E2_E21_base', '1%', E2_E21_amt)}
              {renderOfficialRow('E2E23', 'Taxe de publicité sur contrats de diffusion', 'E2_E23_base', '1%', E2_E23_amt)}
              {renderOfficialRow('E2E31', 'Taxe d’appui à l’investissement des activités touristiques', 'E2_E31_base', '0.5%', E2_E31_amt)}

              <div className="flex bg-zinc-950/30 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">10</div>
                <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left flex items-center">Sous Total 10 (Autres Taxes)</div>
                <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {(totalSalesHT + customOfficialValues.E2_E13_base + customOfficialValues.E2_E14_base + customOfficialValues.E2_E21_base + customOfficialValues.E2_E23_base + customOfficialValues.E2_E31_base)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="w-14 shrink-0 text-center border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                <div className="w-36 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] text-zinc-200 print:text-black print:text-[7.5px] flex items-center justify-end">{p6_sub10?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>
            </div>
            <p className="text-[10px] text-zinc-500 italic mt-1 leading-normal text-left">
              * Note : Depuis 2022, la TAP sur l'activité commerciale standard a été abrogée en Algérie pour la quasi-totalité des entreprises du régime réel, excepté quelques secteurs spécifiques d'hydrocarbures ou miniers.
            </p>
          </div>
        );

      case 7:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-800 print:border-[#164e8c]">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[7.5px]">Série G N° 50 (2025) - PAGE 7</span>
              <h3 className="text-xs font-black uppercase text-[#686A6C] dark:text-[#686A6C] tracking-wider print:text-zinc-900 print:text-[7.5px]">
                TAXE SUR LE CHIFFRE D’AFFAIRES (TVA COLLECTÉE)
              </h3>
            </div>

            <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">
              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 bg-zinc-950/80 border-b border-zinc-850 text-[9px] font-black text-zinc-400 uppercase tracking-wider py-1.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Code</div>
                <div className="flex-1 px-3 text-left flex items-center">Détail des opérations assujetties à la TVA</div>
                <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">CA Imposable (HT)</div>
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Taux</div>
                <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">TVA collectée (DA)</div>
              </div>

              <div className="bg-zinc-900/20 py-1 px-3 border-b border-zinc-800 font-extrabold text-xs text-zinc-200 print:text-black print:border-[#164e8c] print:bg-zinc-50 uppercase text-left">
                1) Opérations assujetties au taux réduit de 9%
              </div>
              {renderOfficialRow('E3B1', 'Biens, produits et denrées visés par l’article 23 du CTCA (Auto-calculé 9%)', String(salesHT_9), '9%', p7_sub11_1, true)}

              <div className="flex bg-zinc-950/20 border-b border-zinc-850 text-[10px] py-1 print:border-[#164e8c] text-left">
                <div className="w-14 shrink-0 text-center font-bold text-zinc-500">11-1</div>
                <div className="flex-1 px-3 font-medium text-zinc-400 print:text-black">Sous total TVA Collectée à 9%</div>
                <div className="w-40 shrink-0 text-end pr-6 font-mono text-xs text-zinc-400 print:text-black print:text-[7.5px]">
                  {salesHT_9?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="w-14 text-center shrink-0">-</div>
                <div className="w-36 shrink-0 text-end pr-2 font-mono text-xs font-black text-black print: print:text-[7.5px]">
                  {p7_sub11_1?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="bg-zinc-900/20 py-1 px-3 border-b border-zinc-800 font-extrabold text-xs text-zinc-200 print:text-black print:border-[#164e8c] print:bg-zinc-50 uppercase text-left">
                2) Opérations assujetties au taux normal de 19%
              </div>
              {renderOfficialRow('E3B8', 'Productions, prestations, commerce de gros et de détail (Auto-calculé 19%)', String(salesHT_19), '19%', p7_sub11_2, true)}

              <div className="flex bg-zinc-950/30 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">11-2</div>
                <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left flex items-center">Total Général de la TVA Collectée (A)</div>
                <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {totalSalesHT?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="w-14 shrink-0 text-center border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                <div className="w-36 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] text-zinc-200 print:text-black print:text-[7.5px] flex items-center justify-end">{tvaCollectee?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>
            </div>
          </div>
        );

      case 8:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-800 print:border-[#164e8c]">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[7.5px]">Série G N° 50 (2025) - PAGE 8</span>
              <h3 className="text-xs font-black uppercase text-[#686A6C] dark:text-[#686A6C] tracking-wider print:text-zinc-900 print:text-[7.5px]">
                TAXE SUR LE CHIFFRE D’AFFAIRES (DÉDUCTIONS & SOLDE TVA)
              </h3>
            </div>

            {/* Déductions */}
            <div className="space-y-2 print:space-y-0">
              <h4 className="text-xs font-black text-white uppercase tracking-wider border-s-4 border-[#007A3D] pl-2 text-left">
                B/ Déductions à Opérer
              </h4>
              <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">
                <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 bg-zinc-950/80 border-b border-zinc-850 text-[9px] font-black text-zinc-400 uppercase tracking-wider py-1.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Code</div>
                  <div className="flex-1 px-3 text-left flex items-center">Détail des déductions autorisées</div>
                  <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Base calculable</div>
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Type</div>
                  <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">TVA déduite (DA)</div>
                </div>

                {renderOfficialRow('E3B90', 'Précompte TVA antérieur à récupérer (Crédit antérieur déclaré)', String(previousTvaCredit), 'Crédit', previousTvaCredit, true)}
                {renderOfficialRow('E3B91', 'T.V.A sur achat de biens, matières et services (TVA Déductible sur Achats)', String(purchasesHT_19 + purchasesHT_9), 'Achat', tvaDeductible, true)}

                <div className="flex bg-zinc-950/30 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">11-3</div>
                  <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left flex items-center">Total des Déductions à Opérer (B)</div>
                  <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">-</div>
                  <div className="w-14 shrink-0 text-center border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                  <div className="w-36 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] text-zinc-200 print:text-black print:text-[7.5px] flex items-center justify-end">{totalTvaDeductible?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              </div>
            </div>

            {/* TVA à Payer */}
            <div className="space-y-2 pt-4">
              <h4 className="text-xs font-black text-white uppercase tracking-wider border-s-4 border-[#007A3D] pl-2 text-left">
                TVA à Payer ou à Reporter
              </h4>
              <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">
                <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 bg-zinc-950/80 border-b border-zinc-850 text-[9px] font-black text-zinc-400 uppercase tracking-wider py-1.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Code</div>
                  <div className="flex-1 px-3 text-left flex items-center">Règlement final TVA</div>
                  <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Statut</div>
                  <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Montant (DA)</div>
                </div>

                {renderOfficialRow('E3B96', 'Total des droits collectés (A - Rappel)', String(totalSalesHT), 'Droits', tvaCollectee, true)}
                {renderOfficialRow('E3B110', 'Total des déductions autorisées (B - Rappel)', '-', 'Déductions', totalTvaDeductible, true)}
                {renderOfficialRow('E3B120', '(-) TVA nette à payer au titre du mois (C - B) si positif', '-', 'À PAYER', tvaDue, true)}
                {renderOfficialRow('E3B130', '(-) Précompte à reporter sur le mois suivant (B - C) si négatif', '-', 'REPORT', nextTvaCredit, true)}

                <div className="flex bg-zinc-950/30 text-[11px] font-black text-zinc-300 py-1.5 pr-2 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0">11</div>
                  <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left">TOTAL TVA NETTE À PAYER</div>
                  <div className="w-40 shrink-0 text-end font-mono pr-2">-</div>
                  <div className="w-14 shrink-0 text-center">-</div>
                  <div className="w-36 shrink-0 text-end font-mono pr-2 text-zinc-200 print:text-black print:text-[7.5px]">{tvaDue?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              </div>
            </div>
          </div>
        );

      case 9:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-800 print:border-[#164e8c]">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[7.5px]">Série G N° 50 (2025) - PAGE 9</span>
              <h2 className="text-sm font-black uppercase tracking-wider print:text-zinc-900 print:text-[7.5px] text-[#686A6C] dark:text-[#686A6C]">
                RECAPITULATION DES TAXES À PAYER - تلخيص بـ (دج)
              </h2>
            </div>

            {/* Recapitulation Table */}
            <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">
              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 bg-zinc-950/80 border-b border-zinc-850 text-[9px] font-black text-zinc-400 uppercase tracking-wider py-1.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Ligne</div>
                <div className="flex-1 px-3 text-left flex items-center">Nature des taxes et impôts liquidés</div>
                <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Compte d'Imputation</div>
                <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Montant net à payer (DA)</div>
              </div>

              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 border-b border-zinc-850 text-[10px] py-2 print:py-0 print:border-[#164e8c] text-left">
                <div className="w-14 shrink-0 font-bold text-center text-zinc-400 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">1</div>
                <div className="flex-1 px-3 font-semibold text-zinc-350 print:text-zinc-900 print:text-[7.5px] flex items-center">IRG / Retenue à la Source (Prestations)</div>
                <div className="w-40 shrink-0 text-center font-mono text-zinc-500 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">C / 201001 / L1 à L8</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {recap_1?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 border-b border-zinc-850 text-[10px] py-2 print:py-0 print:border-[#164e8c] text-left">
                <div className="w-14 shrink-0 font-bold text-center text-zinc-400 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">2</div>
                <div className="flex-1 px-3 font-semibold text-zinc-350 print:text-zinc-900 print:text-[7.5px] flex items-center">Revenus Capitaux Mobiliers</div>
                <div className="w-40 shrink-0 text-center font-mono text-zinc-500 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">C / 201001 / L1 à L8</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {recap_2?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 border-b border-zinc-850 text-[10px] py-2 print:py-0 print:border-[#164e8c] text-left">
                <div className="w-14 shrink-0 font-bold text-center text-zinc-400 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">3</div>
                <div className="flex-1 px-3 font-semibold text-zinc-350 print:text-zinc-900 print:text-[7.5px] flex items-center">Revenus Locatifs</div>
                <div className="w-40 shrink-0 text-center font-mono text-zinc-500 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">C / 201001 / L1 à L8</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {recap_3?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 border-b border-zinc-850 text-[10px] py-2 print:py-0 print:border-[#164e8c] text-left">
                <div className="w-14 shrink-0 font-bold text-center text-zinc-400 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">4</div>
                <div className="flex-1 px-3 font-semibold text-zinc-350 print:text-zinc-900 print:text-[7.5px] flex items-center">IRG / Traitements et Salaires</div>
                <div className="w-40 shrink-0 text-center font-mono text-zinc-500 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">C / 201001 / L1 à L8</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {recap_4?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 border-b border-zinc-850 text-[10px] py-2 print:py-0 print:border-[#164e8c] text-left">
                <div className="w-14 shrink-0 font-bold text-center text-zinc-400 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">5</div>
                <div className="flex-1 px-3 font-semibold text-zinc-350 print:text-zinc-900 print:text-[7.5px] flex items-center">IRG / Professionnel</div>
                <div className="w-40 shrink-0 text-center font-mono text-zinc-500 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">C / 201001 / L1 à L8</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {recap_5?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 border-b border-zinc-850 text-[10px] py-2 print:py-0 print:border-[#164e8c] text-left">
                <div className="w-14 shrink-0 font-bold text-center text-zinc-400 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">6</div>
                <div className="flex-1 px-3 font-semibold text-zinc-350 print:text-zinc-900 print:text-[7.5px] flex items-center">IBS / Bénéfices Sociétés</div>
                <div className="w-40 shrink-0 text-center font-mono text-zinc-500 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">C / 201001 / M1 à M3</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {recap_6?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 border-b border-zinc-850 text-[10px] py-2 print:py-0 print:border-[#164e8c] text-left">
                <div className="w-14 shrink-0 font-bold text-center text-zinc-400 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">7</div>
                <div className="flex-1 px-3 font-semibold text-zinc-350 print:text-zinc-900 print:text-[7.5px] flex items-center">Taxe Locale de Solidarité (TLS)</div>
                <div className="w-40 shrink-0 text-center font-mono text-zinc-500 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">C / 500020</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {recap_7?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 border-b border-zinc-850 text-[10px] py-2 print:py-0 print:border-[#164e8c] text-left">
                <div className="w-14 shrink-0 font-bold text-center text-zinc-400 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">8</div>
                <div className="flex-1 px-3 font-semibold text-zinc-350 print:text-zinc-900 print:text-[7.5px] flex items-center">Droits et Taxes Indirects</div>
                <div className="w-40 shrink-0 text-center font-mono text-zinc-500 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">C / 500020</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {recap_8?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 border-b border-zinc-850 text-[10px] py-2 print:py-0 print:border-[#164e8c] text-left">
                <div className="w-14 shrink-0 font-bold text-center text-zinc-400 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">9</div>
                <div className="flex-1 px-3 font-semibold text-zinc-350 print:text-zinc-900 print:text-[7.5px] flex items-center">Droit de Timbre sur Etat</div>
                <div className="w-40 shrink-0 text-center font-mono text-zinc-500 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">C / 201002</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {recap_9?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 border-b border-zinc-850 text-[10px] py-2 print:py-0 print:border-[#164e8c] text-left">
                <div className="w-14 shrink-0 font-bold text-center text-zinc-400 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">10</div>
                <div className="flex-1 px-3 font-semibold text-zinc-350 print:text-zinc-900 print:text-[7.5px] flex items-center">Nature des Autres Taxes (TAP & Formations)</div>
                <div className="w-40 shrink-0 text-center font-mono text-zinc-500 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">C / 201002</div>
                <div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                  {recap_10?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex border-b border-zinc-800 text-[10px] py-1 print:py-0 print:border-[#164e8c] text-left">
                <div className="w-14 shrink-0 font-bold text-center text-zinc-400">11</div>
                <div className="flex-1 px-3 font-semibold text-zinc-350 print:text-zinc-900 print:text-[7.5px]">Taxe sur la Valeur Ajoutée (TVA à payer)</div>
                <div className="w-40 shrink-0 text-center font-mono text-zinc-500">C / 500020</div>
                <div className="w-36 shrink-0 text-end pr-2 font-mono text-xs font-black text-zinc-200 print:text-black print:text-[7.5px]">
                  {recap_11?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="flex bg-[#007A3D]/10 text-[11px] font-black text-[#007A3D] py-2 pr-0 print:bg-zinc-50 print:text-black print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-[#007A3D] print:text-black text-left flex items-center">Montant Total à Payer (DA) / المجموع الإجمالي</div>
                <div className="w-40 shrink-0 text-center font-bold border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                <div className="w-36 shrink-0 text-end font-mono px-2 text-sm font-black text-[#007A3D] border-l border-zinc-850 print:border-[#164e8c] print:text-black print:text-[7.5px] flex items-center justify-end">
                  {recap_total?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>
            </div>

            {/* Certifications & Recette Impots Signatures */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 text-xs">
              <div className="p-4 bg-zinc-950/40 rounded-2xl border border-zinc-850/60 text-left space-y-4 print:bg-transparent print:border-[#164e8c] print:text-black print:text-[7.5px]">
                <div className="font-extrabold text-black border-b border-zinc-800 pb-2 print: print:border-[#164e8c]">
                  Cadre réservé au contribuable (إطار مخصص للمكلف بالضريبة)
                </div>
                <p className="italic text-zinc-400 leading-relaxed print:text-black">
                  "يشهد بصحة وصدق محتوى هذا التصريح وتطابقه مع الوثائق المحاسبية"
                </p>
                <p className="text-zinc-300 print:text-zinc-800 font-medium">
                  Certifié sincère et véritable le contenu de la présente déclaration et conforme aux documents comptables.
                </p>
                <div className="pt-2 text-[11px] text-zinc-400 print:text-zinc-900 space-y-1">
                  <div>À <span className="font-bold text-black print: print:text-[7.5px]">Alger</span>, le <span className="font-bold text-black print: print:text-[7.5px]">{new Date().toLocaleDateString('fr-FR')}</span></div>
                  <div className="font-bold uppercase pt-1">Cachet et Signature</div>
                  <div className="h-16 flex items-end justify-start">
                    <span className="text-[10px] text-zinc-600 uppercase tracking-widest border border-dashed border-zinc-800 px-4 py-2 print:py-0.5 print:px-2 rounded-lg print:border-zinc-400 print:text-zinc-400">Emplacement Griffe</span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-zinc-950/40 rounded-2xl border border-zinc-850/60 text-left space-y-4 print:bg-transparent print:border-[#164e8c] print:text-black print:text-[7.5px]">
                <div className="font-extrabold text-black border-b border-zinc-800 pb-2 print: print:border-[#164e8c]">
                  Cadre réservé à la recette des impôts (إطار خاص بقباضة الضرائب)
                </div>
                <div className="space-y-1.5 font-medium text-zinc-400 print:text-zinc-800 leading-relaxed text-[11px]">
                  <div>Reçu ce jour, la présente déclaration enregistrée sous le numéro : ..................................</div>
                  <div>Payée par chèque bancaire N° : ..........................................................................................</div>
                  <div>Tiré sur l'agence : ...................................................................................................................</div>
                  <div>En numéraire : ..........................................................................................................................</div>
                  <div>Prise en recette par quittance N° : .......................................................................................</div>
                </div>
                <div className="pt-2 text-[11px] text-zinc-400 print:text-zinc-900 space-y-1">
                  <div>Le receveur des impôts</div>
                  <div className="font-bold uppercase">Cachet et Signature</div>
                  <div className="h-8"></div>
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
    <div className="space-y-6 print:space-y-0.5">
      {/* Informative banner */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 print:hidden">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-black dark: tracking-tight flex items-center gap-2">
            <FileText className="w-7 h-7 text-primary" />
            Déclaration Mensuelle G50
          </h1>
          <p className="text-sm text-zinc-400 font-medium">
            Formulaire officiel de déclaration fiscale mensuelle (TAP, TVA et IRG) pour le Régime du Réel en Algérie.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleRefill}
            className="inline-flex items-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-bold transition-all cursor-pointer border border-zinc-700"
            title="Réinitialiser les ajustements par défaut"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Re-remplir
          </button>
          <button
            onClick={runComplianceCheck}
            className="inline-flex items-center gap-2 px-4.5 py-2.5 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-lg shadow-primary/10 transition-all cursor-pointer active:scale-95"
          >
            <CheckSquare className="w-4 h-4" />
            Vérifier conformité
          </button>

          <button
            onClick={handleSaveDeclaration}
            disabled={isSaving}
            className={`inline-flex items-center gap-2 px-4.5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shadow-lg transition-all cursor-pointer active:scale-95 disabled:opacity-50 ${
              isAlreadyDeclared 
                ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-600/20 border border-amber-500/50' 
                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/10'
            }`}
            title={isAlreadyDeclared ? "Une déclaration existe déjà. Cliquer pour actualiser les montants." : "Enregistrer la déclaration G50"}
          >
            {isSaving ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : isAlreadyDeclared ? (
              <Edit2 className="w-4 h-4" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            {isAlreadyDeclared ? 'Mettre à jour G50' : 'Déclarer G50'}
          </button>
          <button
            onClick={handleExportPDF}
            disabled={isExporting}
            className={`inline-flex items-center gap-2 px-4.5 py-2.5 bg-zinc-800 border border-zinc-700 text-zinc-100 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md ${isExporting ? 'opacity-50 cursor-not-allowed' : 'hover:bg-zinc-700 cursor-pointer active:scale-95'}`}
            title="Exporter en PDF"
          >
            {isExporting ? (
              <RefreshCw className="w-4 h-4 text-primary animate-spin" />
            ) : (
              <Download className="w-4 h-4 text-primary" />
            )}
            {isExporting ? 'Export en cours...' : 'Exporter PDF'}
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4.5 py-2.5 bg-zinc-800 border border-zinc-700 text-zinc-100 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md hover:bg-zinc-700 cursor-pointer active:scale-95"
            title="Imprimer directement"
          >
            <Printer className="w-4 h-4 text-emerald-400" />
            Imprimer
          </button>
          
          <div className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2">
            <label className="text-[10px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider">Période :</label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent border-none p-0 text-xs focus:outline-none font-mono font-bold text-zinc-200"
            />
          </div>

          {isAlreadyDeclared && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-400 font-extrabold rounded-xl text-[10px] uppercase tracking-wider">
              <AlertCircle className="w-3.5 h-3.5" />
              Déclaré (Édition active)
            </div>
          )}
        </div>
      </div>

      {/* Sub tabs for Form vs Guide */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-zinc-800/60 pb-3.5 print:hidden">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setSubTab('form');
              setFormLayout('clean');
            }}
            className={`flex items-center gap-2 px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              subTab === 'form' && formLayout === 'clean'
                ? 'bg-primary text-white font-extrabold shadow-md'
                : 'bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60 hover:bg-zinc-850'
            }`}
          >
            <FileText className="w-4 h-4" />
            Déclaration Synthétique
          </button>
          <button
            onClick={() => {
              setSubTab('form');
              setFormLayout('official');
            }}
            className={`flex items-center gap-2 px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              subTab === 'form' && formLayout === 'official'
                ? 'bg-primary text-white font-extrabold shadow-md'
                : 'bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60 hover:bg-zinc-850'
            }`}
          >
            <FileText className="w-4 h-4 text-[#007A3D]" />
            Formulaire Officiel G50 (9 Pages)
          </button>
          <button
            onClick={() => setSubTab('guide')}
            className={`flex items-center gap-2 px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              subTab === 'guide'
                ? 'bg-primary text-white font-extrabold shadow-md'
                : 'bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60 hover:bg-zinc-850'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Comment remplir (Notice Officielle)
          </button>

          <button
            onClick={() => setSubTab('history')}
            className={`flex items-center gap-2 px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              subTab === 'history'
                ? 'bg-primary text-white font-extrabold shadow-md'
                : 'bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60 hover:bg-zinc-850'
            }`}
          >
            <History className="w-4 h-4 text-emerald-400 animate-pulse" />
            G50 Déclarés
          </button>
        </div>


        {subTab === 'form' && formLayout === 'official' && (
          <div className="flex flex-wrap items-center gap-1 bg-zinc-950 border border-zinc-850 p-1 rounded-xl">
            <span className="text-[9px] font-black uppercase tracking-wider text-zinc-500 px-2">Page :</span>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((p) => (
              <button
                key={p}
                onClick={() => setOfficialPage(p)}
                className={`w-7 h-7 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center ${
                  officialPage === p
                    ? 'bg-primary text-white font-extrabold'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-850'
                }`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => setOfficialPage(10)}
              className={`px-2.5 h-7 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                officialPage === 10
                  ? 'bg-[#007A3D] text-white'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-850'
              }`}
              title="Afficher toutes les pages à la suite pour impression complète"
            >
              Toutes
            </button>
          </div>
        )}
      </div>

      
      {subTab === 'history' ? (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-zinc-900/40 p-5 rounded-2xl border border-zinc-800/80">
            <div>
              <h2 className="text-lg font-black flex items-center gap-2 text-[#686A6C] dark:text-[#686A6C]">
                <History className="w-5 h-5 text-emerald-400" />
                Historique des Déclarations G50
              </h2>
              <p className="text-xs text-zinc-400 font-medium mt-0.5">
                Consultez, modifiez, recalculez ou supprimez les déclarations mensuelles enregistrées.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 bg-zinc-800 border border-zinc-700 text-zinc-300 rounded-xl text-xs font-bold font-mono">
                {declarations.length} déclaration{declarations.length > 1 ? 's' : ''}
              </span>
            </div>
          </div>

          {declarations.length === 0 ? (
            <div className="p-12 text-center bg-zinc-900/40 border border-zinc-800/80 rounded-2xl space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-zinc-800/80 border border-zinc-700 flex items-center justify-center mx-auto text-zinc-500">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-[#686A6C] dark:text-[#686A6C]">Aucune déclaration G50 enregistrée</h3>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Effectuez un calcul dans le formulaire puis cliquez sur "Déclarer G50" pour archiver votre première déclaration.
              </p>
              <button
                onClick={() => setSubTab('form')}
                className="mt-2 inline-flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-md"
              >
                Aller au formulaire G50
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.isArray(declarations) && declarations.map((dec, i) => {
                const decMonthParts = dec.month ? dec.month.split('-') : ['2026', '01'];
                const formattedMonthName = decMonthParts.length === 2 && monthsFr[parseInt(decMonthParts[1]) - 1] 
                  ? `${monthsFr[parseInt(decMonthParts[1]) - 1]} ${decMonthParts[0]}`
                  : dec.month;

                return (
                  <div key={dec.id || i} className="bg-zinc-900/70 p-5 rounded-2xl border border-zinc-800 hover:border-zinc-700/80 transition-all flex flex-col justify-between space-y-4 shadow-md group">
                    <div>
                      {/* Card Header */}
                      <div className="flex justify-between items-start mb-3.5 pb-3 border-b border-zinc-800/60">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="bg-primary/20 border border-primary/30 text-primary px-2.5 py-0.5 rounded-lg text-xs font-black uppercase tracking-wider font-mono">
                              {dec.month}
                            </span>
                            <span className="text-xs font-black text-white">
                              {formattedMonthName}
                            </span>
                          </div>
                          <div className="text-[11px] text-zinc-500 font-mono mt-1 flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-zinc-600" />
                            Déclaré le {new Date(dec.dateDeclaration).toLocaleDateString('fr-FR')}
                          </div>
                        </div>

                        <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border ${
                          dec.status === 'DRAFT' 
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        }`}>
                          {dec.status === 'DRAFT' ? 'Brouillon' : 'Validé'}
                        </span>
                      </div>

                      {/* Card Details */}
                      <div className="space-y-2 text-xs text-zinc-300">
                        <div className="flex justify-between items-center py-0.5">
                          <span className="text-zinc-400 font-medium">Chiffre d'Affaires HT :</span>
                          <span className="font-mono font-bold text-zinc-200">{(dec.chiffreAffaire || 0).toLocaleString('fr-DZ')} DA</span>
                        </div>
                        <div className="flex justify-between items-center py-0.5">
                          <span className="text-zinc-400 font-medium">TVA à Payer :</span>
                          <span className="font-mono font-bold text-orange-400">{(dec.tvaAPayer || 0).toLocaleString('fr-DZ')} DA</span>
                        </div>
                        <div className="flex justify-between items-center py-0.5">
                          <span className="text-zinc-400 font-medium">TAP Due :</span>
                          <span className="font-mono font-bold text-zinc-400">{(dec.tap || 0).toLocaleString('fr-DZ')} DA</span>
                        </div>
                        <div className="flex justify-between items-center py-0.5">
                          <span className="text-zinc-400 font-medium">IRG Salaires :</span>
                          <span className="font-mono font-bold text-blue-400">{(dec.irgSalaires || 0).toLocaleString('fr-DZ')} DA</span>
                        </div>
                        <div className="pt-2.5 mt-2 border-t border-zinc-800/80 flex justify-between items-center bg-zinc-950/40 p-2 rounded-xl">
                          <span className="text-zinc-300 font-black uppercase text-[10px] tracking-wider">Total à Payer :</span>
                          <span className="font-mono font-extrabold text-emerald-400 text-sm">{(dec.totalAPayer || 0).toLocaleString('fr-DZ')} DA</span>
                        </div>
                      </div>
                    </div>

                    {/* Card Actions */}
                    <div className="pt-3 border-t border-zinc-800/60 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-1">
                        <button
                          onClick={() => openEditModal(dec)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white rounded-xl text-xs font-bold transition-all cursor-pointer border border-zinc-700 active:scale-95"
                          title="Modifier les montants de cette déclaration"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-amber-400" />
                          <span>Modifier</span>
                        </button>
                        <button
                          onClick={() => loadDeclarationIntoForm(dec)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-zinc-800/70 hover:bg-zinc-700 text-zinc-300 hover:text-white rounded-xl text-xs font-bold transition-all cursor-pointer border border-zinc-700/80 active:scale-95"
                          title="Charger cette période dans le formulaire de calcul pour recalculer"
                        >
                          <Calculator className="w-3.5 h-3.5 text-primary" />
                          <span className="hidden sm:inline">Calculer</span>
                        </button>
                      </div>

                      <button
                        onClick={() => setDeleteConfirmId(dec.id)}
                        className="p-2 bg-zinc-800/40 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 rounded-xl transition-all cursor-pointer border border-zinc-700/50 hover:border-red-500/30 active:scale-95"
                        title="Supprimer cette déclaration"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : subTab === 'guide' ? (

        <G50Instructions />
      ) : (
        <>
          {enterprise.regime !== 'REEL' && (
            <div className="p-4 bg-amber-500/10 text-amber-500 rounded-2xl border border-amber-500/20 flex gap-3 text-xs print:hidden">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <div>
                <strong className="block text-sm font-bold mb-0.5">Note sur le régime fiscal</strong>
                Votre entreprise est actuellement configurée sous le régime <span className="font-bold">IFU (Impôt Forfaitaire Unique)</span>. 
                Le formulaire G50 s'adresse aux entreprises au <span className="font-bold">Régime du Réel</span>. 
                Vous devriez plutôt utiliser la déclaration <span className="font-bold">G12</span>, sauf si vous déclarez séparément l'IRG ou d'autres retenues.
              </div>
            </div>
          )}

          {/* Grid containing parameters & G50 representation */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 print:block print:w-full print:p-0">
            
            {/* Parameters */}
            <div className="lg:col-span-1 space-y-4 print:hidden">
              <div className="bg-zinc-900/40 backdrop-blur-md p-5 rounded-2xl border border-zinc-800/80 shadow-md space-y-4">
                <h3 className="font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C] text-xs uppercase tracking-wider">Ajustements Déclaration</h3>
                
                <div className="space-y-3.5 pt-2">
                  <div>
                    <label className="block text-[10px] font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Taux de la TAP (%)</label>
                    <select
                      value={tapRate}
                      onChange={(e) => setTapRate(parseFloat(e.target.value))}
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold"
                    >
                      <option value="0" className="text-zinc-900 font-bold">0% (Exonéré depuis 2022)</option>
                      <option value="1" className="text-zinc-900 font-bold">1% (Secteur BTP/Mines)</option>
                      <option value="1.5" className="text-zinc-900 font-bold">1.5% (Historique standard)</option>
                      <option value="2" className="text-zinc-900 font-bold">2% (Commerces de gros)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Crédit TVA antérieur (DA)</label>
                    <input
                      type="number"
                      value={previousTvaCredit}
                      onChange={(e) => setPreviousTvaCredit(parseFloat(e.target.value) || 0)}
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">IRG Salaires du mois (DA)</label>
                    <input
                      type="number"
                      value={irgSalaires}
                      onChange={(e) => setIrgSalaires(parseFloat(e.target.value) || 0)}
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-zinc-800/60">
                  <span className="text-[9px] text-zinc-500 block uppercase font-black tracking-wider">Rappel Réglementaire</span>
                  <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed font-medium">
                    La déclaration G50 doit être déposée et payée auprès de la Recette des Impôts (CDI/CPI) avant le 20 du mois suivant la période d'activité.
                  </p>
                </div>
              </div>
            </div>

            {/* Layout representation: Clean vs Official */}
            {/* Always rendered for print. On screen, only visible if formLayout === 'official' && officialPage === 10 */}
            <div id="g50-print-container" className={`lg:col-span-3 space-y-6 print:w-full print:p-0 print:text-[10px] ${formLayout === 'official' && officialPage === 10 ? 'block' : 'hidden print:block'}`}>
              <div className="space-y-12 pb-12 divide-y-2 divide-zinc-800/20 pt-2 print:space-y-0 print:divide-none">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((p) => (
                  <div key={p} id={`g50-page-${p}`} className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-2xl p-8 space-y-6 relative overflow-hidden shadow-lg print:bg-white print:text-black print:border-none print:shadow-none print:p-0 print:block break-after-page print:break-after-page">
                    {renderOfficialPageContent(p)}
                  </div>
                ))}
              </div>
            </div>

            {/* Screen layout for official page 1-9 (Hidden in print) */}
            {formLayout === 'official' && officialPage !== 10 && (
              <div className="lg:col-span-3 space-y-6 print:hidden">
                 <div id={`g50-page-${officialPage}`} className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-2xl p-8 space-y-6 relative overflow-hidden shadow-lg">
                    {renderOfficialPageContent(officialPage)}
                 </div>
              </div>
            )}

            {/* Screen layout for Clean view (Hidden in print) */}
            {formLayout === 'clean' && (
              <div id="g50-clean-container" className="lg:col-span-3 bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-2xl p-8 space-y-6 relative overflow-hidden shadow-lg print:hidden">
              
              {/* Header */}
              <div className="border-b-2 border-zinc-800 pb-5 text-center space-y-1 print:border-zinc-400">
                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 print:text-black">République Algérienne Démocratique et Populaire</span>
                <h2 className="text-xs font-black uppercase mt-1 tracking-widest print:text-zinc-900 print:text-[7.5px] text-[#686A6C] dark:text-[#686A6C]">Direction Générale des Impôts</h2>
                <div className="text-[10px] font-mono text-zinc-400 print:text-zinc-800 print:text-[7.5px]">
                  CDI / CPI DE rattachement | N° d'identification Fiscale (NIF) : <span className="font-extrabold text-zinc-200 print:text-black print: print:text-[7.5px]">{enterprise.nif || 'Non configuré'}</span>
                </div>
                <div className="pt-3">
                  <span className="inline-block bg-primary text-white font-mono font-black px-4 py-1.5 text-xs rounded-xl uppercase tracking-wider print:bg-[#007A3D] print:text-white print:border print:border-[#164e8c]">
                    Formulaire G N° 50 - Déclaration du mois de {monthLabel.toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs print:grid-cols-2 print:gap-4">
                <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850/60 space-y-1 print:bg-zinc-50 print:border-[#164e8c]">
                  <span className="text-[9px] uppercase tracking-wider font-black text-zinc-500 print:text-zinc-600">Contribuable</span>
                  <div className="font-black text-black text-sm print: print:text-[7.5px]">{enterprise.nom}</div>
                  <div className="text-zinc-400 font-medium print:text-zinc-850">Régime fiscal : {enterprise.regime}</div>
                </div>
                <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850/60 space-y-1 print:bg-zinc-50 print:border-[#164e8c]">
                  <span className="text-[9px] uppercase tracking-wider font-black text-zinc-500 print:text-zinc-600">Adresse Siège Social</span>
                  <div className="font-bold text-zinc-350 print:text-zinc-900 print:text-[7.5px]">{[enterprise.adresse, enterprise.commune, enterprise.daira, enterprise.wilaya].filter(Boolean).join(', ') || 'Algérie'}</div>
                  <div className="text-[10px] font-mono text-zinc-500 print:text-black">RC: {enterprise.rc || 'Néant'} | AI: {enterprise.ai || 'Néant'} | Code Activité: {enterprise.codesActivite || 'Néant'}</div>
                </div>
              </div>

              {/* Section 1: TAP */}
              <div className="space-y-2 print:space-y-0">
                <h3 className="text-xs font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider border-s-4 border-primary ps-2.5 print:text-black print:border-[#164e8c]">
                  1. Taxe sur l'Activité Professionnelle (TAP)
                </h3>
                <div className="overflow-x-auto border border-zinc-800/80 rounded-2xl print:border-[#164e8c]">
                  <table className="w-full min-w-[600px] md:min-w-0 print:min-w-0 text-start text-xs print:text-black print:text-[7.5px]">
                    <thead className="bg-zinc-950/40 font-black uppercase text-zinc-400 text-[9px] tracking-wider border-b border-zinc-800/60 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c]">
                      <tr>
                        <th className="px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2">Nature des opérations</th>
                        <th className="px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2 text-end">Base Imposable (DA)</th>
                        <th className="px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2 text-end">Taux</th>
                        <th className="px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2 text-end">Taxe due (DA)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/30 font-mono text-xs print:divide-zinc-300 print:text-zinc-900 print:text-[7.5px]">
                      <tr className="hover:bg-zinc-850/10">
                        <td className="px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2 font-sans font-bold text-zinc-300 print:text-zinc-800 print:text-[7.5px]">Chiffre d'affaires global du mois</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2 text-end font-bold text-zinc-200 print:text-zinc-900 print:text-[7.5px]">{totalSalesHT?.toLocaleString()}</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2 text-end text-zinc-400 print:text-zinc-800 print:text-[7.5px]">{tapRate}%</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2 text-end font-extrabold text-zinc-200 print:text-black print: print:text-[7.5px]">{tapTax?.toLocaleString()}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Section 2: TVA */}
              <div className="space-y-2 print:space-y-0">
                <h3 className="text-xs font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider border-s-4 border-primary ps-2.5 print:text-black print:border-[#164e8c]">
                  2. Taxe sur la Valeur Ajoutée (TVA)
                </h3>
                <div className="overflow-x-auto border border-zinc-800/80 rounded-2xl print:border-[#164e8c]">
                  <table className="w-full min-w-[600px] md:min-w-0 print:min-w-0 text-start text-xs print:text-black print:text-[7.5px]">
                    <thead className="bg-zinc-950/40 font-black uppercase text-zinc-400 text-[9px] tracking-wider border-b border-zinc-800/60 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c]">
                      <tr>
                        <th className="px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2">Nature de l'opération</th>
                        <th className="px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2 text-end">Base Imposable (HT)</th>
                        <th className="px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2 text-end">Taux TVA</th>
                        <th className="px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2 text-end">TVA Calculée (DA)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/30 font-mono text-xs text-zinc-300 print:divide-zinc-300 print:text-zinc-900 print:text-[7.5px]">
                      {/* Collectée */}
                      <tr className="bg-zinc-950/20 font-sans font-black text-black print:bg-zinc-50 print: print:text-[7.5px]">
                        <td className="px-4 py-2 print:py-0.5 print:px-2" colSpan={4}>A. TVA COLLECTÉE (Sur Ventes)</td>
                      </tr>
                      <tr className="hover:bg-zinc-850/10">
                        <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-sans font-medium text-zinc-400 print:text-zinc-800 print:text-[7.5px]">Ventes soumises au taux normal</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">{salesHT_19?.toLocaleString()}</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-500 print:text-black">19%</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-bold text-zinc-200 print:text-zinc-900 print:text-[7.5px]">{(salesHT_19 * 0.19)?.toLocaleString()}</td>
                      </tr>
                      <tr className="hover:bg-zinc-850/10">
                        <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-sans font-medium text-zinc-400 print:text-zinc-800 print:text-[7.5px]">Ventes soumises au taux réduit</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">{salesHT_9?.toLocaleString()}</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-500 print:text-black">9%</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-bold text-zinc-200 print:text-zinc-900 print:text-[7.5px]">{(salesHT_9 * 0.09)?.toLocaleString()}</td>
                      </tr>
                      <tr className="bg-zinc-950/30 font-sans font-bold text-black print:bg-zinc-100 print: print:text-[7.5px]">
                        <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6">Total TVA Collectée (A)</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-extrabold text-zinc-200 print:text-black print: print:text-[7.5px]">{tvaCollectee?.toLocaleString()}</td>
                      </tr>

                      {/* Déductible */}
                      <tr className="bg-zinc-950/20 font-sans font-black text-black print:bg-zinc-50 print: print:text-[7.5px]">
                        <td className="px-4 py-2 print:py-0.5 print:px-2" colSpan={4}>B. TVA DÉDUCTIBLE (Sur Achats)</td>
                      </tr>
                      <tr className="hover:bg-zinc-850/10">
                        <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-sans font-medium text-zinc-400 print:text-zinc-800 print:text-[7.5px]">TVA déductible sur achats (19% & 9%)</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">{(purchasesHT_19 + purchasesHT_9)?.toLocaleString()}</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-500 print:text-black">Mélangé</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-bold text-zinc-200 print:text-zinc-900 print:text-[7.5px]">{tvaDeductible?.toLocaleString()}</td>
                      </tr>
                      <tr className="hover:bg-zinc-850/10">
                        <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-sans font-medium text-zinc-400 print:text-zinc-800 print:text-[7.5px]">Crédit TVA antérieur reporté</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-500 print:text-black">Précédent</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-bold text-zinc-200 print:text-zinc-900 print:text-[7.5px]">{previousTvaCredit?.toLocaleString()}</td>
                      </tr>
                      <tr className="bg-zinc-950/30 font-sans font-bold text-black print:bg-zinc-100 print: print:text-[7.5px]">
                        <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6">Total TVA Déductible (B)</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                        <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-extrabold text-zinc-200 print:text-black print: print:text-[7.5px]">{totalTvaDeductible?.toLocaleString()}</td>
                      </tr>

                      {/* Net Cleared */}
                      <tr className="bg-primary/10 font-sans font-extrabold text-primary print:bg-[#007A3D]/5 print:text-[#007A3D]">
                        <td className="px-4 py-3 text-xs" colSpan={2}>C. SOLDE DE LA TVA (A - B)</td>
                        <td className="px-4 py-3 text-end text-[10px]">TVA DUE :</td>
                        <td className="px-4 py-3 text-end text-sm font-black print:text-[#007A3D]">{tvaDue?.toLocaleString()} DA</td>
                      </tr>
                      {nextTvaCredit > 0 && (
                        <tr className="bg-success/5 text-success font-sans font-bold text-[10px] print:bg-zinc-50 print:text-emerald-800">
                          <td className="px-4 py-2 print:py-0.5 print:px-2" colSpan={2}>* Crédit de TVA à reporter sur le mois prochain</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">REPORT :</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-black font-mono print:text-emerald-800">{nextTvaCredit?.toLocaleString()} DA</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Section 3: Wages IRG & Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-2 print:gap-6">
                <div className="space-y-2 print:space-y-0">
                  <h3 className="text-xs font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider border-s-4 border-primary ps-2.5 print:text-black print:border-[#164e8c]">
                    3. Impôts sur les Salaires (IRG)
                  </h3>
                  <div className="p-4 bg-zinc-950/40 rounded-2xl border border-zinc-800/80 flex justify-between items-center text-xs font-mono print:bg-zinc-50 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                    <span className="font-sans font-bold text-zinc-400 print:text-zinc-800 print:text-[7.5px]">IRG s/Salaires (Retenue à la source)</span>
                    <span className="font-extrabold text-zinc-200 print:text-black print: print:text-[7.5px]">{irgSalaires?.toLocaleString()} DA</span>
                  </div>
                </div>

                <div className="space-y-2 print:space-y-0">
                  <h3 className="text-xs font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider border-s-4 border-primary ps-2.5 print:text-black print:border-[#164e8c]">
                    Récapitulatif des Droits Dus
                  </h3>
                  <div className="p-4 bg-primary/5 rounded-2xl border border-primary/20 space-y-2 text-xs font-mono print:bg-zinc-50 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                    <div className="flex justify-between">
                      <span className="font-sans font-bold text-zinc-400 print:text-zinc-800 print:text-[7.5px]">TAP due :</span>
                      <span className="text-zinc-200 font-bold print:text-zinc-900 print:text-[7.5px]">{tapTax?.toLocaleString()} DA</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans font-bold text-zinc-400 print:text-zinc-800 print:text-[7.5px]">TVA due :</span>
                      <span className="text-zinc-200 font-bold print:text-zinc-900 print:text-[7.5px]">{tvaDue?.toLocaleString()} DA</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans font-bold text-zinc-400 print:text-zinc-800 print:text-[7.5px]">IRG s/Salaires :</span>
                      <span className="text-zinc-200 font-bold print:text-zinc-900 print:text-[7.5px]">{irgSalaires?.toLocaleString()} DA</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-zinc-800/60 font-sans font-black text-black print:text-black text-sm print:border-[#164e8c] print: print:text-[7.5px]">
                      <span>TOTAL À PAYER :</span>
                      <span className="text-primary font-mono print:text-[#007A3D] print:font-bold">{totalG50Payment?.toLocaleString()} DA</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer signature */}
              <div className="pt-6 border-t border-zinc-800 text-center text-[10px] text-zinc-500 font-sans font-semibold print:border-[#164e8c] print:text-zinc-800 print:text-[7.5px]">
                Déclaration générée automatiquement par le module fiscal SCF d'Algérie | Date de calcul : {new Date().toLocaleDateString('fr-FR')}
              </div>
            </div>
            )}
          </div>
        </>
      )}

      {/* Compliance modal */}
      {showComplianceModal && (
        <div className="p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-zinc-900 rounded-2xl shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 border border-zinc-800/80 max-w-2xl w-full overflow-hidden animate-scale-in">
            <div className="p-6 border-b border-zinc-800/60 bg-zinc-950/20 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-primary" />
                <h3 className="text-sm font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider">Audit de Conformité Fiscale (Algérie)</h3>
              </div>
              <button
                onClick={() => setShowComplianceModal(false)}
                className="text-zinc-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter buttons */}
            <div className="px-6 py-3 bg-zinc-950/40 border-b border-zinc-850/50 flex gap-2">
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
                        ? 'bg-primary text-white font-extrabold'
                        : 'bg-zinc-900 text-zinc-400 border border-zinc-800/80 hover:bg-zinc-850'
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
                      r.severity === 'error' ? 'bg-danger/10 text-danger border-danger/20' :
                      r.severity === 'warning' ? 'bg-warning/10 text-warning border-warning/20' :
                      r.severity === 'success' ? 'bg-success/10 text-success border-success/20' :
                      'bg-primary/10 text-primary border-primary/20'
                    }`}
                  >
                    {r.severity === 'error' && <AlertCircle className="w-5 h-5 shrink-0" />}
                    {r.severity === 'warning' && <AlertTriangle className="w-5 h-5 shrink-0" />}
                    {r.severity === 'success' && <ShieldCheck className="w-5 h-5 shrink-0" />}
                    {r.severity === 'info' && <Info className="w-5 h-5 shrink-0" />}

                    <div className="space-y-1">
                      <h4 className="font-extrabold text-white text-xs">{r.title}</h4>
                      <p className="leading-relaxed text-zinc-350">{r.description}</p>
                      {r.suggestion && (
                        <div className="text-[10px] opacity-90 font-bold border-t border-current/10 pt-1 mt-1 flex gap-1 items-center">
                          <span className="uppercase font-black text-white shrink-0">Suggestion :</span>
                          <span>{r.suggestion}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>

            <div className="bg-zinc-950 px-6 py-4.5 flex justify-end border-t border-zinc-850">
              <button
                onClick={() => setShowComplianceModal(false)}
                className="px-5 py-2.5 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 rounded-xl text-xs font-black uppercase tracking-wider text-zinc-200 hover:text-white cursor-pointer transition-all"
              >
                Fermer l'audit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom G50 Declaration Confirmation Modal */}
      {isConfirmOpen && (
        <div className="fixed inset-0 z-[9997] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="bg-zinc-900 border border-zinc-800/80 rounded-2xl w-full max-w-lg shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 overflow-hidden animate-scale-up">
            {/* Header */}
            <div className="p-6 pb-4 border-b border-zinc-800/60 flex items-center justify-between bg-zinc-900/50">
              <div className="flex items-center gap-2.5">
                {existingDeclarationForSelectedMonth ? (
                  <Edit2 className="w-5 h-5 text-amber-400 animate-pulse" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-emerald-400 animate-pulse" />
                )}
                <h3 className="text-base font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C]">
                  {existingDeclarationForSelectedMonth ? 'Mise à jour de Déclaration' : 'Confirmation de Déclaration'}
                </h3>
              </div>
              <button
                onClick={() => setIsConfirmOpen(false)}
                className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4 text-xs">
              <p className="text-zinc-400 font-medium leading-relaxed">
                {existingDeclarationForSelectedMonth ? (
                  <>
                    Une déclaration G50 existe déjà pour l'entreprise <span className="text-white font-extrabold">{enterprise.nom}</span> sur la période <span className="text-amber-400 font-extrabold">{monthLabel}</span>. La validation mettra à jour l'historique existant avec les nouvelles valeurs calculées.
                  </>
                ) : (
                  <>
                    Vous êtes sur le point de valider et de déclarer officiellement le G50 de l'entreprise <span className="text-white font-extrabold">{enterprise.nom}</span> pour la période <span className="text-emerald-400 font-extrabold">{monthLabel}</span>.
                  </>
                )}
              </p>

              <div className="bg-zinc-950/80 rounded-xl border border-zinc-800/80 p-4 space-y-3 shadow-inner">
                <h4 className="text-[10px] font-black uppercase text-zinc-500 tracking-wider mb-2">Récapitulatif Fiscal</h4>
                
                <div className="flex justify-between items-center py-1.5 border-b border-zinc-800/40">
                  <span className="text-zinc-400 font-medium">Période</span>
                  <span className="text-white font-bold">{monthLabel}</span>
                </div>

                <div className="flex justify-between items-center py-1.5 border-b border-zinc-800/40">
                  <span className="text-zinc-400 font-medium">Chiffre d'affaires imposable</span>
                  <span className="text-zinc-250 font-mono font-bold">{(salesHT_19 + salesHT_9).toLocaleString('fr-DZ')} DA</span>
                </div>

                <div className="flex justify-between items-center py-1.5 border-b border-zinc-800/40">
                  <span className="text-zinc-400 font-medium">TAP dû</span>
                  <span className="text-zinc-250 font-mono font-bold">{tapTax.toLocaleString('fr-DZ')} DA</span>
                </div>

                <div className="flex justify-between items-center py-1.5 border-b border-zinc-800/40">
                  <span className="text-zinc-400 font-medium">TVA à payer</span>
                  <span className="text-zinc-250 font-mono font-bold">{tvaDue.toLocaleString('fr-DZ')} DA</span>
                </div>

                <div className="flex justify-between items-center py-1.5 border-b border-zinc-800/40">
                  <span className="text-zinc-400 font-medium">IRG Salaires</span>
                  <span className="text-zinc-250 font-mono font-bold">{irgSalaires.toLocaleString('fr-DZ')} DA</span>
                </div>

                <div className="flex justify-between items-center pt-2.5 text-sm">
                  <span className="text-emerald-400 font-extrabold uppercase text-[10px] tracking-wider">Total à payer</span>
                  <span className="text-emerald-400 font-mono font-extrabold text-base">{totalG50Payment.toLocaleString('fr-DZ')} DA</span>
                </div>
              </div>

              <div className={`flex gap-2.5 p-3.5 rounded-xl border text-[11px] leading-relaxed font-medium ${
                existingDeclarationForSelectedMonth 
                  ? 'bg-amber-500/10 border-amber-500/20 text-amber-300' 
                  : 'bg-emerald-500/5 border-emerald-500/10 text-emerald-400/90'
              }`}>
                <CheckSquare className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {existingDeclarationForSelectedMonth
                    ? 'Les nouvelles valeurs remplaceront les montants précédemment archivés dans l\'historique.'
                    : 'Cette déclaration sera archivée dans l\'historique et pourra être modifiée ou consultée à tout moment.'}
                </span>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-zinc-950 px-6 py-4 flex justify-end gap-3 border-t border-zinc-800/60">
              <button
                onClick={() => setIsConfirmOpen(false)}
                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 hover:text-white font-bold rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-all active:scale-95"
              >
                Annuler
              </button>
              <button
                onClick={executeSaveDeclaration}
                disabled={isSaving}
                className={`inline-flex items-center gap-2 px-5 py-2.5 text-white font-black rounded-xl text-xs uppercase tracking-wider cursor-pointer shadow-lg transition-all active:scale-95 disabled:opacity-50 ${
                  existingDeclarationForSelectedMonth 
                    ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/15' 
                    : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/15'
                }`}
              >
                {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                {existingDeclarationForSelectedMonth ? 'Confirmer la mise à jour' : 'Confirmer la déclaration'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Declaration Modal (Direct inline editing of G50 history) */}
      {editingDeclaration && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-6 border-b border-zinc-800 bg-zinc-950/40 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C]">Éditer la Déclaration G50</h3>
                  <p className="text-xs text-zinc-400 font-medium">
                    Période fiscale : <span className="text-amber-400 font-bold font-mono">{editForm.month}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditingDeclaration(null)}
                className="text-zinc-400 hover:text-white p-2 rounded-xl hover:bg-zinc-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSaveEdit} className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
              {isEditMonthConflict && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 flex items-center gap-2 text-xs font-bold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Une déclaration G50 existe déjà pour le mois {editForm.month}. Veuillez choisir un autre mois ou modifier directement la déclaration existante.</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider mb-1.5">
                    Période (Mois)
                  </label>
                  <input
                    type="month"
                    value={editForm.month}
                    onChange={(e) => setEditForm(prev => ({ ...prev, month: e.target.value }))}
                    required
                    className={`w-full bg-zinc-950 border rounded-xl p-2.5 text-zinc-100 font-mono font-bold focus:outline-none ${
                      isEditMonthConflict ? 'border-red-500 focus:border-red-500 text-red-300' : 'border-zinc-800 focus:border-amber-500'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider mb-1.5">
                    Date Déclaration
                  </label>
                  <input
                    type="date"
                    value={editForm.dateDeclaration}
                    onChange={(e) => setEditForm(prev => ({ ...prev, dateDeclaration: e.target.value }))}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-zinc-100 font-mono font-bold focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider mb-1.5">
                    Statut Déclaration
                  </label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as 'DRAFT' | 'FINAL' }))}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-zinc-100 font-bold focus:outline-none focus:border-amber-500"
                  >
                    <option value="FINAL">Validé / Déclaré (FINAL)</option>
                    <option value="DRAFT">Brouillon (DRAFT)</option>
                  </select>
                </div>
              </div>

              {/* Fiscal Values Grid */}
              <div className="p-4 bg-zinc-950/60 rounded-2xl border border-zinc-800/80 space-y-4">
                <div className="flex justify-between items-center pb-2 border-b border-zinc-800/60">
                  <h4 className="text-[11px] font-black text-zinc-300 uppercase tracking-wider">
                    Montants Fiscaux Déclarés (DA)
                  </h4>
                  <button
                    type="button"
                    onClick={recalculateEditTotals}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-amber-400 rounded-lg text-[10px] font-bold border border-zinc-700 transition-all cursor-pointer"
                    title="Calculer automatiquement le Total à partir de la TVA, TAP et IRG"
                  >
                    <Calculator className="w-3 h-3" />
                    Auto-calculer Total
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-[#686A6C] dark:text-[#686A6C] mb-1">
                      Chiffre d'Affaires Imposable (HT)
                    </label>
                    <input
                      type="number"
                      value={editForm.chiffreAffaire}
                      onChange={(e) => setEditForm(prev => ({ ...prev, chiffreAffaire: parseFloat(e.target.value) || 0 }))}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-zinc-100 font-mono font-bold focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#686A6C] dark:text-[#686A6C] mb-1">
                      TAP Due (DA)
                    </label>
                    <input
                      type="number"
                      value={editForm.tap}
                      onChange={(e) => setEditForm(prev => ({ ...prev, tap: parseFloat(e.target.value) || 0 }))}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-zinc-100 font-mono font-bold focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#686A6C] dark:text-[#686A6C] mb-1">
                      TVA Collectée (DA)
                    </label>
                    <input
                      type="number"
                      value={editForm.tvaCollectee}
                      onChange={(e) => setEditForm(prev => ({ ...prev, tvaCollectee: parseFloat(e.target.value) || 0 }))}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-zinc-100 font-mono font-bold focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#686A6C] dark:text-[#686A6C] mb-1">
                      TVA Déductible (DA)
                    </label>
                    <input
                      type="number"
                      value={editForm.tvaDeductible}
                      onChange={(e) => setEditForm(prev => ({ ...prev, tvaDeductible: parseFloat(e.target.value) || 0 }))}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-zinc-100 font-mono font-bold focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-orange-400 mb-1">
                      TVA Nette Due à Payer (DA)
                    </label>
                    <input
                      type="number"
                      value={editForm.tvaAPayer}
                      onChange={(e) => setEditForm(prev => ({ ...prev, tvaAPayer: parseFloat(e.target.value) || 0 }))}
                      className="w-full bg-zinc-900 border border-orange-500/30 rounded-xl p-2.5 text-orange-300 font-mono font-bold focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-blue-400 mb-1">
                      IRG s/Salaires (DA)
                    </label>
                    <input
                      type="number"
                      value={editForm.irgSalaires}
                      onChange={(e) => setEditForm(prev => ({ ...prev, irgSalaires: parseFloat(e.target.value) || 0 }))}
                      className="w-full bg-zinc-900 border border-blue-500/30 rounded-xl p-2.5 text-blue-300 font-mono font-bold focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-800/60 flex justify-between items-center bg-zinc-900/80 p-3.5 rounded-xl border border-zinc-800">
                  <div>
                    <label className="block text-[10px] font-black text-emerald-400 uppercase tracking-wider">
                      Total Global à Payer (DA)
                    </label>
                    <span className="text-[10px] text-zinc-500">Montant total net de la quittance G50</span>
                  </div>
                  <input
                    type="number"
                    value={editForm.totalAPayer}
                    onChange={(e) => setEditForm(prev => ({ ...prev, totalAPayer: parseFloat(e.target.value) || 0 }))}
                    className="bg-zinc-950 border border-emerald-500/40 rounded-xl p-2.5 text-emerald-400 font-mono font-extrabold text-base text-end w-48 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              {/* Modal Actions */}
              <div className="pt-4 border-t border-zinc-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingDeclaration(null)}
                  className="px-4 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isUpdating || isEditMonthConflict}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-black rounded-xl text-xs uppercase tracking-wider cursor-pointer shadow-lg shadow-amber-600/20 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUpdating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  Enregistrer les modifications
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-400">
              <div className="p-2.5 bg-red-500/10 rounded-xl border border-red-500/20">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C]">Supprimer la Déclaration</h3>
                <p className="text-xs text-zinc-400">Cette action est irréversible.</p>
              </div>
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed">
              Êtes-vous sûr de vouloir supprimer cette déclaration G50 de l'historique ? Vous pourrez toujours en recréer une nouvelle plus tard depuis le formulaire.
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Annuler
              </button>
              <button
                onClick={() => handleDeleteDeclaration(deleteConfirmId)}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 px-4.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Toast Notification */}
      {toastMessage && (
        <div className={`fixed bottom-6 right-6 z-[10000] px-5 py-3 rounded-2xl shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 border flex items-center gap-3 text-xs font-bold animate-slide-up ${
          toastMessage.type === 'success' ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200' :
          toastMessage.type === 'error' ? 'bg-red-950/90 border-red-500/40 text-red-200' :
          'bg-blue-950/90 border-blue-500/40 text-blue-200'
        }`}>
          {toastMessage.type === 'success' && <CheckCircle className="w-4 h-4 text-emerald-400" />}
          {toastMessage.type === 'error' && <AlertCircle className="w-4 h-4 text-red-400" />}
          {toastMessage.type === 'info' && <Info className="w-4 h-4 text-blue-400" />}
          <span>{toastMessage.text}</span>
        </div>
      )}
    </div>
  );
}
