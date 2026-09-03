/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getWilayas, getDairasByWilayaId, getCommunesByWilayaId, getCommunesByDairaId } from 'algeria-locations';
import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Chip,
  Alert,
  AlertTitle,
  Button as MuiButton,
  LinearProgress,
  Paper,
  Stack
} from '@mui/material';
import {
  FlashOn as FlashOnIcon,
  AutoAwesome as SparklesIcon,
  InfoOutlined as InfoOutlinedIcon,
  Add as AddIcon
} from '@mui/icons-material';
import { CompanyListItem, EnterpriseInfo, UserSubscription, SaaSPlatformSettings } from '../types';
import { LEGAL_FORMS, getLegalFormByCode, getLegalFormLabel } from '../utils/legalForms';
import { EXERCICE_YEARS } from '../utils/exerciceUtils';
import { parseJsonSafe } from '../utils/apiUtils';
import { LegalFormSelector } from './LegalFormSelector';
import { Users, Building2, Plus, Trash2, CheckCircle2, ArrowRightLeft, ShieldAlert, Award, Calendar, Landmark, Info, AlertCircle, X, Check, Search, ChevronDown, Filter, User as UserIcon, ShieldCheck, Zap, Sparkles } from 'lucide-react';

interface CompaniesProps {
  companiesList: CompanyListItem[];
  usersList?: any[];
  currentUserRole?: string;
  currentUserId?: string;
  activeCompanyId: string;
  subscription?: UserSubscription;
  saasSettings?: SaaSPlatformSettings;
  onSelectCompany: (id: string) => Promise<boolean>;
  onCreateCompany: (data: any) => Promise<{ success: boolean; error?: string }>;
  onDeleteCompany: (id: string) => Promise<boolean>;
  onCreateNewExercice?: (data: { sourceCompanyId: string; newExercice: string; carryOverBalances: boolean }) => Promise<{ success: boolean; error?: string }>;
  onOpenUpgradeModal?: (msg?: string) => void;
  onCompaniesUpdate?: (companies: CompanyListItem[]) => void;
}

