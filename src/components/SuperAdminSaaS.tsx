import React, { useState, useEffect } from 'react';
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
  useTheme,
  List,
  ListItem,
  ListItemButton,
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
  Check as SingleCheckIcon,
  HelpOutlined as HelpIcon,
  Send as SendIcon,
  AttachFile as AttachFileIcon,
  PictureAsPdf as PdfIcon,
  Download as DownloadIcon,
  ZoomIn as ZoomInIcon,
  ArrowBack as ArrowBackIcon,
  Quickreply as QuickreplyIcon,
  CheckCircleOutlined as CheckCircleIcon,
  Schedule as ScheduleIcon,
  Refresh as RefreshIcon,
  Fullscreen as FullscreenIcon,
  FullscreenExit as FullscreenExitIcon,
  ViewSidebar as ViewSidebarIcon,
  CloudQueue as CloudIcon,
  ShoppingCart as ShoppingCartIcon,
  LocalShipping as LocalShippingIcon,
  ToggleOn as ToggleOnIcon
} from '@mui/icons-material';
import { useMediaQuery } from '@mui/material';

import { SubscriptionPlan, SaaSPlatformSettings, UserSubscription } from '../types';
import { useI18n } from '../i18n';
import { parseJsonSafe } from '../utils/apiUtils';
import CloudflareServiceManager from './CloudflareServiceManager';
import { RecaptchaTester } from './RecaptchaTester';
import { RecaptchaBadge } from './RecaptchaBadge';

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

  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [tickets, setTickets] = useState<any[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [ticketFilter, setTicketFilter] = useState<'ALL' | 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'>('ALL');
  const [ticketSearch, setTicketSearch] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [replyAttachments, setReplyAttachments] = useState<any[]>([]);
  const [sendingReply, setSendingReply] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hideTicketList, setHideTicketList] = useState(false);
  const [previewImage, setPreviewImage] = useState<{ src: string; name: string } | null>(null);
  const adminFileInputRef = React.useRef<HTMLInputElement>(null);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  
  const CANNED_RESPONSES = [
    "Bonjour, votre demande a bien été prise en compte. Notre équipe technique est en train de l'analyser.",
    "Le problème a été résolu avec succès. Pouvez-vous actualiser votre page et vérifier ?",
    "Pourriez-vous nous fournir une capture d'écran ou la référence du document concerné svp ?",
    "Votre abonnement et vos accès ont été configurés avec succès."
  ];

  useEffect(() => {
    fetchTickets();
  }, []);

  useEffect(() => {
    if (tabIndex === 4) {
      fetchTickets();
    }
  }, [tabIndex]);

  useEffect(() => {
    if (selectedTicket && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedTicket?.messages?.length, selectedTicket?.id]);

  const fetchTickets = async () => {
    setLoadingTickets(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/tickets?admin=true', {
        headers: { 'Authorization': 'Bearer ' + (token || '') }
      });
      const data = await res.json();
      if (data && data.success) {
        const fetched = data.tickets || [];
        setTickets(fetched);
        if (selectedTicket) {
          const updated = fetched.find((t: any) => t.id === selectedTicket.id);
          if (updated) setSelectedTicket(updated);
        }
      }
    } catch(e) { 
      console.error('SuperAdmin fetchTickets error:', e); 
    } finally {
      setLoadingTickets(false);
    }
  };

  const handleAdminFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const maxBytes = 2.5 * 1024 * 1024;
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > maxBytes) {
        alert(`Le fichier "${file.name}" dépasse 2.5 Mo (${(file.size / (1024 * 1024)).toFixed(2)} Mo).`);
        continue;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        if (!dataUrl) return;
        setReplyAttachments(prev => [
          ...prev,
          {
            name: file.name,
            type: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png'),
            size: file.size,
            dataUrl
          }
        ]);
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handleReplyTicket = async () => {
    if ((!replyMessage.trim() && replyAttachments.length === 0) || !selectedTicket || sendingReply) return;
    setSendingReply(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/tickets/' + selectedTicket.id + '/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + (token || '')
        },
        body: JSON.stringify({ 
          message: replyMessage,
          attachments: replyAttachments
        })
      });
      const data = await res.json();
      if (data && data.success) {
        setReplyMessage('');
        setReplyAttachments([]);
        if (data.ticket) {
          setSelectedTicket(data.ticket);
          setTickets(prev => prev.map(t => t.id === data.ticket.id ? data.ticket : t));
        }
        await fetchTickets();
      } else {
        alert(data?.error || 'Erreur lors de l’envoi de la réponse.');
      }
    } catch(e) { 
      console.error('Erreur réponse ticket:', e); 
      alert('Impossible d’envoyer la réponse. Vérifiez votre connexion.');
    } finally {
      setSendingReply(false);
    }
  };
  
  const handleUpdateTicketStatus = async (status: string) => {
    if (!selectedTicket) return;
    const oldStatus = selectedTicket.status;
    // Optimistic update
    setSelectedTicket((prev: any) => prev ? { ...prev, status } : null);
    setTickets((prev: any[]) => prev.map((t: any) => t.id === selectedTicket.id ? { ...t, status } : t));
    
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/tickets/' + selectedTicket.id + '/status', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + (token || '')
        },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (data && data.success) {
        fetchTickets();
      } else {
        // Revert on error
        setSelectedTicket((prev: any) => prev ? { ...prev, status: oldStatus } : null);
      }
    } catch(e) { 
      console.error('Update ticket status error:', e); 
      setSelectedTicket((prev: any) => prev ? { ...prev, status: oldStatus } : null);
    }
  };

  const handleCreateSampleTicket = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + (token || '')
        },
        body: JSON.stringify({
          subject: 'Demande d’assistance technique ComptaSCF',
          message: 'Bonjour,\nNous rencontrons une question sur le calcul de la TAP et la déclaration G50 mensuelle. Pouvez-vous nous orienter ?',
          priority: 'MEDIUM',
          attachments: []
        })
      });
      const data = await res.json();
      if (data && data.success) {
        fetchTickets();
        if (data.ticket) {
          setSelectedTicket(data.ticket);
        }
      }
    } catch(e) { console.error('Create sample ticket error:', e); }
  };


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
      bankTransferEnabled: true,
      moduleVentesEnabled: true,
      moduleAchatsEnabled: true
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

  // --- INSTANT SAAS MODULE TOGGLES (GLOBAL / PLAN / CLIENT) ---
  const handleToggleGlobalModule = async (moduleKey: 'VENTES' | 'ACHATS', enabled: boolean) => {
    const updatedSettings: SaaSPlatformSettings = {
      ...settings,
      moduleVentesEnabled: moduleKey === 'VENTES' ? enabled : (settings.moduleVentesEnabled !== false),
      moduleAchatsEnabled: moduleKey === 'ACHATS' ? enabled : (settings.moduleAchatsEnabled !== false)
    };
    setSettings(updatedSettings);
    if (onSaveSettings) onSaveSettings(updatedSettings);
    try {
      const token = localStorage.getItem('token');
      await fetch('/api/saas/toggle-module', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ scope: 'GLOBAL', moduleKey, enabled })
      });
      setSaveStatus({
        type: 'success',
        message: `Module Gestion des ${moduleKey === 'VENTES' ? 'Ventes' : 'Achats'} ${enabled ? 'activé' : 'désactivé'} sur toute la plateforme SaaS !`
      });
      setTimeout(() => setSaveStatus({ type: '', message: '' }), 3500);
    } catch (_) {}
  };

  const handleTogglePlanModule = async (planId: string, moduleKey: 'VENTES' | 'ACHATS', enabled: boolean) => {
    const updatedPlans = settings.plans.map(p => {
      if (p.id !== planId) return p;
      return {
        ...p,
        allowModuleVentes: moduleKey === 'VENTES' ? enabled : (p.allowModuleVentes !== false),
        allowModuleAchats: moduleKey === 'ACHATS' ? enabled : (p.allowModuleAchats !== false)
      };
    });
    const updatedSettings = { ...settings, plans: updatedPlans };
    setSettings(updatedSettings);
    if (onSaveSettings) onSaveSettings(updatedSettings);
    try {
      const token = localStorage.getItem('token');
      await fetch('/api/saas/toggle-module', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ scope: 'PLAN', planId, moduleKey, enabled })
      });
      setSaveStatus({
        type: 'success',
        message: `Module ${moduleKey === 'VENTES' ? 'Ventes' : 'Achats'} ${enabled ? 'activé' : 'désactivé'} pour ce forfait !`
      });
      setTimeout(() => setSaveStatus({ type: '', message: '' }), 3000);
    } catch (_) {}
  };

  const handleToggleClientModule = async (comp: any, moduleKey: 'VENTES' | 'ACHATS', enabled: boolean) => {
    const existingSub: UserSubscription = allSubscriptions.find(s => s.userId === comp.id) || {
      userId: comp.id,
      planId: 'pro',
      planName: 'Pro Cabinet & Entreprise',
      status: 'ACTIVE',
      billingCycle: 'YEARLY',
      startDate: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 365 * 86400000).toISOString(),
      autoRenew: true,
      monthlyFacturesCount: 0,
      enableModuleVentes: true,
      enableModuleAchats: true
    };
    const updatedSub: UserSubscription = {
      ...existingSub,
      enableModuleVentes: moduleKey === 'VENTES' ? enabled : (existingSub.enableModuleVentes !== false),
      enableModuleAchats: moduleKey === 'ACHATS' ? enabled : (existingSub.enableModuleAchats !== false)
    };
    if (onUpdateUserSubscription) {
      onUpdateUserSubscription(comp.id, updatedSub);
    }
    try {
      const token = localStorage.getItem('token');
      await fetch('/api/saas/toggle-module', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ scope: 'SUBSCRIPTION', userId: comp.id, moduleKey, enabled })
      });
      setSaveStatus({
        type: 'success',
        message: `Module ${moduleKey === 'VENTES' ? 'Ventes' : 'Achats'} ${enabled ? 'activé' : 'désactivé'} pour ${comp.name || comp.email} !`
      });
      setTimeout(() => setSaveStatus({ type: '', message: '' }), 3000);
    } catch (_) {}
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
      allowModuleVentes: true,
      allowModuleAchats: true,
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
    <Box sx={{ p: { xs: 1.5, sm: 2, md: tabIndex === 4 ? 1.5 : 3 }, maxWidth: '100%', width: '100%', mx: 'auto' }}>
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

      {/* SAAS ERP MODULES MASTER CONTROL PANEL (VENTES & ACHATS) */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 2.5 },
          mb: 3,
          borderRadius: 3,
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          boxShadow: '0 4px 16px rgba(0, 122, 61, 0.04)'
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, alignItems: { xs: 'stretch', md: 'center' }, justifyContent: 'space-between', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Avatar sx={{ bgcolor: 'rgba(0, 122, 61, 0.1)', color: 'primary.main', width: 42, height: 42 }}>
              <ToggleOnIcon />
            </Avatar>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}>
                Contrôle SaaS des Modules ERP Complets (Activation / Désactivation Instantanée)
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Activez ou désactivez les modules Gestion des Ventes et Gestion des Achats sur toute la plateforme, par forfait ou par dossier client.
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
            {/* Global Ventes Switch */}
            <Paper
              elevation={0}
              sx={{
                px: 2,
                py: 1.25,
                borderRadius: 2.5,
                border: '1px solid',
                borderColor: settings.moduleVentesEnabled !== false ? 'success.main' : 'divider',
                bgcolor: settings.moduleVentesEnabled !== false ? 'rgba(0, 150, 75, 0.06)' : 'action.hover',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1.5
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <ShoppingCartIcon sx={{ fontSize: 20, color: settings.moduleVentesEnabled !== false ? 'success.main' : 'text.disabled' }} />
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 800, fontSize: '0.82rem', lineHeight: 1.2 }}>
                    Gestion des Ventes
                  </Typography>
                  <Typography variant="caption" sx={{ color: settings.moduleVentesEnabled !== false ? 'success.main' : 'text.secondary', fontWeight: 700, fontSize: '0.7rem' }}>
                    {settings.moduleVentesEnabled !== false ? 'ACTIF SUR LE SAAS' : 'DÉSACTIVÉ GLOBALEMENT'}
                  </Typography>
                </Box>
              </Box>
              <Switch
                checked={settings.moduleVentesEnabled !== false}
                onChange={e => handleToggleGlobalModule('VENTES', e.target.checked)}
                color="success"
              />
            </Paper>

            {/* Global Achats Switch */}
            <Paper
              elevation={0}
              sx={{
                px: 2,
                py: 1.25,
                borderRadius: 2.5,
                border: '1px solid',
                borderColor: settings.moduleAchatsEnabled !== false ? 'primary.main' : 'divider',
                bgcolor: settings.moduleAchatsEnabled !== false ? 'rgba(37, 99, 235, 0.06)' : 'action.hover',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1.5
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <LocalShippingIcon sx={{ fontSize: 20, color: settings.moduleAchatsEnabled !== false ? 'primary.main' : 'text.disabled' }} />
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 800, fontSize: '0.82rem', lineHeight: 1.2 }}>
                    Gestion des Achats
                  </Typography>
                  <Typography variant="caption" sx={{ color: settings.moduleAchatsEnabled !== false ? 'primary.main' : 'text.secondary', fontWeight: 700, fontSize: '0.7rem' }}>
                    {settings.moduleAchatsEnabled !== false ? 'ACTIF SUR LE SAAS' : 'DÉSACTIVÉ GLOBALEMENT'}
                  </Typography>
                </Box>
              </Box>
              <Switch
                checked={settings.moduleAchatsEnabled !== false}
                onChange={e => handleToggleGlobalModule('ACHATS', e.target.checked)}
                color="primary"
              />
            </Paper>
          </Box>
        </Box>
      </Paper>

      {/* Navigation Tabs */}
      <Paper
        elevation={0}
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: '32px',
          mb: 4,
          p: 0.75,
          bgcolor: 'background.paper',
          width: { xs: '100%', sm: 'fit-content' },
          maxWidth: '100%',
          boxShadow: '0 2px 12px rgba(0,0,0,0.03)'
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
              display: 'flex',
              gap: 0.5
            },
            '& .MuiTab-root': {
              minHeight: 44,
              flex: { xs: 1, sm: 'initial' },
              py: 1,
              px: { xs: 2, sm: 2.5 },
              borderRadius: '24px',
              fontWeight: 600,
              textTransform: 'none',
              fontSize: { xs: '0.85rem', sm: '0.9rem' },
              color: 'text.secondary',
              transition: 'all 0.2s ease-in-out',
              '&:hover': {
                bgcolor: 'action.hover',
                color: 'text.primary'
              },
              '&.Mui-selected': {
                bgcolor: 'primary.main',
                color: '#ffffff !important',
                fontWeight: 700,
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
              }
            },
            '& .MuiTabs-indicator': {
              display: 'none'
            }
          }}
        >
          <Tab icon={<CreditCardIcon fontSize="small" />} iconPosition="start" label="Forfaits & Tarifs" />
          <Tab 
            icon={<BusinessIcon fontSize="small" />} 
            iconPosition="start" 
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <span>Dossiers & Clients</span>
                <Chip 
                  label={usersList.length} 
                  size="small" 
                  sx={{ 
                    height: 20, 
                    minWidth: 20, 
                    fontSize: '0.7rem', 
                    fontWeight: 800,
                    bgcolor: tabIndex === 1 ? 'rgba(255,255,255,0.2)' : 'action.selected',
                    color: tabIndex === 1 ? 'white' : 'text.primary'
                  }}
                />
              </Box>
            } 
          />
          <Tab icon={<TrendingUpIcon fontSize="small" />} iconPosition="start" label="Métriques & Revenus" />
          <Tab icon={<SettingsIcon fontSize="small" />} iconPosition="start" label="Paramètres" />
          <Tab 
            icon={<HelpIcon fontSize="small" />} 
            iconPosition="start" 
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <span>Support & Tickets</span>
                {tickets.length > 0 && (
                  <Chip 
                    label={tickets.filter(t => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length || tickets.length} 
                    size="small" 
                    color={tickets.some(t => t.status === 'OPEN') ? 'error' : 'default'} 
                    sx={{ height: 20, fontSize: '0.7rem', fontWeight: 800 }}
                  />
                )}
              </Box>
            } 
          />
          <Tab icon={<CloudIcon fontSize="small" />} iconPosition="start" label="Cloudflare & Edge" />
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

                  {/* Modules ERP Ventes & Achats par Forfait */}
                  <Box sx={{ mb: 2, pt: 1, borderTop: '1px dashed', borderColor: 'divider' }}>
                    <Typography variant="caption" sx={{ fontWeight: 800, textTransform: 'uppercase', color: 'text.secondary', display: 'block', mb: 1, letterSpacing: '0.04em' }}>
                      Modules ERP Inclus (SaaS) :
                    </Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                          <ShoppingCartIcon sx={{ fontSize: 15, color: plan.allowModuleVentes !== false ? 'success.main' : 'text.disabled' }} />
                          <Typography variant="caption" sx={{ fontWeight: 700 }}>Module Ventes Complet</Typography>
                        </Box>
                        <Switch
                          size="small"
                          color="success"
                          checked={plan.allowModuleVentes !== false}
                          onChange={e => handleTogglePlanModule(plan.id, 'VENTES', e.target.checked)}
                        />
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                          <LocalShippingIcon sx={{ fontSize: 15, color: plan.allowModuleAchats !== false ? 'primary.main' : 'text.disabled' }} />
                          <Typography variant="caption" sx={{ fontWeight: 700 }}>Module Achats Complet</Typography>
                        </Box>
                        <Switch
                          size="small"
                          color="primary"
                          checked={plan.allowModuleAchats !== false}
                          onChange={e => handleTogglePlanModule(plan.id, 'ACHATS', e.target.checked)}
                        />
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
                    <TableCell sx={{ fontWeight: 800, color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase' }}>Modules ERP (Ventes / Achats)</TableCell>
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
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Chip
                              icon={<ShoppingCartIcon sx={{ fontSize: '14px !important' }} />}
                              label={sub?.enableModuleVentes !== false ? 'Ventes: ON' : 'Ventes: OFF'}
                              size="small"
                              clickable
                              onClick={() => handleToggleClientModule(comp, 'VENTES', !(sub?.enableModuleVentes !== false))}
                              color={sub?.enableModuleVentes !== false ? 'success' : 'default'}
                              variant={sub?.enableModuleVentes !== false ? 'filled' : 'outlined'}
                              sx={{ fontWeight: 800, fontSize: '0.68rem', height: 24 }}
                            />
                            <Chip
                              icon={<LocalShippingIcon sx={{ fontSize: '14px !important' }} />}
                              label={sub?.enableModuleAchats !== false ? 'Achats: ON' : 'Achats: OFF'}
                              size="small"
                              clickable
                              onClick={() => handleToggleClientModule(comp, 'ACHATS', !(sub?.enableModuleAchats !== false))}
                              color={sub?.enableModuleAchats !== false ? 'primary' : 'default'}
                              variant={sub?.enableModuleAchats !== false ? 'filled' : 'outlined'}
                              sx={{ fontWeight: 800, fontSize: '0.68rem', height: 24 }}
                            />
                          </Box>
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

            <Box sx={{ mt: 4, mb: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                💳 Intégration Paiement Électronique (Chargily Pay)
              </Typography>
              
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  mb: 2.5,
                  borderRadius: 2.5,
                  border: '1px solid',
                  borderColor: settings.chargilyEnabled !== false ? 'primary.main' : 'divider',
                  bgcolor: settings.chargilyEnabled !== false ? 'rgba(0, 150, 75, 0.04)' : 'transparent'
                }}
              >
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.chargilyEnabled !== false}
                      onChange={e => setSettings({ ...settings, chargilyEnabled: e.target.checked })}
                      color="primary"
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        Activer la méthode de paiement Chargily Pay (CIB & Edahabia)
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        Permet aux clients de payer directement leurs abonnements par carte bancaire CIB et carte Edahabia via la passerelle Chargily.
                      </Typography>
                    </Box>
                  }
                />
              </Paper>

              <Box sx={{ 
                display: 'grid', 
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, 
                gap: 2.5,
                opacity: settings.chargilyEnabled !== false ? 1 : 0.6,
                pointerEvents: settings.chargilyEnabled !== false ? 'auto' : 'none'
              }}>
                <TextField
                  fullWidth
                  label="Clé API Chargily (Chargily Pay API Key)"
                  type="password"
                  value={settings.chargilyApiKey || ''}
                  onChange={e => setSettings({ ...settings, chargilyApiKey: e.target.value })}
                  placeholder="test_sk_... ou live_sk_..."
                  helperText="Clé secrète (Secret Key) pour valider les paiements CIB & Edahabia."
                  disabled={settings.chargilyEnabled === false}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
                />
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.autoActivateEpayment !== false}
                      onChange={e => setSettings({ ...settings, autoActivateEpayment: e.target.checked })}
                      color="primary"
                      disabled={settings.chargilyEnabled === false}
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        Activation automatique des abonnements
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        Activer instantanément l'abonnement du client dès confirmation du paiement par Chargily.
                      </Typography>
                    </Box>
                  }
                />
              </Box>
            </Box>

            {/* Google reCAPTCHA v3 Platform Protection */}
            <Box sx={{ mt: 4, mb: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                🛡️ Sécurité & Anti-Bot Google reCAPTCHA v3
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 2 }}>
                Protection intelligente et invisible par analyse de risque comportemental, protégeant vos points d'accès sans captcha visuel.
              </Typography>

              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  borderRadius: 2.5,
                  border: '1px solid',
                  borderColor: settings.recaptchaV3Enabled !== false ? 'primary.main' : 'divider',
                  bgcolor: settings.recaptchaV3Enabled !== false ? 'rgba(37, 99, 235, 0.04)' : 'transparent',
                  mb: 2.5
                }}
              >
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.recaptchaV3Enabled !== false}
                      onChange={e => setSettings({ ...settings, recaptchaV3Enabled: e.target.checked })}
                      color="primary"
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        Activer Google reCAPTCHA v3 sur la plateforme
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        Évalue chaque interaction de 0.0 (robot probable) à 1.0 (humain authentique).
                      </Typography>
                    </Box>
                  }
                />
              </Paper>

              <Box sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: 2.5,
                opacity: settings.recaptchaV3Enabled !== false ? 1 : 0.5,
                pointerEvents: settings.recaptchaV3Enabled !== false ? 'auto' : 'none'
              }}>
                <TextField
                  fullWidth
                  label="Clé de Site reCAPTCHA v3 (Public Site Key)"
                  value={settings.recaptchaV3SiteKey || ''}
                  onChange={e => setSettings({ ...settings, recaptchaV3SiteKey: e.target.value })}
                  placeholder="6Ld_..."
                  helperText="Clé publique utilisée par le navigateur client."
                  disabled={settings.recaptchaV3Enabled === false}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
                />

                <TextField
                  fullWidth
                  label="Clé Secrète reCAPTCHA v3 (Secret Key)"
                  type="password"
                  value={settings.recaptchaV3SecretKey || ''}
                  onChange={e => setSettings({ ...settings, recaptchaV3SecretKey: e.target.value })}
                  placeholder="6Ld_secret_..."
                  helperText="Clé privée utilisée par le serveur pour valider les jetons auprès de Google."
                  disabled={settings.recaptchaV3Enabled === false}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
                />

                <Box sx={{ gridColumn: { xs: 'span 1', md: 'span 2' } }}>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 1 }}>
                    Seuil de Confiance Minimal Requis : {settings.recaptchaV3MinScore || 0.5} (Recommandé: 0.5)
                  </Typography>
                  <input
                    type="range"
                    min="0.1"
                    max="0.9"
                    step="0.05"
                    value={settings.recaptchaV3MinScore || 0.5}
                    onChange={e => setSettings({ ...settings, recaptchaV3MinScore: parseFloat(e.target.value) })}
                    style={{ width: '100%', cursor: 'pointer' }}
                    disabled={settings.recaptchaV3Enabled === false}
                  />
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'text.secondary' }}>
                    <span>0.1 (Permissif)</span>
                    <span>0.5 (Équilibré)</span>
                    <span>0.9 (Strict)</span>
                  </Box>
                </Box>

                <Box sx={{ gridColumn: { xs: 'span 1', md: 'span 2' }, display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={settings.recaptchaV3ProtectAuth !== false}
                        onChange={e => setSettings({ ...settings, recaptchaV3ProtectAuth: e.target.checked })}
                        size="small"
                        color="primary"
                        disabled={settings.recaptchaV3Enabled === false}
                      />
                    }
                    label={<Typography variant="caption" sx={{ fontWeight: 600 }}>Protéger Connexion & Inscription</Typography>}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={settings.recaptchaV3ProtectAdmin !== false}
                        onChange={e => setSettings({ ...settings, recaptchaV3ProtectAdmin: e.target.checked })}
                        size="small"
                        color="primary"
                        disabled={settings.recaptchaV3Enabled === false}
                      />
                    }
                    label={<Typography variant="caption" sx={{ fontWeight: 600 }}>Protéger console Super Admin</Typography>}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={settings.recaptchaV3ProtectCloud !== false}
                        onChange={e => setSettings({ ...settings, recaptchaV3ProtectCloud: e.target.checked })}
                        size="small"
                        color="primary"
                        disabled={settings.recaptchaV3Enabled === false}
                      />
                    }
                    label={<Typography variant="caption" sx={{ fontWeight: 600 }}>Protéger Page Cloud & Purge CDN</Typography>}
                  />
                </Box>
              </Box>

              <Box sx={{ mt: 2.5 }}>
                <RecaptchaTester
                  actionName="super_admin_saas_diagnostic"
                  title="Test du Score reCAPTCHA v3 Plateforme"
                  subtitle="Vérifie la génération du jeton client et la validation par le serveur d'API."
                  customSiteKey={settings.recaptchaV3SiteKey}
                />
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
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={editingPlan.allowModuleVentes !== false}
                      onChange={e => setEditingPlan({ ...editingPlan, allowModuleVentes: e.target.checked })}
                      color="success"
                    />
                  }
                  label="Module Gestion des Ventes Complet"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={editingPlan.allowModuleAchats !== false}
                      onChange={e => setEditingPlan({ ...editingPlan, allowModuleAchats: e.target.checked })}
                      color="primary"
                    />
                  }
                  label="Module Gestion des Achats Complet"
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

              {/* ERP Modules Per-Client Toggles */}
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: 2.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: 'action.hover'
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
                  Accès aux Modules ERP pour ce Client :
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <FormControlLabel
                    control={
                      <Switch
                        color="success"
                        checked={selectedCompanySub.subscription.enableModuleVentes !== false}
                        onChange={e =>
                          setSelectedCompanySub({
                            ...selectedCompanySub,
                            subscription: {
                              ...selectedCompanySub.subscription,
                              enableModuleVentes: e.target.checked
                            }
                          })
                        }
                      />
                    }
                    label={
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        Activer le module Gestion des Ventes Complet
                      </Typography>
                    }
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        color="primary"
                        checked={selectedCompanySub.subscription.enableModuleAchats !== false}
                        onChange={e =>
                          setSelectedCompanySub({
                            ...selectedCompanySub,
                            subscription: {
                              ...selectedCompanySub.subscription,
                              enableModuleAchats: e.target.checked
                            }
                          })
                        }
                      />
                    }
                    label={
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        Activer le module Gestion des Achats Complet
                      </Typography>
                    }
                  />
                </Box>
              </Paper>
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

      {/* TAB 4: SUPPORT TICKETS */}
      {tabIndex === 4 && (
        <Box 
          sx={isFullscreen ? {
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 2500,
            bgcolor: 'background.default',
            p: { xs: 0.75, sm: 1.5, md: 2 },
            display: 'flex',
            flexDirection: 'column',
            gap: { xs: 0.75, sm: 1.25, md: 1.5 },
            height: '100dvh',
            width: '100vw',
            overflow: 'hidden',
            boxSizing: 'border-box'
          } : { 
            display: 'flex', 
            flexDirection: 'column', 
            gap: { xs: 1.5, sm: 2 },
            width: '100%'
          }}
        >
          {/* Header Bar with Search, Filter Chips, Fullscreen & List Controls */}
          <Paper
            sx={{
              p: { xs: 1.25, sm: 1.5, md: 2 },
              borderRadius: { xs: 2, sm: 3 },
              display: (isFullscreen && isMobile && Boolean(selectedTicket)) ? 'none' : 'flex',
              flexDirection: { xs: 'column', lg: 'row' },
              alignItems: { xs: 'stretch', lg: 'center' },
              justifyContent: 'space-between',
              gap: { xs: 1, sm: 1.5 },
              boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
              width: '100%'
            }}
          >
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary', display: 'flex', alignItems: 'center', gap: 0.75, fontSize: { xs: '0.95rem', sm: '1.25rem' } }}>
                  <HelpIcon color="primary" sx={{ fontSize: { xs: 20, sm: 24 } }} /> Tickets de Support
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <Chip 
                    label={`${tickets.length} total`} 
                    size="small" 
                    sx={{ fontWeight: 700, bgcolor: 'rgba(0, 150, 75, 0.1)', color: 'primary.main', height: 24, fontSize: '0.7rem' }} 
                  />
                  <IconButton
                    onClick={() => setIsFullscreen(prev => !prev)}
                    color={isFullscreen ? 'primary' : 'default'}
                    size="small"
                    sx={{ 
                      display: { xs: 'inline-flex', sm: 'none' },
                      border: '1px solid', 
                      borderColor: 'divider', 
                      borderRadius: 1.5, 
                      height: 28, 
                      width: 28,
                      bgcolor: isFullscreen ? 'rgba(0, 150, 75, 0.1)' : 'background.paper'
                    }}
                    title={isFullscreen ? "Quitter le plein écran" : "Plein écran mobile"}
                  >
                    {isFullscreen ? <FullscreenExitIcon sx={{ fontSize: 18 }} /> : <FullscreenIcon sx={{ fontSize: 18 }} />}
                  </IconButton>
                  <Chip 
                    label={isFullscreen ? "Mode Plein Écran" : "Plein Écran Large"} 
                    size="small" 
                    variant={isFullscreen ? "filled" : "outlined"} 
                    color="primary" 
                    sx={{ fontWeight: 700, display: { xs: 'none', md: 'inline-flex' }, fontSize: '0.7rem' }} 
                  />
                </Box>
              </Box>

              {/* Horizontally scrollable filter chips */}
              <Box sx={{ 
                display: 'flex', 
                gap: 0.75, 
                overflowX: 'auto', 
                pb: { xs: 0.5, sm: 0 },
                scrollbarWidth: 'none',
                WebkitOverflowScrolling: 'touch',
                '&::-webkit-scrollbar': { display: 'none' }
              }}>
                {(['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const).map((filterKey) => {
                  const count = filterKey === 'ALL' 
                    ? tickets.length 
                    : tickets.filter(t => t.status === filterKey).length;
                  const label = filterKey === 'ALL' ? 'Tous' : filterKey === 'OPEN' ? 'Ouverts' : filterKey === 'IN_PROGRESS' ? 'En cours' : filterKey === 'RESOLVED' ? 'Résolus' : 'Fermés';
                  return (
                    <Chip
                      key={filterKey}
                      label={`${label} (${count})`}
                      size="small"
                      clickable
                      onClick={() => setTicketFilter(filterKey)}
                      color={ticketFilter === filterKey ? 'primary' : 'default'}
                      variant={ticketFilter === filterKey ? 'filled' : 'outlined'}
                      sx={{ fontWeight: 700, borderRadius: 2, flexShrink: 0, height: 26, fontSize: '0.72rem' }}
                    />
                  );
                })}
              </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center', flexWrap: 'wrap' }}>
              <TextField
                size="small"
                placeholder="Rechercher ticket, client, dossier..."
                value={ticketSearch}
                onChange={(e) => setTicketSearch(e.target.value)}
                sx={{ flex: { xs: 1, sm: 'initial' }, minWidth: { xs: '100%', sm: 200, lg: 280 } }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                      </InputAdornment>
                    ),
                    sx: { borderRadius: 2, bgcolor: 'background.paper', height: { xs: 36, sm: 38 }, fontSize: '0.85rem' }
                  }
                }}
              />
              <Button
                variant="outlined"
                size="small"
                onClick={fetchTickets}
                disabled={loadingTickets}
                startIcon={<RefreshIcon sx={{ fontSize: 16 }} />}
                sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, height: { xs: 34, sm: 38 }, flex: { xs: 1, sm: 'initial' }, fontSize: { xs: '0.75rem', sm: '0.8125rem' } }}
              >
                {loadingTickets ? <CircularProgress size={14} sx={{ mr: 0.5 }} /> : null}
                Actualiser
              </Button>
              <Button
                variant="contained"
                size="small"
                startIcon={<AddIcon sx={{ fontSize: 16 }} />}
                onClick={handleCreateSampleTicket}
                sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, height: { xs: 34, sm: 38 }, flex: { xs: 1, sm: 'initial' }, fontSize: { xs: '0.75rem', sm: '0.8125rem' } }}
              >
                Nouveau
              </Button>
              {!isMobile && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<ViewSidebarIcon />}
                  onClick={() => setHideTicketList(prev => !prev)}
                  sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, height: 38 }}
                  title={hideTicketList ? "Afficher la liste des tickets" : "Masquer la liste (Plein écran conversation)"}
                >
                  {hideTicketList ? 'Afficher Liste' : 'Masquer Liste'}
                </Button>
              )}
              <IconButton
                onClick={() => setIsFullscreen(prev => !prev)}
                color={isFullscreen ? 'primary' : 'default'}
                sx={{ 
                  display: { xs: 'none', sm: 'inline-flex' },
                  border: '1px solid', 
                  borderColor: 'divider', 
                  borderRadius: 2, 
                  height: 38, 
                  width: 38,
                  bgcolor: isFullscreen ? 'rgba(0, 150, 75, 0.1)' : 'background.paper'
                }}
                title={isFullscreen ? "Quitter le plein écran" : "Passer en plein écran large"}
              >
                {isFullscreen ? <FullscreenExitIcon /> : <FullscreenIcon />}
              </IconButton>
            </Box>
          </Paper>

          {/* Main Tickets Interface: Full Wide Screen Layout */}
          <Box sx={{ 
            display: 'flex', 
            flexDirection: { xs: 'column', md: 'row' }, 
            gap: { xs: 1, sm: 1.5, md: 2 }, 
            height: isFullscreen 
              ? { xs: isMobile && selectedTicket ? '100%' : 'calc(100dvh - 130px)', md: 'calc(100vh - 110px)' } 
              : { xs: 'calc(100vh - 220px)', md: 'calc(100vh - 200px)' },
            minHeight: isFullscreen ? { xs: '350px', md: '500px' } : { xs: '480px', md: '700px' },
            width: '100%',
            flex: 1,
            overflow: 'hidden'
          }}>
            {/* Left List of Tickets (Hidden on mobile if a ticket is selected, or if collapsed on desktop) */}
            {(!isMobile || !selectedTicket) && !hideTicketList && (
              <Paper 
                sx={{ 
                  width: { xs: '100%', md: '360px', lg: '420px', xl: '480px' }, 
                  height: '100%',
                  display: 'flex', 
                  flexDirection: 'column', 
                  borderRadius: 3, 
                  overflow: 'hidden',
                  boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
                  border: '1px solid',
                  borderColor: 'divider',
                  flexShrink: 0
                }}
              >
                {(() => {
                  const filteredTickets = tickets
                    .slice()
                    .reverse()
                    .filter((t: any) => {
                      if (ticketFilter !== 'ALL' && t.status !== ticketFilter) return false;
                      if (ticketSearch.trim()) {
                        const q = ticketSearch.toLowerCase();
                        const matchSubject = t.subject?.toLowerCase().includes(q);
                        const matchUser = t.userName?.toLowerCase().includes(q);
                        const matchComp = t.companyId?.toLowerCase().includes(q);
                        return matchSubject || matchUser || matchComp;
                      }
                      return true;
                    });

                  if (filteredTickets.length === 0) {
                    return (
                      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', p: 3, textAlign: 'center' }}>
                        <HelpIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1.5 }} />
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                          Aucun ticket correspondant
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.disabled', mb: 2 }}>
                          {tickets.length === 0 ? "Aucun ticket n'a encore été créé sur la plateforme." : "Aucun ticket ne correspond à vos filtres actuels."}
                        </Typography>
                        {tickets.length === 0 && (
                          <Button variant="outlined" size="small" onClick={handleCreateSampleTicket} sx={{ borderRadius: 2, textTransform: 'none' }}>
                            Générer un ticket d'exemple
                          </Button>
                        )}
                      </Box>
                    );
                  }

                  return (
                    <List sx={{ flex: 1, overflowY: 'auto', p: 0 }}>
                      {filteredTickets.map((ticket: any) => {
                        const isSelected = selectedTicket?.id === ticket.id;
                        const lastMsg = ticket.messages?.[ticket.messages.length - 1];
                        return (
                          <React.Fragment key={ticket.id}>
                            <ListItemButton
                              selected={isSelected}
                              onClick={() => setSelectedTicket(ticket)}
                              sx={{
                                flexDirection: 'column',
                                alignItems: 'flex-start',
                                p: { xs: 1.75, sm: 2 },
                                transition: 'all 0.15s',
                                borderLeft: isSelected ? '4px solid #00964b' : '4px solid transparent',
                                bgcolor: isSelected ? 'rgba(0, 150, 75, 0.07)' : 'transparent',
                                '&:hover': {
                                  bgcolor: isSelected ? 'rgba(0, 150, 75, 0.1)' : 'rgba(0,0,0,0.02)'
                                }
                              }}
                            >
                              <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', mb: 0.5, gap: 1 }}>
                                <Typography variant="subtitle2" noWrap sx={{ fontWeight: isSelected ? 800 : 700, flex: 1, color: isSelected ? 'primary.main' : 'text.primary' }}>
                                  {ticket.subject}
                                </Typography>
                                <Chip
                                  label={ticket.status === 'OPEN' ? 'Ouvert' : ticket.status === 'IN_PROGRESS' ? 'En cours' : ticket.status === 'RESOLVED' ? 'Résolu' : 'Fermé'}
                                  size="small"
                                  color={ticket.status === 'OPEN' ? 'error' : ticket.status === 'IN_PROGRESS' ? 'warning' : ticket.status === 'RESOLVED' ? 'success' : 'default'}
                                  sx={{ height: 20, fontSize: '0.65rem', fontWeight: 800 }}
                                />
                              </Box>

                              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', mb: 0.5 }}>
                                <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                                  {ticket.userName || 'Client'} {ticket.companyId ? `• ${ticket.companyId}` : ''}
                                </Typography>
                                <Chip
                                  label={ticket.priority || 'MEDIUM'}
                                  size="small"
                                  variant="outlined"
                                  color={ticket.priority === 'HIGH' ? 'error' : ticket.priority === 'LOW' ? 'info' : 'default'}
                                  sx={{ height: 18, fontSize: '0.6rem', fontWeight: 700 }}
                                />
                              </Box>

                              {lastMsg && (
                                <Typography 
                                  variant="caption" 
                                  sx={{ 
                                    color: 'text.secondary', 
                                    display: '-webkit-box', 
                                    WebkitLineClamp: 1, 
                                    WebkitBoxOrient: 'vertical', 
                                    overflow: 'hidden',
                                    width: '100%',
                                    lineHeight: 1.4
                                  }}
                                >
                                  {lastMsg.isAdminResponse ? '👨‍💼 Vous: ' : '👤 '}{lastMsg.message || (lastMsg.attachments?.length ? `[${lastMsg.attachments.length} pièce(s) jointe(s)]` : '')}
                                </Typography>
                              )}

                              <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', mt: 0.5, alignItems: 'center' }}>
                                <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: '0.65rem' }}>
                                  {new Date(ticket.updatedAt || ticket.createdAt).toLocaleString('fr-DZ', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                </Typography>
                                <Typography variant="caption" sx={{ color: 'primary.main', fontSize: '0.65rem', fontWeight: 700 }}>
                                  {ticket.messages?.length || 0} échange(s)
                                </Typography>
                              </Box>
                            </ListItemButton>
                            <Divider />
                          </React.Fragment>
                        );
                      })}
                    </List>
                  );
                })()}
              </Paper>
            )}

            {/* Right Ticket Conversation & Details (Hidden on mobile if no ticket is selected) */}
            {(!isMobile || Boolean(selectedTicket)) && (
              <Paper 
                sx={{ 
                  flex: 1, 
                  height: '100%',
                  minWidth: 0,
                  display: 'flex', 
                  flexDirection: 'column', 
                  borderRadius: 3, 
                  overflow: 'hidden',
                  boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
                  border: '1px solid',
                  borderColor: 'divider',
                  width: '100%'
                }}
              >
                {selectedTicket ? (
                  <>
                    {/* Top Bar of Selected Ticket */}
                    <Box sx={{ 
                      p: { xs: 1, sm: 1.5, md: 2 }, 
                      borderBottom: '1px solid', 
                      borderColor: 'divider', 
                      display: 'flex', 
                      flexDirection: 'column',
                      gap: { xs: 0.75, sm: 1 },
                      bgcolor: '#f8fafc' 
                    }}>
                      {/* Mobile Back Button + Status + Wide Screen Controls */}
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 0.75 }}>
                        {isMobile ? (
                          <Button
                            size="small"
                            startIcon={<ArrowBackIcon sx={{ fontSize: 16 }} />}
                            onClick={() => setSelectedTicket(null)}
                            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, px: 1, py: 0.25, minHeight: 28, fontSize: '0.75rem' }}
                          >
                            Tickets
                          </Button>
                        ) : (
                          hideTicketList && (
                            <Button
                              size="small"
                              startIcon={<ViewSidebarIcon />}
                              onClick={() => setHideTicketList(false)}
                              sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, px: 1.25, fontSize: '0.8rem' }}
                            >
                              Afficher la liste
                            </Button>
                          )
                        )}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ml: 'auto' }}>
                          <Chip
                            label={selectedTicket.status === 'OPEN' ? 'Ouvert' : selectedTicket.status === 'IN_PROGRESS' ? 'En cours' : selectedTicket.status === 'RESOLVED' ? 'Résolu' : 'Fermé'}
                            size="small"
                            color={selectedTicket.status === 'OPEN' ? 'error' : selectedTicket.status === 'IN_PROGRESS' ? 'warning' : selectedTicket.status === 'RESOLVED' ? 'success' : 'default'}
                            sx={{ fontWeight: 800, height: { xs: 20, sm: 24 }, fontSize: { xs: '0.62rem', sm: '0.7rem' } }}
                          />
                          <Chip
                            label={`#${selectedTicket.id}`}
                            size="small"
                            variant="outlined"
                            sx={{ height: { xs: 20, sm: 24 }, fontSize: { xs: '0.62rem', sm: '0.7rem' }, fontWeight: 700 }}
                          />
                          <IconButton
                            size="small"
                            onClick={() => setIsFullscreen(prev => !prev)}
                            title={isFullscreen ? "Quitter plein écran" : "Plein écran large"}
                            sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5, width: { xs: 26, sm: 28 }, height: { xs: 26, sm: 28 } }}
                          >
                            {isFullscreen ? <FullscreenExitIcon sx={{ fontSize: { xs: 16, sm: 18 } }} /> : <FullscreenIcon sx={{ fontSize: { xs: 16, sm: 18 } }} />}
                          </IconButton>
                        </Box>
                      </Box>

                      {/* Ticket Title & Metadata */}
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary', fontSize: { xs: '0.9rem', sm: '1.2rem', lg: '1.35rem' }, lineHeight: 1.25 }}>
                          {selectedTicket.subject}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.25, fontSize: { xs: '0.7rem', sm: '0.78rem' } }}>
                          Client: <b>{selectedTicket.userName}</b> • Dossier: <b>{selectedTicket.companyId || 'Défaut'}</b> • {new Date(selectedTicket.createdAt).toLocaleString('fr-DZ', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                        </Typography>
                      </Box>

                      {/* Status Action Buttons */}
                      <Box sx={{ 
                        display: 'flex', 
                        gap: 0.5, 
                        alignItems: 'center', 
                        overflowX: 'auto',
                        pb: 0.25,
                        scrollbarWidth: 'none',
                        WebkitOverflowScrolling: 'touch',
                        '&::-webkit-scrollbar': { display: 'none' }
                      }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', mr: 0.25, flexShrink: 0, fontSize: '0.72rem' }}>
                          Statut :
                        </Typography>
                        <Button 
                          variant={selectedTicket.status === 'IN_PROGRESS' ? 'contained' : 'outlined'} 
                          size="small" 
                          color="warning" 
                          onClick={() => handleUpdateTicketStatus('IN_PROGRESS')}
                          sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700, height: 24, fontSize: '0.68rem', px: 1, flexShrink: 0 }}
                        >
                          En Cours
                        </Button>
                        <Button 
                          variant={selectedTicket.status === 'RESOLVED' ? 'contained' : 'outlined'} 
                          size="small" 
                          color="success" 
                          onClick={() => handleUpdateTicketStatus('RESOLVED')}
                          sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700, height: 24, fontSize: '0.68rem', px: 1, flexShrink: 0 }}
                        >
                          Résolu
                        </Button>
                        <Button 
                          variant={selectedTicket.status === 'CLOSED' ? 'contained' : 'outlined'} 
                          size="small" 
                          color="inherit" 
                          onClick={() => handleUpdateTicketStatus('CLOSED')}
                          sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700, height: 24, fontSize: '0.68rem', px: 1, flexShrink: 0 }}
                        >
                          Fermer
                        </Button>
                        {selectedTicket.status === 'CLOSED' && (
                          <Button 
                            variant="outlined" 
                            size="small" 
                            color="info" 
                            onClick={() => handleUpdateTicketStatus('OPEN')}
                            sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700, height: 24, fontSize: '0.68rem', px: 1, flexShrink: 0 }}
                          >
                            Ré-ouvrir
                          </Button>
                        )}
                      </Box>
                    </Box>
                    
                    {/* Messages Stream */}
                    <Box sx={{ 
                      flex: 1, 
                      overflowY: 'auto', 
                      WebkitOverflowScrolling: 'touch',
                      p: { xs: 1.25, sm: 2, md: 2.5 }, 
                      display: 'flex', 
                      flexDirection: 'column', 
                      gap: { xs: 1.25, sm: 1.75 }, 
                      bgcolor: '#f1f5f9' 
                    }}>
                      {selectedTicket.messages.map((msg: any) => (
                        <Box key={msg.id} sx={{ display: 'flex', flexDirection: 'column', alignItems: msg.isAdminResponse ? 'flex-end' : 'flex-start' }}>
                          <Box sx={{ 
                            maxWidth: { xs: '96%', sm: '85%', md: '80%', xl: '75%' }, 
                            p: { xs: 1.25, sm: 1.75 }, 
                            borderRadius: 2.5, 
                            bgcolor: msg.isAdminResponse ? '#00964b' : '#ffffff',
                            color: msg.isAdminResponse ? 'white' : 'text.primary',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                            border: msg.isAdminResponse ? 'none' : '1px solid #e2e8f0'
                          }}>
                            <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block', mb: 0.4, opacity: msg.isAdminResponse ? 0.9 : 0.75, color: msg.isAdminResponse ? '#e6f4ea' : 'text.secondary', fontSize: '0.72rem' }}>
                              {msg.isAdminResponse ? '👨‍💼 Support Super Admin' : (msg.senderName || selectedTicket.userName || 'Client')}
                            </Typography>
                            
                            {msg.message && (
                              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.5, fontSize: { xs: '0.82rem', sm: '0.9rem' } }}>
                                {msg.message}
                              </Typography>
                            )}

                            {/* Attachments rendering */}
                            {msg.attachments && msg.attachments.length > 0 && (
                              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, mt: msg.message ? 1 : 0 }}>
                                {msg.attachments.map((att: any, idx: number) => {
                                  const isPdf = att.type === 'application/pdf' || att.name?.toLowerCase().endsWith('.pdf') || att.dataUrl?.startsWith('data:application/pdf');
                                  return (
                                    <Box 
                                      key={idx} 
                                      sx={{ 
                                        display: 'flex', 
                                        alignItems: 'center', 
                                        gap: 1, 
                                        p: { xs: 0.75, sm: 1 }, 
                                        borderRadius: 2, 
                                        bgcolor: msg.isAdminResponse ? 'rgba(255,255,255,0.15)' : '#f8fafc', 
                                        border: '1px solid', 
                                        borderColor: msg.isAdminResponse ? 'rgba(255,255,255,0.2)' : 'divider' 
                                      }}
                                    >
                                      {isPdf ? (
                                        <>
                                          <PdfIcon sx={{ color: msg.isAdminResponse ? '#fee2e2' : '#ef4444', fontSize: { xs: 22, sm: 26 } }} />
                                          <Box sx={{ minWidth: 0, flex: 1 }}>
                                            <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.75rem' }}>
                                              {att.name}
                                            </Typography>
                                            <Typography variant="caption" sx={{ opacity: 0.8, fontSize: '9px' }}>
                                              PDF • {att.size ? (att.size / (1024 * 1024) >= 1 ? `${(att.size / (1024 * 1024)).toFixed(2)} Mo` : `${(att.size / 1024).toFixed(0)} Ko`) : ''}
                                            </Typography>
                                          </Box>
                                          <IconButton 
                                            size="small" 
                                            component="a" 
                                            href={att.dataUrl} 
                                            download={att.name} 
                                            sx={{ color: msg.isAdminResponse ? 'white' : 'inherit' }}
                                            title="Télécharger PDF"
                                          >
                                            <DownloadIcon fontSize="small" />
                                          </IconButton>
                                        </>
                                      ) : (
                                        <>
                                          <Box 
                                            component="img" 
                                            src={att.dataUrl} 
                                            alt={att.name} 
                                            onClick={() => setPreviewImage({ src: att.dataUrl, name: att.name })} 
                                            sx={{ width: { xs: 40, sm: 48 }, height: { xs: 40, sm: 48 }, borderRadius: 1.5, objectFit: 'cover', cursor: 'pointer', border: '1px solid rgba(0,0,0,0.1)' }} 
                                          />
                                          <Box sx={{ minWidth: 0, flex: 1 }}>
                                            <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.75rem' }}>
                                              {att.name}
                                            </Typography>
                                            <Typography variant="caption" sx={{ opacity: 0.8, fontSize: '9px' }}>
                                              Image • {att.size ? (att.size / (1024 * 1024) >= 1 ? `${(att.size / (1024 * 1024)).toFixed(2)} Mo` : `${(att.size / 1024).toFixed(0)} Ko`) : ''}
                                            </Typography>
                                          </Box>
                                          <IconButton 
                                            size="small" 
                                            onClick={() => setPreviewImage({ src: att.dataUrl, name: att.name })} 
                                            sx={{ color: msg.isAdminResponse ? 'white' : 'inherit' }}
                                            title="Agrandir"
                                          >
                                            <ZoomInIcon fontSize="small" />
                                          </IconButton>
                                          <IconButton 
                                            size="small" 
                                            component="a" 
                                            href={att.dataUrl} 
                                            download={att.name} 
                                            sx={{ color: msg.isAdminResponse ? 'white' : 'inherit' }}
                                            title="Télécharger image"
                                          >
                                            <DownloadIcon fontSize="small" />
                                          </IconButton>
                                        </>
                                      )}
                                    </Box>
                                  );
                                })}
                              </Box>
                            )}
                          </Box>
                          <Typography variant="caption" sx={{ mt: 0.4, color: 'text.secondary', fontSize: '0.68rem' }}>
                            {new Date(msg.createdAt).toLocaleString('fr-DZ', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                          </Typography>
                        </Box>
                      ))}
                      <div ref={messagesEndRef} />
                    </Box>

                    {/* Bottom Reply Box with Quick Canned Responses */}
                    <Box sx={{ p: { xs: 1, sm: 1.5 }, borderTop: '1px solid', borderColor: 'divider', display: 'flex', flexDirection: 'column', gap: 0.75, bgcolor: '#f8fafc' }}>
                      {/* Canned Quick Responses Chips */}
                      <Box sx={{ 
                        display: 'flex', 
                        gap: 0.5, 
                        alignItems: 'center', 
                        overflowX: 'auto', 
                        pb: 0.25,
                        scrollbarWidth: 'none',
                        WebkitOverflowScrolling: 'touch',
                        '&::-webkit-scrollbar': { display: 'none' }
                      }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.7rem' }}>
                          <QuickreplyIcon sx={{ fontSize: 14 }} /> Rapide :
                        </Typography>
                        {CANNED_RESPONSES.map((canned, idx) => (
                          <Chip
                            key={idx}
                            label={canned.slice(0, 28) + '...'}
                            size="small"
                            clickable
                            onClick={() => setReplyMessage(canned)}
                            sx={{ fontSize: '0.68rem', height: 24, flexShrink: 0, bgcolor: 'white', border: '1px solid', borderColor: 'divider' }}
                            title={canned}
                          />
                        ))}
                      </Box>

                      <input
                        type="file"
                        ref={adminFileInputRef}
                        style={{ display: 'none' }}
                        multiple
                        accept="image/*,application/pdf,.pdf"
                        onChange={(e) => {
                          handleAdminFilesSelected(e.target.files);
                          if (e.target) e.target.value = '';
                        }}
                      />

                      {/* Attachments preview list */}
                      {replyAttachments.length > 0 && (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {replyAttachments.map((att, idx) => (
                            <Chip
                              key={idx}
                              label={`${att.name} (${att.size ? (att.size / 1024).toFixed(0) + ' Ko' : ''})`}
                              size="small"
                              onDelete={() => setReplyAttachments(replyAttachments.filter((_, i) => i !== idx))}
                              icon={att.type?.includes('pdf') ? <PdfIcon sx={{ fontSize: 14 }} /> : <AttachFileIcon sx={{ fontSize: 14 }} />}
                              sx={{ bgcolor: 'white', border: '1px solid', borderColor: 'divider', height: 24, fontSize: '0.7rem' }}
                            />
                          ))}
                        </Box>
                      )}

                      {/* Reply Input Bar */}
                      <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'flex-end' }}>
                        <IconButton 
                          color="primary" 
                          onClick={() => adminFileInputRef.current?.click()}
                          sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, bgcolor: 'white', height: { xs: 38, sm: 42 }, width: { xs: 38, sm: 42 }, flexShrink: 0 }}
                          title="Joindre image ou PDF (max 2.5 Mo)"
                        >
                          <AttachFileIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
                        </IconButton>
                        <TextField 
                          fullWidth 
                          placeholder="Répondre au ticket..." 
                          multiline 
                          size="small"
                          minRows={1}
                          maxRows={3} 
                          value={replyMessage}
                          onChange={e => setReplyMessage(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter' && !e.shiftKey && !isMobile) {
                              e.preventDefault();
                              handleReplyTicket();
                            }
                          }}
                          sx={{ 
                            '& .MuiOutlinedInput-root': { 
                              bgcolor: 'white', 
                              borderRadius: 2,
                              fontSize: { xs: '0.85rem', sm: '0.9rem' },
                              p: { xs: 1, sm: 1.25 }
                            } 
                          }}
                        />
                        <Button 
                          variant="contained" 
                          endIcon={sendingReply ? <CircularProgress size={14} sx={{ color: 'white' }} /> : <SendIcon sx={{ fontSize: 16 }} />} 
                          disabled={(!replyMessage.trim() && replyAttachments.length === 0) || sendingReply}
                          onClick={handleReplyTicket}
                          sx={{ 
                            borderRadius: 2, 
                            px: { xs: 1.5, sm: 2.25 }, 
                            height: { xs: 38, sm: 42 }, 
                            fontWeight: 700,
                            flexShrink: 0,
                            minWidth: { xs: 38, sm: 90 },
                            fontSize: { xs: '0.75rem', sm: '0.85rem' }
                          }}
                        >
                          {sendingReply ? '' : (isMobile ? '' : 'Envoyer')}
                        </Button>
                      </Box>
                    </Box>
                  </>
                ) : (
                  <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'text.disabled', p: 4, textAlign: 'center' }}>
                    <HelpIcon sx={{ fontSize: 48, mb: 1.5, opacity: 0.4 }} />
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                      Sélectionnez un ticket pour afficher la conversation
                    </Typography>
                    <Typography variant="caption" sx={{ mt: 0.5 }}>
                      Vous pourrez répondre au client, joindre des fichiers justificatifs et changer le statut du ticket.
                    </Typography>
                  </Box>
                )}
              </Paper>
            )}
          </Box>
        </Box>
      )}

      {/* TAB 5: CLOUDFLARE SERVICE & EDGE INFRASTRUCTURE */}
      {tabIndex === 5 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <CloudflareServiceManager />
        </Box>
      )}

      {/* Image Preview Lightbox */}
      <Dialog
        open={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        maxWidth="md"
        sx={{ '& .MuiDialog-paper': { bgcolor: 'transparent', boxShadow: 'none', overflow: 'hidden' } }}
      >
        <Box sx={{ position: 'relative', bgcolor: '#0f172a', borderRadius: 3, p: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', mb: 1.5, color: 'white' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'white' }}>
              {previewImage?.name}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              {previewImage && (
                <IconButton
                  size="small"
                  component="a"
                  href={previewImage.src}
                  download={previewImage.name}
                  sx={{ color: 'white', bgcolor: 'rgba(255,255,255,0.1)' }}
                  title="Télécharger"
                >
                  <DownloadIcon fontSize="small" />
                </IconButton>
              )}
              <IconButton
                size="small"
                onClick={() => setPreviewImage(null)}
                sx={{ color: 'white', bgcolor: 'rgba(255,255,255,0.1)' }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>
          <Box
            component="img"
            src={previewImage?.src}
            alt={previewImage?.name}
            sx={{
              maxWidth: '100%',
              maxHeight: '75vh',
              objectFit: 'contain',
              borderRadius: 2
            }}
          />
        </Box>
      </Dialog>

    </Box>
  );
}
