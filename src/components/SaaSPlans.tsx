import React, { useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  Stars,
  CreditCard,
  Building2,
  FileText,
  Users,
  ShieldCheck,
  Zap,
  HelpCircle,
  ArrowRight,
  TrendingUp,
  Settings,
  X,
  AlertTriangle,
  Info,
  Check
} from 'lucide-react';
import { SubscriptionPlan, UserSubscription, SaaSPlatformSettings, EnterpriseInfo } from '../types';
import { useI18n } from '../i18n';
import { parseJsonSafe } from '../utils/apiUtils';

interface SaaSPlansProps {
  subscription?: UserSubscription;
  saasSettings?: SaaSPlatformSettings;
  enterprise?: EnterpriseInfo;
  companiesCount?: number;
  invoicesCount?: number;
  usersCount?: number;
  userRole?: string;
  onUpdateSubscription?: (newSub: UserSubscription) => void;
  onOpenSuperAdmin?: () => void;
}

export default function SaaSPlans({
  subscription,
  saasSettings,
  enterprise,
  companiesCount = 1,
  invoicesCount = 0,
  usersCount = 1,
  userRole,
  onUpdateSubscription,
  onOpenSuperAdmin
}: SaaSPlansProps) {
  const { t, lang } = useI18n();
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'YEARLY'>(
    subscription?.billingCycle || 'YEARLY'
  );
  const [selectedPlanForModal, setSelectedPlanForModal] = useState<SubscriptionPlan | null>(null);
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [subscribeSuccess, setSubscribeSuccess] = useState('');
  const [subscribeError, setSubscribeError] = useState('');

  const plans = saasSettings?.plans || [];
  const activePlanId = subscription?.planId || 'free';
  const currentPlan = plans.find(p => p.id === activePlanId) || plans[0];

  const maxCompanies = subscription?.customMaxCompanies ?? currentPlan?.maxCompanies ?? 1;
  const maxFactures = subscription?.customMaxFactures ?? currentPlan?.maxFacturesPerMonth ?? 20;
  const maxUsers = subscription?.customMaxUsers ?? currentPlan?.maxUsers ?? 1;

  const isSuperAdmin = userRole === 'SUPER_ADMIN';

  const handleOpenSubscribe = (plan: SubscriptionPlan) => {
    setSelectedPlanForModal(plan);
    setSubscribeSuccess('');
    setSubscribeError('');
  };

  const handleConfirmSubscribe = async () => {
    if (!selectedPlanForModal) return;
    setIsSubscribing(true);
    setSubscribeError('');
    setSubscribeSuccess('');

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/saas/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          planId: selectedPlanForModal.id,
          billingCycle
        })
      });

      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success) {
        setSubscribeSuccess(
          lang === 'ar'
            ? 'تم تحديث خطتك بنجاح!'
            : `${data.subscription?.status === 'PENDING' ? `Votre demande de souscription au forfait « ${selectedPlanForModal.name} » a été enregistrée. Elle sera activée après validation de votre paiement.` : `Félicitations ! Votre souscription au forfait « ${selectedPlanForModal.name} » a été activée.`}`
        );
        if (onUpdateSubscription && data.subscription) {
          onUpdateSubscription(data.subscription);
        }
        setTimeout(() => {
          setSelectedPlanForModal(null);
          setSubscribeSuccess('');
        }, 2000);
      } else {
        // Fallback local simulation
        const simulatedSub: UserSubscription = {
          userId: subscription?.userId || 'default',
          planId: selectedPlanForModal.id,
          planName: selectedPlanForModal.name,
          status: selectedPlanForModal.priceMonthly > 0 ? 'PENDING' : 'ACTIVE',
          billingCycle,
          startDate: new Date().toISOString(),
          expiresAt: new Date(Date.now() + (billingCycle === 'YEARLY' ? 365 : 30) * 86400000).toISOString(),
          autoRenew: true,
          monthlyFacturesCount: invoicesCount
        };
        if (onUpdateSubscription) {
          onUpdateSubscription(simulatedSub);
        }
        setSubscribeSuccess(
          lang === 'ar'
            ? 'تم تحديث خطتك بنجاح!'
            : `Votre forfait a été mis à jour vers « ${selectedPlanForModal.name} » !`
        );
        setTimeout(() => {
          setSelectedPlanForModal(null);
          setSubscribeSuccess('');
        }, 2000);
      }
    } catch (err: any) {
      setSubscribeError(err.message || 'Erreur lors de la mise à jour de l\'abonnement.');
    } finally {
      setIsSubscribing(false);
    }
  };

  const calculateProgress = (val: number, max: number) => {
    if (max === -1) return 20; // visual indicator of unlimited
    return Math.min(100, Math.round((val / max) * 100));
  };

  return (
    <div className="p-3 sm:p-4 md:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-white dark:bg-zinc-800/80 shadow-[0_8px_16px_-6px_rgba(16,185,129,0.2)] border border-emerald-100 dark:border-emerald-900/30 text-emerald-600 dark:text-emerald-400">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-emerald-900 dark:text-emerald-500 tracking-tight">
                {lang === 'ar' ? 'إدارة الاشتراك والخطط SaaS' : 'Abonnements & Forfaits SaaS'}
              </h1>
              <p className="text-sm font-medium text-emerald-700/70 dark:text-emerald-400/70 mt-1">
                {lang === 'ar'
                  ? 'اختر الخطة المناسبة لحجم أعمالك مع إمكانية الترقية في أي وقت.'
                  : 'Gérez votre formule, suivez votre consommation de quotas et adaptez votre offre à vos besoins.'}
              </p>
            </div>
          </div>
        </div>

        {isSuperAdmin && onOpenSuperAdmin && (
          <button
            onClick={onOpenSuperAdmin}
            className="group flex items-center gap-2 px-5 py-2.5 rounded-2xl border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-100/60 dark:hover:bg-emerald-900/40 backdrop-blur-md font-extrabold text-sm transition-all shadow-sm hover:shadow-md hover:shadow-emerald-500/10 cursor-pointer"
          >
            <Settings className="w-4 h-4 transition-transform group-hover:rotate-90" />
            <span>{lang === 'ar' ? 'لوحة تحكم المسؤول (تعديل الخطط)' : 'Super Admin : Paramètres'}</span>
          </button>
        )}
      </div>

      {/* Active Subscription & Quota Card (Premium Glass) */}
      <div className="ambient-card overflow-hidden p-6 md:p-8 rounded-[2rem] reflection-shine relative">
        {/* Subtle decorative background gradient */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-400/10 dark:bg-emerald-600/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black tracking-wider uppercase bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 ring-1 ring-emerald-500/20">
                <Check className="w-3 h-3 stroke-[3]" />
                {subscription?.status === 'ACTIVE' ? 'ACTIF' : subscription?.status || 'ACTIF'}
              </span>
              <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                {subscription?.billingCycle === 'YEARLY' ? 'Facturation Annuelle' : 'Facturation Mensuelle'}
              </span>
            </div>
            <h2 className="text-3xl font-black text-emerald-900 dark:text-emerald-500 tracking-tight">
              {currentPlan?.name || 'Plan Actif'}
            </h2>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-emerald-800/80 dark:text-emerald-300/80">
                {enterprise?.nom ? `Société active : ${enterprise.nom}` : 'Dossier par défaut'}
              </p>
              {subscription?.expiresAt && (
                <p className="text-xs font-medium text-emerald-700/70 dark:text-emerald-400/70">
                  Renouvellement : {new Date(subscription.expiresAt).toLocaleDateString(lang === 'ar' ? 'ar-DZ' : 'fr-FR')}
                </p>
              )}
            </div>
          </div>

          {/* Quotas Progress Bars */}
          <div className="lg:col-span-8 w-full mt-4 lg:mt-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
              {/* Quota 1: Sociétés */}
              <div className="ambient-card p-5 rounded-2xl reflection-shine">
                <div className="flex flex-col gap-2 mb-4">
                  <div className="flex items-center gap-2 text-[#686A6C] dark:text-[#686A6C] font-bold text-xs">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <span>Sociétés</span>
                  </div>
                  <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono tracking-tight">
                    {companiesCount} / {maxCompanies === -1 ? '∞' : maxCompanies}
                  </span>
                </div>
                <div className="w-full bg-zinc-200/60 dark:bg-zinc-900 rounded-full h-2.5 overflow-hidden shadow-inner">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${companiesCount >= maxCompanies && maxCompanies !== -1 ? 'bg-amber-500' : 'bg-gradient-to-r from-emerald-500 to-emerald-600'}`}
                    style={{ width: `${calculateProgress(companiesCount, maxCompanies)}%` }}
                  />
                </div>
              </div>

              {/* Quota 2: Factures */}
              <div className="ambient-card p-5 rounded-2xl reflection-shine">
                <div className="flex flex-col gap-2 mb-4">
                  <div className="flex items-center gap-2 text-[#686A6C] dark:text-[#686A6C] font-bold text-xs">
                    <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
                      <FileText className="w-4 h-4" />
                    </div>
                    <span>Factures / mois</span>
                  </div>
                  <span className="text-xl font-black text-blue-600 dark:text-blue-400 font-mono tracking-tight">
                    {invoicesCount} / {maxFactures === -1 ? '∞' : maxFactures}
                  </span>
                </div>
                <div className="w-full bg-zinc-200/60 dark:bg-zinc-900 rounded-full h-2.5 overflow-hidden shadow-inner">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${invoicesCount >= maxFactures && maxFactures !== -1 ? 'bg-red-500' : 'bg-gradient-to-r from-blue-500 to-blue-600'}`}
                    style={{ width: `${calculateProgress(invoicesCount, maxFactures)}%` }}
                  />
                </div>
              </div>

              {/* Quota 3: Utilisateurs */}
              <div className="ambient-card p-5 rounded-2xl reflection-shine">
                <div className="flex flex-col gap-2 mb-4">
                  <div className="flex items-center gap-2 text-[#686A6C] dark:text-[#686A6C] font-bold text-xs">
                    <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400">
                      <Users className="w-4 h-4" />
                    </div>
                    <span>Collaborateurs</span>
                  </div>
                  <span className="text-xl font-black text-purple-600 dark:text-purple-400 font-mono tracking-tight">
                    {usersCount} / {maxUsers === -1 ? '∞' : maxUsers}
                  </span>
                </div>
                <div className="w-full bg-zinc-200/60 dark:bg-zinc-900 rounded-full h-2.5 overflow-hidden shadow-inner">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${usersCount >= maxUsers && maxUsers !== -1 ? 'bg-amber-500' : 'bg-gradient-to-r from-purple-500 to-purple-600'}`}
                    style={{ width: `${calculateProgress(usersCount, maxUsers)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Billing Cycle Switcher */}
      <div className="flex justify-center my-6">
        <div className="p-1.5 rounded-2xl bg-white dark:bg-zinc-800/80 shadow-sm flex items-center gap-1.5">
          <button
            onClick={() => setBillingCycle('MONTHLY')}
            className={`px-4 py-2 rounded-xl text-xs md:text-sm font-bold transition-all ${
              billingCycle === 'MONTHLY'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer'
            }`}
          >
            {t('saas.monthly', 'Facturation Mensuelle')}
          </button>
          <button
            onClick={() => setBillingCycle('YEARLY')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs md:text-sm font-bold transition-all ${
              billingCycle === 'YEARLY'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer'
            }`}
          >
            <span>{t('saas.yearly', 'Facturation Annuelle')}</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                billingCycle === 'YEARLY' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
              }`}
            >
              -17% (2 mois offerts)
            </span>
          </button>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6 items-stretch">
        {plans.map(plan => {
          const isCurrent = plan.id === activePlanId;
          const price = billingCycle === 'YEARLY' ? plan.priceYearly : plan.priceMonthly;
          const currency = plan.currency || 'DZD';

          return (
            <div
              key={plan.id}
              className={`group relative flex flex-col justify-between h-full p-6 md:p-8 rounded-[2rem] transition-all duration-300 ${
                plan.isPopular
                  ? 'ambient-card border-2 border-emerald-500/50 hover:-translate-y-1'
                  : isCurrent
                  ? 'ambient-card border-2 border-emerald-500/80 hover:-translate-y-0.5'
                  : 'ambient-card border-transparent hover:-translate-y-0.5'
              }`}
            >
              {/* Popular Badge */}
              {plan.isPopular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-600/30 border border-white/20 z-10 whitespace-nowrap">
                  <Stars className="w-3.5 h-3.5" />
                  <span>{plan.badge || 'Le Plus Populaire'}</span>
                </div>
              )}

              {/* Top Section */}
              <div className="flex flex-col">
                {/* Plan Header */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="text-2xl font-black text-[#686A6C] dark:text-[#686A6C] tracking-tight">
                    {lang === 'ar' && plan.nameAr ? plan.nameAr : plan.name}
                  </h3>
                  {isCurrent && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/30 shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                      Actuel
                    </span>
                  )}
                </div>

                <p className="text-xs text-emerald-700/70 dark:text-emerald-400/70 h-10 mb-5 leading-relaxed font-medium line-clamp-2">
                  {plan.description}
                </p>

                {/* Price Display Card */}
                <div className="mb-6 p-4 rounded-2xl bg-white/50 dark:bg-zinc-800/40 border border-white/60 dark:border-white/5 shadow-inner flex flex-col justify-center h-24">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl sm:text-4xl font-black text-emerald-600 dark:text-emerald-500 font-mono tracking-tight">
                      {price.toLocaleString('fr-FR')}
                    </span>
                    <span className="text-xs font-black text-emerald-600 dark:text-emerald-500 uppercase tracking-widest">
                      {currency}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 truncate mt-1">
                    {price === 0
                      ? 'Sans engagement • Gratuit'
                      : billingCycle === 'YEARLY'
                      ? '/ an (facturation annuelle)'
                      : '/ mois (facturation mensuelle)'}
                  </span>
                </div>

                {/* Structured Quotas Rows */}
                <div className="mb-6 space-y-2.5">
                  <div className="text-[10px] font-black uppercase tracking-widest text-[#686A6C] dark:text-[#686A6C] pl-1">
                    Limites & Capacités
                  </div>
                  <div className="p-3.5 rounded-2xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/5 dark:border-white/5 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-emerald-800/70 dark:text-emerald-200/70 font-bold">
                        <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          <Building2 className="w-3.5 h-3.5 shrink-0" />
                        </div>
                        <span>Sociétés</span>
                      </div>
                      <span className="font-black text-emerald-600 dark:text-emerald-400 font-mono text-[12px]">
                        {plan.maxCompanies === -1 ? 'Illimitées' : plan.maxCompanies}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-zinc-200/60 dark:border-zinc-700/50">
                      <div className="flex items-center gap-2 text-emerald-800/70 dark:text-emerald-200/70 font-bold">
                        <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
                          <FileText className="w-3.5 h-3.5 shrink-0" />
                        </div>
                        <span>Factures / mois</span>
                      </div>
                      <span className="font-black text-blue-600 dark:text-blue-400 font-mono text-[12px]">
                        {plan.maxFacturesPerMonth === -1 ? 'Illimitées' : plan.maxFacturesPerMonth}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-zinc-200/60 dark:border-zinc-700/50">
                      <div className="flex items-center gap-2 text-emerald-800/70 dark:text-emerald-200/70 font-bold">
                        <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400">
                          <Users className="w-3.5 h-3.5 shrink-0" />
                        </div>
                        <span>Collaborateurs</span>
                      </div>
                      <span className="font-black text-purple-600 dark:text-purple-400 font-mono text-[12px]">
                        {plan.maxUsers === -1 ? 'Illimités' : plan.maxUsers}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Features List */}
                <div className="space-y-2.5 mb-2 flex-1">
                  <div className="text-[10px] font-black uppercase tracking-widest text-[#686A6C] dark:text-[#686A6C] pl-1">
                    Fonctionnalités incluses
                  </div>
                  <div className="space-y-3 pl-1">
                    {plan.features.map((feat, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 text-xs text-black dark:text-black font-semibold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span className="leading-relaxed text-black dark:text-black">{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Button CTA */}
              <div className="mt-8 pt-5 border-t border-zinc-200/60 dark:border-zinc-700/50">
                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => handleOpenSubscribe(plan)}
                  className={`w-full py-3.5 px-4 rounded-2xl font-black text-[13px] tracking-wide transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 ${
                    isCurrent
                      ? 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 cursor-default ring-1 ring-emerald-500/30'
                      : plan.isPopular
                      ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-lg shadow-emerald-600/25 active:scale-[0.98]'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md active:scale-[0.98]'
                  }`}
                >
                  {isCurrent ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Plan Actif</span>
                    </>
                  ) : plan.priceMonthly === 0 ? (
                    'Passer au Gratuit'
                  ) : (
                    <>
                      <span>Choisir ce forfait</span>
                      <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Security & Payment Banner */}
      <div className="ambient-card p-6 rounded-[2rem] flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-base font-extrabold text-[#686A6C] dark:text-[#686A6C]">
              {lang === 'ar' ? 'طرق الدفع والأمان' : 'Paiement sécurisé & Facturation en Algérie'}
            </h4>
            <p className="text-sm font-medium text-emerald-700/70 dark:text-emerald-400/70 mt-1 max-w-2xl">
              {saasSettings?.paymentInstructions ||
                'Règlement accepté par virement CCP, BaridiMob, virement bancaire ou carte CIB/Edahabia. Une facture d\'abonnement conforme vous est délivrée.'}
            </p>
          </div>
        </div>

        <div className="text-sm text-zinc-600 dark:text-zinc-400 md:text-right shrink-0">
          <span className="block mb-0.5 font-medium">Besoin d'un devis sur-mesure ?</span>
          <a href={`mailto:${saasSettings?.supportEmail || 'contact@compta-algerie.dz'}`} className="font-black text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors">
            {saasSettings?.supportEmail || 'contact@compta-algerie.dz'}
          </a>
        </div>
      </div>

      {/* Subscribe Confirmation Modal */}
      {selectedPlanForModal && (
        <div className="p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="w-full max-w-lg bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 p-6 shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#686A6C] dark:text-[#686A6C]">
                Souscription : {selectedPlanForModal.name}
              </h3>
              <button
                onClick={() => !isSubscribing && setSelectedPlanForModal(null)}
                className="p-1 rounded-lg text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {subscribeSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-xs font-semibold">
                {subscribeSuccess}
              </div>
            )}
            {subscribeError && (
              <div className="p-3 rounded-xl bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-300 text-xs font-semibold">
                {subscribeError}
              </div>
            )}

            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              {selectedPlanForModal.description}
            </p>

            {/* Cycle Choice */}
            <div className="p-4 rounded-xl bg-white text-black/60 border border-zinc-200 dark:border-zinc-700 space-y-2">
              <label className="text-xs font-bold text-[#686A6C] dark:text-[#686A6C]">Cycle de facturation :</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBillingCycle('MONTHLY')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    billingCycle === 'MONTHLY'
                      ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 font-bold'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  <p className="text-xs font-extrabold text-zinc-900 dark:text-white">
                    {selectedPlanForModal.priceMonthly.toLocaleString('fr-FR')} {selectedPlanForModal.currency}
                  </p>
                  <p className="text-[10px] text-zinc-500">Par mois</p>
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('YEARLY')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    billingCycle === 'YEARLY'
                      ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 font-bold'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  <p className="text-xs font-extrabold text-zinc-900 dark:text-white">
                    {selectedPlanForModal.priceYearly.toLocaleString('fr-FR')} {selectedPlanForModal.currency}
                  </p>
                  <p className="text-[10px] text-emerald-600 font-bold">Par an (-17%)</p>
                </button>
              </div>
            </div>

            {/* Payment Details */}
            <div className="p-4 rounded-xl border border-dashed border-emerald-500 bg-emerald-50/30 dark:bg-emerald-950/20 text-xs text-[#686A6C] dark:text-[#686A6C] space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400">
                <CreditCard className="w-4 h-4" />
                <span>Instructions de Règlement</span>
              </div>
              <p className="whitespace-pre-line text-zinc-700 dark:text-zinc-400 mt-2">
                {saasSettings?.paymentInstructions ||
                  'Effectuez votre virement BaridiMob / CCP vers le compte support. Votre accès sera validé instantanément.'}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedPlanForModal(null)}
                disabled={isSubscribing}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 hover:text-zinc-900 dark:text-zinc-400"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmSubscribe}
                disabled={isSubscribing}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-all shadow-sm"
              >
                {isSubscribing ? 'Validation...' : 'Valider & Activer le Plan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
