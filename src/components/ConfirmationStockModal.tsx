/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { BonMagasin, Compte, EcritureLigne } from '../types';
import { genererPropositionsStockEcritures, ProposedStockEcriture } from '../utils/stockEcrituresHelper';
import {
  Package,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  X,
  FileSpreadsheet,
  Warehouse,
  ShieldCheck,
  Edit3
} from 'lucide-react';

interface ConfirmationStockModalProps {
  isOpen: boolean;
  bon: BonMagasin | null;
  comptes: Compte[];
  isProcessing?: boolean;
  onClose: () => void;
  onConfirm: (customLignes?: EcritureLigne[]) => void;
}

export const ConfirmationStockModal: React.FC<ConfirmationStockModalProps> = ({
  isOpen,
  bon,
  comptes,
  isProcessing = false,
  onClose,
  onConfirm
}) => {
  const [proposal, setProposal] = useState<ProposedStockEcriture | null>(null);
  const [editableLignes, setEditableLignes] = useState<Array<{
    compteNumero: string;
    debit: number;
    credit: number;
    role: string;
  }>>([]);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (bon && isOpen) {
      const p = genererPropositionsStockEcritures(bon, comptes);
      setProposal(p);
      setEditableLignes(
        p.lignes.map(l => ({
          compteNumero: l.compteNumero,
          debit: l.debit,
          credit: l.credit,
          role: l.role
        }))
      );
      setIsEditing(false);
    } else {
      setProposal(null);
      setEditableLignes([]);
    }
  }, [bon, isOpen, comptes]);

  if (!isOpen || !bon || !proposal) return null;

  const isEntree = bon.type === 'BL_ACHAT';

  // Calculate current totals from editable lines
  const totalDebit = editableLignes.reduce((sum, l) => sum + (Number(l.debit) || 0), 0);
  const totalCredit = editableLignes.reduce((sum, l) => sum + (Number(l.credit) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01 && totalDebit > 0;

  const handleLigneAccountChange = (idx: number, newAccount: string) => {
    const updated = [...editableLignes];
    updated[idx] = { ...updated[idx], compteNumero: newAccount.trim() };
    setEditableLignes(updated);
  };

  const handleLigneAmountChange = (idx: number, field: 'debit' | 'credit', val: number) => {
    const updated = [...editableLignes];
    updated[idx] = { ...updated[idx], [field]: val };
    setEditableLignes(updated);
  };

  const handleConfirmAction = () => {
    if (!isBalanced) return;
    const finalLignes: EcritureLigne[] = editableLignes.map(l => ({
      compteNumero: l.compteNumero,
      debit: Number(l.debit) || 0,
      credit: Number(l.credit) || 0
    }));
    onConfirm(finalLignes);
  };

  // Pre-configured standard accounts for stocks in SCF
  const standardAccounts = isEntree
    ? [
        { code: '30', label: '30 - Stocks de marchandises' },
        { code: '31', label: '31 - Matières premières et fournitures' },
        { code: '32', label: '32 - Autres approvisionnements' },
        { code: '355', label: '355 - Stocks de produits finis' },
        { code: '380', label: '380 - Marchandises stockées' },
        { code: '381', label: '381 - Matières premières stockées' },
        { code: '382', label: '382 - Autres approvisionnements stockés' }
      ]
    : [
        { code: '600', label: '600 - Achats de marchandises vendues' },
        { code: '601', label: '601 - Matières premières consommées' },
        { code: '603', label: '603 - Variation des stocks (Charge)' },
        { code: '724', label: '724 - Variation de stocks de produits' },
        { code: '30', label: '30 - Stocks de marchandises (Sortie)' },
        { code: '31', label: '31 - Matières premières (Sortie)' }
      ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md overflow-y-auto animate-fadeIn">
      <div
        className="relative w-full max-w-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700/80 rounded-3xl shadow-2xl overflow-hidden my-6 transition-all text-slate-900 dark:text-zinc-100"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center border shadow-inner ${
              isEntree
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
            }`}>
              {isEntree ? <ArrowDownRight className="w-6 h-6" /> : <ArrowUpRight className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase border ${
                  isEntree
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                    : 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
                }`}>
                  {isEntree ? "Entrée en Stock (Bon d'Entrée d'Achat)" : "Sortie de Stock (BS Vente)"}
                </span>
                <span className="text-xs font-mono font-bold text-slate-500 dark:text-zinc-400">
                  {bon.numero}
                </span>
              </div>
              <h2 className="text-lg font-black text-slate-900 dark:text-zinc-100 mt-0.5 flex items-center gap-2">
                <span className="text-primary">Vérification</span> des Écritures de Magasin (SCF)
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isProcessing}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-slate-200/60 dark:hover:bg-zinc-800 transition-colors disabled:opacity-40 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Document Summary Card */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-950/80 border border-slate-200 dark:border-zinc-800 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase block">Tiers ({isEntree ? 'Fournisseur' : 'Client'})</span>
              <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 truncate block mt-0.5">{bon.tiersNom}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase block">Date du Mouvement</span>
              <span className="text-xs font-mono font-bold text-slate-800 dark:text-zinc-200 block mt-0.5">{bon.date}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase block">Dépôt / Magasin</span>
              <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 truncate block mt-0.5 flex items-center gap-1">
                <Warehouse className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-400" />
                {bon.depotNom || 'Magasin Central'}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase block">Valorisation Totale HT</span>
              <span className={`text-xs font-mono font-black block mt-0.5 ${isEntree ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                {Number(bon.totalHT || 0).toLocaleString('fr-DZ')} DA
              </span>
            </div>
          </div>

          {/* Items Preview */}
          <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-zinc-950/40 border border-slate-200 dark:border-zinc-800/80">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-600 dark:text-zinc-400 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-slate-400 dark:text-zinc-500" />
                Articles et quantités en mouvement ({bon.items?.length || 0})
              </span>
              <span className="text-[11px] font-mono text-slate-600 dark:text-zinc-400 font-bold">
                Quantité Totale : {bon.totalQuantite || bon.items?.reduce((s, i) => s + Number(i.quantity || 0), 0)} u.
              </span>
            </div>
            <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
              {bon.items?.map((it, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800/40 shadow-xs">
                  <span className="text-slate-800 dark:text-zinc-300 font-medium truncate max-w-[55%]">{it.description}</span>
                  <div className="flex items-center gap-3 text-right font-mono">
                    <span className="text-slate-500 dark:text-zinc-400">{it.quantity} x {Number(it.unitPrice || 0).toLocaleString()} DA</span>
                    <span className="font-bold text-slate-900 dark:text-zinc-200">{(Number(it.quantity || 0) * Number(it.unitPrice || 0)).toLocaleString()} DA</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SCF Accounting Preview & Verification */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/90 overflow-hidden shadow-sm">
            <div className="p-3.5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-primary" />
                <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 uppercase tracking-wider">
                  Journal : Opérations Diverses & Stocks (OD)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsEditing(!isEditing)}
                className="text-[11px] font-bold text-primary hover:opacity-80 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Edit3 className="w-3 h-3" />
                {isEditing ? 'Verrouiller les comptes' : 'Ajuster les comptes SCF'}
              </button>
            </div>

            {/* Explanatory Banner */}
            <div className="px-4 py-2.5 bg-blue-500/10 border-b border-slate-200 dark:border-zinc-800/60 text-xs text-blue-800 dark:text-blue-300 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <span>
                {isEntree
                  ? "Règle SCF Entrée : Débit du Compte 30 (Stocks) valorisé au coût d'achat HT et Crédit du Compte 380 (Achats stockés) pour solder l'approvisionnement."
                  : "Règle SCF Sortie : Débit du Compte 600 (Achats de marchandises vendues) et Crédit du Compte 30 (Stocks de marchandises) constatant la sortie physique."}
              </span>
            </div>

            {/* Table of proposed lines */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/50 text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase">
                    <th className="py-2.5 px-3">Compte SCF</th>
                    <th className="py-2.5 px-3">Rôle / Intitulé SCF</th>
                    <th className="py-2.5 px-3 text-right">Débit (DA)</th>
                    <th className="py-2.5 px-3 text-right">Crédit (DA)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/50 font-mono">
                  {editableLignes.map((ligne, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-zinc-900/40 transition-colors">
                      <td className="py-2.5 px-3">
                        {isEditing ? (
                          <select
                            value={ligne.compteNumero}
                            onChange={e => handleLigneAccountChange(idx, e.target.value)}
                            className="bg-white dark:bg-zinc-900 text-slate-900 dark:text-white font-bold px-2 py-1 rounded-lg border border-slate-300 dark:border-zinc-700 text-xs font-mono focus:border-primary focus:outline-none shadow-xs"
                          >
                            {standardAccounts.map(acc => (
                              <option key={acc.code} value={acc.code}>
                                {acc.label}
                              </option>
                            ))}
                            {comptes
                              .filter(c => !standardAccounts.some(s => s.code === c.numero))
                              .filter(c => c.numero.startsWith('3') || c.numero.startsWith('6') || c.numero.startsWith('7'))
                              .map(c => (
                                <option key={c.numero} value={c.numero}>
                                  {c.numero} - {c.libelle}
                                </option>
                              ))}
                          </select>
                        ) : (
                          <span className="font-bold text-primary px-2 py-0.5 rounded bg-primary-500/10 border border-primary-500/20">
                            {ligne.compteNumero}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-sans text-slate-800 dark:text-zinc-300 text-[11px]">
                        {ligne.role}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {isEditing ? (
                          <input
                            type="number"
                            value={ligne.debit}
                            onChange={e => handleLigneAmountChange(idx, 'debit', parseFloat(e.target.value) || 0)}
                            className="w-24 text-right bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 rounded px-1.5 py-0.5 text-xs text-slate-900 dark:text-white"
                          />
                        ) : (
                          <span className={ligne.debit > 0 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-400 dark:text-zinc-600'}>
                            {ligne.debit > 0 ? Number(ligne.debit).toLocaleString('fr-DZ') : '-'}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {isEditing ? (
                          <input
                            type="number"
                            value={ligne.credit}
                            onChange={e => handleLigneAmountChange(idx, 'credit', parseFloat(e.target.value) || 0)}
                            className="w-24 text-right bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 rounded px-1.5 py-0.5 text-xs text-slate-900 dark:text-white"
                          />
                        ) : (
                          <span className={ligne.credit > 0 ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-slate-400 dark:text-zinc-600'}>
                            {ligne.credit > 0 ? Number(ligne.credit).toLocaleString('fr-DZ') : '-'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/90 font-bold">
                    <td colSpan={2} className="py-2.5 px-3 text-right uppercase text-[11px] text-slate-600 dark:text-zinc-400">
                      Totaux du Mouvement de Magasin :
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                      {totalDebit.toLocaleString('fr-DZ')} DA
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-amber-600 dark:text-amber-400">
                      {totalCredit.toLocaleString('fr-DZ')} DA
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Balance Status */}
            <div className={`p-3 flex items-center justify-between border-t ${
              isBalanced
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/20 text-rose-700 dark:text-rose-400'
            }`}>
              <div className="flex items-center gap-2 text-xs font-bold">
                {isBalanced ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Écriture équilibrée et conforme SCF (Partie double respectée)</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                    <span>Attention : Déséquilibre Débit / Crédit ({Math.abs(totalDebit - totalCredit).toLocaleString()} DA)</span>
                  </>
                )}
              </div>
              <span className="text-[11px] font-mono font-bold">
                Différence : {Math.abs(totalDebit - totalCredit).toFixed(2)} DA
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 rounded-xl hover:bg-slate-200/60 dark:hover:bg-zinc-800 transition-colors disabled:opacity-40 cursor-pointer"
          >
            Annuler
          </button>

          <button
            type="button"
            onClick={handleConfirmAction}
            disabled={!isBalanced || isProcessing}
            className={`px-5 py-2.5 text-xs font-black uppercase tracking-wider rounded-xl transition-all flex items-center gap-2 shadow-lg cursor-pointer ${
              !isBalanced || isProcessing
                ? 'bg-slate-200 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed border border-slate-300 dark:border-zinc-700'
                : isEntree
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
                : 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-600/20'
            }`}
          >
            {isProcessing ? (
              <span>Enregistrement en cours...</span>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Approuver & Comptabiliser en Magasin</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
