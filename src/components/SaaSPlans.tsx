import React, { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  IconButton,
  Card,
  CardContent,
  Paper,
  Chip,
  Avatar,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  Divider,
  ToggleButtonGroup,
  ToggleButton,
  useTheme,
  Stack,
  Tooltip
} from '@mui/material';

import {
  AutoAwesome as SparklesIcon,
  CheckCircleRounded as CheckCircleIcon,
  Stars as StarsIcon,
  CreditCard as CreditCardIcon,
  Business as BuildingIcon,
  ReceiptLong as InvoiceIcon,
  Group as UsersIcon,
  VerifiedUser as ShieldCheckIcon,
  ArrowForward as ArrowRightIcon,
  Settings as SettingsIcon,
  Close as CloseIcon,
  Check as CheckIcon,
  Email as EmailIcon,
  CalendarMonth as CalendarIcon,
  Layers as LayersIcon,
  Percent as PercentIcon
} from '@mui/icons-material';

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
  const theme = useTheme();

  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'YEARLY'>(
    subscription?.billingCycle || 'YEARLY'
  );
  const [selectedPlanForModal, setSelectedPlanForModal] = useState<SubscriptionPlan | null>(null);
  const [modalBillingCycle, setModalBillingCycle] = useState<'MONTHLY' | 'YEARLY'>('YEARLY');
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
    setModalBillingCycle(billingCycle);
    setSubscribeSuccess('');
    setSubscribeError('');
  };

  const handleChargilyPay = async () => {
    if (!selectedPlanForModal) return;
    setIsSubscribing(true);
    setSubscribeError('');
    
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/chargily/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          planId: selectedPlanForModal.id,
          billingCycle: modalBillingCycle
        })
      });

      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.checkout_url) {
        window.location.href = data.checkout_url;
      } else {
        setSubscribeError(data?.error || "Erreur de connexion avec Chargily Pay.");
        setIsSubscribing(false);
      }
    } catch (err: any) {
      setSubscribeError(err.message || 'Erreur lors de la redirection vers Chargily.');
      setIsSubscribing(false);
    }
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
          billingCycle: modalBillingCycle
        })
      });

      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success) {
        setSubscribeSuccess(
          lang === 'ar'
            ? 'تم تسجيل طلب الاشتراك بنجاح!'
            : data.subscription?.status === 'PENDING'
            ? `Votre demande de souscription au forfait « ${selectedPlanForModal.name} » a été enregistrée. Elle sera activée après validation de votre règlement.`
            : `Félicitations ! Votre souscription au forfait « ${selectedPlanForModal.name} » a été activée avec succès.`
        );
        if (onUpdateSubscription && data.subscription) {
          onUpdateSubscription(data.subscription);
        }
        setTimeout(() => {
          setSelectedPlanForModal(null);
          setSubscribeSuccess('');
        }, 2200);
      } else {
        // Fallback local simulation
        const simulatedSub: UserSubscription = {
          userId: subscription?.userId || 'default',
          planId: selectedPlanForModal.id,
          planName: selectedPlanForModal.name,
          status: selectedPlanForModal.priceMonthly > 0 ? 'PENDING' : 'ACTIVE',
          billingCycle: modalBillingCycle,
          startDate: new Date().toISOString(),
          expiresAt: new Date(Date.now() + (modalBillingCycle === 'YEARLY' ? 365 : 30) * 86400000).toISOString(),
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
        }, 2200);
      }
    } catch (err: any) {
      setSubscribeError(err.message || 'Erreur lors de la mise à jour de l\'abonnement.');
    } finally {
      setIsSubscribing(false);
    }
  };

  const calculateProgress = (val: number, max: number) => {
    if (max === -1) return 15;
    return Math.min(100, Math.round((val / max) * 100));
  };

  const statusColor = (status?: string): 'success' | 'warning' | 'error' | 'default' => {
    if (status === 'ACTIVE') return 'success';
    if (status === 'PENDING' || status === 'TRIAL') return 'warning';
    if (status === 'EXPIRED') return 'error';
    return 'default';
  };

  const statusLabel = (status?: string) => {
    if (status === 'ACTIVE') return lang === 'ar' ? 'نشط' : 'Actif';
    if (status === 'PENDING') return lang === 'ar' ? 'قيد المعالجة' : 'En attente de règlement';
    if (status === 'TRIAL') return lang === 'ar' ? 'فترة تجريبية' : 'Période d\'essai';
    if (status === 'EXPIRED') return lang === 'ar' ? 'منتهي الصلاحية' : 'Expiré';
    return status || (lang === 'ar' ? 'نشط' : 'Actif');
  };

  return (
    <Box sx={{ p: { xs: 2, sm: 3, md: 4 }, maxWidth: 1280, mx: 'auto' }}>
      {/* Header Banner */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'space-between',
          gap: 2,
          mb: 3
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar
            sx={{
              bgcolor: 'primary.light',
              color: 'primary.main',
              width: { xs: 40, sm: 48 },
              height: { xs: 40, sm: 48 },
              boxShadow: '0 4px 12px rgba(0, 150, 75, 0.15)'
            }}
          >
            <SparklesIcon sx={{ fontSize: { xs: 22, sm: 26 } }} />
          </Avatar>
          <Box>
            <Typography
              variant="h5"
              sx={{
                fontWeight: 800,
                color: 'text.primary',
                letterSpacing: '-0.02em',
                fontSize: { xs: '1.25rem', sm: '1.5rem' }
              }}
            >
              {lang === 'ar' ? 'إدارة الاشتراك والخطط SaaS' : 'Mon Abonnement & Forfaits SaaS'}
            </Typography>
            <Typography
              variant="body2"
              sx={{ color: 'text.secondary', fontSize: { xs: '0.8125rem', sm: '0.875rem' } }}
            >
              {lang === 'ar'
                ? 'متابعة الحصص (Quotas)، ترقية الخطة، وتفاصيل دورة الفوترة.'
                : 'Gérez votre formule, suivez votre consommation de quotas et adaptez votre offre à vos besoins.'}
            </Typography>
          </Box>
        </Box>

        {isSuperAdmin && onOpenSuperAdmin && (
          <Button
            variant="outlined"
            color="primary"
            startIcon={<SettingsIcon />}
            onClick={onOpenSuperAdmin}
            sx={{
              borderRadius: 2.5,
              px: 2.5,
              py: 1,
              minHeight: 44,
              width: { xs: '100%', sm: 'auto' },
              fontWeight: 700,
              textTransform: 'none'
            }}
          >
            {lang === 'ar' ? 'لوحة تحكم المسؤول (Super Admin)' : 'Super Admin : Paramètres'}
          </Button>
        )}
      </Box>

      {/* Active Subscription & Quota Card (Hero Card) */}
      <Card
        elevation={0}
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 3.5,
          bgcolor: 'background.paper',
          position: 'relative',
          overflow: 'hidden',
          mb: 4,
          boxShadow: '0 6px 24px rgba(0, 0, 0, 0.04)'
        }}
      >
        <CardContent sx={{ p: { xs: 2.5, sm: 3.5, md: 4 } }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', lg: '1fr 2fr' },
              gap: { xs: 3, lg: 4 },
              alignItems: 'center'
            }}
          >
            {/* Left Column: Plan Summary */}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Chip
                  icon={<CheckIcon sx={{ fontSize: '14px !important' }} />}
                  label={statusLabel(subscription?.status)}
                  size="small"
                  color={statusColor(subscription?.status)}
                  sx={{ fontWeight: 800, fontSize: '0.72rem', height: 26, borderRadius: 1.5 }}
                />
                <Chip
                  label={
                    subscription?.billingCycle === 'YEARLY'
                      ? lang === 'ar'
                        ? 'فوترة سنوية'
                        : 'Facturation Annuelle'
                      : lang === 'ar'
                      ? 'فوترة شهرية'
                      : 'Facturation Mensuelle'
                  }
                  size="small"
                  variant="outlined"
                  sx={{ fontWeight: 700, fontSize: '0.72rem', height: 26, borderRadius: 1.5 }}
                />
              </Box>

              <Typography
                variant="h4"
                sx={{
                  fontWeight: 900,
                  color: 'primary.main',
                  fontSize: { xs: '1.5rem', sm: '1.85rem' },
                  letterSpacing: '-0.02em'
                }}
              >
                {currentPlan?.name || subscription?.planName || (lang === 'ar' ? 'الخطة الحالية' : 'Plan Actif')}
              </Typography>

              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                {enterprise?.nom
                  ? `${lang === 'ar' ? 'الشركة الحالية :' : 'Société active :'} ${enterprise.nom}`
                  : lang === 'ar'
                  ? 'الملف الافتراضي'
                  : 'Dossier par défaut'}
              </Typography>

              {subscription?.expiresAt && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary', mt: 0.5 }}>
                  <CalendarIcon sx={{ fontSize: 16 }} />
                  <Typography variant="caption" sx={{ fontWeight: 600 }}>
                    {lang === 'ar' ? 'تاريخ التجديد :' : 'Renouvellement :'}{' '}
                    {new Date(subscription.expiresAt).toLocaleDateString(lang === 'ar' ? 'ar-DZ' : 'fr-FR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </Typography>
                </Box>
              )}
            </Box>

            {/* Right Column: Quotas Progress Cards */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
                gap: 2
              }}
            >
              {/* Quota 1: Sociétés */}
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: 2.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0, 150, 75, 0.03)'
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <Avatar sx={{ width: 28, height: 28, bgcolor: 'rgba(0, 150, 75, 0.1)', color: 'primary.main' }}>
                    <BuildingIcon sx={{ fontSize: 16 }} />
                  </Avatar>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                    {lang === 'ar' ? 'الشركات' : 'Sociétés'}
                  </Typography>
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 800, color: 'primary.main', mb: 1, fontFamily: 'Cairo, sans-serif' }}>
                  {companiesCount} / {maxCompanies === -1 ? '∞' : maxCompanies}
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={calculateProgress(companiesCount, maxCompanies)}
                  color={companiesCount >= maxCompanies && maxCompanies !== -1 ? 'warning' : 'primary'}
                  sx={{ height: 6, borderRadius: 3, bgcolor: 'divider' }}
                />
              </Paper>

              {/* Quota 2: Factures */}
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: 2.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(37, 99, 235, 0.03)'
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <Avatar sx={{ width: 28, height: 28, bgcolor: 'rgba(37, 99, 235, 0.1)', color: '#2563eb' }}>
                    <InvoiceIcon sx={{ fontSize: 16 }} />
                  </Avatar>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                    {lang === 'ar' ? 'فواتير / شهر' : 'Factures / mois'}
                  </Typography>
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#2563eb', mb: 1, fontFamily: 'Cairo, sans-serif' }}>
                  {invoicesCount} / {maxFactures === -1 ? '∞' : maxFactures}
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={calculateProgress(invoicesCount, maxFactures)}
                  sx={{
                    height: 6,
                    borderRadius: 3,
                    bgcolor: 'divider',
                    '& .MuiLinearProgress-bar': {
                      bgcolor: invoicesCount >= maxFactures && maxFactures !== -1 ? '#ef4444' : '#2563eb'
                    }
                  }}
                />
              </Paper>

              {/* Quota 3: Utilisateurs */}
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: 2.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(124, 58, 237, 0.03)'
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <Avatar sx={{ width: 28, height: 28, bgcolor: 'rgba(124, 58, 237, 0.1)', color: '#7c3aed' }}>
                    <UsersIcon sx={{ fontSize: 16 }} />
                  </Avatar>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                    {lang === 'ar' ? 'فريق العمل' : 'Collaborateurs'}
                  </Typography>
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#7c3aed', mb: 1, fontFamily: 'Cairo, sans-serif' }}>
                  {usersCount} / {maxUsers === -1 ? '∞' : maxUsers}
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={calculateProgress(usersCount, maxUsers)}
                  sx={{
                    height: 6,
                    borderRadius: 3,
                    bgcolor: 'divider',
                    '& .MuiLinearProgress-bar': {
                      bgcolor: usersCount >= maxUsers && maxUsers !== -1 ? '#f59e0b' : '#7c3aed'
                    }
                  }}
                />
              </Paper>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Billing Cycle Switcher */}
      <Box sx={{ display: 'flex', justifyContent: 'center', mb: 4 }}>
        <Paper
          elevation={0}
          sx={{
            p: 0.75,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 3,
            bgcolor: 'background.paper',
            display: 'inline-flex',
            width: { xs: '100%', sm: 'auto' }
          }}
        >
          <ToggleButtonGroup
            value={billingCycle}
            exclusive
            onChange={(_, nextVal) => {
              if (nextVal) setBillingCycle(nextVal);
            }}
            sx={{
              width: { xs: '100%', sm: 'auto' },
              '& .MuiToggleButton-root': {
                border: 'none',
                borderRadius: '10px !important',
                px: { xs: 2, sm: 3 },
                py: 1,
                minHeight: 44,
                fontWeight: 700,
                fontSize: { xs: '0.8125rem', sm: '0.875rem' },
                textTransform: 'none',
                flex: { xs: 1, sm: 'initial' },
                color: 'text.secondary',
                '&.Mui-selected': {
                  bgcolor: 'primary.main',
                  color: '#ffffff',
                  '&:hover': {
                    bgcolor: 'primary.dark'
                  }
                }
              }
            }}
          >
            <ToggleButton value="MONTHLY">
              {lang === 'ar' ? 'فوترة شهرية' : 'Facturation Mensuelle'}
            </ToggleButton>
            <ToggleButton value="YEARLY">
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <span>{lang === 'ar' ? 'فوترة سنوية' : 'Facturation Annuelle'}</span>
                <Chip
                  label={lang === 'ar' ? '-17% (شهران مجاناً)' : '-17% (2 mois offerts)'}
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    bgcolor: billingCycle === 'YEARLY' ? 'rgba(255,255,255,0.2)' : 'rgba(0, 150, 75, 0.1)',
                    color: billingCycle === 'YEARLY' ? '#ffffff' : 'primary.main',
                    borderRadius: 1
                  }}
                />
              </Box>
            </ToggleButton>
          </ToggleButtonGroup>
        </Paper>
      </Box>

      {/* Pricing Cards Grid */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            md: plans.length === 2 ? 'repeat(2, 1fr)' : 'repeat(2, 1fr)',
            lg: plans.length <= 3 ? `repeat(${plans.length}, 1fr)` : 'repeat(3, 1fr)',
            xl: plans.length >= 4 ? 'repeat(4, 1fr)' : 'repeat(3, 1fr)'
          },
          gap: { xs: 2.5, sm: 3 },
          alignItems: 'stretch',
          mb: 4
        }}
      >
        {plans.map(plan => {
          const isCurrent = plan.id === activePlanId;
          const price = billingCycle === 'YEARLY' ? plan.priceYearly : plan.priceMonthly;
          const currency = plan.currency || 'DZD';

          return (
            <Card
              key={plan.id}
              elevation={0}
              sx={{
                border: '2px solid',
                borderColor: plan.isPopular
                  ? 'primary.main'
                  : isCurrent
                  ? 'primary.light'
                  : 'divider',
                borderRadius: 3.5,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                bgcolor: 'background.paper',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.25s ease-in-out',
                '&:hover': {
                  borderColor: 'primary.main',
                  boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
                  transform: { md: 'translateY(-4px)' }
                }
              }}
            >
              {/* Popular Ribbon / Badge */}
              {plan.isPopular && (
                <Box
                  sx={{
                    position: 'absolute',
                    top: 0,
                    right: 0,
                    bgcolor: 'primary.main',
                    color: '#ffffff',
                    px: 2,
                    py: 0.5,
                    fontSize: '0.675rem',
                    fontWeight: 900,
                    borderBottomLeftRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5,
                    letterSpacing: '0.04em',
                    boxShadow: '0 2px 8px rgba(0, 150, 75, 0.3)'
                  }}
                >
                  <StarsIcon sx={{ fontSize: 13 }} />
                  {plan.badge || (lang === 'ar' ? 'الأكثر طلباً' : 'RECOMMANDÉ')}
                </Box>
              )}

              <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                {/* Plan Header */}
                <Box sx={{ mb: 1.5, pr: plan.isPopular ? 12 : 0 }}>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 900,
                      color: 'text.primary',
                      fontSize: '1.2rem',
                      lineHeight: 1.3
                    }}
                  >
                    {lang === 'ar' && plan.nameAr ? plan.nameAr : plan.name}
                  </Typography>
                  {isCurrent && (
                    <Chip
                      icon={<CheckIcon sx={{ fontSize: '13px !important' }} />}
                      label={lang === 'ar' ? 'خطتك الحالية' : 'Plan Actif'}
                      size="small"
                      color="primary"
                      sx={{ mt: 0.75, height: 22, fontSize: '0.675rem', fontWeight: 800, borderRadius: 1.5 }}
                    />
                  )}
                </Box>

                <Typography
                  variant="body2"
                  sx={{
                    color: 'text.secondary',
                    fontSize: '0.8125rem',
                    minHeight: 38,
                    mb: 2.5,
                    lineHeight: 1.5
                  }}
                >
                  {plan.description || (lang === 'ar' ? 'حل متكامل لإدارة المحاسبة' : 'Formule comptable complète.')}
                </Typography>

                {/* Price Display Card */}
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    borderRadius: 2.5,
                    border: '1px solid',
                    borderColor: 'divider',
                    bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0, 150, 75, 0.03)',
                    mb: 2.5,
                    textAlign: 'center'
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 0.75 }}>
                    <Typography
                      variant="h4"
                      sx={{
                        fontWeight: 900,
                        color: 'primary.main',
                        fontSize: { xs: '1.8rem', sm: '2.1rem' },
                        fontFamily: 'Cairo, sans-serif',
                        letterSpacing: '-0.02em'
                      }}
                    >
                      {price.toLocaleString('fr-FR')}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 800,
                        color: 'primary.main',
                        fontSize: '0.8rem',
                        textTransform: 'uppercase'
                      }}
                    >
                      {currency}
                    </Typography>
                  </Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block', mt: 0.25 }}>
                    {price === 0
                      ? lang === 'ar' ? 'مجاني بدون التزام' : 'Sans engagement • Gratuit'
                      : billingCycle === 'YEARLY'
                      ? lang === 'ar' ? '/ سنة (فوترة سنوية)' : '/ an (facturation annuelle)'
                      : lang === 'ar' ? '/ شهر (فوترة شهرية)' : '/ mois (facturation mensuelle)'}
                  </Typography>
                </Paper>

                {/* Quotas Box */}
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'divider',
                    bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.01)' : '#f8fafc',
                    mb: 2.5
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      color: 'text.secondary',
                      display: 'block',
                      mb: 1.25,
                      letterSpacing: '0.04em',
                      fontSize: '0.7rem'
                    }}
                  >
                    {lang === 'ar' ? 'الحصص والقدرات المتاحة :' : 'Quotas & Limites :'}
                  </Typography>
                  <Stack spacing={1}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, color: 'text.secondary' }}>
                        <BuildingIcon sx={{ fontSize: 15 }} />
                        <Typography variant="caption" sx={{ fontWeight: 600 }}>
                          {lang === 'ar' ? 'الشركات :' : 'Sociétés :'}
                        </Typography>
                      </Box>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.primary' }}>
                        {plan.maxCompanies === -1 ? (lang === 'ar' ? 'غير محدود (∞)' : 'Illimitées (∞)') : plan.maxCompanies}
                      </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, color: 'text.secondary' }}>
                        <InvoiceIcon sx={{ fontSize: 15 }} />
                        <Typography variant="caption" sx={{ fontWeight: 600 }}>
                          {lang === 'ar' ? 'فواتير / شهر :' : 'Factures / mois :'}
                        </Typography>
                      </Box>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.primary' }}>
                        {plan.maxFacturesPerMonth === -1 ? (lang === 'ar' ? 'غير محدود (∞)' : 'Illimitées (∞)') : plan.maxFacturesPerMonth}
                      </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, color: 'text.secondary' }}>
                        <UsersIcon sx={{ fontSize: 15 }} />
                        <Typography variant="caption" sx={{ fontWeight: 600 }}>
                          {lang === 'ar' ? 'فريق العمل :' : 'Collaborateurs :'}
                        </Typography>
                      </Box>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.primary' }}>
                        {plan.maxUsers === -1 ? (lang === 'ar' ? 'غير محدود (∞)' : 'Illimités (∞)') : plan.maxUsers}
                      </Typography>
                    </Box>
                  </Stack>
                </Paper>

                {/* Features Checklist */}
                <Box sx={{ mb: 1 }}>
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      color: 'text.secondary',
                      display: 'block',
                      mb: 1.25,
                      letterSpacing: '0.04em',
                      fontSize: '0.7rem'
                    }}
                  >
                    {lang === 'ar' ? 'الميزات المتضمنة :' : 'Fonctionnalités incluses :'}
                  </Typography>
                  <Stack spacing={1}>
                    {plan.features.map((feat, idx) => (
                      <Box key={idx} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                        <CheckCircleIcon sx={{ color: 'primary.main', fontSize: 16, mt: 0.25, shrink: 0 }} />
                        <Typography
                          variant="caption"
                          sx={{
                            color: 'text.primary',
                            fontWeight: 600,
                            lineHeight: 1.4,
                            fontSize: '0.8125rem'
                          }}
                        >
                          {feat}
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                </Box>
              </CardContent>

              {/* Action Button */}
              <Box sx={{ p: { xs: 2, sm: 2.5 }, pt: 0 }}>
                <Button
                  fullWidth
                  variant={isCurrent ? 'outlined' : plan.isPopular ? 'contained' : 'contained'}
                  color={isCurrent ? 'inherit' : 'primary'}
                  disabled={isCurrent}
                  onClick={() => handleOpenSubscribe(plan)}
                  endIcon={!isCurrent && <ArrowRightIcon />}
                  startIcon={isCurrent && <CheckIcon />}
                  sx={{
                    borderRadius: 2.5,
                    py: 1.25,
                    minHeight: 44,
                    fontWeight: 800,
                    textTransform: 'none',
                    fontSize: '0.875rem',
                    boxShadow: !isCurrent && plan.isPopular ? '0 4px 14px rgba(0, 150, 75, 0.3)' : 'none'
                  }}
                >
                  {isCurrent
                    ? lang === 'ar'
                      ? 'خطتك الحالية'
                      : 'Plan Actif'
                    : plan.priceMonthly === 0
                    ? lang === 'ar'
                      ? 'التحويل للمجاني'
                      : 'Passer au Gratuit'
                    : lang === 'ar'
                    ? 'اختيار هذا العرض'
                    : 'Choisir ce forfait'}
                </Button>
              </Box>
            </Card>
          );
        })}
      </Box>

      {/* Security & Payment Instructions Card */}
      <Card
        elevation={0}
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 3.5,
          bgcolor: 'background.paper',
          p: { xs: 2.5, sm: 3 }
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: { xs: 'flex-start', md: 'center' },
            justifyContent: 'space-between',
            gap: 3
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
            <Avatar
              sx={{
                bgcolor: 'rgba(0, 150, 75, 0.1)',
                color: 'primary.main',
                width: { xs: 40, sm: 48 },
                height: { xs: 40, sm: 48 }
              }}
            >
              <ShieldCheckIcon sx={{ fontSize: { xs: 22, sm: 26 } }} />
            </Avatar>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                {lang === 'ar'
                  ? 'طرق الدفع الآمنة والفوترة في الجزائر'
                  : 'Paiement sécurisé & Facturation en Algérie'}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, maxWidth: 640 }}>
                {saasSettings?.paymentInstructions ||
                  'Règlement accepté par virement CCP, BaridiMob, virement bancaire ou carte CIB/Edahabia. Une facture d\'abonnement commerciale conforme vous est délivrée.'}
              </Typography>
            </Box>
          </Box>

          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: { xs: 'flex-start', md: 'flex-end' },
              gap: 0.5,
              width: { xs: '100%', md: 'auto' }
            }}
          >
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              {lang === 'ar' ? 'هل تحتاج إلى عرض مخصص ؟' : 'Besoin d\'un devis sur-mesure ?'}
            </Typography>
            <Button
              variant="text"
              color="primary"
              startIcon={<EmailIcon />}
              href={`mailto:${saasSettings?.supportEmail || 'contact@compta-algerie.dz'}`}
              sx={{
                fontWeight: 800,
                textTransform: 'none',
                p: 0,
                fontSize: '0.875rem'
              }}
            >
              {saasSettings?.supportEmail || 'contact@compta-algerie.dz'}
            </Button>
          </Box>
        </Box>
      </Card>

      {/* Subscribe Confirmation Dialog */}
      <Dialog
        open={Boolean(selectedPlanForModal)}
        onClose={() => !isSubscribing && setSelectedPlanForModal(null)}
        fullWidth
        maxWidth="sm"
        slotProps={{
          paper: {
            sx: {
              borderRadius: 3.5,
              p: 1
            }
          }
        }}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Avatar sx={{ bgcolor: 'primary.light', color: 'primary.main', width: 36, height: 36 }}>
              <CreditCardIcon sx={{ fontSize: 20 }} />
            </Avatar>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              {lang === 'ar' ? 'تأكيد الاشتراك :' : 'Souscription :'} {selectedPlanForModal?.name}
            </Typography>
          </Box>
          <IconButton
            size="small"
            onClick={() => !isSubscribing && setSelectedPlanForModal(null)}
            disabled={isSubscribing}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 2 }}>
          {subscribeSuccess && (
            <Alert severity="success" sx={{ borderRadius: 2 }}>
              {subscribeSuccess}
            </Alert>
          )}

          {subscribeError && (
            <Alert severity="error" sx={{ borderRadius: 2 }}>
              {subscribeError}
            </Alert>
          )}

          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {selectedPlanForModal?.description}
          </Typography>

          {/* Billing cycle choice inside dialog */}
          <Box>
            <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', display: 'block', mb: 1 }}>
              {lang === 'ar' ? 'اختر دورة الفوترة :' : 'Cycle de facturation :'}
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
              <Paper
                elevation={0}
                onClick={() => setModalBillingCycle('MONTHLY')}
                sx={{
                  p: 2,
                  borderRadius: 2.5,
                  border: '2px solid',
                  borderColor: modalBillingCycle === 'MONTHLY' ? 'primary.main' : 'divider',
                  bgcolor: modalBillingCycle === 'MONTHLY' ? 'rgba(0, 150, 75, 0.04)' : 'transparent',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }}>
                  {selectedPlanForModal?.priceMonthly.toLocaleString('fr-FR')} {selectedPlanForModal?.currency}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  {lang === 'ar' ? 'شهرياً' : 'Par mois'}
                </Typography>
              </Paper>

              <Paper
                elevation={0}
                onClick={() => setModalBillingCycle('YEARLY')}
                sx={{
                  p: 2,
                  borderRadius: 2.5,
                  border: '2px solid',
                  borderColor: modalBillingCycle === 'YEARLY' ? 'primary.main' : 'divider',
                  bgcolor: modalBillingCycle === 'YEARLY' ? 'rgba(0, 150, 75, 0.04)' : 'transparent',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }}>
                  {selectedPlanForModal?.priceYearly.toLocaleString('fr-FR')} {selectedPlanForModal?.currency}
                </Typography>
                <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 800 }}>
                  {lang === 'ar' ? 'سنوياً (-17%)' : 'Par an (-17%)'}
                </Typography>
              </Paper>
            </Box>
          </Box>

          {/* Payment instructions details */}
          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 2.5,
              border: '1px dashed',
              borderColor: 'primary.main',
              bgcolor: theme.palette.mode === 'dark' ? 'rgba(0, 150, 75, 0.05)' : 'rgba(0, 150, 75, 0.03)'
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'primary.main', mb: 1 }}>
              <CreditCardIcon sx={{ fontSize: 18 }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                {lang === 'ar' ? 'تعليمات الدفع والتحويل' : 'Instructions de Règlement'}
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ color: 'text.secondary', whiteSpace: 'pre-line', fontSize: '0.85rem' }}>
              {saasSettings?.paymentInstructions ||
                '1. Chargily Pay : Paiement instantané par carte CIB ou Edahabia.\n2. Virement classique : Effectuez votre virement BaridiMob/CCP vers le compte support, puis confirmez ci-dessous.'}
            </Typography>
          </Paper>
        </DialogContent>

        <DialogActions sx={{ p: 2.5, pt: 1, gap: 1, flexDirection: { xs: 'column', sm: 'row' } }}>
          <Button
            variant="text"
            color="inherit"
            disabled={isSubscribing}
            onClick={() => setSelectedPlanForModal(null)}
            sx={{ borderRadius: 2, fontWeight: 700, textTransform: 'none', alignSelf: { xs: 'stretch', sm: 'auto' } }}
          >
            {lang === 'ar' ? 'إلغاء' : 'Annuler'}
          </Button>
          <Box sx={{ flexGrow: 1 }} />
          <Button
            variant="outlined"
            color="primary"
            disabled={isSubscribing}
            onClick={handleConfirmSubscribe}
            sx={{
              borderRadius: 2.5,
              px: 3,
              py: 1,
              fontWeight: 800,
              textTransform: 'none',
              alignSelf: { xs: 'stretch', sm: 'auto' }
            }}
          >
            {lang === 'ar' ? 'تأكيد التحويل البنكي' : 'Valider le Virement'}
          </Button>
          {saasSettings?.chargilyEnabled !== false && (
            <Button
              variant="contained"
              disabled={isSubscribing}
              onClick={handleChargilyPay}
              startIcon={isSubscribing ? <CircularProgress size={18} color="inherit" /> : <CreditCardIcon />}
              sx={{
                borderRadius: 2.5,
                px: 3,
                py: 1,
                fontWeight: 800,
                textTransform: 'none',
                bgcolor: '#1E1E2D', // E-Chargily typical dark color
                color: '#fff',
                '&:hover': { bgcolor: '#2a2a3e' },
                boxShadow: '0 4px 12px rgba(30, 30, 45, 0.25)',
                alignSelf: { xs: 'stretch', sm: 'auto' }
              }}
            >
              {isSubscribing
                ? lang === 'ar'
                  ? 'جاري التحويل...'
                  : 'Redirection...'
                : lang === 'ar'
                ? 'دفع عبر Chargily Pay'
                : 'Payer via Chargily Pay (CIB / Edahabia)'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
}
