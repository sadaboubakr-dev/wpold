import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, Box, Typography, TextField, CircularProgress,
  List, ListItemButton, Divider, Chip, IconButton, useTheme,
  FormControl, InputLabel, Select, MenuItem, Tooltip, Alert, Snackbar,
  useMediaQuery
} from '@mui/material';
import {
  Send as SendIcon,
  Close as CloseIcon,
  Add as AddIcon,
  Refresh as RefreshIcon,
  HelpOutlined as HelpIcon,
  ArrowBack as ArrowBackIcon,
  SupportAgent as SupportAgentIcon,
  AttachFile as AttachFileIcon,
  PictureAsPdf as PdfIcon,
  Image as ImageIcon,
  Delete as DeleteIcon,
  Download as DownloadIcon,
  ZoomIn as ZoomInIcon,
  CloudUpload as CloudUploadIcon,
  Fullscreen as FullscreenIcon,
  FullscreenExit as FullscreenExitIcon
} from '@mui/icons-material';
import { useI18n } from '../i18n';

export interface TicketAttachment {
  name: string;
  type: string;
  size: number;
  dataUrl: string;
}

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

function formatFileSize(bytes: number): string {
  if (!bytes || bytes === 0) return '0 Ko';
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} Ko`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

interface SupportTicketsDialogProps {
  open: boolean;
  onClose: () => void;
  token: string | null;
}

export default function SupportTicketsDialog({ open, onClose, token }: SupportTicketsDialogProps) {
  const { lang } = useI18n();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<'LIST' | 'CREATE' | 'DETAIL'>('LIST');
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  
  // Create state
  const [subject, setSubject] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [message, setMessage] = useState('');
  const [createAttachments, setCreateAttachments] = useState<TicketAttachment[]>([]);
  
  // Reply state
  const [replyMessage, setReplyMessage] = useState('');
  const [replyAttachments, setReplyAttachments] = useState<TicketAttachment[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // File input refs
  const createFileInputRef = useRef<HTMLInputElement>(null);
  const replyFileInputRef = useRef<HTMLInputElement>(null);

  // Alert & Lightbox state
  const [alertError, setAlertError] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<{ src: string; name: string } | null>(null);

  const activeToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);

  const fetchTickets = async () => {
    if (!activeToken) return;

    setLoading(true);
    try {
      const res = await fetch('/api/tickets', {
        headers: { 'Authorization': 'Bearer ' + activeToken }
      });
      const data = await res.json();
      if (data && data.success) {
        setTickets(data.tickets || []);
        if (selectedTicket) {
          const updated = (data.tickets || []).find((t: any) => t.id === selectedTicket.id);
          if (updated) setSelectedTicket(updated);
        }
      }
    } catch (e) {
      console.error('Fetch tickets error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchTickets();
    }
  }, [open, activeToken]);

  useEffect(() => {
    if (view === 'DETAIL' && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [view, selectedTicket?.messages]);

  const handleFilesSelected = (files: FileList | null, isReply = false) => {
    if (!files || files.length === 0) return;

    const validFiles: File[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const isImage = file.type.startsWith('image/');
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

      if (!isImage && !isPdf) {
        setAlertError(
          lang === 'ar'
            ? `الملف "${file.name}" غير مدعوم. يُسمح فقط بالصور و ملفات PDF.`
            : `Le fichier "${file.name}" n'est pas supporté. Seuls les images et les PDF sont acceptés.`
        );
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        setAlertError(
          lang === 'ar'
            ? `الملف "${file.name}" يتجاوز الحد الأقصى المسموح به 2 ميغابايت (${(file.size / (1024 * 1024)).toFixed(2)} ميغابايت).`
            : `Le fichier "${file.name}" (${(file.size / (1024 * 1024)).toFixed(2)} Mo) dépasse la taille maximale autorisée de 2 Mo.`
        );
        continue;
      }

      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    validFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        if (!dataUrl) return;
        const newAttachment: TicketAttachment = {
          name: file.name,
          type: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png'),
          size: file.size,
          dataUrl
        };

        if (isReply) {
          setReplyAttachments(prev => [...prev, newAttachment]);
        } else {
          setCreateAttachments(prev => [...prev, newAttachment]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleCreateTicket = async () => {
    if (!subject.trim() || (!message.trim() && createAttachments.length === 0)) return;

    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + (activeToken || '')
        },
        body: JSON.stringify({ 
          subject, 
          message, 
          priority,
          attachments: createAttachments
        })
      });
      const data = await res.json();
      if (data && data.success && data.ticket) {
        setTickets([data.ticket, ...tickets]);
        setSelectedTicket(data.ticket);
        setSubject('');
        setMessage('');
        setCreateAttachments([]);
        setView('DETAIL');
      }
    } catch (e) {
      console.error('Create ticket error:', e);
    }
  };

  const handleReply = async () => {
    if ((!replyMessage.trim() && replyAttachments.length === 0) || !selectedTicket) return;

    try {
      const res = await fetch(`/api/tickets/${selectedTicket.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + (activeToken || '')
        },
        body: JSON.stringify({
          message: replyMessage,
          attachments: replyAttachments
        })
      });
      const data = await res.json();
      if (data && data.success && data.ticket) {
        setSelectedTicket(data.ticket);
        setTickets(tickets.map(t => t.id === data.ticket.id ? data.ticket : t));
        setReplyMessage('');
        setReplyAttachments([]);
      }
    } catch (e) {
      console.error('Reply ticket error:', e);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OPEN': return 'info';
      case 'IN_PROGRESS': return 'warning';
      case 'RESOLVED': return 'success';
      case 'CLOSED': return 'default';
      default: return 'default';
    }
  };

  const getStatusLabel = (status: string) => {
    if (lang === 'ar') {
      switch (status) {
        case 'OPEN': return 'مفتوحة';
        case 'IN_PROGRESS': return 'قيد المعالجة';
        case 'RESOLVED': return 'تم الحل';
        case 'CLOSED': return 'مغلقة';
        default: return status;
      }
    }
    switch (status) {
      case 'OPEN': return 'Ouvert';
      case 'IN_PROGRESS': return 'En cours';
      case 'RESOLVED': return 'Résolu';
      case 'CLOSED': return 'Fermé';
      default: return status;
    }
  };

  const handleDownloadAttachment = (att: TicketAttachment) => {
    const link = document.createElement('a');
    link.href = att.dataUrl;
    link.download = att.name || 'document';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Render attachment chips or previews
  const renderAttachmentItem = (att: TicketAttachment, onRemove?: () => void) => {
    const isPdf = att.type === 'application/pdf' || att.name.toLowerCase().endsWith('.pdf');
    return (
      <Box
        key={att.name + att.size}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          p: 0.75,
          pl: 1,
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          maxWidth: '100%',
          overflow: 'hidden'
        }}
      >
        {isPdf ? (
          <PdfIcon sx={{ color: '#ef4444', fontSize: 22, flexShrink: 0 }} />
        ) : (
          <Box
            component="img"
            src={att.dataUrl}
            alt={att.name}
            sx={{
              width: 28,
              height: 28,
              borderRadius: 1,
              objectFit: 'cover',
              flexShrink: 0,
              cursor: 'pointer'
            }}
            onClick={() => setPreviewImage({ src: att.dataUrl, name: att.name })}
          />
        )}
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {att.name}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '10px' }}>
            {formatFileSize(att.size)}
          </Typography>
        </Box>
        {onRemove && (
          <IconButton size="small" onClick={onRemove} sx={{ p: 0.5, color: 'text.secondary', '&:hover': { color: 'error.main' } }}>
            <CloseIcon sx={{ fontSize: 16 }} />
          </IconButton>
        )}
      </Box>
    );
  };

  return (
    <>
      <Dialog 
        open={open} 
        onClose={onClose} 
        fullScreen={isFullscreen || isMobile}
        fullWidth 
        maxWidth="md" 
        sx={{ 
          '& .MuiDialog-paper': { 
            borderRadius: isFullscreen || isMobile ? 0 : { xs: 2.5, sm: 3.5 },
            m: isFullscreen || isMobile ? 0 : { xs: 1, sm: 2 },
            width: isFullscreen || isMobile ? '100%' : { xs: 'calc(100% - 16px)', sm: '650px', md: '750px' },
            height: isFullscreen || isMobile ? '100dvh' : 'auto',
            maxHeight: isFullscreen || isMobile ? '100dvh' : 'calc(100vh - 64px)',
            overflow: 'hidden',
            boxShadow: isFullscreen || isMobile ? 'none' : '0 20px 40px rgba(0,0,0,0.2)'
          } 
        }}
      >
        <DialogTitle sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          py: { xs: 1.25, sm: 1.75 },
          px: { xs: 1.5, sm: 2.5 },
          bgcolor: 'background.paper',
          borderBottom: '1px solid',
          borderColor: 'divider',
          flexShrink: 0
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.5 }, minWidth: 0, flex: 1 }}>
            {view !== 'LIST' && (
              <IconButton 
                size="small" 
                onClick={() => { setView('LIST'); setSelectedTicket(null); }}
                sx={{ mr: { xs: 0.5, sm: 1 } }}
                title={lang === 'ar' ? 'الرجوع للقائمة' : 'Retour'}
              >
                <ArrowBackIcon fontSize="small" />
              </IconButton>
            )}
            <Box sx={{
              width: { xs: 32, sm: 38 },
              height: { xs: 32, sm: 38 },
              borderRadius: 2,
              bgcolor: 'color-mix(in srgb, var(--color-primary) 12%, transparent)',
              color: 'primary.main',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <SupportAgentIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
            </Box>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2, fontSize: { xs: '0.85rem', sm: '1rem' }, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {view === 'LIST' 
                  ? (lang === 'ar' ? 'الدعم الفني والمساعدة' : 'Support & Assistance')
                  : view === 'CREATE' 
                  ? (lang === 'ar' ? 'فتح تذكرة مساعدة جديدة' : 'Nouveau Ticket de Support')
                  : (selectedTicket?.subject || (lang === 'ar' ? 'تفاصيل التذكرة' : 'Détails du Ticket'))}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: { xs: '0.68rem', sm: '0.75rem' }, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {view === 'LIST' 
                  ? (lang === 'ar' ? 'تواصل مباشرة مع المشرف العام للنظام' : 'Contactez directement le Super Admin de la plateforme')
                  : view === 'CREATE'
                  ? (lang === 'ar' ? 'يرجى تقديم تفاصيل مشكلتك (صور أو PDF بحد أقصى 2 ميغابايت)' : 'Décrivez votre demande (pièces jointes Image/PDF max 2 Mo)')
                  : (lang === 'ar' ? `الحالة: ${getStatusLabel(selectedTicket?.status)}` : `Statut: ${getStatusLabel(selectedTicket?.status)}`)}
              </Typography>
            </Box>
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
            {view === 'LIST' && (
              <Tooltip title={lang === 'ar' ? 'تحديث' : 'Actualiser'}>
                <IconButton size="small" onClick={fetchTickets} disabled={loading}>
                  <RefreshIcon fontSize="small" className={loading ? 'animate-spin' : ''} />
                </IconButton>
              </Tooltip>
            )}
            <Tooltip title={isFullscreen ? (lang === 'ar' ? 'تصغير النافذة' : 'Réduire') : (lang === 'ar' ? 'ملء الشاشة' : 'Plein écran')}>
              <IconButton size="small" onClick={() => setIsFullscreen(prev => !prev)}>
                {isFullscreen ? <FullscreenExitIcon fontSize="small" /> : <FullscreenIcon fontSize="small" />}
              </IconButton>
            </Tooltip>
            <IconButton onClick={onClose} size="small" title={lang === 'ar' ? 'إغلاق' : 'Fermer'}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>
        </DialogTitle>
        
        <DialogContent sx={{ 
          flex: 1, 
          minHeight: { xs: 'auto', sm: 460 }, 
          maxHeight: isFullscreen || isMobile ? 'none' : 'calc(85vh - 120px)',
          height: isFullscreen || isMobile ? '100%' : 'auto', 
          p: 0, 
          display: 'flex', 
          flexDirection: 'column', 
          bgcolor: 'background.default',
          overflow: 'hidden'
        }}>
          {loading && view === 'LIST' ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1, p: 4 }}>
              <CircularProgress size={32} />
            </Box>
          ) : view === 'LIST' ? (
            <Box sx={{ p: 2.5, flex: 1, overflowY: 'auto' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                  {lang === 'ar' ? `التذاكر (${tickets.length})` : `Vos tickets récents (${tickets.length})`}
                </Typography>
                <Button 
                  variant="contained" 
                  size="small"
                  startIcon={<AddIcon />} 
                  onClick={() => setView('CREATE')} 
                  sx={{ borderRadius: 2, fontWeight: 700, textTransform: 'none' }}
                >
                  {lang === 'ar' ? 'فتح تذكرة' : 'Nouveau ticket'}
                </Button>
              </Box>

              {tickets.length === 0 ? (
                <Box sx={{ 
                  textAlign: 'center', 
                  py: 6, 
                  px: 3, 
                  bgcolor: 'background.paper', 
                  borderRadius: 3, 
                  border: '1px dashed', 
                  borderColor: 'divider',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 1.5
                }}>
                  <HelpIcon sx={{ fontSize: 44, color: 'text.disabled' }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                    {lang === 'ar' ? 'لا توجد تذاكر دعم حالياً' : 'Aucun ticket de support'}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary', maxWidth: 320 }}>
                    {lang === 'ar' 
                      ? 'هل لديك استفسار أو مشكلة في التطبيق؟ انقر على "فتح تذكرة" للتواصل مع فريق الدعم.' 
                      : 'Besoin d’aide avec votre comptabilité ou la configuration ? Cliquez sur "Nouveau ticket" pour contacter le Super Admin.'}
                  </Typography>
                  <Button 
                    variant="outlined" 
                    size="small" 
                    startIcon={<AddIcon />} 
                    onClick={() => setView('CREATE')} 
                    sx={{ mt: 1, borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
                  >
                    {lang === 'ar' ? 'فتح تذكرة الآن' : 'Créer un ticket maintenant'}
                  </Button>
                </Box>
              ) : (
                <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  {tickets.map(ticket => (
                    <ListItemButton 
                      key={ticket.id} 
                      onClick={() => { setSelectedTicket(ticket); setView('DETAIL'); }}
                      sx={{ 
                        border: '1px solid', 
                        borderColor: 'divider', 
                        borderRadius: 2.5, 
                        bgcolor: 'background.paper',
                        p: 2,
                        display: 'flex', 
                        flexDirection: 'column', 
                        alignItems: 'flex-start',
                        transition: 'all 0.2s',
                        '&:hover': {
                          borderColor: 'primary.main',
                          bgcolor: 'color-mix(in srgb, var(--color-primary) 3%, transparent)',
                          transform: 'translateY(-1px)',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
                        }
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', mb: 0.75 }}>
                        <Typography variant="subtitle2" noWrap sx={{ fontWeight: 800, color: 'text.primary', maxWidth: '70%' }}>
                          {ticket.subject}
                        </Typography>
                        <Chip 
                          label={getStatusLabel(ticket.status)} 
                          color={getStatusColor(ticket.status) as any} 
                          size="small" 
                          sx={{ fontWeight: 800, fontSize: '0.7rem', height: 22, borderRadius: 1.5 }} 
                        />
                      </Box>
                      <Typography variant="body2" color="text.secondary" sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontSize: '0.85rem' }}>
                        {ticket.messages?.[ticket.messages?.length - 1]?.message || ticket.messages?.[0]?.message || '...'}
                      </Typography>
                      
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', mt: 1.25, alignItems: 'center' }}>
                        <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: '0.75rem' }}>
                          {new Date(ticket.createdAt).toLocaleString(lang === 'ar' ? 'ar-DZ' : 'fr-DZ', { dateStyle: 'short', timeStyle: 'short' })}
                        </Typography>
                        
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {ticket.messages?.some((m: any) => m.attachments?.length > 0) && (
                            <Chip 
                              icon={<AttachFileIcon sx={{ fontSize: '13px !important' }} />}
                              label={lang === 'ar' ? 'مرفقات' : 'Pièces jointes'}
                              size="small"
                              variant="outlined"
                              sx={{ height: 20, fontSize: '0.65rem' }}
                            />
                          )}
                          <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 700, fontSize: '0.75rem' }}>
                            {ticket.messages?.length || 1} {lang === 'ar' ? 'رسالة' : 'message(s)'}
                          </Typography>
                        </Box>
                      </Box>
                    </ListItemButton>
                  ))}
                </List>
              )}
            </Box>
          ) : view === 'CREATE' ? (
            <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2.2, overflowY: 'auto' }}>
              <TextField 
                label={lang === 'ar' ? 'موضوع التذكرة' : 'Sujet du ticket'}
                required
                fullWidth 
                size="small"
                value={subject} 
                onChange={e => setSubject(e.target.value)}
                placeholder={lang === 'ar' ? 'مثال: مشكلة في حسابات الإقفال أو الصلاحيات' : "Ex: Problème d'accès à une société ou question comptable"}
              />
              
              <FormControl fullWidth size="small">
                <InputLabel>{lang === 'ar' ? 'الأولوية' : 'Niveau de Priorité'}</InputLabel>
                <Select 
                  value={priority} 
                  label={lang === 'ar' ? 'الأولوية' : 'Niveau de Priorité'} 
                  onChange={e => setPriority(e.target.value as string)}
                >
                  <MenuItem value="LOW">{lang === 'ar' ? 'منخفضة (استفسار عادي)' : 'Basse (Question générale)'}</MenuItem>
                  <MenuItem value="MEDIUM">{lang === 'ar' ? 'متوسطة' : 'Moyenne (Besoin d’assistance)'}</MenuItem>
                  <MenuItem value="HIGH">{lang === 'ar' ? 'عالية (عاجل)' : 'Haute (Bloquant / Urgent)'}</MenuItem>
                </Select>
              </FormControl>

              <TextField 
                label={lang === 'ar' ? 'نص الرسالة بالتفصيل' : 'Description détaillée de la demande'}
                required
                multiline 
                rows={4} 
                fullWidth 
                value={message} 
                onChange={e => setMessage(e.target.value)}
                placeholder={lang === 'ar' ? 'اشرح بالتفصيل المشكلة أو السؤال الذي تواجهه...' : 'Décrivez votre problème ou votre question avec le plus de précisions possible...'}
              />

              {/* Upload Attachments Area */}
              <Box>
                <input
                  type="file"
                  ref={createFileInputRef}
                  style={{ display: 'none' }}
                  multiple
                  accept="image/*,application/pdf,.pdf"
                  onChange={(e) => {
                    handleFilesSelected(e.target.files, false);
                    if (e.target) e.target.value = '';
                  }}
                />
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                    {lang === 'ar' ? 'إرفاق صور أو وثائق PDF (الحد الأقصى 2 ميغابايت للملف)' : 'Pièces jointes Image ou PDF (Max 2 Mo par fichier)'}
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<AttachFileIcon />}
                    onClick={() => createFileInputRef.current?.click()}
                    sx={{ borderRadius: 2, textTransform: 'none', fontSize: '11px', py: 0.3 }}
                  >
                    {lang === 'ar' ? 'إضافة ملف' : 'Ajouter un fichier'}
                  </Button>
                </Box>

                {createAttachments.length > 0 ? (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, p: 1.5, bgcolor: 'background.paper', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                    {createAttachments.map((att, idx) => 
                      renderAttachmentItem(att, () => {
                        setCreateAttachments(createAttachments.filter((_, i) => i !== idx));
                      })
                    )}
                  </Box>
                ) : (
                  <Box 
                    onClick={() => createFileInputRef.current?.click()}
                    sx={{
                      p: 2,
                      border: '1px dashed',
                      borderColor: 'divider',
                      borderRadius: 2,
                      bgcolor: 'background.paper',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 1.5,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      '&:hover': {
                        borderColor: 'primary.main',
                        bgcolor: 'color-mix(in srgb, var(--color-primary) 3%, transparent)'
                      }
                    }}
                  >
                    <CloudUploadIcon sx={{ color: 'text.secondary', fontSize: 24 }} />
                    <Typography variant="caption" color="text.secondary">
                      {lang === 'ar' 
                        ? 'انقر هنا لتحميل صور توضيحية أو ملفات PDF (بحد أقصى 2 ميغابايت)' 
                        : 'Cliquez pour glisser ou sélectionner des images / PDF (Max 2 Mo)'}
                    </Typography>
                  </Box>
                )}
              </Box>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', flex: 1, minHeight: 0, overflow: 'hidden' }}>
               <Box sx={{ p: { xs: 1.25, sm: 2 }, borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
                 <Box sx={{ minWidth: 0, mr: 1 }}>
                   <Typography variant="subtitle2" noWrap sx={{ fontWeight: 800, color: 'text.primary', fontSize: { xs: '0.85rem', sm: '0.95rem' } }}>
                     {selectedTicket?.subject}
                   </Typography>
                   <Typography variant="caption" color="text.secondary" sx={{ fontSize: { xs: '0.7rem', sm: '0.75rem' } }}>
                     {lang === 'ar' ? 'الحالة: ' : 'Statut: '} 
                     <strong style={{ color: selectedTicket?.status === 'RESOLVED' ? '#10b981' : '#f59e0b' }}>
                       {getStatusLabel(selectedTicket?.status)}
                     </strong>
                   </Typography>
                 </Box>
                 <Chip 
                   label={selectedTicket?.priority === 'HIGH' ? (lang === 'ar' ? 'عالية' : 'Haute') : selectedTicket?.priority === 'LOW' ? (lang === 'ar' ? 'منخفضة' : 'Basse') : (lang === 'ar' ? 'متوسطة' : 'Moyenne')}
                   size="small"
                   color={selectedTicket?.priority === 'HIGH' ? 'error' : selectedTicket?.priority === 'LOW' ? 'default' : 'primary'}
                   sx={{ fontWeight: 700, fontSize: { xs: '0.65rem', sm: '0.7rem' }, height: { xs: 22, sm: 24 } }}
                 />
               </Box>
               
               <Box sx={{ flex: 1, overflowY: 'auto', p: { xs: 1.5, sm: 2.5 }, display: 'flex', flexDirection: 'column', gap: 1.5, WebkitOverflowScrolling: 'touch' }}>
                 {selectedTicket?.messages?.map((msg: any) => {
                   const isSupport = Boolean(msg.isAdminResponse);
                   return (
                     <Box key={msg.id} sx={{ display: 'flex', flexDirection: 'column', alignItems: isSupport ? 'flex-start' : 'flex-end' }}>
                       <Box sx={{ 
                          maxWidth: '85%', 
                          p: 1.75, 
                          borderRadius: isSupport ? '16px 16px 16px 4px' : '16px 16px 4px 16px',
                          bgcolor: isSupport ? 'background.paper' : 'primary.main',
                          color: isSupport ? 'text.primary' : 'primary.contrastText',
                          border: isSupport ? '1px solid' : 'none',
                          borderColor: 'divider',
                          boxShadow: '0 2px 10px rgba(0,0,0,0.06)'
                       }}>
                         <Typography variant="caption" sx={{ fontWeight: 800, display: 'block', mb: 0.5, color: isSupport ? 'primary.main' : 'inherit', opacity: 0.9 }}>
                           {msg.senderName} {isSupport ? (lang === 'ar' ? '(فريق الدعم)' : '(Super Admin Support)') : ''}
                         </Typography>
                         
                         {msg.message && (
                           <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.5, mb: msg.attachments?.length > 0 ? 1.5 : 0 }}>
                             {msg.message}
                           </Typography>
                         )}

                         {/* Attached Images or PDFs inside message */}
                         {msg.attachments && msg.attachments.length > 0 && (
                           <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 1 }}>
                             {msg.attachments.map((att: TicketAttachment, aIdx: number) => {
                               const isPdf = att.type === 'application/pdf' || att.name?.toLowerCase().endsWith('.pdf');
                               return (
                                 <Box 
                                   key={aIdx}
                                   sx={{
                                     p: 1,
                                     borderRadius: 2,
                                     bgcolor: isSupport ? 'background.default' : 'rgba(255,255,255,0.15)',
                                     border: '1px solid',
                                     borderColor: isSupport ? 'divider' : 'rgba(255,255,255,0.2)',
                                     display: 'flex',
                                     alignItems: 'center',
                                     gap: 1.25
                                   }}
                                 >
                                   {isPdf ? (
                                     <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1, minWidth: 0 }}>
                                       <PdfIcon sx={{ color: isSupport ? '#ef4444' : '#fee2e2', fontSize: 24 }} />
                                       <Box sx={{ minWidth: 0, flex: 1 }}>
                                         <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                           {att.name}
                                         </Typography>
                                         <Typography variant="caption" sx={{ opacity: 0.75, fontSize: '10px' }}>
                                           PDF • {formatFileSize(att.size)}
                                         </Typography>
                                       </Box>
                                       <Button
                                         size="small"
                                         variant={isSupport ? 'outlined' : 'contained'}
                                         color={isSupport ? 'primary' : 'inherit'}
                                         startIcon={<DownloadIcon sx={{ fontSize: '14px !important' }} />}
                                         onClick={() => handleDownloadAttachment(att)}
                                         sx={{
                                           borderRadius: 1.5,
                                           textTransform: 'none',
                                           fontSize: '11px',
                                           py: 0.2,
                                           px: 1,
                                           bgcolor: !isSupport ? 'rgba(255,255,255,0.25)' : undefined,
                                           color: !isSupport ? 'white' : undefined
                                         }}
                                       >
                                         {lang === 'ar' ? 'تحميل' : 'Télécharger'}
                                       </Button>
                                     </Box>
                                   ) : (
                                     <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flex: 1, minWidth: 0 }}>
                                       <Box
                                         component="img"
                                         src={att.dataUrl}
                                         alt={att.name}
                                         onClick={() => setPreviewImage({ src: att.dataUrl, name: att.name })}
                                         sx={{
                                           width: 44,
                                           height: 44,
                                           borderRadius: 1.5,
                                           objectFit: 'cover',
                                           cursor: 'pointer',
                                           border: '1px solid',
                                           borderColor: 'divider',
                                           flexShrink: 0,
                                           transition: 'transform 0.2s',
                                           '&:hover': { transform: 'scale(1.05)' }
                                         }}
                                       />
                                       <Box sx={{ minWidth: 0, flex: 1 }}>
                                         <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                           {att.name}
                                         </Typography>
                                         <Typography variant="caption" sx={{ opacity: 0.75, fontSize: '10px' }}>
                                           {lang === 'ar' ? 'صورة' : 'Image'} • {formatFileSize(att.size)}
                                         </Typography>
                                       </Box>
                                       <IconButton 
                                         size="small" 
                                         onClick={() => setPreviewImage({ src: att.dataUrl, name: att.name })}
                                         sx={{ color: isSupport ? 'primary.main' : 'white' }}
                                         title={lang === 'ar' ? 'عرض الصورة' : 'Agrandir'}
                                       >
                                         <ZoomInIcon fontSize="small" />
                                       </IconButton>
                                       <IconButton 
                                         size="small" 
                                         onClick={() => handleDownloadAttachment(att)}
                                         sx={{ color: isSupport ? 'text.secondary' : 'white' }}
                                         title={lang === 'ar' ? 'تحميل الصورة' : 'Télécharger'}
                                       >
                                         <DownloadIcon fontSize="small" />
                                       </IconButton>
                                     </Box>
                                   )}
                                 </Box>
                               );
                             })}
                           </Box>
                         )}

                         <Typography variant="caption" sx={{ display: 'block', mt: 1, opacity: 0.7, textAlign: 'right', fontSize: '0.7rem' }}>
                           {new Date(msg.createdAt).toLocaleTimeString(lang === 'ar' ? 'ar-DZ' : 'fr-DZ', { hour: '2-digit', minute: '2-digit' })}
                         </Typography>
                       </Box>
                     </Box>
                   );
                 })}
                 <div ref={messagesEndRef} />
               </Box>

               {(selectedTicket?.status !== 'CLOSED') && (
                 <Box sx={{ 
                    p: { xs: 1.25, sm: 2 }, 
                    borderTop: '1px solid', 
                    borderColor: 'divider', 
                    bgcolor: 'background.paper', 
                    display: 'flex', 
                    flexDirection: 'column', 
                    gap: 1,
                    position: 'sticky',
                    bottom: 0,
                    zIndex: 5
                  }}>
                   <input
                     type="file"
                     ref={replyFileInputRef}
                     style={{ display: 'none' }}
                     multiple
                     accept="image/*,application/pdf,.pdf"
                     onChange={(e) => {
                       handleFilesSelected(e.target.files, true);
                       if (e.target) e.target.value = '';
                     }}
                   />

                   {replyAttachments.length > 0 && (
                     <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 0.5 }}>
                       {replyAttachments.map((att, idx) => 
                         renderAttachmentItem(att, () => {
                           setReplyAttachments(replyAttachments.filter((_, i) => i !== idx));
                         })
                       )}
                     </Box>
                   )}

                   <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
                     <IconButton
                       color="primary"
                       onClick={() => replyFileInputRef.current?.click()}
                       sx={{
                         border: '1px solid',
                         borderColor: 'divider',
                         borderRadius: 2,
                         width: 40,
                         height: 40
                       }}
                       title={lang === 'ar' ? 'إرفاق صورة أو PDF (أقصى حد 2 ميغابايت)' : 'Joindre une image ou un PDF (max 2 Mo)'}
                     >
                       <AttachFileIcon fontSize="small" />
                     </IconButton>

                     <TextField 
                        fullWidth 
                        size="small"
                        placeholder={lang === 'ar' ? 'اكتب ردك هنا...' : 'Écrire une réponse...'}
                        value={replyMessage}
                        onChange={e => setReplyMessage(e.target.value)}
                        onKeyPress={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleReply())}
                        multiline
                        maxRows={3}
                     />
                     <IconButton 
                       color="primary" 
                       onClick={handleReply} 
                       disabled={!replyMessage.trim() && replyAttachments.length === 0} 
                       sx={{ 
                         bgcolor: 'primary.main', 
                         color: 'primary.contrastText',
                         '&:hover': { bgcolor: 'primary.dark' },
                         '&.Mui-disabled': { bgcolor: 'action.disabledBackground' },
                         width: 40, 
                         height: 40, 
                         borderRadius: 2
                       }}
                     >
                       <SendIcon fontSize="small" />
                     </IconButton>
                   </Box>
                 </Box>
               )}
            </Box>
          )}
        </DialogContent>

        <Divider />
        
        <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: { xs: 1.25, sm: 1.75 }, bgcolor: 'background.paper', flexShrink: 0 }}>
          {view !== 'LIST' && (
            <Button 
              onClick={() => { setView('LIST'); setSelectedTicket(null); }} 
              color="inherit" 
              startIcon={<ArrowBackIcon />}
              sx={{ mr: 'auto', borderRadius: 2, textTransform: 'none', fontWeight: 600, fontSize: { xs: '0.8rem', sm: '0.875rem' } }}
            >
              {lang === 'ar' ? 'الرجوع للقائمة' : 'Retour à la liste'}
            </Button>
          )}
          {view === 'CREATE' && (
            <Button 
              onClick={handleCreateTicket} 
              variant="contained" 
              disabled={!subject.trim() || (!message.trim() && createAttachments.length === 0)} 
              sx={{ borderRadius: 2, fontWeight: 700, textTransform: 'none', px: { xs: 2, sm: 3 }, fontSize: { xs: '0.8rem', sm: '0.875rem' } }}
            >
              {lang === 'ar' ? 'إرسال التذكرة' : 'Envoyer le ticket'}
            </Button>
          )}
          {view === 'LIST' && (
            <Button onClick={onClose} color="inherit" sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, fontSize: { xs: '0.8rem', sm: '0.875rem' } }}>
              {lang === 'ar' ? 'إغلاق' : 'Fermer'}
            </Button>
          )}
        </DialogActions>
      </Dialog>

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
                  onClick={() => handleDownloadAttachment({ name: previewImage.name, type: 'image/png', size: 0, dataUrl: previewImage.src })}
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

      {/* Snackbar for Error Alerts */}
      <Snackbar
        open={Boolean(alertError)}
        autoHideDuration={6000}
        onClose={() => setAlertError(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={() => setAlertError(null)} severity="error" variant="filled" sx={{ borderRadius: 2.5, fontWeight: 600 }}>
          {alertError}
        </Alert>
      </Snackbar>
    </>
  );
}
