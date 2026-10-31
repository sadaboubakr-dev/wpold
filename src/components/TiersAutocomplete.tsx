import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Facture, BonMagasin, DevisClient, CommandeClient, BonCommandeFournisseur } from '../types';
import { Users, Search, Plus, Check, X, Sparkles, MapPin, Hash, UserPlus } from 'lucide-react';

export interface TiersSuggestionItem {
  id: string;
  nom: string;
  type: 'CLIENT' | 'FOURNISSEUR' | 'MIXTE';
  nif?: string;
  nis?: string;
  rc?: string;
  ai?: string;
  adresse?: string;
  telephone?: string;
  email?: string;
  isCustom?: boolean;
}

const CUSTOM_TIERS_STORAGE_KEY = 'compta_custom_tiers_v1';
const CUSTOM_TIERS_EVENT = 'custom-tiers-updated';

const DEFAULT_SAMPLE_TIERS: TiersSuggestionItem[] = [
  {
    id: 'default-client-1',
    nom: 'SARL DISTRI-NORD',
    type: 'CLIENT',
    nif: '001516099214567',
    nis: '199916100234512',
    rc: '16/00-0992145B15',
    ai: '16105432109',
    adresse: 'Zone Industrielle Oued Smar, Alger',
  },
  {
    id: 'default-client-2',
    nom: 'EURL TECHNO-SERVICES ALGERIE',
    type: 'CLIENT',
    nif: '001816104523890',
    nis: '199816200451230',
    rc: '16/00-1045238B18',
    ai: '16189876543',
    adresse: 'Bab Ezzouar, Alger',
  },
  {
    id: 'default-client-3',
    nom: 'SPA GROUPE BATIMENT & TRAVAUX',
    type: 'CLIENT',
    nif: '001231011223344',
    nis: '199531011223344',
    rc: '31/00-0554433B12',
    ai: '31011223344',
    adresse: 'Es Senia, Oran',
  },
  {
    id: 'default-client-4',
    nom: 'ETS BENALI COMMERCE GENERAL',
    type: 'CLIENT',
    nif: '001925088776655',
    nis: '199925088776655',
    rc: '25/00-0887766A19',
    ai: '25019887766',
    adresse: 'Zone Palma, Constantine',
  },
  {
    id: 'default-fourn-1',
    nom: 'SPA COSIDER MATERIAUX',
    type: 'FOURNISSEUR',
    nif: '000116001234567',
    nis: '199016001234567',
    rc: '16/00-0012345B01',
    ai: '16011234567',
    adresse: 'Dar El Beïda, Alger',
  },
  {
    id: 'default-fourn-2',
    nom: 'SARL IMPORT-EQUIPEMENT DZ',
    type: 'FOURNISSEUR',
    nif: '001609044556677',
    nis: '199609044556677',
    rc: '09/00-0445566B16',
    ai: '09014455667',
    adresse: 'Zone Industrielle Ben Boulaid, Blida',
  },
];

