/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Box, 
  Typography, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  Button, 
  IconButton, 
  OutlinedInput,
  InputAdornment, 
  Chip, 
  Stack, 
  List, 
  ListItem, 
  ListItemButton, 
  Paper, 
  useTheme, 
  useMediaQuery, 
  ButtonBase
} from '@mui/material';
import BusinessRoundedIcon from '@mui/icons-material/BusinessRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import HelpOutlineRoundedIcon from '@mui/icons-material/HelpOutlineRounded';
import ClearRoundedIcon from '@mui/icons-material/ClearRounded';

import { 
  LEGAL_FORMS, 
  LEGAL_FORM_CATEGORIES, 
  LegalFormCategoryId, 
  getLegalFormByCode 
} from '../utils/legalForms';

interface LegalFormSelectorProps {
  value: string;
  onChange: (code: string) => void;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  helperText?: string;
  showDetailsCard?: boolean;
  id?: string;
}

export const LegalFormSelector: React.FC<LegalFormSelectorProps> = ({
  value,
  onChange,
  label = 'Forme Juridique (الشكل القانوني)',
  required = false,
  disabled = false,
  className = '',
  helperText,
  showDetailsCard = true,
  id = 'legal-form-selector'
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<LegalFormCategoryId | 'ALL'>('ALL');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedForm = useMemo(() => getLegalFormByCode(value) || LEGAL_FORMS[0], [value]);

  // Focus search input when dialog opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    } else {
      setSearchQuery('');
      setSelectedCategory('ALL');
    }
  }, [isOpen]);

  // Filtered options based on search query and category
  const filteredForms = useMemo(() => {
    return LEGAL_FORMS.filter(form => {
      const matchesCategory = selectedCategory === 'ALL' || form.categoryId === selectedCategory;
      if (!matchesCategory) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        form.code.toLowerCase().includes(q) ||
        form.shortLabel.toLowerCase().includes(q) ||
        form.label.toLowerCase().includes(q) ||
        form.labelAr.toLowerCase().includes(q) ||
        form.description.toLowerCase().includes(q) ||
        form.category.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

  const handleSelect = (code: string) => {
    onChange(code);
    setIsOpen(false);
  };

  return (
    <Box className={`w-full ${className}`} id={id}>
      {/* Label with MUI typography */}
      {label && (
        <Typography 
          variant="caption" 
          sx={{ 
            display: 'block', 
            fontWeight: 800, 
            letterSpacing: '0.05em', 
            textTransform: 'uppercase', 
            color: '#71717a', 
            mb: 0.75,
            fontSize: '0.75rem'
          }}
        >
          {label} {required && <Box component="span" sx={{ color: '#ef4444' }}>*</Box>}
        </Typography>
      )}

      {/* MUI Trigger Card / Field (Mobile-First Touch Target 52px) */}
      <ButtonBase
        disabled={disabled}
        onClick={() => setIsOpen(true)}
        sx={{
          width: '100%',
          textAlign: 'left',
          backgroundColor: '#ffffff',
          border: '1px solid #e4e4e7',
          borderRadius: '12px',
          p: { xs: '10px 14px', sm: '12px 16px' },
          minHeight: '52px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
          '&:hover': {
            backgroundColor: '#f4f4f5',
            borderColor: '#d4d4d8',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
          },
          '&:focus-visible': {
            outline: 'none',
            borderColor: 'primary.main',
            boxShadow: '0 0 0 3px color-mix(in srgb, var(--color-primary) 25%, transparent)'
          },
          '&.Mui-disabled': {
            opacity: 0.5,
            cursor: 'not-allowed'
          }
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0, flex: 1 }}>
          {/* Form Code Chip */}
          <Chip
            size="small"
            label={selectedForm.code}
            sx={{
              fontWeight: 900,
              fontSize: '0.72rem',
              letterSpacing: '0.04em',
              borderRadius: '6px',
              height: '26px',
              backgroundColor: 'color-mix(in srgb, var(--color-primary) 12%, transparent)',
              color: 'primary.main',
              border: '1px solid color-mix(in srgb, var(--color-primary) 25%, transparent)',
              flexShrink: 0
            }}
          />

          {/* Texts */}
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
              <Typography 
                variant="body2" 
                noWrap
                sx={{ 
                  fontWeight: 700, 
                  color: '#18181b', 
                  fontSize: { xs: '0.85rem', sm: '0.9rem' }
                }}
              >
                {selectedForm.shortLabel}
              </Typography>
              <Typography 
                variant="caption" 
                dir="rtl"
                noWrap
                sx={{ 
                  color: 'primary.main', 
                  fontWeight: 700, 
                  fontSize: '0.78rem',
                  fontFamily: 'system-ui, -apple-system, sans-serif'
                }}
              >
                {selectedForm.labelAr}
              </Typography>
            </Stack>
            <Typography 
              variant="caption" 
              noWrap
              sx={{ 
                color: '#71717a', 
                fontSize: '0.72rem', 
                display: { xs: 'none', sm: 'block' }
              }}
            >
              {selectedForm.label}
            </Typography>
          </Box>
        </Box>

        {/* End Action */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: '#a1a1aa', flexShrink: 0 }}>
          <Typography variant="caption" sx={{ display: { xs: 'none', md: 'inline' }, fontWeight: 700, fontSize: '0.7rem', textTransform: 'uppercase', color: '#71717a' }}>
            Sélectionner
          </Typography>
          <ExpandMoreRoundedIcon 
            sx={{ 
              fontSize: 20, 
              color: '#a1a1aa',
              transition: 'transform 0.2s',
              transform: isOpen ? 'rotate(180deg)' : 'none'
            }} 
          />
        </Box>
      </ButtonBase>

      {/* Details Card Preview (MUI Paper) */}
      {showDetailsCard && selectedForm && (
        <Paper
          elevation={0}
          sx={{
            mt: 1,
            p: 1.5,
            backgroundColor: '#f9fafb',
            border: '1px solid #e4e4e7',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 1.25
          }}
        >
          <InfoOutlinedIcon sx={{ color: 'primary.main', fontSize: 18, mt: 0.25, flexShrink: 0 }} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" sx={{ color: '#3f3f46', fontSize: '0.75rem', lineHeight: 1.4, display: 'block' }}>
              <Box component="span" sx={{ fontWeight: 700, color: '#18181b' }}>{selectedForm.label}</Box> : {selectedForm.description}
            </Typography>
          </Box>
        </Paper>
      )}

      {helperText && (
        <Typography variant="caption" sx={{ color: '#71717a', mt: 0.5, display: 'block', fontSize: '0.72rem' }}>
          {helperText}
        </Typography>
      )}

      {/* MUI Dialog / Modal Selector */}
      <Dialog
        open={isOpen}
        onClose={() => setIsOpen(false)}
        fullWidth
        maxWidth="sm"
        fullScreen={isMobile}
        scroll="paper"
        slotProps={{
          paper: {
            sx: {
              backgroundColor: '#ffffff',
              backgroundImage: 'none',
              color: '#18181b',
              border: isMobile ? 'none' : '1px solid #e4e4e7',
              borderRadius: isMobile ? '24px 24px 0 0' : '16px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              maxHeight: isMobile ? '92vh' : '85vh',
              m: isMobile ? 0 : 2,
              position: isMobile ? 'fixed' : 'relative',
              bottom: isMobile ? 0 : 'auto',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }
          }
        }}
      >
        {/* Mobile Grab Bar */}
        {isMobile && (
          <Box 
            onClick={() => setIsOpen(false)}
            sx={{ 
              pt: 1.5, 
              pb: 0.5, 
              display: 'flex', 
              justifyContent: 'center', 
              cursor: 'pointer',
              bgcolor: '#ffffff' 
            }}
          >
            <Box sx={{ width: 44, height: 5, bgcolor: '#d4d4d8', borderRadius: 99 }} />
          </Box>
        )}

        {/* Dialog Header */}
        <DialogTitle 
          sx={{ 
            p: { xs: 2, sm: 2.5 }, 
            bgcolor: '#ffffff', 
            borderBottom: '1px solid #e4e4e7', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between',
            gap: 2
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box 
              sx={{ 
                width: 40, 
                height: 40, 
                borderRadius: '10px', 
                bgcolor: 'color-mix(in srgb, var(--color-primary) 12%, transparent)', 
                border: '1px solid color-mix(in srgb, var(--color-primary) 25%, transparent)', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                color: 'primary.main' 
              }}
            >
              <BusinessRoundedIcon sx={{ fontSize: 22 }} />
            </Box>
            <Box>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#09090b', fontSize: '1rem' }}>
                  Forme Juridique
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, color: 'primary.main', fontFamily: 'system-ui' }} dir="rtl">
                  (الشكل القانوني)
                </Typography>
              </Stack>
              <Typography variant="caption" sx={{ color: '#71717a', fontSize: '0.75rem', display: 'block' }}>
                Code de Commerce & Réglementation algérienne
              </Typography>
            </Box>
          </Box>

          <IconButton 
            onClick={() => setIsOpen(false)}
            size="small"
            sx={{ 
              color: '#71717a', 
              bgcolor: '#f4f4f5', 
              '&:hover': { bgcolor: '#e4e4e7', color: '#18181b' } 
            }}
          >
            <CloseRoundedIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </DialogTitle>

        {/* Sticky Search & Category Filter Section */}
        <Box sx={{ p: { xs: 1.5, sm: 2 }, bgcolor: '#fafafa', borderBottom: '1px solid #e4e4e7', flexShrink: 0 }}>
          {/* MUI OutlinedInput for Search */}
          <OutlinedInput
            inputRef={searchInputRef}
            fullWidth
            size="small"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher (SARL, SPA, EURL, personne physique, شركة...)"
            startAdornment={
              <InputAdornment position="start">
                <SearchRoundedIcon sx={{ color: '#a1a1aa', fontSize: 20 }} />
              </InputAdornment>
            }
            endAdornment={
              searchQuery ? (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setSearchQuery('')} sx={{ color: '#a1a1aa' }}>
                    <ClearRoundedIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </InputAdornment>
              ) : null
            }
            sx={{
              backgroundColor: '#ffffff',
              borderRadius: '10px',
              color: '#18181b',
              fontSize: '0.85rem',
              '& fieldset': { borderColor: '#e4e4e7' },
              '&:hover fieldset': { borderColor: '#d4d4d8' },
              '&.Mui-focused fieldset': { borderColor: 'primary.main' }
            }}
          />

          {/* MUI Category Filter Chips (Horizontal Scrollable) */}
          <Stack 
            direction="row" 
            spacing={1} 
            sx={{ 
              mt: 1.25, 
              overflowX: 'auto', 
              pb: 0.5,
              '&::-webkit-scrollbar': { display: 'none' },
              scrollbarWidth: 'none'
            }}
          >
            <Chip
              label={`Tous (${LEGAL_FORMS.length})`}
              size="small"
              clickable
              onClick={() => setSelectedCategory('ALL')}
              sx={{
                fontWeight: 700,
                fontSize: '0.75rem',
                borderRadius: '8px',
                height: '30px',
                bgcolor: selectedCategory === 'ALL' ? 'primary.main' : '#ffffff',
                border: selectedCategory === 'ALL' ? 'none' : '1px solid #e4e4e7',
                color: selectedCategory === 'ALL' ? '#ffffff' : '#3f3f46',
                '&:hover': { bgcolor: selectedCategory === 'ALL' ? 'primary.dark' : '#f4f4f5' }
              }}
            />

            {LEGAL_FORM_CATEGORIES.map(cat => {
              const count = LEGAL_FORMS.filter(f => f.categoryId === cat.id).length;
              const isActive = selectedCategory === cat.id;
              return (
                <Chip
                  key={cat.id}
                  label={`${cat.shortLabel} (${count})`}
                  size="small"
                  clickable
                  onClick={() => setSelectedCategory(cat.id)}
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.75rem',
                    borderRadius: '8px',
                    height: '30px',
                    bgcolor: isActive ? 'primary.main' : '#ffffff',
                    border: isActive ? 'none' : '1px solid #e4e4e7',
                    color: isActive ? '#ffffff' : '#3f3f46',
                    '&:hover': { bgcolor: isActive ? 'primary.dark' : '#f4f4f5' }
                  }}
                />
              );
            })}
          </Stack>
        </Box>

        {/* Scrollable Form List */}
        <DialogContent 
          sx={{ 
            p: { xs: 1.5, sm: 2 }, 
            bgcolor: '#ffffff', 
            overflowY: 'auto' 
          }}
        >
          {filteredForms.length === 0 ? (
            <Box sx={{ py: 6, textAlign: 'center', color: '#a1a1aa' }}>
              <HelpOutlineRoundedIcon sx={{ fontSize: 48, mb: 1, color: '#d4d4d8' }} />
              <Typography variant="body2" sx={{ fontWeight: 700, color: '#3f3f46', mb: 0.5 }}>
                Aucune forme juridique trouvée
              </Typography>
              <Typography variant="caption" sx={{ color: '#71717a', display: 'block', mb: 2 }}>
                Modifiez votre terme de recherche ou changez de catégorie.
              </Typography>
              <Button
                variant="outlined"
                size="small"
                onClick={() => { setSearchQuery(''); setSelectedCategory('ALL'); }}
                sx={{
                  borderColor: '#d4d4d8',
                  color: '#3f3f46',
                  borderRadius: '8px',
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: '0.75rem',
                  '&:hover': { borderColor: '#a1a1aa', bgcolor: '#f4f4f5' }
                }}
              >
                Réinitialiser la recherche
              </Button>
            </Box>
          ) : (
            <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {filteredForms.map((option) => {
                const isSelected = option.code.toUpperCase() === (value || '').toUpperCase();
                return (
                  <ListItem key={option.code} disablePadding>
                    <ListItemButton
                      onClick={() => handleSelect(option.code)}
                      sx={{
                        p: { xs: 1.5, sm: 2 },
                        borderRadius: '12px',
                        backgroundColor: isSelected ? 'color-mix(in srgb, var(--color-primary) 10%, transparent)' : '#fafafa',
                        border: isSelected ? '1px solid var(--color-primary)' : '1px solid #e4e4e7',
                        boxShadow: isSelected ? '0 0 0 1px var(--color-primary)' : 'none',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 1.5,
                        transition: 'all 0.15s ease',
                        '&:hover': {
                          backgroundColor: isSelected ? 'color-mix(in srgb, var(--color-primary) 15%, transparent)' : '#f4f4f5',
                          borderColor: isSelected ? 'var(--color-primary)' : '#d4d4d8'
                        }
                      }}
                    >
                      {/* Form Code Badge */}
                      <Chip
                        label={option.code}
                        size="small"
                        sx={{
                          fontWeight: 900,
                          fontSize: '0.72rem',
                          borderRadius: '6px',
                          height: '24px',
                          mt: 0.25,
                          flexShrink: 0,
                          backgroundColor: isSelected ? 'color-mix(in srgb, var(--color-primary) 18%, transparent)' : '#f4f4f5',
                          color: isSelected ? 'primary.main' : '#3f3f46',
                          border: isSelected ? '1px solid color-mix(in srgb, var(--color-primary) 35%, transparent)' : '1px solid #e4e4e7'
                        }}
                      />

                      {/* Main Text Content */}
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                          <Typography 
                            variant="body2" 
                            sx={{ 
                              fontWeight: 700, 
                              color: isSelected ? 'primary.main' : '#18181b',
                              fontSize: '0.85rem'
                            }}
                          >
                            {option.label}
                          </Typography>
                          <Typography 
                            variant="caption" 
                            dir="rtl"
                            sx={{ 
                              fontWeight: 700, 
                              color: 'primary.main', 
                              fontSize: '0.78rem',
                              fontFamily: 'system-ui'
                            }}
                          >
                            {option.labelAr}
                          </Typography>
                        </Box>

                        <Typography 
                          variant="caption" 
                          sx={{ 
                            color: '#71717a', 
                            mt: 0.5, 
                            display: 'block', 
                            fontSize: '0.75rem', 
                            lineHeight: 1.45 
                          }}
                        >
                          {option.description}
                        </Typography>

                        <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Chip
                            label={option.category}
                            size="small"
                            sx={{
                              height: '20px',
                              fontSize: '0.65rem',
                              fontWeight: 600,
                              borderRadius: '4px',
                              backgroundColor: '#e4e4e7',
                              color: '#71717a'
                            }}
                          />
                        </Box>
                      </Box>

                      {/* Checkmark indicator */}
                      <Box sx={{ flexShrink: 0, pt: 0.5 }}>
                        {isSelected ? (
                          <Box 
                            sx={{ 
                              width: 24, 
                              height: 24, 
                              borderRadius: 99, 
                              bgcolor: 'primary.main', 
                              color: '#ffffff', 
                              display: 'flex', 
                              alignItems: 'center', 
                              justifyContent: 'center',
                              boxShadow: '0 2px 4px color-mix(in srgb, var(--color-primary) 40%, transparent)'
                            }}
                          >
                            <CheckRoundedIcon sx={{ fontSize: 16 }} />
                          </Box>
                        ) : (
                          <Box 
                            sx={{ 
                              width: 24, 
                              height: 24, 
                              borderRadius: 99, 
                              border: '1px solid #d4d4d8', 
                              bgcolor: '#ffffff'
                            }} 
                          />
                        )}
                      </Box>
                    </ListItemButton>
                  </ListItem>
                );
              })}
            </List>
          )}
        </DialogContent>

        {/* Dialog Actions / Footer */}
        <DialogActions 
          sx={{ 
            p: { xs: 1.5, sm: 2 }, 
            bgcolor: '#ffffff', 
            borderTop: '1px solid #e4e4e7', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between' 
          }}
        >
          <Typography variant="caption" noWrap sx={{ color: '#71717a', fontSize: '0.75rem' }}>
            Sélection actuelle : <Box component="span" sx={{ fontWeight: 700, color: '#18181b' }}>{selectedForm.shortLabel}</Box>
          </Typography>
          
          <Button
            variant="contained"
            size="small"
            onClick={() => setIsOpen(false)}
            sx={{
              bgcolor: '#18181b',
              color: '#ffffff',
              borderRadius: '8px',
              textTransform: 'none',
              fontWeight: 700,
              fontSize: '0.8rem',
              px: 2.5,
              '&:hover': { bgcolor: '#3f3f46' }
            }}
          >
            Fermer
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
