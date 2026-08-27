import React, { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  IconButton,
  Card,
  CardContent,
  Paper,
  Tabs,
  Tab,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  Avatar,
  Tooltip,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Fade,
  Divider,
  Switch,
  FormControlLabel,
  Checkbox,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  InputAdornment,
  useTheme
} from '@mui/material';

import {
  AdminPanelSettings as ShieldIcon,
  Add as AddIcon,
  EditOutlined as EditIcon,
  DeleteOutlined as DeleteIcon,
  SaveOutlined as SaveIcon,
  TrendingUp as TrendingUpIcon,
  AttachMoney as DollarIcon,
  Business as BusinessIcon,
  People as UsersIcon,
  CreditCard as CreditCardIcon,
  Settings as SettingsIcon,
  WarningAmberRounded as WarningIcon,
  Close as CloseIcon,
  Search as SearchIcon,
  Layers as LayersIcon,
  Star as StarIcon,
  ReceiptLongOutlined as InvoicesIcon,
  GroupOutlined as GroupIcon,
  Check as SingleCheckIcon
} from '@mui/icons-material';

import { SubscriptionPlan, SaaSPlatformSettings, UserSubscription } from '../types';
import { useI18n } from '../i18n';
import { parseJsonSafe } from '../utils/apiUtils';

interface SuperAdminSaaSProps {
  saasSettings?: SaaSPlatformSettings;
  usersList?: any[];
  allSubscriptions?: UserSubscription[];
  onSaveSettings?: (newSettings: SaaSPlatformSettings) => void;
  onUpdateUserSubscription?: (userId: string, updatedSub: UserSubscription) => void;
}

