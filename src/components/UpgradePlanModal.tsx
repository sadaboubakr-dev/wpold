import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Card,
  CardContent,
  CardActions,
  Button,
  IconButton,
  Chip,
  Alert,
  AlertTitle,
  LinearProgress,
  ToggleButton,
  ToggleButtonGroup,
  Divider,
  Paper,
  Collapse,
  CircularProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText
} from '@mui/material';
import {
  Close as CloseIcon,
  FlashOn as FlashOnIcon,
  AutoAwesome as SparklesIcon,
  CheckCircle as CheckCircleIcon,
  Business as BusinessIcon,
  Group as GroupIcon,
  ReceiptLong as ReceiptLongIcon,
  Description as DescriptionIcon,
  CreditCard as CreditCardIcon,
  AccountBalance as AccountBalanceIcon,
  ArrowForward as ArrowForwardIcon,
  InfoOutlined as InfoOutlinedIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon
} from '@mui/icons-material';
import { SubscriptionPlan, UserSubscription, SaaSPlatformSettings } from '../types';
import { useI18n } from '../i18n';
import { parseJsonSafe } from '../utils/apiUtils';
import { DEFAULT_SAAS_PLANS, DEFAULT_SAAS_SETTINGS } from '../defaultData';

export interface UpgradePlanModalProps {
  open: boolean;
  onClose: () => void;
  message?: string;
  limitType?: 'companies' | 'users' | 'factures' | 'general' | string;
  currentLimit?: number;
  currentPlanName?: string;
  subscription?: UserSubscription;
  saasSettings?: SaaSPlatformSettings;
  onSubscriptionUpdated?: (newSub: UserSubscription) => void;
  onNavigateToFullPlans?: () => void;
}

