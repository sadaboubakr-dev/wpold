import React, { useState, useEffect } from 'react';
import { Facture, Compte } from '../types';
import { getCustomTiersFromStorage } from './TiersAutocomplete';
import { 
  Users, 
  Search, 
  Building2, 
  TrendingUp, 
  Coins, 
  Clock, 
  ArrowUpRight, 
  ArrowDownLeft, 
  FileText, 
  X, 
  ChevronRight, 
  Info,
  User,
  ShieldCheck,
  Scale
} from 'lucide-react';

interface TiersProps {
  factures: Facture[];
  comptes: Compte[];
}

interface TierSummary {
  nom: string;
  type: 'CLIENT' | 'FOURNISSEUR' | 'MIXTE';
  nif?: string;
  nis?: string;
  rc?: string;
  ai?: string;
  totalVolume: number;
  totalPaid: number;
  totalDue: number;
  invoiceCount: number;
  facturesList: Facture[];
}

export default function Tiers({ factures, comptes }: TiersProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'CLIENT' | 'FOURNISSEUR'>('ALL');
  const [selectedTier, setSelectedTier] = useState<TierSummary | null>(null);
  const [, setCustomTick] = useState(0);

  useEffect(() => {
    const refresh = () => setCustomTick(t => t + 1);
    window.addEventListener('custom-tiers-updated', refresh);
    return () => window.removeEventListener('custom-tiers-updated', refresh);
  }, []);

  // 1. Process custom tiers + invoices to extract unique partners (Tiers)
  const tiersMap: { [key: string]: TierSummary } = {};

  getCustomTiersFromStorage().forEach(ct => {
    const nom = (ct.nom || '').trim();
    if (!nom) return;
    tiersMap[nom] = {
      nom,
      type: ct.type || 'CLIENT',
      nif: ct.nif || '',
      nis: ct.nis || '',
      rc: ct.rc || '',
      ai: ct.ai || '',
      totalVolume: 0,
      totalPaid: 0,
      totalDue: 0,
      invoiceCount: 0,
      facturesList: []
    };
  });

  factures.forEach(f => {
    const nom = f.tiersNom.trim();
    if (!nom) return;

    if (!tiersMap[nom]) {
      tiersMap[nom] = {
        nom,
        type: f.type === 'VENTE' ? 'CLIENT' : 'FOURNISSEUR',
        nif: f.tiersNIF || '',
        nis: f.tiersNIS || '',
        rc: f.tiersRC || '',
        ai: f.tiersAI || '',
        totalVolume: 0,
        totalPaid: 0,
        totalDue: 0,
        invoiceCount: 0,
        facturesList: []
      };
    }

    const t = tiersMap[nom];
    
    // Update category if they act as both client and supplier
    const currentType = f.type === 'VENTE' ? 'CLIENT' : 'FOURNISSEUR';
    if (t.type !== currentType) {
      t.type = 'MIXTE';
    }

    // Merge identifiers (prefer the latest or non-empty ones)
    if (f.tiersNIF) t.nif = f.tiersNIF;
    if (f.tiersNIS) t.nis = f.tiersNIS;
    if (f.tiersRC) t.rc = f.tiersRC;
    if (f.tiersAI) t.ai = f.tiersAI;

    // Calculate financials
    const amtTTC = f.totalTTC || 0;
    t.totalVolume += amtTTC;
    if (f.paymentMethod === 'CREDIT') {
      t.totalDue += amtTTC;
    } else {
      t.totalPaid += amtTTC;
    }
    t.invoiceCount += 1;
    t.facturesList.push(f);
  });

  // Sort invoices in partners list by date descending
  Object.values(tiersMap).forEach(t => {
    t.facturesList.sort((a, b) => b.date.localeCompare(a.date));
  });

  const tiersList = Object.values(tiersMap);

  // 2. Filter tiers based on search and selected type
  const filteredTiers = tiersList.filter(t => {
    const matchesSearch = t.nom.toLowerCase().includes(searchTerm.toLowerCase()) || 
      (t.nif && t.nif.includes(searchTerm)) ||
      (t.rc && t.rc.includes(searchTerm));

    if (filterType === 'ALL') return matchesSearch;
    if (filterType === 'CLIENT') return matchesSearch && (t.type === 'CLIENT' || t.type === 'MIXTE');
    if (filterType === 'FOURNISSEUR') return matchesSearch && (t.type === 'FOURNISSEUR' || t.type === 'MIXTE');
    return matchesSearch;
  });

  // Overall statistics
  const totalClients = tiersList.filter(t => t.type === 'CLIENT' || t.type === 'MIXTE').length;
  const totalSuppliers = tiersList.filter(t => t.type === 'FOURNISSEUR' || t.type === 'MIXTE').length;
  
  const clientOutstanding = tiersList
    .filter(t => t.type === 'CLIENT' || t.type === 'MIXTE')
    .reduce((sum, t) => sum + t.totalDue, 0);

  const supplierOutstanding = tiersList
    .filter(t => t.type === 'FOURNISSEUR' || t.type === 'MIXTE')
    .reduce((sum, t) => sum + t.totalDue, 0);

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-zinc-900/40 backdrop-blur-md p-6 rounded-2xl border border-zinc-800/80 shadow-xl">
        <div className="space-y-1.5">
          <h2 className="text-xl font-black flex items-center gap-2.5 text-[#686A6C] dark:text-[#686A6C]">
            <Users className="w-6 h-6 text-primary" />
            Tiers : Clients & Fournisseurs
          </h2>
          <p className="text-sm text-zinc-400 font-medium">
            Consultez les fiches détaillées, volumes d'affaires, règlements et encours de vos partenaires.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs bg-zinc-950/60 text-zinc-400 px-4 py-2.5 rounded-xl border border-zinc-800 shrink-0 font-bold font-mono">
          <Info className="w-4 h-4 text-primary shrink-0" />
          <span>Généré automatiquement d'après vos factures</span>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-zinc-900/40 backdrop-blur-md p-5 rounded-2xl border border-zinc-800/80 shadow-xl flex items-center gap-4 hover:border-zinc-700/80 transition-all">
          <div className="p-3.5 bg-primary/10 rounded-xl text-primary border border-primary/20 shadow-sm">
            <User className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[10px] text-zinc-500 font-black uppercase tracking-widest">Clients actifs</div>
            <div className="text-2xl font-black text-primary leading-none mt-1.5">{totalClients}</div>
          </div>
        </div>

        <div className="bg-zinc-900/40 backdrop-blur-md p-5 rounded-2xl border border-zinc-800/80 shadow-xl flex items-center gap-4 hover:border-zinc-700/80 transition-all">
          <div className="p-3.5 bg-indigo-500/10 rounded-xl text-indigo-400 border border-indigo-500/20 shadow-sm">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[10px] text-zinc-500 font-black uppercase tracking-widest">Fournisseurs</div>
            <div className="text-2xl font-black text-indigo-400 leading-none mt-1.5">{totalSuppliers}</div>
          </div>
        </div>

        <div className="bg-zinc-900/40 backdrop-blur-md p-5 rounded-2xl border border-zinc-800/80 shadow-xl flex items-center gap-4 hover:border-zinc-700/80 transition-all">
          <div className="p-3.5 bg-warning/10 rounded-xl text-warning border border-warning/20 shadow-sm">
            <ArrowUpRight className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[10px] text-zinc-500 font-black uppercase tracking-widest">Créances Clients (À Recevoir)</div>
            <div className="text-xl font-black text-warning leading-none mt-1.5 font-mono">
              {clientOutstanding?.toLocaleString()} <span className="text-xs text-zinc-500">DA</span>
            </div>
          </div>
        </div>

        <div className="bg-zinc-900/40 backdrop-blur-md p-5 rounded-2xl border border-zinc-800/80 shadow-xl flex items-center gap-4 hover:border-zinc-700/80 transition-all">
          <div className="p-3.5 bg-danger/10 rounded-xl text-danger border border-danger/20 shadow-sm">
            <ArrowDownLeft className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[10px] text-zinc-500 font-black uppercase tracking-widest">Dettes Fournisseurs (À Payer)</div>
            <div className="text-xl font-black text-danger leading-none mt-1.5 font-mono">
              {supplierOutstanding?.toLocaleString()} <span className="text-xs text-zinc-500">DA</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main List and Search */}
      <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-xl overflow-hidden">
        <div className="p-6 border-b border-zinc-800/80 flex flex-col md:flex-row gap-4 items-center justify-between bg-zinc-900/20">
          {/* Tabs */}
          <div className="flex bg-zinc-950 p-1.5 rounded-2xl border border-zinc-800/50">
            <button
              onClick={() => setFilterType('ALL')}
              className={`px-4 py-2 text-xs font-black tracking-wide rounded-xl transition-all cursor-pointer ${
                filterType === 'ALL'
                  ? 'bg-zinc-900 text-zinc-100 shadow-lg border border-zinc-800/80'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Tous ({tiersList.length})
            </button>
            <button
              onClick={() => setFilterType('CLIENT')}
              className={`px-4 py-2 text-xs font-black tracking-wide rounded-xl transition-all cursor-pointer ${
                filterType === 'CLIENT'
                  ? 'bg-primary text-white shadow-lg shadow-primary/20'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Clients ({totalClients})
            </button>
            <button
              onClick={() => setFilterType('FOURNISSEUR')}
              className={`px-4 py-2 text-xs font-black tracking-wide rounded-xl transition-all cursor-pointer ${
                filterType === 'FOURNISSEUR'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Fournisseurs ({totalSuppliers})
            </button>
          </div>

          {/* Search bar */}
          <div className="relative w-full md:w-80">
            <Search className="absolute start-3.5 top-3 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Rechercher par nom, NIF, RC..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full ps-10 pe-4 py-2.5 text-xs bg-zinc-950/80 border border-zinc-800/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-zinc-100 placeholder:text-zinc-500 font-bold"
            />
          </div>
        </div>

        {/* Partners Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="bg-zinc-900/50 border-b border-zinc-800/80 text-[10px] font-black uppercase tracking-widest text-zinc-400">
                <th className="px-6 py-4.5">Nom du Partenaire</th>
                <th className="px-6 py-4.5">Type</th>
                <th className="px-6 py-4.5">Identifiants Fiscaux</th>
                <th className="px-6 py-4.5 text-end">Chiffre d'Affaires total</th>
                <th className="px-6 py-4.5 text-end">Montant Réglé</th>
                <th className="px-6 py-4.5 text-end">Encours / Reste dû</th>
                <th className="px-6 py-4.5 text-center">Factures</th>
                <th className="px-6 py-4.5"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50 text-xs">
              {filteredTiers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-16 text-zinc-500 font-bold">
                    Aucun partenaire trouvé
                  </td>
                </tr>
              ) : (
                filteredTiers.map((t, idx) => (
                  <tr 
                    key={idx} 
                    className="hover:bg-zinc-800/30 transition-colors border-b border-zinc-800/40 cursor-pointer group text-zinc-300"
                    onClick={() => setSelectedTier(t)}
                  >
                    <td className="px-6 py-4.5 font-bold text-zinc-100 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-zinc-800 flex items-center justify-center text-zinc-200 border border-zinc-700/50 font-black text-xs shadow-sm">
                        {t.nom.charAt(0).toUpperCase()}
                      </div>
                      <span>{t.nom}</span>
                    </td>
                    <td className="px-6 py-4.5">
                      {t.type === 'CLIENT' && (
                        <span className="bg-success-500/10 text-success border border-success-500/20 px-2.5 py-1 rounded-full font-black text-[10px] uppercase tracking-wide">
                          Client
                        </span>
                      )}
                      {t.type === 'FOURNISSEUR' && (
                        <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-1 rounded-full font-black text-[10px] uppercase tracking-wide">
                          Fournisseur
                        </span>
                      )}
                      {t.type === 'MIXTE' && (
                        <span className="bg-warning/10 text-warning border border-warning/20 px-2.5 py-1 rounded-full font-black text-[10px] uppercase tracking-wide">
                          Client + Fourn.
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4.5 space-y-1 font-mono text-[10px] text-zinc-400">
                      {t.nif && <div><span className="font-extrabold text-zinc-600">NIF:</span> {t.nif}</div>}
                      {t.rc && <div><span className="font-extrabold text-zinc-600">RC:</span> {t.rc}</div>}
                      {!t.nif && !t.rc && <span className="text-zinc-600 italic">Non renseigné</span>}
                    </td>
                    <td className="px-6 py-4.5 text-end font-mono font-black text-zinc-100">
                      {t.totalVolume?.toLocaleString()} DA
                    </td>
                    <td className="px-6 py-4.5 text-end font-mono text-success font-bold">
                      {t.totalPaid?.toLocaleString()} DA
                    </td>
                    <td className={`px-6 py-4.5 text-end font-mono font-black ${
                      t.totalDue > 0 
                        ? (t.type === 'CLIENT' ? 'text-warning' : 'text-danger') 
                        : 'text-zinc-500'
                    }`}>
                      {t.totalDue?.toLocaleString()} DA
                    </td>
                    <td className="px-6 py-4.5 text-center">
                      <span className="bg-zinc-800 text-zinc-300 border border-zinc-700/50 px-2.5 py-1 rounded-lg font-black font-mono shadow-inner text-[11px]">
                        {t.invoiceCount}
                      </span>
                    </td>
                    <td className="px-6 py-4.5 text-end">
                      <button className="text-zinc-500 group-hover:text-primary p-2 rounded-xl hover:bg-zinc-800 transition-all">
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Details Side Panel/Drawer Overlay */}
      {selectedTier && (
        <div className="p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex justify-end">
          <div className="bg-zinc-900 w-full max-w-2xl h-full shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 flex flex-col overflow-hidden animate-slide-left border-s border-zinc-800">
            {/* Drawer Header */}
            <div className="bg-zinc-950 text-white p-6 flex justify-between items-center shrink-0 border-b border-zinc-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white font-black text-lg shadow-lg shadow-primary/20">
                  {selectedTier.nom.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-base font-black text-[#007A3D] dark:text-[#007A3D]">
                    {selectedTier.nom}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-1">
                    {selectedTier.type === 'CLIENT' && (
                      <span className="bg-success-500/10 text-success border border-success-500/20 px-2.5 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider">
                        Fiche Client
                      </span>
                    )}
                    {selectedTier.type === 'FOURNISSEUR' && (
                      <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider">
                        Fiche Fournisseur
                      </span>
                    )}
                    {selectedTier.type === 'MIXTE' && (
                      <span className="bg-warning/10 text-warning border border-warning/20 px-2.5 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider">
                        Fiche Mixte (Client + Fournisseur)
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setSelectedTier(null)}
                className="p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white rounded-xl transition-all cursor-pointer border border-zinc-700/50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Identifiers Card */}
              <div className="bg-zinc-950/40 rounded-2xl p-6 border border-zinc-800/80 space-y-4">
                <h4 className="text-xs font-black uppercase tracking-widest text-zinc-500 flex items-center gap-1.5 pb-1 border-b border-zinc-800/50">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  Identifiants Fiscaux Algériens
                </h4>
                <div className="grid grid-cols-2 gap-5 text-xs">
                  <div className="space-y-1">
                    <span className="text-zinc-500 block font-bold uppercase tracking-wide text-[9px]">NIF (Identification Fiscale) :</span>
                    <span className="font-mono font-black text-zinc-100 bg-zinc-950 border border-zinc-800 px-3 py-1.5 rounded-lg block text-xs">{selectedTier.nif || <span className="text-zinc-600 italic font-medium">Non renseigné</span>}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-zinc-500 block font-bold uppercase tracking-wide text-[9px]">NIS (Statistique) :</span>
                    <span className="font-mono font-black text-zinc-100 bg-zinc-950 border border-zinc-800 px-3 py-1.5 rounded-lg block text-xs">{selectedTier.nis || <span className="text-zinc-600 italic font-medium">Non renseigné</span>}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-zinc-500 block font-bold uppercase tracking-wide text-[9px]">RC (Registre de Commerce) :</span>
                    <span className="font-mono font-black text-zinc-100 bg-zinc-950 border border-zinc-800 px-3 py-1.5 rounded-lg block text-xs">{selectedTier.rc || <span className="text-zinc-600 italic font-medium">Non renseigné</span>}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-zinc-500 block font-bold uppercase tracking-wide text-[9px]">AI (Article d'Imposition) :</span>
                    <span className="font-mono font-black text-zinc-100 bg-zinc-950 border border-zinc-800 px-3 py-1.5 rounded-lg block text-xs">{selectedTier.ai || <span className="text-zinc-600 italic font-medium">Non renseigné</span>}</span>
                  </div>
                </div>
              </div>

              {/* Financial Dashboard */}
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4.5 bg-zinc-950/40 border border-zinc-800 rounded-xl hover:border-zinc-700/80 transition-all shadow-md">
                  <div className="text-[10px] text-zinc-500 font-black uppercase tracking-widest">Volume total</div>
                  <div className="text-base font-black text-zinc-100 mt-2 font-mono">
                    {selectedTier.totalVolume?.toLocaleString()} <span className="text-[10px] text-zinc-500 font-sans">DA</span>
                  </div>
                </div>
                <div className="p-4.5 bg-success-500/5 border border-success-500/10 rounded-xl hover:border-success-500/20 transition-all shadow-md">
                  <div className="text-[10px] text-success font-black uppercase tracking-widest">Réglé / Encaissé</div>
                  <div className="text-base font-black text-success mt-2 font-mono">
                    {selectedTier.totalPaid?.toLocaleString()} <span className="text-[10px] text-success-300 font-sans">DA</span>
                  </div>
                </div>
                <div className={`p-4.5 border rounded-xl hover:scale-[1.01] transition-all shadow-md ${
                  selectedTier.totalDue > 0
                    ? (selectedTier.type === 'CLIENT' ? 'bg-warning/5 border-warning/10 text-warning' : 'bg-danger/5 border-danger/10 text-danger')
                    : 'bg-zinc-950/40 border-zinc-800 text-zinc-500'
                }`}>
                  <div className="text-[10px] font-black uppercase tracking-widest">Reste dû</div>
                  <div className="text-base font-black mt-2 font-mono">
                    {selectedTier.totalDue?.toLocaleString()} <span className="text-[10px] font-sans">DA</span>
                  </div>
                </div>
              </div>

              {/* Transactions list */}
              <div className="space-y-3.5">
                <h4 className="text-xs font-black uppercase tracking-widest text-zinc-500 flex items-center gap-1.5 pb-1 border-b border-zinc-800/50">
                  <FileText className="w-4 h-4 text-primary" />
                  Historique des Transactions ({selectedTier.invoiceCount})
                </h4>
                
                <div className="divide-y divide-zinc-800/50 border border-zinc-800/80 rounded-2xl overflow-hidden bg-zinc-950/20 shadow-xl">
                  {selectedTier.facturesList.map((f, i) => (
                    <div key={i} className="p-4.5 hover:bg-zinc-800/20 transition-colors flex items-center justify-between text-xs border-b border-zinc-800/40">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-zinc-100 text-sm">Facture {f.numero}</span>
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-lg border ${
                            f.type === 'VENTE' ? 'bg-success-500/10 text-success border-success-500/20' : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                          }`}>
                            {f.type === 'VENTE' ? 'Vente' : 'Achat'}
                          </span>
                        </div>
                        <div className="text-zinc-500 text-[10px] font-mono font-bold">{f.date}</div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-end space-y-1">
                          <div className="font-black text-zinc-100 font-mono text-sm">{(f.totalTTC || 0)?.toLocaleString()} DA</div>
                          <div className="text-[9px] text-zinc-500 font-black uppercase tracking-wide">
                            {f.paymentMethod === 'CASH' && 'Espèces (Caisse)'}
                            {f.paymentMethod === 'BANK' && 'Chèque / Virement'}
                            {f.paymentMethod === 'CREDIT' && 'Crédit (Non réglé)'}
                          </div>
                        </div>

                        <div className="shrink-0">
                          {f.isAccounted ? (
                            <span className="text-[9px] bg-success-500/10 text-success font-black uppercase border border-success-500/20 px-2.5 py-1 rounded-lg">
                              Comptabilisé
                            </span>
                          ) : (
                            <span className="text-[9px] bg-warning/10 text-warning font-black uppercase border border-warning/20 px-2.5 py-1 rounded-lg">
                              Brouillon
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="bg-zinc-950 px-6 py-4.5 border-t border-zinc-800 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setSelectedTier(null)}
                className="px-5 py-2.5 bg-zinc-850 hover:bg-zinc-800 border border-zinc-800/80 rounded-xl text-xs font-black tracking-wide text-zinc-300 transition-all cursor-pointer hover:text-white"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