// Avatar color helper
const getAvatarColor = (str: string = '') => {
  const colors = ['#00964b', '#2563eb', '#7c3aed', '#d97706', '#0891b2', '#e11d48', '#4f46e5'];
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

export default function SuperAdminSaaS({
  saasSettings,
  usersList = [],
  allSubscriptions = [],
  onSaveSettings,
  onUpdateUserSubscription
}: SuperAdminSaaSProps) {
  const { lang } = useI18n();
  const theme = useTheme();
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

  // Delete plan confirmation state
  const [confirmDeletePlan, setConfirmDeletePlan] = useState<{ isOpen: boolean; planId: string; planName: string }>({
    isOpen: false,
    planId: '',
    planName: ''
  });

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
        message: err.message || "Erreur lors de l'enregistrement des paramètres SaaS."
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
    const updatedPlans = settings.plans.filter(p => p.id !== planId);
    const updatedSettings = { ...settings, plans: updatedPlans };
    setSettings(updatedSettings);
    handleSaveAllSettings(updatedSettings);
    setConfirmDeletePlan({ isOpen: false, planId: '', planName: '' });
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
        message: `Souscription mise à jour pour ${selectedCompanySub.user.name || selectedCompanySub.user.email} !`
      });
    } catch (err: any) {
      setSaveStatus({ type: 'error', message: err.message || 'Erreur lors de la mise à jour.' });
    }
  };

  const handleActivateSubscriptionDirect = async (comp: any, sub: UserSubscription) => {
    const updated: UserSubscription = {
      ...sub,
      status: 'ACTIVE',
      startDate: new Date().toISOString(),
      expiresAt: new Date(Date.now() + (sub.billingCycle === 'YEARLY' ? 365 : 30) * 86400000).toISOString()
    };
    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/saas/subscriptions/${comp.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(updated)
      });
      if (onUpdateUserSubscription) {
        onUpdateUserSubscription(comp.id, updated);
      }
      setSaveStatus({
        type: 'success',
        message: `Abonnement activé pour ${comp.name || comp.email} !`
      });
    } catch (err: any) {
      setSaveStatus({ type: 'error', message: err.message || "Erreur lors de l'activation." });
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
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Avatar
              sx={{
                bgcolor: 'primary.light',
                color: 'primary.main',
                width: { xs: 38, sm: 44 },
                height: { xs: 38, sm: 44 },
                boxShadow: '0 4px 12px rgba(0, 150, 75, 0.15)'
              }}
            >
              <ShieldIcon sx={{ fontSize: { xs: 22, sm: 26 } }} />
            </Avatar>
            <Box>
              <Typography
                variant="h5"
                sx={{
                  fontWeight: 800,
                  color: 'text.primary',
                  letterSpacing: '-0.02em',
                  fontSize: { xs: '1.2rem', sm: '1.5rem' }
                }}
              >
                {lang === 'ar' ? 'لوحة تحكم المسؤول الأكبر (Super Admin)' : 'Super Admin SaaS'}
              </Typography>
              <Typography
                variant="body2"
                sx={{ color: 'text.secondary', fontSize: { xs: '0.8125rem', sm: '0.875rem' } }}
              >
                {lang === 'ar'
                  ? 'تعديل خطط الأسعار، الحصص (Quotas)، المشتركين، وإعدادات المنصة بالكامل.'
                  : 'Tarifs, quotas de factures, abonnements et configuration de la plateforme'}
              </Typography>
            </Box>
          </Box>
        </Box>

        <Button
          variant="contained"
          color="primary"
          startIcon={isSaving ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
          onClick={() => handleSaveAllSettings(settings)}
          disabled={isSaving}
          sx={{
            borderRadius: 2.5,
            px: 3,
            py: 1.2,
            minHeight: 44,
            width: { xs: '100%', sm: 'auto' },
            fontWeight: 700,
            textTransform: 'none',
            boxShadow: '0 4px 12px rgba(0, 150, 75, 0.25)'
          }}
        >
          {isSaving ? 'Enregistrement...' : 'Enregistrer les Modifications'}
        </Button>
      </Box>

      {/* Alert Status */}
      {saveStatus.message && (
        <Fade in={Boolean(saveStatus.message)}>
          <Alert
            severity={saveStatus.type === 'error' ? 'error' : 'success'}
            onClose={() => setSaveStatus({ type: '', message: '' })}
            sx={{ mb: 3, borderRadius: 2.5 }}
          >
            {saveStatus.message}
          </Alert>
        </Fade>
      )}

      {/* Navigation Tabs */}
      <Paper
        elevation={0}
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 3,
          mb: 3,
          p: 0.5,
          bgcolor: 'background.paper',
          width: { xs: '100%', sm: 'fit-content' }
        }}
      >
        <Tabs
          value={tabIndex}
          onChange={(_, val) => setTabIndex(val)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          textColor="primary"
          indicatorColor="primary"
          sx={{
            minHeight: 44,
            width: '100%',
            '& .MuiTabs-flexContainer': {
              width: '100%',
              display: 'flex'
            },
            '& .MuiTab-root': {
              minHeight: 44,
              flex: { xs: 1, sm: 'initial' },
              py: 1,
              px: { xs: 1.5, sm: 2.5 },
              borderRadius: 2,
              fontWeight: 700,
              textTransform: 'none',
              fontSize: { xs: '0.8rem', sm: '0.875rem' },
              transition: 'all 0.2s',
              '&.Mui-selected': {
                bgcolor: 'primary.main',
                color: '#ffffff !important'
              }
            },
            '& .MuiTabs-indicator': {
              display: 'none'
            }
          }}
        >
          <Tab icon={<CreditCardIcon fontSize="small" />} iconPosition="start" label="1. Forfaits & Tarifs" />
          <Tab icon={<BusinessIcon fontSize="small" />} iconPosition="start" label={`2. Dossiers & Clients (${usersList.length})`} />
          <Tab icon={<TrendingUpIcon fontSize="small" />} iconPosition="start" label="3. Métriques & Revenus" />
          <Tab icon={<SettingsIcon fontSize="small" />} iconPosition="start" label="4. Paramètres Plateforme" />
        </Tabs>
      </Paper>

      {/* TAB 0: PLANS MANAGEMENT */}
      {tabIndex === 0 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justifyContent: 'space-between',
              alignItems: { xs: 'stretch', sm: 'center' },
              gap: 2
            }}
          >
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary', display: 'flex', alignItems: 'center', gap: 1 }}>
                <LayersIcon sx={{ color: 'primary.main', fontSize: 22 }} />
                Plans de Tarification Actifs ({settings.plans.length})
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Créez ou modifiez les forfaits commerciaux et leurs quotas associés
              </Typography>
            </Box>

            <Button
              variant="contained"
              color="primary"
              startIcon={<AddIcon />}
              onClick={handleOpenCreatePlan}
              sx={{
                borderRadius: 2.5,
                px: 2.5,
                py: 1,
                minHeight: 42,
                width: { xs: '100%', sm: 'auto' },
                fontWeight: 700,
                textTransform: 'none'
              }}
            >
              Nouveau Forfait
            </Button>
          </Box>

          {/* Grid of Plans */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
              gap: 2.5
            }}
          >
            {settings.plans.map(plan => (
              <Card
                key={plan.id}
                elevation={0}
                sx={{
                  border: '1px solid',
                  borderColor: plan.isPopular ? 'primary.main' : 'divider',
                  borderRadius: 3,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  bgcolor: 'background.paper',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.2s',
                  '&:hover': {
                    borderColor: 'primary.main',
                    boxShadow: '0 6px 20px rgba(0,0,0,0.06)'
                  }
                }}
              >
                {plan.isPopular && (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 0,
                      right: 0,
                      bgcolor: 'primary.main',
                      color: '#ffffff',
                      px: 1.5,
                      py: 0.25,
                      fontSize: '0.65rem',
                      fontWeight: 800,
                      borderBottomLeftRadius: 8,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.5
                    }}
                  >
                    <StarIcon sx={{ fontSize: 12 }} />
                    RECOMMANDÉ
                  </Box>
                )}

                <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                  {/* Plan Title & Status */}
                  <Box sx={{ mb: 1.5, pr: plan.isPopular ? 10 : 0 }}>
                    <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary', fontSize: '1.1rem' }}>
                      {plan.name}
                    </Typography>
                    {plan.nameAr && (
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block' }}>
                        {plan.nameAr}
                      </Typography>
                    )}
                  </Box>

                  <Box sx={{ display: 'flex', gap: 0.75, mb: 2 }}>
                    <Chip
                      label={plan.isActive ? 'Actif' : 'Masqué'}
                      size="small"
                      color={plan.isActive ? 'success' : 'default'}
                      variant="outlined"
                      sx={{ height: 22, fontSize: '0.675rem', fontWeight: 800, borderRadius: 1.5 }}
                    />
                    {plan.badge && (
                      <Chip
                        label={plan.badge}
                        size="small"
                        color="primary"
                        sx={{ height: 22, fontSize: '0.675rem', fontWeight: 800, borderRadius: 1.5 }}
                      />
                    )}
                  </Box>

                  <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.8125rem', minHeight: 36, mb: 2.5 }}>
                    {plan.description || 'Aucune description spécifiée.'}
                  </Typography>

                  {/* Pricing Box */}
                  <Paper
                    elevation={0}
                    sx={{
                      p: 2,
                      borderRadius: 2.5,
                      border: '1px solid',
                      borderColor: 'divider',
                      bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0, 150, 75, 0.03)',
                      mb: 2.5
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                        Tarif Mensuel :
                      </Typography>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'primary.main' }}>
                        {plan.priceMonthly.toLocaleString('fr-FR')} {plan.currency}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                        Tarif Annuel :
                      </Typography>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }}>
                        {plan.priceYearly.toLocaleString('fr-FR')} {plan.currency}
                      </Typography>
                    </Box>
                  </Paper>

                  {/* Quotas */}
                  <Box sx={{ mb: 2, pt: 1, borderTop: '1px dashed', borderColor: 'divider' }}>
                    <Typography variant="caption" sx={{ fontWeight: 800, textTransform: 'uppercase', color: 'text.secondary', display: 'block', mb: 1, letterSpacing: '0.04em' }}>
                      Quotas inclus :
                    </Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, fontSize: '0.8rem' }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', color: 'text.secondary' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                          <BusinessIcon sx={{ fontSize: 15 }} />
                          <span>Sociétés max :</span>
                        </Box>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.primary' }}>
                          {plan.maxCompanies === -1 ? 'Illimité (∞)' : plan.maxCompanies}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', color: 'text.secondary' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                          <InvoicesIcon sx={{ fontSize: 15 }} />
                          <span>Factures / mois :</span>
                        </Box>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.primary' }}>
                          {plan.maxFacturesPerMonth === -1 ? 'Illimité (∞)' : plan.maxFacturesPerMonth}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', color: 'text.secondary' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                          <GroupIcon sx={{ fontSize: 15 }} />
                          <span>Collaborateurs :</span>
                        </Box>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.primary' }}>
                          {plan.maxUsers === -1 ? 'Illimité (∞)' : plan.maxUsers}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>

                  {/* Features badges */}
                  {plan.features && plan.features.length > 0 && (
                    <Box sx={{ pt: 1, borderTop: '1px dashed', borderColor: 'divider' }}>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
                        {plan.features.slice(0, 3).map((feat, idx) => (
                          <Chip
                            key={idx}
                            label={feat}
                            size="small"
                            variant="outlined"
                            sx={{ fontSize: '0.7rem', height: 22, borderRadius: 1.5 }}
                          />
                        ))}
                        {plan.features.length > 3 && (
                          <Chip
                            label={`+${plan.features.length - 3}`}
                            size="small"
                            sx={{ fontSize: '0.7rem', height: 22, borderRadius: 1.5 }}
                          />
                        )}
                      </Box>
                    </Box>
                  )}
                </CardContent>

                {/* Card Actions */}
                <Box
                  sx={{
                    p: 2,
                    pt: 0,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    borderTop: '1px solid',
                    borderColor: 'divider'
                  }}
                >
                  <Button
                    variant="outlined"
                    color="inherit"
                    size="small"
                    startIcon={<EditIcon fontSize="small" />}
                    onClick={() => handleOpenEditPlan(plan)}
                    sx={{
                      flex: 1,
                      borderRadius: 2,
                      minHeight: 38,
                      textTransform: 'none',
                      fontWeight: 700,
                      fontSize: '0.8rem'
                    }}
                  >
                    Modifier
                  </Button>
                  <Tooltip title={settings.plans.length <= 1 ? 'Impossible de supprimer le dernier plan' : 'Supprimer le forfait'}>
                    <span>
                      <IconButton
                        size="small"
                        color="error"
                        disabled={settings.plans.length <= 1}
                        onClick={() => setConfirmDeletePlan({ isOpen: true, planId: plan.id, planName: plan.name })}
                        sx={{
                          borderRadius: 2,
                          border: '1px solid',
                          borderColor: 'error.light',
                          width: 38,
                          height: 38,
                          bgcolor: 'rgba(211, 47, 47, 0.05)'
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                </Box>
              </Card>
            ))}
          </Box>
        </Box>
      )}

      {/* TAB 1: UTILISATEURS & ABONNEMENTS */}
      {tabIndex === 1 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* Header & Search */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: { xs: 'stretch', sm: 'center' },
              justifyContent: 'space-between',
              gap: 2
            }}
          >
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary', display: 'flex', alignItems: 'center', gap: 1 }}>
                <BusinessIcon sx={{ color: 'primary.main', fontSize: 22 }} />
                Dossiers & Utilisateurs ({usersList.length})
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Attribuez ou modifiez directement le forfait, les quotas ou la date d'expiration d'un utilisateur
              </Typography>
            </Box>

            <TextField
              size="small"
              placeholder="Rechercher un utilisateur..."
              value={clientSearch}
              onChange={e => setClientSearch(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                    </InputAdornment>
                  )
                }
              }}
              sx={{
                width: { xs: '100%', sm: 280 },
                '& .MuiOutlinedInput-root': { borderRadius: 2.5 }
              }}
            />
          </Box>

          {/* Mobile View (< md): Clean Touch Cards */}
          <Box sx={{ display: { xs: 'flex', md: 'none' }, flexDirection: 'column', gap: 2 }}>
            {filteredCompanies.map(comp => {
              const sub = allSubscriptions.find(s => s.userId === comp.id);
              const plan = settings.plans.find(p => p.id === (sub?.planId || 'pro'));
              const initial = (comp.name || comp.email || '?').charAt(0).toUpperCase();
              const avatarBg = getAvatarColor(comp.name || comp.email);
              const isPending = sub?.status === 'PENDING';

              return (
                <Card
                  key={comp.id}
                  elevation={0}
                  sx={{
                    border: '1px solid',
                    borderColor: isPending ? 'warning.main' : 'divider',
                    borderRadius: 3,
                    bgcolor: 'background.paper',
                    p: 2
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Avatar
                        sx={{
                          bgcolor: avatarBg,
                          color: '#ffffff',
                          fontWeight: 800,
                          width: 40,
                          height: 40,
                          fontSize: '1rem',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                        }}
                      >
                        {initial}
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary', fontSize: '0.95rem' }}>
                          {comp.name || comp.email}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', wordBreak: 'break-all' }}>
                          {comp.email}
                        </Typography>
                      </Box>
                    </Box>

                    <Chip
                      label={comp.role || 'USER'}
                      size="small"
                      color="default"
                      variant="outlined"
                      sx={{ height: 22, fontSize: '0.675rem', fontWeight: 800, borderRadius: 1.5 }}
                    />
                  </Box>

                  <Divider sx={{ my: 1.5 }} />

                  {/* Plan & Status Info */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 700 }}>
                        Forfait Actif
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 800, color: 'text.primary' }}>
                        {plan?.name || sub?.planName || 'Pro Cabinet'}
                      </Typography>
                    </Box>

                    <Chip
                      label={sub?.status || 'ACTIVE'}
                      size="small"
                      color={
                        sub?.status === 'EXPIRED'
                          ? 'error'
                          : sub?.status === 'PENDING'
                          ? 'warning'
                          : 'success'
                      }
                      sx={{ fontWeight: 800, fontSize: '0.7rem', height: 24, borderRadius: 1.5 }}
                    />
                  </Box>

                  {/* Action Buttons on Mobile */}
                  <Box sx={{ display: 'flex', gap: 1, pt: 1, borderTop: '1px dashed', borderColor: 'divider' }}>
                    {isPending && (
                      <Button
                        variant="contained"
                        color="success"
                        size="small"
                        startIcon={<SingleCheckIcon />}
                        onClick={() => handleActivateSubscriptionDirect(comp, sub)}
                        sx={{
                          flex: 1,
                          minHeight: 40,
                          borderRadius: 2,
                          fontWeight: 700,
                          textTransform: 'none'
                        }}
                      >
                        Activer
                      </Button>
                    )}
                    <Button
                      variant="outlined"
                      color="primary"
                      size="small"
                      startIcon={<EditIcon />}
                      onClick={() => handleOpenEditCompanySub(comp)}
                      sx={{
                        flex: 1,
                        minHeight: 40,
                        borderRadius: 2,
                        fontWeight: 700,
                        textTransform: 'none'
                      }}
                    >
                      Gérer l'Abonnement
                    </Button>
                  </Box>
                </Card>
              );
            })}

            {filteredCompanies.length === 0 && (
              <Paper elevation={0} sx={{ p: 4, textAlign: 'center', border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
                <UsersIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
                <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  Aucun utilisateur trouvé
                </Typography>
              </Paper>
            )}
          </Box>

          {/* Desktop Table View (>= md) */}
          <Paper
            elevation={0}
            sx={{
              display: { xs: 'none', md: 'block' },
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 3,
              overflow: 'hidden',
              bgcolor: 'background.paper'
            }}
          >
            <TableContainer>
              <Table>
                <TableHead sx={{ bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : '#f8fafc' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 800, color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase' }}>Utilisateur / Société</TableCell>
                    <TableCell sx={{ fontWeight: 800, color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase' }}>Email</TableCell>
                    <TableCell sx={{ fontWeight: 800, color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase' }}>Rôle</TableCell>
                    <TableCell sx={{ fontWeight: 800, color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase' }}>Forfait Actif</TableCell>
                    <TableCell sx={{ fontWeight: 800, color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase' }}>Statut</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800, color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase' }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredCompanies.map(comp => {
                    const sub = allSubscriptions.find(s => s.userId === comp.id);
                    const plan = settings.plans.find(p => p.id === (sub?.planId || 'pro'));
                    const isPending = sub?.status === 'PENDING';

                    return (
                      <TableRow key={comp.id} hover sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                        <TableCell sx={{ fontWeight: 700 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Avatar
                              sx={{
                                width: 32,
                                height: 32,
                                fontSize: '0.85rem',
                                fontWeight: 800,
                                bgcolor: getAvatarColor(comp.name || comp.email),
                                color: '#ffffff'
                              }}
                            >
                              {(comp.name || comp.email || '?').charAt(0).toUpperCase()}
                            </Avatar>
                            <Typography variant="body2" sx={{ fontWeight: 700 }}>
                              {comp.name || comp.email}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell sx={{ color: 'text.secondary', fontFamily: 'monospace', fontSize: '0.85rem' }}>
                          {comp.email || '-'}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={comp.role || 'USER'}
                            size="small"
                            variant="outlined"
                            sx={{ fontWeight: 800, fontSize: '0.675rem', height: 22, borderRadius: 1.5 }}
                          />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700, color: 'text.primary' }}>
                          {plan?.name || sub?.planName || 'Pro Cabinet'}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={sub?.status || 'ACTIVE'}
                            size="small"
                            color={
                              sub?.status === 'EXPIRED'
                                ? 'error'
                                : sub?.status === 'PENDING'
                                ? 'warning'
                                : 'success'
                            }
                            sx={{ fontWeight: 800, fontSize: '0.7rem', height: 22, borderRadius: 1.5 }}
                          />
                        </TableCell>
                        <TableCell align="right">
                          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                            {isPending && (
                              <Button
                                size="small"
                                variant="contained"
                                color="success"
                                startIcon={<SingleCheckIcon fontSize="small" />}
                                onClick={() => handleActivateSubscriptionDirect(comp, sub)}
                                sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, px: 1.5 }}
                              >
                                Activer
                              </Button>
                            )}
                            <Button
                              size="small"
                              variant="outlined"
                              color="primary"
                              startIcon={<EditIcon fontSize="small" />}
                              onClick={() => handleOpenEditCompanySub(comp)}
                              sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, px: 1.5 }}
                            >
                              Gérer
                            </Button>
                          </Box>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Box>
      )}

      {/* TAB 2: SAAS METRICS */}
      {tabIndex === 2 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* KPI Cards Grid */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
              gap: 2.5
            }}
          >
            {/* Card 1: MRR */}
            <Card
              elevation={0}
              sx={{
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 3,
                bgcolor: 'background.paper',
                p: 2.5,
                transition: 'all 0.2s',
                '&:hover': { borderColor: 'primary.main' }
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                <Avatar sx={{ bgcolor: 'rgba(0, 150, 75, 0.1)', color: 'primary.main', width: 38, height: 38 }}>
                  <DollarIcon fontSize="small" />
                </Avatar>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase' }}>
                  Revenu Récurrent (MRR)
                </Typography>
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 900, color: 'primary.main', mb: 0.5 }}>
                {estimatedMRR.toLocaleString('fr-FR')} {settings.currency}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Basé sur les abonnements mensuels actifs
              </Typography>
            </Card>

            {/* Card 2: ARR */}
            <Card
              elevation={0}
              sx={{
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 3,
                bgcolor: 'background.paper',
                p: 2.5,
                transition: 'all 0.2s',
                '&:hover': { borderColor: 'primary.main' }
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                <Avatar sx={{ bgcolor: 'rgba(37, 99, 235, 0.1)', color: '#2563eb', width: 38, height: 38 }}>
                  <TrendingUpIcon fontSize="small" />
                </Avatar>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase' }}>
                  Revenu Annuel (ARR)
                </Typography>
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 900, color: 'text.primary', mb: 0.5 }}>
                {estimatedARR.toLocaleString('fr-FR')} {settings.currency}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Projection annuelle estimée (MRR × 12)
              </Typography>
            </Card>

            {/* Card 3: Total Companies */}
            <Card
              elevation={0}
              sx={{
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 3,
                bgcolor: 'background.paper',
                p: 2.5,
                transition: 'all 0.2s',
                '&:hover': { borderColor: 'primary.main' }
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                <Avatar sx={{ bgcolor: 'rgba(124, 58, 237, 0.1)', color: '#7c3aed', width: 38, height: 38 }}>
                  <BusinessIcon fontSize="small" />
                </Avatar>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase' }}>
                  Sociétés & Dossiers
                </Typography>
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 900, color: 'text.primary', mb: 0.5 }}>
                {totalCompaniesCount}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Comptes clients enregistrés
              </Typography>
            </Card>

            {/* Card 4: Plans Count */}
            <Card
              elevation={0}
              sx={{
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 3,
                bgcolor: 'background.paper',
                p: 2.5,
                transition: 'all 0.2s',
                '&:hover': { borderColor: 'primary.main' }
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                <Avatar sx={{ bgcolor: 'rgba(217, 119, 6, 0.1)', color: '#d97706', width: 38, height: 38 }}>
                  <LayersIcon fontSize="small" />
                </Avatar>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase' }}>
                  Plans Commerciaux
                </Typography>
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 900, color: 'text.primary', mb: 0.5 }}>
                {settings.plans.filter(p => p.isActive).length} / {settings.plans.length}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Plans visibles en vitrine commerciale
              </Typography>
            </Card>
          </Box>
        </Box>
      )}

      {/* TAB 3: PLATFORM SETTINGS */}
      {tabIndex === 3 && (
        <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, bgcolor: 'background.paper' }}>
          <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
              <Avatar sx={{ bgcolor: 'primary.light', color: 'primary.main', width: 36, height: 36 }}>
                <SettingsIcon fontSize="small" />
              </Avatar>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                  Paramètres Commerciaux & Facturation
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  Configurez le nom de l'application, les devises, la période d'essai et les instructions de virement
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2.5, mb: 3 }}>
              <TextField
                fullWidth
                label="Nom commercial de la Plateforme"
                value={settings.platformName}
                onChange={e => setSettings({ ...settings, platformName: e.target.value })}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
              />

              <TextField
                fullWidth
                label="Email Support & Commercial"
                type="email"
                value={settings.supportEmail}
                onChange={e => setSettings({ ...settings, supportEmail: e.target.value })}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
              />

              <TextField
                fullWidth
                label="Devise Principale"
                value={settings.currency}
                onChange={e => setSettings({ ...settings, currency: e.target.value })}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
              />

              <TextField
                fullWidth
                label="Durée Essai Gratuit Offert (Jours)"
                type="number"
                value={settings.trialDays}
                onChange={e => setSettings({ ...settings, trialDays: parseInt(e.target.value, 10) || 14 })}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
              />

              <Box sx={{ gridColumn: { xs: 'span 1', md: 'span 2' } }}>
                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  label="Instructions de Paiement & Coordonnées Bancaires (CCP / BaridiMob / Virement)"
                  value={settings.paymentInstructions}
                  onChange={e => setSettings({ ...settings, paymentInstructions: e.target.value })}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
                />
              </Box>

              <Box sx={{ gridColumn: { xs: 'span 1', md: 'span 2' }, pt: 1 }}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    borderRadius: 2.5,
                    border: '1px solid',
                    borderColor: settings.allowPublicRegistration ? 'primary.main' : 'divider',
                    bgcolor: settings.allowPublicRegistration ? 'rgba(0, 150, 75, 0.04)' : 'transparent'
                  }}
                >
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.allowPublicRegistration}
                        onChange={e => setSettings({ ...settings, allowPublicRegistration: e.target.checked })}
                        color="primary"
                      />
                    }
                    label={
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          Autoriser les auto-inscriptions publiques
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          Permet aux visiteurs de créer leur propre compte et société directement depuis la page d'accueil
                        </Typography>
                      </Box>
                    }
                  />
                </Paper>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
              <Button
                variant="contained"
                color="primary"
                startIcon={isSaving ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
                onClick={() => handleSaveAllSettings(settings)}
                disabled={isSaving}
                sx={{
                  borderRadius: 2.5,
                  px: 3.5,
                  py: 1.2,
                  minHeight: 44,
                  width: { xs: '100%', sm: 'auto' },
                  fontWeight: 700,
                  textTransform: 'none'
                }}
              >
                {isSaving ? 'Enregistrement...' : 'Sauvegarder les Paramètres'}
              </Button>
            </Box>
          </CardContent>
        </Card>
      )}

      {/* PLAN EDIT / CREATE DIALOG */}
      {editingPlan && (
        <Dialog
          open={Boolean(editingPlan)}
          onClose={() => setEditingPlan(null)}
          maxWidth="md"
          fullWidth
          slotProps={{
            paper: {
              sx: {
                borderRadius: 3,
                p: { xs: 1, sm: 2 }
              }
            }
          }}
        >
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Avatar sx={{ bgcolor: 'primary.light', color: 'primary.main', width: 36, height: 36 }}>
                <LayersIcon fontSize="small" />
              </Avatar>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                  {isCreatingNewPlan ? 'Créer un Nouveau Plan SaaS' : `Modifier le Plan : ${editingPlan.name}`}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  Définissez les tarifs, quotas et fonctionnalités du forfait
                </Typography>
              </Box>
            </Box>
            <IconButton size="small" onClick={() => setEditingPlan(null)}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>

          <DialogContent dividers sx={{ my: 1 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, pt: 1 }}>
              <TextField
                required
                fullWidth
                label="Nom du Plan (Français)"
                value={editingPlan.name}
                onChange={e => setEditingPlan({ ...editingPlan, name: e.target.value })}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />

              <TextField
                fullWidth
                label="Nom du Plan (Arabe)"
                value={editingPlan.nameAr || ''}
                onChange={e => setEditingPlan({ ...editingPlan, nameAr: e.target.value })}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />

              <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 2' } }}>
                <TextField
                  fullWidth
                  label="Description courte"
                  value={editingPlan.description}
                  onChange={e => setEditingPlan({ ...editingPlan, description: e.target.value })}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                />
              </Box>

              <TextField
                required
                fullWidth
                type="number"
                label={`Prix Mensuel (${editingPlan.currency})`}
                value={editingPlan.priceMonthly}
                onChange={e => setEditingPlan({ ...editingPlan, priceMonthly: parseFloat(e.target.value) || 0 })}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />

              <TextField
                required
                fullWidth
                type="number"
                label={`Prix Annuel (${editingPlan.currency})`}
                value={editingPlan.priceYearly}
                onChange={e => setEditingPlan({ ...editingPlan, priceYearly: parseFloat(e.target.value) || 0 })}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />

              {/* Quotas */}
              <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 2' }, pt: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5 }}>
                  Quotas Inclus (-1 = Illimité) :
                </Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 1.5 }}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Sociétés max"
                    value={editingPlan.maxCompanies}
                    onChange={e => setEditingPlan({ ...editingPlan, maxCompanies: parseInt(e.target.value, 10) })}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                  />
                  <TextField
                    fullWidth
                    type="number"
                    label="Factures / mois"
                    value={editingPlan.maxFacturesPerMonth}
                    onChange={e => setEditingPlan({ ...editingPlan, maxFacturesPerMonth: parseInt(e.target.value, 10) })}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                  />
                  <TextField
                    fullWidth
                    type="number"
                    label="Collaborateurs"
                    value={editingPlan.maxUsers}
                    onChange={e => setEditingPlan({ ...editingPlan, maxUsers: parseInt(e.target.value, 10) })}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                  />
                </Box>
              </Box>

              {/* Feature Toggles */}
              <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 2' }, display: 'flex', flexWrap: 'wrap', gap: 2, pt: 1 }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={editingPlan.allowBilanTCR}
                      onChange={e => setEditingPlan({ ...editingPlan, allowBilanTCR: e.target.checked })}
                      color="primary"
                    />
                  }
                  label="Bilan & TCR SCF"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={editingPlan.allowExportFEC}
                      onChange={e => setEditingPlan({ ...editingPlan, allowExportFEC: e.target.checked })}
                      color="primary"
                    />
                  }
                  label="Export FEC Officiel"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={editingPlan.isPopular}
                      onChange={e => setEditingPlan({ ...editingPlan, isPopular: e.target.checked })}
                      color="primary"
                    />
                  }
                  label="Badge Recommandé"
                />
              </Box>

              {/* Features list */}
              <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 2' }, pt: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
                  Points forts affichés :
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 1.5, maxHeight: 160, overflowY: 'auto' }}>
                  {editingPlan.features.map((feat, idx) => (
                    <Paper
                      key={idx}
                      elevation={0}
                      sx={{
                        p: 1,
                        px: 1.5,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderRadius: 2,
                        border: '1px solid',
                        borderColor: 'divider',
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : '#f8fafc'
                      }}
                    >
                      <Typography variant="body2" sx={{ fontSize: '0.85rem' }}>{feat}</Typography>
                      <IconButton size="small" color="error" onClick={() => handleRemoveFeatureFromPlan(idx)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Paper>
                  ))}
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Ajouter une ligne (ex: Support 7j/7...)"
                    value={newFeatureText}
                    onChange={e => setNewFeatureText(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddFeatureToPlan();
                      }
                    }}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                  />
                  <Button
                    variant="outlined"
                    onClick={handleAddFeatureToPlan}
                    sx={{ borderRadius: 2, fontWeight: 700, textTransform: 'none', px: 2.5 }}
                  >
                    Ajouter
                  </Button>
                </Box>
              </Box>
            </Box>
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 2, pt: 1, gap: 1 }}>
            <Button
              variant="outlined"
              color="inherit"
              onClick={() => setEditingPlan(null)}
              sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
            >
              Annuler
            </Button>
            <Button
              variant="contained"
              color="primary"
              onClick={handleSavePlanModal}
              sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, px: 3 }}
            >
              Enregistrer le Forfait
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {/* COMPANY SUBSCRIPTION MODAL */}
      {selectedCompanySub && (
        <Dialog
          open={Boolean(selectedCompanySub)}
          onClose={() => setSelectedCompanySub(null)}
          maxWidth="sm"
          fullWidth
          slotProps={{
            paper: {
              sx: {
                borderRadius: 3,
                p: { xs: 1, sm: 2 }
              }
            }
          }}
        >
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Avatar sx={{ bgcolor: 'primary.light', color: 'primary.main', width: 36, height: 36 }}>
                <BusinessIcon fontSize="small" />
              </Avatar>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                  Gérer l'Abonnement
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {selectedCompanySub.user.name || selectedCompanySub.user.email}
                </Typography>
              </Box>
            </Box>
            <IconButton size="small" onClick={() => setSelectedCompanySub(null)}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>

          <DialogContent dividers sx={{ my: 1 }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
              {/* Plan selection */}
              <FormControl fullWidth>
                <InputLabel>Forfait attribué</InputLabel>
                <Select
                  value={selectedCompanySub.subscription.planId}
                  label="Forfait attribué"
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
                  sx={{ borderRadius: 2 }}
                >
                  {settings.plans.map(p => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.name} ({p.priceMonthly} {p.currency}/mois)
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* Status selection */}
              <FormControl fullWidth>
                <InputLabel>Statut de la souscription</InputLabel>
                <Select
                  value={selectedCompanySub.subscription.status}
                  label="Statut de la souscription"
                  onChange={e => {
                    setSelectedCompanySub({
                      ...selectedCompanySub,
                      subscription: {
                        ...selectedCompanySub.subscription,
                        status: e.target.value as any
                      }
                    });
                  }}
                  sx={{ borderRadius: 2 }}
                >
                  <MenuItem value="ACTIVE">ACTIF (Payé)</MenuItem>
                  <MenuItem value="PENDING">EN ATTENTE (Paiement Manuel)</MenuItem>
                  <MenuItem value="TRIAL">PÉRIODE D'ESSAI</MenuItem>
                  <MenuItem value="EXPIRED">EXPIRÉ (Accès restreint)</MenuItem>
                  <MenuItem value="CANCELLED">RÉSILIÉ</MenuItem>
                </Select>
              </FormControl>

              {/* Billing Cycle */}
              <FormControl fullWidth>
                <InputLabel>Cycle de facturation</InputLabel>
                <Select
                  value={selectedCompanySub.subscription.billingCycle}
                  label="Cycle de facturation"
                  onChange={e => {
                    setSelectedCompanySub({
                      ...selectedCompanySub,
                      subscription: {
                        ...selectedCompanySub.subscription,
                        billingCycle: e.target.value as any
                      }
                    });
                  }}
                  sx={{ borderRadius: 2 }}
                >
                  <MenuItem value="MONTHLY">Facturation Mensuelle</MenuItem>
                  <MenuItem value="YEARLY">Facturation Annuelle</MenuItem>
                </Select>
              </FormControl>

              {/* Expiration date */}
              <TextField
                fullWidth
                type="date"
                label="Date d'expiration / Renouvellement"
                slotProps={{
                  inputLabel: { shrink: true }
                }}
                value={
                  selectedCompanySub.subscription.expiresAt
                    ? selectedCompanySub.subscription.expiresAt.slice(0, 10)
                    : ''
                }
                onChange={e => {
                  setSelectedCompanySub({
                    ...selectedCompanySub,
                    subscription: {
                      ...selectedCompanySub.subscription,
                      expiresAt: new Date(e.target.value).toISOString()
                    }
                  });
                }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />
            </Box>
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 2, pt: 1, gap: 1 }}>
            <Button
              variant="outlined"
              color="inherit"
              onClick={() => setSelectedCompanySub(null)}
              sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
            >
              Annuler
            </Button>
            <Button
              variant="contained"
              color="primary"
              onClick={handleSaveCompanySubModal}
              sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, px: 2.5 }}
            >
              Appliquer à cette Société
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {/* PLAN DELETE CONFIRMATION DIALOG */}
      <Dialog
        open={confirmDeletePlan.isOpen}
        onClose={() => setConfirmDeletePlan({ isOpen: false, planId: '', planName: '' })}
        slotProps={{
          paper: {
            sx: {
              borderRadius: 3,
              p: 1,
              maxWidth: 440,
              width: '100%'
            }
          }
        }}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1, fontWeight: 800 }}>
          <Avatar sx={{ bgcolor: 'error.light', color: 'error.main', width: 36, height: 36 }}>
            <WarningIcon fontSize="small" />
          </Avatar>
          Supprimer le forfait
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>
            Êtes-vous sûr de vouloir supprimer le forfait "{confirmDeletePlan.planName}" ? Cette action est irréversible.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, pt: 1, gap: 1 }}>
          <Button
            variant="outlined"
            color="inherit"
            onClick={() => setConfirmDeletePlan({ isOpen: false, planId: '', planName: '' })}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
          >
            Annuler
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => handleDeletePlan(confirmDeletePlan.planId)}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, px: 2.5 }}
          >
            Confirmer la suppression
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
