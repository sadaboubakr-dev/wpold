/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Ecriture, Compte, EnterpriseInfo } from '../types';
import {
  Calculator,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Award,
  Calendar,
  FileText,
  BarChart3,
  TrendingUp,
  Download,
  Printer,
  RefreshCw,
  CheckSquare,
  X,
  BookOpen,
  Info,
  Scale,
  DollarSign,
  PieChart,
  Percent
} from 'lucide-react';
import { exportToPDF, exportToXLS, exportToCSV, preloadExportModules } from '../utils/exportUtils';

interface BilanTCRProps {
  ecritures: Ecriture[];
  comptes: Compte[];
  enterprise: EnterpriseInfo;
}

export interface SCFComplianceResult {
  id: string;
  category: 'EQUILIBRE' | 'RESULTAT' | 'IBS' | 'AMORTISSEMENT' | 'RESERVE' | 'TRESORERIE';
  severity: 'error' | 'warning' | 'info' | 'success';
  title: string;
  description: string;
  suggestion?: string;
}

export default function BilanTCR({ ecritures, comptes, enterprise }: BilanTCRProps) {
  const [subTab, setSubTab] = useState<'TCR' | 'BILAN' | 'SIG' | 'RATIOS' | 'GUIDE'>('TCR');
  const [selectedExercice, setSelectedExercice] = useState<string>('2026');
  const [customIbsRate, setCustomIbsRate] = useState<number>(enterprise.tauxIbs || 26);
  const [tauxReserveLegale, setTauxReserveLegale] = useState<number>(5);

  // Compliance modal state
  const [complianceResults, setComplianceResults] = useState<SCFComplianceResult[]>([]);
  const [showComplianceModal, setShowComplianceModal] = useState(false);
  const [complianceFilter, setComplianceFilter] = useState<'all' | 'error' | 'warning' | 'success'>('all');

  // Single-pass memoized calculations
  const computedValues = useMemo(() => {
    const exactBalances = new Map<string, { debits: number; credits: number }>();
    
    // Single-pass aggregation of all debits/credits per account
    ecritures.forEach(e => {
      e.lignes.forEach(l => {
        const num = l.compteNumero || '';
        const d = l.debit || 0;
        const c = l.credit || 0;
        
        const curr = exactBalances.get(num) || { debits: 0, credits: 0 };
        curr.debits += d;
        curr.credits += c;
        exactBalances.set(num, curr);
      });
    });

    const getBal = (num: string): number => {
      const b = exactBalances.get(num);
      return b ? b.debits - b.credits : 0;
    };

    const getPrefBal = (prefix: string): { debits: number; credits: number; net: number } => {
      let debits = 0;
      let credits = 0;
      for (const [num, b] of exactBalances.entries()) {
        if (num.startsWith(prefix)) {
          debits += b.debits;
          credits += b.credits;
        }
      }
      return { debits, credits, net: debits - credits };
    };

    // --- TCR Calculations ---
    const v70 = -getPrefBal('70').net; // Ventes
    const v72 = -getPrefBal('72').net; // Production stockée
    const v73 = -getPrefBal('73').net; // Production immobilisée
    const v74 = -getPrefBal('74').net; // Subventions
    const v75 = -getPrefBal('75').net; // Autres produits opérationnels
    const totalProduction = v70 + v72 + v73 + v74;

    const c60 = getPrefBal('60').net; // Achats de marchandises
    const c61_62 = getPrefBal('61').net + getPrefBal('62').net; // Services extérieurs
    const totalConsommation = c60 + c61_62;

    const valeurAjoutee = totalProduction - totalConsommation;

    const c63 = getPrefBal('63').net; // Charges de personnel
    const c64 = getPrefBal('64').net; // Impôts et taxes

    const ebe = valeurAjoutee - c63 - c64;

    const c65 = getPrefBal('65').net; // Autres charges opérationnelles
    const c68 = getPrefBal('68').net; // DAP

    const resultatOperationnel = ebe + v75 - c65 - c68;

    const v76 = -getPrefBal('76').net; // Produits financiers
    const c66 = getPrefBal('66').net; // Charges financières
    const resultatFinancier = v76 - c66;

    const resultatAvantImpots = resultatOperationnel + resultatFinancier;

    let computedIbs = 0;
    if (resultatAvantImpots > 0) {
      if (enterprise.regime === 'IFU') {
        computedIbs = Math.round(resultatAvantImpots * (enterprise.ifuRate / 100));
      } else {
        // REGIME REEL
        if (enterprise.typeImpots === 'IRG') {
          // Barème IRG Annuel Algérie
          let revenu = resultatAvantImpots;
          let tax = 0;
          if (revenu > 240000) {
            tax += (Math.min(revenu, 480000) - 240000) * 0.23;
          }
          if (revenu > 480000) {
            tax += (Math.min(revenu, 960000) - 480000) * 0.27;
          }
          if (revenu > 960000) {
            tax += (Math.min(revenu, 1920000) - 960000) * 0.30;
          }
          if (revenu > 1920000) {
            tax += (Math.min(revenu, 3840000) - 1920000) * 0.33;
          }
          if (revenu > 3840000) {
            tax += (revenu - 3840000) * 0.35;
          }
          computedIbs = Math.round(tax);
        } else {
          // IBS (Standard 26%, Production 19%, BTPH 23%)
          const rate = (customIbsRate || 26) / 100;
          computedIbs = Math.round(resultatAvantImpots * rate);
        }
      }
    }
    
    const ibsActual = Math.abs(getBal('444')) || computedIbs;
    const resultatNet = resultatAvantImpots - ibsActual;

    // --- Bilan Calculations ---
    const immoIncorp = getPrefBal('20').net;
    const immoCorp = getPrefBal('21').net;
    const immoFin = getPrefBal('26').net + getPrefBal('27').net;
    const amortissements = -getPrefBal('28').net; // Amortissements cumulés
    const totalImmo = immoIncorp + immoCorp + immoFin - amortissements;

    const stocks = getPrefBal('3').net;
    const clients = getBal('411');
    const autresCreances = getPrefBal('42').net + getPrefBal('43').net + getPrefBal('44').net;
    const creancesTotal = clients + (autresCreances > 0 ? autresCreances : 0);
    
    const banque = getBal('512');
    const caisse = getBal('53');
    const totalDispo = banque + caisse;

    const totalActifCirculant = stocks + creancesTotal + totalDispo;
    const totalActif = totalImmo + totalActifCirculant;

    const capital = Math.abs(getBal('101'));
    const reserves = Math.abs(getBal('106'));
    const reportANouveau = getBal('110') - getBal('119');
    const equityResult = resultatNet; 
    const totalCapitauxPropres = capital + reserves + reportANouveau + equityResult;

    const emprunts = Math.abs(getBal('164'));
    const fournisseurs = Math.abs(getBal('401')) + Math.abs(getBal('404'));
    const personnelSalaires = Math.abs(getBal('421'));
    const etatTaxes = Math.abs(getBal('44X')) + Math.abs(getBal('4457')) + Math.abs(getBal('44566')) + Math.abs(getBal('447')) + (ibsActual > 0 ? ibsActual : 0);

    const totalDettes = emprunts + fournisseurs + personnelSalaires + etatTaxes;
    const totalPassif = totalCapitauxPropres + totalDettes;
    const balanceDifference = Math.abs(totalActif - totalPassif);

    // --- Financial Ratios ---
    const fdr = totalCapitauxPropres + emprunts - totalImmo; // Fonds de Roulement
    const bfr = (stocks + creancesTotal) - (fournisseurs + personnelSalaires + etatTaxes); // Besoin en Fonds de Roulement
    const tresorerieNette = fdr - bfr; // Trésorerie Nette

    const ratioLiquiditeGenerale = totalDettes > 0 ? (totalActifCirculant / totalDettes) : 0;
    const ratioSolvabilite = totalPassif > 0 ? (totalCapitauxPropres / totalPassif) * 100 : 0;
    const rentabiliteFinanciereROE = totalCapitauxPropres > 0 ? (resultatNet / totalCapitauxPropres) * 100 : 0;
    const rentabiliteEconomiqueROA = totalActif > 0 ? (resultatOperationnel / totalActif) * 100 : 0;
    const margeNette = v70 > 0 ? (resultatNet / v70) * 100 : 0;

    return {
      v70, v72, v73, v74, v75, totalProduction,
      c60, c61_62, totalConsommation, valeurAjoutee,
      c63, c64, ebe,
      c65, c68, resultatOperationnel,
      v76, c66, resultatFinancier,
      resultatAvantImpots, ibsActual, resultatNet,
      immoIncorp, immoCorp, immoFin, amortissements, totalImmo,
      stocks, clients, creancesTotal, totalDispo, totalActifCirculant, totalActif,
      capital, reserves, reportANouveau, equityResult, totalCapitauxPropres,
      emprunts, fournisseurs, personnelSalaires, etatTaxes, totalDettes,
      totalPassif, balanceDifference,
      fdr, bfr, tresorerieNette,
      ratioLiquiditeGenerale, ratioSolvabilite, rentabiliteFinanciereROE, rentabiliteEconomiqueROA, margeNette
    };
  }, [ecritures, enterprise, customIbsRate]);

  const {
    v70, v74, v75, totalProduction,
    c60, c61_62, totalConsommation, valeurAjoutee,
    c63, c64, ebe,
    c65, c68, resultatOperationnel,
    v76, c66, resultatFinancier,
    resultatAvantImpots, ibsActual, resultatNet,
    immoIncorp, immoCorp, amortissements, totalImmo,
    stocks, clients, totalDispo, totalActifCirculant, totalActif,
    capital, reserves, reportANouveau, equityResult, totalCapitauxPropres,
    emprunts, fournisseurs, personnelSalaires, etatTaxes, totalDettes,
    totalPassif, balanceDifference,
    fdr, bfr, tresorerieNette,
    ratioLiquiditeGenerale, ratioSolvabilite, rentabiliteFinanciereROE, rentabiliteEconomiqueROA, margeNette
  } = computedValues;

  const isPositive = (resultatNet ?? 0) >= 0;
  const isBalanced = balanceDifference < 1;

  // Dynamic color markers
  const dynText = isPositive ? 'text-emerald-400' : 'text-rose-400';
  const dynTitle = isPositive ? 'text-emerald-400' : 'text-rose-400';
  const dynHeading = isPositive ? 'text-emerald-400' : 'text-rose-400';
  const dynBgResultRow = isPositive ? 'bg-emerald-600/90 text-white' : 'bg-rose-600/90 text-white';

  const runComplianceCheck = () => {
    const results: SCFComplianceResult[] = [];

    // 1. Equilibre Bilan Actif / Passif
    if (isBalanced) {
      results.push({
        id: 'eq-ok',
        category: 'EQUILIBRE',
        severity: 'success',
        title: "Équilibre du Bilan Actif / Passif parfait",
        description: `Le total de l'Actif (${totalActif.toLocaleString()} DA) est égal au total du Passif (${totalPassif.toLocaleString()} DA). L'équation fondamentale du SCF est respectée.`
      });
    } else {
      results.push({
        id: 'eq-err',
        category: 'EQUILIBRE',
        severity: 'error',
        title: "Déséquilibre Actif / Passif détecté",
        description: `Un écart de ${balanceDifference.toLocaleString()} DA est constaté entre l'Actif (${totalActif.toLocaleString()} DA) et le Passif (${totalPassif.toLocaleString()} DA).`,
        suggestion: "Vérifiez que toutes les écritures comptables sont équilibrées (Débit = Crédit) et que l'imputation du résultat de l'exercice au compte 120/129 est correcte."
      });
    }

    // 2. Concordance Résultat TCR & Bilan
    if (Math.abs(resultatNet - equityResult) < 1) {
      results.push({
        id: 'res-ok',
        category: 'RESULTAT',
        severity: 'success',
        title: "Concordance Résultat TCR et Capitaux Propres",
        description: `Le résultat net dégagé au TCR (${resultatNet.toLocaleString()} DA) correspond exactement au montant inscrit dans les capitaux propres au Bilan.`
      });
    } else {
      results.push({
        id: 'res-err',
        category: 'RESULTAT',
        severity: 'error',
        title: "Écart de résultat entre TCR et Bilan",
        description: `Le résultat net du TCR (${resultatNet.toLocaleString()} DA) ne correspond pas aux capitaux propres (${equityResult.toLocaleString()} DA).`,
        suggestion: "Assurez-vous qu'aucun décalage d'exercice n'affecte les comptes de gestion (classes 6 et 7) vis-à-vis des comptes de bilan."
      });
    }

    // 3. Imposition IBS / IRG
    if (resultatAvantImpots > 0 && ibsActual <= 0) {
      results.push({
        id: 'ibs-warn',
        category: 'IBS',
        severity: 'warning',
        title: "Impôt exigible non provisionné (Compte 444)",
        description: `L'exercice dégage un bénéfice avant impôts de ${resultatAvantImpots.toLocaleString()} DA sans écriture de charge d'IBS/IRG constatée au compte 444.`,
        suggestion: "Comptabilisez la charge d'impôt au débit du compte 695 par le crédit du compte 444."
      });
    } else if (resultatAvantImpots > 0) {
      results.push({
        id: 'ibs-ok',
        category: 'IBS',
        severity: 'success',
        title: "Impôt sur les bénéfices (IBS / IRG) provisionné",
        description: `Une charge d'impôt de ${ibsActual.toLocaleString()} DA est correctement constatée pour un résultat avant impôt de ${resultatAvantImpots.toLocaleString()} DA.`
      });
    }

    // 4. Dotations aux amortissements
    if (totalImmo > 0 && c68 <= 0) {
      results.push({
        id: 'amort-warn',
        category: 'AMORTISSEMENT',
        severity: 'warning',
        title: "Absence de dotations aux amortissements (Compte 68)",
        description: `L'actif présente des immobilisations d'un montant de ${totalImmo.toLocaleString()} DA sans dotation aux amortissements comptabilisée sur l'exercice.`,
        suggestion: "Passez les écritures de fin d'exercice pour amortir les immobilisations corporelles et incorporelles (Débit 681 / Crédit 28)."
      });
    } else if (totalImmo > 0) {
      results.push({
        id: 'amort-ok',
        category: 'AMORTISSEMENT',
        severity: 'success',
        title: "Amortissements constatés",
        description: `Les dotations aux amortissements de ${c68.toLocaleString()} DA sont intégrées au résultat opérationnel.`
      });
    }

    // 5. Réserve légale (Code de Commerce algérien)
    if (enterprise.formeJuridique !== 'INDIVIDUELLE' && capital > 0) {
      const reserveMax = capital * 0.10;
      if (reserves < reserveMax && isPositive) {
        const dotationConseillee = Math.round(resultatNet * 0.05);
        results.push({
          id: 'res-legal-info',
          category: 'RESERVE',
          severity: 'info',
          title: "Dotation à la réserve légale recommandée",
          description: `Selon le Code de Commerce algérien, 5% du bénéfice (${dotationConseillee.toLocaleString()} DA) doivent être affectés à la réserve légale jusqu'à atteindre 10% du capital social (${reserveMax.toLocaleString()} DA).`,
          suggestion: "Lors de l'assemblée générale d'affectation des résultats, dotez la réserve légale (Débit 120 / Crédit 106)."
        });
      }
    }

    // 6. Trésorerie nette & Liquidité
    if (tresorerieNette < 0) {
      results.push({
        id: 'treso-warn',
        category: 'TRESORERIE',
        severity: 'warning',
        title: "Trésorerie nette négative",
        description: `La trésorerie nette est de ${tresorerieNette.toLocaleString()} DA (FDR: ${fdr.toLocaleString()} DA < BFR: ${bfr.toLocaleString()} DA).`,
        suggestion: "Améliorez le recouvrement client ou allongez les délais fournisseurs pour rééquilibrer le Fonds de Roulement."
      });
    } else {
      results.push({
        id: 'treso-ok',
        category: 'TRESORERIE',
        severity: 'success',
        title: "Structure financière saine",
        description: `La trésorerie nette positive (${tresorerieNette.toLocaleString()} DA) garantit la solvabilité à court terme de l'entreprise.`
      });
    }

    setComplianceResults(results);
    setShowComplianceModal(true);
  };

  const handleExport = (format: 'pdf' | 'xls' | 'csv') => {
    let title = '';
    let columns: string[] = [];
    let data: any[][] = [];

    if (subTab === 'TCR' || subTab === 'SIG') {
      title = `Compte de Résultat (TCR) - ${enterprise.nom}`;
      columns = ['Rubrique SCF', 'Libellé des Postes', 'Charges (-)', 'Produits (+)', 'Solde Net (DA)'];
      data = [
        ['70', 'Ventes et produits assimilés', '-', v70, v70],
        ['74', 'Subventions d\'exploitation', '-', v74, v74],
        ['I', 'PRODUCTION DE L\'EXERCICE', '-', totalProduction, totalProduction],
        ['60', 'Achats consommés', c60, '-', -c60],
        ['61/62', 'Services extérieurs', c61_62, '-', -c61_62],
        ['II', 'CONSOMMATION DE L\'EXERCICE', totalConsommation, '-', -totalConsommation],
        ['III', 'VALEUR AJOUTÉE COMPTABLE (I - II)', '-', '-', valeurAjoutee],
        ['63', 'Charges de personnel', c63, '-', -c63],
        ['64', 'Impôts et taxes', c64, '-', -c64],
        ['IV', 'EXCÉDENT BRUT D\'EXPLOITATION (EBE)', '-', '-', ebe],
        ['75', 'Autres produits opérationnels', '-', v75, v75],
        ['65', 'Autres charges opérationnelles', c65, '-', -c65],
        ['68', 'Dotations aux amortissements et provisions', c68, '-', -c68],
        ['V', 'RÉSULTAT OPÉRATIONNEL (EBIT)', '-', '-', resultatOperationnel],
        ['76/66', 'Résultat financier net', c66, v76, resultatFinancier],
        ['VI', 'RÉSULTAT AVANT IMPÔTS', '-', '-', resultatAvantImpots],
        ['69/444', enterprise.regime === 'REEL' && enterprise.typeImpots === 'IRG' ? 'Impôts exigibles (IRG)' : 'Impôts exigibles (IBS)', ibsActual, '-', -ibsActual],
        ['VII', 'RÉSULTAT NET DE L\'EXERCICE', '-', '-', resultatNet],
      ];
    } else if (subTab === 'BILAN') {
      title = `Bilan Comptable SCF - ${enterprise.nom}`;
      columns = ['Section', 'Compte SCF', 'Libellé des Postes', 'Montant Net (DA)'];
      data = [
        ['ACTIF IMMOBILISÉ', '20', 'Immobilisations incorporelles', immoIncorp],
        ['ACTIF IMMOBILISÉ', '21', 'Immobilisations corporelles', immoCorp],
        ['ACTIF IMMOBILISÉ', '28', 'Amortissements et pertes de valeur (-)', -amortissements],
        ['ACTIF IMMOBILISÉ', 'TOTAL A1', 'TOTAL ACTIF IMMOBILISÉ NET', totalImmo],
        ['ACTIF CIRCULANT', '30/31/35', 'Stocks et encours', stocks],
        ['ACTIF CIRCULANT', '411', 'Créances clients et comptes rattachés', clients],
        ['ACTIF CIRCULANT', '512/53', 'Disponibilités (Banque & Caisse)', totalDispo],
        ['ACTIF CIRCULANT', 'TOTAL A2', 'TOTAL ACTIF CIRCULANT', totalActifCirculant],
        ['TOTAL ACTIF', 'TA', 'TOTAL GÉNÉRAL DE L\'ACTIF', totalActif],
        ['CAPITAUX PROPRES', '101', 'Capital émis ou individuel', capital],
        ['CAPITAUX PROPRES', '106', 'Réserves légales et statutaires', reserves],
        ['CAPITAUX PROPRES', '110/119', 'Report à nouveau', reportANouveau],
        ['CAPITAUX PROPRES', '120/129', 'Résultat net de l\'exercice', equityResult],
        ['CAPITAUX PROPRES', 'TOTAL P1', 'TOTAL CAPITAUX PROPRES', totalCapitauxPropres],
        ['PASSIF NON COURANT', '164', 'Emprunts et dettes financières', emprunts],
        ['PASSIF COURANT', '401/404', 'Fournisseurs d\'exploitation & investissement', fournisseurs],
        ['PASSIF COURANT', '421', 'Dettes envers le personnel (Salaires)', personnelSalaires],
        ['PASSIF COURANT', '44X', 'État, impôts et taxes (TVA, IBS, TAP)', etatTaxes],
        ['PASSIF COURANT', 'TOTAL P2/P3', 'TOTAL DETTES & PASSIFS COURANTS', totalDettes],
        ['TOTAL PASSIF', 'TP', 'TOTAL GÉNÉRAL DU PASSIF', totalPassif],
      ];
    } else {
      title = `Ratios Financiers SCF - ${enterprise.nom}`;
      columns = ['Ratio', 'Formule SCF', 'Valeur', 'Norme / Interprétation'];
      data = [
        ['Ratio de Liquidité Générale', 'Actif Circulant / Dettes Court Terme', ratioLiquiditeGenerale.toFixed(2), ratioLiquiditeGenerale >= 1 ? 'Solvable (> 1)' : 'Risque de liquidité (< 1)'],
        ['Autonomie Financière', 'Capitaux Propres / Total Bilan', `${ratioSolvabilite.toFixed(1)}%`, ratioSolvabilite >= 25 ? 'Conforme (> 25%)' : 'Faible autonomie'],
        ['Rentabilité Financière (ROE)', 'Résultat Net / Capitaux Propres', `${rentabiliteFinanciereROE.toFixed(1)}%`, 'Performance des capitaux investis'],
        ['Rentabilité Économique (ROA)', 'Résultat Opérationnel / Total Actif', `${rentabiliteEconomiqueROA.toFixed(1)}%`, 'Efficacité globale des actifs'],
        ['Marge Nette', 'Résultat Net / Chiffre d\'Affaires', `${margeNette.toFixed(1)}%`, 'Taux de rentabilité sur CA'],
        ['Fonds de Roulement (FDR)', 'Capitaux Permanents - Actif Immobilisé', `${fdr.toLocaleString()} DA`, fdr >= 0 ? 'FDR Positif' : 'FDR Négatif'],
        ['Besoin en Fonds de Roulement (BFR)', 'Actifs d\'exploitation - Dettes d\'exploitation', `${bfr.toLocaleString()} DA`, 'Besoin de financement cycle'],
        ['Trésorerie Nette (TN)', 'FDR - BFR', `${tresorerieNette.toLocaleString()} DA`, tresorerieNette >= 0 ? 'Trésorerie saine' : 'Tension de trésorerie'],
      ];
    }

    const filename = `${subTab}_${enterprise.nom.replace(/\s+/g, '_')}_${selectedExercice}_${new Date().toISOString().split('T')[0]}`;
    
    if (format === 'pdf') exportToPDF(title, columns, data, filename);
    if (format === 'xls') exportToXLS(title, columns, data, filename);
    if (format === 'csv') exportToCSV(columns, data, filename);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleResetAdjustments = () => {
    setCustomIbsRate(enterprise.tauxIbs || 26);
    setTauxReserveLegale(5);
  };

  return (
    <div className="space-y-6 print:space-y-0.5">
      {/* Informative Header Banner (Exact G50 layout) */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 print:hidden">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-black dark:text-zinc-100 tracking-tight flex items-center gap-2">
            <TrendingUp className="w-7 h-7 text-primary" />
            Bilan & TCR (Système SCF)
          </h1>
          <p className="text-sm text-zinc-400 font-medium">
            États financiers annuels conformes aux normes du Système Comptable Financier (SCF) d'Algérie.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleResetAdjustments}
            className="inline-flex items-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-bold transition-all cursor-pointer border border-zinc-700"
            title="Réinitialiser les ajustements d'IBS et réserves"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Réinitialiser
          </button>

          <button
            onClick={runComplianceCheck}
            className="inline-flex items-center gap-2 px-4.5 py-2.5 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-lg shadow-primary/10 transition-all cursor-pointer active:scale-95"
          >
            <CheckSquare className="w-4 h-4" />
            Vérifier conformité SCF
          </button>

          <button
            onClick={() => handleExport('pdf')}
            onMouseEnter={() => preloadExportModules('pdf')}
            className="inline-flex items-center gap-2 px-4.5 py-2.5 bg-zinc-800 border border-zinc-700 text-zinc-100 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md hover:bg-zinc-700 cursor-pointer active:scale-95"
            title="Exporter en PDF"
          >
            <Download className="w-4 h-4 text-primary" />
            PDF
          </button>

          <button
            onClick={() => handleExport('xls')}
            onMouseEnter={() => preloadExportModules('excel')}
            className="inline-flex items-center gap-2 px-4.5 py-2.5 bg-zinc-800 border border-zinc-700 text-zinc-100 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md hover:bg-zinc-700 cursor-pointer active:scale-95"
            title="Exporter en Excel (XLS)"
          >
            <Download className="w-4 h-4 text-primary-400" />
            Excel
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4.5 py-2.5 bg-zinc-800 border border-zinc-700 text-zinc-100 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md hover:bg-zinc-700 cursor-pointer active:scale-95"
            title="Imprimer directement"
          >
            <Printer className="w-4 h-4 text-primary-400" />
            Imprimer
          </button>

          {/* Exercice selector */}
          <div className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2">
            <label className="text-[10px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider">Exercice :</label>
            <select
              value={selectedExercice}
              onChange={(e) => setSelectedExercice(e.target.value)}
              className="bg-transparent border-none p-0 text-xs focus:outline-none font-mono font-bold text-zinc-200 cursor-pointer"
            >
              <option value="2026" className="bg-zinc-900 text-zinc-100">2026 (En cours)</option>
              <option value="2025" className="bg-zinc-900 text-zinc-100">2025 (Clôturé)</option>
              <option value="2024" className="bg-zinc-900 text-zinc-100">2024 (Historique)</option>
            </select>
          </div>

          {/* Balance Status Badge */}
          {isBalanced ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-extrabold rounded-xl text-[10px] uppercase tracking-wider">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Bilan Équilibré (Actif = Passif)
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 border border-rose-500/30 text-rose-400 font-extrabold rounded-xl text-[10px] uppercase tracking-wider">
              <ShieldAlert className="w-3.5 h-3.5" />
              Écart de {balanceDifference.toLocaleString()} DA
            </div>
          )}
        </div>
      </div>

      {/* Sub tabs navigation (G50 Style) */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-zinc-800/60 pb-3.5 print:hidden">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSubTab('TCR')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              subTab === 'TCR'
                ? 'bg-primary text-white font-extrabold shadow-md'
                : 'bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60 hover:bg-zinc-850'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Compte de Résultat (TCR)
          </button>

          <button
            onClick={() => setSubTab('BILAN')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              subTab === 'BILAN'
                ? 'bg-primary text-white font-extrabold shadow-md'
                : 'bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60 hover:bg-zinc-850'
            }`}
          >
            <Calculator className="w-4 h-4" />
            Bilan Comptable (Actif / Passif)
          </button>

          <button
            onClick={() => setSubTab('SIG')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              subTab === 'SIG'
                ? 'bg-primary text-white font-extrabold shadow-md'
                : 'bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60 hover:bg-zinc-850'
            }`}
          >
            <FileText className="w-4 h-4" />
            Soldes de Gestion (SIG)
          </button>

          <button
            onClick={() => setSubTab('RATIOS')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              subTab === 'RATIOS'
                ? 'bg-primary text-white font-extrabold shadow-md'
                : 'bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60 hover:bg-zinc-850'
            }`}
          >
            <Award className="w-4 h-4 text-primary-400" />
            Ratios & Structure SCF
          </button>

          <button
            onClick={() => setSubTab('GUIDE')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              subTab === 'GUIDE'
                ? 'bg-primary text-white font-extrabold shadow-md'
                : 'bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60 hover:bg-zinc-850'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Normes SCF & Notice
          </button>
        </div>

        {/* Quick Result Indicator */}
        <div className="flex items-center gap-2 bg-zinc-950 border border-zinc-850 p-1.5 px-3 rounded-xl">
          <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">Résultat Net :</span>
          <span className={`font-mono font-black text-xs ${dynText}`}>
            {resultatNet > 0 ? `+${resultatNet.toLocaleString()} DA` : `${resultatNet.toLocaleString()} DA`}
          </span>
          <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border ${
            isPositive 
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
              : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
          }`}>
            {isPositive ? 'Bénéfice' : 'Perte'}
          </span>
        </div>
      </div>

      {subTab === 'GUIDE' ? (
        /* Guide & Notice SCF */
        <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-2xl p-6 sm:p-8 space-y-6 shadow-lg">
          <div className="flex items-center gap-3 border-b border-zinc-800 pb-4">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">Guide Méthodologique - Système Comptable Financier (SCF) Algérie</h2>
              <p className="text-xs text-zinc-400">Loi n° 07-11 du 25 novembre 2007 et Décret exécutif n° 08-156 portant application du SCF.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="p-5 bg-zinc-950/40 rounded-2xl border border-zinc-850/60 space-y-3">
              <h3 className="font-extrabold text-sm text-primary uppercase tracking-wider flex items-center gap-2">
                <Scale className="w-4 h-4" /> Principes du Bilan Comptable
              </h3>
              <p className="text-zinc-300 leading-relaxed">
                Le Bilan décrit séparément les éléments de l'<strong>Actif</strong> (emplois économiques et ressources contrôlées par l'entité) et les éléments du <strong>Passif</strong> (ressources financières constituées des capitaux propres et des dettes).
              </p>
              <ul className="list-disc list-inside space-y-1.5 text-zinc-400">
                <li><strong className="text-zinc-200">Actifs non courants :</strong> Immobilisations incorporelles, corporelles et financières (nettes des amortissements).</li>
                <li><strong className="text-zinc-200">Actifs courants :</strong> Stocks (classe 3), créances d'exploitation (411) et trésorerie active (512, 53).</li>
                <li><strong className="text-zinc-200">Capitaux propres :</strong> Capital social (101), réserves (106), report à nouveau et résultat de l'exercice (120/129).</li>
                <li><strong className="text-zinc-200">Passifs :</strong> Dettes d'emprunt (164), fournisseurs (401/404), personnel (421) et dettes fiscales (44X).</li>
              </ul>
            </div>

            <div className="p-5 bg-zinc-950/40 rounded-2xl border border-zinc-850/60 space-y-3">
              <h3 className="font-extrabold text-sm text-primary uppercase tracking-wider flex items-center gap-2">
                <BarChart3 className="w-4 h-4" /> Principes du Compte de Résultat (TCR)
              </h3>
              <p className="text-zinc-300 leading-relaxed">
                Le Tableau des Comptes de Résultats récapitule les <strong>Produits</strong> (classe 7) et les <strong>Charges</strong> (classe 6) de l'exercice, sans compensation, faisant apparaître les soldes intermédiaires de gestion :
              </p>
              <ul className="list-disc list-inside space-y-1.5 text-zinc-400">
                <li><strong className="text-zinc-200">Production de l'exercice :</strong> Ventes (70) + Production stockée/immobilisée (72, 73) + Subventions (74).</li>
                <li><strong className="text-zinc-200">Valeur Ajoutée (VA) :</strong> Production - Consommations de matières et services extérieurs (60, 61, 62).</li>
                <li><strong className="text-zinc-200">Excédent Brut d'Exploitation (EBE) :</strong> VA - Charges de personnel (63) - Impôts et taxes (64).</li>
                <li><strong className="text-zinc-200">Résultat Net :</strong> Résultat avant impôts déduction faite de la charge d'impôt exigible (IBS/IRG).</li>
              </ul>
            </div>
          </div>
        </div>
      ) : (
        /* Main Grid: Parameters Sidebar + Official Financial Document (Exact G50 architecture) */
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 print:block print:w-full print:p-0">
          
          {/* Left Sidebar: Adjustments & Regulation (Hidden on print) */}
          <div className="lg:col-span-1 space-y-4 print:hidden">
            <div className="bg-zinc-900/40 backdrop-blur-md p-5 rounded-2xl border border-zinc-800/80 shadow-md space-y-4">
              <h3 className="font-black text-[#007A3D] dark:text-[#007A3D] text-xs uppercase tracking-wider">
                Ajustements Bilan & Fiscalité
              </h3>
              
              <div className="space-y-3.5 pt-2">
                <div>
                  <label className="block text-[10px] font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">
                    Taux IBS Applicable (%)
                  </label>
                  <select
                    value={customIbsRate}
                    onChange={(e) => setCustomIbsRate(parseFloat(e.target.value))}
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold"
                  >
                    <option value="19" className="text-zinc-900 font-bold">19% (Activités de production de biens)</option>
                    <option value="23" className="text-zinc-900 font-bold">23% (Activités de BTPH & Tourisme)</option>
                    <option value="26" className="text-zinc-900 font-bold">26% (Services & Commerce standard)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">
                    Réserve Légale Annuelle (%)
                  </label>
                  <input
                    type="number"
                    value={tauxReserveLegale}
                    onChange={(e) => setTauxReserveLegale(parseFloat(e.target.value) || 0)}
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono"
                  />
                  <span className="text-[9px] text-zinc-500 mt-1 block">5% obligatoire jusqu'à 10% du capital social</span>
                </div>

                <div className="p-3 bg-zinc-950/60 rounded-xl border border-zinc-850/80 space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-zinc-400 font-sans">Total Actif :</span>
                    <span className="font-bold text-zinc-200">{totalActif.toLocaleString()} DA</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-zinc-400 font-sans">Total Passif :</span>
                    <span className="font-bold text-zinc-200">{totalPassif.toLocaleString()} DA</span>
                  </div>
                  <div className="flex justify-between text-[11px] pt-1.5 border-t border-zinc-800/60">
                    <span className="text-zinc-400 font-sans">Écart équilibre :</span>
                    <span className={`font-black ${isBalanced ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {balanceDifference.toLocaleString()} DA
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-800/60">
                <span className="text-[9px] text-zinc-500 block uppercase font-black tracking-wider">Norme Réglementaire SCF</span>
                <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed font-medium">
                  Les états financiers de synthèse doivent être arrêtés au 31 décembre de chaque année et déposés auprès de l'administration fiscale au plus tard le 30 avril.
                </p>
              </div>
            </div>
          </div>

          {/* Right Area: Document Container (Exact G50 container structure) */}
          <div id="bilan-tcr-clean-container" className="lg:col-span-3 bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-2xl p-6 sm:p-8 space-y-6 relative overflow-hidden shadow-lg print:bg-white print:text-black print:border-none print:shadow-none print:p-0">
            
            {/* Header Official Box (Matching G50 clean header) */}
            <div className="border-b-2 border-zinc-800 pb-5 text-center space-y-1 print:border-zinc-400">
              <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 print:text-black">
                République Algérienne Démocratique et Populaire
              </span>
              <h2 className="text-xs font-black uppercase mt-1 tracking-widest print:text-zinc-900 print:text-[7.5px] text-[#686A6C] dark:text-[#686A6C]">
                Système Comptable Financier (SCF) - États Financiers Annuels
              </h2>
              <div className="text-[10px] font-mono text-zinc-400 print:text-zinc-800 print:text-[7.5px]">
                N° d'identification Fiscale (NIF) : <span className="font-extrabold text-zinc-200 print:text-black">{enterprise.nif || '123456789012345'}</span> | NIS : <span className="font-bold text-zinc-300">{enterprise.nis || '999999999999999'}</span> | AI : <span className="font-bold text-zinc-300">{enterprise.ai || '16032456789'}</span>
              </div>
              <div className="pt-3">
                <span className="inline-block bg-primary text-white font-mono font-black px-4 py-1.5 text-xs rounded-xl uppercase tracking-wider print:bg-primary print:text-white print:border print:border-[#164e8c]">
                  {subTab === 'TCR' ? 'Tableau des Comptes de Résultats (TCR)' : subTab === 'BILAN' ? 'Bilan Comptable Actif / Passif' : subTab === 'SIG' ? 'Soldes Intermédiaires de Gestion (SIG)' : 'Analyse des Ratios Financiers SCF'} - Exercice {selectedExercice}
                </span>
              </div>
            </div>

            {/* Enterprise & Headquarters Details (Matching G50 2-column info cards) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs print:grid-cols-2 print:gap-4">
              <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850/60 space-y-1 print:bg-zinc-50 print:border-[#164e8c]">
                <span className="text-[9px] uppercase tracking-wider font-black text-zinc-500 print:text-zinc-600">Entité Économique</span>
                <div className="font-black text-black text-sm print:text-[7.5px]">{enterprise.nom}</div>
                <div className="text-zinc-400 font-medium print:text-zinc-850">Régime fiscal : {enterprise.regime} | Forme : {enterprise.formeJuridique || 'SARL'}</div>
              </div>
              <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850/60 space-y-1 print:bg-zinc-50 print:border-[#164e8c]">
                <span className="text-[9px] uppercase tracking-wider font-black text-zinc-500 print:text-zinc-600">Siège Social & Activité</span>
                <div className="font-bold text-zinc-350 print:text-zinc-900 print:text-[7.5px]">{[enterprise.adresse, enterprise.commune, enterprise.daira, enterprise.wilaya].filter(Boolean).join(', ') || 'Algérie'}</div>
                <div className="text-[10px] font-mono text-zinc-500 print:text-black">RC: {enterprise.rc || 'Néant'} | Code Activité: {enterprise.codesActivite || 'Néant'}</div>
              </div>
            </div>

            {/* SUBTAB 1: TCR VIEW */}
            {subTab === 'TCR' && (
              <div className="space-y-6">
                {/* Summary Metric Cards (Matching G50 card styling) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 print:hidden">
                  <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850/60">
                    <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">Chiffre d'affaires (HT)</span>
                    <div className="text-xl font-black font-mono mt-1.5 text-zinc-200">{v70?.toLocaleString()} DA</div>
                  </div>
                  <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850/60">
                    <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">Résultat Opérationnel</span>
                    <div className="text-xl font-black font-mono mt-1.5 text-zinc-200">{resultatOperationnel?.toLocaleString()} DA</div>
                  </div>
                  <div className={`${isPositive ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-rose-500/10 border-rose-500/20'} p-4 rounded-2xl border`}>
                    <span className={`text-[10px] font-black uppercase tracking-wider ${dynHeading}`}>Résultat Net ({isPositive ? 'Bénéfice' : 'Perte'})</span>
                    <div className={`text-xl font-black font-mono mt-1.5 ${dynText}`}>
                      {resultatNet?.toLocaleString()} DA
                    </div>
                  </div>
                </div>

                {/* Section Title with accent bar */}
                <div className="space-y-2 print:space-y-0">
                  <h3 className="text-xs font-black text-[#007A3D] dark:text-[#007A3D] uppercase tracking-wider border-s-4 border-primary ps-2.5 print:text-black print:border-[#164e8c]">
                    Compte de Résultat Réglementaire (TCR par Nature)
                  </h3>
                  
                  {/* Table with G50 style */}
                  <div className="overflow-x-auto border border-zinc-800/80 rounded-2xl print:border-[#164e8c]">
                    <table className="w-full min-w-[600px] md:min-w-0 print:min-w-0 text-start text-xs print:text-black print:text-[7.5px]">
                      <thead className="bg-zinc-950/40 font-black uppercase text-zinc-400 text-[9px] tracking-wider border-b border-zinc-800/60 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c]">
                        <tr>
                          <th className="px-4 py-2.5 print:py-0.5 print:px-2">Réf SCF</th>
                          <th className="px-4 py-2.5 print:py-0.5 print:px-2">Libellé des Postes du TCR</th>
                          <th className="px-4 py-2.5 print:py-0.5 print:px-2 text-end">Charges (-)</th>
                          <th className="px-4 py-2.5 print:py-0.5 print:px-2 text-end">Produits (+)</th>
                          <th className="px-4 py-2.5 print:py-0.5 print:px-2 text-end">Solde Net (DA)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/30 font-mono text-xs text-zinc-300 print:divide-zinc-300 print:text-zinc-900 print:text-[7.5px]">
                        
                        {/* Production */}
                        <tr className="bg-zinc-950/20 font-sans font-black text-black print:bg-zinc-50 print:text-[7.5px]">
                          <td className="px-4 py-2 print:py-0.5 print:px-2" colSpan={5}>I. PRODUCTION DE L'EXERCICE</td>
                        </tr>
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-mono text-zinc-400">70</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 font-sans font-medium text-zinc-300 print:text-zinc-800">Ventes et produits assimilés (Chiffre d'affaires)</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-200">{v70?.toLocaleString()}</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-bold text-zinc-200">{v70?.toLocaleString()}</td>
                        </tr>
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-mono text-zinc-400">74</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 font-sans font-medium text-zinc-300 print:text-zinc-800">Subventions d'exploitation reçues</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-200">{v74?.toLocaleString()}</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-bold text-zinc-200">{v74?.toLocaleString()}</td>
                        </tr>
                        <tr className="bg-zinc-950/30 font-sans font-bold text-black print:bg-zinc-100 print:text-[7.5px]">
                          <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-mono">TOTAL I</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2">TOTAL PRODUCTION DE L'EXERCICE</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-mono">{totalProduction?.toLocaleString()}</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-extrabold text-zinc-200 font-mono">{totalProduction?.toLocaleString()}</td>
                        </tr>

                        {/* Consommations */}
                        <tr className="bg-zinc-950/20 font-sans font-black text-black print:bg-zinc-50 print:text-[7.5px]">
                          <td className="px-4 py-2 print:py-0.5 print:px-2" colSpan={5}>II. CONSOMMATION DE L'EXERCICE</td>
                        </tr>
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-mono text-zinc-400">60</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 font-sans font-medium text-zinc-300 print:text-zinc-800">Achats consommés (Marchandises, Matières...)</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-200">{c60?.toLocaleString()}</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-400">({c60?.toLocaleString()})</td>
                        </tr>
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-mono text-zinc-400">61/62</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 font-sans font-medium text-zinc-300 print:text-zinc-800">Services extérieurs & Autres charges externes</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-200">{c61_62?.toLocaleString()}</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-400">({c61_62?.toLocaleString()})</td>
                        </tr>
                        <tr className="bg-zinc-950/30 font-sans font-bold text-black print:bg-zinc-100 print:text-[7.5px]">
                          <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-mono">TOTAL II</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2">TOTAL CONSOMMATION DE L'EXERCICE</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-mono">{totalConsommation?.toLocaleString()}</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-extrabold text-zinc-200 font-mono">({totalConsommation?.toLocaleString()})</td>
                        </tr>

                        {/* Valeur Ajoutée */}
                        <tr className="bg-primary/10 font-sans font-extrabold text-primary print:bg-primary/5 print:text-primary">
                          <td className="px-4 py-2.5 font-mono">III</td>
                          <td className="px-4 py-2.5 uppercase tracking-wider text-xs">VALEUR AJOUTÉE COMPTABLE (I - II)</td>
                          <td className="px-4 py-2.5 text-end font-mono">-</td>
                          <td className="px-4 py-2.5 text-end font-mono">-</td>
                          <td className="px-4 py-2.5 text-end font-mono text-sm font-black">{valeurAjoutee?.toLocaleString()} DA</td>
                        </tr>

                        {/* Charges d'exploitation */}
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-mono text-zinc-400">63</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 font-sans font-medium text-zinc-300 print:text-zinc-800">Charges de personnel (Salaires & CNAS)</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-200">{c63?.toLocaleString()}</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-400">({c63?.toLocaleString()})</td>
                        </tr>
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-mono text-zinc-400">64</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 font-sans font-medium text-zinc-300 print:text-zinc-800">Impôts, taxes et versements assimilés (TAP...)</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-200">{c64?.toLocaleString()}</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-400">({c64?.toLocaleString()})</td>
                        </tr>
                        <tr className="bg-zinc-950/30 font-sans font-bold text-black print:bg-zinc-100 print:text-[7.5px]">
                          <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-mono">IV</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2">EXCÉDENT BRUT D'EXPLOITATION (EBE)</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-extrabold text-zinc-200 font-mono">{ebe?.toLocaleString()} DA</td>
                        </tr>

                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-mono text-zinc-400">75</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 font-sans font-medium text-zinc-300 print:text-zinc-800">Autres produits opérationnels</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-200">{v75?.toLocaleString()}</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-200">{v75?.toLocaleString()}</td>
                        </tr>
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-mono text-zinc-400">65</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 font-sans font-medium text-zinc-300 print:text-zinc-800">Autres charges opérationnelles</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-200">{c65?.toLocaleString()}</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-400">({c65?.toLocaleString()})</td>
                        </tr>
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-mono text-zinc-400">68</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 font-sans font-medium text-zinc-300 print:text-zinc-800">Dotations aux amortissements et provisions (DAP)</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-200">{c68?.toLocaleString()}</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-400">({c68?.toLocaleString()})</td>
                        </tr>
                        <tr className="bg-zinc-950/30 font-sans font-bold text-black print:bg-zinc-100 print:text-[7.5px]">
                          <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-mono">V</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2">RÉSULTAT OPÉRATIONNEL (EBIT)</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-extrabold text-zinc-200 font-mono">{resultatOperationnel?.toLocaleString()} DA</td>
                        </tr>

                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-mono text-zinc-400">76/66</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 font-sans font-medium text-zinc-300 print:text-zinc-800">Résultat financier net (Produits 76 - Charges 66)</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-200">{c66?.toLocaleString()}</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-zinc-200">{v76?.toLocaleString()}</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-bold text-zinc-200">{resultatFinancier?.toLocaleString()}</td>
                        </tr>

                        <tr className="bg-zinc-950/30 font-sans font-bold text-black print:bg-zinc-100 print:text-[7.5px]">
                          <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-mono">VI</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2">RÉSULTAT ORDINAIRE AVANT IMPÔTS</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end font-extrabold text-zinc-200 font-mono">{resultatAvantImpots?.toLocaleString()} DA</td>
                        </tr>

                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2 print:py-0.5 print:px-2 ps-6 font-mono text-zinc-400">69/444</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 font-sans font-medium text-zinc-300 print:text-zinc-800">
                            Impôts sur les bénéfices ({enterprise.regime === 'REEL' && enterprise.typeImpots === 'IRG' ? 'IRG' : `IBS ${customIbsRate}%`})
                          </td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-rose-400 font-bold">{ibsActual?.toLocaleString()}</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end">-</td>
                          <td className="px-4 py-2 print:py-0.5 print:px-2 text-end text-rose-400">({ibsActual?.toLocaleString()})</td>
                        </tr>

                        {/* Grand Total Net Result */}
                        <tr className={`${dynBgResultRow} font-sans font-black uppercase tracking-wider text-[11px]`}>
                          <td className="px-4 py-3 font-mono">VII</td>
                          <td className="px-4 py-3">RÉSULTAT NET DE L'EXERCICE ({isPositive ? 'BÉNÉFICE' : 'PERTE'})</td>
                          <td className="px-4 py-3 text-end font-mono">-</td>
                          <td className="px-4 py-3 text-end font-mono">-</td>
                          <td className="px-4 py-3 text-end font-mono text-base font-black">{resultatNet?.toLocaleString()} DA</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB 2: BILAN VIEW */}
            {subTab === 'BILAN' && (
              <div className="space-y-6">
                {/* Bilan Assets & Liabilities Split Tables */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  
                  {/* ACTIF (Assets) */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-black text-[#007A3D] dark:text-[#007A3D] uppercase tracking-wider border-s-4 border-primary ps-2.5 print:text-black print:border-[#164e8c]">
                      ACTIF DU BILAN (Emplois)
                    </h3>
                    <div className="overflow-x-auto border border-zinc-800/80 rounded-2xl print:border-[#164e8c]">
                      <table className="w-full text-start text-xs print:text-black print:text-[7.5px]">
                        <thead className="bg-zinc-950/40 font-black uppercase text-zinc-400 text-[9px] tracking-wider border-b border-zinc-800/60 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c]">
                          <tr>
                            <th className="px-4 py-2.5">Réf SCF</th>
                            <th className="px-4 py-2.5">Rubriques de l'Actif</th>
                            <th className="px-4 py-2.5 text-end">Montant Net (DA)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800/30 font-mono text-xs text-zinc-300 print:divide-zinc-300 print:text-zinc-900 print:text-[7.5px]">
                          
                          {/* Non Courant */}
                          <tr className="bg-zinc-950/20 font-sans font-black text-black print:bg-zinc-50 print:text-[7.5px]">
                            <td className="px-4 py-2" colSpan={3}>A1. ACTIFS NON COURANTS (Immobilisations)</td>
                          </tr>
                          <tr className="hover:bg-zinc-850/10">
                            <td className="px-4 py-2 ps-6 text-zinc-400">20</td>
                            <td className="px-4 py-2 font-sans font-medium text-zinc-300">Immobilisations incorporelles</td>
                            <td className="px-4 py-2 text-end text-zinc-200">{immoIncorp?.toLocaleString()}</td>
                          </tr>
                          <tr className="hover:bg-zinc-850/10">
                            <td className="px-4 py-2 ps-6 text-zinc-400">21</td>
                            <td className="px-4 py-2 font-sans font-medium text-zinc-300">Immobilisations corporelles (Matériels...)</td>
                            <td className="px-4 py-2 text-end text-zinc-200">{immoCorp?.toLocaleString()}</td>
                          </tr>
                          <tr className="bg-zinc-950/30 font-sans font-bold text-black print:bg-zinc-100 print:text-[7.5px]">
                            <td className="px-4 py-2 ps-6">TOTAL A1</td>
                            <td className="px-4 py-2">TOTAL ACTIF IMMOBILISÉ NET</td>
                            <td className="px-4 py-2 text-end font-extrabold text-zinc-200 font-mono">{totalImmo?.toLocaleString()}</td>
                          </tr>

                          {/* Courant */}
                          <tr className="bg-zinc-950/20 font-sans font-black text-black print:bg-zinc-50 print:text-[7.5px]">
                            <td className="px-4 py-2" colSpan={3}>A2. ACTIFS COURANTS (Circulant)</td>
                          </tr>
                          <tr className="hover:bg-zinc-850/10">
                            <td className="px-4 py-2 ps-6 text-zinc-400">30/31/35</td>
                            <td className="px-4 py-2 font-sans font-medium text-zinc-300">Stocks et encours de production</td>
                            <td className="px-4 py-2 text-end text-zinc-200">{stocks?.toLocaleString()}</td>
                          </tr>
                          <tr className="hover:bg-zinc-850/10">
                            <td className="px-4 py-2 ps-6 text-zinc-400">411</td>
                            <td className="px-4 py-2 font-sans font-medium text-zinc-300">Créances clients et comptes rattachés</td>
                            <td className="px-4 py-2 text-end text-zinc-200">{clients?.toLocaleString()}</td>
                          </tr>
                          <tr className="hover:bg-zinc-850/10">
                            <td className="px-4 py-2 ps-6 text-zinc-400">512/53</td>
                            <td className="px-4 py-2 font-sans font-medium text-zinc-300">Disponibilités (Banque & Caisse)</td>
                            <td className="px-4 py-2 text-end text-zinc-200 font-bold">{totalDispo?.toLocaleString()}</td>
                          </tr>
                          <tr className="bg-zinc-950/30 font-sans font-bold text-black print:bg-zinc-100 print:text-[7.5px]">
                            <td className="px-4 py-2 ps-6">TOTAL A2</td>
                            <td className="px-4 py-2">TOTAL ACTIF CIRCULANT</td>
                            <td className="px-4 py-2 text-end font-extrabold text-zinc-200 font-mono">{totalActifCirculant?.toLocaleString()}</td>
                          </tr>

                          {/* Total General Actif */}
                          <tr className="bg-primary/10 font-sans font-extrabold text-primary print:bg-primary/5 print:text-primary">
                            <td className="px-4 py-3 font-mono">TA</td>
                            <td className="px-4 py-3 uppercase tracking-wider text-xs">TOTAL GÉNÉRAL DE L'ACTIF</td>
                            <td className="px-4 py-3 text-end font-mono text-sm font-black">{totalActif?.toLocaleString()} DA</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* PASSIF (Equity & Liabilities) */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-black text-[#007A3D] dark:text-[#007A3D] uppercase tracking-wider border-s-4 border-primary ps-2.5 print:text-black print:border-[#164e8c]">
                      PASSIF DU BILAN (Ressources)
                    </h3>
                    <div className="overflow-x-auto border border-zinc-800/80 rounded-2xl print:border-[#164e8c]">
                      <table className="w-full text-start text-xs print:text-black print:text-[7.5px]">
                        <thead className="bg-zinc-950/40 font-black uppercase text-zinc-400 text-[9px] tracking-wider border-b border-zinc-800/60 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c]">
                          <tr>
                            <th className="px-4 py-2.5">Réf SCF</th>
                            <th className="px-4 py-2.5">Capitaux Propres & Dettes</th>
                            <th className="px-4 py-2.5 text-end">Montant Net (DA)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800/30 font-mono text-xs text-zinc-300 print:divide-zinc-300 print:text-zinc-900 print:text-[7.5px]">
                          
                          {/* Equity */}
                          <tr className="bg-zinc-950/20 font-sans font-black text-black print:bg-zinc-50 print:text-[7.5px]">
                            <td className="px-4 py-2" colSpan={3}>P1. CAPITAUX PROPRES</td>
                          </tr>
                          <tr className="hover:bg-zinc-850/10">
                            <td className="px-4 py-2 ps-6 text-zinc-400">101</td>
                            <td className="px-4 py-2 font-sans font-medium text-zinc-300">Capital social émis ou individuel</td>
                            <td className="px-4 py-2 text-end text-zinc-200">{capital?.toLocaleString()}</td>
                          </tr>
                          <tr className="hover:bg-zinc-850/10">
                            <td className="px-4 py-2 ps-6 text-zinc-400">106</td>
                            <td className="px-4 py-2 font-sans font-medium text-zinc-300">Réserves légales et statutaires</td>
                            <td className="px-4 py-2 text-end text-zinc-200">{reserves?.toLocaleString()}</td>
                          </tr>
                          <tr className={`hover:bg-zinc-850/10 ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                            <td className="px-4 py-2 ps-6 font-bold">120/129</td>
                            <td className="px-4 py-2 font-sans font-bold">Résultat de l'exercice ({isPositive ? 'Bénéfice' : 'Perte'})</td>
                            <td className="px-4 py-2 text-end font-bold font-mono">{equityResult?.toLocaleString()}</td>
                          </tr>
                          <tr className="bg-zinc-950/30 font-sans font-bold text-black print:bg-zinc-100 print:text-[7.5px]">
                            <td className="px-4 py-2 ps-6">TOTAL P1</td>
                            <td className="px-4 py-2">TOTAL CAPITAUX PROPRES</td>
                            <td className="px-4 py-2 text-end font-extrabold text-zinc-200 font-mono">{totalCapitauxPropres?.toLocaleString()}</td>
                          </tr>

                          {/* Dettes */}
                          <tr className="bg-zinc-950/20 font-sans font-black text-black print:bg-zinc-50 print:text-[7.5px]">
                            <td className="px-4 py-2" colSpan={3}>P2. PASSIFS COURANTS & NON COURANTS</td>
                          </tr>
                          <tr className="hover:bg-zinc-850/10">
                            <td className="px-4 py-2 ps-6 text-zinc-400">164</td>
                            <td className="px-4 py-2 font-sans font-medium text-zinc-300">Emprunts et dettes financières LT</td>
                            <td className="px-4 py-2 text-end text-zinc-200">{emprunts?.toLocaleString()}</td>
                          </tr>
                          <tr className="hover:bg-zinc-850/10">
                            <td className="px-4 py-2 ps-6 text-zinc-400">401/404</td>
                            <td className="px-4 py-2 font-sans font-medium text-zinc-300">Fournisseurs et comptes rattachés</td>
                            <td className="px-4 py-2 text-end text-zinc-200">{fournisseurs?.toLocaleString()}</td>
                          </tr>
                          <tr className="hover:bg-zinc-850/10">
                            <td className="px-4 py-2 ps-6 text-zinc-400">421</td>
                            <td className="px-4 py-2 font-sans font-medium text-zinc-300">Dettes envers le personnel (Salaires)</td>
                            <td className="px-4 py-2 text-end text-zinc-200">{personnelSalaires?.toLocaleString()}</td>
                          </tr>
                          <tr className="hover:bg-zinc-850/10">
                            <td className="px-4 py-2 ps-6 text-zinc-400">44X</td>
                            <td className="px-4 py-2 font-sans font-medium text-zinc-300">État, impôts et taxes (TVA, IBS...)</td>
                            <td className="px-4 py-2 text-end text-zinc-200">{etatTaxes?.toLocaleString()}</td>
                          </tr>
                          <tr className="bg-zinc-950/30 font-sans font-bold text-black print:bg-zinc-100 print:text-[7.5px]">
                            <td className="px-4 py-2 ps-6">TOTAL P2</td>
                            <td className="px-4 py-2">TOTAL DES DETTES</td>
                            <td className="px-4 py-2 text-end font-extrabold text-zinc-200 font-mono">{totalDettes?.toLocaleString()}</td>
                          </tr>

                          {/* Total General Passif */}
                          <tr className="bg-primary/10 font-sans font-extrabold text-primary print:bg-primary/5 print:text-primary">
                            <td className="px-4 py-3 font-mono">TP</td>
                            <td className="px-4 py-3 uppercase tracking-wider text-xs">TOTAL GÉNÉRAL DU PASSIF</td>
                            <td className="px-4 py-3 text-end font-mono text-sm font-black">{totalPassif?.toLocaleString()} DA</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB 3: SIG VIEW (Soldes Intermédiaires de Gestion) */}
            {subTab === 'SIG' && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <h3 className="text-xs font-black text-[#007A3D] dark:text-[#007A3D] uppercase tracking-wider border-s-4 border-primary ps-2.5 print:text-black print:border-[#164e8c]">
                    Tableau des Soldes Intermédiaires de Gestion (SIG)
                  </h3>
                  <div className="overflow-x-auto border border-zinc-800/80 rounded-2xl print:border-[#164e8c]">
                    <table className="w-full text-start text-xs print:text-black print:text-[7.5px]">
                      <thead className="bg-zinc-950/40 font-black uppercase text-zinc-400 text-[9px] tracking-wider border-b border-zinc-800/60 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c]">
                        <tr>
                          <th className="px-4 py-2.5">Solde de Gestion</th>
                          <th className="px-4 py-2.5">Mode de Calcul SCF</th>
                          <th className="px-4 py-2.5 text-end">Montant (DA)</th>
                          <th className="px-4 py-2.5 text-end">% du Chiffre d'Affaires</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/30 font-mono text-xs text-zinc-300 print:divide-zinc-300 print:text-zinc-900 print:text-[7.5px]">
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2.5 font-sans font-bold text-zinc-200">1. Production de l'exercice</td>
                          <td className="px-4 py-2.5 font-sans text-zinc-400">Ventes (70) + Subventions (74)</td>
                          <td className="px-4 py-2.5 text-end font-bold text-zinc-200">{totalProduction?.toLocaleString()}</td>
                          <td className="px-4 py-2.5 text-end text-zinc-400">{v70 > 0 ? ((totalProduction / v70) * 100).toFixed(1) : 0}%</td>
                        </tr>
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2.5 font-sans font-bold text-zinc-200">2. Consommation de l'exercice</td>
                          <td className="px-4 py-2.5 font-sans text-zinc-400">Achats consommés (60) + Services externes (61/62)</td>
                          <td className="px-4 py-2.5 text-end font-bold text-zinc-200">({totalConsommation?.toLocaleString()})</td>
                          <td className="px-4 py-2.5 text-end text-zinc-400">{v70 > 0 ? ((totalConsommation / v70) * 100).toFixed(1) : 0}%</td>
                        </tr>
                        <tr className="bg-primary/5 font-sans font-bold text-primary">
                          <td className="px-4 py-2.5">3. Valeur Ajoutée (VA)</td>
                          <td className="px-4 py-2.5 text-zinc-300">Production - Consommations</td>
                          <td className="px-4 py-2.5 text-end font-mono font-black">{valeurAjoutee?.toLocaleString()} DA</td>
                          <td className="px-4 py-2.5 text-end font-mono">{v70 > 0 ? ((valeurAjoutee / v70) * 100).toFixed(1) : 0}%</td>
                        </tr>
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2.5 font-sans font-bold text-zinc-200">4. Excédent Brut d'Exploitation (EBE)</td>
                          <td className="px-4 py-2.5 font-sans text-zinc-400">VA - Salaires (63) - Impôts (64)</td>
                          <td className="px-4 py-2.5 text-end font-bold text-zinc-200">{ebe?.toLocaleString()}</td>
                          <td className="px-4 py-2.5 text-end text-zinc-400">{v70 > 0 ? ((ebe / v70) * 100).toFixed(1) : 0}%</td>
                        </tr>
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2.5 font-sans font-bold text-zinc-200">5. Résultat Opérationnel (EBIT)</td>
                          <td className="px-4 py-2.5 font-sans text-zinc-400">EBE + Autres prod (75) - Autres charges (65) - DAP (68)</td>
                          <td className="px-4 py-2.5 text-end font-bold text-zinc-200">{resultatOperationnel?.toLocaleString()}</td>
                          <td className="px-4 py-2.5 text-end text-zinc-400">{v70 > 0 ? ((resultatOperationnel / v70) * 100).toFixed(1) : 0}%</td>
                        </tr>
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2.5 font-sans font-bold text-zinc-200">6. Résultat Financier Net</td>
                          <td className="px-4 py-2.5 font-sans text-zinc-400">Produits financiers (76) - Charges financières (66)</td>
                          <td className="px-4 py-2.5 text-end font-bold text-zinc-200">{resultatFinancier?.toLocaleString()}</td>
                          <td className="px-4 py-2.5 text-end text-zinc-400">-</td>
                        </tr>
                        <tr className={`${dynBgResultRow} font-sans font-black`}>
                          <td className="px-4 py-3">7. Résultat Net de l'Exercice</td>
                          <td className="px-4 py-3">Résultat avant impôts - IBS / IRG</td>
                          <td className="px-4 py-3 text-end font-mono text-base font-black">{resultatNet?.toLocaleString()} DA</td>
                          <td className="px-4 py-3 text-end font-mono font-bold">{margeNette.toFixed(1)}%</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB 4: RATIOS VIEW */}
            {subTab === 'RATIOS' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850/60 space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">Fonds de Roulement (FDR)</span>
                    <div className="text-xl font-black font-mono mt-1 text-zinc-200">{fdr?.toLocaleString()} DA</div>
                    <span className="text-[10px] text-zinc-400 block font-medium">Capitaux permanents - Actifs immobilisés</span>
                  </div>

                  <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850/60 space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">Besoin en Fonds de Roulement (BFR)</span>
                    <div className="text-xl font-black font-mono mt-1 text-zinc-200">{bfr?.toLocaleString()} DA</div>
                    <span className="text-[10px] text-zinc-400 block font-medium">Actifs d'exploitation - Dettes d'exploitation</span>
                  </div>

                  <div className={`${tresorerieNette >= 0 ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-rose-500/10 border-rose-500/20'} p-4 rounded-2xl border space-y-1`}>
                    <span className={`text-[10px] font-black uppercase tracking-wider ${tresorerieNette >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>Trésorerie Nette (TN)</span>
                    <div className={`text-xl font-black font-mono mt-1 ${tresorerieNette >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{tresorerieNette?.toLocaleString()} DA</div>
                    <span className="text-[10px] opacity-80 block font-medium">FDR - BFR (ou Trésorerie Actif - Passif)</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-black text-[#007A3D] dark:text-[#007A3D] uppercase tracking-wider border-s-4 border-primary ps-2.5 print:text-black print:border-[#164e8c]">
                    Indicateurs Clés de Performance Financière
                  </h3>
                  <div className="overflow-x-auto border border-zinc-800/80 rounded-2xl print:border-[#164e8c]">
                    <table className="w-full text-start text-xs print:text-black print:text-[7.5px]">
                      <thead className="bg-zinc-950/40 font-black uppercase text-zinc-400 text-[9px] tracking-wider border-b border-zinc-800/60 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c]">
                        <tr>
                          <th className="px-4 py-2.5">Ratio SCF</th>
                          <th className="px-4 py-2.5">Formule Mathématique</th>
                          <th className="px-4 py-2.5 text-end">Valeur Obtenue</th>
                          <th className="px-4 py-2.5 text-end">Diagnostic SCF</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/30 font-mono text-xs text-zinc-300 print:divide-zinc-300 print:text-zinc-900 print:text-[7.5px]">
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2.5 font-sans font-bold text-zinc-200">Liquidité Générale</td>
                          <td className="px-4 py-2.5 font-sans text-zinc-400">Actifs Courants / Dettes Courantes</td>
                          <td className="px-4 py-2.5 text-end font-bold text-zinc-200">{ratioLiquiditeGenerale.toFixed(2)}</td>
                          <td className="px-4 py-2.5 text-end font-sans">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${ratioLiquiditeGenerale >= 1 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                              {ratioLiquiditeGenerale >= 1 ? 'Solvabilité CT Validée (> 1)' : 'Risque d\'illiquidité (< 1)'}
                            </span>
                          </td>
                        </tr>
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2.5 font-sans font-bold text-zinc-200">Autonomie Financière</td>
                          <td className="px-4 py-2.5 font-sans text-zinc-400">Capitaux Propres / Total Bilan</td>
                          <td className="px-4 py-2.5 text-end font-bold text-zinc-200">{ratioSolvabilite.toFixed(1)}%</td>
                          <td className="px-4 py-2.5 text-end font-sans">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${ratioSolvabilite >= 25 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
                              {ratioSolvabilite >= 25 ? 'Excellente (> 25%)' : 'Dépendance aux dettes'}
                            </span>
                          </td>
                        </tr>
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2.5 font-sans font-bold text-zinc-200">Rentabilité des Capitaux (ROE)</td>
                          <td className="px-4 py-2.5 font-sans text-zinc-400">Résultat Net / Capitaux Propres</td>
                          <td className="px-4 py-2.5 text-end font-bold text-zinc-200">{rentabiliteFinanciereROE.toFixed(1)}%</td>
                          <td className="px-4 py-2.5 text-end font-sans text-zinc-400">Rendement pour les associés</td>
                        </tr>
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2.5 font-sans font-bold text-zinc-200">Rentabilité Économique (ROA)</td>
                          <td className="px-4 py-2.5 font-sans text-zinc-400">Résultat Opérationnel / Total Actif</td>
                          <td className="px-4 py-2.5 text-end font-bold text-zinc-200">{rentabiliteEconomiqueROA.toFixed(1)}%</td>
                          <td className="px-4 py-2.5 text-end font-sans text-zinc-400">Efficacité de l'outil de production</td>
                        </tr>
                        <tr className="hover:bg-zinc-850/10">
                          <td className="px-4 py-2.5 font-sans font-bold text-zinc-200">Taux de Marge Nette</td>
                          <td className="px-4 py-2.5 font-sans text-zinc-400">Résultat Net / Chiffre d'Affaires</td>
                          <td className="px-4 py-2.5 text-end font-bold text-zinc-200">{margeNette.toFixed(1)}%</td>
                          <td className="px-4 py-2.5 text-end font-sans text-zinc-400">Bénéfice généré par 100 DA de CA</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Certifications & Recette Impots Signatures (Matching G50 official footer box) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 text-xs">
              <div className="p-4 bg-zinc-950/40 rounded-2xl border border-zinc-850/60 text-left space-y-4 print:bg-transparent print:border-[#164e8c] print:text-black print:text-[7.5px]">
                <div className="font-extrabold text-black border-b border-zinc-800 pb-2 print:border-[#164e8c]">
                  Attestation de l'Entreprise (شهادة المؤسسة)
                </div>
                <p className="italic text-zinc-400 leading-relaxed print:text-black">
                  "Certifié sincère et véritable, arrêté aux montants figurant dans les états financiers du SCF."
                </p>
                <p className="text-zinc-300 print:text-zinc-800 font-medium">
                  Déclaration de conformité aux écritures comptables et pièces justificatives de l'exercice.
                </p>
                <div className="pt-2 text-[11px] text-zinc-400 print:text-zinc-900 space-y-1">
                  <div>À <span className="font-bold text-black print:text-[7.5px]">{enterprise.wilaya || 'Alger'}</span>, le <span className="font-bold text-black print:text-[7.5px]">{new Date().toLocaleDateString('fr-FR')}</span></div>
                  <div className="font-bold uppercase pt-1">Le Gérant / Représentant Légal</div>
                  <div className="h-16 flex items-end justify-start">
                    <span className="text-[10px] text-zinc-600 uppercase tracking-widest border border-dashed border-zinc-800 px-4 py-2 print:py-0.5 print:px-2 rounded-lg print:border-zinc-400 print:text-zinc-400">Cachet & Signature</span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-zinc-950/40 rounded-2xl border border-zinc-850/60 text-left space-y-4 print:bg-transparent print:border-[#164e8c] print:text-black print:text-[7.5px]">
                <div className="font-extrabold text-black border-b border-zinc-800 pb-2 print:border-[#164e8c]">
                  Visa de l'Expert Comptable / Commissaire aux Comptes
                </div>
                <div className="space-y-1.5 font-medium text-zinc-400 print:text-zinc-800 leading-relaxed text-[11px]">
                  <div>États financiers arrêtés conformément aux normes SCF en vigueur en Algérie.</div>
                  <div>Attestation de régularité et sincérité N° : ....................................................</div>
                  <div>Ordre National des Experts Comptables (ONEC) : .................................</div>
                </div>
                <div className="pt-2 text-[11px] text-zinc-400 print:text-zinc-900 space-y-1">
                  <div>L'Expert Comptable / CAC</div>
                  <div className="font-bold uppercase">Signature & Visa de certification</div>
                  <div className="h-16 flex items-end justify-start">
                    <span className="text-[10px] text-zinc-600 uppercase tracking-widest border border-dashed border-zinc-800 px-4 py-2 print:py-0.5 print:px-2 rounded-lg print:border-zinc-400 print:text-zinc-400">Griffe & Visa</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer legal note (Matching G50 footer) */}
            <div className="pt-6 border-t border-zinc-800 text-center text-[10px] text-zinc-500 font-sans font-semibold print:border-[#164e8c] print:text-zinc-800 print:text-[7.5px]">
              États financiers conformes à la Loi n° 07-11 portant Système Comptable Financier (SCF) en Algérie | Date d'arrêté : {new Date().toLocaleDateString('fr-FR')}
            </div>
          </div>
        </div>
      )}

      {/* Compliance Audit Modal (Exact G50 compliance modal design) */}
      {showComplianceModal && (
        <div className="p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-zinc-900 rounded-2xl shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 border border-zinc-800/80 max-w-2xl w-full overflow-hidden animate-scale-in">
            <div className="p-6 border-b border-zinc-800/60 bg-zinc-950/20 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-primary" />
                <h3 className="text-sm font-black text-[#007A3D] dark:text-[#007A3D] uppercase tracking-wider">
                  Audit de Conformité SCF (Bilan & TCR)
                </h3>
              </div>
              <button
                onClick={() => setShowComplianceModal(false)}
                className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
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
                      <h4 className="font-extrabold text-inherit text-xs">{r.title}</h4>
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
    </div>
  );
}
