/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Ecriture, Compte, EnterpriseInfo } from '../types';
import { Search, FileText, ArrowRight, BookOpen, Calculator, Calendar, Download } from 'lucide-react';
import { exportToPDF, exportToXLS, exportToCSV, preloadExportModules } from '../utils/exportUtils';

interface GrandLivreProps {
  ecritures: Ecriture[];
  comptes: Compte[];
  enterprise: EnterpriseInfo;
}

export default function GrandLivre({ ecritures, comptes, enterprise }: GrandLivreProps) {
  const [activeTab, setActiveTab] = useState<'GRAND_LIVRE' | 'BALANCE'>('GRAND_LIVRE');
  
  // Grand Livre States
  const [selectedCompteNumero, setSelectedCompteNumero] = useState<string>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Automatically select the first account if none selected
  useEffect(() => {
    if (!selectedCompteNumero && comptes.length > 0) {
      setSelectedCompteNumero(comptes[0].numero);
    }
  }, [comptes, selectedCompteNumero]);

  // Grand Livre calculation
  const getGrandLivreLines = () => {
    if (!selectedCompteNumero) return [];

    const lines: any[] = [];
    ecritures.forEach(ecr => {
      // Date filters
      if (startDate && ecr.date < startDate) return;
      if (endDate && ecr.date > endDate) return;

      ecr.lignes.forEach(ligne => {
        if (ligne.compteNumero === selectedCompteNumero) {
          lines.push({
            date: ecr.date,
            pieceRef: ecr.pieceRef,
            libelle: ecr.libelle,
            journal: ecr.journal,
            debit: ligne.debit,
            credit: ligne.credit
          });
        }
      });
    });

    // Calculate running balances
    let runningBalance = 0;
    const firstDigit = parseInt(selectedCompteNumero[0]);
    const isDebitNormal = [2, 3, 5, 6].includes(firstDigit) || selectedCompteNumero === '411';

    return lines.map(line => {
      if (isDebitNormal) {
        runningBalance += (line.debit - line.credit);
      } else {
        runningBalance += (line.credit - line.debit);
      }
      return {
        ...line,
        runningBalance
      };
    });
  };

  const grandLivreLines = getGrandLivreLines();
  const totalDebitGL = grandLivreLines.reduce((sum, l) => sum + l.debit, 0);
  const totalCreditGL = grandLivreLines.reduce((sum, l) => sum + l.credit, 0);

  // Balance Générale calculation optimized to run in O(E * L + C) instead of O(C * E * L)
  const balanceRows = React.useMemo(() => {
    const sumsByCompte = new Map<string, { debit: number; credit: number }>();
    
    ecritures.forEach(ecr => {
      ecr.lignes.forEach(l => {
        const num = l.compteNumero;
        if (num) {
          const current = sumsByCompte.get(num) || { debit: 0, credit: 0 };
          current.debit += l.debit || 0;
          current.credit += l.credit || 0;
          sumsByCompte.set(num, current);
        }
      });
    });

    return comptes.map(compte => {
      const sums = sumsByCompte.get(compte.numero) || { debit: 0, credit: 0 };
      const debitSum = sums.debit;
      const creditSum = sums.credit;

      let soldeDebiteur = 0;
      let soldeCrediteur = 0;

      if (debitSum > creditSum) {
        soldeDebiteur = debitSum - creditSum;
      } else if (creditSum > debitSum) {
        soldeCrediteur = creditSum - debitSum;
      }

      return {
        ...compte,
        debitSum,
        creditSum,
        soldeDebiteur,
        soldeCrediteur
      };
    }).filter(row => row.debitSum > 0 || row.creditSum > 0); // show only active accounts
  }, [comptes, ecritures]);
  const balanceTotalDebit = balanceRows.reduce((sum, r) => sum + r.debitSum, 0);
  const balanceTotalCredit = balanceRows.reduce((sum, r) => sum + r.creditSum, 0);
  const balanceTotalSoldeDebiteur = balanceRows.reduce((sum, r) => sum + r.soldeDebiteur, 0);
  const balanceTotalSoldeCrediteur = balanceRows.reduce((sum, r) => sum + r.soldeCrediteur, 0);

  const selectedAccountObj = comptes.find(c => c.numero === selectedCompteNumero);

  const handleExport = (format: 'pdf' | 'xls' | 'csv') => {
    let title = '';
    let columns: string[] = [];
    let data: any[][] = [];

    if (activeTab === 'GRAND_LIVRE') {
      title = `Grand Livre - Compte ${selectedCompteNumero} - ${enterprise.nom}`;
      columns = ['Date', 'Pièce', 'Libellé', 'Journal', 'Débit', 'Crédit', 'Solde'];
      data = grandLivreLines.map(line => [
        line.date,
        line.pieceRef,
        line.libelle,
        line.journal,
        line.debit,
        line.credit,
        line.runningBalance
      ]);
    } else {
      title = `Balance Générale - ${enterprise.nom}`;
      columns = ['Compte', 'Intitulé', 'Total Débit', 'Total Crédit', 'Solde Débiteur', 'Solde Créditeur'];
      data = balanceRows.map(row => [
        row.numero,
        row.libelle,
        row.debitSum,
        row.creditSum,
        row.soldeDebiteur,
        row.soldeCrediteur
      ]);
    }

    const filename = `${activeTab === 'GRAND_LIVRE' ? 'GrandLivre' : 'Balance'}_${enterprise.nom.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}`;
    
    if (format === 'pdf') exportToPDF(title, columns, data, filename);
    if (format === 'xls') exportToXLS(title, columns, data, filename);
    if (format === 'csv') exportToCSV(columns, data, filename);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-black dark:text-black tracking-tight flex items-center gap-2">
            <BookOpen className="w-7 h-7 text-primary" />
            Grand Livre & Balance
          </h1>
          <p className="text-sm text-zinc-400 font-medium">
            Visualisez le détail des flux par compte comptable (Grand Livre) et éditez la Balance Générale des comptes de l'exercice.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => handleExport('csv')} 
            onMouseEnter={() => preloadExportModules('excel')}
            className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold rounded-lg border border-zinc-700 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button 
            onClick={() => handleExport('xls')} 
            onMouseEnter={() => preloadExportModules('excel')}
            className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold rounded-lg border border-zinc-700 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> XLS
          </button>
          <button 
            onClick={() => handleExport('pdf')} 
            onMouseEnter={() => preloadExportModules('pdf')}
            className="px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold rounded-lg border border-primary/20 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> PDF
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-800/80">
        <button
          onClick={() => setActiveTab('GRAND_LIVRE')}
          className={`px-5 py-3 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'GRAND_LIVRE'
              ? 'border-primary text-primary'
              : 'border-transparent text-zinc-450 hover:text-zinc-200'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Grand Livre des Comptes
        </button>
        <button
          onClick={() => setActiveTab('BALANCE')}
          className={`px-5 py-3 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'BALANCE'
              ? 'border-primary text-primary'
              : 'border-transparent text-zinc-450 hover:text-zinc-200'
          }`}
        >
          <Calculator className="w-4 h-4" />
          Balance Générale des Comptes
        </button>
      </div>

      {activeTab === 'GRAND_LIVRE' ? (
        <div className="space-y-6">
          {/* Controls */}
          <div className="bg-zinc-900/40 backdrop-blur-md p-5 rounded-2xl border border-zinc-800/80 shadow-md grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="md:col-span-2">
              <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Sélectionner un Compte SCF</label>
              <select
                value={selectedCompteNumero}
                onChange={(e) => setSelectedCompteNumero(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono"
              >
                {comptes.map(c => (
                  <option key={c.numero} value={c.numero} className="text-zinc-900 font-bold">
                    {c.numero} - {c.libelle} (Classe {c.classe})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Date Début</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Date Fin</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono"
              />
            </div>
          </div>

          {/* Account Detail Card */}
          {selectedAccountObj && (
            <div className="bg-primary/5 p-5 rounded-2xl border border-primary/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-5">
              <div>
                <span className="text-[10px] uppercase font-black text-primary tracking-wider">Fiche de Compte Actuelle</span>
                <h3 className="text-lg font-black text-[#007A3D] dark:text-[#007A3D] mt-1.5 flex items-center gap-2">
                  <span className="font-mono bg-primary text-white px-2.5 py-0.5 rounded-lg text-sm font-black tracking-tight">{selectedAccountObj.numero}</span>
                  {selectedAccountObj.libelle}
                </h3>
              </div>
              <div className="flex flex-wrap gap-4 text-xs font-mono">
                <div className="bg-zinc-950 px-4 py-2 rounded-2xl border border-zinc-850 text-end">
                  <span className="text-zinc-500 block text-[9px] uppercase font-black tracking-wider">Total Débit</span>
                  <span className="font-extrabold text-zinc-100 text-sm">{totalDebitGL?.toLocaleString()} DA</span>
                </div>
                <div className="bg-zinc-950 px-4 py-2 rounded-2xl border border-zinc-850 text-end">
                  <span className="text-zinc-500 block text-[9px] uppercase font-black tracking-wider">Total Crédit</span>
                  <span className="font-extrabold text-zinc-100 text-sm">{totalCreditGL?.toLocaleString()} DA</span>
                </div>
                <div className="bg-zinc-950 px-4 py-2 rounded-2xl border border-primary/10 text-end">
                  <span className="text-primary/70 block text-[9px] uppercase font-black tracking-wider">Solde Final</span>
                  <span className="font-extrabold text-primary text-sm">
                    {Math.abs(totalDebitGL - totalCreditGL)?.toLocaleString()} DA 
                    <span className="text-[10px] text-zinc-400 font-sans font-medium ms-1">
                      ({totalDebitGL >= totalCreditGL ? 'SD' : 'SC'})
                    </span>
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* General Ledger Table */}
          <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-xs text-zinc-350">
                <thead className="bg-zinc-950/40 text-[10px] font-black uppercase text-zinc-400 border-b border-zinc-800/60 tracking-wider">
                  <tr>
                    <th scope="col" className="px-6 py-4">Date</th>
                    <th scope="col" className="px-6 py-4">Journal</th>
                    <th scope="col" className="px-6 py-4">Pièce Réf</th>
                    <th scope="col" className="px-6 py-4">Libellé d'Écriture</th>
                    <th scope="col" className="px-6 py-4 text-end">Débit</th>
                    <th scope="col" className="px-6 py-4 text-end">Crédit</th>
                    <th scope="col" className="px-6 py-4 text-end">Solde Progressif</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/30 font-mono">
                  {grandLivreLines.length > 0 ? (
                    grandLivreLines.map((line, idx) => (
                      <tr key={idx} className="hover:bg-zinc-800/20 transition-all">
                        <td className="px-6 py-4 text-zinc-400 whitespace-nowrap">{line.date}</td>
                        <td className="px-6 py-4">
                          <span className="bg-zinc-950 border border-zinc-850 text-zinc-300 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md">
                            {line.journal}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-zinc-300">{line.pieceRef || '-'}</td>
                        <td className="px-6 py-4 font-sans text-zinc-100 font-bold">{line.libelle}</td>
                        <td className="px-6 py-4 text-end text-zinc-100 font-bold">
                          {line.debit > 0 ? line.debit?.toLocaleString() : '-'}
                        </td>
                        <td className="px-6 py-4 text-end text-zinc-100 font-bold">
                          {line.credit > 0 ? line.credit?.toLocaleString() : '-'}
                        </td>
                        <td className="px-6 py-4 text-end text-primary font-black">
                          {Math.abs(line.runningBalance)?.toLocaleString()} DA
                          <span className="text-[9px] text-zinc-500 font-sans font-normal ms-1">
                            {line.runningBalance >= 0 ? 'D' : 'C'}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-zinc-500 font-bold font-sans">
                        Aucun mouvement enregistré pour ce compte sur la période sélectionnée.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Balance sheet trial overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-zinc-900/40 backdrop-blur-md p-5 rounded-2xl border border-zinc-800/80 shadow-md flex items-center justify-between">
              <div>
                <span className="text-xs text-zinc-400 font-bold uppercase tracking-wider block">Mouvements Cumulés</span>
                <div className="text-xl font-black font-mono text-zinc-100 mt-1.5">
                  {balanceTotalDebit?.toLocaleString()} DA
                </div>
                <div className="text-[10px] text-zinc-500 font-medium mt-1">Total débits égal total crédits ?</div>
              </div>
              <div className="text-end">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider border ${
                  Math.abs(balanceTotalDebit - balanceTotalCredit) < 0.01 
                    ? 'bg-success/10 text-success border-success/20' 
                    : 'bg-danger/10 text-danger border-danger/20'
                }`}>
                  {Math.abs(balanceTotalDebit - balanceTotalCredit) < 0.01 ? 'Équilibré (OK)' : 'Déséquilibré'}
                </span>
              </div>
            </div>

            <div className="bg-zinc-900/40 backdrop-blur-md p-5 rounded-2xl border border-zinc-800/80 shadow-md flex items-center justify-between">
              <div>
                <span className="text-xs text-zinc-400 font-bold uppercase tracking-wider block">Total des Soldes</span>
                <div className="text-xl font-black font-mono text-primary mt-1.5">
                  {balanceTotalSoldeDebiteur?.toLocaleString()} DA
                </div>
                <div className="text-[10px] text-zinc-500 font-medium mt-1">Conforme au principe de clôture SCF</div>
              </div>
              <div className="text-end font-mono text-[10px] text-zinc-400 space-y-1">
                <div>Soldes Débiteurs: <span className="font-extrabold text-zinc-100">{balanceTotalSoldeDebiteur?.toLocaleString()} DA</span></div>
                <div>Soldes Créditeurs: <span className="font-extrabold text-zinc-100">{balanceTotalSoldeCrediteur?.toLocaleString()} DA</span></div>
              </div>
            </div>
          </div>

          {/* Balance generale Table */}
          <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-xs text-zinc-350">
                <thead className="bg-zinc-950/40 text-[10px] font-black uppercase text-zinc-400 border-b border-zinc-800/60 tracking-wider">
                  <tr>
                    <th scope="col" className="px-6 py-4" rowSpan={2}>N° Compte (SCF)</th>
                    <th scope="col" className="px-6 py-4" rowSpan={2}>Intitulé du compte</th>
                    <th scope="col" className="px-6 py-4 text-center border-b border-zinc-800/60" colSpan={2}>Mouvements de l'Exercice</th>
                    <th scope="col" className="px-6 py-4 text-center border-b border-zinc-800/60" colSpan={2}>Soldes de l'Exercice</th>
                  </tr>
                  <tr>
                    <th scope="col" className="px-4 py-2.5 text-end border-s border-zinc-800/40">Débit</th>
                    <th scope="col" className="px-4 py-2.5 text-end">Crédit</th>
                    <th scope="col" className="px-4 py-2.5 text-end border-s border-zinc-800/40">Débiteur</th>
                    <th scope="col" className="px-4 py-2.5 text-end">Créditeur</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/30 font-mono text-xs">
                  {balanceRows.length > 0 ? (
                    balanceRows.map((row) => (
                      <tr key={row.numero} className="hover:bg-zinc-800/20 transition-all">
                        <td className="px-6 py-4 text-zinc-100 font-extrabold">{row.numero}</td>
                        <td className="px-6 py-4 font-sans text-zinc-300 font-bold">{row.libelle}</td>
                        
                        <td className="px-4 py-4 text-end text-zinc-400 border-s border-zinc-800/30">
                          {row.debitSum > 0 ? row.debitSum?.toLocaleString() : '-'}
                        </td>
                        <td className="px-4 py-4 text-end text-zinc-400">
                          {row.creditSum > 0 ? row.creditSum?.toLocaleString() : '-'}
                        </td>
                        
                        <td className="px-4 py-4 text-end text-primary font-bold border-s border-zinc-800/30 bg-primary/5">
                          {row.soldeDebiteur > 0 ? row.soldeDebiteur?.toLocaleString() : '-'}
                        </td>
                        <td className="px-4 py-4 text-end text-primary font-bold bg-primary/5">
                          {row.soldeCrediteur > 0 ? row.soldeCrediteur?.toLocaleString() : '-'}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-zinc-500 font-bold font-sans">
                        Aucune écriture comptable enregistrée. La balance est vide.
                      </td>
                    </tr>
                  )}
                  {/* Totals row */}
                  {balanceRows.length > 0 && (
                    <tr className="bg-zinc-950/60 font-black text-zinc-100 uppercase tracking-wider text-[10px]">
                      <td className="px-6 py-5 font-sans text-center" colSpan={2}>
                        TOTAL GENERAL BALANCE
                      </td>
                      <td className="px-4 py-5 text-end border-s border-zinc-800/50">
                        {balanceTotalDebit?.toLocaleString()} DA
                      </td>
                      <td className="px-4 py-5 text-end">
                        {balanceTotalCredit?.toLocaleString()} DA
                      </td>
                      <td className="px-4 py-5 text-end border-s border-zinc-800/50 text-primary bg-primary/10">
                        {balanceTotalSoldeDebiteur?.toLocaleString()} DA
                      </td>
                      <td className="px-4 py-5 text-end text-primary bg-primary/10">
                        {balanceTotalSoldeCrediteur?.toLocaleString()} DA
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
