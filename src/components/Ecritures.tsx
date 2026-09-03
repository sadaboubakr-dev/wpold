/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Ecriture, EcritureLigne, Compte } from '../types';
import { Plus, Trash2, Check, AlertTriangle, Search, Info, X, Calculator, Pencil } from 'lucide-react';

interface EcrituresProps {
  ecritures: Ecriture[];
  comptes: Compte[];
  onAddOrUpdateEcriture: (ecriture: any) => Promise<boolean>;
  onDeleteEcriture: (id: string) => Promise<boolean>;
}

export default function Ecritures({ ecritures, comptes, onAddOrUpdateEcriture, onDeleteEcriture }: EcrituresProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedJournal, setSelectedJournal] = useState<string>('ALL');
  const [editingEcriture, setEditingEcriture] = useState<Ecriture | null>(null);
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    confirmBtnClass?: string;
    icon?: 'danger' | 'warning' | 'primary';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirmer',
    confirmBtnClass: 'bg-danger hover:bg-danger/90 text-white shadow-danger/15',
    icon: 'danger',
    onConfirm: () => {},
  });

  // Form states
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [pieceRef, setPieceRef] = useState('');
  const [libelle, setLibelle] = useState('');
  const [journal, setJournal] = useState<'ACHAT' | 'VENTE' | 'BANQUE' | 'CAISSE' | 'OD' | 'STOCKS'>('OD');
  const [lignes, setLignes] = useState<EcritureLigne[]>([
    { compteNumero: '', debit: 0, credit: 0 },
    { compteNumero: '', debit: 0, credit: 0 }
  ]);

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const totalDebits = lignes.reduce((sum, l) => sum + (Number(l.debit) || 0), 0);
  const totalCredits = lignes.reduce((sum, l) => sum + (Number(l.credit) || 0), 0);
  const difference = Math.abs(totalDebits - totalCredits);

  const handleAddLine = () => {
    setLignes([...lignes, { compteNumero: '', debit: 0, credit: 0 }]);
  };

  const handleRemoveLine = (index: number) => {
    if (lignes.length <= 2) {
      setErrorMsg('Une écriture doit comporter au moins deux lignes.');
      return;
    }
    const newLignes = [...lignes];
    newLignes.splice(index, 1);
    setLignes(newLignes);
    setErrorMsg('');
  };

  const handleLineChange = (index: number, field: keyof EcritureLigne, value: any) => {
    const newLignes = [...lignes];
    
    if (field === 'compteNumero') {
      newLignes[index].compteNumero = value;
    } else if (field === 'debit') {
      const val = parseFloat(value) || 0;
      newLignes[index].debit = val;
      if (val > 0) newLignes[index].credit = 0; // standard accounting: line can only be debit OR credit
    } else if (field === 'credit') {
      const val = parseFloat(value) || 0;
      newLignes[index].credit = val;
      if (val > 0) newLignes[index].debit = 0; // standard accounting
    }

    setLignes(newLignes);
  };

  const handleOpenNew = () => {
    setDate(new Date().toISOString().split('T')[0]);
    setPieceRef('');
    setLibelle('');
    setJournal('OD');
    setLignes([
      { compteNumero: '', debit: 0, credit: 0 },
      { compteNumero: '', debit: 0, credit: 0 }
    ]);
    setErrorMsg('');
    setSuccessMsg('');
    setEditingEcriture(null);
    setIsFormOpen(true);
  };

  const handleEditClick = (ecr: Ecriture) => {
    const totalEcriture = ecr.lignes?.reduce((acc, l) => acc + (Number(l.debit) || 0), 0) || 0;

    setConfirmState({
      isOpen: true,
      title: "Confirmation de modification d'écriture",
      message: `Êtes-vous sûr de vouloir modifier l'écriture comptable « ${ecr.libelle} » (${ecr.pieceRef ? 'Réf: ' + ecr.pieceRef + ' • ' : ''}Journal: ${ecr.journal} • Date: ${ecr.date} • Total: ${totalEcriture.toLocaleString()} DA) ?\n\nCette action vous permettra d'éditer les imputations comptables. Les modifications enregistrées auront un impact direct sur le Grand Livre, la Balance, le Bilan et le TCR.`,
      confirmText: 'Confirmer et Modifier',
      confirmBtnClass: 'bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20',
      icon: 'primary',
      onConfirm: () => {
        setEditingEcriture(ecr);
        setDate(ecr.date);
        setPieceRef(ecr.pieceRef || '');
        setLibelle(ecr.libelle);
        setJournal(ecr.journal);
        setLignes(ecr.lignes.map(l => ({
          compteNumero: l.compteNumero,
          debit: l.debit,
          credit: l.credit
        })));
        setErrorMsg('');
        setSuccessMsg('');
        setIsFormOpen(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!libelle.trim()) {
      setErrorMsg('Veuillez renseigner le libellé de l\'écriture.');
      return;
    }

    // Filter out rows that are entirely empty or incomplete
    const validLignes = lignes.filter(l => l.compteNumero && (l.debit > 0 || l.credit > 0));
    if (validLignes.length < 2) {
      setErrorMsg('Veuillez remplir au moins 2 lignes d\'écritures valides avec numéro de compte et débit ou crédit.');
      return;
    }

    if (difference > 0.01) {
      setErrorMsg(`L'écriture n'est pas équilibrée. Écart: ${difference.toFixed(2)} DA (Débits: ${totalDebits.toFixed(2)}, Crédits: ${totalCredits.toFixed(2)})`);
      return;
    }

    const newEcriture = {
      id: editingEcriture ? editingEcriture.id : 'ecr-' + Date.now(),
      date,
      pieceRef,
      libelle: libelle.trim(),
      journal,
      lignes: validLignes
    };

    const success = await onAddOrUpdateEcriture(newEcriture);
    if (success) {
      setSuccessMsg(editingEcriture ? 'Écriture mise à jour avec succès dans le Grand Livre !' : 'Écriture enregistrée avec succès dans le Grand Livre !');
      setTimeout(() => {
        setIsFormOpen(false);
        setSuccessMsg('');
        setEditingEcriture(null);
      }, 1000);
    } else {
      setErrorMsg('Une erreur est survenue lors de l\'enregistrement de l\'écriture.');
    }
  };

  const handleDelete = (id: string) => {
    setConfirmState({
      isOpen: true,
      title: 'Supprimer l\'écriture comptable',
      message: 'Êtes-vous sûr de vouloir supprimer cette écriture ? Cela aura un impact immédiat sur le Grand Livre, le Bilan et le TCR.',
      confirmText: 'Supprimer',
      confirmBtnClass: 'bg-danger hover:bg-danger/90 text-white shadow-lg shadow-danger/15',
      icon: 'danger',
      onConfirm: async () => {
        setErrorMsg('');
        const success = await onDeleteEcriture(id);
        if (success) {
          setSuccessMsg('Écriture supprimée.');
          setTimeout(() => setSuccessMsg(''), 2000);
        } else {
          setErrorMsg('Une erreur est survenue lors de la suppression.');
        }
      }
    });
  };

  // Filter journal entries
  const filteredEcritures = ecritures.filter(e => {
    const matchesJournal = selectedJournal === 'ALL' || e.journal === selectedJournal;
    const matchesSearch = e.libelle.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          e.pieceRef.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          e.lignes.some(l => l.compteNumero.includes(searchTerm));
    return matchesJournal && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-black dark: tracking-tight flex items-center gap-2">
            <Calculator className="w-7 h-7 text-primary" />
            Saisie d'Écritures & Journaux
          </h1>
          <p className="text-sm text-zinc-400 font-medium">
            Saisissez manuellement vos écritures comptables selon le principe de la partie double du SCF algérien.
          </p>
        </div>
        <button
          onClick={handleOpenNew}
          className="inline-flex items-center justify-center px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-primary/20 gap-2 cursor-pointer active:scale-95"
        >
          <Plus className="w-4 h-4" />
          Saisir une Écriture (Partie Double)
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 bg-danger/10 text-danger rounded-2xl text-xs font-bold border border-danger/20 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-success/10 text-success rounded-2xl text-xs font-bold border border-success/20 flex items-center gap-3">
          <Check className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Manual Entry Form */}
      {isFormOpen && (
        <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 overflow-hidden animate-scale-in">
          <div className="bg-zinc-950 px-6 py-4.5 flex justify-between items-center text-white border-b border-zinc-800/60">
            <h3 className="font-black text-sm uppercase tracking-wider text-[#007A3D] dark:text-[#007A3D] flex items-center gap-2">
              <Calculator className="w-5 h-5 text-primary" />
              {editingEcriture ? 'Modification de l\'Écriture Comptable' : 'Saisie d\'une Nouvelle Écriture Comptable'}
            </h3>
            <button onClick={() => { setIsFormOpen(false); setEditingEcriture(null); }} className="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-zinc-850 transition-colors cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Headers */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Date d'opération</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Journal de destination</label>
                <select
                  value={journal}
                  onChange={(e) => setJournal(e.target.value as any)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold"
                >
                  <option value="OD" className="font-semibold text-zinc-900">OD - Opérations Diverses</option>
                  <option value="ACHAT" className="font-semibold text-zinc-900">ACHAT - Journal des Achats</option>
                  <option value="VENTE" className="font-semibold text-zinc-900">VENTE - Journal des Ventes</option>
                  <option value="BANQUE" className="font-semibold text-zinc-900">BANQUE - Journal de Banque</option>
                  <option value="CAISSE" className="font-semibold text-zinc-900">CAISSE - Journal de Caisse</option>
                  <option value="STOCKS" className="font-semibold text-zinc-900">STOCKS - Journal des Stocks & Magasins</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Pièce de référence (N° Chèque, facture...)</label>
                <input
                  type="text"
                  placeholder="Ex: CHQ-5120-43"
                  value={pieceRef}
                  onChange={(e) => setPieceRef(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Libellé de l'écriture</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Règlement fournisseur Boulangerie"
                  value={libelle}
                  onChange={(e) => setLibelle(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold"
                />
              </div>
            </div>

            {/* Double Entry Lines */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-black uppercase tracking-wider text-zinc-500">Lignes d'écriture comptable</h4>
                <button
                  type="button"
                  onClick={handleAddLine}
                  className="text-xs text-primary hover:text-primary/80 font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Ajouter une ligne
                </button>
              </div>

              <div className="border border-zinc-850 rounded-2xl overflow-hidden bg-zinc-950/20">
                <table className="w-full border-collapse text-start text-xs text-zinc-300">
                  <thead className="bg-zinc-900/50 text-[10px] font-black uppercase text-zinc-400 border-b border-zinc-850 tracking-wider">
                    <tr>
                      <th className="px-4 py-2.5 w-1/2">Compte SCF</th>
                      <th className="px-4 py-2.5 text-end w-1/4">Débit (DA)</th>
                      <th className="px-4 py-2.5 text-end w-1/4">Crédit (DA)</th>
                      <th className="px-4 py-2.5 text-center w-12">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/40">
                    {lignes.map((line, index) => (
                      <tr key={index} className="hover:bg-zinc-800/20 transition-all">
                        <td className="px-4 py-3">
                          <select
                            value={line.compteNumero}
                            required
                            onChange={(e) => handleLineChange(index, 'compteNumero', e.target.value)}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold"
                          >
                            <option value="" className="text-zinc-500">-- Sélectionner un compte --</option>
                            {comptes.map(c => (
                              <option key={c.numero} value={c.numero} className="text-zinc-900 font-bold">
                                {c.numero} - {c.libelle}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min="0"
                            placeholder="0.00"
                            value={line.debit || ''}
                            onChange={(e) => handleLineChange(index, 'debit', e.target.value)}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2 text-xs text-end font-mono text-zinc-100 focus:outline-none focus:border-primary font-bold"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min="0"
                            placeholder="0.00"
                            value={line.credit || ''}
                            onChange={(e) => handleLineChange(index, 'credit', e.target.value)}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2 text-xs text-end font-mono text-zinc-100 focus:outline-none focus:border-primary font-bold"
                          />
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveLine(index)}
                            className="text-danger hover:text-danger/80 p-1.5 rounded-lg hover:bg-zinc-800/50 transition-all cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Balancing Footer */}
            <div className="flex flex-col sm:flex-row items-center justify-between p-4 bg-zinc-950/40 rounded-2xl border border-zinc-850 gap-4 shadow-inner">
              <div className="text-[11px] text-zinc-500 flex items-center gap-2 font-medium">
                <Info className="w-5 h-5 text-primary shrink-0" />
                <span>Le principe fondamental de la comptabilité SCF impose l'équilibrage total des débits et des crédits.</span>
              </div>
              <div className="flex gap-6 text-xs uppercase tracking-wider font-black">
                <div className="text-end">
                  <span className="text-zinc-500 block text-[9px] mb-0.5">Total Débit :</span>
                  <span className="font-mono text-sm text-zinc-100">{totalDebits?.toLocaleString()} DA</span>
                </div>
                <div className="text-end">
                  <span className="text-zinc-500 block text-[9px] mb-0.5">Total Crédit :</span>
                  <span className="font-mono text-sm text-zinc-100">{totalCredits?.toLocaleString()} DA</span>
                </div>
                <div className="text-end border-s border-zinc-800 ps-6">
                  <span className="text-zinc-500 block text-[9px] mb-0.5">Écart :</span>
                  <span className={`font-mono text-sm ${difference < 0.01 ? 'text-success' : 'text-danger'}`}>
                    {difference?.toLocaleString()} DA
                  </span>
                </div>
              </div>
            </div>

             {/* Form Actions */}
            <div className="flex justify-end gap-3 pt-5 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => { setIsFormOpen(false); setEditingEcriture(null); }}
                className="px-5 py-2.5 bg-zinc-850 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={difference >= 0.01}
                className={`px-5 py-2.5 text-xs font-black uppercase tracking-wider rounded-xl shadow-lg transition-all flex items-center gap-2 ${
                  difference < 0.01 
                    ? 'bg-success hover:bg-success/90 shadow-success/15 text-white cursor-pointer' 
                    : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-850'
                }`}
              >
                {editingEcriture ? 'Mettre à jour l\'Écriture' : 'Enregistrer l\'Écriture'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter and search bar */}
      <div className="bg-zinc-900/40 backdrop-blur-md p-4.5 rounded-2xl border border-zinc-800/80 shadow-lg space-y-3">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute start-3.5 top-3 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Rechercher par libellé, pièce ou numéro de compte..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full ps-10 pe-4 py-2.5 bg-zinc-950 border border-zinc-850 rounded-xl text-zinc-100 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-semibold"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none items-center">
            <button
              onClick={() => setSelectedJournal('ALL')}
              className={`px-3.5 py-2 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer border ${
                selectedJournal === 'ALL'
                  ? 'bg-primary/10 text-primary border-primary/20 shadow-md shadow-primary/5'
                  : 'bg-zinc-950 border-zinc-850 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Tous Journaux
            </button>
            {['OD', 'ACHAT', 'VENTE', 'BANQUE', 'CAISSE', 'STOCKS'].map((j) => (
              <button
                key={j}
                onClick={() => setSelectedJournal(j)}
                className={`px-3.5 py-2 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer border ${
                  selectedJournal === j
                    ? 'bg-primary/10 text-primary border-primary/20 shadow-md'
                    : 'bg-zinc-950 border-zinc-850 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {j}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Journal Entries List */}
      <div className="space-y-4">
        {filteredEcritures.length > 0 ? (
          filteredEcritures.map((ecr) => {
            const sumLines = ecr.lignes.reduce((sum, l) => sum + l.debit, 0);
            return (
              <div key={ecr.id} className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-md overflow-hidden transition-all hover:border-zinc-700/80">
                {/* Header of Entry */}
                <div className="bg-zinc-950/30 px-5 py-4 border-b border-zinc-800/60 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-zinc-500 font-bold">{ecr.date}</span>
                    <span className="h-1 w-1 rounded-full bg-zinc-850" />
                    <span className="px-2.5 py-1 text-[9px] font-black uppercase tracking-wider bg-primary/10 text-primary rounded-lg border border-primary/20">
                      {ecr.journal}
                    </span>
                    {ecr.id.startsWith('ecr-auto-') && (
                      <span className="px-2.5 py-1 text-[9px] font-black uppercase tracking-wider bg-warning/10 text-warning rounded-lg border border-warning/20">
                        Automatique
                      </span>
                    )}
                    {ecr.pieceRef && (
                      <span className="px-2.5 py-1 text-[9px] font-mono font-bold bg-zinc-850 text-zinc-400 rounded-lg border border-zinc-800">
                        Réf: {ecr.pieceRef}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <span className="text-zinc-500 font-medium">Total:</span>
                      <span className="font-mono font-extrabold text-zinc-200">{sumLines?.toLocaleString()} DA</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleEditClick(ecr)}
                        className="p-1.5 hover:text-success hover:bg-zinc-800 rounded-lg transition-colors text-zinc-500 cursor-pointer"
                        title="Modifier cette écriture"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(ecr.id)}
                        className="p-1.5 hover:text-danger hover:bg-zinc-800 rounded-lg transition-colors text-zinc-500 cursor-pointer"
                        title="Supprimer cette écriture"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Body/Lines */}
                <div className="p-4.5">
                  <div className="font-bold text-[#808487] text-sm mb-3.5 ps-3.5 border-s-3 border-primary">
                    {ecr.libelle}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-start text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-zinc-800/60 text-zinc-500 uppercase tracking-wider font-black text-[9px] pb-2">
                          <th className="pb-2 w-1/3 ps-2">Compte SCF</th>
                          <th className="pb-2 w-1/3">Intitulé du compte</th>
                          <th className="pb-2 text-end w-1/6">Débit (DA)</th>
                          <th className="pb-2 text-end w-1/6 pe-2">Crédit (DA)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/30 text-zinc-350">
                        {ecr.lignes.map((line, lIdx) => {
                          const matchingAccount = comptes.find(c => c.numero === line.compteNumero);
                          return (
                            <tr key={lIdx} className="hover:bg-zinc-800/10">
                              <td className="py-2.5 ps-2 font-mono text-zinc-200 font-bold">
                                {line.compteNumero}
                              </td>
                              <td className="py-2.5 text-zinc-400 font-medium">
                                {matchingAccount ? matchingAccount.libelle : 'Compte Inconnu'}
                              </td>
                              <td className="py-2.5 text-end font-mono font-bold text-zinc-100">
                                {line.debit > 0 ? line.debit?.toLocaleString() : '-'}
                              </td>
                              <td className="py-2.5 text-end font-mono font-bold text-zinc-100 pe-2">
                                {line.credit > 0 ? line.credit?.toLocaleString() : '-'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-zinc-900/40 border border-zinc-800/60 rounded-2xl p-12 text-center text-zinc-500 font-bold">
            Aucune écriture comptable enregistrée dans cette catégorie.
          </div>
        )}
      </div>

      {confirmState.isOpen && (
        <div className="p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-zinc-900 rounded-2xl shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 border border-zinc-800/80 max-w-md w-full overflow-hidden animate-scale-in">
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-xl shrink-0 border ${
                  confirmState.icon === 'primary'
                    ? 'bg-primary/10 text-primary border-primary/20'
                    : 'bg-danger/10 text-danger border-danger/20'
                }`}>
                  {confirmState.icon === 'primary' ? (
                    <Pencil className="w-6 h-6 animate-pulse" />
                  ) : (
                    <AlertTriangle className="w-6 h-6 animate-pulse" />
                  )}
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-black text-[#007A3D] dark:text-[#007A3D] uppercase tracking-wider">{confirmState.title}</h3>
                  <p className="text-xs text-zinc-400 font-medium leading-relaxed whitespace-pre-line">{confirmState.message}</p>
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
                className={`px-4.5 py-2.5 text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer transition-all ${
                  confirmState.confirmBtnClass || 'bg-danger hover:bg-danger/90 text-white shadow-lg shadow-danger/15'
                }`}
              >
                {confirmState.confirmText || 'Confirmer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
