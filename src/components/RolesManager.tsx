import React, { useState, useEffect } from 'react';
import { CustomRole } from '../types';
import { parseJsonSafe } from '../utils/apiUtils';

import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  Checkbox,
  Chip,
  IconButton,
  Tooltip,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Avatar,
  Paper,
  Fade
} from '@mui/material';

import {
  Security as SecurityIcon,
  Add as AddIcon,
  DeleteOutlined as DeleteIcon,
  EditOutlined as EditIcon,
  Close as CloseIcon,
  CheckCircleOutlined as CheckIcon,
  WarningAmberRounded as WarningIcon,
  ShieldOutlined as ShieldOutlineIcon
} from '@mui/icons-material';

export default function RolesManager() {
  const [roles, setRoles] = useState<CustomRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  const [isCreating, setIsCreating] = useState(false);
  const [editingRole, setEditingRole] = useState<CustomRole | null>(null);
  
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  
  // Available permissions
  const AVAILABLE_PERMS = [
    { id: 'MANAGE_COMPANY', label: 'Gérer les sociétés' },
    { id: 'MANAGE_USERS', label: 'Gérer les utilisateurs' },
    { id: 'MANAGE_ACCOUNTING', label: 'Gestion comptable (saisie, factures)' },
    { id: 'VIEW_REPORTS', label: 'Voir les rapports' },
    { id: '*', label: 'Accès Total (Administrateur)' }
  ];
  
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);

  // Confirmation modal state
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    roleId: string;
    roleName: string;
  }>({
    isOpen: false,
    roleId: '',
    roleName: ''
  });

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/roles', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success) {
        setRoles(data.roles);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setIsSaving(true);
    try {
      const url = editingRole ? `/api/roles/${editingRole.id}` : '/api/roles';
      const method = editingRole ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ name, description, permissions: selectedPerms })
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success) {
        setRoles(data.roles);
        setIsCreating(false);
        setEditingRole(null);
        resetForm();
        setSuccessMsg(editingRole ? 'Rôle mis à jour avec succès' : 'Nouveau rôle créé avec succès');
      } else {
        setErrorMsg(data?.error || 'Erreur lors de l\'enregistrement');
      }
    } catch (err) {
      setErrorMsg('Erreur réseau lors de l\'enregistrement');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/roles/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success) {
        setRoles(data.roles);
        setSuccessMsg('Rôle supprimé avec succès');
      } else {
        setErrorMsg(data?.error || 'Erreur lors de la suppression');
      }
    } catch (err) {
      setErrorMsg('Erreur réseau lors de la suppression');
    } finally {
      setConfirmState({ isOpen: false, roleId: '', roleName: '' });
    }
  };

  const resetForm = () => {
    setName('');
    setDescription('');
    setSelectedPerms([]);
  };

  const togglePerm = (permId: string) => {
    setSelectedPerms(prev => 
      prev.includes(permId) ? prev.filter(p => p !== permId) : [...prev, permId]
    );
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
        <CircularProgress size={36} color="primary" />
      </Box>
    );
  }

  return (
    <Box sx={{ spaceY: 3 }}>
      {/* Header Bar */}
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, gap: 2, mb: 3 }}>
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary', display: 'flex', alignItems: 'center', gap: 1, fontSize: { xs: '1.05rem', sm: '1.15rem' } }}>
            <SecurityIcon sx={{ color: 'primary.main', fontSize: { xs: 20, sm: 22 } }} />
            Gestion des Rôles et Permissions
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: { xs: '0.8rem', sm: '0.85rem' } }}>
            Définissez les niveaux d'accès aux modules pour chaque profil utilisateur
          </Typography>
        </Box>

        <Button
          variant={(isCreating || editingRole) ? "outlined" : "contained"}
          color={(isCreating || editingRole) ? "inherit" : "primary"}
          startIcon={(isCreating || editingRole) ? <CloseIcon /> : <AddIcon />}
          onClick={() => {
            if (isCreating || editingRole) {
              setIsCreating(false);
              setEditingRole(null);
            } else {
              resetForm();
              setIsCreating(true);
            }
            setErrorMsg('');
            setSuccessMsg('');
          }}
          sx={{
            borderRadius: 2.5,
            px: 2.5,
            py: 1.2,
            minHeight: 44,
            width: { xs: '100%', sm: 'auto' },
            fontWeight: 700,
            textTransform: 'none'
          }}
        >
          {(isCreating || editingRole) ? 'Annuler' : 'Nouveau Rôle'}
        </Button>
      </Box>

      {/* Status Messages */}
      {errorMsg && (
        <Alert severity="error" onClose={() => setErrorMsg('')} sx={{ mb: 3, borderRadius: 2.5 }}>
          {errorMsg}
        </Alert>
      )}

      {successMsg && (
        <Alert severity="success" onClose={() => setSuccessMsg('')} sx={{ mb: 3, borderRadius: 2.5 }}>
          {successMsg}
        </Alert>
      )}

      {/* Role Creation / Edit Form */}
      {(isCreating || editingRole) && (
        <Fade in={Boolean(isCreating || editingRole)}>
          <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, mb: 4, bgcolor: 'background.paper' }}>
            <CardContent sx={{ p: { xs: 2, sm: 3.5 } }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2.5 }}>
                <Avatar sx={{ bgcolor: 'primary.light', color: 'primary.main', width: 36, height: 36 }}>
                  <ShieldOutlineIcon fontSize="small" />
                </Avatar>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, fontSize: { xs: '0.95rem', sm: '1.1rem' } }}>
                    {editingRole ? 'Modifier le Rôle' : 'Créer un nouveau Rôle'}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                    Configurez le nom, la description et cochez les permissions accordées
                  </Typography>
                </Box>
              </Box>

              <Box component="form" onSubmit={handleSave}>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
                  <TextField
                    required
                    fullWidth
                    label="Nom du rôle"
                    placeholder="Ex: Comptable Senior"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
                  />

                  <TextField
                    fullWidth
                    label="Description"
                    placeholder="Ex: Accès complet aux écritures et bilans..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
                  />
                </Box>

                <Box sx={{ my: 3 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>
                    Permissions accordées
                  </Typography>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
                    {AVAILABLE_PERMS.map((p) => {
                      const isChecked = selectedPerms.includes(p.id);
                      return (
                        <Paper
                          key={p.id}
                          elevation={0}
                          onClick={() => togglePerm(p.id)}
                          sx={{
                            p: 1.75,
                            minHeight: 48,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.5,
                            borderRadius: 2.5,
                            border: '1px solid',
                            borderColor: isChecked ? 'primary.main' : 'divider',
                            bgcolor: isChecked ? 'rgba(0, 150, 75, 0.05)' : 'transparent',
                            cursor: 'pointer',
                            transition: 'all 0.15s',
                            '&:hover': {
                              borderColor: 'primary.main',
                              bgcolor: 'rgba(0, 150, 75, 0.08)'
                            }
                          }}
                        >
                          <Checkbox
                            checked={isChecked}
                            color="primary"
                            size="small"
                            sx={{ p: 0 }}
                          />
                          <Typography variant="body2" sx={{ fontWeight: isChecked ? 700 : 500, fontSize: '0.85rem' }}>
                            {p.label}
                          </Typography>
                        </Paper>
                      );
                    })}
                  </Box>
                </Box>

                <Box sx={{ 
                  display: 'flex', 
                  flexDirection: { xs: 'column-reverse', sm: 'row' },
                  justifyContent: 'flex-end', 
                  gap: 1.5, 
                  pt: 2, 
                  borderTop: '1px solid', 
                  borderColor: 'divider' 
                }}>
                  <Button
                    variant="outlined"
                    color="inherit"
                    onClick={() => {
                      setIsCreating(false);
                      setEditingRole(null);
                    }}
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
                    disabled={isSaving}
                    startIcon={isSaving ? <CircularProgress size={18} color="inherit" /> : <CheckIcon />}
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
                    {isSaving ? 'Enregistrement...' : 'Enregistrer le rôle'}
                  </Button>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Fade>
      )}

      {/* Role Cards Grid */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, gap: 2 }}>
        {roles.map((r) => (
          <Card
            key={r.id}
            elevation={0}
            sx={{
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 3,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              transition: 'all 0.2s',
              bgcolor: 'background.paper',
              '&:hover': {
                borderColor: 'primary.main',
                boxShadow: '0 4px 16px rgba(0,0,0,0.06)'
              }
            }}
          >
            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Avatar sx={{ bgcolor: r.isSystem ? 'secondary.light' : 'primary.light', color: r.isSystem ? 'secondary.main' : 'primary.main', width: 34, height: 34 }}>
                    <ShieldOutlineIcon sx={{ fontSize: 18 }} />
                  </Avatar>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, fontSize: { xs: '0.95rem', sm: '1rem' } }}>
                    {r.name}
                  </Typography>
                </Box>

                {r.isSystem ? (
                  <Chip
                    label="Système"
                    size="small"
                    color="default"
                    sx={{ fontWeight: 800, fontSize: '0.65rem', textTransform: 'uppercase', height: 22, borderRadius: 1.5 }}
                  />
                ) : (
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Tooltip title="Modifier le rôle">
                      <IconButton
                        size="medium"
                        color="primary"
                        onClick={() => {
                          setEditingRole(r);
                          setName(r.name);
                          setDescription(r.description);
                          setSelectedPerms(r.permissions);
                          setIsCreating(false);
                        }}
                        sx={{ 
                          bgcolor: 'rgba(0, 150, 75, 0.08)',
                          width: 38,
                          height: 38
                        }}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Supprimer le rôle">
                      <IconButton
                        size="medium"
                        color="error"
                        onClick={() => setConfirmState({ isOpen: true, roleId: r.id, roleName: r.name })}
                        sx={{ 
                          bgcolor: 'rgba(211, 47, 47, 0.08)',
                          width: 38,
                          height: 38
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                )}
              </Box>

              <Typography variant="body2" sx={{ color: 'text.secondary', minHeight: 34, mb: 2, fontSize: '0.8125rem', lineHeight: 1.5 }}>
                {r.description || 'Aucune description spécifiée.'}
              </Typography>

              <Box sx={{ pt: 1.5, borderTop: '1px dashed', borderColor: 'divider' }}>
                <Typography variant="caption" sx={{ fontWeight: 800, textTransform: 'uppercase', color: 'text.secondary', display: 'block', mb: 1, letterSpacing: '0.04em' }}>
                  Permissions ({r.permissions.length}):
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                  {r.permissions.map((pId) => {
                    const pInfo = AVAILABLE_PERMS.find((ap) => ap.id === pId);
                    return (
                      <Chip
                        key={pId}
                        label={pInfo ? pInfo.label : pId}
                        size="small"
                        color="primary"
                        variant="outlined"
                        sx={{
                          fontSize: '0.725rem',
                          fontWeight: 600,
                          borderRadius: 1.5,
                          bgcolor: 'rgba(0, 150, 75, 0.05)'
                        }}
                      />
                    );
                  })}
                  {r.permissions.length === 0 && (
                    <Typography variant="caption" sx={{ color: 'text.disabled', fontStyle: 'italic' }}>
                      Aucune permission
                    </Typography>
                  )}
                </Box>
              </Box>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Delete Confirmation Modal */}
      <Dialog
        open={confirmState.isOpen}
        onClose={() => setConfirmState({ isOpen: false, roleId: '', roleName: '' })}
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
          Supprimer le rôle
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>
            Êtes-vous sûr de vouloir supprimer le rôle "{confirmState.roleName}" ? Cette action est irréversible.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, pt: 1, gap: 1 }}>
          <Button
            variant="outlined"
            color="inherit"
            onClick={() => setConfirmState({ isOpen: false, roleId: '', roleName: '' })}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
          >
            Annuler
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => handleDelete(confirmState.roleId)}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, px: 2.5 }}
          >
            Confirmer
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
