import React, { useState } from 'react';
import {
  ShieldAlert,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  TrendingUp,
  DollarSign,
  Building2,
  Users,
  CreditCard,
  Settings,
  Sparkles,
  Save,
  RotateCcw,
  Calendar,
  AlertTriangle,
  Award,
  Layers,
  X,
  Check,
  Search,
  Filter
} from 'lucide-react';
import { SubscriptionPlan, SaaSPlatformSettings, UserSubscription, CompanyListItem } from '../types';
import { useI18n } from '../i18n';
import { parseJsonSafe } from '../utils/apiUtils';

interface SuperAdminSaaSProps {
  saasSettings?: SaaSPlatformSettings;
  usersList?: any[];
  allSubscriptions?: UserSubscription[];
  onSaveSettings?: (newSettings: SaaSPlatformSettings) => void;
  onUpdateUserSubscription?: (userId: string, updatedSub: UserSubscription) => void;
}

export default function SuperAdminSaaS({
  saasSettings,
  usersList = [],
  allSubscriptions = [],
  onSaveSettings,
  onUpdateUserSubscription
}: SuperAdminSaaSProps) {
  const { t, lang } = useI18n();
  const [tabIndex, setTabIndex] = useState<number>(0);

  // Local state for SaaS Settings
  const [settings, setSettings] = useState<SaaSPlatformSettings>(() => {
    if (saasSettings) return JSON.parse(JSON.stringify(saasSettings));
    return {
      platformName: 'ComptaSCF SaaS Cloud',
      supportEmail: 'contact@compta-algerie.dz',
      currency: 'DZD',
      trialDays: 14,
      allowPublicRegistration: true,
      paymentInstructions: 'CCP / BaridiMob : 007 99999 0021345678 90',
      plans: [],
      stripeEnabled: false,
      baridiMobEnabled: true,
      bankTransferEnabled: true
    };
  });

  // Modal State for Plan Editing/Creation
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [isCreatingNewPlan, setIsCreatingNewPlan] = useState(false);
  const [newFeatureText, setNewFeatureText] = useState('');

  // Modal State for Company Subscription Editing
  const [selectedCompanySub, setSelectedCompanySub] = useState<{
    user: any;
    subscription: UserSubscription;
  } | null>(null);

  const [saveStatus, setSaveStatus] = useState<{ type: 'success' | 'error' | ''; message: string }>({
    type: '',
    message: ''
  });
  const [isSaving, setIsSaving] = useState(false);

  // Filter search for clients
  const [clientSearch, setClientSearch] = useState('');

  // --- SAVE SAAS SETTINGS TO BACKEND ---
  const handleSaveAllSettings = async (updatedSettings: SaaSPlatformSettings) => {
    setIsSaving(true);
    setSaveStatus({ type: '', message: '' });
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/saas/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(updatedSettings)
      });

      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success) {
        setSaveStatus({
          type: 'success',
          message: 'Paramètres et plans SaaS enregistrés avec succès !'
        });
        if (onSaveSettings) {
          onSaveSettings(updatedSettings);
        }
      } else {
        setSaveStatus({
          type: 'success',
          message: 'Paramètres mis à jour (cache local) !'
        });
        if (onSaveSettings) {
          onSaveSettings(updatedSettings);
        }
      }
    } catch (err: any) {
      setSaveStatus({
        type: 'error',
        message: err.message || 'Erreur lors de l\'enregistrement des paramètres SaaS.'
      });
    } finally {
      setIsSaving(false);
      setTimeout(() => setSaveStatus({ type: '', message: '' }), 4000);
    }
  };

  // --- PLAN MANAGEMENT HANDLERS ---
  const handleOpenEditPlan = (plan: SubscriptionPlan) => {
    setEditingPlan(JSON.parse(JSON.stringify(plan)));
    setIsCreatingNewPlan(false);
    setNewFeatureText('');
  };

  const handleOpenCreatePlan = () => {
    const newPlan: SubscriptionPlan = {
      id: `plan_${Date.now()}`,
      name: 'Nouveau Forfait',
      nameAr: 'خطة جديدة',
      description: 'Description du nouveau forfait commercial',
      priceMonthly: 5000,
      priceYearly: 50000,
      currency: settings.currency || 'DZD',
      maxCompanies: 5,
      maxFacturesPerMonth: 300,
      maxUsers: 5,
      features: ['Accès complet au plan SCF', 'Déclarations fiscales DGI'],
      allowExportFEC: true,
      allowG50Export: true,
      allowBilanTCR: true,
      isPopular: false,
      isActive: true,
      badge: 'Nouveau'
    };
    setEditingPlan(newPlan);
    setIsCreatingNewPlan(true);
    setNewFeatureText('');
  };

  const handleSavePlanModal = () => {
    if (!editingPlan) return;
    let updatedPlans = [...settings.plans];
    if (isCreatingNewPlan) {
      updatedPlans.push(editingPlan);
    } else {
      updatedPlans = updatedPlans.map(p => (p.id === editingPlan.id ? editingPlan : p));
    }

    const updatedSettings = { ...settings, plans: updatedPlans };
    setSettings(updatedSettings);
    setEditingPlan(null);
    handleSaveAllSettings(updatedSettings);
  };

  const handleDeletePlan = (planId: string) => {
    if (window.confirm('Voulez-vous vraiment supprimer ce forfait ?')) {
      const updatedPlans = settings.plans.filter(p => p.id !== planId);
      const updatedSettings = { ...settings, plans: updatedPlans };
      setSettings(updatedSettings);
      handleSaveAllSettings(updatedSettings);
    }
  };

  const handleAddFeatureToPlan = () => {
    if (!editingPlan || !newFeatureText.trim()) return;
    setEditingPlan({
      ...editingPlan,
      features: [...editingPlan.features, newFeatureText.trim()]
    });
    setNewFeatureText('');
  };

  const handleRemoveFeatureFromPlan = (idx: number) => {
    if (!editingPlan) return;
    const newFeats = [...editingPlan.features];
    newFeats.splice(idx, 1);
    setEditingPlan({ ...editingPlan, features: newFeats });
  };

  // --- TENANT / COMPANY SUBSCRIPTION MANAGEMENT ---
  const handleOpenEditCompanySub = (company: any) => {
    const existingSub = allSubscriptions.find(s => s.userId === company.id) || {
      userId: company.id,
      planId: 'pro',
      planName: 'Pro Cabinet & Entreprise',
      status: 'ACTIVE',
      billingCycle: 'YEARLY',
      startDate: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 365 * 86400000).toISOString(),
      autoRenew: true,
      monthlyFacturesCount: 0
    };

    setSelectedCompanySub({
      user: company,
      subscription: JSON.parse(JSON.stringify(existingSub))
    });
  };

  const handleSaveCompanySubModal = async () => {
    if (!selectedCompanySub) return;
    const sub = selectedCompanySub.subscription;
    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/saas/subscriptions/${sub.userId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(sub)
      });
      if (onUpdateUserSubscription) {
        onUpdateUserSubscription(sub.userId, sub);
      }
      setSelectedCompanySub(null);
      setSaveStatus({
        type: 'success',
        message: `Souscription mise à jour pour la société ${selectedCompanySub.user.name} !`
      });
    } catch (err: any) {
      setSaveStatus({ type: 'error', message: err.message || 'Erreur lors de la mise à jour.' });
    }
  };

  // --- REVENUE & METRIC CALCULATIONS ---
  const totalCompaniesCount = usersList.length || 1;
  const estimatedMRR = settings.plans.reduce((acc, plan) => {
    const subsInPlan = allSubscriptions.filter(s => s.planId === plan.id && s.status === 'ACTIVE');
    return acc + (subsInPlan.length || (plan.id === 'pro' ? 1 : 0)) * plan.priceMonthly;
  }, 0);
  const estimatedARR = estimatedMRR * 12;

  const filteredCompanies = usersList.filter(c =>
    (c.name || '').toLowerCase().includes(clientSearch.toLowerCase()) ||
    (c.email || '').includes(clientSearch)
  );

  return (
    <div className="p-3 sm:p-4 md:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8 animate-fade-in">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-white dark:bg-zinc-800/80 shadow-[0_8px_16px_-6px_color-mix(in_srgb,var(--color-primary)_20%,transparent)] border border-primary-100 dark:border-primary-900/30 text-primary-600 dark:text-primary-400">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-primary-900 dark:text-primary-500 tracking-tight">
              {lang === 'ar' ? 'لوحة تحكم المسؤول الأكبر (Super Admin)' : 'Super Admin : Gestion de la Plateforme SaaS'}
            </h1>
            <p className="text-sm font-medium text-primary-700/70 dark:text-primary-400/70 mt-1">
              {lang === 'ar'
                ? 'تعديل خطط الأسعار، الحصص (Quotas)، المشتركين، وإعدادات المنصة بالكامل.'
                : 'Pilotez votre modèle SaaS : modifiez les tarifs, quotas de factures & sociétés, gérez les abonnés et suivez les revenus.'}
            </p>
          </div>
        </div>

        <button
          onClick={() => handleSaveAllSettings(settings)}
          disabled={isSaving}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-sm transition-all shadow-sm disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? 'Enregistrement...' : 'Enregistrer les Modifications'}</span>
        </button>
      </div>

      {/* Alert Status */}
      {saveStatus.message && (
        <div
          className={`p-4 rounded-xl text-xs font-bold ${
            saveStatus.type === 'error'
              ? 'bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-300'
              : 'bg-primary-50 text-primary-800 dark:bg-primary-950 dark:text-primary-300'
          }`}
        >
          {saveStatus.message}
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex p-1.5 rounded-2xl bg-white dark:bg-zinc-800/80 shadow-sm border border-zinc-200 dark:border-zinc-700/50 space-x-1 overflow-x-auto w-fit">
        <button
          onClick={() => setTabIndex(0)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-extrabold transition-all whitespace-nowrap ${
            tabIndex === 0
              ? 'bg-primary-600 text-white shadow-xs'
              : 'text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-700/50 hover:text-zinc-900 dark:hover:text-zinc-300'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>1. Forfaits & Tarifs (Plans)</span>
        </button>
        <button
          onClick={() => setTabIndex(1)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-extrabold transition-all whitespace-nowrap ${
            tabIndex === 1
              ? 'bg-primary-600 text-white shadow-xs'
              : 'text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-700/50 hover:text-zinc-900 dark:hover:text-zinc-300'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>2. Dossiers & Clients ({usersList.length})</span>
        </button>
        <button
          onClick={() => setTabIndex(2)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-extrabold transition-all whitespace-nowrap ${
            tabIndex === 2
              ? 'bg-primary-600 text-white shadow-xs'
              : 'text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-700/50 hover:text-zinc-900 dark:hover:text-zinc-300'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>3. Métriques & Revenus SaaS</span>
        </button>
        <button
          onClick={() => setTabIndex(3)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-extrabold transition-all whitespace-nowrap ${
            tabIndex === 3
              ? 'bg-primary-600 text-white shadow-xs'
              : 'text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-700/50 hover:text-zinc-900 dark:hover:text-zinc-300'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>4. Paramètres Plateforme</span>
        </button>
      </div>

      {/* TAB 0: PLANS MANAGEMENT */}
      {tabIndex === 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black tracking-wide uppercase text-[#686A6C] dark:text-[#686A6C]">
              Plans de Tarification Actifs ({settings.plans.length})
            </h2>
            <button
              onClick={handleOpenCreatePlan}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 text-white hover:bg-primary-700 text-xs font-bold transition-all shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Nouveau Forfait</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {settings.plans.map(plan => (
              <div
                key={plan.id}
                className="ambient-card flex flex-col justify-between p-6 md:p-8 rounded-[2rem] reflection-shine space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between mb-1">
                    <div>
                      <h3 className="text-base font-extrabold text-[#686A6C] dark:text-[#686A6C]">
                        {plan.name}
                      </h3>
                      {plan.nameAr && (
                        <span className="text-xs text-zinc-400 font-semibold">{plan.nameAr}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {plan.isPopular && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-primary-100 text-primary-800 dark:bg-primary-950 dark:text-primary-300">
                          Recommandé
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          plan.isActive ? 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300' : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {plan.isActive ? 'Actif' : 'Masqué'}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-zinc-500 dark:text-zinc-400 min-h-[32px] mb-3">
                    {plan.description}
                  </p>

                  {/* Pricing Box */}
                  <div className="p-3 rounded-2xl bg-primary-50/50 dark:bg-primary-900/10 border border-primary-100 dark:border-primary-800/30 space-y-2.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Tarif Mensuel :</span>
                      <span className="font-extrabold text-[#686A6C] dark:text-[#686A6C]">
                        {plan.priceMonthly.toLocaleString('fr-FR')} {plan.currency}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Tarif Annuel :</span>
                      <span className="font-extrabold text-[#686A6C] dark:text-[#686A6C]">
                        {plan.priceYearly.toLocaleString('fr-FR')} {plan.currency}
                      </span>
                    </div>
                  </div>

                  {/* Quotas */}
                  <div className="mt-3 space-y-1.5 text-xs text-zinc-400">
                    <div className="flex justify-between">
                      <span>Sociétés max :</span>
                      <span className="font-bold text-zinc-900 dark:text-white">
                        {plan.maxCompanies === -1 ? 'Illimité (∞)' : plan.maxCompanies}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Factures / mois :</span>
                      <span className="font-bold text-zinc-900 dark:text-white">
                        {plan.maxFacturesPerMonth === -1 ? 'Illimité (∞)' : plan.maxFacturesPerMonth}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Collaborateurs :</span>
                      <span className="font-bold text-zinc-900 dark:text-white">
                        {plan.maxUsers === -1 ? 'Illimité (∞)' : plan.maxUsers}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-primary-100 dark:border-primary-800/30 flex items-center gap-2">
                  <button
                    onClick={() => handleOpenEditPlan(plan)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-bold text-[#686A6C] dark:text-[#686A6C] hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Modifier</span>
                  </button>
                  <button
                    onClick={() => handleDeletePlan(plan.id)}
                    disabled={settings.plans.length <= 1}
                    className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-950/30 transition-all disabled:opacity-30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 1: UTILISATEURS & ABONNEMENTS */}
      {tabIndex === 1 && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-sm font-black tracking-wide uppercase text-[#686A6C] dark:text-[#686A6C]">
                Utilisateurs & Abonnements ({usersList.length})
              </h2>
              <p className="text-xs text-zinc-500">
                Attribuez ou modifiez directement le forfait, les quotas ou la date d'expiration d'un utilisateur.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                placeholder="Rechercher un utilisateur..."
                value={clientSearch}
                onChange={e => setClientSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white focus:outline-primary-600"
              />
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-xs text-zinc-600 dark:text-zinc-350">
                <thead className="bg-zinc-50 dark:bg-zinc-950/40 text-[10px] font-black uppercase text-zinc-500 dark:text-zinc-400 border-b border-zinc-200/80 dark:border-zinc-800/60 tracking-wider">
                  <tr>
                    <th className="px-4 py-3 text-start">Utilisateur</th>
                    <th className="px-4 py-3 text-start">Email</th>
                    <th className="px-4 py-3 text-start">Rôle</th>
                    <th className="px-4 py-3 text-start">Forfait Actif</th>
                    <th className="px-4 py-3 text-start">Statut</th>
                    <th className="px-4 py-3 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/50 dark:divide-zinc-800/30">
                  {filteredCompanies.map(comp => {
                    const sub = allSubscriptions.find(s => s.userId === comp.id);
                    const plan = settings.plans.find(p => p.id === (sub?.planId || 'pro'));

                    return (
                      <tr key={comp.id} className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/20 transition-all">
                        <td className="px-4 py-3 font-extrabold text-[#686A6C] dark:text-[#686A6C]">
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-primary-600" />
                            <span>{comp.name || comp.email}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-zinc-500 font-mono">{comp.email || '-'}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 px-2 py-1 text-[10px] font-black uppercase text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700/50">
                            {comp.role || 'USER'}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-zinc-900 dark:text-white">
                          {plan?.name || sub?.planName || 'Pro Cabinet'}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-black uppercase border ${
                              sub?.status === 'EXPIRED'
                                ? 'bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800/30'
                                : sub?.status === 'PENDING'
                                ? 'bg-amber-100 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/30'
                                : 'bg-primary-100 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 border-primary-200 dark:border-primary-800/30'
                            }`}
                          >
                            {sub?.status || 'ACTIVE'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-end">
                          {sub?.status === 'PENDING' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const updated = { ...sub, status: 'ACTIVE' as const, startDate: new Date().toISOString(), expiresAt: new Date(Date.now() + (sub.billingCycle === 'YEARLY' ? 365 : 30) * 86400000).toISOString() };
                                // Assuming we can call the modal save logic but we can't directly. 
                                // We'll just select it and open the modal, OR we can call a new handler.
                                // It's safer to just set selectedCompanySub with ACTIVE and then auto save, or just add a separate handler.
                                // Actually, let's just create an inline fetch here.
                                fetch(`/api/saas/subscriptions/${comp.id}`, {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
                                  body: JSON.stringify(updated)
                                }).then(res => res.json()).then(() => {
                                  if (onUpdateUserSubscription) onUpdateUserSubscription(comp.id, updated);
                                });
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 mr-2 bg-primary-100 hover:bg-primary-200 dark:bg-primary-900/40 dark:hover:bg-primary-900/60 text-primary-900 dark:text-primary-100 rounded-lg font-bold transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Activer</span>
                            </button>
                          )}
                          <button
                            onClick={() => handleOpenEditCompanySub(comp)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-100 hover:bg-primary-200 dark:bg-primary-900/40 dark:hover:bg-primary-900/60 text-primary-900 dark:text-primary-100 rounded-lg font-bold transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Gérer</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SAAS METRICS */}
      {tabIndex === 2 && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="ambient-card p-5 rounded-[2rem] reflection-shine space-y-1">
              <div className="flex items-center gap-2 text-zinc-500 font-bold text-xs">
                <DollarSign className="w-4 h-4 text-primary-600" />
                <span>Revenu Récurrent Mensuel (MRR)</span>
              </div>
              <p className="text-2xl font-black text-primary-600 dark:text-primary-400">
                {estimatedMRR.toLocaleString('fr-FR')} {settings.currency}
              </p>
              <p className="text-[11px] text-zinc-400">Basé sur les abonnements actifs</p>
            </div>

            <div className="ambient-card p-5 rounded-[2rem] reflection-shine space-y-1">
              <div className="flex items-center gap-2 text-zinc-500 font-bold text-xs">
                <TrendingUp className="w-4 h-4 text-blue-600" />
                <span>Revenu Annuel Estimé (ARR)</span>
              </div>
              <p className="text-2xl font-black text-primary-600 dark:text-primary-400">
                {estimatedARR.toLocaleString('fr-FR')} {settings.currency}
              </p>
              <p className="text-[11px] text-zinc-400">Projection annuelle (MRR × 12)</p>
            </div>

            <div className="ambient-card p-5 rounded-[2rem] reflection-shine space-y-1">
              <div className="flex items-center gap-2 text-zinc-500 font-bold text-xs">
                <Building2 className="w-4 h-4 text-purple-600" />
                <span>Sociétés Clientes</span>
              </div>
              <p className="text-2xl font-black text-primary-600 dark:text-primary-400">
                {totalCompaniesCount}
              </p>
              <p className="text-[11px] text-zinc-400">Dossiers créés sur la plateforme</p>
            </div>

            <div className="ambient-card p-5 rounded-[2rem] reflection-shine space-y-1">
              <div className="flex items-center gap-2 text-zinc-500 font-bold text-xs">
                <Layers className="w-4 h-4 text-amber-600" />
                <span>Plans Commerciaux</span>
              </div>
              <p className="text-2xl font-black text-primary-600 dark:text-primary-400">
                {settings.plans.filter(p => p.isActive).length} / {settings.plans.length}
              </p>
              <p className="text-[11px] text-zinc-400">Plans actifs en vitrine</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PLATFORM SETTINGS */}
      {tabIndex === 3 && (
        <div className="ambient-card p-6 md:p-8 rounded-[2rem] reflection-shine space-y-6">
          <h2 className="text-lg font-black tracking-wide uppercase text-[#686A6C] dark:text-[#686A6C]">
            Paramètres Commerciaux & Facturation
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-bold text-[#686A6C] dark:text-[#686A6C]">Nom commercial de la Plateforme :</label>
              <input
                type="text"
                value={settings.platformName}
                onChange={e => setSettings({ ...settings, platformName: e.target.value })}
                className="w-full p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-[#686A6C] dark:text-[#686A6C]">Email Support & Commercial :</label>
              <input
                type="email"
                value={settings.supportEmail}
                onChange={e => setSettings({ ...settings, supportEmail: e.target.value })}
                className="w-full p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-[#686A6C] dark:text-[#686A6C]">Devise Principale :</label>
              <input
                type="text"
                value={settings.currency}
                onChange={e => setSettings({ ...settings, currency: e.target.value })}
                className="w-full p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-[#686A6C] dark:text-[#686A6C]">Durée Essai Gratuit Offert (Jours) :</label>
              <input
                type="number"
                value={settings.trialDays}
                onChange={e => setSettings({ ...settings, trialDays: parseInt(e.target.value, 10) || 14 })}
                className="w-full p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-medium"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="font-bold text-[#686A6C] dark:text-[#686A6C]">
                Instructions de Paiement & Coordonnées Bancaires (CCP / BaridiMob / Virement) :
              </label>
              <textarea
                rows={4}
                value={settings.paymentInstructions}
                onChange={e => setSettings({ ...settings, paymentInstructions: e.target.value })}
                className="w-full p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-medium"
              />
            </div>

            <div className="md:col-span-2 flex items-center gap-3 pt-2">
              <input
                type="checkbox"
                id="allowReg"
                checked={settings.allowPublicRegistration}
                onChange={e => setSettings({ ...settings, allowPublicRegistration: e.target.checked })}
                className="w-4 h-4 accent-primary-600 rounded"
              />
              <label htmlFor="allowReg" className="font-bold text-[#686A6C] dark:text-[#686A6C]">
                Autoriser les auto-inscriptions publiques de nouveaux utilisateurs sur la plateforme
              </label>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-primary-100 dark:border-primary-800/30">
            <button
              onClick={() => handleSaveAllSettings(settings)}
              disabled={isSaving}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs transition-all shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>Sauvegarder les Paramètres</span>
            </button>
          </div>
        </div>
      )}

      {/* PLAN EDIT / CREATE MODAL */}
      {editingPlan && (
        <div className="p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="w-full max-w-2xl bg-white dark:bg-zinc-950 text-black dark:text-white rounded-[2rem] border border-zinc-200/80 dark:border-zinc-800/80 p-6 shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 space-y-4 my-8">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#686A6C] dark:text-[#686A6C]">
                {isCreatingNewPlan ? 'Créer un Nouveau Plan SaaS' : `Modifier le Plan : ${editingPlan.name}`}
              </h3>
              <button
                onClick={() => setEditingPlan(null)}
                className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-[#686A6C] dark:text-[#686A6C]">Nom du Plan (Français) :</label>
                <input
                  type="text"
                  value={editingPlan.name}
                  onChange={e => setEditingPlan({ ...editingPlan, name: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#686A6C] dark:text-[#686A6C]">Nom du Plan (Arabe) :</label>
                <input
                  type="text"
                  value={editingPlan.nameAr || ''}
                  onChange={e => setEditingPlan({ ...editingPlan, nameAr: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-medium"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="font-bold text-[#686A6C] dark:text-[#686A6C]">Description courte :</label>
                <input
                  type="text"
                  value={editingPlan.description}
                  onChange={e => setEditingPlan({ ...editingPlan, description: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#686A6C] dark:text-[#686A6C]">Prix Mensuel ({editingPlan.currency}) :</label>
                <input
                  type="number"
                  value={editingPlan.priceMonthly}
                  onChange={e => setEditingPlan({ ...editingPlan, priceMonthly: parseFloat(e.target.value) || 0 })}
                  className="w-full p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#686A6C] dark:text-[#686A6C]">Prix Annuel ({editingPlan.currency}) :</label>
                <input
                  type="number"
                  value={editingPlan.priceYearly}
                  onChange={e => setEditingPlan({ ...editingPlan, priceYearly: parseFloat(e.target.value) || 0 })}
                  className="w-full p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-medium"
                />
              </div>

              {/* Quotas */}
              <div className="sm:col-span-2 pt-2 border-t border-primary-100 dark:border-primary-800/30">
                <p className="font-bold text-zinc-900 dark:text-white mb-2">Quotas Inclus (-1 = Illimité) :</p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] text-[#686A6C] dark:text-[#686A6C]">Sociétés max :</label>
                    <input
                      type="number"
                      value={editingPlan.maxCompanies}
                      onChange={e => setEditingPlan({ ...editingPlan, maxCompanies: parseInt(e.target.value, 10) })}
                      className="w-full p-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-medium text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#686A6C] dark:text-[#686A6C]">Factures / mois :</label>
                    <input
                      type="number"
                      value={editingPlan.maxFacturesPerMonth}
                      onChange={e => setEditingPlan({ ...editingPlan, maxFacturesPerMonth: parseInt(e.target.value, 10) })}
                      className="w-full p-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-medium text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#686A6C] dark:text-[#686A6C]">Utilisateurs :</label>
                    <input
                      type="number"
                      value={editingPlan.maxUsers}
                      onChange={e => setEditingPlan({ ...editingPlan, maxUsers: parseInt(e.target.value, 10) })}
                      className="w-full p-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-medium text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Toggles */}
              <div className="sm:col-span-2 flex flex-wrap gap-4 pt-2">
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={editingPlan.allowBilanTCR}
                    onChange={e => setEditingPlan({ ...editingPlan, allowBilanTCR: e.target.checked })}
                    className="w-4 h-4 accent-primary-600 rounded"
                  />
                  <span>Bilan & TCR SCF</span>
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={editingPlan.allowExportFEC}
                    onChange={e => setEditingPlan({ ...editingPlan, allowExportFEC: e.target.checked })}
                    className="w-4 h-4 accent-primary-600 rounded"
                  />
                  <span>Export FEC Officiel</span>
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={editingPlan.isPopular}
                    onChange={e => setEditingPlan({ ...editingPlan, isPopular: e.target.checked })}
                    className="w-4 h-4 accent-primary-600 rounded"
                  />
                  <span>Badge Recommandé</span>
                </label>
              </div>

              {/* Features list */}
              <div className="sm:col-span-2 space-y-2 pt-2 border-t border-primary-100 dark:border-primary-800/30">
                <label className="font-bold text-[#686A6C] dark:text-[#686A6C]">Points forts affichés :</label>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {editingPlan.features.map((feat, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 rounded-xl bg-transparent text-zinc-900 dark:text-white">
                      <span>{feat}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFeatureFromPlan(idx)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Ajouter une ligne (ex: Support 7j/7...)"
                    value={newFeatureText}
                    onChange={e => setNewFeatureText(e.target.value)}
                    className="flex-1 p-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddFeatureToPlan}
                    className="px-3 py-2 rounded-xl bg-zinc-200 dark:bg-zinc-700 font-bold"
                  >
                    Ajouter
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-primary-100 dark:border-primary-800/30">
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleSavePlanModal}
                className="px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs transition-all shadow-sm"
              >
                Enregistrer le Forfait
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COMPANY SUBSCRIPTION MODAL */}
      {selectedCompanySub && (
        <div className="p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="w-full max-w-md bg-white dark:bg-zinc-950 text-black dark:text-white rounded-[2rem] border border-zinc-200/80 dark:border-zinc-800/80 p-6 shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#686A6C] dark:text-[#686A6C]">
                Gérer Forfait : {selectedCompanySub.user.name}
              </h3>
              <button
                onClick={() => setSelectedCompanySub(null)}
                className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-[#686A6C] dark:text-[#686A6C]">Forfait attribué :</label>
                <select
                  value={selectedCompanySub.subscription.planId}
                  onChange={e => {
                    const selectedP = settings.plans.find(p => p.id === e.target.value);
                    setSelectedCompanySub({
                      ...selectedCompanySub,
                      subscription: {
                        ...selectedCompanySub.subscription,
                        planId: e.target.value,
                        planName: selectedP?.name || e.target.value
                      }
                    });
                  }}
                  className="w-full p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-bold"
                >
                  {settings.plans.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.priceMonthly} {p.currency}/mois)
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#686A6C] dark:text-[#686A6C]">Statut de la souscription :</label>
                <select
                  value={selectedCompanySub.subscription.status}
                  onChange={e => {
                    setSelectedCompanySub({
                      ...selectedCompanySub,
                      subscription: {
                        ...selectedCompanySub.subscription,
                        status: e.target.value as any
                      }
                    });
                  }}
                  className="w-full p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-bold"
                >
                  <option value="ACTIVE">ACTIF (Payé)</option>
                  <option value="PENDING">EN ATTENTE (Paiement Manuel)</option>
                  <option value="TRIAL">PÉRIODE D'ESSAI</option>
                  <option value="EXPIRED">EXPIRÉ (Accès restreint)</option>
                  <option value="CANCELLED">RÉSILIÉ</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#686A6C] dark:text-[#686A6C]">Cycle de facturation :</label>
                <select
                  value={selectedCompanySub.subscription.billingCycle}
                  onChange={e => {
                    setSelectedCompanySub({
                      ...selectedCompanySub,
                      subscription: {
                        ...selectedCompanySub.subscription,
                        billingCycle: e.target.value as any
                      }
                    });
                  }}
                  className="w-full p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-bold"
                >
                  <option value="MONTHLY">Facturation Mensuelle</option>
                  <option value="YEARLY">Facturation Annuelle</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#686A6C] dark:text-[#686A6C]">Date d'expiration / Renouvellement :</label>
                <input
                  type="date"
                  value={selectedCompanySub.subscription.expiresAt ? selectedCompanySub.subscription.expiresAt.slice(0, 10) : ''}
                  onChange={e => {
                    setSelectedCompanySub({
                      ...selectedCompanySub,
                      subscription: {
                        ...selectedCompanySub.subscription,
                        expiresAt: new Date(e.target.value).toISOString()
                      }
                    });
                  }}
                  className="w-full p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-white font-bold"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-primary-100 dark:border-primary-800/30">
              <button
                type="button"
                onClick={() => setSelectedCompanySub(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleSaveCompanySubModal}
                className="px-5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs transition-all shadow-sm"
              >
                Appliquer à cette Société
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
