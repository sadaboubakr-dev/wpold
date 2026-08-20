/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Compte } from '../types';
import { Search, Plus, Trash2, Pencil, Check, X, BookOpen, AlertCircle } from 'lucide-react';

interface PlanComptableProps {
  comptes: Compte[];
  onAddOrUpdateCompte: (compte: Compte) => Promise<boolean>;
  onDeleteCompte: (numero: string) => Promise<boolean>;
}

export default function PlanComptable({ comptes, onAddOrUpdateCompte, onDeleteCompte }: PlanComptableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState<number | 'ALL'>('ALL');
  
  // Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [numero, setNumero] = useState('');
  const [libelle, setLibelle] = useState('');
  const [classe, setClasse] = useState(1);
  const [editingCompte, setEditingCompte] = useState<Compte | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Confirmation dialog state
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const classes = [
    { num: 1, label: 'Classe 1: Comptes de capitaux' },
    { num: 2, label: 'Classe 2: Comptes d\'immobilisations' },
    { num: 3, label: 'Classe 3: Comptes de stocks' },
    { num: 4, label: 'Classe 4: Comptes de tiers' },
    { num: 5, label: 'Classe 5: Comptes financiers' },
    { num: 6, label: 'Classe 6: Comptes de charges' },
    { num: 7, label: 'Classe 7: Comptes de produits' },
  ];

  const filteredComptes = comptes.filter((c) => {
    const matchesSearch = 
      c.numero.includes(searchTerm) || 
      c.libelle.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesClass = selectedClass === 'ALL' || c.classe === selectedClass;
    return matchesSearch && matchesClass;
  });

  const handleEdit = (compte: Compte) => {
    setEditingCompte(compte);
    setNumero(compte.numero);
    setLibelle(compte.libelle);
    setClasse(compte.classe);
    setIsFormOpen(true);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleOpenNew = () => {
    setEditingCompte(null);
    setNumero('');
    setLibelle('');
    setClasse(1);
    setIsFormOpen(true);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!numero.trim() || !libelle.trim()) {
      setErrorMsg('Veuillez remplir tous les champs requis.');
      return;
    }

    if (!/^\d+$/.test(numero)) {
      setErrorMsg('Le numéro de compte doit être composé uniquement de chiffres.');
      return;
    }

    // Class validation against number
    const firstDigit = parseInt(numero[0]);
    if (firstDigit !== classe) {
      setErrorMsg(`Le numéro de compte doit commencer par le chiffre de la classe choisie (${classe}).`);
      return;
    }

    const success = await onAddOrUpdateCompte({
      numero: numero.trim(),
      libelle: libelle.trim(),
      classe
    });

    if (success) {
      setSuccessMsg(editingCompte ? 'Compte modifié avec succès !' : 'Nouveau compte ajouté avec succès !');
      setTimeout(() => {
        setIsFormOpen(false);
        setNumero('');
        setLibelle('');
        setEditingCompte(null);
        setSuccessMsg('');
      }, 1000);
    } else {
      setErrorMsg('Une erreur est survenue lors de l\'enregistrement.');
    }
  };

  const handleDelete = (num: string) => {
    setConfirmState({
      isOpen: true,
      title: 'Supprimer le compte',
      message: `Êtes-vous sûr de vouloir supprimer le compte ${num} du plan comptable général ? Cela aura un impact sur la saisie future des écritures.`,
      onConfirm: async () => {
        setErrorMsg('');
        const success = await onDeleteCompte(num);
        if (!success) {
          setErrorMsg('Impossible de supprimer ce compte car il est probablement utilisé dans des écritures.');
        } else {
          setSuccessMsg('Compte supprimé avec succès.');
          setTimeout(() => setSuccessMsg(''), 2000);
        }
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-black dark: tracking-tight flex items-center gap-2">
            <BookOpen className="w-7 h-7 text-primary" />
            Plan Comptable Général (SCF)
          </h1>
          <p className="text-sm text-zinc-400 font-medium">
            Consultez, modifiez et enrichissez la nomenclature des comptes du Système Comptable Financier algérien.
          </p>
        </div>
        <button
          onClick={handleOpenNew}
          className="inline-flex items-center justify-center px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-primary/20 gap-2 cursor-pointer active:scale-95"
        >
          <Plus className="w-4 h-4" />
          Nouveau Compte
        </button>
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

      {/* Filter and search bar */}
      <div className="bg-zinc-900/40 backdrop-blur-md p-4.5 rounded-2xl border border-zinc-800/80 shadow-lg space-y-3">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute start-3.5 top-3.5 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Rechercher par numéro ou libellé de compte..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full ps-10 pe-4 py-2.5 bg-zinc-950 border border-zinc-850 rounded-xl text-zinc-100 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-semibold"
            />
          </div>
          <div className="flex flex-wrap gap-1.5 items-center">
            <button
              onClick={() => setSelectedClass('ALL')}
              className={`px-3.5 py-2 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer border ${
                selectedClass === 'ALL'
                  ? 'bg-primary/10 text-primary border-primary/20 shadow-md shadow-primary/5'
                  : 'bg-zinc-950 border-zinc-850 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Tous
            </button>
            {[1, 2, 3, 4, 5, 6, 7].map((cls) => (
              <button
                key={cls}
                onClick={() => setSelectedClass(cls)}
                className={`px-3.5 py-2 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer border ${
                  selectedClass === cls
                    ? 'bg-primary/10 text-primary border-primary/20 shadow-md'
                    : 'bg-zinc-950 border-zinc-850 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Cl {cls}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Add / Edit Form Modal-like card */}
      {isFormOpen && (
        <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 p-6 rounded-2xl shadow-xl animate-scale-in">
          <div className="flex justify-between items-center mb-5 pb-3 border-b border-zinc-800/60">
            <h3 className="font-black text-sm uppercase tracking-wider text-[#686A6C] dark:text-[#686A6C]">
              {editingCompte ? `Modifier le Compte: ${editingCompte.numero}` : 'Ajouter un Nouveau Compte SCF'}
            </h3>
            <button
              onClick={() => setIsFormOpen(false)}
              className="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-zinc-850 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-5 items-end">
            <div>
              <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Classe de compte</label>
              <select
                value={classe}
                onChange={(e) => {
                  setClasse(parseInt(e.target.value));
                  if (!editingCompte) setNumero(e.target.value);
                }}
                disabled={!!editingCompte}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold"
              >
                {classes.map((cls) => (
                  <option key={cls.num} value={cls.num} className="text-zinc-900 font-bold">
                    {cls.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Numéro de Compte (SCF)</label>
              <input
                type="text"
                placeholder={`Ex: ${classe}01`}
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
                disabled={!!editingCompte}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono"
              />
            </div>
            <div className="md:col-span-2 flex gap-3">
              <div className="flex-1">
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Intitulé / Libellé du compte</label>
                <input
                  type="text"
                  placeholder="Ex: Capital social, Clients..."
                  value={libelle}
                  onChange={(e) => setLibelle(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-2.5 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold"
                />
              </div>
              <div className="flex gap-1.5 self-end">
                <button
                  type="submit"
                  className="bg-success hover:bg-success/90 text-white p-3 rounded-xl text-xs font-black uppercase tracking-wider self-end flex items-center justify-center h-10 w-11 shadow-lg shadow-success/15 cursor-pointer"
                  title="Enregistrer"
                >
                  <Check className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="bg-zinc-850 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white p-3 rounded-xl text-xs font-black uppercase tracking-wider self-end flex items-center justify-center h-10 w-11 cursor-pointer"
                  title="Annuler"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Grid of Classes overview and Accounts Table */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Classes quick list */}
        <div className="lg:col-span-1 space-y-2">
          <div className="bg-zinc-900/40 backdrop-blur-md p-4.5 rounded-2xl border border-zinc-800/80 shadow-md">
            <h3 className="font-black text-[#686A6C] dark:text-[#686A6C] text-xs uppercase tracking-wider mb-3.5">Synthèse par Classe</h3>
            <div className="space-y-1.5">
              {classes.map((cls) => {
                const count = comptes.filter(c => c.classe === cls.num).length;
                return (
                  <button
                    key={cls.num}
                    onClick={() => setSelectedClass(cls.num)}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs text-start transition-all cursor-pointer ${
                      selectedClass === cls.num
                        ? 'bg-primary/10 border border-primary/20 text-primary font-black shadow-inner'
                        : 'hover:bg-zinc-800/30 text-zinc-400 hover:text-zinc-200 border border-transparent'
                    }`}
                  >
                    <span className="truncate font-semibold">{cls.label}</span>
                    <span className="bg-zinc-950 text-zinc-400 font-bold font-mono px-2 py-0.5 rounded-lg border border-zinc-850 text-[10px]">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Accounts table */}
        <div className="lg:col-span-3 bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start text-xs text-zinc-350">
              <thead className="bg-zinc-950/40 text-[10px] font-black uppercase text-zinc-400 border-b border-zinc-800/60 tracking-wider">
                <tr>
                  <th scope="col" className="px-6 py-4">N° Compte (SCF)</th>
                  <th scope="col" className="px-6 py-4">Classe</th>
                  <th scope="col" className="px-6 py-4">Intitulé / Libellé</th>
                  <th scope="col" className="px-6 py-4 text-end">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/30">
                {filteredComptes.length > 0 ? (
                  filteredComptes.map((compte) => (
                    <tr key={compte.numero} className="hover:bg-zinc-800/20 transition-all">
                      <td className="px-6 py-4 font-mono text-zinc-100 font-extrabold text-sm">{compte.numero}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-zinc-950 px-2.5 py-1 text-[10px] font-black uppercase text-primary border border-primary/10">
                          Classe {compte.classe}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-zinc-300 font-medium">{compte.libelle}</td>
                      <td className="px-6 py-4 text-end">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => handleEdit(compte)}
                            className="p-1.5 hover:text-success hover:bg-zinc-850 rounded-lg transition-colors text-zinc-500 cursor-pointer"
                            title="Modifier"
                          >
                            <Pencil className="w-4.5 h-4.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(compte.numero)}
                            className="p-1.5 hover:text-danger hover:bg-zinc-850 rounded-lg transition-colors text-zinc-500 cursor-pointer"
                            title="Supprimer"
                          >
                            <Trash2 className="w-4.5 h-4.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-zinc-500 font-bold">
                      Aucun compte ne correspond à votre recherche.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmState.isOpen && (
        <div className="p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-zinc-900 rounded-2xl shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 border border-zinc-800/80 max-w-md w-full overflow-hidden animate-scale-in">
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-danger/10 rounded-xl text-danger shrink-0 border border-danger/20">
                  <AlertCircle className="w-6 h-6 animate-pulse" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider">{confirmState.title}</h3>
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
                className="px-4.5 py-2.5 bg-danger hover:bg-danger/90 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg shadow-danger/15 cursor-pointer transition-all"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
