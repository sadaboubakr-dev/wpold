import React, { useState, useEffect } from 'react';
import { User, UserRole, CustomRole } from '../types';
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
  Fade,
  Card,
  CardContent,
  Divider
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
  PhoneOutlined as PhoneIcon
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

export default function Users() {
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

        {activeTab === 'users' && (
          <Button
            variant={isCreating ? "outlined" : "contained"}
            color={isCreating ? "inherit" : "primary"}
            startIcon={isCreating ? <CloseIcon /> : <PersonAddIcon />}
            onClick={() => {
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
