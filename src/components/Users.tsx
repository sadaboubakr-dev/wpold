import React, { useState, useEffect } from 'react';
import { User, UserRole, CustomRole, UserSubscription, SaaSPlatformSettings } from '../types';
import RolesManager from './RolesManager';
import { useAuth } from '../contexts/AuthContext';
import { parseJsonSafe } from '../utils/apiUtils';

import {
  Box,
  Typography,
  Tabs,
  Tab,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  TextField,
  InputAdornment,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  CircularProgress,
  Alert,
  AlertTitle,
  Fade,
  Card,
  CardContent,
  Divider,
  LinearProgress,
  Stack
} from '@mui/material';

import {
  People as UsersIcon,
  PersonAdd as PersonAddIcon,
  DeleteOutlined as DeleteIcon,
  Security as SecurityIcon,
  Person as PersonIcon,
  EmailOutlined as EmailIcon,
  LockOutlined as LockIcon,
  Visibility,
  VisibilityOff,
  CalendarTodayOutlined as CalendarIcon,
  WarningAmberRounded as WarningIcon,
  Close as CloseIcon,
  CheckCircleOutlined as CheckIcon,
  PhoneOutlined as PhoneIcon,
  FlashOn as FlashOnIcon,
  AutoAwesome as SparklesIcon
} from '@mui/icons-material';