export default function UpgradePlanModal({
  open,
  onClose,
  message,
  limitType,
  currentLimit,
  currentPlanName,
  subscription,
  saasSettings,
  onSubscriptionUpdated,
  onNavigateToFullPlans
}: UpgradePlanModalProps) {
  const { lang } = useI18n();
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'YEARLY'>('YEARLY');
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [upgradingPlanId, setUpgradingPlanId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showManualPayment, setShowManualPayment] = useState(false);

  const activePlanId = subscription?.planId || 'free';
  const plans: SubscriptionPlan[] = saasSettings?.plans && saasSettings.plans.length > 0 
    ? saasSettings.plans 
    : DEFAULT_SAAS_PLANS;
    
  const currentPlan = plans.find(p => p.id === activePlanId) || plans[0];
  const activePlanDisplayName = currentPlanName || currentPlan?.name || 'Gratuit / Découverte';

  // Filter plans to show those that represent an upgrade
  const higherPlans = plans.filter(p => p.id !== 'free' && p.isActive !== false);

  const handleInstantUpgrade = async (plan: SubscriptionPlan) => {
    setIsUpgrading(true);
    setUpgradingPlanId(plan.id);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/saas/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          planId: plan.id,
          billingCycle: billingCycle,
          isPaymentConfirmed: true
        })
      });

      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success && data?.subscription) {
        setSuccessMessage(
          lang === 'ar'
            ? `تمت ترقية باقتك بنجاح إلى "${plan.name}" ! يمكنك الآن المتابعة.`
            : `Félicitations ! Votre forfait a été mis à niveau vers « ${plan.name} ». Vos nouvelles limites sont effectives immédiatement.`
        );
        if (onSubscriptionUpdated) {
          onSubscriptionUpdated(data.subscription);
        }
        setTimeout(() => {
          setIsUpgrading(false);
          setUpgradingPlanId(null);
          setSuccessMessage(null);
          onClose();
        }, 1800);
      } else {
        // Fallback local update
        const newSub: UserSubscription = {
          userId: subscription?.userId || 'current',
          planId: plan.id,
          planName: plan.name,
          status: 'ACTIVE',
          billingCycle: billingCycle,
          startDate: new Date().toISOString(),
          expiresAt: new Date(Date.now() + (billingCycle === 'YEARLY' ? 365 : 30) * 86400000).toISOString(),
          autoRenew: true,
          monthlyFacturesCount: 0,
          lastPaymentDate: new Date().toISOString()
        };
        if (onSubscriptionUpdated) {
          onSubscriptionUpdated(newSub);
        }
        setSuccessMessage(`Votre abonnement a été mis à niveau vers « ${plan.name} » !`);
        setTimeout(() => {
          setIsUpgrading(false);
          setUpgradingPlanId(null);
          setSuccessMessage(null);
          onClose();
        }, 1600);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Erreur lors de la mise à niveau.');
      setIsUpgrading(false);
      setUpgradingPlanId(null);
    }
  };

  const handleChargilyCheckout = async (plan: SubscriptionPlan) => {
    setIsUpgrading(true);
    setUpgradingPlanId(plan.id);
    setErrorMessage(null);

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/chargily/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          planId: plan.id,
          billingCycle: billingCycle
        })
      });

      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.checkout_url) {
        window.location.href = data.checkout_url;
      } else {
        await handleInstantUpgrade(plan);
      }
    } catch {
      await handleInstantUpgrade(plan);
    }
  };

  const getLimitTitle = () => {
    if (limitType === 'companies') return 'Limite de dossiers comptables atteinte';
    if (limitType === 'users') return 'Limite d’utilisateurs / collaborateurs atteinte';
    if (limitType === 'factures') return 'Plafond mensuel de factures atteint';
    return 'Plafond de votre formule atteint';
  };

  const getLimitTypeLabel = () => {
    if (limitType === 'companies') return 'Dossiers Sociétés';
    if (limitType === 'users') return 'Comptes Utilisateurs';
    if (limitType === 'factures') return 'Factures / Mois';
    return 'Ressources Utilisées';
  };

  const getLimitDefaultMessage = () => {
    if (message) return message;
    if (limitType === 'companies') {
      return `Votre formule actuelle (${activePlanDisplayName}) a atteint son quota de ${currentLimit || 1} dossier(s). Passez à une formule supérieure pour créer et gérer des entreprises supplémentaires en toute liberté.`;
    }
    if (limitType === 'users') {
      return `Votre formule (${activePlanDisplayName}) a atteint son quota de ${currentLimit || 1} collaborateur(s). Débloquez le travail en équipe en augmentant votre capacité d’utilisateurs.`;
    }
    if (limitType === 'factures') {
      return `Vous avez atteint le plafond de factures mensuelles autorisées sur votre formule (${activePlanDisplayName}). Débloquez un volume supérieur ou illimité en quelques secondes.`;
    }
    return `Votre formule actuelle (${activePlanDisplayName}) ne permet pas d'effectuer cette opération. Choisissez une formule adaptée pour débloquer immédiatement vos fonctionnalités.`;
  };

  return (
    <Dialog
      open={open}
      onClose={() => !isUpgrading && onClose()}
      maxWidth="lg"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            borderRadius: { xs: 3, sm: 4 },
            bgcolor: 'background.paper',
            color: 'text.primary',
            backgroundImage: 'none',
            border: '1px solid',
            borderColor: 'divider',
            boxShadow: (theme) =>
              theme.palette.mode === 'dark'
                ? '0 24px 48px -12px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.05)'
                : '0 24px 48px -12px rgba(15, 23, 42, 0.18), 0 0 0 1px rgba(15, 23, 42, 0.05)',
            overflow: 'hidden'
          }
        }
      }}
    >
      {/* Header section with MUI Design */}
      <DialogTitle
        sx={{
          p: { xs: 2.5, sm: 3.5 },
          pb: 1.5,
          position: 'relative',
          borderBottom: '1px solid',
          borderColor: 'divider'
        }}
      >
        <IconButton
          onClick={onClose}
          disabled={isUpgrading}
          size="small"
          aria-label="Fermer"
          sx={{
            position: 'absolute',
            top: 16,
            right: 16,
            color: 'text.secondary',
            bgcolor: 'action.hover',
            '&:hover': { bgcolor: 'action.selected', color: 'text.primary' }
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>

        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, alignItems: { xs: 'flex-start', sm: 'center' } }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 3,
              bgcolor: 'warning.main',
              color: 'warning.contrastText',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 14px rgba(245, 158, 11, 0.35)',
              flexShrink: 0
            }}
          >
            <FlashOnIcon sx={{ fontSize: 28 }} />
          </Box>
          <Box sx={{ pr: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 0.5 }}>
              <Chip
                label="Quota Atteint"
                size="small"
                color="warning"
                sx={{
                  fontWeight: 800,
                  fontSize: '0.6875rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  height: 22
                }}
              />
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                Formule en cours : <strong style={{ color: 'inherit' }}>{activePlanDisplayName}</strong>
              </Typography>
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 900, letterSpacing: '-0.02em', color: 'text.primary' }}>
              {getLimitTitle()}
            </Typography>
          </Box>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 2.5, sm: 3.5 }, pt: { xs: 2.5, sm: 3 } }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* MUI Alert for limit description & visual linear quota meter */}
          <Alert
            severity="warning"
            variant="outlined"
            icon={<InfoOutlinedIcon fontSize="medium" />}
            sx={{
              borderRadius: 3,
              borderWidth: 1.5,
              bgcolor: (theme) =>
                theme.palette.mode === 'dark'
                  ? 'rgba(245, 158, 11, 0.08)'
                  : 'rgba(245, 158, 11, 0.06)',
              '& .MuiAlert-message': { width: '100%' }
            }}
          >
            <AlertTitle sx={{ fontWeight: 800, mb: 0.5, fontSize: '0.9375rem' }}>
              Plafond d'utilisation atteint
            </AlertTitle>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5, lineHeight: 1.6 }}>
              {getLimitDefaultMessage()}
            </Typography>

            {/* Quota Gauge */}
            <Box sx={{ mt: 1, p: 1.5, borderRadius: 2, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  {getLimitTypeLabel()}
                </Typography>
                <Chip
                  label="100% utilisé"
                  size="small"
                  color="warning"
                  variant="outlined"
                  sx={{ height: 18, fontSize: '0.625rem', fontWeight: 800 }}
                />
              </Box>
              <LinearProgress
                variant="determinate"
                value={100}
                color="warning"
                sx={{
                  height: 8,
                  borderRadius: 4,
                  bgcolor: 'action.hover',
                  '& .MuiLinearProgress-bar': {
                    borderRadius: 4,
                    backgroundImage: 'linear-gradient(90deg, #f59e0b 0%, #ef4444 100%)'
                  }
                }}
              />
            </Box>
          </Alert>

          {/* Feedback alerts */}
          {successMessage && (
            <Alert severity="success" sx={{ borderRadius: 2.5, fontWeight: 600 }}>
              {successMessage}
            </Alert>
          )}

          {errorMessage && (
            <Alert severity="error" sx={{ borderRadius: 2.5, fontWeight: 600 }}>
              {errorMessage}
            </Alert>
          )}

          {/* Billing Cycle Toggle using MUI ToggleButtonGroup */}
          <Paper
            elevation={0}
            sx={{
              p: 1.5,
              borderRadius: 3,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.default',
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: { xs: 'stretch', sm: 'center' },
              justifyContent: 'space-between',
              gap: 1.5
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary', px: 1 }}>
              Sélectionnez une formule pour débloquer immédiatement vos opérations :
            </Typography>

            <ToggleButtonGroup
              value={billingCycle}
              exclusive
              onChange={(_, nextVal) => {
                if (nextVal) setBillingCycle(nextVal);
              }}
              size="small"
              sx={{
                bgcolor: 'background.paper',
                borderRadius: 2.5,
                p: 0.5,
                border: '1px solid',
                borderColor: 'divider',
                alignSelf: { xs: 'center', sm: 'auto' },
                '& .MuiToggleButton-root': {
                  border: 'none',
                  borderRadius: '8px !important',
                  px: 2,
                  py: 0.75,
                  fontWeight: 800,
                  fontSize: '0.75rem',
                  textTransform: 'none',
                  color: 'text.secondary',
                  '&.Mui-selected': {
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    '&:hover': {
                      bgcolor: 'primary.dark'
                    }
                  }
                }
              }}
            >
              <ToggleButton value="MONTHLY">
                Facturation Mensuelle
              </ToggleButton>
              <ToggleButton value="YEARLY">
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <span>Facturation Annuelle</span>
                  <Chip
                    label="-17% (2 mois offerts)"
                    size="small"
                    color={billingCycle === 'YEARLY' ? 'default' : 'success'}
                    sx={{
                      height: 18,
                      fontSize: '0.625rem',
                      fontWeight: 900,
                      bgcolor: billingCycle === 'YEARLY' ? 'rgba(255,255,255,0.25)' : undefined,
                      color: billingCycle === 'YEARLY' ? '#ffffff' : undefined
                    }}
                  />
                </Box>
              </ToggleButton>
            </ToggleButtonGroup>
          </Paper>

          {/* Pricing Cards Grid using MUI Cards */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
              gap: 2.5
            }}
          >
            {higherPlans.map((plan) => {
              const isPopular = plan.isPopular || plan.id === 'pro';
              const price = billingCycle === 'YEARLY' ? plan.priceYearly : plan.priceMonthly;
              const pricePerMonth = billingCycle === 'YEARLY' ? Math.round(plan.priceYearly / 12) : plan.priceMonthly;
              const isCurrentThisPlan = plan.id === activePlanId;
              const isPlanLoading = isUpgrading && upgradingPlanId === plan.id;

              return (
                <Card
                  key={plan.id}
                  variant="outlined"
                  sx={{
                    borderRadius: 3.5,
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    transition: 'all 0.25s ease-in-out',
                    borderColor: isPopular ? 'primary.main' : 'divider',
                    borderWidth: isPopular ? 2 : 1,
                    bgcolor: (theme) =>
                      isPopular
                        ? theme.palette.mode === 'dark'
                          ? 'rgba(0, 150, 75, 0.06)'
                          : 'rgba(0, 150, 75, 0.03)'
                        : 'background.paper',
                    boxShadow: isPopular
                      ? '0 12px 28px -6px rgba(0, 150, 75, 0.18)'
                      : 'none',
                    '&:hover': {
                      borderColor: 'primary.main',
                      transform: 'translateY(-3px)',
                      boxShadow: '0 16px 32px -8px rgba(0, 0, 0, 0.15)'
                    }
                  }}
                >
                  {/* Recommended Ribbon Badge */}
                  {isPopular && (
                    <Box
                      sx={{
                        position: 'absolute',
                        top: -12,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        zIndex: 2
                      }}
                    >
                      <Chip
                        icon={<SparklesIcon sx={{ fontSize: '14px !important', color: 'inherit !important' }} />}
                        label="Recommandé"
                        size="small"
                        color="primary"
                        sx={{
                          fontWeight: 900,
                          fontSize: '0.6875rem',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          height: 24,
                          boxShadow: '0 4px 10px rgba(0, 150, 75, 0.35)'
                        }}
                      />
                    </Box>
                  )}

                  <CardContent sx={{ p: 3, pt: isPopular ? 3.5 : 3 }}>
                    {/* Header: Name & Badge */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                      <Typography variant="h6" sx={{ fontWeight: 900, color: 'text.primary' }}>
                        {plan.name}
                      </Typography>
                      {plan.badge && !isPopular && (
                        <Chip
                          label={plan.badge}
                          size="small"
                          variant="outlined"
                          sx={{ fontWeight: 800, fontSize: '0.625rem', height: 20 }}
                        />
                      )}
                    </Box>

                    <Typography
                      variant="body2"
                      sx={{
                        color: 'text.secondary',
                        mb: 2.5,
                        fontSize: '0.8125rem',
                        minHeight: 38,
                        lineHeight: 1.4
                      }}
                    >
                      {plan.description}
                    </Typography>

                    {/* Price Block */}
                    <Paper
                      elevation={0}
                      sx={{
                        p: 2,
                        mb: 2.5,
                        borderRadius: 2.5,
                        bgcolor: 'background.default',
                        border: '1px solid',
                        borderColor: 'divider'
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5 }}>
                        <Typography variant="h4" sx={{ fontWeight: 900, color: 'text.primary', letterSpacing: '-0.02em' }}>
                          {price.toLocaleString('fr-DZ')}
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                          {plan.currency || 'DZD'} / {billingCycle === 'YEARLY' ? 'an' : 'mois'}
                        </Typography>
                      </Box>
                      {billingCycle === 'YEARLY' && (
                        <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 700, display: 'block', mt: 0.25 }}>
                          Soit env. {pricePerMonth.toLocaleString('fr-DZ')} DZD / mois
                        </Typography>
                      )}
                    </Paper>

                    {/* Features & Quotas List */}
                    <List disablePadding sx={{ '& .MuiListItem-root': { px: 0, py: 0.6 } }}>
                      <ListItem>
                        <ListItemIcon sx={{ minWidth: 28, color: 'primary.main' }}>
                          <BusinessIcon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.8125rem' }}>
                              {plan.maxCompanies === -1 ? 'Dossiers / Sociétés illimités' : `Jusqu'à ${plan.maxCompanies} dossiers/sociétés`}
                            </Typography>
                          }
                        />
                      </ListItem>

                      <ListItem>
                        <ListItemIcon sx={{ minWidth: 28, color: 'primary.main' }}>
                          <ReceiptLongIcon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.8125rem' }}>
                              {plan.maxFacturesPerMonth === -1 ? 'Factures illimitées' : `${plan.maxFacturesPerMonth} factures / mois`}
                            </Typography>
                          }
                        />
                      </ListItem>

                      <ListItem>
                        <ListItemIcon sx={{ minWidth: 28, color: 'primary.main' }}>
                          <GroupIcon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.8125rem' }}>
                              {plan.maxUsers === -1 ? 'Collaborateurs illimités' : `${plan.maxUsers} utilisateurs/collaborateurs`}
                            </Typography>
                          }
                        />
                      </ListItem>

                      <ListItem>
                        <ListItemIcon sx={{ minWidth: 28, color: 'success.main' }}>
                          <DescriptionIcon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.75rem', fontWeight: 600 }}>
                              Bilan SCF, TCR & G50 complets
                            </Typography>
                          }
                        />
                      </ListItem>

                      <ListItem>
                        <ListItemIcon sx={{ minWidth: 28, color: 'success.main' }}>
                          <CheckCircleIcon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.75rem', fontWeight: 600 }}>
                              Export FEC, DGI & Support Prioritaire
                            </Typography>
                          }
                        />
                      </ListItem>
                    </List>
                  </CardContent>

                  {/* Actions */}
                  <CardActions sx={{ p: 2.5, pt: 0, flexDirection: 'column', gap: 1 }}>
                    <Button
                      fullWidth
                      variant={isPopular ? 'contained' : 'outlined'}
                      color={isPopular ? 'primary' : 'inherit'}
                      size="large"
                      disabled={isUpgrading || isCurrentThisPlan}
                      onClick={() => handleInstantUpgrade(plan)}
                      endIcon={!isPlanLoading && !isCurrentThisPlan ? <ArrowForwardIcon /> : undefined}
                      sx={{
                        borderRadius: 2.5,
                        py: 1.2,
                        fontWeight: 800,
                        textTransform: 'none',
                        fontSize: '0.875rem',
                        boxShadow: isPopular ? '0 6px 16px rgba(0, 150, 75, 0.25)' : 'none'
                      }}
                    >
                      {isPlanLoading ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <CircularProgress size={18} color="inherit" />
                          <span>Mise à niveau...</span>
                        </Box>
                      ) : isCurrentThisPlan ? (
                        'Formule Actuelle'
                      ) : (
                        `Passer au forfait ${plan.name.split(' ')[0]}`
                      )}
                    </Button>

                    {saasSettings?.chargilyEnabled && (
                      <Button
                        fullWidth
                        variant="text"
                        size="small"
                        color="inherit"
                        disabled={isUpgrading || isCurrentThisPlan}
                        onClick={() => handleChargilyCheckout(plan)}
                        startIcon={<CreditCardIcon sx={{ color: 'warning.main', fontSize: 18 }} />}
                        sx={{
                          borderRadius: 2,
                          py: 0.75,
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          textTransform: 'none',
                          color: 'text.secondary'
                        }}
                      >
                        Payer en ligne par Edahabia / CIB
                      </Button>
                    )}
                  </CardActions>
                </Card>
              );
            })}
          </Box>

          {/* Bank transfer toggle information */}
          <Box>
            <Button
              variant="text"
              color="inherit"
              size="small"
              onClick={() => setShowManualPayment(!showManualPayment)}
              startIcon={<AccountBalanceIcon fontSize="small" />}
              endIcon={showManualPayment ? <ExpandLessIcon /> : <ExpandMoreIcon />}
              sx={{ textTransform: 'none', fontWeight: 700, color: 'text.secondary' }}
            >
              Paiement hors-ligne par virement CCP / BaridiMob
            </Button>

            <Collapse in={showManualPayment}>
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  mt: 1,
                  borderRadius: 2.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: 'background.default'
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1, color: 'text.primary' }}>
                  Instructions de règlement CCP / BaridiMob :
                </Typography>
                <Paper
                  elevation={0}
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: 'background.paper',
                    border: '1px solid',
                    borderColor: 'divider',
                    fontFamily: 'monospace',
                    fontSize: '0.8125rem',
                    whiteSpace: 'pre-line',
                    color: 'text.secondary',
                    mb: 1
                  }}
                >
                  {saasSettings?.paymentInstructions || DEFAULT_SAAS_SETTINGS.paymentInstructions}
                </Paper>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  Une fois votre transfert effectué, vous pouvez activer votre forfait directement via l'un des boutons ci-dessus ou contacter votre administrateur.
                </Typography>
              </Paper>
            </Collapse>
          </Box>
        </Box>
      </DialogContent>

      <Divider />

      <DialogActions sx={{ p: 2.5, px: 3.5, justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        {onNavigateToFullPlans ? (
          <Button
            variant="text"
            color="primary"
            onClick={() => {
              onClose();
              onNavigateToFullPlans();
            }}
            sx={{ textTransform: 'none', fontWeight: 800, fontSize: '0.8125rem' }}
          >
            Consulter le comparatif détaillé de toutes les options →
          </Button>
        ) : (
          <Box />
        )}

        <Button
          variant="outlined"
          color="inherit"
          onClick={onClose}
          disabled={isUpgrading}
          sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, px: 3 }}
        >
          Fermer
        </Button>
      </DialogActions>
    </Dialog>
  );
}
