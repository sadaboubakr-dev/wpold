import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ArticleCatalogue } from '../types';
import { Search, Barcode, Plus, Check, Package, Tag, CornerDownLeft, Sparkles } from 'lucide-react';

export interface SelectedProductPayload {
  article: ArticleCatalogue;
  quantity: number;
  unitPrice: number;
  tvaRate: number;
  compteSCF: string;
}

interface ProductQuickAddBarProps {
  catalogue: ArticleCatalogue[];
  mode: 'VENTE' | 'ACHAT';
  onSelectProduct: (payload: SelectedProductPayload) => void;
  onCreateNewCatalogArticle?: (newArticle: ArticleCatalogue) => void;
  darkTheme?: boolean;
  placeholder?: string;
}

/**
 * Normalizes strings for accent-insensitive and case-insensitive matching
 */
function normalizeStr(str: string): string {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Smart filter & sort:
 * - Triggered from the very 1st letter typed (query.length >= 1)
 * - Exact reference match first
 * - Reference startsWith match second
 * - Designation startsWith (1st letter!) match third
 * - Word in designation startsWith match fourth
 * - Contains match in reference or designation fifth
 */
export function filterAndRankProducts(catalogue: ArticleCatalogue[], rawQuery: string): {
  results: ArticleCatalogue[];
  exactRefMatch: ArticleCatalogue | null;
} {
  const q = normalizeStr(rawQuery);
  if (!q) {
    return { results: catalogue.slice(0, 12), exactRefMatch: null };
  }

  let exactRefMatch: ArticleCatalogue | null = null;

  const scored: { art: ArticleCatalogue; score: number }[] = [];

  for (const art of catalogue) {
    const refNorm = normalizeStr(art.reference);
    const desNorm = normalizeStr(art.designation);
    const catNorm = normalizeStr(art.categorie);

    // Check exact reference match or suffix numerical code match (e.g., "001" matches "REF-IT-001" or "ART-001")
    const refParts = refNorm.split(/[-_/.\s]+/);
    const isExactRef = refNorm === q || (q.length >= 2 && refParts[refParts.length - 1] === q);

    if (refNorm === q) {
      exactRefMatch = art;
    } else if (isExactRef && !exactRefMatch) {
      exactRefMatch = art;
    }

    let score = 0;
    if (refNorm === q) {
      score = 1000;
    } else if (isExactRef) {
      score = 900;
    } else if (desNorm.startsWith(q)) {
      // Starts with the 1st letter(s) of product designation
      score = 850;
    } else if (refNorm.startsWith(q)) {
      // Starts with the 1st letter(s) of product reference
      score = 800;
    } else if (refParts.some(p => p.startsWith(q))) {
      score = 700;
    } else if (desNorm.split(/[\s\-()/]+/).some(w => w.startsWith(q))) {
      score = 600;
    } else if (refNorm.includes(q)) {
      score = 500;
    } else if (desNorm.includes(q)) {
      score = 400;
    } else if (catNorm.startsWith(q)) {
      score = 200;
    }

    if (score > 0) {
      scored.push({ art, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.art.designation.localeCompare(b.art.designation, 'fr');
  });

  return {
    results: scored.map(s => s.art),
    exactRefMatch
  };
}

/**
 * Highlights the matched portion of text
 */
function HighlightMatch({ text, query, isDark }: { text: string; query: string; isDark?: boolean }) {
  if (!query.trim()) return <>{text}</>;
  const qNorm = normalizeStr(query);
  const tNorm = normalizeStr(text);
  const idx = tNorm.indexOf(qNorm);
  if (idx === -1) return <>{text}</>;

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + query.trim().length);
  const after = text.slice(idx + query.trim().length);

  return (
    <>
      {before}
      <span className={isDark ? 'bg-emerald-500/30 text-emerald-200 font-extrabold px-0.5 rounded' : 'bg-emerald-100 text-emerald-900 font-extrabold px-0.5 rounded'}>
        {match}
      </span>
      {after}
    </>
  );
}

/**
 * 1. ProductQuickAddBar
 * Allows adding products directly by typing the 1st letter (with live dropdown suggestions)
 * OR by typing a direct reference (e.g., ART-001, REF-IT-001, 001) + Enter.
 */
export const ProductQuickAddBar: React.FC<ProductQuickAddBarProps> = ({
  catalogue,
  mode,
  onSelectProduct,
  onCreateNewCatalogArticle,
  darkTheme = false,
  placeholder
}) => {
  const [query, setQuery] = useState('');
  const [qty, setQty] = useState<number>(1);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [justAddedText, setJustAddedText] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { results, exactRefMatch } = useMemo(
    () => filterAndRankProducts(catalogue, query),
    [catalogue, query]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const triggerSelect = (art: ArticleCatalogue) => {
    const unitPrice = mode === 'VENTE' ? art.prixVenteHT : (art.prixAchatHT || art.prixVenteHT);
    const compteSCF = mode === 'VENTE' ? (art.compteVente || '700') : (art.compteAchat || '380');
    onSelectProduct({
      article: art,
      quantity: qty > 0 ? qty : 1,
      unitPrice,
      tvaRate: art.tvaRate ?? 19,
      compteSCF
    });
    setJustAddedText(`${art.reference} — ${art.designation}`);
    setTimeout(() => setJustAddedText(null), 2200);
    setQuery('');
    setQty(1);
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const handleQuickCreateAndAdd = () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    const isRefLike = /^[A-Z0-9]+-[A-Z0-9-]+$/i.test(trimmed);
    const newRef = isRefLike
      ? trimmed.toUpperCase()
      : `ART-${String(catalogue.length + 1).padStart(3, '0')}`;
    const newDesignation = isRefLike ? `Produit ${trimmed.toUpperCase()}` : trimmed;

    const newArt: ArticleCatalogue = {
      id: `art-${Date.now()}`,
      reference: newRef,
      designation: newDesignation,
      categorie: 'MARCHANDISE',
      unite: 'U',
      prixAchatHT: 0,
      prixVenteHT: 0,
      tvaRate: 19,
      compteVente: '700',
      compteAchat: '380',
      compteStock: '30',
      stockActuel: 10,
      stockMin: 2
    };

    if (onCreateNewCatalogArticle) {
      onCreateNewCatalogArticle(newArt);
    }
    triggerSelect(newArt);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) setIsOpen(true);
      setActiveIndex(prev => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) setIsOpen(true);
      setActiveIndex(prev => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!query.trim()) return;
      // Priority 1: Exact reference match
      if (exactRefMatch && activeIndex === 0) {
        triggerSelect(exactRefMatch);
        return;
      }
      // Priority 2: Currently highlighted suggestion
      if (results.length > 0 && results[activeIndex]) {
        triggerSelect(results[activeIndex]);
        return;
      }
      // Priority 3: Create and add on the fly
      handleQuickCreateAndAdd();
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative rounded-xl border p-3 transition-all ${
        darkTheme
          ? 'bg-zinc-900/90 border-emerald-500/30 shadow-sm'
          : 'bg-emerald-50/60 border-emerald-200/90 shadow-xs'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <span
            className={`inline-flex items-center justify-center w-5 h-5 rounded-md ${
              darkTheme ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-600 text-white'
            }`}
          >
            <Barcode className="w-3.5 h-3.5" />
          </span>
          <span className={`text-xs font-bold ${darkTheme ? 'text-zinc-100' : 'text-slate-800'}`}>
            Ajout rapide d'article : tapez la <span className="underline decoration-emerald-500">1ère lettre</span> ou la <span className="underline decoration-emerald-500">Réf. directe</span>
          </span>
        </div>

        {justAddedText ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20 animate-fade-in">
            <Check className="w-3 h-3" />
            Ajouté : {justAddedText}
          </span>
        ) : exactRefMatch ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-md border border-emerald-500/30">
            <Sparkles className="w-3 h-3" />
            Réf. directe détectée : {exactRefMatch.reference} ({exactRefMatch.designation}) — Entrée ↵
          </span>
        ) : (
          <span className={`text-[11px] ${darkTheme ? 'text-zinc-400' : 'text-slate-500'}`}>
            Ex: tapez <kbd className="px-1 py-0.5 text-[10px] font-mono bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 rounded">O</kbd>, <kbd className="px-1 py-0.5 text-[10px] font-mono bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 rounded">I</kbd>, <kbd className="px-1 py-0.5 text-[10px] font-mono bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 rounded">S</kbd> ou réf <kbd className="px-1 py-0.5 text-[10px] font-mono bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 rounded">ART-001</kbd> puis Entrée ↵
          </span>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <Search
            className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
              darkTheme ? 'text-zinc-400' : 'text-slate-400'
            }`}
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={e => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              placeholder ||
              'Tapez la 1ère lettre du produit (ex: O, I, C, S...) ou sa Référence directe (ex: ART-001, REF-IT-001)...'
            }
            className={`w-full pl-9 pr-20 py-2 text-xs font-medium rounded-xl border focus:outline-none focus:ring-2 transition-all ${
              darkTheme
                ? 'bg-zinc-950 border-zinc-700 text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:ring-emerald-500/20'
                : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:ring-emerald-500/20'
            }`}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 px-1.5 py-0.5 rounded cursor-pointer"
            >
              Effacer
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label className={`text-[11px] font-semibold whitespace-nowrap ${darkTheme ? 'text-zinc-400' : 'text-slate-600'}`}>
              Qté :
            </label>
            <input
              type="number"
              min="1"
              value={qty}
              onChange={e => setQty(Math.max(1, Number(e.target.value) || 1))}
              onKeyDown={handleKeyDown}
              className={`w-16 px-2.5 py-2 text-xs font-mono font-bold text-center rounded-xl border focus:outline-none ${
                darkTheme
                  ? 'bg-zinc-950 border-zinc-700 text-zinc-100 focus:border-emerald-500'
                  : 'bg-white border-slate-300 text-slate-900 focus:border-emerald-600'
              }`}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              if (exactRefMatch) {
                triggerSelect(exactRefMatch);
              } else if (results.length > 0 && query.trim()) {
                triggerSelect(results[activeIndex] || results[0]);
              } else if (query.trim()) {
                handleQuickCreateAndAdd();
              } else {
                setIsOpen(prev => !prev);
                inputRef.current?.focus();
              }
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap"
          >
            <CornerDownLeft className="w-3.5 h-3.5" />
            <span>{exactRefMatch ? `Ajouter Réf ${exactRefMatch.reference}` : 'Insérer'}</span>
          </button>
        </div>
      </div>

      {/* Floating Suggestion Dropdown */}
      {isOpen && (
        <div
          className={`absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl border shadow-2xl overflow-hidden max-h-72 overflow-y-auto ${
            darkTheme ? 'bg-zinc-900 border-zinc-700 text-zinc-100' : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div
            className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider flex items-center justify-between border-b ${
              darkTheme ? 'bg-zinc-950/90 border-zinc-800 text-zinc-400' : 'bg-slate-50 border-slate-100 text-slate-500'
            }`}
          >
            <span>
              {query.trim()
                ? `Suggestions pour « ${query} » (${results.length} produit${results.length > 1 ? 's' : ''})`
                : `Catalogue Produits (${catalogue.length} références disponibles — tapez 1 lettre ou réf)`}
            </span>
            <span>↑↓ Naviguer • Entrée ↵ Choisir</span>
          </div>

          {results.length > 0 ? (
            <div className={`divide-y ${darkTheme ? 'divide-zinc-800/70' : 'divide-slate-100'}`}>
              {results.map((art, index) => {
                const isSelected = index === activeIndex;
                const price = mode === 'VENTE' ? art.prixVenteHT : (art.prixAchatHT || art.prixVenteHT);
                const compte = mode === 'VENTE' ? (art.compteVente || '700') : (art.compteAchat || '380');
                const isDirectRef = exactRefMatch?.id === art.id;

                return (
                  <button
                    key={art.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => triggerSelect(art)}
                    className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? darkTheme
                          ? 'bg-emerald-500/20'
                          : 'bg-emerald-50/90'
                        : darkTheme
                        ? 'hover:bg-zinc-800/70'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-bold border ${
                            isDirectRef
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : darkTheme
                              ? 'bg-zinc-800 text-emerald-400 border-zinc-700'
                              : 'bg-slate-100 text-slate-800 border-slate-200'
                          }`}
                        >
                          <Tag className="w-2.5 h-2.5" />
                          <HighlightMatch text={art.reference} query={query} isDark={darkTheme} />
                        </span>

                        <span className={`text-xs font-semibold truncate ${darkTheme ? 'text-zinc-100' : 'text-slate-900'}`}>
                          <HighlightMatch text={art.designation} query={query} isDark={darkTheme} />
                        </span>

                        {isDirectRef && (
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-300">
                            Réf Directe
                          </span>
                        )}
                      </div>

                      <div className={`flex items-center gap-3 mt-1 text-[10px] ${darkTheme ? 'text-zinc-400' : 'text-slate-500'}`}>
                        <span>Compte SCF : <strong className="font-mono">{compte}</strong></span>
                        <span>•</span>
                        <span>TVA : <strong className="font-mono">{art.tvaRate}%</strong></span>
                        <span>•</span>
                        <span>
                          Stock :{' '}
                          <strong className="font-mono">
                            {art.categorie === 'SERVICE' ? 'Service' : `${art.stockActuel} ${art.unite}`}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className={`text-xs font-mono font-bold ${darkTheme ? 'text-emerald-400' : 'text-emerald-700'}`}>
                        {price.toLocaleString('fr-DZ')} DZD HT
                      </div>
                      <div className={`text-[10px] ${darkTheme ? 'text-zinc-400' : 'text-slate-400'}`}>
                        Cliquer ou Entrée ↵
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-4 text-center space-y-2">
              <p className={`text-xs ${darkTheme ? 'text-zinc-400' : 'text-slate-500'}`}>
                Aucun produit existant ne correspond à « <strong>{query}</strong> ».
              </p>
              <button
                type="button"
                onClick={handleQuickCreateAndAdd}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Créer « {query} » au catalogue et l'ajouter à la ligne</span>
              </button>
            </div>
          )}

          {query.trim() && results.length > 0 && (
            <div
              className={`px-3 py-2 border-t flex items-center justify-between ${
                darkTheme ? 'bg-zinc-950/80 border-zinc-800' : 'bg-slate-50 border-slate-100'
              }`}
            >
              <span className={`text-[11px] ${darkTheme ? 'text-zinc-400' : 'text-slate-500'}`}>
                Produit non listé ?
              </span>
              <button
                type="button"
                onClick={handleQuickCreateAndAdd}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>+ Créer et ajouter « {query.trim()} »</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/**
 * 2. ProductLineAutocompleteInput
 * Inline autocomplete input used directly inside each row's Designation/Ref cell.
 * Typing the 1st letter opens the suggestion dropdown right under the row input.
 * Typing a direct reference (e.g. ART-001) + Enter auto-fills the entire row!
 */
interface ProductLineAutocompleteInputProps {
  value: string;
  onChange: (newValue: string) => void;
  onSelectArticle: (art: ArticleCatalogue) => void;
  catalogue: ArticleCatalogue[];
  mode: 'VENTE' | 'ACHAT';
  placeholder?: string;
  className?: string;
  darkTheme?: boolean;
}

export const ProductLineAutocompleteInput: React.FC<ProductLineAutocompleteInputProps> = ({
  value,
  onChange,
  onSelectArticle,
  catalogue,
  mode,
  placeholder = 'Tapez la 1ère lettre ou réf (ex: ART-001)...',
  className = '',
  darkTheme = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const { results, exactRefMatch } = useMemo(
    () => filterAndRankProducts(catalogue, value),
    [catalogue, value]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [value]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleChoose = (art: ArticleCatalogue) => {
    onSelectArticle(art);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      if (results.length > 0) {
        e.preventDefault();
        setIsOpen(true);
        setActiveIndex(prev => (prev + 1) % results.length);
      }
    } else if (e.key === 'ArrowUp') {
      if (results.length > 0) {
        e.preventDefault();
        setIsOpen(true);
        setActiveIndex(prev => (prev - 1 + results.length) % results.length);
      }
    } else if (e.key === 'Enter' && isOpen) {
      if (exactRefMatch) {
        e.preventDefault();
        handleChoose(exactRefMatch);
      } else if (results.length > 0 && value.trim().length >= 1) {
        e.preventDefault();
        handleChoose(results[activeIndex] || results[0]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onFocus={() => {
          if (value.trim().length >= 1 || catalogue.length > 0) {
            setIsOpen(true);
          }
        }}
        onChange={e => {
          onChange(e.target.value);
          setIsOpen(true);
        }}
        onKeyDown={handleKeyDown}
        className={className}
      />

      {isOpen && results.length > 0 && (
        <div
          className={`absolute left-0 right-0 top-full mt-1 z-50 rounded-xl border shadow-xl max-h-60 overflow-y-auto min-w-[300px] ${
            darkTheme ? 'bg-zinc-900 border-zinc-700 text-zinc-100' : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div
            className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider flex items-center justify-between border-b ${
              darkTheme ? 'bg-zinc-950 border-zinc-800 text-zinc-400' : 'bg-slate-50 border-slate-100 text-slate-500'
            }`}
          >
            <span>Suggestions Catalogue ({results.length})</span>
            <span>Cliquer ou Entrée ↵</span>
          </div>
          <div className={`divide-y ${darkTheme ? 'divide-zinc-800/60' : 'divide-slate-100'}`}>
            {results.slice(0, 8).map((art, idx) => {
              const price = mode === 'VENTE' ? art.prixVenteHT : (art.prixAchatHT || art.prixVenteHT);
              const isHighlighted = idx === activeIndex;
              return (
                <button
                  key={art.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleChoose(art)}
                  className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                    isHighlighted
                      ? darkTheme
                        ? 'bg-emerald-500/20'
                        : 'bg-emerald-50'
                      : darkTheme
                      ? 'hover:bg-zinc-800'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                          darkTheme ? 'bg-zinc-800 text-emerald-400' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        <HighlightMatch text={art.reference} query={value} isDark={darkTheme} />
                      </span>
                      <span className="font-semibold truncate">
                        <HighlightMatch text={art.designation} query={value} isDark={darkTheme} />
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-mono font-bold text-[11px] text-emerald-600 dark:text-emerald-400">
                    {price.toLocaleString('fr-DZ')} DA
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