// Helper to generate consistent avatar background colors
function getAvatarColor(name: string) {
  const colors = ['#00964b', '#1976d2', '#9c27b0', '#ed6c02', '#0288d1', '#7b1fa2', '#2e7d32', '#d32f2f'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

interface UsersProps {
  subscription?: UserSubscription;
  saasSettings?: SaaSPlatformSettings;
  onOpenUpgradeModal?: (msg?: string) => void;
}

export default function Users({
  subscription,
  saasSettings,
  onOpenUpgradeModal
}: UsersProps = {}) {
  const [usersList, setUsersList] = useState<User[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [activeTab, setActiveTab] = useState<'users' | 'roles'>('users');
  const [availableRoles, setAvailableRoles] = useState<CustomRole[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const { token, user: currentUser } = useAuth();

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('ACCOUNTANT');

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

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users', {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data && data.success) {
        setUsersList(data.users);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    fetchAvailableRoles();
  }, [currentUser]);

  const fetchAvailableRoles = async () => {
    try {
      const res = await fetch('/api/roles', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success) {
        let filteredRoles = data.roles;
        
        // Only Super Admin can see and assign SUPER_ADMIN role
        if (currentUser?.role !== 'SUPER_ADMIN') {
          filteredRoles = filteredRoles.filter((r: any) => r.id !== 'SUPER_ADMIN' && r.id !== 'ADMIN');
        }
        setAvailableRoles(filteredRoles);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, email, phone: phone.trim() || undefined, password, role })
      });
      const data = await parseJsonSafe<any>(res);
      if (res.status === 403 && data?.upgradeRequired) {
        if (onOpenUpgradeModal) {
          onOpenUpgradeModal(data.error);
        } else {
          window.dispatchEvent(new CustomEvent("upgrade-required", { detail: data }));
        }
        setFeedback({ type: 'error', message: data.error || 'Limite d\'utilisateurs atteinte' });
        return;
      }
      if (res.ok && data && data.success) {
        setUsersList(data.users);
        setIsCreating(false);
        setName(''); 
        setEmail(''); 
        setPhone('');
        setPassword(''); 
        setRole('ACCOUNTANT');
        setFeedback({ type: 'success', message: 'Utilisateur créé avec succès !' });
      } else {
        setFeedback({ type: 'error', message: data?.error || 'Erreur lors de la création' });
      }
    } catch (e) {
      console.error(e);
      setFeedback({ type: 'error', message: 'Erreur réseau lors de la création' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = (id: string, userName: string) => {
    setConfirmState({
      isOpen: true,
      title: 'Supprimer l\'utilisateur',
      message: `Êtes-vous sûr de vouloir supprimer l'utilisateur "${userName}" ? Cette action est irréversible.`,
      onConfirm: async () => {
        setConfirmState(prev => ({ ...prev, isOpen: false }));
        try {
          const res = await fetch(`/api/users/${id}`, {
            method: 'DELETE',
            headers: { 
              'Authorization': `Bearer ${token}`,
              'Accept': 'application/json'
            }
          });
          const data = await parseJsonSafe<any>(res);
          if (res.ok && data && data.success) {
            setUsersList(data.users);
            setFeedback({ type: 'success', message: 'Utilisateur supprimé avec succès' });
          } else {
            setFeedback({ type: 'error', message: data?.error || 'Erreur lors de la suppression' });
          }
        } catch (e) {
          console.error(e);
          setFeedback({ type: 'error', message: 'Erreur réseau lors de la suppression' });
        }
      }
    });
  };

  const handleUpdateRole = async (id: string, newRole: UserRole) => {
    try {
      const res = await fetch(`/api/users/${id}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        },
        body: JSON.stringify({ role: newRole })
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data && data.success) {
        setUsersList(data.users);
        setFeedback({ type: 'success', message: 'Rôle mis à jour avec succès' });
      } else {
        setFeedback({ type: 'error', message: data?.error || 'Erreur lors de la mise à jour du rôle' });
      }
    } catch (e) {
      console.error(e);
      setFeedback({ type: 'error', message: 'Erreur réseau lors de la mise à jour du rôle' });
    }
  };

  if (currentUser?.role !== 'ADMIN' && currentUser?.role !== 'SUPER_ADMIN') {
    return (
      <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}>
        <Alert severity="error" sx={{ maxWidth: 600, width: '100%', borderRadius: 3 }}>
          Vous n'avez pas l'autorisation d'accéder à la gestion des utilisateurs.
        </Alert>
      </Box>
    );
  }

  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';
  const plans = saasSettings?.plans || [];
  const activePlanId = subscription?.planId || 'free';
  const currentPlan = plans.find(p => p.id === activePlanId) || plans[0];
  const maxUsers = subscription?.customMaxUsers ?? currentPlan?.maxUsers ?? 1;
  const countUsers = usersList.length;
  const isAtUserLimit = !isSuperAdmin && maxUsers !== -1 && countUsers >= maxUsers;

  return (
    <Box sx={{ p: { xs: 2, sm: 3, md: 4 }, maxWidth: 1280, mx: 'auto' }}>
      
      {/* Page Header */}
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'stretch', sm: 'center' }, justifyContent: 'space-between', gap: 2, mb: 3 }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <UsersIcon sx={{ color: 'primary.main', fontSize: { xs: 28, sm: 32 } }} />
            <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: '-0.02em', fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>
              Gestion des Utilisateurs et Rôles
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, fontSize: { xs: '0.8125rem', sm: '0.875rem' } }}>
            Créez et gérez les comptes, attributions et permissions
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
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
                borderColor: isAtUserLimit ? 'warning.main' : 'divider',
                bgcolor: isAtUserLimit
                  ? (theme) => (theme.palette.mode === 'dark' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(245, 158, 11, 0.08)')
                  : 'background.paper'
              }}
            >
              <FlashOnIcon
                sx={{
                  fontSize: 18,
                  color: isAtUserLimit ? 'warning.main' : 'primary.main'
                }}
              />
              <Box sx={{ minWidth: 100 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.primary' }}>
                    Équipe : {countUsers} / {maxUsers === -1 ? 'Illimités' : maxUsers}
                  </Typography>
                  <Chip
                    label={currentPlan?.name?.split(' ')[0] || 'Plan'}
                    size="small"
                    color={isAtUserLimit ? 'warning' : 'default'}
                    variant={isAtUserLimit ? 'filled' : 'outlined'}
                    sx={{ height: 18, fontSize: '0.625rem', fontWeight: 800 }}
                  />
                </Box>
                {maxUsers !== -1 && (
                  <LinearProgress
                    variant="determinate"
                    value={Math.min(100, (countUsers / maxUsers) * 100)}
                    color={isAtUserLimit ? 'warning' : 'primary'}
                    sx={{ height: 4, borderRadius: 2, mt: 0.5 }}
                  />
                )}
              </Box>
            </Paper>
          )}

          {activeTab === 'users' && (
            <Button
              variant={isCreating ? "outlined" : "contained"}
              color={isCreating ? "inherit" : "primary"}
              startIcon={isCreating ? <CloseIcon /> : <PersonAddIcon />}
              onClick={() => {
                if (!isCreating && isAtUserLimit) {
                  if (onOpenUpgradeModal) {
                    onOpenUpgradeModal(`Vous avez atteint la limite de ${maxUsers} utilisateur(s) sur votre forfait actuel (${currentPlan?.name || 'Gratuit'}).`);
                  } else {
                    window.dispatchEvent(new CustomEvent("upgrade-required", {
                      detail: {
                        error: `Vous avez atteint la limite de ${maxUsers} utilisateur(s) sur votre forfait actuel (${currentPlan?.name || 'Gratuit'}).`,
                        limitType: 'users',
                        currentLimit: maxUsers,
                        currentPlan: currentPlan?.name
                      }
                    }));
                  }
                  return;
                }
                setIsCreating(!isCreating);
                setFeedback(null);
              }}
              sx={{
                borderRadius: 2.5,
                px: 2.5,
                py: 1.2,
                minHeight: 44,
                width: { xs: '100%', sm: 'auto' },
                fontWeight: 700,
                boxShadow: isCreating ? 'none' : '0 4px 12px rgba(0, 150, 75, 0.25)',
                textTransform: 'none'
              }}
            >
              {isCreating ? 'Annuler' : 'Nouvel Utilisateur'}
            </Button>
          )}
        </Box>
      </Box>

      {/* Subscription Limit Warning Banner for Users using MUI Alert */}
      {isAtUserLimit && !isCreating && activeTab === 'users' && (
        <Alert
          severity="warning"
          variant="outlined"
          icon={<FlashOnIcon fontSize="medium" sx={{ color: 'warning.main' }} />}
          sx={{
            mb: 3,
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
                Plafond d'utilisateurs atteint ({countUsers} / {maxUsers})
              </AlertTitle>
              <Chip
                label={currentPlan?.name || 'Plan Gratuit'}
                size="small"
                color="warning"
                sx={{ height: 20, fontSize: '0.6875rem', fontWeight: 800 }}
              />
            </Box>
            <Typography variant="body2" sx={{ color: 'text.secondary', maxWidth: 700, lineHeight: 1.5 }}>
              Votre forfait actuel ne vous permet plus d'ajouter de nouveaux collaborateurs ou comptables. Passez à une formule supérieure pour débloquer le travail d'équipe.
            </Typography>
          </Box>

          <Button
            variant="contained"
            color="warning"
            size="medium"
            startIcon={<SparklesIcon />}
            onClick={() => {
              if (onOpenUpgradeModal) {
                onOpenUpgradeModal(`Votre formule (${currentPlan?.name}) est limitée à ${maxUsers} collaborateur(s). Choisissez une formule supérieure pour inviter votre équipe.`);
              } else {
                window.dispatchEvent(new CustomEvent("upgrade-required", {
                  detail: {
                    error: `Votre formule (${currentPlan?.name}) est limitée à ${maxUsers} collaborateur(s).`,
                    limitType: 'users',
                    currentLimit: maxUsers,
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
          </Button>
        </Alert>
      )}

      {/* Navigation Tabs */}
      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, mb: 3, p: 0.5, bgcolor: 'background.paper', width: { xs: '100%', sm: 'fit-content' } }}>
        <Tabs
          value={activeTab}
          onChange={(_, val) => {
            setActiveTab(val);
            setIsCreating(false);
            setFeedback(null);
          }}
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
                color: '#ffffff !important',
              }
            },
            '& .MuiTabs-indicator': {
              display: 'none'
            }
          }}
        >
          <Tab value="users" label={`Utilisateurs (${usersList.length})`} icon={<UsersIcon sx={{ fontSize: 18 }} />} iconPosition="start" />
          <Tab value="roles" label="Rôles & Permissions" icon={<SecurityIcon sx={{ fontSize: 18 }} />} iconPosition="start" />
        </Tabs>
      </Paper>

      {/* Feedback Banner */}
      {feedback && (
        <Fade in={Boolean(feedback)}>
          <Alert 
            severity={feedback.type} 
            onClose={() => setFeedback(null)}
            sx={{ mb: 3, borderRadius: 2.5 }}
          >
            {feedback.message}
          </Alert>
        </Fade>
      )}

      {/* Content depending on Active Tab */}
      {activeTab === 'roles' ? (
        <RolesManager />
      ) : (
        <>
          {/* Create User Form Section */}
          {isCreating && (
            <Fade in={isCreating}>
              <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, mb: 4, bgcolor: 'background.paper' }}>
                <CardContent sx={{ p: { xs: 2, sm: 3.5 } }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2.5 }}>
                    <Avatar sx={{ bgcolor: 'primary.light', color: 'primary.main', width: 36, height: 36 }}>
                      <PersonAddIcon fontSize="small" />
                    </Avatar>
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, fontSize: { xs: '0.95rem', sm: '1.1rem' } }}>
                        Créer un nouvel utilisateur
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                        Renseignez les détails du compte et attribuez un rôle
                      </Typography>
                    </Box>
                  </Box>

                  <Box component="form" onSubmit={handleCreate}>
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
                      
                      {/* Full Name */}
                      <TextField
                        required
                        fullWidth
                        label="Nom complet"
                        placeholder="Ex: Ahmed Benali"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        slotProps={{
                          input: {
                            startAdornment: (
                              <InputAdornment position="start">
                                <PersonIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                              </InputAdornment>
                            ),
                          }
                        }}
                        sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
                      />

                      {/* Email */}
                      <TextField
                        required
                        type="email"
                        fullWidth
                        label="Adresse email"
                        placeholder="ahmed@example.dz"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        slotProps={{
                          input: {
                            startAdornment: (
                              <InputAdornment position="start">
                                <EmailIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                              </InputAdornment>
                            ),
                          }
                        }}
                        sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
                      />

                      {/* Phone */}
                      <TextField
                        type="tel"
                        fullWidth
                        label="Numéro de téléphone (+213)"
                        placeholder="0550 12 34 56"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        slotProps={{
                          input: {
                            startAdornment: (
                              <InputAdornment position="start">
                                <PhoneIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                              </InputAdornment>
                            ),
                          }
                        }}
                        sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
                      />

                      {/* Password */}
                      <TextField
                        required
                        type={showPassword ? 'text' : 'password'}
                        fullWidth
                        label="Mot de passe"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        slotProps={{
                          input: {
                            startAdornment: (
                              <InputAdornment position="start">
                                <LockIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                              </InputAdornment>
                            ),
                            endAdornment: (
                              <InputAdornment position="end">
                                <IconButton
                                  size="small"
                                  onClick={() => setShowPassword(!showPassword)}
                                  edge="end"
                                  sx={{ minWidth: 40, minHeight: 40 }}
                                >
                                  {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                                </IconButton>
                              </InputAdornment>
                            )
                          }
                        }}
                        sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
                      />

                      {/* Role Select */}
                      <FormControl fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}>
                        <InputLabel id="role-select-label">Rôle attribué</InputLabel>
                        <Select
                          labelId="role-select-label"
                          value={role}
                          label="Rôle attribué"
                          onChange={(e) => setRole(e.target.value as UserRole)}
                          startAdornment={
                            <InputAdornment position="start">
                              <SecurityIcon sx={{ color: 'text.secondary', fontSize: 20, mr: 0.5 }} />
                            </InputAdornment>
                          }
                        >
                          {availableRoles.map((r) => (
                            <MenuItem key={r.id} value={r.id}>
                              {r.name}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Box>

                    {/* Actions */}
                    <Box sx={{ 
                      display: 'flex', 
                      flexDirection: { xs: 'column-reverse', sm: 'row' },
                      justifyContent: 'flex-end', 
                      gap: 1.5, 
                      mt: 3, 
                      pt: 2, 
                      borderTop: '1px solid', 
                      borderColor: 'divider' 
                    }}>
                      <Button
                        variant="outlined"
                        color="inherit"
                        onClick={() => setIsCreating(false)}
                        sx={{ 
                          borderRadius: 2.5, 
                          px: 3, 
                          py: 1.2,
                          minHeight: 44,
                          width: { xs: '100%', sm: 'auto' },
                          textTransform: 'none', 
                          fontWeight: 600 
                        }}
                      >
                        Annuler
                      </Button>
                      <Button
                        type="submit"
                        variant="contained"
                        color="primary"
                        disabled={isLoading}
                        startIcon={isLoading ? <CircularProgress size={18} color="inherit" /> : <CheckIcon />}
                        sx={{ 
                          borderRadius: 2.5, 
                          px: 3.5, 
                          py: 1.2,
                          minHeight: 44,
                          width: { xs: '100%', sm: 'auto' },
                          textTransform: 'none', 
                          fontWeight: 700 
                        }}
                      >
                        {isLoading ? 'Création...' : "Créer l'utilisateur"}
                      </Button>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Fade>
          )}

          {/* Mobile View: Clean, touch-friendly User Cards (< md) */}
          <Box sx={{ display: { xs: 'flex', md: 'none' }, flexDirection: 'column', gap: 2 }}>
            {usersList.map((u) => {
              const isSelf = currentUser?.id === u.id;
              const initial = (u.name || u.email || '?').charAt(0).toUpperCase();
              const avatarBg = getAvatarColor(u.name || u.email);

              return (
                <Card
                  key={u.id}
                  elevation={0}
                  sx={{
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 3,
                    bgcolor: 'background.paper',
                    p: 2
                  }}
                >
                  {/* Top user header */}
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Avatar
                        sx={{
                          bgcolor: avatarBg,
                          color: '#ffffff',
                          fontWeight: 800,
                          width: 44,
                          height: 44,
                          fontSize: '1.05rem',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.12)'
                        }}
                      >
                        {initial}
                      </Avatar>
                      <Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary', fontSize: '0.95rem' }}>
                            {u.name}
                          </Typography>
                          {isSelf && (
                            <Chip
                              label="Vous"
                              size="small"
                              color="primary"
                              variant="outlined"
                              sx={{ height: 20, fontSize: '0.675rem', fontWeight: 800, borderRadius: 1.5 }}
                            />
                          )}
                        </Box>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5, wordBreak: 'break-all' }}>
                          <EmailIcon sx={{ fontSize: 13 }} />
                          {u.email}
                        </Typography>
                        {u.phone && (
                          <Typography variant="caption" sx={{ color: 'emerald.600', display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.25, fontWeight: 600 }}>
                            <PhoneIcon sx={{ fontSize: 13, color: 'success.main' }} />
                            {u.phone}
                          </Typography>
                        )}
                      </Box>
                    </Box>

                    {/* Delete action on mobile */}
                    {!isSelf && (
                      <IconButton
                        size="medium"
                        color="error"
                        onClick={() => handleDelete(u.id, u.name || u.email)}
                        sx={{
                          bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(211, 47, 47, 0.1)' : 'rgba(211, 47, 47, 0.06)',
                          width: 40,
                          height: 40,
                          '&:hover': {
                            bgcolor: 'error.main',
                            color: '#ffffff'
                          }
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    )}
                  </Box>

                  <Divider sx={{ my: 1.5 }} />

                  {/* Role Selector & Date on mobile */}
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <Box>
                      <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.5, textTransform: 'uppercase', fontSize: '0.7rem' }}>
                        Rôle & Permissions
                      </Typography>
                      <FormControl size="small" fullWidth>
                        <Select
                          value={u.role}
                          onChange={(e) => handleUpdateRole(u.id, e.target.value as UserRole)}
                          disabled={isSelf}
                          sx={{
                            borderRadius: 2,
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            minHeight: 42,
                            bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : '#f8fafc'
                          }}
                        >
                          {availableRoles.some(r => r.id === u.role)
                            ? availableRoles.map((r) => (
                                <MenuItem key={r.id} value={r.id} sx={{ fontSize: '0.85rem' }}>
                                  {r.name}
                                </MenuItem>
                              ))
                            : [
                                <MenuItem key={u.role} value={u.role} sx={{ fontSize: '0.85rem' }}>
                                  {u.role === 'SUPER_ADMIN' ? 'Super Administrateur' : u.role === 'ADMIN' ? 'Administrateur' : u.role}
                                </MenuItem>,
                                ...availableRoles.map((r) => (
                                  <MenuItem key={r.id} value={r.id} sx={{ fontSize: '0.85rem' }}>
                                    {r.name}
                                  </MenuItem>
                                ))
                              ]
                          }
                        </Select>
                      </FormControl>
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pt: 0.5 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, color: 'text.secondary' }}>
                        <CalendarIcon sx={{ fontSize: 15, opacity: 0.7 }} />
                        <Typography variant="caption" sx={{ fontSize: '0.75rem' }}>
                          Créé le {new Date(u.createdAt).toLocaleDateString('fr-DZ', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                </Card>
              );
            })}

            {usersList.length === 0 && (
              <Paper elevation={0} sx={{ p: 4, textAlign: 'center', border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
                <UsersIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
                <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  Aucun utilisateur trouvé
                </Typography>
              </Paper>
            )}
          </Box>

          {/* Desktop & Tablet Table View (>= md) */}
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
              <Table sx={{ minWidth: 650 }}>
                <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 800, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary', py: 2 }}>
                      Utilisateur
                    </TableCell>
                    <TableCell sx={{ fontWeight: 800, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary', py: 2 }}>
                      Rôle & Permissions
                    </TableCell>
                    <TableCell sx={{ fontWeight: 800, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary', py: 2 }}>
                      Date de création
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary', py: 2 }}>
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {usersList.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    const initial = (u.name || u.email || '?').charAt(0).toUpperCase();
                    const avatarBg = getAvatarColor(u.name || u.email);

                    return (
                      <TableRow
                        key={u.id}
                        hover
                        sx={{
                          transition: 'background-color 0.15s',
                          '&:last-child td, &:last-child th': { border: 0 }
                        }}
                      >
                        {/* User Identity */}
                        <TableCell sx={{ py: 2.2 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Avatar
                              sx={{
                                bgcolor: avatarBg,
                                color: '#ffffff',
                                fontWeight: 800,
                                width: 40,
                                height: 40,
                                fontSize: '1rem',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.12)'
                              }}
                            >
                              {initial}
                            </Avatar>
                            <Box>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                                  {u.name}
                                </Typography>
                                {isSelf && (
                                  <Chip
                                    label="Vous"
                                    size="small"
                                    color="primary"
                                    variant="outlined"
                                    sx={{ height: 20, fontSize: '0.7rem', fontWeight: 800, borderRadius: 1.5 }}
                                  />
                                )}
                              </Box>
                              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <EmailIcon sx={{ fontSize: 13 }} />
                                {u.email}
                              </Typography>
                              {u.phone && (
                                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.25, fontWeight: 500 }}>
                                  <PhoneIcon sx={{ fontSize: 13, color: 'success.main' }} />
                                  {u.phone}
                                </Typography>
                              )}
                            </Box>
                          </Box>
                        </TableCell>

                        {/* Role Selector / Display */}
                        <TableCell sx={{ py: 2.2 }}>
                          <FormControl size="small" sx={{ minWidth: 160 }}>
                            <Select
                              value={u.role}
                              onChange={(e) => handleUpdateRole(u.id, e.target.value as UserRole)}
                              disabled={isSelf}
                              sx={{
                                borderRadius: 2,
                                fontSize: '0.8125rem',
                                fontWeight: 600,
                                bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                                '& .MuiOutlinedInput-notchedOutline': {
                                  borderColor: 'divider',
                                }
                              }}
                            >
                              {availableRoles.some(r => r.id === u.role)
                                ? availableRoles.map((r) => (
                                    <MenuItem key={r.id} value={r.id} sx={{ fontSize: '0.85rem' }}>
                                      {r.name}
                                    </MenuItem>
                                  ))
                                : [
                                    <MenuItem key={u.role} value={u.role} sx={{ fontSize: '0.85rem' }}>
                                      {u.role === 'SUPER_ADMIN' ? 'Super Administrateur' : u.role === 'ADMIN' ? 'Administrateur' : u.role}
                                    </MenuItem>,
                                    ...availableRoles.map((r) => (
                                      <MenuItem key={r.id} value={r.id} sx={{ fontSize: '0.85rem' }}>
                                        {r.name}
                                      </MenuItem>
                                    ))
                                  ]
                              }
                            </Select>
                          </FormControl>
                        </TableCell>

                        {/* Creation Date */}
                        <TableCell sx={{ py: 2.2 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
                            <CalendarIcon sx={{ fontSize: 16, opacity: 0.7 }} />
                            <Typography variant="body2" sx={{ fontSize: '0.8125rem' }}>
                              {new Date(u.createdAt).toLocaleDateString('fr-DZ', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              })}
                            </Typography>
                          </Box>
                        </TableCell>

                        {/* Actions */}
                        <TableCell align="right" sx={{ py: 2.2 }}>
                          {!isSelf ? (
                            <Tooltip title="Supprimer cet utilisateur" arrow>
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => handleDelete(u.id, u.name || u.email)}
                                sx={{
                                  bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(211, 47, 47, 0.1)' : 'rgba(211, 47, 47, 0.05)',
                                  '&:hover': {
                                    bgcolor: 'error.main',
                                    color: '#ffffff'
                                  }
                                }}
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          ) : (
                            <Typography variant="caption" sx={{ color: 'text.disabled', fontStyle: 'italic' }}>
                              Session active
                            </Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {usersList.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} sx={{ py: 8, textAlign: 'center' }}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5 }}>
                          <UsersIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
                          <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                            Aucun utilisateur trouvé
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                            Cliquez sur "Nouvel Utilisateur" pour créer votre premier compte
                          </Typography>
                        </Box>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </>
      )}

      {/* Confirmation Dialog (MUI) */}
      <Dialog
        open={confirmState.isOpen}
        onClose={() => setConfirmState(prev => ({ ...prev, isOpen: false }))}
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
          {confirmState.title}
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>
            {confirmState.message}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, pt: 1, gap: 1 }}>
          <Button
            variant="outlined"
            color="inherit"
            onClick={() => setConfirmState(prev => ({ ...prev, isOpen: false }))}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
          >
            Annuler
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={confirmState.onConfirm}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, px: 2.5 }}
          >
            Confirmer la suppression
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
