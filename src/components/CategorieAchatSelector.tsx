/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  CATEGORIES_FACTURE_ACHAT, 
  GROUPES_CATEGORIES_ACHAT, 
  getCategorieAchat, 
  CategorieFactureAchat 
} from '../data/categoriesFactureAchat';
import { Tag, BookOpen, ChevronDown, CheckCircle, Info, Sparkles, Layers } from 'lucide-react';

interface CategorieAchatSelectorProps {
  selectedCategorieId: string;
  onSelectCategorie: (id: string) => void;
  onOpenGuide: () => void;
}

export const CategorieAchatSelector: React.FC<CategorieAchatSelectorProps> = ({
  selectedCategorieId,
  onSelectCategorie,
  onOpenGuide
}) => {
  const currentCategory = getCategorieAchat(selectedCategorieId) || CATEGORIES_FACTURE_ACHAT[0];
  const [selectedGroupTab, setSelectedGroupTab] = useState<'ALL' | 'STOCKED' | 'CHARGES' | 'INVESTISSEMENT'>(currentCategory.groupeId);

  return (
    <div className="bg-zinc-950/50 rounded-2xl border border-zinc-800 p-5 space-y-4 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-500/10 text-primary-400 border border-primary-500/20">
            <Tag className="w-4.5 h-4.5" />
          </span>
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-zinc-100 flex items-center gap-2">
              Catégorie de la Facture d'Achat (SCF)
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-bold">
                Classification SCF
              </span>
            </h4>
            <p className="text-[11px] text-zinc-400 font-medium">
              Détermine automatiquement les comptes de charge (6), stock (38) ou immobilisation (2), la TVA déductible et le fournisseur (401/404).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenGuide}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-850 text-zinc-300 hover:text-white border border-zinc-800 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm self-start sm:self-auto"
        >
          <BookOpen className="w-3.5 h-3.5 text-primary-400" />
          <span>Guide de classification SCF</span>
        </button>
      </div>

      {/* Group selector tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
        {GROUPES_CATEGORIES_ACHAT.map(grp => {
          const isGroupActive = currentCategory.groupeId === grp.id;
          return (
            <button
              key={grp.id}
              type="button"
              onClick={() => {
                setSelectedGroupTab(grp.id as any);
                // If current category is not in this group, select first of group
                const firstOfGroup = CATEGORIES_FACTURE_ACHAT.find(c => c.groupeId === grp.id);
                if (firstOfGroup) {
                  onSelectCategorie(firstOfGroup.id);
                }
              }}
              className={`p-3 rounded-xl border text-start transition-all cursor-pointer flex flex-col justify-between ${
                isGroupActive
                  ? `${grp.classes} ring-1 ring-primary/40 shadow-sm`
                  : 'bg-zinc-900/40 border-zinc-850 hover:bg-zinc-900 text-zinc-400'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Groupe {grp.numero}
                </span>
                {isGroupActive && <CheckCircle className="w-3.5 h-3.5 text-current shrink-0" />}
              </div>
              <div className="text-xs font-bold text-zinc-200 mt-1 line-clamp-1">
                {grp.id === 'STOCKED' && '1. Achats stockés (Classe 38/3)'}
                {grp.id === 'CHARGES' && '2. Charges & Services (Classe 6)'}
                {grp.id === 'INVESTISSEMENT' && '3. Investissements (Classe 2)'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Category Dropdown / Selector within group */}
      <div className="space-y-2">
        <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-400">
          Compte SCF d'imputation directe
        </label>
        <div className="relative">
          <select
            value={currentCategory.id}
            onChange={(e) => onSelectCategorie(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs text-zinc-100 font-bold focus:outline-none focus:border-primary appearance-none cursor-pointer pe-10"
          >
            {GROUPES_CATEGORIES_ACHAT.map(grp => (
              <optgroup key={grp.id} label={grp.titre}>
                {CATEGORIES_FACTURE_ACHAT.filter(c => c.groupeId === grp.id).map(cat => (
                  <option key={cat.id} value={cat.id}>
                    Compte {cat.compteNumero} - {cat.nom} {cat.sousGroupe ? `(${cat.sousGroupe})` : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-zinc-400 absolute end-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Selected Category Details Card */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-2.5">
          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-1 rounded-lg font-mono text-xs font-black ${currentCategory.badgeBg} ${currentCategory.badgeText} border ${currentCategory.badgeBorder}`}>
              Compte {currentCategory.compteNumero}
            </span>
            <span className="text-xs font-bold text-zinc-100">
              {currentCategory.nom}
            </span>
          </div>
          <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 bg-zinc-800/80 px-2.5 py-1 rounded-lg">
            Classe {currentCategory.classe} SCF
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 block">
              Nature & Utilisation :
            </span>
            <p className="text-zinc-300 font-medium leading-relaxed">
              {currentCategory.description}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 block">
              Exemples typiques :
            </span>
            <p className="text-emerald-400/90 font-medium italic leading-relaxed">
              "{currentCategory.exemples}"
            </p>
          </div>
        </div>

        {/* Automatic SCF Accounting Schema Preview */}
        <div className="bg-zinc-950/70 rounded-xl p-3 border border-zinc-850 space-y-1.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-primary-400" />
            Écriture automatique générée lors de la comptabilisation :
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-mono text-[11px]">
            <div className="p-2 bg-zinc-900 rounded-lg border border-zinc-800">
              <span className="text-[9px] text-zinc-500 uppercase tracking-wide block font-sans font-bold">Débit (Montant HT)</span>
              <span className="font-bold text-zinc-200">Compte {currentCategory.compteNumero}</span>
              <span className="text-[10px] text-zinc-400 block truncate">{currentCategory.nom}</span>
            </div>
            <div className="p-2 bg-zinc-900 rounded-lg border border-zinc-800">
              <span className="text-[9px] text-zinc-500 uppercase tracking-wide block font-sans font-bold">Débit (Montant TVA)</span>
              <span className="font-bold text-zinc-200">Compte {currentCategory.compteTva}</span>
              <span className="text-[10px] text-zinc-400 block truncate">{currentCategory.compteTvaNom}</span>
            </div>
            <div className="p-2 bg-zinc-900 rounded-lg border border-zinc-800">
              <span className="text-[9px] text-zinc-500 uppercase tracking-wide block font-sans font-bold">Crédit (Montant TTC)</span>
              <span className="font-bold text-zinc-200">Compte {currentCategory.compteContrepartie}</span>
              <span className="text-[10px] text-zinc-400 block truncate">{currentCategory.compteContrepartieNom}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
