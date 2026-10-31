/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { createPortal } from 'react-dom';
import { Facture, Compte } from '../types';
import { 
  genererPropositionsEcritures, 
  ProposedEcriture,
  getLibelleCompte
} from '../utils/factureEcrituresHelper';
import { 
  X, 
  CheckCircle2, 
  Scale, 
  FileText, 
  ArrowRight, 
  BookCheck, 
  Coins, 
  Building2, 
  CreditCard, 
  ShieldCheck, 
  AlertCircle,
  Tag
} from 'lucide-react';

interface ConfirmationComptabilisationModalProps {
  isOpen: boolean;
  facture: Facture | null;
  comptes: Compte[];
  isProcessing: boolean;
  onClose: () => void;
  onConfirm: () => void;
  allowConfirm?: boolean;
  customTitle?: string;
  confirmButtonLabel?: string;
}

export const ConfirmationComptabilisationModal: React.FC<ConfirmationComptabilisationModalProps> = ({
  isOpen,
  facture,
  comptes,
  isProcessing,
  onClose,
  onConfirm,
  allowConfirm = false,
  customTitle,
  confirmButtonLabel
}) => {
  if (!isOpen || !facture) return null;

  const proposition = genererPropositionsEcritures(facture, comptes);
  const isVente = facture.type === 'VENTE';
  const canConfirm = !facture.isAccounted || allowConfirm;

  const mainScfAccount = isVente
    ? (facture.compteVente || facture.categorieVente || '700')
    : (facture.compteAchat || facture.categorieAchat || '380');
  const mainScfLabel = getLibelleCompte(mainScfAccount, comptes);

  const allAuditLines = [
    ...proposition.ecritureFacture.lignes.map(l => ({
      journal: proposition.ecritureFacture.journal,
      pieceRef: proposition.ecritureFacture.pieceRef,
      date: proposition.ecritureFacture.date,
      ...l
    })),
    ...(proposition.ecritureReglement
      ? proposition.ecritureReglement.lignes.map(l => ({
          journal: proposition.ecritureReglement!.journal,
          pieceRef: proposition.ecritureReglement!.pieceRef,
          date: proposition.ecritureReglement!.date,
          ...l
        }))
      : [])
  ];

  // Helper badge color for account class
  const getAccountClassBadge = (compteNum: string) => {
    const firstDigit = compteNum.charAt(0);
    switch (firstDigit) {
      case '2':
        return 'bg-blue-500/15 text-blue-400 border-blue-500/30';
      case '3':
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      case '4':
        return 'bg-purple-500/15 text-purple-400 border-purple-500/30';
      case '5':
        return 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30';
      case '6':
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      case '7':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      default:
        return 'bg-zinc-800 text-zinc-300 border-zinc-700';
    }
  };

  const renderEcritureCard = (ecriture: ProposedEcriture, index: number) => {
    return (
      <div 
        key={ecriture.journal + '-' + index}
        className="bg-zinc-950/70 border border-zinc-800/90 rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm"
      >
        {/* Header of Entry */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-850">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-black uppercase tracking-wider border ${
                ecriture.journal === 'VENTE'
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : ecriture.journal === 'ACHAT'
                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                  : ecriture.journal === 'CAISSE'
                  ? 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30'
                  : 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30'
              }`}>
                {ecriture.journalNom}
              </span>
              <h4 className="text-xs sm:text-sm font-black text-white">{ecriture.titre}</h4>
            </div>
            <p className="text-[11px] text-zinc-400 font-medium">{ecriture.explication}</p>
          </div>

          <div className="text-start sm:text-end text-[11px] font-mono text-zinc-400 bg-zinc-900 px-3 py-1.5 rounded-xl border border-zinc-800">
            <div>Pièce : <span className="text-zinc-200 font-bold">{ecriture.pieceRef}</span></div>
            <div>Date : <span className="text-zinc-300">{ecriture.date}</span></div>
          </div>
        </div>

        {/* Libellé de la pièce */}
        <div className="text-xs text-zinc-400 flex items-center gap-1.5">
          <span className="font-bold text-zinc-500 uppercase text-[10px]">Libellé écriture :</span>
          <span className="font-mono text-zinc-200 font-bold truncate">{ecriture.libelle}</span>
        </div>

        {/* Lines Table */}
        <div className="overflow-x-auto rounded-xl border border-zinc-850/80 bg-zinc-900/40">
          <table className="w-full text-xs text-start">
            <thead className="bg-zinc-900/80 text-[10px] font-black uppercase tracking-wider text-zinc-400 border-b border-zinc-850">
              <tr>
                <th className="py-2.5 px-3 text-start w-28">N° Compte</th>
                <th className="py-2.5 px-3 text-start">Intitulé du Compte (SCF)</th>
                <th className="py-2.5 px-3 text-start hidden sm:table-cell">Nature / Rôle</th>
                <th className="py-2.5 px-3 text-end w-32">Débit (DA)</th>
                <th className="py-2.5 px-3 text-end w-32">Crédit (DA)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-850/60 font-medium">
              {ecriture.lignes.map((lg, lIdx) => (
                <tr key={lIdx} className="hover:bg-zinc-800/30 transition-colors">
                  <td className="py-2.5 px-3 font-mono font-black">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs border ${getAccountClassBadge(lg.compteNumero)}`}>
                      {lg.compteNumero}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-zinc-200 font-semibold">
                    {lg.compteLibelle}
                  </td>
                  <td className="py-2.5 px-3 text-zinc-400 text-[11px] hidden sm:table-cell">
                    {lg.role}
                  </td>
                  <td className="py-2.5 px-3 text-end font-mono text-zinc-100">
                    {lg.debit > 0 ? (
                      <span className="font-bold text-emerald-400">
                        {lg.debit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DA
                      </span>
                    ) : (
                      <span className="text-zinc-600">-</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-end font-mono text-zinc-100">
                    {lg.credit > 0 ? (
                      <span className="font-bold text-amber-400">
                        {lg.credit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DA
                      </span>
                    ) : (
                      <span className="text-zinc-600">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            {/* Subtotal Row */}
            <tfoot className="bg-zinc-950/80 border-t border-zinc-800 font-mono text-xs">
              <tr>
                <td colSpan={3} className="py-2.5 px-3 text-start font-sans">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-zinc-300 text-[11px] uppercase tracking-wider">Total Écriture</span>
                    {ecriture.isBalanced ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        <CheckCircle2 className="w-3 h-3" />
                        Équilibrée (Débit = Crédit)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                        <AlertCircle className="w-3 h-3" />
                        Déséquilibre détecté
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-2.5 px-3 text-end font-black text-emerald-400">
                  {ecriture.totalDebit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DA
                </td>
                <td className="py-2.5 px-3 text-end font-black text-amber-400">
                  {ecriture.totalCredit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DA
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  };

  const modalContent = (
    <div className="fixed inset-0 z-[9999] p-3 sm:p-6 bg-zinc-950/80 backdrop-blur-md flex items-center justify-center animate-fade-in overflow-y-auto">
      <div className="bg-zinc-900 rounded-3xl border border-zinc-800 shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-scale-in">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-zinc-800/80 bg-zinc-950/70 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center border shadow-sm ${
              isVente 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
            }`}>
              <BookCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-white uppercase tracking-wider">
                  {customTitle || 'Audit & Aperçu des Écritures SCF avant Confirmation'}
                </h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                  isVente 
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' 
                    : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                }`}>
                  {isVente ? 'Facture Vente' : 'Facture Achat'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  Audit Pré-Comptabilisation
                </span>
              </div>
              <p className="text-xs text-zinc-400 font-medium">
                Contrôle d'audit de la liste des écritures comptables du Système Comptable Financier (SCF) avant confirmation
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="text-zinc-400 hover:text-white p-2 rounded-xl hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
            title="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">

          {/* Invoice Summary Card */}
          <div className="bg-zinc-950/50 rounded-2xl border border-zinc-800/80 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 block">
                  Pièce Justificative
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-base sm:text-lg font-mono font-black text-zinc-100">
                    {facture.numero}
                  </span>
                  <span className="text-xs text-zinc-400 font-medium">
                    du {facture.date}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 block">
                  Catégorie de Compte SCF
                </span>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs font-mono font-bold text-emerald-300">
                  <Tag className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Compte {mainScfAccount} — {mainScfLabel}</span>
                </div>
              </div>

              <div className="space-y-1 text-start sm:text-end">
                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 block">
                  {isVente ? 'Client' : 'Fournisseur'}
                </span>
                <div className="text-sm font-bold text-white flex items-center gap-1.5 sm:justify-end">
                  <Building2 className="w-3.5 h-3.5 text-zinc-400" />
                  {facture.tiersNom}
                  {facture.tiersNIF && (
                    <span className="text-[11px] font-mono text-zinc-400">({facture.tiersNIF})</span>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 block">
                  Mode de règlement
                </span>
                <div className="flex items-center gap-1.5">
                  {facture.paymentMethod === 'CASH' && (
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 flex items-center gap-1">
                      <Coins className="w-3 h-3" /> Espèces (Caisse 53)
                    </span>
                  )}
                  {facture.paymentMethod === 'BANK' && (
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 flex items-center gap-1">
                      <CreditCard className="w-3 h-3" /> Banque / Virement (512)
                    </span>
                  )}
                  {facture.paymentMethod === 'CREDIT' && (
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20">
                      À terme (Crédit)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Financial Amounts breakdown */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-zinc-850">
              <div className="bg-zinc-900/60 p-3 rounded-xl border border-zinc-850">
                <span className="text-[10px] uppercase font-bold text-zinc-500 block">Montant HT</span>
                <span className="text-sm sm:text-base font-mono font-bold text-zinc-200">
                  {facture.totalHT?.toLocaleString()} DA
                </span>
              </div>
              <div className="bg-zinc-900/60 p-3 rounded-xl border border-zinc-850">
                <span className="text-[10px] uppercase font-bold text-zinc-500 block">Montant TVA</span>
                <span className="text-sm sm:text-base font-mono font-bold text-zinc-200">
                  {facture.totalTVA?.toLocaleString()} DA
                </span>
              </div>
              <div className="bg-zinc-900/60 p-3 rounded-xl border border-zinc-850">
                <span className="text-[10px] uppercase font-bold text-zinc-500 block">Timbre fiscal</span>
                <span className="text-sm sm:text-base font-mono font-bold text-amber-400">
                  {facture.timbre > 0 ? `${facture.timbre.toLocaleString()} DA` : '0 DA'}
                </span>
              </div>
              <div className="bg-zinc-900/90 p-3 rounded-xl border border-zinc-800">
                <span className="text-[10px] uppercase font-bold text-zinc-400 block">Total TTC à comptabiliser</span>
                <span className="text-sm sm:text-base font-mono font-black text-emerald-400">
                  {facture.totalTTC?.toLocaleString()} DA
                </span>
              </div>
            </div>
          </div>

          {/* Synthèse Audit de toutes les lignes d'écritures */}
          <div className="bg-indigo-950/25 border border-indigo-500/30 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-400" />
                <span className="text-xs font-black uppercase tracking-wider text-indigo-200">
                  Audit Récapitulatif — Liste des Écritures à Enregistrer ({allAuditLines.length} lignes)
                </span>
              </div>
              <span className="text-[11px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-lg border border-emerald-500/20">
                Contrôle Partie Double : {proposition.isAllBalanced ? 'CONFORME (Débit = Crédit)' : 'À VÉRIFIER'}
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-indigo-500/20 bg-zinc-950/80">
              <table className="w-full text-xs text-start">
                <thead className="bg-zinc-900 text-[10px] font-black uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
                  <tr>
                    <th className="py-2 px-3 text-start">Journal</th>
                    <th className="py-2 px-3 text-start">Compte SCF</th>
                    <th className="py-2 px-3 text-start">Intitulé & Imputation</th>
                    <th className="py-2 px-3 text-end">Débit (DZD)</th>
                    <th className="py-2 px-3 text-end">Crédit (DZD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {allAuditLines.map((line, idx) => (
                    <tr key={idx} className="hover:bg-zinc-900/50">
                      <td className="py-2 px-3 font-mono font-bold text-[11px] text-indigo-300">{line.journal}</td>
                      <td className="py-2 px-3 font-mono font-black text-white">{line.compteNumero}</td>
                      <td className="py-2 px-3 text-zinc-300">{line.compteLibelle} <span className="text-zinc-500 text-[10px]">({line.role})</span></td>
                      <td className="py-2 px-3 text-end font-mono font-bold text-emerald-400">
                        {line.debit > 0 ? line.debit.toLocaleString('fr-DZ') : '—'}
                      </td>
                      <td className="py-2 px-3 text-end font-mono font-bold text-amber-400">
                        {line.credit > 0 ? line.credit.toLocaleString('fr-DZ') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Proposition Header */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-primary-400" />
                <h4 className="text-xs sm:text-sm font-black text-white uppercase tracking-wider">
                  Détail par Journal Comptable SCF
                </h4>
              </div>
              <span className="text-[11px] font-bold text-zinc-400">
                {proposition.ecritureReglement ? '2 Écritures générées (Facture + Règlement)' : '1 Écriture générée (Facture)'}
              </span>
            </div>
            <p className="text-xs text-zinc-400 font-medium leading-relaxed">
              Veuillez examiner ci-dessous le schéma des écritures en partie double avant validation finale. Ces écritures seront inscrites avec précision dans le Grand Livre et la Balance.
            </p>
          </div>

          {/* Cards of proposed entries */}
          <div className="space-y-4">
            {/* Entry 1: Invoice */}
            {renderEcritureCard(proposition.ecritureFacture, 1)}

            {/* Entry 2: Payment (if Cash or Bank) */}
            {proposition.ecritureReglement && renderEcritureCard(proposition.ecritureReglement, 2)}
          </div>

          {/* Info note & compliance */}
          <div className="bg-primary-500/5 border border-primary-500/15 rounded-2xl p-4 flex items-start gap-3 text-xs text-zinc-300">
            <ShieldCheck className="w-5 h-5 text-primary-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-black text-white block">Conformité avec le Système Comptable Financier Algérien</span>
              <p className="text-zinc-400 leading-relaxed font-medium">
                La validation générera automatiquement l'imputation définitive des comptes, mettra à jour en direct le Grand Livre, le Chiffre d'Affaires de la déclaration fiscale <strong className="text-zinc-200">G50</strong> (série TVA collectée/déductible), et équilibrera votre <strong className="text-zinc-200">Bilan / TCR</strong>.
              </p>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4.5 bg-zinc-950 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
            <span>Total Débit: <strong className="text-emerald-400">{proposition.totalGeneralDebit.toLocaleString()} DA</strong></span>
            <span>•</span>
            <span>Total Crédit: <strong className="text-amber-400">{proposition.totalGeneralCredit.toLocaleString()} DA</strong></span>
            {proposition.isAllBalanced && (
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                <CheckCircle2 className="w-3 h-3" /> Équilibre Parfait
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="px-5 py-2.5 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 hover:text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
            >
              {canConfirm ? 'Retour / Modifier' : 'Fermer'}
            </button>
            {canConfirm && (
              <button
                type="button"
                onClick={onConfirm}
                disabled={isProcessing}
                className={`px-5 py-2.5 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer ${
                  isProcessing
                    ? 'bg-emerald-600/50 cursor-not-allowed opacity-80 shadow-none'
                    : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/20 active:scale-95'
                }`}
              >
                {isProcessing ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Comptabilisation en cours...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{confirmButtonLabel || 'Confirmer l\'Audit & Comptabiliser dans le SCF'}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