export function getCustomTiersFromStorage(): TiersSuggestionItem[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TIERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomTierToStorage(tier: Omit<TiersSuggestionItem, 'id'> & { id?: string }): TiersSuggestionItem {
  const existing = getCustomTiersFromStorage();
  const normalizedName = tier.nom.trim();
  const existingIdx = existing.findIndex(
    t => t.nom.trim().toLowerCase() === normalizedName.toLowerCase()
  );

  const savedItem: TiersSuggestionItem = {
    id: tier.id || `custom-tier-${Date.now()}`,
    nom: normalizedName,
    type: tier.type || 'CLIENT',
    nif: tier.nif?.trim() || '',
    nis: tier.nis?.trim() || '',
    rc: tier.rc?.trim() || '',
    ai: tier.ai?.trim() || '',
    adresse: tier.adresse?.trim() || '',
    telephone: tier.telephone?.trim() || '',
    email: tier.email?.trim() || '',
    isCustom: true,
  };

  if (existingIdx >= 0) {
    existing[existingIdx] = { ...existing[existingIdx], ...savedItem };
  } else {
    existing.unshift(savedItem);
  }

  try {
    localStorage.setItem(CUSTOM_TIERS_STORAGE_KEY, JSON.stringify(existing));
    window.dispatchEvent(new CustomEvent(CUSTOM_TIERS_EVENT));
  } catch {
    // ignore storage errors
  }

  return savedItem;
}

const normalizeStr = (s: string) =>
  (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export function useAvailableTiers({
  factures = [],
  bonsMagasin = [],
  devisClients = [],
  commandesClients = [],
  bonsCommandeFournisseurs = [],
}: {
  factures?: Facture[];
  bonsMagasin?: BonMagasin[];
  devisClients?: DevisClient[];
  commandesClients?: CommandeClient[];
  bonsCommandeFournisseurs?: BonCommandeFournisseur[];
}) {
  const [customVersion, setCustomVersion] = useState(0);

  useEffect(() => {
    const handleUpdate = () => setCustomVersion(v => v + 1);
    window.addEventListener(CUSTOM_TIERS_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener(CUSTOM_TIERS_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  return useMemo(() => {
    const map = new Map<string, TiersSuggestionItem>();

    // 1. Default sample tiers so 1st-letter suggestions work out of the box
    DEFAULT_SAMPLE_TIERS.forEach(t => {
      map.set(normalizeStr(t.nom), { ...t });
    });

    // 2. From Devis Clients
    devisClients.forEach(d => {
      const nom = (d.clientNom || '').trim();
      if (!nom) return;
      const key = normalizeStr(nom);
      const curr = map.get(key);
      map.set(key, {
        id: curr?.id || `devis-${d.id}`,
        nom: curr?.nom || nom,
        type: curr?.type === 'FOURNISSEUR' ? 'MIXTE' : 'CLIENT',
        nif: d.clientNIF || curr?.nif || '',
        nis: d.clientNIS || curr?.nis || '',
        rc: d.clientRC || curr?.rc || '',
        ai: d.clientAI || curr?.ai || '',
        adresse: d.clientAdresse || curr?.adresse || '',
      });
    });

    // 3. From Commandes Clients
    commandesClients.forEach(c => {
      const nom = (c.clientNom || '').trim();
      if (!nom) return;
      const key = normalizeStr(nom);
      const curr = map.get(key);
      map.set(key, {
        id: curr?.id || `cmd-${c.id}`,
        nom: curr?.nom || nom,
        type: curr?.type === 'FOURNISSEUR' ? 'MIXTE' : 'CLIENT',
        nif: c.clientNIF || curr?.nif || '',
        nis: c.clientNIS || curr?.nis || '',
        rc: c.clientRC || curr?.rc || '',
        ai: c.clientAI || curr?.ai || '',
        adresse: curr?.adresse || '',
      });
    });

    // 4. From Bons Commande Fournisseurs
    bonsCommandeFournisseurs.forEach(bc => {
      const nom = (bc.fournisseurNom || '').trim();
      if (!nom) return;
      const key = normalizeStr(nom);
      const curr = map.get(key);
      map.set(key, {
        id: curr?.id || `bcf-${bc.id}`,
        nom: curr?.nom || nom,
        type: curr?.type === 'CLIENT' ? 'MIXTE' : 'FOURNISSEUR',
        nif: bc.fournisseurNIF || curr?.nif || '',
        nis: bc.fournisseurNIS || curr?.nis || '',
        rc: bc.fournisseurRC || curr?.rc || '',
        ai: bc.fournisseurAI || curr?.ai || '',
        adresse: curr?.adresse || '',
      });
    });

    // 5. From Bons Magasin
    bonsMagasin.forEach(b => {
      const nom = (b.tiersNom || '').trim();
      if (!nom) return;
      const key = normalizeStr(nom);
      const curr = map.get(key);
      const role: 'CLIENT' | 'FOURNISSEUR' =
        b.type === 'BL_ACHAT' || b.type === 'ENTREE_INTERNE' ? 'FOURNISSEUR' : 'CLIENT';
      map.set(key, {
        id: curr?.id || `bm-${b.id}`,
        nom: curr?.nom || nom,
        type: curr && curr.type !== role ? 'MIXTE' : role,
        nif: b.tiersNIF || curr?.nif || '',
        nis: b.tiersNIS || curr?.nis || '',
        rc: b.tiersRC || curr?.rc || '',
        ai: b.tiersAI || curr?.ai || '',
        adresse: curr?.adresse || '',
      });
    });

    // 6. From Factures
    factures.forEach(f => {
      const nom = (f.tiersNom || '').trim();
      if (!nom) return;
      const key = normalizeStr(nom);
      const curr = map.get(key);
      const role: 'CLIENT' | 'FOURNISSEUR' = f.type === 'VENTE' ? 'CLIENT' : 'FOURNISSEUR';
      map.set(key, {
        id: curr?.id || `fac-${f.id}`,
        nom: curr?.nom || nom,
        type: curr && curr.type !== role ? 'MIXTE' : role,
        nif: f.tiersNIF || curr?.nif || '',
        nis: f.tiersNIS || curr?.nis || '',
        rc: f.tiersRC || curr?.rc || '',
        ai: f.tiersAI || curr?.ai || '',
        adresse: curr?.adresse || '',
      });
    });

    // 7. Custom saved tiers take highest priority for metadata
    const customTiers = getCustomTiersFromStorage();
    customTiers.forEach(ct => {
      const nom = (ct.nom || '').trim();
      if (!nom) return;
      const key = normalizeStr(nom);
      const curr = map.get(key);
      map.set(key, {
        id: ct.id || curr?.id || `custom-${key}`,
        nom: nom,
        type: ct.type || curr?.type || 'CLIENT',
        nif: ct.nif || curr?.nif || '',
        nis: ct.nis || curr?.nis || '',
        rc: ct.rc || curr?.rc || '',
        ai: ct.ai || curr?.ai || '',
        adresse: ct.adresse || curr?.adresse || '',
        telephone: ct.telephone || curr?.telephone || '',
        email: ct.email || curr?.email || '',
        isCustom: true,
      });
    });

    return Array.from(map.values()).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  }, [factures, bonsMagasin, devisClients, commandesClients, bonsCommandeFournisseurs, customVersion]);
}

const HighlightMatch: React.FC<{ text: string; query: string; darkTheme?: boolean }> = ({
  text,
  query,
  darkTheme,
}) => {
  const cleanQuery = query.trim();
  if (!cleanQuery) return <>{text}</>;

  const normText = normalizeStr(text);
  const normQuery = normalizeStr(cleanQuery);
  const matchIdx = normText.indexOf(normQuery);

  if (matchIdx === -1) return <>{text}</>;

  const before = text.slice(0, matchIdx);
  const match = text.slice(matchIdx, matchIdx + cleanQuery.length);
  const after = text.slice(matchIdx + cleanQuery.length);

  return (
    <>
      {before}
      <span
        className={
          darkTheme
            ? 'bg-emerald-500/30 text-emerald-200 font-black underline decoration-emerald-400 rounded px-0.5'
            : 'bg-indigo-100 text-indigo-800 font-black underline decoration-indigo-500 rounded px-0.5'
        }
      >
        {match}
      </span>
      {after}
    </>
  );
};

interface TiersAutocompleteInputProps {
  value: string;
  onChange: (value: string) => void;
  onSelectTiers: (tiers: TiersSuggestionItem) => void;
  tiersList: TiersSuggestionItem[];
  filterRole?: 'CLIENT' | 'FOURNISSEUR' | 'ALL';
  placeholder?: string;
  darkTheme?: boolean;
  label?: string;
  allowCreateNew?: boolean;
  inputClassName?: string;
}

export const TiersAutocompleteInput: React.FC<TiersAutocompleteInputProps> = ({
  value,
  onChange,
  onSelectTiers,
  tiersList,
  filterRole = 'ALL',
  placeholder = 'Tapez la 1ère lettre du client (ex: S, E, B...) ou son NIF',
  darkTheme = false,
  allowCreateNew = true,
  inputClassName,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  // New Client mini-form state
  const [newNom, setNewNom] = useState('');
  const [newNIF, setNewNIF] = useState('');
  const [newNIS, setNewNIS] = useState('');
  const [newRC, setNewRC] = useState('');
  const [newAI, setNewAI] = useState('');
  const [newAdresse, setNewAdresse] = useState('');
  const [justCreatedFeedback, setJustCreatedFeedback] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputWrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [portalStyle, setPortalStyle] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxListHeight: number;
  }>({
    top: 0,
    left: 0,
    width: 360,
    maxListHeight: 300,
  });

  const roleLabel = filterRole === 'FOURNISSEUR' ? 'Fournisseur' : 'Client';

  const updateDropdownPosition = useCallback(() => {
    const anchor = inputWrapperRef.current || containerRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;

    const minWidth = Math.min(420, viewportW - 24);
    const width = Math.max(rect.width, minWidth);
    const left = Math.max(12, Math.min(rect.left, viewportW - width - 12));

    const spaceBelow = viewportH - rect.bottom - 14;
    const spaceAbove = rect.top - 14;
    // Header + Footer in dropdown take ~88px
    const chromeHeight = allowCreateNew ? 92 : 44;

    if (spaceBelow >= 240 || spaceBelow >= spaceAbove) {
      const maxListHeight = Math.max(150, Math.min(340, spaceBelow - chromeHeight));
      setPortalStyle({
        top: rect.bottom + 6,
        bottom: undefined,
        left,
        width,
        maxListHeight,
      });
    } else {
      const maxListHeight = Math.max(150, Math.min(340, spaceAbove - chromeHeight));
      setPortalStyle({
        top: undefined,
        bottom: viewportH - rect.top + 6,
        left,
        width,
        maxListHeight,
      });
    }
  }, [allowCreateNew]);

  useEffect(() => {
    if (!isOpen || isCreatingNew) return;
    updateDropdownPosition();

    const handleScrollOrResize = (e: Event) => {
      // Do not recalculate or close if scrolling inside the dropdown list itself
      if (dropdownRef.current && e.target instanceof Node && dropdownRef.current.contains(e.target)) {
        return;
      }
      updateDropdownPosition();
    };

    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isOpen, isCreatingNew, updateDropdownPosition]);

  const suggestions = useMemo(() => {
    const q = normalizeStr(value);
    const rawQ = value.trim().toLowerCase();

    const roleFiltered = tiersList.filter(t => {
      if (filterRole === 'ALL') return true;
      return t.type === filterRole || t.type === 'MIXTE';
    });

    const pool = roleFiltered.length > 0 ? roleFiltered : tiersList;

    if (!q) {
      return pool;
    }

    const scored: { tier: TiersSuggestionItem; score: number }[] = [];

    for (const t of pool) {
      const normNom = normalizeStr(t.nom);
      const nif = (t.nif || '').toLowerCase();
      const rc = (t.rc || '').toLowerCase();
      let score = 0;

      if (normNom === q) {
        score = 1000;
      } else if (normNom.startsWith(q)) {
        score = 850;
      } else {
        const words = normNom.split(/[\s\-_/.,()]+/);
        if (words.some(w => w.startsWith(q))) {
          score = 750;
        } else if (nif && nif.startsWith(rawQ)) {
          score = 700;
        } else if (rc && rc.includes(rawQ)) {
          score = 650;
        } else if (normNom.includes(q)) {
          score = 500;
        } else if (nif && nif.includes(rawQ)) {
          score = 450;
        }
      }

      if (score > 0) {
        scored.push({ tier: t, score });
      }
    }

    scored.sort((a, b) => b.score - a.score || a.tier.nom.localeCompare(b.tier.nom, 'fr'));
    return scored.map(s => s.tier);
  }, [value, tiersList, filterRole]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [suggestions.length, value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!dropdownRef.current || !dropdownRef.current.contains(target))
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (tier: TiersSuggestionItem) => {
    onChange(tier.nom);
    onSelectTiers(tier);
    setIsOpen(false);
    setIsCreatingNew(false);
  };

  const handleOpenCreateNew = (prefillName?: string) => {
    setNewNom(prefillName !== undefined ? prefillName : value.trim());
    setNewNIF('');
    setNewNIS('');
    setNewRC('');
    setNewAI('');
    setNewAdresse('');
    setIsCreatingNew(true);
    setIsOpen(false);
  };

  const handleSaveNewClient = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newNom.trim()) return;

    const saved = saveCustomTierToStorage({
      nom: newNom.trim(),
      type: filterRole === 'FOURNISSEUR' ? 'FOURNISSEUR' : 'CLIENT',
      nif: newNIF.trim(),
      nis: newNIS.trim(),
      rc: newRC.trim(),
      ai: newAI.trim(),
      adresse: newAdresse.trim(),
    });

    onChange(saved.nom);
    onSelectTiers(saved);
    setIsCreatingNew(false);
    setIsOpen(false);
    setJustCreatedFeedback(`${saved.nom} ajouté aux ${roleLabel.toLowerCase()}s`);
    setTimeout(() => setJustCreatedFeedback(null), 3500);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else if (suggestions.length > 0) {
        setHighlightedIndex(prev => (prev + 1) % suggestions.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else if (suggestions.length > 0) {
        setHighlightedIndex(prev => (prev - 1 + suggestions.length) % suggestions.length);
      }
    } else if (e.key === 'Enter' && isOpen && suggestions.length > 0) {
      e.preventDefault();
      const target = suggestions[highlightedIndex] || suggestions[0];
      if (target) {
        handleSelect(target);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const dropdownPortal =
    isOpen && !isCreatingNew && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={dropdownRef}
            style={{
              position: 'fixed',
              top: portalStyle.top,
              bottom: portalStyle.bottom,
              left: portalStyle.left,
              width: portalStyle.width,
              zIndex: 99999,
            }}
            className={`rounded-2xl shadow-2xl border overflow-hidden animate-in fade-in duration-150 ${
              darkTheme
                ? 'bg-slate-900 border-slate-700 text-white shadow-black/80'
                : 'bg-white border-slate-300 text-slate-900 shadow-slate-900/25'
            }`}
          >
            {/* Header */}
            <div
              className={`px-3.5 py-2 border-b flex items-center justify-between text-[10px] font-black uppercase tracking-widest ${
                darkTheme
                  ? 'bg-slate-950/90 border-slate-800 text-slate-400'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                {value.trim()
                  ? `Suggestions pour "${value.trim()}" (${suggestions.length})`
                  : `Tous les ${roleLabel}s disponibles (${suggestions.length})`}
              </span>
              <span className="hidden sm:inline opacity-75">↑↓ Naviguer • Entrée Choisir</span>
            </div>

            {/* Scrollable List */}
            <div
              style={{ maxHeight: portalStyle.maxListHeight }}
              className="overflow-y-auto overscroll-contain divide-y divide-slate-100 dark:divide-slate-800/60"
            >
              {suggestions.length > 0 ? (
                suggestions.map((tier, idx) => {
                  const isHighlighted = idx === highlightedIndex;
                  return (
                    <button
                      key={tier.id || `${tier.nom}-${idx}`}
                      type="button"
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onMouseDown={e => {
                        e.preventDefault();
                        handleSelect(tier);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isHighlighted
                          ? darkTheme
                            ? 'bg-emerald-500/20 text-white'
                            : 'bg-indigo-50 text-slate-900'
                          : darkTheme
                          ? 'hover:bg-slate-800/70 text-slate-200'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 font-black text-xs mt-0.5 ${
                            tier.type === 'FOURNISSEUR'
                              ? darkTheme
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                              : darkTheme
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          }`}
                        >
                          {tier.nom.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-black whitespace-normal break-words">
                              <HighlightMatch text={tier.nom} query={value} darkTheme={darkTheme} />
                            </span>
                            <span
                              className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded shrink-0 ${
                                tier.type === 'FOURNISSEUR'
                                  ? darkTheme
                                    ? 'bg-amber-950 text-amber-400 border border-amber-800'
                                    : 'bg-amber-100 text-amber-800'
                                  : darkTheme
                                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {tier.type}
                            </span>
                            {tier.isCustom && (
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                                  darkTheme ? 'bg-indigo-950 text-indigo-300' : 'bg-indigo-100 text-indigo-700'
                                }`}
                              >
                                Nouveau
                              </span>
                            )}
                          </div>
                          <div
                            className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] mt-0.5 ${
                              darkTheme ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            {tier.nif && (
                              <span className="font-mono flex items-center gap-0.5">
                                <Hash className="w-2.5 h-2.5 opacity-60" /> NIF:{' '}
                                <HighlightMatch text={tier.nif} query={value} darkTheme={darkTheme} />
                              </span>
                            )}
                            {tier.rc && <span className="font-mono">RC: {tier.rc}</span>}
                            {tier.adresse && (
                              <span className="flex items-center gap-0.5 whitespace-normal break-words">
                                <MapPin className="w-2.5 h-2.5 opacity-60 shrink-0" /> {tier.adresse}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg shrink-0 ${
                          isHighlighted
                            ? darkTheme
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-indigo-600 text-white'
                            : darkTheme
                            ? 'bg-slate-800 text-slate-400'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        Choisir
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="p-4 text-center">
                  <p className={`text-xs font-bold ${darkTheme ? 'text-slate-400' : 'text-slate-500'}`}>
                    Aucun {roleLabel.toLowerCase()} trouvé pour « {value} »
                  </p>
                </div>
              )}
            </div>

            {/* Footer Quick Action: Add New Client directly from dropdown */}
            {allowCreateNew && (
              <div
                className={`p-2 border-t ${
                  darkTheme ? 'bg-slate-950/90 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onMouseDown={e => {
                    e.preventDefault();
                    handleOpenCreateNew(value.trim());
                  }}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    darkTheme
                      ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  {value.trim()
                    ? `Ajouter "${value.trim()}" comme nouveau ${roleLabel}`
                    : `Créer un nouveau ${roleLabel} (NIF, RC, AI...)`}
                </button>
              </div>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="flex flex-col sm:flex-row gap-2">
        <div ref={inputWrapperRef} className="relative flex-1">
          <Search
            className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
              isOpen
                ? darkTheme
                  ? 'text-emerald-400'
                  : 'text-indigo-600'
                : darkTheme
                ? 'text-slate-500'
                : 'text-slate-400'
            }`}
          />
          <input
            ref={inputRef}
            type="text"
            value={value}
            onFocus={() => {
              setIsOpen(true);
              updateDropdownPosition();
            }}
            onChange={e => {
              onChange(e.target.value);
              setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            autoComplete="off"
            className={
              inputClassName ||
              (darkTheme
                ? 'w-full pl-10 pr-24 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm font-bold text-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all placeholder:text-slate-500 placeholder:font-normal'
                : 'w-full pl-10 pr-24 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all placeholder:text-slate-400 placeholder:font-normal')
            }
          />
          {value ? (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setIsOpen(true);
                inputRef.current?.focus();
              }}
              title="Effacer"
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg transition-colors ${
                darkTheme
                  ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-200/60'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <span
              className={`hidden sm:inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 ${
                darkTheme
                  ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/60'
                  : 'bg-indigo-50 text-indigo-600 border border-indigo-200/60'
              }`}
            >
              <Sparkles className="w-2.5 h-2.5" /> 1ère lettre
            </span>
          )}
        </div>

        {allowCreateNew && (
          <button
            type="button"
            onClick={() => {
              if (isCreatingNew) {
                setIsCreatingNew(false);
              } else {
                handleOpenCreateNew();
              }
            }}
            className={`px-3.5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shrink-0 border cursor-pointer ${
              isCreatingNew
                ? darkTheme
                  ? 'bg-rose-950/60 text-rose-300 border-rose-800 hover:bg-rose-900/60'
                  : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                : darkTheme
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500 shadow-lg shadow-emerald-900/30'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600 shadow-sm'
            }`}
          >
            {isCreatingNew ? (
              <>
                <X className="w-3.5 h-3.5" /> Fermer
              </>
            ) : (
              <>
                <UserPlus className="w-3.5 h-3.5" /> + Nouveau {roleLabel}
              </>
            )}
          </button>
        )}
      </div>

      {/* Feedback Banner when a new client was just created */}
      {justCreatedFeedback && (
        <div
          className={`mt-2 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 animate-in fade-in duration-200 ${
            darkTheme
              ? 'bg-emerald-950/80 border border-emerald-800 text-emerald-300'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
          }`}
        >
          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>{justCreatedFeedback} et sélectionné dans le formulaire !</span>
        </div>
      )}

      {/* Inline Collapsible "Ajouter un nouveau client" Mini-Form */}
      {isCreatingNew && (
        <div
          className={`mt-3 p-4 rounded-2xl border shadow-xl animate-in fade-in slide-in-from-top-2 duration-200 ${
            darkTheme
              ? 'bg-slate-900/95 border-emerald-500/40 text-white'
              : 'bg-indigo-50/70 border-indigo-200 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-current/10">
            <div className="flex items-center gap-2">
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                  darkTheme ? 'bg-emerald-500/20 text-emerald-400' : 'bg-indigo-600 text-white'
                }`}
              >
                <UserPlus className="w-4 h-4" />
              </div>
              <div>
                <h5 className="text-xs font-black uppercase tracking-wider">
                  Ajouter un Nouveau {roleLabel}
                </h5>
                <p className={`text-[10px] ${darkTheme ? 'text-slate-400' : 'text-slate-500'}`}>
                  Sera enregistré automatiquement dans l'annuaire et sélectionné pour cette pièce
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsCreatingNew(false)}
              className={`p-1 rounded-lg ${
                darkTheme ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-indigo-100'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="sm:col-span-2 lg:col-span-1">
              <label
                className={`block text-[10px] font-black uppercase mb-1 ${
                  darkTheme ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                Raison Sociale / Nom du {roleLabel} *
              </label>
              <input
                type="text"
                value={newNom}
                onChange={e => setNewNom(e.target.value)}
                placeholder="Ex: SARL ALGERIE DISTRIBUTION"
                className={`w-full px-3 py-2 rounded-xl text-xs font-bold outline-none border ${
                  darkTheme
                    ? 'bg-slate-950 border-slate-700 text-white focus:border-emerald-500'
                    : 'bg-white border-slate-300 text-slate-900 focus:border-indigo-600'
                }`}
              />
            </div>

            <div>
              <label
                className={`block text-[10px] font-black uppercase mb-1 ${
                  darkTheme ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                N° Identification Fiscale (NIF)
              </label>
              <input
                type="text"
                value={newNIF}
                onChange={e => setNewNIF(e.target.value)}
                placeholder="15 chiffres (ex: 0015160...)"
                className={`w-full px-3 py-2 rounded-xl text-xs font-mono outline-none border ${
                  darkTheme
                    ? 'bg-slate-950 border-slate-700 text-white focus:border-emerald-500'
                    : 'bg-white border-slate-300 text-slate-900 focus:border-indigo-600'
                }`}
              />
            </div>

            <div>
              <label
                className={`block text-[10px] font-black uppercase mb-1 ${
                  darkTheme ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                N° Registre Commerce (RC)
              </label>
              <input
                type="text"
                value={newRC}
                onChange={e => setNewRC(e.target.value)}
                placeholder="Ex: 16/00-0992145B15"
                className={`w-full px-3 py-2 rounded-xl text-xs font-mono outline-none border ${
                  darkTheme
                    ? 'bg-slate-950 border-slate-700 text-white focus:border-emerald-500'
                    : 'bg-white border-slate-300 text-slate-900 focus:border-indigo-600'
                }`}
              />
            </div>

            <div>
              <label
                className={`block text-[10px] font-black uppercase mb-1 ${
                  darkTheme ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                Article d'Imposition (AI)
              </label>
              <input
                type="text"
                value={newAI}
                onChange={e => setNewAI(e.target.value)}
                placeholder="11 chiffres"
                className={`w-full px-3 py-2 rounded-xl text-xs font-mono outline-none border ${
                  darkTheme
                    ? 'bg-slate-950 border-slate-700 text-white focus:border-emerald-500'
                    : 'bg-white border-slate-300 text-slate-900 focus:border-indigo-600'
                }`}
              />
            </div>

            <div>
              <label
                className={`block text-[10px] font-black uppercase mb-1 ${
                  darkTheme ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                Numéro Statistique (NIS)
              </label>
              <input
                type="text"
                value={newNIS}
                onChange={e => setNewNIS(e.target.value)}
                placeholder="15 chiffres"
                className={`w-full px-3 py-2 rounded-xl text-xs font-mono outline-none border ${
                  darkTheme
                    ? 'bg-slate-950 border-slate-700 text-white focus:border-emerald-500'
                    : 'bg-white border-slate-300 text-slate-900 focus:border-indigo-600'
                }`}
              />
            </div>

            <div>
              <label
                className={`block text-[10px] font-black uppercase mb-1 ${
                  darkTheme ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                Adresse / Siège Social
              </label>
              <input
                type="text"
                value={newAdresse}
                onChange={e => setNewAdresse(e.target.value)}
                placeholder="Ex: Zone Industrielle, Alger"
                className={`w-full px-3 py-2 rounded-xl text-xs outline-none border ${
                  darkTheme
                    ? 'bg-slate-950 border-slate-700 text-white focus:border-emerald-500'
                    : 'bg-white border-slate-300 text-slate-900 focus:border-indigo-600'
                }`}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-current/10">
            <button
              type="button"
              onClick={() => setIsCreatingNew(false)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                darkTheme ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={!newNom.trim()}
              onClick={() => handleSaveNewClient()}
              className={`px-4 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-md transition-all disabled:opacity-40 ${
                darkTheme
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              <Check className="w-3.5 h-3.5" /> Enregistrer & Sélectionner ce {roleLabel}
            </button>
          </div>
        </div>
      )}

      {/* Portal-rendered Floating Autocomplete Suggestions Dropdown */}
      {dropdownPortal}
    </div>
  );
};
