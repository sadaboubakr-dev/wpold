/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getWilayas, getDairasByWilayaId, getCommunesByWilayaId, getCommunesByDairaId } from 'algeria-locations';
import React, { useState, useEffect } from 'react';
import { CompanyListItem, EnterpriseInfo } from '../types';
import { Users, Building2, Plus, Trash2, CheckCircle2, ArrowRightLeft, ShieldAlert, Award, Calendar, Landmark, Info, AlertCircle, X, Check, Search, ChevronDown, Filter } from 'lucide-react';

interface CompaniesProps {
  companiesList: CompanyListItem[];
  usersList?: any[];
  currentUserRole?: string;
  currentUserId?: string;
  activeCompanyId: string;
  onSelectCompany: (id: string) => Promise<boolean>;
  onCreateCompany: (data: any) => Promise<boolean>;
  onDeleteCompany: (id: string) => Promise<boolean>;
  onCreateNewExercice?: (data: { sourceCompanyId: string; newExercice: string; carryOverBalances: boolean }) => Promise<{ success: boolean; error?: string }>;
}

export default function Companies({
  companiesList,
  usersList = [],
  currentUserRole,
  currentUserId,
  activeCompanyId,
  onSelectCompany,
  onCreateCompany,
  onDeleteCompany,
  onCreateNewExercice
}: CompaniesProps) {
  const [isCreating, setIsCreating] = useState(companiesList.length === 0);
  
  useEffect(() => {
    if (companiesList.length === 0) {
      setIsCreating(true);
    }
  }, [companiesList.length]);
  
  // New company form states
  const [nom, setNom] = useState('');
  const [regime, setRegime] = useState<'REEL' | 'IFU'>('REEL');
  const [exercice, setExercice] = useState('2026');
  const [nif, setNif] = useState('');
  const [adresse, setAdresse] = useState('');
  const [wilaya, setWilaya] = useState('');
  const [daira, setDaira] = useState('');
  const [commune, setCommune] = useState('');
  const [codesActivite, setCodesActivite] = useState('');
  const [nis, setNis] = useState('');
  const [rc, setRc] = useState('');
  const [ai, setAi] = useState('');
  const [copyAccountsFrom, setCopyAccountsFrom] = useState('');
  const [copyDemoData, setCopyDemoData] = useState(false);

  // New fiscal year modal states
  const [isUsersModalOpen, setIsUsersModalOpen] = useState(false);
  const [selectedCompanyForUsers, setSelectedCompanyForUsers] = useState<CompanyListItem | null>(null);
  const [authorizedUserIds, setAuthorizedUserIds] = useState<string[]>([]);

  const [isNewExerciceModalOpen, setIsNewExerciceModalOpen] = useState(false);
  const [selectedCompanyForNewExercice, setSelectedCompanyForNewExercice] = useState<CompanyListItem | null>(null);
  const [newExerciceYear, setNewExerciceYear] = useState('');
  const [carryOverBalances, setCarryOverBalances] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterRegime, setFilterRegime] = useState<string>('ALL');
  const [filterExercice, setFilterExercice] = useState<string>('ALL');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Confirmation modal state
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

  const handleSelect = async (id: string) => {
    if (id === activeCompanyId) return;
    setLoading(true);
    const success = await onSelectCompany(id);
    setLoading(false);
    if (success) {
      setSuccessMsg('Société activée avec succès !');
      setTimeout(() => setSuccessMsg(''), 3000);
    }
  };

  const handleDelete = (id: string, name: string) => {
    if (companiesList.length <= 1) {
      setConfirmState({
        isOpen: true,
        title: 'Action impossible',
        message: 'Impossible de supprimer la seule société disponible dans votre instance.',
        onConfirm: () => setConfirmState(prev => ({ ...prev, isOpen: false }))
      });
      return;
    }
    
    setConfirmState({
      isOpen: true,
      title: 'Supprimer la société',
      message: `Êtes-vous sûr de vouloir supprimer définitivement la société "${name}" ? Cette action effacera également son plan comptable, ses écritures de journaux et ses factures associées de manière irréversible.`,
      onConfirm: async () => {
        setConfirmState(prev => ({ ...prev, isOpen: false }));
        setLoading(true);
        const success = await onDeleteCompany(id);
        setLoading(false);
        if (success) {
          setSuccessMsg('Société supprimée avec succès.');
          setTimeout(() => setSuccessMsg(''), 3000);
        } else {
          setErrorMsg('Erreur lors de la suppression de la société.');
          setTimeout(() => setErrorMsg(''), 4000);
        }
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nom.trim()) {
      setErrorMsg("Veuillez spécifier le nom ou la raison sociale de l'entreprise.");
      return;
    }

    if (nif && nif.length !== 15) {
      setErrorMsg("Le NIF doit être composé d'exactement 15 chiffres.");
      return;
    }

    setLoading(true);
    setErrorMsg('');
    
    const payload = {
      nom,
      regime,
      exercice,
      nif,
      adresse,
      wilaya,
      daira,
      commune,
      codesActivite,
      nis,
      rc,
      ai,
      copyAccountsFrom: copyAccountsFrom || undefined,
      copyAllFrom: copyDemoData ? 'demo' : undefined
    };

    const success = await onCreateCompany(payload);
    setLoading(false);
    
    if (success) {
      setSuccessMsg(`La société "${nom}" a été créée et activée avec succès !`);
      setIsCreating(false);
      // Reset form fields
      setNom('');
      setRegime('REEL');
      setExercice('2026');
      setNif('');
      setAdresse('');
      setWilaya('');
      setDaira('');
      setCommune('');
      setCodesActivite('');
      setNis('');
      setRc('');
      setAi('');
      setCopyAccountsFrom('');
      setCopyDemoData(false);
      setTimeout(() => setSuccessMsg(''), 4000);
    } else {
      setErrorMsg('Une erreur est survenue lors de la création de la société.');
    }
  };

  
  const handleOpenUsersModal = (company: CompanyListItem) => {
    setSelectedCompanyForUsers(company);
    setAuthorizedUserIds(company.authorizedUsers || []);
    setIsUsersModalOpen(true);
  };

  const handleSaveUsers = async () => {
    if (!selectedCompanyForUsers) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/companies/${selectedCompanyForUsers.id}/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ authorizedUsers: authorizedUserIds })
      });
      if (res.ok) {
        setIsUsersModalOpen(false);
        window.location.reload();
      } else {
        alert('Erreur lors de la mise à jour des utilisateurs');
      }
    } catch (e) {
      alert('Erreur lors de la mise à jour des utilisateurs');
    }
  };

  const handleOpenNewExerciceModal = (company: CompanyListItem) => {
    setSelectedCompanyForNewExercice(company);
    // Pre-fill with the next year
    const currentYear = parseInt(company.exercice, 10);
    const nextYear = isNaN(currentYear) ? new Date().getFullYear() : currentYear + 1;
    setNewExerciceYear(nextYear.toString());
    setCarryOverBalances(true);
    setIsNewExerciceModalOpen(true);
    setErrorMsg('');
  };

  const handleNewExerciceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompanyForNewExercice || !onCreateNewExercice) return;

    if (!/^\d{4}$/.test(newExerciceYear)) {
      setErrorMsg("L'année d'exercice doit comporter 4 chiffres (ex: 2027).");
      return;
    }

    setLoading(true);
    setErrorMsg('');

    const res = await onCreateNewExercice({
      sourceCompanyId: selectedCompanyForNewExercice.id,
      newExercice: newExerciceYear,
      carryOverBalances
    });

    setLoading(false);

    if (res.success) {
      setSuccessMsg(`L'exercice ${newExerciceYear} pour la société "${selectedCompanyForNewExercice.nom}" a été créé et activé !`);
      setIsNewExerciceModalOpen(false);
      setTimeout(() => setSuccessMsg(''), 4000);
    } else {
      setErrorMsg(res.error || "Une erreur est survenue lors de la création du nouvel exercice.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-black dark: tracking-tight flex items-center gap-2">
            <Building2 className="w-7 h-7 text-primary" />
            Gestion Multi-Sociétés
          </h1>
          <p className="text-sm text-zinc-400 font-medium">
            Créez, gérez et alternez instantanément entre plusieurs entreprises ou filiales autonomes.
          </p>
        </div>
        <button
          onClick={() => {
            setIsCreating(!isCreating);
            setErrorMsg('');
          }}
          className="inline-flex items-center justify-center px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-primary/20 gap-2 cursor-pointer active:scale-95"
        >
          <Plus className="w-4 h-4" />
          {companiesList.length === 0 ? 'Créer ma première société' : (isCreating ? 'Retour à la liste' : 'Nouvelle Société')}
        </button>
      </div>

      {successMsg && (
        <div className="p-4 bg-success/10 text-success rounded-2xl text-xs font-bold border border-success/20 flex items-center gap-3 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-danger/10 text-danger rounded-2xl text-xs font-bold border border-danger/20 flex items-center gap-3 animate-fade-in">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {isCreating ? (
        /* Create Company Form */
        <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-lg overflow-hidden max-w-3xl animate-scale-in">
          <div className="p-6 border-b border-zinc-800/60 bg-zinc-950/20">
            <h3 className="font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C] text-sm uppercase tracking-wider">Création d'une Nouvelle Structure</h3>
            <p className="text-xs text-zinc-400 mt-1.5 font-medium">Configurez les options juridiques et initialisez les comptes de base.</p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider font-sans">Raison Sociale / Nom Commercial *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex. Sarl El-Anik Import"
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  className="w-full bg-white text-black border border-zinc-200 dark:border-zinc-800 rounded-xl p-3  text-xs focus:outline-none focus:border-primary font-bold transition-all"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Adresse du Siège Social</label>
                <input
                  type="text"
                  placeholder="Ex. Rue Larbi Ben M'hidi, Oran, Algérie"
                  value={adresse}
                  onChange={(e) => setAdresse(e.target.value)}
                  className="w-full bg-white text-black border border-zinc-200 dark:border-zinc-800 rounded-xl p-3  text-xs focus:outline-none focus:border-primary font-bold transition-all"
                />
              </div>

              
        {(() => {
          const wilayasList = getWilayas();
          const selectedWilayaObj = wilayasList.find(w => w.name === wilaya || w.code + ' - ' + w.name === wilaya);
          const dairasList = selectedWilayaObj ? getDairasByWilayaId(selectedWilayaObj.id) : [];
          const selectedDairaObj = dairasList.find(d => d.name === daira);
          const communesList = selectedDairaObj ? getCommunesByDairaId(selectedDairaObj.id) : (selectedWilayaObj ? getCommunesByWilayaId(selectedWilayaObj.id) : []);
          return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:col-span-2">
              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Wilaya</label>
                <select
                  value={wilaya}
                  onChange={(e) => {
                    setWilaya(e.target.value);
                    setDaira('');
                    setCommune('');
                  }}
                  className="w-full bg-white text-black border border-zinc-200 dark:border-zinc-800 rounded-xl p-3  text-xs focus:outline-none focus:border-primary font-bold transition-all"
                >
                  <option value="" className="text-zinc-900 font-bold">Sélectionner une wilaya</option>
                  {wilayasList.map(w => (
                    <option key={w.id} value={w.name} className="text-zinc-900 font-bold">{w.code} - {w.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Daïra</label>
                <select
                  value={daira}
                  onChange={(e) => {
                    setDaira(e.target.value);
                    setCommune('');
                  }}
                  className="w-full bg-white text-black border border-zinc-200 dark:border-zinc-800 rounded-xl p-3  text-xs focus:outline-none focus:border-primary font-bold transition-all"
                  disabled={!wilaya}
                >
                  <option value="" className="text-zinc-900 font-bold">Sélectionner une daïra</option>
                  {dairasList.map(d => (
                    <option key={d.id} value={d.name} className="text-zinc-900 font-bold">{d.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Commune</label>
                <select
                  value={commune}
                  onChange={(e) => setCommune(e.target.value)}
                  className="w-full bg-white text-black border border-zinc-200 dark:border-zinc-800 rounded-xl p-3  text-xs focus:outline-none focus:border-primary font-bold transition-all"
                  disabled={!wilaya}
                >
                  <option value="" className="text-zinc-900 font-bold">Sélectionner une commune</option>
                  {communesList.map(c => (
                    <option key={c.id} value={c.name} className="text-zinc-900 font-bold">{c.name}</option>
                  ))}
                </select>
              </div>
            </div>
          );
        })()}


              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Régime d'Imposition *</label>
                <select
                  value={regime}
                  onChange={(e) => setRegime(e.target.value as any)}
                  className="w-full bg-white text-black border border-zinc-200 dark:border-zinc-800 rounded-xl p-3  text-xs focus:outline-none focus:border-primary font-bold transition-all"
                >
                  <option value="REEL" className="text-zinc-900 font-bold">Régime du Réel (Déclaration G50)</option>
                  <option value="IFU" className="text-zinc-900 font-bold">Régime Simplifié IFU (Déclaration G12)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Exercice Actuel *</label>
                <input
                  type="text"
                  required
                  value={exercice}
                  onChange={(e) => setExercice(e.target.value)}
                  className="w-full bg-white text-black border border-zinc-200 dark:border-zinc-800 rounded-xl p-3  text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
                />
              </div>


              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Code(s) d'Activité</label>
                <input
                  type="text"
                  placeholder="Ex. 602231, 602232"
                  value={codesActivite}
                  onChange={(e) => setCodesActivite(e.target.value)}
                  className="w-full bg-white text-black border border-zinc-200 dark:border-zinc-800 rounded-xl p-3  text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">NIF (15 chiffres)</label>
                <input
                  type="text"
                  placeholder="Ex. 001516091000234"
                  value={nif}
                  onChange={(e) => setNif(e.target.value)}
                  className="w-full bg-white text-black border border-zinc-200 dark:border-zinc-800 rounded-xl p-3  text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">NIS</label>
                <input
                  type="text"
                  placeholder="Ex. 198816110009988"
                  value={nis}
                  onChange={(e) => setNis(e.target.value)}
                  className="w-full bg-white text-black border border-zinc-200 dark:border-zinc-800 rounded-xl p-3  text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Registre du Commerce (RC)</label>
                <input
                  type="text"
                  placeholder="Ex. 16/00-1234567B15"
                  value={rc}
                  onChange={(e) => setRc(e.target.value)}
                  className="w-full bg-white text-black border border-zinc-200 dark:border-zinc-800 rounded-xl p-3  text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Article d'Imposition (AI)</label>
                <input
                  type="text"
                  placeholder="Ex. 16010023445"
                  value={ai}
                  onChange={(e) => setAi(e.target.value)}
                  className="w-full bg-white text-black border border-zinc-200 dark:border-zinc-800 rounded-xl p-3  text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
                />
              </div>
            </div>

            {/* Template Initialization */}
            <div className="pt-5 border-t border-zinc-800/60 space-y-4">
              <h4 className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Initialisation & Plan Comptable (SCF)</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Copier le plan comptable de :</label>
                  <select
                    value={copyAccountsFrom}
                    onChange={(e) => setCopyAccountsFrom(e.target.value)}
                    className="w-full bg-white text-black border border-zinc-200 dark:border-zinc-800 rounded-xl p-3  text-xs focus:outline-none focus:border-primary font-bold transition-all"
                  >
                    <option value="" className="text-zinc-900 font-bold">-- Utiliser le plan par défaut SCF Algérie --</option>
                    {companiesList.map(c => (
                      <option key={c.id} value={c.id} className="text-zinc-900 font-bold">{c.nom}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center pt-5">
                  <label className="relative flex items-center gap-2.5 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={copyDemoData}
                      onChange={(e) => setCopyDemoData(e.target.checked)}
                      className="rounded border-zinc-800 text-primary bg-zinc-950 focus:ring-primary h-4.5 w-4.5 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-zinc-350 group-hover:text-zinc-200 transition-colors">Générer les écritures de démonstration (Demo)</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-zinc-800/60 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="px-4.5 py-2.5 border border-zinc-800 bg-zinc-900 hover:bg-zinc-850 rounded-xl text-xs font-black uppercase tracking-wider text-zinc-350 hover:text-white cursor-pointer transition-all"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg shadow-primary/15 transition-all cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Création...' : 'Créer et Activer la Société'}
              </button>
            </div>
          </form>
        </div>
      ) : (() => {
        // Group companies by name
        const groupedCompanies: {
          [key: string]: {
            nom: string;
            nif: string;
            regime: 'REEL' | 'IFU'; ownerId?: string; years: { id: string; exercice: string }[];
          }
        } = {};

        const availableYears = Array.from(new Set(companiesList.map(c => c.exercice))).sort().reverse();

        companiesList.forEach((company) => {
          const searchLower = searchTerm.toLowerCase();
          if (searchTerm && !company.nom.toLowerCase().includes(searchLower) && !(company.nif && company.nif.includes(searchLower))) {
            return;
          }
          if (filterRegime !== 'ALL' && company.regime !== filterRegime) {
            return;
          }
          if (filterExercice !== 'ALL' && company.exercice !== filterExercice) {
            return;
          }
          const key = company.nom.trim().toLowerCase();
          if (!groupedCompanies[key]) {
            groupedCompanies[key] = {
              nom: company.nom,
              nif: company.nif,
              regime: company.regime, ownerId: company.ownerId, years: []
            };
          }
          groupedCompanies[key].years.push({
            id: company.id,
            exercice: company.exercice
          });
        });

        const groupedList = Object.values(groupedCompanies);

        return (
          <div className="space-y-6">
            {/* Search and Filters */}
            <div className="space-y-3 animate-fade-in">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-zinc-900/60 p-4 rounded-2xl border border-zinc-800/80 shadow-xl backdrop-blur-md">
                {/* Search Area */}
                <div className="relative flex-1 w-full">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Search className={`h-4 w-4 transition-colors ${searchTerm ? 'text-primary' : 'text-zinc-500'}`} />
                  </div>
                  <input
                    type="text"
                    placeholder="Rechercher une entreprise par nom ou NIF..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-zinc-950/80 border border-zinc-800 text-zinc-100 text-xs font-semibold rounded-xl pl-10 pr-10 py-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all placeholder:text-zinc-600 hover:border-zinc-700 shadow-inner"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-500 hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                
                {/* Filters Area */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto">
                  <div className="hidden sm:flex items-center gap-2 pl-1 shrink-0">
                    <Filter className="w-3.5 h-3.5 text-zinc-500" />
                    <span className="text-[10px] font-black text-zinc-400 uppercase tracking-wider">Filtres</span>
                  </div>

                  <div className="grid grid-cols-2 sm:flex gap-2 sm:gap-3 w-full sm:w-auto">
                    {/* Exercise Filter */}
                    <div className="relative group w-full sm:w-auto">
                      <select
                        value={filterExercice}
                        onChange={(e) => setFilterExercice(e.target.value)}
                        className="w-full bg-zinc-950/80 border border-zinc-800 text-zinc-350 text-xs font-bold rounded-xl pl-3.5 pr-8 sm:pr-9 py-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all appearance-none sm:min-w-[140px] hover:border-zinc-700 cursor-pointer text-ellipsis"
                      >
                        <option value="ALL" className="bg-white text-black font-bold">Tous les exercices</option>
                        {availableYears.map(year => (
                          <option key={year} value={year} className="bg-white text-black font-bold">Exercice {year}</option>
                        ))}
                      </select>
                      <div className="absolute inset-y-0 right-0 flex items-center pr-2.5 sm:pr-3 pointer-events-none text-zinc-500 group-hover:text-zinc-300 transition-colors">
                        <ChevronDown className="w-4 h-4" />
                      </div>
                    </div>

                    {/* Regime Filter */}
                    <div className="relative group w-full sm:w-auto">
                      <select
                        value={filterRegime}
                        onChange={(e) => setFilterRegime(e.target.value)}
                        className="w-full bg-zinc-950/80 border border-zinc-800 text-zinc-350 text-xs font-bold rounded-xl pl-3.5 pr-8 sm:pr-9 py-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all appearance-none sm:min-w-[150px] hover:border-zinc-700 cursor-pointer text-ellipsis"
                      >
                        <option value="ALL" className="bg-white text-black font-bold">Tous les régimes</option>
                        <option value="REEL" className="bg-white text-black font-bold">Régime Réel</option>
                        <option value="IFU" className="bg-white text-black font-bold">Régime IFU</option>
                      </select>
                      <div className="absolute inset-y-0 right-0 flex items-center pr-2.5 sm:pr-3 pointer-events-none text-zinc-500 group-hover:text-zinc-300 transition-colors">
                        <ChevronDown className="w-4 h-4" />
                      </div>
                    </div>
                  </div>

                  {/* Clear All Filters Button (Only shown if filtered) */}
                  {(searchTerm || filterRegime !== 'ALL' || filterExercice !== 'ALL') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm('');
                        setFilterRegime('ALL');
                        setFilterExercice('ALL');
                      }}
                      className="w-full sm:w-auto text-[10px] font-black uppercase tracking-wider text-primary hover:text-primary/95 transition-colors py-2.5 sm:py-1.5 px-3 bg-primary/10 border border-primary/20 hover:bg-primary/20 rounded-xl sm:rounded-lg whitespace-nowrap active:scale-95"
                    >
                      Réinitialiser
                    </button>
                  )}
                </div>
              </div>

              {/* Status/Counter Bar */}
              <div className="flex items-center justify-between px-2 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-700 animate-pulse" />
                  <span>{groupedList.length} {groupedList.length > 1 ? 'entreprises trouvées' : 'entreprise trouvée'}</span>
                </div>
                {(searchTerm || filterRegime !== 'ALL' || filterExercice !== 'ALL') && (
                  <span className="text-primary font-black text-[9px] bg-primary/10 px-2.5 py-0.5 rounded border border-primary/20">Filtres Actifs</span>
                )}
              </div>
            </div>

            {/* Companies Cards Grid */}
            {groupedList.length === 0 ? (
              <div className="text-center py-10 text-zinc-500 text-sm">
                Aucune société trouvée correspondant à votre recherche.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-fade-in">
                {groupedList.map((group) => {
              // Sort years ascending so they are chronological
              group.years.sort((a, b) => a.exercice.localeCompare(b.exercice));
              
              const isGroupActive = group.years.some(y => y.id === activeCompanyId);
              
              return (
                <div
                  key={group.nom}
                  className={`bg-zinc-900/40 backdrop-blur-md rounded-2xl border transition-all duration-300 flex flex-col justify-between overflow-hidden shadow-lg ${
                    isGroupActive 
                      ? 'border-primary ring-2 ring-primary/10 shadow-primary/5' 
                      : 'border-zinc-800/80 hover:border-zinc-750'
                  }`}
                >
                  {/* Header card banner */}
                  <div className="p-6 space-y-4">
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl border ${isGroupActive ? 'bg-primary/10 text-primary border-primary/20' : 'bg-zinc-950 text-zinc-500 border-zinc-850'}`}>
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-extrabold text-[#686A6C] dark:text-[#686A6C] text-sm line-clamp-1">{group.nom}</h3>
                          <p className="text-[10px] text-zinc-500 font-mono tracking-tight mt-0.5">
                            Régime : {group.regime === 'REEL' ? 'Réel' : 'IFU'}
                            {group.ownerId && (
                              <span className="ml-2 pl-2 border-l border-zinc-700/50">
                                Créé par : {usersList?.find(u => u.id === group.ownerId)?.name || usersList?.find(u => u.id === group.ownerId)?.email || 'Inconnu'}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      {isGroupActive && (
                        <span className="bg-primary/10 text-primary text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border border-primary/20 flex items-center gap-1 shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" /> Actif
                        </span>
                      )}
                    </div>

                    <div className="space-y-2 pt-1">
                      <span className="text-[9px] uppercase tracking-wider text-zinc-500 block font-black">Exercices comptables</span>
                      
                      <div className="flex flex-wrap gap-2">
                        {group.years.map((y) => {
                          const isYearActive = y.id === activeCompanyId;
                          return (
                            <div key={y.id} className="inline-flex items-center bg-zinc-950/60 border border-zinc-850/40 rounded-xl overflow-hidden hover:border-zinc-750 transition-all">
                              <button
                                type="button"
                                disabled={loading}
                                onClick={() => handleSelect(y.id)}
                                className={`px-2.5 py-1.5 text-[11px] font-bold font-mono flex items-center gap-1.5 cursor-pointer transition-all ${
                                  isYearActive
                                    ? 'bg-primary/10 text-primary font-black'
                                    : 'text-zinc-400 hover:text-zinc-200'
                                }`}
                                title={isYearActive ? "Exercice actuellement actif" : `Activer l'exercice ${y.exercice}`}
                              >
                                <Calendar className="w-3.5 h-3.5" />
                                {y.exercice}
                              </button>
                              
                              {!isYearActive && (
                                <button
                                  type="button"
                                  onClick={() => handleDelete(y.id, `${group.nom} (${y.exercice})`)}
                                  disabled={loading}
                                  title={`Supprimer définitivement l'exercice ${y.exercice}`}
                                  className="px-2 py-1.5 text-zinc-500 hover:text-danger hover:bg-danger/10 transition-colors border-l border-zinc-850/40 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => {
                            // Pre-fill modal with the first company entry representing the group
                            const sampleCompany = companiesList.find(c => c.nom.trim().toLowerCase() === group.nom.trim().toLowerCase());
                            if (sampleCompany) {
                              handleOpenNewExerciceModal(sampleCompany);
                            }
                          }}
                          disabled={loading}
                          className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold font-mono flex items-center gap-1 bg-zinc-900 hover:bg-zinc-850 text-primary border border-zinc-800 border-dashed cursor-pointer hover:border-primary/40 transition-all"
                          title="Ajouter une nouvelle année d'exercice"
                        >
                          <Plus className="w-3.5 h-3.5" /> Nouveau
                        </button>
                      </div>
                    </div>

                    <div className="text-[11px] text-zinc-400 font-mono flex flex-col gap-1.5 pt-3 border-t border-zinc-850/40">
                      <div><span className="text-zinc-500 font-sans font-bold">NIF :</span> {group.nif || 'Néant'}</div>
                    </div>
                  </div>

                  
                  {/* Footer card controls */}
                  <div className="px-6 py-3.5 bg-zinc-950/40 border-t border-zinc-850/40 flex justify-between items-center text-xs">
                    {isGroupActive ? (
                      <span className="font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> En cours d'utilisation
                      </span>
                    ) : (
                      <span className="font-bold text-zinc-500 flex items-center gap-1.5">
                        Sélectionnez un exercice ci-dessus
                      </span>
                    )}

                    {/* Manage Users Button */}
                    <div className="flex items-center">
                      {(() => {
                        const sampleCompany = companiesList.find(c => c.nom.trim().toLowerCase() === group.nom.trim().toLowerCase());
                        if (sampleCompany && (currentUserRole === 'SUPER_ADMIN' || currentUserRole === 'ADMIN')) {
                          return (
                            <button
                              type="button"
                              onClick={() => handleOpenUsersModal(sampleCompany)}
                              className="px-3 py-1.5 text-[11px] font-bold tracking-wider text-zinc-400 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
                              title="Gérer l'accès des utilisateurs à cette société"
                            >
                              <Users className="w-3.5 h-3.5" /> Utilisateurs
                            </button>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
          )}
          </div>
        );
      })()}

      {/* Info Notice card */}
      <div className="bg-zinc-900/40 backdrop-blur-md text-zinc-300 rounded-2xl p-5 border border-zinc-800/80 flex gap-4 text-xs max-w-3xl">
        <Landmark className="w-6 h-6 shrink-0 text-primary" />
        <div className="space-y-1">
          <strong className="block text-sm font-bold text-white">Séparation d'exercices et de données</strong>
          <p className="leading-relaxed">
            Chaque société créée dispose de sa propre base comptable étanche conforme au Système Comptable Financier (SCF) d'Algérie. Les bilans, tableaux de comptes de résultats (TCR), et déclarations d'impôts (G50 / G12) sont calculés de manière entièrement isolée d'un dossier à l'autre.
          </p>
        </div>
      </div>

      {/* Custom Confirmation Modal */}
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

      {/* Custom New Fiscal Year Modal */}
      
      {/* Manage Users Modal */}
      {isUsersModalOpen && selectedCompanyForUsers && (
        <div className="p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 w-full max-w-md shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 relative">
            <button 
              type="button"
              onClick={() => setIsUsersModalOpen(false)}
              className="absolute top-5 right-5 text-zinc-500 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C] flex items-center gap-2 mb-2">
              <Users className="w-5 h-5 text-primary" /> Attacher des utilisateurs
            </h3>
            <p className="text-xs text-zinc-400 mb-6 font-medium">
              Gérez les accès à la société <span className="text-primary font-bold">{selectedCompanyForUsers.nom}</span>.
            </p>

            <div className="space-y-3 mb-8 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
              {usersList.filter(u => u.id !== selectedCompanyForUsers.ownerId).map(user => (
                <label key={user.id} className="flex items-center gap-3 p-3 rounded-xl border border-zinc-850 hover:border-zinc-700 bg-zinc-900/50 hover:bg-zinc-900 cursor-pointer transition-colors group">
                  <input
                    type="checkbox"
                    checked={authorizedUserIds.includes(user.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setAuthorizedUserIds([...authorizedUserIds, user.id]);
                      } else {
                        setAuthorizedUserIds(authorizedUserIds.filter(id => id !== user.id));
                      }
                    }}
                    className="rounded border-zinc-700 text-primary bg-zinc-950 focus:ring-primary h-4 w-4 cursor-pointer"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-zinc-200 group-hover:text-white transition-colors">{user.name}</p>
                    <p className="text-[10px] text-zinc-500">{user.email} &bull; {user.role}</p>
                  </div>
                </label>
              ))}
              {usersList.length <= 1 && (
                <p className="text-xs text-zinc-500 italic text-center py-4">Aucun autre utilisateur disponible.</p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-zinc-850">
              <button
                type="button"
                onClick={() => setIsUsersModalOpen(false)}
                className="px-4 py-2 border border-zinc-800 hover:bg-zinc-900 text-zinc-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleSaveUsers}
                className="px-5 py-2 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
              >
                Enregistrer les accès
              </button>
            </div>
          </div>
        </div>
      )}

      {isNewExerciceModalOpen && selectedCompanyForNewExercice && (
        <div className="p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-zinc-900 rounded-2xl shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 border border-zinc-800/80 max-w-md w-full overflow-hidden animate-scale-in">
            <div className="p-6 border-b border-zinc-800/60 bg-zinc-950/20">
              <h3 className="text-sm font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                Nouvel Exercice Comptable
              </h3>
              <p className="text-xs text-zinc-400 font-medium mt-1">
                Créez une nouvelle année d'exercice pour la société <strong>{selectedCompanyForNewExercice.nom}</strong>.
              </p>
            </div>

            <form onSubmit={handleNewExerciceSubmit}>
              <div className="p-6 space-y-4">
                {errorMsg && (
                  <div className="p-3.5 bg-danger/10 text-danger rounded-xl text-xs font-bold border border-danger/20 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">
                    Nouvelle Année d'Exercice (4 chiffres) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={4}
                    placeholder="Ex. 2027"
                    value={newExerciceYear}
                    onChange={(e) => setNewExerciceYear(e.target.value)}
                    className="w-full bg-white text-black border border-zinc-200 dark:border-zinc-800 rounded-xl p-3  text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
                  />
                </div>

                <div className="bg-zinc-950/40 p-3.5 rounded-xl border border-zinc-850/60 space-y-3">
                  <label className="relative flex items-start gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={carryOverBalances}
                      onChange={(e) => setCarryOverBalances(e.target.checked)}
                      className="rounded border-zinc-800 text-primary bg-zinc-950 focus:ring-primary h-4.5 w-4.5 cursor-pointer mt-0.5"
                    />
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-zinc-300 group-hover:text-zinc-200 transition-colors block">
                        Reporter les soldes de clôture
                      </span>
                      <span className="text-[10px] text-zinc-500 font-medium block leading-relaxed">
                        Calcule automatiquement les soldes de clôture de l'exercice actuel (Comptes de bilan des classes 1 à 5) et génère une écriture d'ouverture (Report à nouveau) au 01/01/{newExerciceYear || 'AAAA'}.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              <div className="bg-zinc-950 px-6 py-4.5 flex justify-end gap-3 border-t border-zinc-850">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setIsNewExerciceModalOpen(false)}
                  className="px-4.5 py-2.5 border border-zinc-800 bg-zinc-900 hover:bg-zinc-850 rounded-xl text-xs font-black uppercase tracking-wider text-zinc-300 hover:text-white cursor-pointer transition-all disabled:opacity-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg shadow-primary/15 cursor-pointer transition-all disabled:opacity-50"
                >
                  {loading ? 'Création...' : 'Créer l\'Exercice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
