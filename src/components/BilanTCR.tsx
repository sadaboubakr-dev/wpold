/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Ecriture, Compte, EnterpriseInfo } from '../types';
import { Calculator, ShieldAlert, CheckCircle2, Award, Calendar, FileText, BarChart3, TrendingUp, Download } from 'lucide-react';
import { exportToPDF, exportToXLS, exportToCSV } from '../utils/exportUtils';

interface BilanTCRProps {
  ecritures: Ecriture[];
  comptes: Compte[];
  enterprise: EnterpriseInfo;
}

export default function BilanTCR({ ecritures, comptes, enterprise }: BilanTCRProps) {
  const [activeTab, setActiveTab] = useState<'TCR' | 'BILAN'>('TCR');

  // Memoized calculations to run in O(N) once rather than 25+ O(N^2) scans on every render
  const computedValues = React.useMemo(() => {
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
    const v74 = -getPrefBal('74').net; // Subventions
    const v75 = -getPrefBal('75').net; // Autres produits opérationnels
    const totalProduction = v70 + v74;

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

    const computedIbs = resultatAvantImpots > 0 
      ? (enterprise.regime === 'REEL' ? Math.round(resultatAvantImpots * 0.19) : Math.round(resultatAvantImpots * (enterprise.ifuRate / 100))) 
      : 0;
    
    const ibsActual = Math.abs(getBal('444')) || computedIbs;
    const resultatNet = resultatAvantImpots - ibsActual;

    // --- Bilan Calculations ---
    const immoIncorp = getPrefBal('20').net;
    const immoCorp = getPrefBal('21').net;
    const totalImmo = immoIncorp + immoCorp;

    const stocks = getPrefBal('3').net;
    const clients = getBal('411');
    
    const banque = getBal('512');
    const caisse = getBal('53');
    const totalDispo = banque + caisse;

    const totalActif = totalImmo + stocks + clients + totalDispo;

    const capital = Math.abs(getBal('101'));
    const reserves = Math.abs(getBal('106'));
    const equityResult = resultatNet; 
    const totalCapitauxPropres = capital + reserves + equityResult;

    const emprunts = Math.abs(getBal('164'));
    const fournisseurs = Math.abs(getBal('401')) + Math.abs(getBal('404'));
    const personnelSalaires = Math.abs(getBal('421'));
    const etatTaxes = Math.abs(getBal('44X')) + Math.abs(getBal('4457')) + Math.abs(getBal('44566')) + Math.abs(getBal('447'));

    const totalPassif = totalCapitauxPropres + emprunts + fournisseurs + personnelSalaires + etatTaxes;
    const balanceDifference = Math.abs(totalActif - totalPassif);

    return {
      v70, v74, v75, totalProduction,
      c60, c61_62, totalConsommation, valeurAjoutee,
      c63, c64, ebe,
      c65, c68, resultatOperationnel,
      v76, c66, resultatFinancier,
      resultatAvantImpots, ibsActual, resultatNet,
      immoIncorp, immoCorp, totalImmo,
      stocks, clients, totalDispo, totalActif,
      capital, reserves, equityResult, totalCapitauxPropres,
      emprunts, fournisseurs, personnelSalaires, etatTaxes,
      totalPassif, balanceDifference
    };
  }, [ecritures, enterprise]);

  const {
    v70, v74, v75, totalProduction,
    c60, c61_62, totalConsommation, valeurAjoutee,
    c63, c64, ebe,
    c65, c68, resultatOperationnel,
    v76, c66, resultatFinancier,
    resultatAvantImpots, ibsActual, resultatNet,
    immoIncorp, immoCorp, totalImmo,
    stocks, clients, totalDispo, totalActif,
    capital, reserves, equityResult, totalCapitauxPropres,
    emprunts, fournisseurs, personnelSalaires, etatTaxes,
    totalPassif, balanceDifference
  } = computedValues;

  const handleExport = (format: 'pdf' | 'xls' | 'csv') => {
    let title = '';
    let columns: string[] = [];
    let data: any[][] = [];

    if (activeTab === 'TCR') {
      title = `Compte de Résultat (TCR) - ${enterprise.nom}`;
      columns = ['Rubrique', 'Libellé', 'Charges (-)', 'Produits (+)', 'Solde Net'];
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
        ['IV', 'EXCÉDENT BRUT D\'EXPLOITATION', '-', '-', ebe],
        ['V', 'RÉSULTAT OPÉRATIONNEL', '-', '-', resultatOperationnel],
        ['VI', 'RÉSULTAT FINANCIER', c66, v76, resultatFinancier],
        ['VII', 'RÉSULTAT AVANT IMPÔTS', '-', '-', resultatAvantImpots],
        ['69', 'Impôts sur les bénéfices (IBS)', ibsActual, '-', -ibsActual],
        ['VIII', 'RÉSULTAT NET DE L\'EXERCICE', '-', '-', resultatNet],
      ];
    } else {
      title = `Bilan - ${enterprise.nom}`;
      columns = ['Type', 'Rubrique', 'Libellé', 'Montant Net'];
      data = [
        ['ACTIF', '20', 'Immobilisations incorporelles', immoIncorp],
        ['ACTIF', '21', 'Immobilisations corporelles', immoCorp],
        ['ACTIF', '', 'TOTAL ACTIF IMMOBILISÉ', totalImmo],
        ['ACTIF', '3', 'Stocks et encours', stocks],
        ['ACTIF', '411', 'Clients et comptes rattachés', clients],
        ['ACTIF', '512/53', 'Trésorerie (Banque & Caisse)', totalDispo],
        ['ACTIF', '', 'TOTAL ACTIF CIRCULANT', stocks + clients + totalDispo],
        ['ACTIF', '', 'TOTAL ACTIF', totalActif],
        ['PASSIF', '101', 'Capital émis', capital],
        ['PASSIF', '106', 'Réserves', reserves],
        ['PASSIF', '120/129', 'Résultat de l\'exercice', equityResult],
        ['PASSIF', '', 'TOTAL CAPITAUX PROPRES', totalCapitauxPropres],
        ['PASSIF', '164', 'Emprunts', emprunts],
        ['PASSIF', '401/404', 'Fournisseurs', fournisseurs],
        ['PASSIF', '421', 'Personnel - Rémunérations dues', personnelSalaires],
        ['PASSIF', '44X', 'État - Impôts et taxes', etatTaxes],
        ['PASSIF', '', 'TOTAL PASSIF CIRCULANT', emprunts + fournisseurs + personnelSalaires + etatTaxes],
        ['PASSIF', '', 'TOTAL PASSIF', totalPassif],
      ];
    }

    const filename = `${activeTab === 'TCR' ? 'TCR' : 'Bilan'}_${enterprise.nom.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}`;
    
    if (format === 'pdf') exportToPDF(title, columns, data, filename);
    if (format === 'xls') exportToXLS(title, columns, data, filename);
    if (format === 'csv') exportToCSV(columns, data, filename);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-black dark:text-black tracking-tight flex items-center gap-2">
            <TrendingUp className="w-7 h-7 text-primary" />
            Bilan & TCR (Système SCF)
          </h1>
          <p className="text-sm text-zinc-400 font-medium">
            Consultez les états financiers réglementaires algériens générés en temps réel d'après le journal des écritures.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => handleExport('csv')} className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold rounded-lg border border-zinc-700 transition-all flex items-center gap-1.5 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button onClick={() => handleExport('xls')} className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold rounded-lg border border-zinc-700 transition-all flex items-center gap-1.5 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> XLS
          </button>
          <button onClick={() => handleExport('pdf')} className="px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold rounded-lg border border-primary/20 transition-all flex items-center gap-1.5 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> PDF
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-800/80">
        <button
          onClick={() => setActiveTab('TCR')}
          className={`px-5 py-3 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'TCR'
              ? 'border-primary text-primary'
              : 'border-transparent text-zinc-450 hover:text-zinc-200'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Compte de Résultat (TCR)
        </button>
        <button
          onClick={() => setActiveTab('BILAN')}
          className={`px-5 py-3 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'BILAN'
              ? 'border-primary text-primary'
              : 'border-transparent text-zinc-450 hover:text-zinc-200'
          }`}
        >
          <Calculator className="w-4 h-4" />
          Bilan d'Ouverture / Clôture
        </button>
      </div>

      {activeTab === 'TCR' ? (
        <div className="space-y-6">
          {/* TCR Summary Banner */}
          <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 p-5 rounded-2xl grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850/60">
              <span className="text-[10px] font-black uppercase text-zinc-600 dark:text-zinc-400 tracking-wider">Chiffre d'affaires (HT)</span>
              <div className="text-xl font-black font-mono text-zinc-100 mt-1.5">{v70?.toLocaleString()} DA</div>
            </div>
            <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850/60">
              <span className="text-[10px] font-black uppercase text-zinc-600 dark:text-zinc-400 tracking-wider">Résultat Opérationnel</span>
              <div className="text-xl font-black font-mono text-zinc-100 mt-1.5">{resultatOperationnel?.toLocaleString()} DA</div>
            </div>
            <div className="bg-primary/5 p-4 rounded-2xl border border-primary/10">
              <span className="text-[10px] font-black uppercase text-primary tracking-wider">Bénéfice / Perte Net(te)</span>
              <div className={`text-xl font-black font-mono mt-1.5 ${resultatNet >= 0 ? 'text-success' : 'text-danger'}`}>
                {resultatNet?.toLocaleString()} DA
              </div>
            </div>
          </div>

          {/* TCR Table */}
          <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-md overflow-hidden">
            <table className="w-full text-start text-xs text-zinc-350">
              <thead className="bg-zinc-950/40 text-[10px] font-black uppercase text-zinc-400 border-b border-zinc-800/60 tracking-wider">
                <tr>
                  <th className="px-6 py-4">Rubrique SCF</th>
                  <th className="px-6 py-4">Libellé des Postes du TCR</th>
                  <th className="px-6 py-4 text-end">Charges (-)</th>
                  <th className="px-6 py-4 text-end">Produits (+)</th>
                  <th className="px-6 py-4 text-end">Solde Net (DA)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/30">
                <tr className="hover:bg-zinc-800/20 transition-all">
                  <td className="px-6 py-3 font-mono text-zinc-100">70</td>
                  <td className="px-6 py-3 font-medium text-zinc-100">Ventes et produits assimilés (Chiffre d'affaires)</td>
                  <td className="px-6 py-3 text-end font-mono">-</td>
                  <td className="px-6 py-3 text-end font-mono text-zinc-100">{v70?.toLocaleString()}</td>
                  <td className="px-6 py-3 text-end font-mono text-zinc-100">{v70?.toLocaleString()}</td>
                </tr>

                <tr className="hover:bg-zinc-800/20 transition-all">
                  <td className="px-6 py-3 font-mono text-zinc-100">74</td>
                  <td className="px-6 py-3 font-medium text-zinc-100">Subventions d'exploitation reçues</td>
                  <td className="px-6 py-3 text-end font-mono">-</td>
                  <td className="px-6 py-3 text-end font-mono text-zinc-100">{v74?.toLocaleString()}</td>
                  <td className="px-6 py-3 text-end font-mono text-zinc-100">{v74?.toLocaleString()}</td>
                </tr>

                <tr className="bg-zinc-950/40 font-bold text-zinc-100">
                  <td className="px-6 py-3.5 font-mono">I</td>
                  <td className="px-6 py-3.5 uppercase text-[10px] tracking-wider text-zinc-100">PRODUCTION DE L'EXERCICE</td>
                  <td className="px-6 py-3.5 text-end font-mono">-</td>
                  <td className="px-6 py-3.5 text-end font-mono text-zinc-100">{totalProduction?.toLocaleString()}</td>
                  <td className="px-6 py-3.5 text-end font-mono text-zinc-100">{totalProduction?.toLocaleString()}</td>
                </tr>

                <tr className="hover:bg-zinc-800/20 transition-all">
                  <td className="px-6 py-3 font-mono text-zinc-100">60</td>
                  <td className="px-6 py-3 font-medium text-zinc-100">Achats consommés (Marchandises, Matières...)</td>
                  <td className="px-6 py-3 text-end font-mono text-zinc-100">{c60?.toLocaleString()}</td>
                  <td className="px-6 py-3 text-end font-mono">-</td>
                  <td className="px-6 py-3 text-end font-mono">({c60?.toLocaleString()})</td>
                </tr>

                <tr className="hover:bg-zinc-800/20 transition-all">
                  <td className="px-6 py-3 font-mono text-zinc-100">61 / 62</td>
                  <td className="px-6 py-3 font-medium text-zinc-100">Services extérieurs & Autres services extérieurs</td>
                  <td className="px-6 py-3 text-end font-mono text-zinc-100">{c61_62?.toLocaleString()}</td>
                  <td className="px-6 py-3 text-end font-mono">-</td>
                  <td className="px-6 py-3 text-end font-mono">({c61_62?.toLocaleString()})</td>
                </tr>

                <tr className="bg-zinc-950/40 font-bold text-zinc-100">
                  <td className="px-6 py-3.5 font-mono">II</td>
                  <td className="px-6 py-3.5 uppercase text-[10px] tracking-wider text-zinc-100">CONSOMMATION DE L'EXERCICE</td>
                  <td className="px-6 py-3.5 text-end font-mono text-zinc-100">{totalConsommation?.toLocaleString()}</td>
                  <td className="px-6 py-3.5 text-end font-mono">-</td>
                  <td className="px-6 py-3.5 text-end font-mono text-zinc-100">({totalConsommation?.toLocaleString()})</td>
                </tr>

                <tr className="bg-primary/10 font-bold text-primary">
                  <td className="px-6 py-3.5 font-mono">III</td>
                  <td className="px-6 py-3.5 uppercase text-[10px] tracking-wider">VALEUR AJOUTÉE COMPTABLE (I - II)</td>
                  <td className="px-6 py-3.5 text-end font-mono">-</td>
                  <td className="px-6 py-3.5 text-end font-mono">-</td>
                  <td className="px-6 py-3.5 text-end font-mono text-primary text-xs">{valeurAjoutee?.toLocaleString()}</td>
                </tr>

                <tr className="hover:bg-zinc-800/20 transition-all">
                  <td className="px-6 py-3 font-mono text-zinc-100">63</td>
                  <td className="px-6 py-3 font-medium text-zinc-100">Charges de personnel (Salaires & Cotisations)</td>
                  <td className="px-6 py-3 text-end font-mono text-zinc-100">{c63?.toLocaleString()}</td>
                  <td className="px-6 py-3 text-end font-mono">-</td>
                  <td className="px-6 py-3 text-end font-mono">({c63?.toLocaleString()})</td>
                </tr>

                <tr className="hover:bg-zinc-800/20 transition-all">
                  <td className="px-6 py-3 font-mono text-zinc-100">64</td>
                  <td className="px-6 py-3 font-medium text-zinc-100">Impôts, taxes et versements assimilés (TAP...)</td>
                  <td className="px-6 py-3 text-end font-mono text-zinc-100">{c64?.toLocaleString()}</td>
                  <td className="px-6 py-3 text-end font-mono">-</td>
                  <td className="px-6 py-3 text-end font-mono">({c64?.toLocaleString()})</td>
                </tr>

                <tr className="bg-zinc-950/40 font-bold text-zinc-100">
                  <td className="px-6 py-3.5 font-mono">III-B</td>
                  <td className="px-6 py-3.5 uppercase text-[10px] tracking-wider text-zinc-100">EXCÉDENT BRUT D'EXPLOITATION (EBE)</td>
                  <td className="px-6 py-3.5 text-end font-mono">-</td>
                  <td className="px-6 py-3.5 text-end font-mono">-</td>
                  <td className="px-6 py-3.5 text-end font-mono text-zinc-100">{ebe?.toLocaleString()}</td>
                </tr>

                <tr className="hover:bg-zinc-800/20 transition-all">
                  <td className="px-6 py-3 font-mono text-zinc-100">75</td>
                  <td className="px-6 py-3 font-medium text-zinc-100">Autres produits opérationnels</td>
                  <td className="px-6 py-3 text-end font-mono">-</td>
                  <td className="px-6 py-3 text-end font-mono text-zinc-100">{v75?.toLocaleString()}</td>
                  <td className="px-6 py-3 text-end font-mono text-zinc-100">{v75?.toLocaleString()}</td>
                </tr>

                <tr className="hover:bg-zinc-800/20 transition-all">
                  <td className="px-6 py-3 font-mono text-zinc-100">65</td>
                  <td className="px-6 py-3 font-medium text-zinc-100">Autres charges opérationnelles</td>
                  <td className="px-6 py-3 text-end font-mono text-zinc-100">{c65?.toLocaleString()}</td>
                  <td className="px-6 py-3 text-end font-mono">-</td>
                  <td className="px-6 py-3 text-end font-mono">({c65?.toLocaleString()})</td>
                </tr>

                <tr className="hover:bg-zinc-800/20 transition-all">
                  <td className="px-6 py-3 font-mono text-zinc-100">68</td>
                  <td className="px-6 py-3 font-medium text-zinc-100">Dotations aux amortissements et provisions (DAP)</td>
                  <td className="px-6 py-3 text-end font-mono text-zinc-100">{c68?.toLocaleString()}</td>
                  <td className="px-6 py-3 text-end font-mono">-</td>
                  <td className="px-6 py-3 text-end font-mono">({c68?.toLocaleString()})</td>
                </tr>

                <tr className="bg-zinc-950/40 font-bold text-zinc-100">
                  <td className="px-6 py-3.5 font-mono">III-C</td>
                  <td className="px-6 py-3.5 uppercase text-[10px] tracking-wider text-zinc-100">RÉSULTAT OPÉRATIONNEL (EBIT)</td>
                  <td className="px-6 py-3.5 text-end font-mono">-</td>
                  <td className="px-6 py-3.5 text-end font-mono">-</td>
                  <td className="px-6 py-3.5 text-end font-mono text-zinc-100">{resultatOperationnel?.toLocaleString()}</td>
                </tr>

                <tr className="hover:bg-zinc-800/20 transition-all">
                  <td className="px-6 py-3 font-mono text-zinc-100">76 / 66</td>
                  <td className="px-6 py-3 font-medium text-zinc-100">Produits financiers (76) / charges financières (66)</td>
                  <td className="px-6 py-3 text-end font-mono text-zinc-100">{c66?.toLocaleString()}</td>
                  <td className="px-6 py-3 text-end font-mono text-zinc-100">{v76?.toLocaleString()}</td>
                  <td className="px-6 py-3 text-end font-mono text-zinc-100 font-bold">{(resultatFinancier)?.toLocaleString()}</td>
                </tr>

                <tr className="bg-zinc-950/40 font-bold text-zinc-100">
                  <td className="px-6 py-3.5 font-mono">IV</td>
                  <td className="px-6 py-3.5 uppercase text-[10px] tracking-wider text-zinc-100">RÉSULTAT ORDINAIRE AVANT IMPÔT</td>
                  <td className="px-6 py-3.5 text-end font-mono">-</td>
                  <td className="px-6 py-3.5 text-end font-mono">-</td>
                  <td className="px-6 py-3.5 text-end font-mono text-zinc-100">{resultatAvantImpots?.toLocaleString()}</td>
                </tr>

                <tr className="hover:bg-zinc-800/20 transition-all">
                  <td className="px-6 py-3 font-mono text-zinc-100">444</td>
                  <td className="px-6 py-3 font-medium text-zinc-100">Impôt exigible sur les résultats (IBS / IRG estimé)</td>
                  <td className="px-6 py-3 text-end font-mono text-danger">{ibsActual?.toLocaleString()}</td>
                  <td className="px-6 py-3 text-end font-mono">-</td>
                  <td className="px-6 py-3 text-end font-mono text-danger">({ibsActual?.toLocaleString()})</td>
                </tr>

                <tr className="bg-primary text-white font-black uppercase tracking-wider text-[10px]">
                  <td className="px-6 py-4 font-mono">V</td>
                  <td className="px-6 py-4">RÉSULTAT NET DE L'EXERCICE (BENEFICE / PERTE)</td>
                  <td className="px-6 py-4 text-end font-mono">-</td>
                  <td className="px-6 py-4 text-end font-mono">-</td>
                  <td className="px-6 py-4 text-end font-mono text-white text-sm">{resultatNet?.toLocaleString()} DA</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Balance check alert */}
          <div className="flex flex-col sm:flex-row justify-between sm:items-center bg-zinc-900/40 backdrop-blur-md p-5 rounded-2xl border border-zinc-800/80 shadow-md gap-4">
            <div className="flex items-center gap-3">
              {balanceDifference < 1 ? (
                <div className="bg-success/10 text-success border border-success/20 p-2.5 rounded-xl shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              ) : (
                <div className="bg-danger/10 text-danger border border-danger/20 p-2.5 rounded-xl shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
              )}
              <div>
                <h4 className="font-extrabold text-zinc-100 text-sm">Équilibre du Bilan Actif / Passif</h4>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium mt-0.5">
                  Le total de l'Actif doit toujours correspondre exactement au total du Passif + Capitaux Propres.
                </p>
              </div>
            </div>
            <div className="text-end shrink-0">
              {balanceDifference < 1 ? (
                <span className="bg-success/10 text-success border border-success/20 text-[10px] font-black uppercase tracking-wider px-3.5 py-2 rounded-xl">
                  Parfaitement Équilibré
                </span>
              ) : (
                <span className="bg-danger/10 text-danger border border-danger/20 text-[10px] font-black uppercase tracking-wider px-3.5 py-2 rounded-xl">
                  Écart de {balanceDifference?.toLocaleString()} DA
                </span>
              )}
            </div>
          </div>

          {/* Bilan Assets & Liabilities Split Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* ACTIF (Assets) */}
            <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-md overflow-hidden flex flex-col">
              <div className="bg-primary/15 text-primary border-b border-zinc-800/60 px-6 py-4">
                <h3 className="font-black text-sm uppercase tracking-wider text-[#007A3D] dark:text-[#007A3D]">BILAN DE L'EXERCICE - ACTIF (Emplois)</h3>
              </div>
              
              <table className="w-full text-start text-xs text-zinc-350 flex-1">
                <thead className="bg-zinc-950/40 text-[10px] font-black uppercase text-zinc-400 border-b border-zinc-800/60 tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Réf SCF</th>
                    <th className="px-4 py-3">Actifs du Bilan (Brut)</th>
                    <th className="px-4 py-3 text-end">Montant Net (DA)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/30 font-mono">
                  {/* Non courant */}
                  <tr className="bg-zinc-950/40 font-sans font-black text-zinc-100">
                    <td className="px-4 py-2.5">A1</td>
                    <td className="px-4 py-2.5">ACTIFS NON COURANTS (Immobilisations)</td>
                    <td className="px-4 py-2.5 text-end font-mono">{totalImmo?.toLocaleString()}</td>
                  </tr>
                  <tr className="text-[11px] hover:bg-zinc-800/20 transition-all">
                    <td className="px-4 py-2 ps-6 text-zinc-100">204</td>
                    <td className="px-4 py-2 font-sans font-medium text-zinc-100">Immobilisations incorporelles (Logiciels...)</td>
                    <td className="px-4 py-2 text-end text-zinc-100 font-bold">{immoIncorp?.toLocaleString()}</td>
                  </tr>
                  <tr className="text-[11px] hover:bg-zinc-800/20 transition-all">
                    <td className="px-4 py-2 ps-6 text-zinc-100">213/218</td>
                    <td className="px-4 py-2 font-sans font-medium text-zinc-100">Immobilisations corporelles (Bâtiments, Matériels)</td>
                    <td className="px-4 py-2 text-end text-zinc-100 font-bold">{immoCorp?.toLocaleString()}</td>
                  </tr>

                  {/* Courant */}
                  <tr className="bg-zinc-950/40 font-sans font-black text-zinc-100">
                    <td className="px-4 py-2.5">A2</td>
                    <td className="px-4 py-2.5">ACTIFS COURANTS</td>
                    <td className="px-4 py-2.5 text-end font-mono">{(stocks + clients + totalDispo)?.toLocaleString()}</td>
                  </tr>
                  <tr className="text-[11px] hover:bg-zinc-800/20 transition-all">
                    <td className="px-4 py-2 ps-6 text-zinc-100">30/31/35</td>
                    <td className="px-4 py-2 font-sans font-medium text-zinc-100">Stocks de marchandises et matières</td>
                    <td className="px-4 py-2 text-end text-zinc-100 font-bold">{stocks?.toLocaleString()}</td>
                  </tr>
                  <tr className="text-[11px] hover:bg-zinc-800/20 transition-all">
                    <td className="px-4 py-2 ps-6 text-zinc-100">411</td>
                    <td className="px-4 py-2 font-sans font-medium text-zinc-100">Créances clients et comptes rattachés</td>
                    <td className="px-4 py-2 text-end text-zinc-100 font-bold">{clients?.toLocaleString()}</td>
                  </tr>
                  <tr className="text-[11px] hover:bg-zinc-800/20 transition-all">
                    <td className="px-4 py-2 ps-6 text-zinc-100">512/53</td>
                    <td className="px-4 py-2 font-sans font-medium text-zinc-100">Trésorerie active (Banque, CCP et Caisse)</td>
                    <td className="px-4 py-2 text-end text-zinc-100 font-bold">{totalDispo?.toLocaleString()}</td>
                  </tr>

                  <tr className="bg-zinc-850/50 font-black text-white text-xs border-t-2 border-zinc-700/80 uppercase tracking-wider">
                    <td className="px-4 py-4">TA</td>
                    <td className="px-4 py-4">TOTAL GENERAL DE L'ACTIF</td>
                    <td className="px-4 py-4 text-end font-mono text-sm">{totalActif?.toLocaleString()} DA</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* PASSIF (Equity & Liabilities) */}
            <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-md overflow-hidden flex flex-col">
              <div className="bg-primary/15 text-primary border-b border-zinc-800/60 px-6 py-4">
                <h3 className="font-black text-sm uppercase tracking-wider text-[#007A3D] dark:text-[#007A3D]">BILAN DE L'EXERCICE - PASSIF (Ressources)</h3>
              </div>
              
              <table className="w-full text-start text-xs text-zinc-350 flex-1">
                <thead className="bg-zinc-950/40 text-[10px] font-black uppercase text-zinc-400 border-b border-zinc-800/60 tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Réf SCF</th>
                    <th className="px-4 py-3">Capitaux Propres & Passifs</th>
                    <th className="px-4 py-3 text-end">Montant Net (DA)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/30 font-mono">
                  {/* Equity */}
                  <tr className="bg-zinc-950/40 font-sans font-black text-zinc-100">
                    <td className="px-4 py-2.5">P1</td>
                    <td className="px-4 py-2.5">CAPITAUX PROPRES</td>
                    <td className="px-4 py-2.5 text-end font-mono">{totalCapitauxPropres?.toLocaleString()}</td>
                  </tr>
                  <tr className="text-[11px] hover:bg-zinc-800/20 transition-all">
                    <td className="px-4 py-2 ps-6 text-zinc-100">101</td>
                    <td className="px-4 py-2 font-sans font-medium text-zinc-100">Capital social (ou individuel)</td>
                    <td className="px-4 py-2 text-end text-zinc-100 font-bold">{capital?.toLocaleString()}</td>
                  </tr>
                  <tr className="text-[11px] hover:bg-zinc-800/20 transition-all">
                    <td className="px-4 py-2 ps-6 text-zinc-100">106</td>
                    <td className="px-4 py-2 font-sans font-medium text-zinc-100">Réserves cumulées</td>
                    <td className="px-4 py-2 text-end text-zinc-100 font-bold">{reserves?.toLocaleString()}</td>
                  </tr>
                  <tr className="text-[11px] bg-success/10 text-success hover:bg-success/15 font-sans font-bold">
                    <td className="px-4 py-2 ps-6 font-bold text-zinc-100 font-mono">120/129</td>
                    <td className="px-4 py-2 font-sans font-bold">Résultat de l'exercice (Bénéfice/Perte)</td>
                    <td className="px-4 py-2 text-end font-mono font-bold">{equityResult?.toLocaleString()}</td>
                  </tr>

                  {/* Liabilities Non Courant */}
                  <tr className="bg-zinc-950/40 font-sans font-black text-zinc-100">
                    <td className="px-4 py-2.5">P2</td>
                    <td className="px-4 py-2.5">PASSIFS NON COURANTS (Emprunts)</td>
                    <td className="px-4 py-2.5 text-end font-mono">{emprunts?.toLocaleString()}</td>
                  </tr>
                  <tr className="text-[11px] hover:bg-zinc-800/20 transition-all">
                    <td className="px-4 py-2 ps-6 text-zinc-100">164</td>
                    <td className="px-4 py-2 font-sans font-medium text-zinc-100">Emprunts à long terme</td>
                    <td className="px-4 py-2 text-end text-zinc-100 font-bold">{emprunts?.toLocaleString()}</td>
                  </tr>

                  {/* Liabilities Courant */}
                  <tr className="bg-zinc-950/40 font-sans font-black text-zinc-100">
                    <td className="px-4 py-2.5">P3</td>
                    <td className="px-4 py-2.5">PASSIFS COURANTS (Dettes court terme)</td>
                    <td className="px-4 py-2.5 text-end font-mono">{(fournisseurs + personnelSalaires + etatTaxes)?.toLocaleString()}</td>
                  </tr>
                  <tr className="text-[11px] hover:bg-zinc-800/20 transition-all">
                    <td className="px-4 py-2 ps-6 text-zinc-100">401/404</td>
                    <td className="px-4 py-2 font-sans font-medium text-zinc-100">Fournisseurs d'exploitation et d'immobilisations</td>
                    <td className="px-4 py-2 text-end text-zinc-100 font-bold">{fournisseurs?.toLocaleString()}</td>
                  </tr>
                  <tr className="text-[11px] hover:bg-zinc-800/20 transition-all">
                    <td className="px-4 py-2 ps-6 text-zinc-100">421</td>
                    <td className="px-4 py-2 font-sans font-medium text-zinc-100">Dettes envers le personnel (Salaires)</td>
                    <td className="px-4 py-2 text-end text-zinc-100 font-bold">{personnelSalaires?.toLocaleString()}</td>
                  </tr>
                  <tr className="text-[11px] hover:bg-zinc-800/20 transition-all">
                    <td className="px-4 py-2 ps-6 text-zinc-100">44X</td>
                    <td className="px-4 py-2 font-sans font-medium text-zinc-100">État, taxes et impôts créditeurs (TVA, IBS...)</td>
                    <td className="px-4 py-2 text-end text-zinc-100 font-bold">{etatTaxes?.toLocaleString()}</td>
                  </tr>

                  <tr className="bg-zinc-850/50 font-black text-white text-xs border-t-2 border-zinc-700/80 uppercase tracking-wider">
                    <td className="px-4 py-4">TP</td>
                    <td className="px-4 py-4">TOTAL GENERAL DU PASSIF</td>
                    <td className="px-4 py-4 text-end font-mono text-sm">{totalPassif?.toLocaleString()} DA</td>
                  </tr>
                </tbody>
              </table>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
