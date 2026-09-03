/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  CATEGORIES_FACTURE_ACHAT, 
  GROUPES_CATEGORIES_ACHAT, 
  CategorieFactureAchat 
} from '../data/categoriesFactureAchat';
import { X, Search, BookOpen, Layers, ArrowRight, CheckCircle2, ShieldCheck, HelpCircle } from 'lucide-react';

interface GuideCategoriesAchatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCategory?: (categorie: CategorieFactureAchat) => void;
}

export const GuideCategoriesAchatModal: React.FC<GuideCategoriesAchatModalProps> = ({
  isOpen,
  onClose,
  onSelectCategory
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeGroupFilter, setActiveGroupFilter] = useState<'ALL' | 'STOCKED' | 'CHARGES' | 'INVESTISSEMENT'>('ALL');

  if (!isOpen) return null;

  const filteredCategories = CATEGORIES_FACTURE_ACHAT.filter(cat => {
    const matchesGroup = activeGroupFilter === 'ALL' || cat.groupeId === activeGroupFilter;
    const query = searchTerm.toLowerCase();
    const matchesSearch = 
      cat.nom.toLowerCase().includes(query) ||
      cat.compteNumero.toLowerCase().includes(query) ||
      cat.description.toLowerCase().includes(query) ||
      cat.exemples.toLowerCase().includes(query) ||
      (cat.sousGroupe && cat.sousGroupe.toLowerCase().includes(query));
    return matchesGroup && matchesSearch;
  });

  return (
    <div className="fixed inset-0 z-[9999] p-4 sm:p-6 bg-zinc-950/80 backdrop-blur-md flex items-center justify-center animate-fade-in overflow-y-auto">
      <div className="bg-zinc-900 rounded-3xl border border-zinc-800 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-scale-in">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-zinc-800/80 bg-zinc-950/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary-500/10 border border-primary-500/20 text-primary-400 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                Classification des Factures d'Achat (SCF)
              </h3>
              <p className="text-xs text-zinc-400 font-medium">
                Nomenclature officielle du Système Comptable Financier algérien
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-xl transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filters & Search */}
        <div className="p-6 pb-3 border-b border-zinc-800/60 bg-zinc-900/40 space-y-4 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute start-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Rechercher par mot-clé (ex: laptop, Sonelgaz, honoraires, loyer, 380, 2183, serveur...)"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl ps-10 pe-4 py-2.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-primary font-medium"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveGroupFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeGroupFilter === 'ALL'
                  ? 'bg-primary text-white shadow-md shadow-primary/20'
                  : 'bg-zinc-800/60 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              Toutes ({CATEGORIES_FACTURE_ACHAT.length})
            </button>
            {GROUPES_CATEGORIES_ACHAT.map(grp => (
              <button
                key={grp.id}
                type="button"
                onClick={() => setActiveGroupFilter(grp.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeGroupFilter === grp.id
                    ? 'bg-zinc-100 text-zinc-900 font-extrabold shadow-md'
                    : 'bg-zinc-800/60 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                }`}
              >
                <span>Groupe {grp.numero}</span>
                <span className="text-[10px] opacity-70">
                  ({CATEGORIES_FACTURE_ACHAT.filter(c => c.groupeId === grp.id).length})
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Content list */}
        <div className="p-6 overflow-y-auto space-y-6">
          {filteredCategories.length === 0 ? (
            <div className="text-center py-12 text-zinc-500 font-medium">
              Aucune catégorie ne correspond à votre recherche "{searchTerm}".
            </div>
          ) : (
            GROUPES_CATEGORIES_ACHAT
              .filter(grp => activeGroupFilter === 'ALL' || grp.id === activeGroupFilter)
              .map(grp => {
                const groupCats = filteredCategories.filter(c => c.groupeId === grp.id);
                if (groupCats.length === 0) return null;

                return (
                  <div key={grp.id} className="space-y-3">
                    <div className="flex items-start gap-2.5 pb-2 border-b border-zinc-800/80">
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider ${grp.classes}`}>
                        Groupe {grp.numero}
                      </span>
                      <div>
                        <h4 className="text-sm font-black text-white">{grp.titre}</h4>
                        <p className="text-xs text-zinc-400 mt-0.5">{grp.description}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
                      {groupCats.map(cat => (
                        <div
                          key={cat.id}
                          className="bg-zinc-950/60 hover:bg-zinc-950 border border-zinc-800/80 hover:border-zinc-700/80 rounded-2xl p-4 transition-all space-y-3 relative group"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded-md font-mono text-xs font-black ${cat.badgeBg} ${cat.badgeText} border ${cat.badgeBorder}`}>
                                Compte {cat.compteNumero}
                              </span>
                              {cat.sousGroupe && (
                                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                                  {cat.sousGroupe}
                                </span>
                              )}
                            </div>
                            {onSelectCategory && (
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectCategory(cat);
                                  onClose();
                                }}
                                className="opacity-0 group-hover:opacity-100 px-2.5 py-1 bg-primary/20 hover:bg-primary/30 text-primary-300 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                              >
                                Choisir
                              </button>
                            )}
                          </div>

                          <div>
                            <h5 className="text-xs font-black text-zinc-100">{cat.nom}</h5>
                            <p className="text-[11px] text-zinc-400 font-medium mt-1 leading-relaxed">
                              {cat.description}
                            </p>
                          </div>

                          <div className="p-2.5 bg-zinc-900/80 rounded-xl border border-zinc-850 space-y-1">
                            <div className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                              Exemples d'application :
                            </div>
                            <p className="text-[11px] text-zinc-300 font-medium italic">
                              "{cat.exemples}"
                            </p>
                          </div>

                          <div className="text-[10px] font-mono text-zinc-500 border-t border-zinc-850/60 pt-2 flex flex-wrap items-center justify-between gap-1">
                            <span>Débit: <strong className="text-zinc-300">{cat.compteNumero}</strong></span>
                            <span>TVA: <strong className="text-zinc-300">{cat.compteTva}</strong></span>
                            <span>Crédit: <strong className="text-zinc-300">{cat.compteContrepartie}</strong></span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
          )}
        </div>

        {/* Footer note */}
        <div className="px-6 py-3.5 bg-zinc-950/80 border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-400 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Conforme aux normes du Système Comptable Financier (SCF) algérien</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>

      </div>
    </div>
  );
};