export default function Companies({
  companiesList,
  usersList = [],
  currentUserRole,
  currentUserId,
  activeCompanyId,
  subscription,
  saasSettings,
  onSelectCompany,
  onCreateCompany,
  onDeleteCompany,
  onCreateNewExercice,
  onOpenUpgradeModal,
  onCompaniesUpdate
}: CompaniesProps) {
  const [isCreating, setIsCreating] = useState(companiesList.length === 0);
  
  useEffect(() => {
    if (companiesList.length === 0) {
      setIsCreating(true);
    }
  }, [companiesList.length]);
  
  // New company form states
  const [nom, setNom] = useState('');
  const [formeJuridique, setFormeJuridique] = useState('SARL');
  const [regime, setRegime] = useState<'REEL' | 'IFU'>('REEL');
  const [typeImpots, setTypeImpots] = useState<'IRG' | 'IBS'>('IBS');
  const [tauxIbs, setTauxIbs] = useState<19 | 23 | 26>(26);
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
  const [ownerId, setOwnerId] = useState('');

  // New fiscal year modal states
  const [isUsersModalOpen, setIsUsersModalOpen] = useState(false);
  const [selectedCompanyForUsers, setSelectedCompanyForUsers] = useState<CompanyListItem | null>(null);
  const [authorizedUserIds, setAuthorizedUserIds] = useState<string[]>([]);

  // Owner management modal states
  const [isOwnerModalOpen, setIsOwnerModalOpen] = useState(false);
  const [selectedCompanyForOwner, setSelectedCompanyForOwner] = useState<CompanyListItem | null>(null);
  const [newOwnerSelectedId, setNewOwnerSelectedId] = useState('');
  const [applyOwnerToAllYears, setApplyOwnerToAllYears] = useState(true);

  const [isNewExerciceModalOpen, setIsNewExerciceModalOpen] = useState(false);
  const [selectedCompanyForNewExercice, setSelectedCompanyForNewExercice] = useState<CompanyListItem | null>(null);
  const [newExerciceYear, setNewExerciceYear] = useState('');
  const [carryOverBalances, setCarryOverBalances] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterRegime, setFilterRegime] = useState<string>('ALL');
  const [filterExercice, setFilterExercice] = useState<string>('ALL');
  const [filterUser, setFilterUser] = useState<string>('ALL');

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
    } else {
      setErrorMsg('Erreur lors du changement de société.');
      setTimeout(() => setErrorMsg(''), 4000);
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
    
    setErrorMsg("");
    const payload = {
      nom,
      formeJuridique,
      regime,
      typeImpots: regime === 'REEL' ? typeImpots : undefined,
      tauxIbs: regime === 'REEL' && typeImpots === 'IBS' ? tauxIbs : undefined,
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
      copyAllFrom: copyDemoData ? 'demo' : undefined,
      ownerId: ownerId || undefined
    };

    const res = await onCreateCompany(payload);
    setLoading(false);
    if (!res.success) { 
      setErrorMsg(res.error || "Erreur de création");
      if (res.error?.toLowerCase().includes('limite') || res.error?.toLowerCase().includes('niveau')) {
        if (onOpenUpgradeModal) {
          onOpenUpgradeModal(res.error);
        } else {
          window.dispatchEvent(new CustomEvent("upgrade-required", { 
            detail: { error: res.error, limitType: 'companies' } 
          }));
        }
      }
      return; 
    }
    
    if (res.success) {
      setSuccessMsg(`La société "${nom}" a été créée et activée avec succès !`);
      setIsCreating(false);
      // Reset form fields
      setNom('');
      setFormeJuridique('SARL');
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
          'Accept': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ authorizedUsers: authorizedUserIds })
      });
      if (res.status === 403) {
        const data = await parseJsonSafe<any>(res, {});
        if (data?.upgradeRequired) {
          if (onOpenUpgradeModal) {
            onOpenUpgradeModal(data.error);
          } else {
            window.dispatchEvent(new CustomEvent("upgrade-required", { detail: data }));
          }
          return;
        }
      }
      if (res.ok) {
        setIsUsersModalOpen(false);
        window.location.reload();
      } else {
        alert('Erreur lors de la mise à jour des utilisateurs');
      }
    } catch (e) {
      console.warn('handleSaveUsers error:', e);
      alert('Erreur lors de la mise à jour des utilisateurs');
    }
  };

  const handleOpenOwnerModal = (company: CompanyListItem) => {
    setSelectedCompanyForOwner(company);
    setNewOwnerSelectedId(company.ownerId || '');
    setApplyOwnerToAllYears(true);
    setIsOwnerModalOpen(true);
    setErrorMsg('');
  };

  const handleSaveOwner = async () => {
    if (!selectedCompanyForOwner || !newOwnerSelectedId) return;
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/companies/${selectedCompanyForOwner.id}/owner`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          newOwnerId: newOwnerSelectedId,
          applyToAllYears: applyOwnerToAllYears
        })
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success) {
        setIsOwnerModalOpen(false);
        setSuccessMsg(data.message || 'Propriétaire mis à jour avec succès');
        setTimeout(() => {
          window.location.reload();
        }, 800);
      } else {
        setErrorMsg(data?.error || 'Erreur lors du transfert de propriété');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erreur réseau');
    } finally {
      setLoading(false);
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
    if (!res.success) { setErrorMsg(res.error || "Erreur de création"); return; }

    if (res.success) {
      setSuccessMsg(`L'exercice ${newExerciceYear} pour la société "${selectedCompanyForNewExercice.nom}" a été créé et activé !`);
      setIsNewExerciceModalOpen(false);
      setTimeout(() => setSuccessMsg(''), 4000);
    } else {
      setErrorMsg(res.error || "Une erreur est survenue lors de la création du nouvel exercice.");
    }
  };

  const handleForceAttribution = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('auth_token');
      const res = await fetch('/api/companies/force-creator-attribution', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success) {
        setSuccessMsg(data.message || 'Attribution des créateurs effectuée avec succès.');
        if (data.companiesList && onCompaniesUpdate) {
          onCompaniesUpdate(data.companiesList);
        }
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setErrorMsg(data?.error || "Erreur lors de l'attribution des créateurs.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erreur réseau');
    } finally {
      setLoading(false);
    }
  };

  const isSuperAdmin = currentUserRole === 'SUPER_ADMIN';
  const plans = saasSettings?.plans || [];
  const activePlanId = subscription?.planId || 'free';
  const currentPlan = plans.find(p => p.id === activePlanId) || plans[0];
  const maxCompanies = subscription?.customMaxCompanies ?? currentPlan?.maxCompanies ?? 1;
  const userCompaniesCount = companiesList.filter(c => !currentUserId || c.ownerId === currentUserId).length;
  const isAtCompanyLimit = !isSuperAdmin && maxCompanies !== -1 && userCompaniesCount >= maxCompanies;

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-slate-900 dark:text-zinc-100 tracking-tight flex items-center gap-2">
            <Building2 className="w-7 h-7 text-primary" />
            Gestion Multi-Sociétés
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 font-medium">
            Créez, gérez et alternez instantanément entre plusieurs entreprises ou filiales autonomes.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {!isSuperAdmin && (
            <Paper
              elevation={0}
              sx={{
                display: { xs: 'none', sm: 'flex' },
                alignItems: 'center',
                gap: 1.5,
                px: 2,
                py: 1,
                borderRadius: 3,
                border: '1px solid',
                borderColor: isAtCompanyLimit ? 'warning.main' : 'divider',
                bgcolor: isAtCompanyLimit
                  ? (theme) => (theme.palette.mode === 'dark' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(245, 158, 11, 0.08)')
                  : 'background.paper'
              }}
            >
              <FlashOnIcon
                sx={{
                  fontSize: 18,
                  color: isAtCompanyLimit ? 'warning.main' : 'primary.main'
                }}
              />
              <Box sx={{ minWidth: 100 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.primary' }}>
                    Dossiers : {userCompaniesCount} / {maxCompanies === -1 ? 'Illimités' : maxCompanies}
                  </Typography>
                  <Chip
                    label={currentPlan?.name?.split(' ')[0] || 'Plan'}
                    size="small"
                    color={isAtCompanyLimit ? 'warning' : 'default'}
                    variant={isAtCompanyLimit ? 'filled' : 'outlined'}
                    sx={{ height: 18, fontSize: '0.625rem', fontWeight: 800 }}
                  />
                </Box>
                {maxCompanies !== -1 && (
                  <LinearProgress
                    variant="determinate"
                    value={Math.min(100, (userCompaniesCount / maxCompanies) * 100)}
                    color={isAtCompanyLimit ? 'warning' : 'primary'}
                    sx={{ height: 4, borderRadius: 2, mt: 0.5 }}
                  />
                )}
              </Box>
            </Paper>
          )}
          <button
            onClick={() => {
              if (!isCreating && isAtCompanyLimit) {
                if (onOpenUpgradeModal) {
                  onOpenUpgradeModal(`Vous avez atteint la limite de ${maxCompanies} dossier(s) sur votre formule actuelle (${currentPlan?.name || 'Gratuit'}).`);
                } else {
                  window.dispatchEvent(new CustomEvent("upgrade-required", {
                    detail: {
                      error: `Vous avez atteint la limite de ${maxCompanies} dossier(s) sur votre formule actuelle (${currentPlan?.name || 'Gratuit'}).`,
                      limitType: 'companies',
                      currentLimit: maxCompanies,
                      currentPlan: currentPlan?.name
                    }
                  }));
                }
                return;
              }
              setIsCreating(!isCreating);
              setErrorMsg('');
            }}
            className="inline-flex items-center justify-center px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-primary/20 gap-2 cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            {companiesList.length === 0 ? 'Créer ma première société' : (isCreating ? 'Retour à la liste' : 'Nouvelle Société')}
          </button>
        </div>
      </div>

      {/* Subscription Limit Warning Banner using Material-UI Alert */}
      {isAtCompanyLimit && !isCreating && (
        <Alert
          severity="warning"
          variant="outlined"
          icon={<FlashOnIcon fontSize="medium" sx={{ color: 'warning.main' }} />}
          sx={{
            borderRadius: 3.5,
            borderWidth: 1.5,
            bgcolor: (theme) =>
              theme.palette.mode === 'dark' ? 'rgba(245, 158, 11, 0.08)' : 'rgba(245, 158, 11, 0.05)',
            boxShadow: '0 8px 24px -6px rgba(245, 158, 11, 0.15)',
            p: { xs: 2, sm: 2.5 },
            '& .MuiAlert-message': {
              width: '100%',
              display: 'flex',
              flexDirection: { xs: 'column', md: 'row' },
              alignItems: { xs: 'flex-start', md: 'center' },
              justifyContent: 'space-between',
              gap: 2
            }
          }}
        >
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
              <AlertTitle sx={{ fontWeight: 900, mb: 0, fontSize: '0.9375rem' }}>
                Limite de dossiers atteinte ({userCompaniesCount} / {maxCompanies})
              </AlertTitle>
              <Chip
                label={currentPlan?.name || 'Plan Gratuit'}
                size="small"
                color="warning"
                sx={{ height: 20, fontSize: '0.6875rem', fontWeight: 800 }}
              />
            </Box>
            <Typography variant="body2" sx={{ color: 'text.secondary', maxWidth: 700, lineHeight: 1.5 }}>
              Votre formule actuelle ne permet pas de créer de nouvelles entités comptables. Passez à une formule supérieure pour débloquer jusqu'à 20 dossiers ou un accès illimité.
            </Typography>
          </Box>

          <MuiButton
            variant="contained"
            color="warning"
            size="medium"
            startIcon={<SparklesIcon />}
            onClick={() => {
              if (onOpenUpgradeModal) {
                onOpenUpgradeModal(`Votre formule (${currentPlan?.name}) est limitée à ${maxCompanies} société(s). Choisissez une formule supérieure pour créer d'autres dossiers.`);
              } else {
                window.dispatchEvent(new CustomEvent("upgrade-required", {
                  detail: {
                    error: `Votre formule (${currentPlan?.name}) est limitée à ${maxCompanies} société(s).`,
                    limitType: 'companies',
                    currentLimit: maxCompanies,
                    currentPlan: currentPlan?.name
                  }
                }));
              }
            }}
            sx={{
              borderRadius: 2.5,
              px: 3,
              py: 1,
              fontWeight: 800,
              textTransform: 'none',
              fontSize: '0.8125rem',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              boxShadow: '0 4px 12px rgba(245, 158, 11, 0.35)'
            }}
          >
            Mettre à niveau mon forfait
          </MuiButton>
        </Alert>
      )}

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
        <div className="bg-white dark:bg-zinc-900/50 backdrop-blur-md rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-lg overflow-hidden max-w-3xl animate-scale-in">
          <div className="p-6 border-b border-slate-200 dark:border-zinc-800/60 bg-slate-50 dark:bg-zinc-950/40">
            <h3 className="font-black text-primary text-sm uppercase tracking-wider">Création d'une Nouvelle Structure</h3>
            <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1.5 font-medium">Configurez les options juridiques et initialisez les comptes de base.</p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider font-sans">Raison Sociale / Nom Commercial *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex. Sarl El-Anik Import"
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                />
              </div>

              <div>
                <LegalFormSelector
                  value={formeJuridique}
                  onChange={setFormeJuridique}
                  required
                  showDetailsCard={false}
                />
              </div>

              {/* Informative info badge for chosen legal form */}
              {(() => {
                const selectedForm = getLegalFormByCode(formeJuridique);
                if (!selectedForm) return null;
                return (
                  <Paper
                    elevation={0}
                    sx={{
                      gridColumn: { md: 'span 2' },
                      p: 1.75,
                      backgroundColor: (theme) => theme.palette.mode === 'dark' ? 'rgba(24, 24, 27, 0.6)' : 'rgba(248, 250, 252, 0.9)',
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: '12px',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 1.5
                    }}
                  >
                    <InfoOutlinedIcon sx={{ color: 'primary.main', fontSize: 22, mt: 0.25, flexShrink: 0 }} />
                    <Box sx={{ minWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mb: 0.5 }}>
                        <Chip
                          label={selectedForm.code}
                          size="small"
                          sx={{
                            fontWeight: 900,
                            fontSize: '0.65rem',
                            height: '22px',
                            backgroundColor: 'color-mix(in srgb, var(--color-primary) 12%, transparent)',
                            color: 'primary.main',
                            border: '1px solid color-mix(in srgb, var(--color-primary) 25%, transparent)'
                          }}
                        />
                        <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 800, fontSize: '0.85rem' }}>
                          {selectedForm.label}
                        </Typography>
                        <Typography variant="caption" dir="rtl" sx={{ color: 'primary.main', fontWeight: 700, fontSize: '0.8rem', fontFamily: 'system-ui' }}>
                          {selectedForm.labelAr}
                        </Typography>
                      </Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.75rem', lineHeight: 1.5, display: 'block' }}>
                        {selectedForm.description}
                      </Typography>
                    </Box>
                  </Paper>
                );
              })()}

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">Adresse du Siège Social</label>
                <input
                  type="text"
                  placeholder="Ex. Rue Larbi Ben M'hidi, Oran, Algérie"
                  value={adresse}
                  onChange={(e) => setAdresse(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold transition-all"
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
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">Wilaya</label>
                <select
                  value={wilaya}
                  onChange={(e) => {
                    setWilaya(e.target.value);
                    setDaira('');
                    setCommune('');
                  }}
                  className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                >
                  <option value="" className="text-zinc-900 font-bold">Sélectionner une wilaya</option>
                  {wilayasList.map(w => (
                    <option key={w.id} value={w.name} className="text-zinc-900 font-bold">{w.code} - {w.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">Daïra</label>
                <select
                  value={daira}
                  onChange={(e) => {
                    setDaira(e.target.value);
                    setCommune('');
                  }}
                  className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                  disabled={!wilaya}
                >
                  <option value="" className="text-zinc-900 font-bold">Sélectionner une daïra</option>
                  {dairasList.map(d => (
                    <option key={d.id} value={d.name} className="text-zinc-900 font-bold">{d.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">Commune</label>
                <select
                  value={commune}
                  onChange={(e) => setCommune(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold transition-all"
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
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">Régime d'Imposition *</label>
                <select
                  value={regime}
                  onChange={(e) => setRegime(e.target.value as any)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                >
                  <option value="REEL" className="text-zinc-900 font-bold">Régime du Réel (Déclaration G50)</option>
                  <option value="IFU" className="text-zinc-900 font-bold">Régime Simplifié IFU (Déclaration G12)</option>
                </select>
              </div>

              {regime === 'REEL' && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                  <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">Type d'Impôts (Bénéfice/Revenu) *</label>
                  <select
                    value={typeImpots}
                    onChange={(e) => setTypeImpots(e.target.value as any)}
                    className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                  >
                    <option value="IBS" className="text-zinc-900 font-bold">IBS (Impôt sur les Bénéfices des Sociétés)</option>
                    <option value="IRG" className="text-zinc-900 font-bold">IRG (Impôt sur le Revenu Global)</option>
                  </select>
                </div>
              )}

              {regime === 'REEL' && typeImpots === 'IBS' && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                  <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">Taux IBS (%) *</label>
                  <select
                    value={tauxIbs}
                    onChange={(e) => setTauxIbs(parseInt(e.target.value) as any)}
                    className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                  >
                    <option value={19} className="text-zinc-900 font-bold">19% : Production de biens</option>
                    <option value={23} className="text-zinc-900 font-bold">23% : BTPH, tourisme, thermalisme</option>
                    <option value={26} className="text-zinc-900 font-bold">26% : Autres (services, commerce...)</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">Exercice Actuel *</label>
                <select
                  required
                  value={exercice}
                  onChange={(e) => setExercice(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all cursor-pointer"
                >
                  {EXERCICE_YEARS.map((y) => (
                    <option key={y} value={y} className="text-zinc-900 font-bold">
                      {y}
                    </option>
                  ))}
                </select>
              </div>


              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">Code(s) d'Activité</label>
                <input
                  type="text"
                  placeholder="Ex. 602231, 602232"
                  value={codesActivite}
                  onChange={(e) => setCodesActivite(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">NIF (15 chiffres)</label>
                <input
                  type="text"
                  placeholder="Ex. 001516091000234"
                  value={nif}
                  onChange={(e) => setNif(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">NIS</label>
                <input
                  type="text"
                  placeholder="Ex. 198816110009988"
                  value={nis}
                  onChange={(e) => setNis(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">Registre du Commerce (RC)</label>
                <input
                  type="text"
                  placeholder="Ex. 16/00-1234567B15"
                  value={rc}
                  onChange={(e) => setRc(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">Article d'Imposition (AI)</label>
                <input
                  type="text"
                  placeholder="Ex. 16010023445"
                  value={ai}
                  onChange={(e) => setAi(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
                />
              </div>
            </div>

            {/* Template Initialization */}
            <div className="pt-5 border-t border-slate-200 dark:border-zinc-800/60 space-y-4">
              <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">Initialisation & Plan Comptable (SCF)</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">Copier le plan comptable de :</label>
                  <select
                    value={copyAccountsFrom}
                    onChange={(e) => setCopyAccountsFrom(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                  >
                    <option value="" className="text-zinc-900 font-bold">-- Utiliser le plan par défaut SCF Algérie --</option>
                    {companiesList.map(c => (
                      <option key={c.id} value={c.id} className="text-zinc-900 font-bold">{c.nom}</option>
                    ))}
                  </select>
                </div>

                {(currentUserRole === 'SUPER_ADMIN' || currentUserRole === 'ADMIN') && (
                  <div className="pt-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">Propriétaire du dossier</label>
                    <select
                      value={ownerId}
                      onChange={(e) => setOwnerId(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                    >
                      <option value="" className="text-zinc-900 font-bold">-- Vous-même --</option>
                      {usersList?.map(u => (
                        <option key={u.id} value={u.id} className="text-zinc-900 font-bold">{u.name} ({u.email})</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="flex items-center pt-5">
                  <label className="relative flex items-center gap-2.5 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={copyDemoData}
                      onChange={(e) => setCopyDemoData(e.target.checked)}
                      className="rounded border-slate-300 dark:border-zinc-700 text-primary bg-white dark:bg-zinc-950 focus:ring-primary h-4.5 w-4.5 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-700 dark:text-zinc-300 group-hover:text-primary transition-colors">Générer les écritures de démonstration (Demo)</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-slate-200 dark:border-zinc-800/60 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="px-4.5 py-2.5 border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-850 rounded-xl text-xs font-black uppercase tracking-wider text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-all"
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
            formeJuridique?: string;
            nif: string;
            regime: 'REEL' | 'IFU';
            typeImpots?: 'IRG' | 'IBS';
            ownerId?: string;
            ownerName?: string;
            ownerEmail?: string;
            createdBy?: string;
            creatorName?: string;
            creatorEmail?: string;
            authorizedUsers?: string[];
            years: { id: string; exercice: string }[];
          }
        } = {};

        const availableYears = Array.from(new Set(companiesList.map(c => c.exercice))).sort().reverse();
        
        // Build list of distinct users associated with companies (creators / owners / authorized users)
        const relevantUserIds = Array.from(new Set([
          ...companiesList.map(c => c.createdBy).filter(Boolean),
          ...companiesList.map(c => c.ownerId).filter(Boolean)
        ]));
        const availableFilterUsers = (usersList || []).filter(u => 
          relevantUserIds.includes(u.id) || relevantUserIds.includes(u.email)
        );

        companiesList.forEach((company) => {
          const searchLower = searchTerm.toLowerCase().trim();
          const ownerUser = usersList?.find(u => u.id === company.ownerId);
          const creatorUser = usersList?.find(u => u.id === company.createdBy);
          const ownerNameStr = (company.ownerName || ownerUser?.name || '').toLowerCase();
          const ownerEmailStr = (company.ownerEmail || ownerUser?.email || '').toLowerCase();
          const creatorNameStr = (company.creatorName || creatorUser?.name || '').toLowerCase();
          const creatorEmailStr = (company.creatorEmail || creatorUser?.email || '').toLowerCase();

          if (
            searchTerm &&
            !company.nom.toLowerCase().includes(searchLower) &&
            !(company.nif && company.nif.includes(searchLower)) &&
            !ownerNameStr.includes(searchLower) &&
            !ownerEmailStr.includes(searchLower) &&
            !creatorNameStr.includes(searchLower) &&
            !creatorEmailStr.includes(searchLower)
          ) {
            return;
          }
          if (filterRegime !== 'ALL' && company.regime !== filterRegime) {
            return;
          }
          if (filterExercice !== 'ALL' && company.exercice !== filterExercice) {
            return;
          }
          if (filterUser !== 'ALL') {
            const matchCreator = company.createdBy === filterUser || (creatorUser && (creatorUser.id === filterUser || creatorUser.email === filterUser));
            const matchOwner = company.ownerId === filterUser || (ownerUser && (ownerUser.id === filterUser || ownerUser.email === filterUser));
            const matchAuth = Array.isArray(company.authorizedUsers) && company.authorizedUsers.includes(filterUser);
            if (!matchCreator && !matchOwner && !matchAuth) {
              return;
            }
          }
          const key = company.nom.trim().toLowerCase();
          if (!groupedCompanies[key]) {
            groupedCompanies[key] = {
              nom: company.nom,
              formeJuridique: company.formeJuridique || 'SARL',
              nif: company.nif,
              regime: company.regime,
              typeImpots: company.typeImpots,
              ownerId: company.ownerId,
              ownerName: company.ownerName || ownerUser?.name,
              ownerEmail: company.ownerEmail || ownerUser?.email,
              createdBy: company.createdBy,
              creatorName: company.creatorName || creatorUser?.name,
              creatorEmail: company.creatorEmail || creatorUser?.email,
              authorizedUsers: company.authorizedUsers,
              years: []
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
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-zinc-900/60 p-4 rounded-2xl border border-slate-200 dark:border-zinc-800/80 shadow-xs backdrop-blur-md">
                {/* Search Area */}
                <div className="relative flex-1 w-full">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Search className={`h-4 w-4 transition-colors ${searchTerm ? 'text-primary' : 'text-slate-400 dark:text-zinc-500'}`} />
                  </div>
                  <input
                    type="text"
                    placeholder="Rechercher une entreprise par nom, NIF ou propriétaire..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-950/80 border border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-semibold rounded-xl pl-10 pr-10 py-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all placeholder:text-slate-400 dark:placeholder:text-zinc-600 hover:border-slate-300 dark:hover:border-zinc-700 shadow-xs"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                
                {/* Filters Area */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto">
                  <div className="hidden sm:flex items-center gap-2 pl-1 shrink-0">
                    <Filter className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500" />
                    <span className="text-[10px] font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Filtres</span>
                  </div>

                  <div className="grid grid-cols-1 sm:flex flex-wrap gap-2 sm:gap-3 w-full sm:w-auto">
                    {/* User Filter */}
                    <div className="relative group w-full sm:w-auto">
                      <select
                        value={filterUser}
                        onChange={(e) => setFilterUser(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-zinc-950/80 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-350 text-xs font-bold rounded-xl pl-8 sm:pl-8 pr-8 sm:pr-9 py-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all appearance-none sm:min-w-[170px] hover:border-slate-300 dark:hover:border-zinc-700 cursor-pointer text-ellipsis shadow-xs"
                      >
                        <option value="ALL" className="bg-white text-black font-bold">Tous les utilisateurs</option>
                        {availableFilterUsers.map(u => (
                          <option key={u.id} value={u.id} className="bg-white text-black font-bold">
                            {u.name || u.email}
                          </option>
                        ))}
                      </select>
                      <div className="absolute inset-y-0 left-0 flex items-center pl-2.5 pointer-events-none text-slate-400 dark:text-zinc-500 group-hover:text-primary transition-colors">
                        <UserIcon className="w-3.5 h-3.5" />
                      </div>
                      <div className="absolute inset-y-0 right-0 flex items-center pr-2.5 sm:pr-3 pointer-events-none text-slate-400 dark:text-zinc-500 group-hover:text-slate-700 dark:group-hover:text-zinc-300 transition-colors">
                        <ChevronDown className="w-4 h-4" />
                      </div>
                    </div>

                    {/* Exercise Filter */}
                    <div className="relative group w-full sm:w-auto">
                      <select
                        value={filterExercice}
                        onChange={(e) => setFilterExercice(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-zinc-950/80 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-350 text-xs font-bold rounded-xl pl-3.5 pr-8 sm:pr-9 py-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all appearance-none sm:min-w-[140px] hover:border-slate-300 dark:hover:border-zinc-700 cursor-pointer text-ellipsis shadow-xs"
                      >
                        <option value="ALL" className="bg-white text-black font-bold">Tous les exercices</option>
                        {availableYears.map(year => (
                          <option key={year} value={year} className="bg-white text-black font-bold">Exercice {year}</option>
                        ))}
                      </select>
                      <div className="absolute inset-y-0 right-0 flex items-center pr-2.5 sm:pr-3 pointer-events-none text-slate-400 dark:text-zinc-500 group-hover:text-slate-700 dark:group-hover:text-zinc-300 transition-colors">
                        <ChevronDown className="w-4 h-4" />
                      </div>
                    </div>

                    {/* Regime Filter */}
                    <div className="relative group w-full sm:w-auto">
                      <select
                        value={filterRegime}
                        onChange={(e) => setFilterRegime(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-zinc-950/80 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-350 text-xs font-bold rounded-xl pl-3.5 pr-8 sm:pr-9 py-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all appearance-none sm:min-w-[140px] hover:border-slate-300 dark:hover:border-zinc-700 cursor-pointer text-ellipsis shadow-xs"
                      >
                        <option value="ALL" className="bg-white text-black font-bold">Tous les régimes</option>
                        <option value="REEL" className="bg-white text-black font-bold">Régime Réel</option>
                        <option value="IFU" className="bg-white text-black font-bold">Régime IFU</option>
                      </select>
                      <div className="absolute inset-y-0 right-0 flex items-center pr-2.5 sm:pr-3 pointer-events-none text-slate-400 dark:text-zinc-500 group-hover:text-slate-700 dark:group-hover:text-zinc-300 transition-colors">
                        <ChevronDown className="w-4 h-4" />
                      </div>
                    </div>
                  </div>

                  {/* Clear All Filters Button (Only shown if filtered) */}
                  {(searchTerm || filterRegime !== 'ALL' || filterExercice !== 'ALL' || filterUser !== 'ALL') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm('');
                        setFilterRegime('ALL');
                        setFilterExercice('ALL');
                        setFilterUser('ALL');
                      }}
                      className="w-full sm:w-auto text-[10px] font-black uppercase tracking-wider text-primary hover:text-primary/95 transition-colors py-2.5 sm:py-1.5 px-3 bg-primary/10 border border-primary/20 hover:bg-primary/20 rounded-xl sm:rounded-lg whitespace-nowrap active:scale-95 cursor-pointer"
                    >
                      Réinitialiser
                    </button>
                  )}
                </div>
              </div>

              {/* Status/Counter Bar */}
              <div className="flex items-center justify-between px-2 text-[10px] font-bold text-slate-500 dark:text-zinc-500 uppercase tracking-widest">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-zinc-700 animate-pulse" />
                  <span>{groupedList.length} {groupedList.length > 1 ? 'entreprises trouvées' : 'entreprise trouvée'}</span>
                </div>
                {(searchTerm || filterRegime !== 'ALL' || filterExercice !== 'ALL' || filterUser !== 'ALL') && (
                  <span className="text-primary font-black text-[9px] bg-primary/10 px-2.5 py-0.5 rounded border border-primary/20">Filtres Actifs</span>
                )}
              </div>
            </div>

            {/* Companies Cards Grid */}
            {groupedList.length === 0 ? (
              <div className="text-center py-10 text-slate-500 dark:text-zinc-500 text-sm">
                Aucune société trouvée correspondant à votre recherche.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-fade-in">
                {groupedList.map((group) => {
              // Sort years ascending so they are chronological
              group.years.sort((a, b) => a.exercice.localeCompare(b.exercice));
              
              const isGroupActive = group.years.some(y => y.id === activeCompanyId);
              const ownerUser = usersList?.find(u => u.id === group.ownerId || u.email === group.ownerId);
              const ownerDisplayName = (group.ownerName && group.ownerName !== 'Propriétaire') 
                ? group.ownerName 
                : (ownerUser?.name || ownerUser?.email || group.ownerEmail || (group.ownerId === 'system' ? 'Administrateur Système' : 'Sadou Aboubakr'));
              const ownerEmail = (group.ownerEmail && group.ownerEmail !== ownerDisplayName) ? group.ownerEmail : (ownerUser?.email && ownerUser.email !== ownerDisplayName ? ownerUser.email : '');
              const isMyCompany = currentUserId && group.ownerId === currentUserId;
              const authorizedCount = group.authorizedUsers?.length || 0;
              
              return (
                <div
                  key={group.nom}
                  className={`bg-white dark:bg-zinc-900/40 backdrop-blur-md rounded-2xl border transition-all duration-300 flex flex-col justify-between overflow-hidden shadow-xs ${
                    isGroupActive 
                      ? 'border-primary ring-2 ring-primary/20 shadow-md shadow-primary/5' 
                      : 'border-slate-200 dark:border-zinc-800/80 hover:border-slate-300 dark:hover:border-zinc-750'
                  }`}
                >
                  {/* Header card banner */}
                  <div className="p-6 space-y-4">
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`p-2.5 rounded-xl border shrink-0 ${isGroupActive ? 'bg-primary/10 text-primary border-primary/20' : 'bg-slate-50 dark:bg-zinc-950 text-slate-400 dark:text-zinc-500 border-slate-200 dark:border-zinc-850'}`}>
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 
                              className={`font-extrabold text-sm truncate ${
                                isGroupActive 
                                  ? 'text-primary font-black' 
                                  : 'text-slate-900 dark:text-zinc-100'
                              }`} 
                              title={group.nom}
                            >
                              {group.nom}
                            </h3>
                            {(() => {
                              const formInfo = getLegalFormByCode(group.formeJuridique || 'SARL');
                              if (!formInfo) return null;
                              return (
                                <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${
                                  isGroupActive
                                    ? 'border-primary/40 bg-primary/15 text-primary'
                                    : 'border-slate-300 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300'
                                }`}>
                                  {formInfo.code}
                                </span>
                              );
                            })()}
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono tracking-tight mt-0.5">
                            Régime : <span className="font-semibold text-slate-700 dark:text-zinc-300">{group.regime === 'REEL' ? `Réel (G50) - ${group.typeImpots || 'IBS'}` : 'IFU (G12)'}</span>
                          </p>
                        </div>
                      </div>
                      {isGroupActive && (
                        <span className="bg-primary/10 text-primary text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border border-primary/20 flex items-center gap-1 shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" /> Actif
                        </span>
                      )}
                    </div>

                    {/* Créateur et Actions du dossier */}
                    <div className="p-3.5 bg-slate-50/80 dark:bg-zinc-950/70 rounded-xl border border-slate-200 dark:border-zinc-850/80 space-y-2.5 shadow-xs">
                      {/* Creator Row with Transfer Button */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                            isMyCompany 
                              ? 'bg-primary/15 text-primary border-primary/30' 
                              : 'bg-white dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 border-slate-200 dark:border-zinc-800'
                          }`}>
                            <ShieldCheck className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] uppercase font-black tracking-wider text-slate-500 dark:text-zinc-400">Créé par :</span>
                              {isMyCompany && (
                                <span className="text-[9px] font-black uppercase tracking-wider bg-primary/15 text-primary border border-primary/25 px-1.5 py-0.5 rounded leading-none">
                                  Vous
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate mt-0.5" title={group.creatorName || (group.createdBy === 'system' ? 'Système' : group.createdBy)}>
                              {group.creatorName || (group.createdBy === 'system' ? 'Système' : group.createdBy)}
                            </p>
                            {group.creatorEmail && group.creatorEmail !== group.creatorName && (
                              <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono truncate block max-w-[160px]" title={group.creatorEmail}>
                                {group.creatorEmail}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Bouton Transfert */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              const sampleCompany = companiesList.find(c => c.nom.trim().toLowerCase() === group.nom.trim().toLowerCase());
                              if (sampleCompany) {
                                handleOpenOwnerModal(sampleCompany);
                              }
                            }}
                            className="px-2.5 py-1.5 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-zinc-750 hover:border-slate-300 dark:hover:border-zinc-600 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors flex items-center gap-1.5 shadow-xs active:scale-95"
                            title="Transférer la société à un autre utilisateur"
                          >
                            <span>Transférer</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <span className="text-[9px] uppercase tracking-wider text-slate-500 dark:text-zinc-500 block font-black">Exercices comptables</span>
                      
                      <div className="flex flex-wrap gap-2">
                        {group.years.map((y) => {
                          const isYearActive = y.id === activeCompanyId;
                          return (
                            <div key={y.id} className="inline-flex items-center bg-slate-50 dark:bg-zinc-950/60 border border-slate-200 dark:border-zinc-850/40 rounded-xl overflow-hidden hover:border-slate-300 dark:hover:border-zinc-750 transition-all">
                              <button
                                type="button"
                                disabled={loading}
                                onClick={() => handleSelect(y.id)}
                                className={`px-2.5 py-1.5 text-[11px] font-bold font-mono flex items-center gap-1.5 cursor-pointer transition-all ${
                                  isYearActive
                                    ? 'bg-primary/10 text-primary font-black'
                                    : 'text-slate-700 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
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
                                  className="px-2 py-1.5 text-slate-400 dark:text-zinc-500 hover:text-danger hover:bg-danger/10 transition-colors border-l border-slate-200 dark:border-zinc-850/40 cursor-pointer"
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
                          className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold font-mono flex items-center gap-1 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-850 text-primary border border-slate-200 dark:border-zinc-800 border-dashed cursor-pointer hover:border-primary/40 transition-all"
                          title="Ajouter une nouvelle année d'exercice"
                        >
                          <Plus className="w-3.5 h-3.5" /> Nouveau
                        </button>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-600 dark:text-zinc-400 font-mono flex items-center justify-between pt-3 border-t border-slate-200 dark:border-zinc-850/40">
                      <div><span className="text-slate-500 dark:text-zinc-500 font-sans font-bold">NIF :</span> {group.nif || 'Néant'}</div>
                      {authorizedCount > 0 && (
                        <div className="text-[10px] text-slate-500 dark:text-zinc-400 font-sans flex items-center gap-1">
                          <Users className="w-3 h-3 text-slate-400 dark:text-zinc-500" />
                          <span>{authorizedCount} collaborateur{authorizedCount > 1 ? 's' : ''}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  
                  {/* Footer card controls */}
                  <div className="px-6 py-3.5 bg-slate-50/70 dark:bg-zinc-950/40 border-t border-slate-200 dark:border-zinc-850/40 flex justify-between items-center text-xs">
                    {isGroupActive ? (
                      <span className="font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> En cours d'utilisation
                      </span>
                    ) : (
                      <span className="font-bold text-slate-500 dark:text-zinc-500 flex items-center gap-1.5">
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
                              className="px-3 py-1.5 text-[11px] font-bold tracking-wider text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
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
      <div className="bg-white dark:bg-zinc-900/40 backdrop-blur-md text-slate-700 dark:text-zinc-300 rounded-2xl p-5 border border-slate-200 dark:border-zinc-800/80 shadow-xs flex gap-4 text-xs max-w-3xl">
        <Landmark className="w-6 h-6 shrink-0 text-primary" />
        <div className="space-y-1">
          <strong className="block text-sm font-bold text-slate-900 dark:text-zinc-100">Séparation d'exercices et de données</strong>
          <p className="leading-relaxed text-slate-600 dark:text-zinc-300">
            Chaque société créée dispose de sa propre base comptable étanche conforme au Système Comptable Financier (SCF) d'Algérie. Les bilans, tableaux de comptes de résultats (TCR), et déclarations d'impôts (G50 / G12) sont calculés de manière entièrement isolée d'un dossier à l'autre.
          </p>
        </div>
      </div>

      {/* Custom Confirmation Modal */}
      {confirmState.isOpen && (
        <div className="p-4 sm:p-6 bg-slate-900/50 dark:bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl ring-1 ring-slate-200 dark:ring-white/10 border border-slate-200 dark:border-zinc-800/80 max-w-md w-full overflow-hidden animate-scale-in">
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-danger/10 rounded-xl text-danger shrink-0 border border-danger/20">
                  <AlertCircle className="w-6 h-6 animate-pulse" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-black text-slate-900 dark:text-zinc-100 uppercase tracking-wider">{confirmState.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 font-medium leading-relaxed">{confirmState.message}</p>
                </div>
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-zinc-950 px-6 py-4.5 flex justify-end gap-3 border-t border-slate-200 dark:border-zinc-850">
              <button
                type="button"
                onClick={() => setConfirmState(prev => ({ ...prev, isOpen: false }))}
                className="px-4.5 py-2.5 border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-850 rounded-xl text-xs font-black uppercase tracking-wider text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-all"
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
        <div className="p-4 sm:p-6 bg-slate-900/50 dark:bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 w-full max-w-md shadow-xl ring-1 ring-slate-200 dark:ring-white/10 relative">
            <button 
              type="button"
              onClick={() => setIsUsersModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-black text-primary flex items-center gap-2 mb-2">
              <Users className="w-5 h-5 text-primary" /> Attacher des utilisateurs
            </h3>
            <p className="text-xs text-slate-600 dark:text-zinc-400 mb-4 font-medium">
              Gérez les accès et les collaborateurs attachés à la société <span className="text-primary font-bold">{selectedCompanyForUsers.nom}</span>.
            </p>

            {/* Owner banner */}
            {(() => {
              const modalOwnerUser = usersList.find(u => u.id === selectedCompanyForUsers.ownerId || u.email === selectedCompanyForUsers.ownerId);
              const modalOwnerName = (selectedCompanyForUsers.ownerName && selectedCompanyForUsers.ownerName !== 'Propriétaire')
                ? selectedCompanyForUsers.ownerName
                : (modalOwnerUser?.name || modalOwnerUser?.email || selectedCompanyForUsers.ownerEmail || 'Sadou Aboubakr');
              const modalOwnerEmail = (selectedCompanyForUsers.ownerEmail && selectedCompanyForUsers.ownerEmail !== modalOwnerName) ? selectedCompanyForUsers.ownerEmail : (modalOwnerUser?.email && modalOwnerUser.email !== modalOwnerName ? modalOwnerUser.email : '');
              return (
                <div className="mb-4 p-3 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-primary/20 text-primary flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[9px] font-black uppercase tracking-wider text-primary block">
                        Propriétaire du dossier
                      </span>
                      <p className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                        {modalOwnerName}
                      </p>
                      {modalOwnerEmail && (
                        <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono truncate">
                          {modalOwnerEmail}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="text-[9px] font-black uppercase tracking-wider bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-750 text-slate-700 dark:text-zinc-300 px-2 py-0.5 rounded-lg shrink-0">
                    Accès Total
                  </span>
                </div>
              );
            })()}

            <div className="space-y-2 mb-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Collaborateurs avec accès
              </span>
            </div>

            <div className="space-y-3 mb-8 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
              {usersList.filter(u => u.id !== selectedCompanyForUsers.ownerId).map(user => (
                <label key={user.id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-zinc-850 hover:border-slate-300 dark:hover:border-zinc-700 bg-slate-50 dark:bg-zinc-900/50 hover:bg-slate-100 dark:hover:bg-zinc-900 cursor-pointer transition-colors group">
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
                    className="rounded border-slate-300 dark:border-zinc-700 text-primary bg-white dark:bg-zinc-950 focus:ring-primary h-4 w-4 cursor-pointer"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-800 dark:text-zinc-200 group-hover:text-primary transition-colors">{user.name}</p>
                    <p className="text-[10px] text-slate-500 dark:text-zinc-400">{user.email} &bull; {user.role}</p>
                  </div>
                </label>
              ))}
              {usersList.length <= 1 && (
                <p className="text-xs text-slate-500 dark:text-zinc-400 italic text-center py-4">Aucun autre utilisateur disponible.</p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-zinc-850">
              <button
                type="button"
                onClick={() => setIsUsersModalOpen(false)}
                className="px-4 py-2 border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-900 text-slate-700 dark:text-zinc-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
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
        <div className="p-4 sm:p-6 bg-slate-900/50 dark:bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl ring-1 ring-slate-200 dark:ring-white/10 border border-slate-200 dark:border-zinc-800 max-w-md w-full overflow-hidden animate-scale-in">
            <div className="p-6 border-b border-slate-200 dark:border-zinc-800/60 bg-slate-50 dark:bg-zinc-950/20">
              <h3 className="text-sm font-black text-primary uppercase tracking-wider flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                Nouvel Exercice Comptable
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 font-medium mt-1">
                Créez une nouvelle année d'exercice pour la société <strong className="text-slate-900 dark:text-zinc-100">{selectedCompanyForNewExercice.nom}</strong>.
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
                  <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">
                    Nouvelle Année d'Exercice *
                  </label>
                  <select
                    required
                    value={newExerciceYear}
                    onChange={(e) => setNewExerciceYear(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all cursor-pointer"
                  >
                    <option value="" disabled className="text-slate-400 dark:text-zinc-400">Sélectionner une année (2010 - 2080)</option>
                    {EXERCICE_YEARS.map((y) => (
                      <option key={y} value={y} className="text-zinc-900 font-bold">
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bg-slate-50 dark:bg-zinc-950/40 p-3.5 rounded-xl border border-slate-200 dark:border-zinc-850/60 space-y-3">
                  <label className="relative flex items-start gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={carryOverBalances}
                      onChange={(e) => setCarryOverBalances(e.target.checked)}
                      className="rounded border-slate-300 dark:border-zinc-800 text-primary bg-white dark:bg-zinc-950 focus:ring-primary h-4.5 w-4.5 cursor-pointer mt-0.5"
                    />
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-slate-800 dark:text-zinc-300 group-hover:text-primary transition-colors block">
                        Reporter les soldes de clôture
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-medium block leading-relaxed">
                        Calcule automatiquement les soldes de clôture de l'exercice actuel (Comptes de bilan des classes 1 à 5) et génère une écriture d'ouverture (Report à nouveau) au 01/01/{newExerciceYear || 'AAAA'}.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-zinc-950 px-6 py-4.5 flex justify-end gap-3 border-t border-slate-200 dark:border-zinc-850">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setIsNewExerciceModalOpen(false)}
                  className="px-4.5 py-2.5 border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-850 rounded-xl text-xs font-black uppercase tracking-wider text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-all disabled:opacity-50"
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

      {/* Modal Changement de Propriétaire */}
      {isOwnerModalOpen && selectedCompanyForOwner && (
        <div className="p-4 sm:p-6 bg-slate-900/50 dark:bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl ring-1 ring-slate-200 dark:ring-white/10 border border-slate-200 dark:border-zinc-800 max-w-md w-full overflow-hidden animate-scale-in">
            <div className="p-6 border-b border-slate-200 dark:border-zinc-850 bg-slate-50 dark:bg-zinc-950/20">
              <h3 className="text-sm font-black text-primary uppercase tracking-wider flex items-center gap-2">
                <UserIcon className="w-5 h-5 text-primary" />
                Changer le Propriétaire
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 font-medium mt-1">
                Transférer la société <strong className="text-slate-900 dark:text-zinc-100">{selectedCompanyForOwner.nom}</strong> à un autre utilisateur.
              </p>
            </div>

            <div className="p-6 space-y-4">
              {errorMsg && (
                <div className="p-3.5 bg-danger/10 text-danger rounded-xl text-xs font-bold border border-danger/20 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 uppercase tracking-wider">
                  Nouveau Propriétaire *
                </label>
                <select
                  value={newOwnerSelectedId}
                  onChange={(e) => setNewOwnerSelectedId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-750 text-slate-900 dark:text-zinc-100 rounded-xl p-3 text-xs focus:outline-none focus:border-primary font-bold cursor-pointer transition-all"
                >
                  <option value="" disabled>Sélectionnez un utilisateur...</option>
                  {usersList.map((user) => (
                    <option key={user.id} value={user.id} className="text-zinc-900 font-bold">
                      {user.name} ({user.email}) - {user.role}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-slate-50 dark:bg-zinc-950/40 p-3.5 rounded-xl border border-slate-200 dark:border-zinc-850 space-y-2">
                <label className="relative flex items-start gap-3 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={applyOwnerToAllYears}
                    onChange={(e) => setApplyOwnerToAllYears(e.target.checked)}
                    className="rounded border-slate-300 dark:border-zinc-800 text-primary bg-white dark:bg-zinc-950 focus:ring-primary h-4 w-4 cursor-pointer mt-0.5"
                  />
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-zinc-300 group-hover:text-primary transition-colors block">
                      Appliquer à tous les exercices de cette société
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-medium block leading-relaxed">
                      Transfère la propriété de toutes les années existantes de cette même société.
                    </span>
                  </div>
                </label>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-zinc-950 px-6 py-4.5 flex justify-end gap-3 border-t border-slate-200 dark:border-zinc-850">
              <button
                type="button"
                disabled={loading}
                onClick={() => setIsOwnerModalOpen(false)}
                className="px-4.5 py-2.5 border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-850 rounded-xl text-xs font-black uppercase tracking-wider text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-all disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={loading || !newOwnerSelectedId}
                onClick={handleSaveOwner}
                className="px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg shadow-primary/15 cursor-pointer transition-all disabled:opacity-50"
              >
                {loading ? 'Enregistrement...' : 'Confirmer le Transfert'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
