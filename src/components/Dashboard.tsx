/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Facture, Ecriture, Compte, EnterpriseInfo, DeclarationG50 } from '../types';
import { FileText, TrendingUp, DollarSign, Wallet, ArrowUpRight, ArrowDownRight, ArrowRight, CheckCircle, AlertCircle, FileSpreadsheet, Calendar, Award, Fingerprint, X, Check, Building2, Hash, Receipt, ChevronDown, Filter, Sparkles } from 'lucide-react';
import { Alert, AlertTitle, Button, IconButton, Chip, Box, Stack } from '@mui/material';
import { useI18n } from '../i18n';
import { useAuth } from '../contexts/AuthContext';
import { parseJsonSafe } from '../utils/apiUtils';

interface DashboardProps {
  factures: Facture[];
  ecritures: Ecriture[];
  comptes: Compte[];
  enterprise: EnterpriseInfo;
  declarationsG50?: DeclarationG50[];
  onSetTab: (tab: string) => void;
}

export default React.memo(function Dashboard({ 
  factures, 
  ecritures, 
  comptes, 
  enterprise, 
  declarationsG50 = [],
  onSetTab 
}: DashboardProps) {
  const { t } = useI18n();
  const { token } = useAuth();
  const [declarations, setDeclarations] = useState<DeclarationG50[]>(() => {
    if (Array.isArray(declarationsG50) && declarationsG50.length > 0) {
      return declarationsG50;
    }
    try {
      const raw = localStorage.getItem('accounting_demo_db');
      if (raw) {
        const parsed = JSON.parse(raw);
        const active = parsed.companies?.[parsed.activeCompanyId] || Object.values(parsed.companies || {})[0];
        if (active?.declarationsG50 && Array.isArray(active.declarationsG50)) {
          return active.declarationsG50;
        }
      }
    } catch (_) {}
    return [];
  });

  const [dismissedMonths, setDismissedMonths] = useState<Set<string>>(() => {
    const set = new Set<string>();
    try {
      const raw = localStorage.getItem('g50_dismissed_months');
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list)) list.forEach(m => set.add(m));
      }
    } catch (_) {}
    return set;
  });
  const [isAlertDismissed, setIsAlertDismissed] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('ALL'); // 'ALL' or specific year 'YYYY' or month 'YYYY-MM'

  // Normalize declaration month into YYYY-MM
  const normalizeG50Month = (dec: any): string => {
    if (!dec) return '';
    if (typeof dec === 'string') {
      const match = dec.match(/^(\d{4})-(\d{1,2})/);
      if (match) return `${match[1]}-${match[2].padStart(2, '0')}`;
      return dec;
    }
    if (typeof dec.month === 'string') {
      const match = dec.month.match(/^(\d{4})-(\d{1,2})/);
      if (match) return `${match[1]}-${match[2].padStart(2, '0')}`;
      return dec.month;
    }
    if (dec.year && dec.month) {
      return `${dec.year}-${String(dec.month).padStart(2, '0')}`;
    }
    return String(dec.month || '');
  };

  // Dedicated loader for declarations from both localStorage and API
  const loadDeclarations = React.useCallback(async () => {
    let localList: DeclarationG50[] = [];
    try {
      const raw = localStorage.getItem('accounting_demo_db');
      if (raw) {
        const parsed = JSON.parse(raw);
        const active = parsed.companies?.[parsed.activeCompanyId] || Object.values(parsed.companies || {})[0];
        if (active?.declarationsG50 && Array.isArray(active.declarationsG50)) {
          localList = active.declarationsG50;
        }
      }
    } catch (_) {}

    try {
      const res = await fetch('/api/declarations-g50', {
        headers: { 
          'Authorization': `Bearer ${token || 'demo-token-12345'}`,
          'Accept': 'application/json'
        }
      });
      if (res.ok) {
        const data = await parseJsonSafe<DeclarationG50[]>(res, []);
        if (Array.isArray(data) && data.length > 0) {
          setDeclarations(data);
          return;
        }
      }
    } catch (_) {}

    if (localList.length > 0) {
      setDeclarations(localList);
    }
  }, [token]);

  // Sync when declarationsG50 prop updates from parent
  useEffect(() => {
    if (Array.isArray(declarationsG50) && declarationsG50.length > 0) {
      setDeclarations(prev => {
        const map = new Map<string, DeclarationG50>();
        (Array.isArray(prev) ? prev : []).forEach(d => {
          const m = normalizeG50Month(d);
          if (m) map.set(m, d);
        });
        declarationsG50.forEach(d => {
          const m = normalizeG50Month(d);
          if (m) map.set(m, d);
        });
        return Array.from(map.values()).sort((a, b) => (b.month || '').localeCompare(a.month || ''));
      });
    }
  }, [declarationsG50]);

  // Initial load and event listeners for real-time G50 declaration synchronization
  useEffect(() => {
    loadDeclarations();

    const handleDeclarationSaved = (e: any) => {
      const saved = e.detail?.declaration;
      const month = e.detail?.month;
      if (saved || month) {
        setDeclarations(prev => {
          const normMonth = normalizeG50Month(saved || { month });
          const filtered = (Array.isArray(prev) ? prev : []).filter(d => normalizeG50Month(d) !== normMonth && (!saved?.id || d.id !== saved.id));
          return saved ? [saved, ...filtered] : filtered;
        });
      }
      loadDeclarations();
    };

    const handleDeclarationDeleted = (e: any) => {
      const id = e.detail?.id;
      if (id) {
        setDeclarations(prev => (Array.isArray(prev) ? prev : []).filter(d => d.id !== id && String(d.id) !== String(id)));
      }
      loadDeclarations();
    };

    window.addEventListener('g50-declaration-saved', handleDeclarationSaved);
    window.addEventListener('g50-declaration-deleted', handleDeclarationDeleted);
    window.addEventListener('storage', loadDeclarations);
    window.addEventListener('focus', loadDeclarations);

    return () => {
      window.removeEventListener('g50-declaration-saved', handleDeclarationSaved);
      window.removeEventListener('g50-declaration-deleted', handleDeclarationDeleted);
      window.removeEventListener('storage', loadDeclarations);
      window.removeEventListener('focus', loadDeclarations);
    };
  }, [loadDeclarations]);

  // Set of declared months (normalized YYYY-MM)
  const declaredMonthsSet = useMemo(() => {
    const set = new Set<string>();
    if (Array.isArray(declarations)) {
      declarations.forEach(d => {
        const norm = normalizeG50Month(d);
        if (norm) set.add(norm);
      });
    }
    return set;
  }, [declarations]);

  // Months with accounting activity subject to G50 (invoices or operational entries)
  const activityMonths = useMemo(() => {
    const set = new Set<string>();
    // Factures always generate VAT & turnover obligations
    factures.forEach(f => {
      if (f.date) {
        const m = f.date.substring(0, 7);
        if (m.match(/^\d{4}-\d{2}$/)) set.add(m);
      }
    });
    // Operational journal entries (excluding opening balance / capital entries on 01/01)
    ecritures.forEach(e => {
      if (!e.date) return;
      const m = e.date.substring(0, 7);
      if (!m.match(/^\d{4}-\d{2}$/)) return;

      const isOpeningBalance = e.journal === 'OD' && (
        (e.libelle && (e.libelle.toLowerCase().includes('à-nouveau') || e.libelle.toLowerCase().includes('a-nouveau') || e.libelle.toLowerCase().includes('capital') || e.libelle.toLowerCase().includes('ouverture')))
      );
      if (isOpeningBalance) return;

      const isTaxableOperation = e.journal === 'VENTE' || e.journal === 'ACHAT' ||
        e.lignes?.some(l => l.compteNumero?.startsWith('7') || l.compteNumero?.startsWith('60') || l.compteNumero?.startsWith('445') || l.compteNumero?.startsWith('63'));

      if (isTaxableOperation) {
        set.add(m);
      }
    });
    return Array.from(set).sort().reverse();
  }, [factures, ecritures]);

  // Available unique years from activity and enterprise fiscal year
  const availableYears = useMemo(() => {
    const yearsSet = new Set<string>();
    if (enterprise.exercice) {
      yearsSet.add(String(enterprise.exercice));
    }
    activityMonths.forEach(m => {
      const y = m.substring(0, 4);
      if (y) yearsSet.add(y);
    });
    return Array.from(yearsSet).sort().reverse();
  }, [activityMonths, enterprise.exercice]);

  const currentYearStr = String(enterprise.exercice || new Date().getFullYear());

  // Target period (previous month YYYY-MM)
  const getPreviousMonthString = (): string => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  };

  const getCurrentMonthString = (): string => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  };

  const prevMonthStr = getPreviousMonthString();
  const currMonthStr = getCurrentMonthString();

  // Find undeclared activity periods strictly for the CURRENT FISCAL YEAR
  const currentYearActivityMonths = useMemo(() => {
    return activityMonths.filter(m => m.startsWith(currentYearStr));
  }, [activityMonths, currentYearStr]);

  const undeclaredCurrentYearMonths = useMemo(() => {
    return currentYearActivityMonths.filter(m => !declaredMonthsSet.has(m));
  }, [currentYearActivityMonths, declaredMonthsSet]);

  // Check if all relevant periods for the current fiscal year are declared
  const isG50FullyDeclared = currentYearActivityMonths.length > 0
    ? undeclaredCurrentYearMonths.length === 0
    : (declarations.length > 0 || (prevMonthStr.startsWith(currentYearStr) ? declaredMonthsSet.has(prevMonthStr) : true));

  // Latest undeclared target period for current year
  const targetPeriodToDeclare = useMemo(() => {
    if (undeclaredCurrentYearMonths.length > 0) {
      return undeclaredCurrentYearMonths[0];
    }
    // If all active months are already declared, no pending target
    if (currentYearActivityMonths.length > 0) {
      return null;
    }
    // If no active commercial transactions yet in year, check prior month only if not declared
    if (prevMonthStr.startsWith(currentYearStr) && !declaredMonthsSet.has(prevMonthStr)) {
      return prevMonthStr;
    }
    return null;
  }, [undeclaredCurrentYearMonths, currentYearActivityMonths, prevMonthStr, currentYearStr, declaredMonthsSet]);

  // G50 Deadline Alert (Deadline is 20th of each month in Algeria)
  const today = new Date();
  const currentDay = today.getDate();
  const daysUntilDeadline = 20 - currentDay;

  // Check if the target period has already been declared or dismissed
  const isTargetPeriodDeclared = targetPeriodToDeclare ? declaredMonthsSet.has(targetPeriodToDeclare) : false;
  const isTargetPeriodDismissed = targetPeriodToDeclare ? dismissedMonths.has(targetPeriodToDeclare) : false;

  // Notification / Alert Rule:
  // When G50 has been declared, erase / dismiss the alert in the dashboard immediately.
  const showG50Alert = enterprise.regime === 'REEL' && 
    !isG50FullyDeclared && 
    !isAlertDismissed && 
    !!targetPeriodToDeclare && 
    !isTargetPeriodDeclared &&
    !isTargetPeriodDismissed &&
    targetPeriodToDeclare.startsWith(currentYearStr);

  // Filtered ecritures and factures according to selected period
  const filteredEcritures = useMemo(() => {
    if (selectedPeriod === 'ALL') return ecritures;
    return ecritures.filter(e => {
      if (!e.date) return false;
      if (selectedPeriod.length === 4) { // Year format YYYY
        return e.date.startsWith(selectedPeriod);
      }
      // Month format YYYY-MM
      return e.date.startsWith(selectedPeriod);
    });
  }, [ecritures, selectedPeriod]);

  const filteredFactures = useMemo(() => {
    if (selectedPeriod === 'ALL') return factures;
    return factures.filter(f => {
      if (!f.date) return false;
      if (selectedPeriod.length === 4) { // Year format YYYY
        return f.date.startsWith(selectedPeriod);
      }
      return f.date.startsWith(selectedPeriod);
    });
  }, [factures, selectedPeriod]);

  // Account calculations for KPIs
  const getAccountBalance = (num: string): number => {
    let debits = 0;
    let credits = 0;
    filteredEcritures.forEach(e => {
      e.lignes.forEach(l => {
        if (l.compteNumero === num) {
          debits += l.debit;
          credits += l.credit;
        }
      });
    });
    return debits - credits;
  };

  const getPrefixBalance = (prefix: string): number => {
    let debits = 0;
    let credits = 0;
    filteredEcritures.forEach(e => {
      e.lignes.forEach(l => {
        if (l.compteNumero.startsWith(prefix)) {
          debits += l.debit;
          credits += l.credit;
        }
      });
    });
    return debits - credits;
  };

  // KPI Calculations
  const totalSalesHT = -getPrefixBalance('70'); // Credit balance normal
  const totalPurchasesHT = getPrefixBalance('60'); // Debit balance normal
  const rawResult = totalSalesHT - totalPurchasesHT;

  const bankCCPBalance = getAccountBalance('512') + getAccountBalance('515');
  const cashBalance = getAccountBalance('53');
  const totalTreasury = bankCCPBalance + cashBalance;

  // Pending actions
  const draftInvoices = filteredFactures.filter(f => !f.isAccounted);

  return (
    <div className="space-y-6">
      {/* G50 Deadline Notification - Restyled to Material UI (MUI) Alert */}
      {showG50Alert && (
        <Alert
          id="dashboard-g50-deadline-alert"
          severity="warning"
          variant="filled"
          onClose={() => {
            setIsAlertDismissed(true);
            if (targetPeriodToDeclare) {
              setDismissedMonths(prev => {
                const updated = new Set(prev);
                updated.add(targetPeriodToDeclare);
                try {
                  localStorage.setItem('g50_dismissed_months', JSON.stringify(Array.from(updated)));
                } catch (_) {}
                return updated;
              });
            }
          }}
          action={
            <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 1, mr: 0.5 }}>
              <Button
                id="btn-declare-g50-mui"
                color="inherit"
                size="small"
                variant="contained"
                onClick={() => {
                  if (targetPeriodToDeclare) {
                    try {
                      localStorage.setItem('g50_target_month', targetPeriodToDeclare);
                    } catch (_) {}
                  }
                  onSetTab('G50');
                }}
                endIcon={<ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />}
                sx={{
                  bgcolor: 'rgba(0, 0, 0, 0.18)',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.75rem',
                  textTransform: 'none',
                  borderRadius: '8px',
                  boxShadow: 'none',
                  px: 1.75,
                  py: 0.5,
                  '&:hover': {
                    bgcolor: 'rgba(0, 0, 0, 0.28)',
                    boxShadow: 'none',
                  }
                }}
              >
                Déclarer G50
              </Button>
              <IconButton
                id="btn-dismiss-g50-alert"
                size="small"
                aria-label="close"
                color="inherit"
                onClick={() => {
                  setIsAlertDismissed(true);
                  if (targetPeriodToDeclare) {
                    setDismissedMonths(prev => {
                      const updated = new Set(prev);
                      updated.add(targetPeriodToDeclare);
                      try {
                        localStorage.setItem('g50_dismissed_months', JSON.stringify(Array.from(updated)));
                      } catch (_) {}
                      return updated;
                    });
                  }
                }}
                sx={{
                  opacity: 0.8,
                  '&:hover': { opacity: 1, bgcolor: 'rgba(0, 0, 0, 0.12)' }
                }}
              >
                <X className="w-4 h-4" />
              </IconButton>
            </Box>
          }
          sx={{
            borderRadius: '14px',
            alignItems: 'center',
            boxShadow: '0 4px 14px rgba(245, 158, 11, 0.25)',
            fontSize: '0.8125rem',
            py: 1,
            px: 2,
            bgcolor: '#d97706',
            color: '#ffffff',
            '& .MuiAlert-icon': {
              fontSize: '1.25rem',
              mr: 1.5,
              color: '#ffffff'
            },
            '& .MuiAlert-message': {
              width: '100%',
              pr: 2
            },
            '& .MuiAlert-action': {
              pt: 0,
              alignSelf: 'center'
            }
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 0.25 }}>
            <AlertTitle sx={{ fontWeight: 800, fontSize: '0.85rem', mb: 0, lineHeight: 1.2, color: '#ffffff' }}>
              Déclaration G50 - Échéance Proche
            </AlertTitle>
            <Chip
              label={`Période ${targetPeriodToDeclare || activityMonths[0] || prevMonthStr}`}
              size="small"
              sx={{
                height: '20px',
                fontSize: '0.6875rem',
                fontWeight: 800,
                bgcolor: 'rgba(255, 255, 255, 0.22)',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.35)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}
            />
          </Box>
          <Box sx={{ fontSize: '0.75rem', opacity: 0.95, lineHeight: 1.4 }}>
            {daysUntilDeadline === 0 
              ? "Aujourd'hui est le dernier jour pour déposer et payer votre déclaration G50 !" 
              : daysUntilDeadline > 0
              ? `Il vous reste ${daysUntilDeadline} jour${daysUntilDeadline > 1 ? 's' : ''} pour déposer votre déclaration G50 (date limite le 20 du mois).`
              : "La date limite de déclaration G50 pour cette période est échue. Veuillez régulariser."}
          </Box>
        </Alert>
      )}

      {/* Welcome Banner - Custom Green Gradient matching Navigation */}
      <div 
        id="dashboard-welcome-banner"
        className="relative rounded-2xl overflow-hidden p-4 sm:p-5 md:p-6 backdrop-blur-xl border transition-all duration-300 text-white"
        style={{
          background: 'linear-gradient(135deg, color-mix(in srgb, var(--color-primary) 92%, transparent) 0%, color-mix(in srgb, var(--color-primary-400) 88%, transparent) 100%)',
          borderColor: 'color-mix(in srgb, var(--color-primary) 40%, transparent)',
          boxShadow: '0 4px 16px color-mix(in srgb, var(--color-primary) 35%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.3)'
        }}
      >
        
        {/* Subtle Ambient Gradients for Depth */}
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/10 via-transparent to-black/5 pointer-events-none" />
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-primary-300/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 lg:gap-6 text-white">
          {/* Left: Enterprise title & summary */}
          <div className="space-y-4 max-w-xl text-white">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/20 backdrop-blur-md text-white rounded-lg text-[10px] font-black tracking-widest uppercase border border-white/30 shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                Système Comptable Financier (SCF) Algérien
              </span>
              
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/20 backdrop-blur-md text-white rounded-lg text-[10px] font-black tracking-widest uppercase border border-white/30 shadow-sm">
                <Calendar className="w-3.5 h-3.5 text-white" />
                Exercice {enterprise.exercice}
              </span>
            </div>
            
            <div className="flex items-start sm:items-center gap-4 text-white">
              <div className="hidden sm:flex p-3.5 bg-white/20 backdrop-blur-md rounded-xl border border-white/30 shadow-sm text-white shrink-0">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl lg:text-2xl font-black font-sans tracking-tight leading-tight text-white">
                  {enterprise.nom}
                </h2>
                <p className="text-sm text-white mt-1 leading-relaxed font-medium">
                  {t('dashboard.welcome')}
                </p>
              </div>
            </div>
          </div>
          
          {/* Right: Consolidated Legal Info Tab */}
          <div className="w-full xl:w-auto shrink-0 flex text-white">
            <div className="bg-white/15 backdrop-blur-md border border-white/25 shadow-sm rounded-xl p-4 flex flex-col gap-3 flex-1 text-white">
              <div className="flex items-center justify-between border-b border-white/20 pb-3 mb-1 text-white">
                <span className="text-[10px] font-black uppercase tracking-widest text-white flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-white" /> Informations Légales
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-black uppercase tracking-widest text-white bg-white/20 px-2 py-1 rounded-md border border-white/25 flex items-center gap-1.5">
                    <Award className="w-3 h-3 text-white" />
                    {enterprise.regime === 'REEL' ? 'Régime du Réel' : `IFU (${enterprise.ifuRate}%)`}
                  </span>
                  {enterprise.regime === 'REEL' && isG50FullyDeclared && declarations.length > 0 && (
                    <span 
                      id="badge-g50-status-declared"
                      className="text-[9px] font-black uppercase tracking-widest text-white bg-emerald-500/40 px-2 py-1 rounded-md border border-white/30 flex items-center gap-1.5 shadow-sm"
                    >
                      <CheckCircle className="w-3 h-3 text-white" />
                      G50 Déclarée
                    </span>
                  )}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-x-8 sm:gap-x-12 gap-y-3 text-white">
                <div className="flex flex-col">
                  <span className="text-[9px] text-white font-black uppercase tracking-widest flex items-center gap-1 mb-0.5">
                    <Fingerprint className="w-3 h-3 text-white" /> NIF
                  </span>
                  <span className="text-xs font-mono font-bold text-white truncate">{enterprise.nif || '—'}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] text-white font-black uppercase tracking-widest flex items-center gap-1 mb-0.5">
                    <Hash className="w-3 h-3 text-white" /> NIS
                  </span>
                  <span className="text-xs font-mono font-bold text-white truncate">{enterprise.nis || '—'}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] text-white font-black uppercase tracking-widest flex items-center gap-1 mb-0.5">
                    <Building2 className="w-3 h-3 text-white" /> RC
                  </span>
                  <span className="text-xs font-mono font-bold text-white truncate">{enterprise.rc || '—'}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] text-white font-black uppercase tracking-widest flex items-center gap-1 mb-0.5">
                    <Receipt className="w-3 h-3 text-white" /> Art. Impo (AI)
                  </span>
                  <span className="text-xs font-mono font-bold text-white truncate">{enterprise.ai || '—'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards with Soft Gradients & Specular Reflections */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1 */}
        <div className="ambient-card p-6 rounded-2xl flex justify-between items-start reflection-shine">
          <div className="space-y-2 relative z-10">
            <span className="text-[10px] text-zinc-400 font-black uppercase tracking-widest">{t('dashboard.salesHT')}</span>
            <div className="text-2xl font-black font-mono text-primary-500 dark:text-primary-400 tracking-tight">
              {totalSalesHT?.toLocaleString()} <span className="text-xs font-semibold text-primary-500/70 dark:text-primary-400/70">DA</span>
            </div>
            <span className="text-[10px] text-success font-bold flex items-center gap-1">
              <ArrowUpRight className="w-4 h-4 shrink-0 text-success" /> {t('dashboard.accounts70')}
            </span>
          </div>
          <div className="p-3 bg-success-500/10 text-success rounded-xl border border-success-500/25 shadow-sm shadow-success-500/10 relative z-10">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 2 */}
        <div className="ambient-card p-6 rounded-2xl flex justify-between items-start reflection-shine">
          <div className="space-y-2 relative z-10">
            <span className="text-[10px] text-zinc-400 font-black uppercase tracking-widest">{t('dashboard.purchasesHT')}</span>
            <div className="text-2xl font-black font-mono text-warning tracking-tight">
              {totalPurchasesHT?.toLocaleString()} <span className="text-xs font-semibold text-warning/70">DA</span>
            </div>
            <span className="text-[10px] text-warning font-bold flex items-center gap-1">
              <ArrowDownRight className="w-4 h-4 shrink-0 text-warning" /> {t('dashboard.accounts60')}
            </span>
          </div>
          <div className="p-3 bg-warning/10 text-warning rounded-xl border border-warning/25 shadow-sm shadow-warning/10 relative z-10">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 3 */}
        <div className="ambient-card p-6 rounded-2xl flex justify-between items-start reflection-shine">
          <div className="space-y-2 relative z-10">
            <span className="text-[10px] text-zinc-400 font-black uppercase tracking-widest">{t('dashboard.resultHT')}</span>
            <div className={`text-2xl font-black font-mono tracking-tight text-primary-600 dark:text-primary-400`}>
              {rawResult?.toLocaleString()} <span className="text-xs font-semibold text-primary-600/70 dark:text-primary-400/70">DA</span>
            </div>
            <span className="text-[10px] text-zinc-400 font-medium">
              {t('dashboard.salesMinusPurchases')}
            </span>
          </div>
          <div className="p-3 bg-primary/15 text-primary-400 rounded-xl border border-primary/30 shadow-sm shadow-primary/10 relative z-10">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 4 */}
        <div className="ambient-card p-6 rounded-2xl flex justify-between items-start reflection-shine">
          <div className="space-y-2 relative z-10">
            <span className="text-[10px] text-zinc-400 font-black uppercase tracking-widest">{t('dashboard.treasury')}</span>
            <div className="text-2xl font-black font-mono text-success tracking-tight">
              {totalTreasury?.toLocaleString()} <span className="text-xs font-semibold text-success/70">DA</span>
            </div>
            <span className="text-[10px] text-zinc-400 font-medium">
              {t('dashboard.banksAndCash')}
            </span>
          </div>
          <div className="p-3 bg-success-500/10 text-success rounded-xl border border-success-500/25 shadow-sm shadow-success-500/10 relative z-10">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Actions / Drafts */}
        <div className="lg:col-span-2 space-y-6">
          <div className="ambient-card rounded-2xl overflow-hidden">
            <div className="px-6 py-4.5 border-b border-zinc-800/80 flex justify-between items-center bg-zinc-900/60 backdrop-blur-md">
              <h3 className="font-extrabold text-[#007A3D] dark:text-[#007A3D] text-sm uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-3 bg-primary rounded-xs shadow-[0_0_8px_color-mix(in srgb, var(--color-primary) 50%, transparent)]" />
                Factures à comptabiliser ({draftInvoices.length})
              </h3>
              <button 
                onClick={() => onSetTab('FACTURES')} 
                className="text-xs text-primary hover:text-primary-300 font-extrabold tracking-wide transition-all hover:underline cursor-pointer"
              >
                Tout voir
              </button>
            </div>
            <div className="p-2 divide-y divide-zinc-800/50">
              {draftInvoices.length > 0 ? (
                draftInvoices.map((f) => (
                  <div key={f.id} className="p-4 flex justify-between items-center text-xs hover:bg-zinc-800/40 rounded-xl transition-all">
                    <div className="space-y-1">
                      <div className="font-mono font-black text-zinc-100 text-sm">{f.numero}</div>
                      <div className="text-zinc-400 font-medium">
                        Client/Fournisseur: <span className="font-bold text-zinc-300">{f.tiersNom}</span> <span className="text-zinc-600">|</span> Date: <span className="font-bold text-zinc-300">{f.date}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="font-mono font-extrabold text-zinc-100 bg-zinc-950/60 border border-zinc-800/60 px-2.5 py-1 rounded-lg shadow-inner">{(f.totalTTC || 0)?.toLocaleString()} DA</div>
                      <span className="bg-warning/10 text-warning text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border border-warning/20 shadow-sm">
                        Brouillon
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-xs text-zinc-500 flex flex-col items-center justify-center gap-3">
                  <div className="p-3 bg-success-500/10 text-success rounded-full border border-success-500/20 shadow-lg shadow-success-500/10">
                    <CheckCircle className="w-7 h-7 text-success" />
                  </div>
                  <span className="font-bold text-zinc-300">Toutes les factures d'achat et vente sont comptabilisées !</span>
                </div>
              )}
            </div>
          </div>

          {/* Quick Stats on standard counts */}
          <div className="ambient-card rounded-2xl p-6 space-y-5">
            <h3 className="font-extrabold text-[#007A3D] dark:text-[#007A3D] text-sm uppercase tracking-wider flex items-center gap-2">
              <span className="w-1.5 h-3 bg-primary rounded-xs shadow-[0_0_8px_color-mix(in srgb, var(--color-primary) 50%, transparent)]" />
              Répartition des Écritures par Journal
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5 text-center">
              {['OD', 'ACHAT', 'VENTE', 'BANQUE', 'CAISSE'].map(j => {
                const count = ecritures.filter(e => e.journal === j).length;
                return (
                  <div key={j} className="bg-zinc-950/40 p-4 rounded-xl border border-zinc-800/60 space-y-1.5 hover:border-zinc-700/90 transition-all hover:scale-[1.02] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                    <div className="text-[10px] uppercase font-black text-zinc-400 tracking-widest">{j}</div>
                    <div className="text-2xl font-black font-mono text-primary-400 leading-none drop-shadow-sm">{count}</div>
                    <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">écritures</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column - User Guide & Setup checklist */}
        <div className="space-y-6">
          <div className="ambient-card p-6 rounded-2xl space-y-5">
            <h3 className="font-extrabold text-[#007A3D] dark:text-[#007A3D] text-xs uppercase tracking-widest flex items-center gap-2 pb-1 border-b border-zinc-800/80">
              Guide de Démarrage Rapide
            </h3>
            
            <div className="space-y-4.5 text-xs text-zinc-400">
              {/* Step 1 */}
              <div className="flex gap-3.5">
                <div className="bg-primary/15 text-primary-300 font-extrabold rounded-full w-6 h-6 flex items-center justify-center shrink-0 border border-primary/30 text-xs shadow-[0_0_10px_color-mix(in srgb, var(--color-primary) 20%, transparent)]">
                  1
                </div>
                <div>
                  <strong className="text-zinc-200 font-bold text-sm">Personnalisez votre plan comptable :</strong>
                  <p className="mt-1 text-zinc-400 font-medium">Ajoutez de nouveaux comptes SCF de classe 1 à 7 selon vos besoins.</p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex gap-3.5">
                <div className="bg-primary/15 text-primary-300 font-extrabold rounded-full w-6 h-6 flex items-center justify-center shrink-0 border border-primary/30 text-xs shadow-[0_0_10px_color-mix(in srgb, var(--color-primary) 20%, transparent)]">
                  2
                </div>
                <div>
                  <strong className="text-zinc-200 font-bold text-sm">Saisissez les factures :</strong>
                  <p className="mt-1 text-zinc-400 font-medium">Générez des factures de vente avec calcul automatique du timbre fiscal algérien.</p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex gap-3.5">
                <div className="bg-primary/15 text-primary-300 font-extrabold rounded-full w-6 h-6 flex items-center justify-center shrink-0 border border-primary/30 text-xs shadow-[0_0_10px_color-mix(in srgb, var(--color-primary) 20%, transparent)]">
                  3
                </div>
                <div>
                  <strong className="text-zinc-200 font-bold text-sm">Comptabilisez en 1 clic :</strong>
                  <p className="mt-1 text-zinc-400 font-medium">Cliquez sur "Comptabiliser" pour insérer les écritures de débit/crédit correspondantes dans le Grand Livre.</p>
                </div>
              </div>

              {/* Step 4 */}
              <div className="flex gap-3.5">
                <div className="bg-primary/15 text-primary-300 font-extrabold rounded-full w-6 h-6 flex items-center justify-center shrink-0 border border-primary/30 text-xs shadow-[0_0_10px_color-mix(in srgb, var(--color-primary) 20%, transparent)]">
                  4
                </div>
                <div>
                  <strong className="text-zinc-200 font-bold text-sm">Éditez les déclarations :</strong>
                  <p className="mt-1 text-zinc-400 font-medium">Consultez en temps réel la déclaration G50 ou l'IFU G12 calculée d'après vos flux.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Apple Glass Premium Card - Conformité SCF Algérien */}
          <div 
            className="group/glass relative overflow-hidden p-4 sm:p-5 rounded-2xl flex items-center justify-between gap-3 text-xs transition-all duration-300 hover:scale-[1.01]"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.02) 100%)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.15), inset 0 1px 1px 0 rgba(255, 255, 255, 0.2)',
            }}
          >
            {/* Ambient specular highlight */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-transparent opacity-0 group-hover/glass:opacity-100 transition-opacity duration-500 pointer-events-none" />
            
            <div className="flex items-center gap-3 sm:gap-4 min-w-0 relative z-10">
              <div 
                className="p-2.5 rounded-xl shrink-0"
                style={{
                  background: 'linear-gradient(135deg, color-mix(in srgb, var(--color-primary-400) 20%, transparent) 0%, color-mix(in srgb, var(--color-primary-400) 5%, transparent) 100%)',
                  border: '1px solid color-mix(in srgb, var(--color-primary-400) 30%, transparent)',
                  boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.2), 0 0 12px color-mix(in srgb, var(--color-primary-400) 20%, transparent)',
                }}
              >
                <CheckCircle className="w-4 h-4 text-primary-400 drop-shadow-[0_0_8px_color-mix(in srgb, var(--color-primary-400) 50%, transparent)]" />
              </div>
              <div className="min-w-0">
                <span 
                  className="block font-black text-primary-400 text-xs sm:text-sm truncate tracking-wide"
                  style={{ color: 'var(--color-primary-400)' }}
                >
                  Conformité SCF Algérien
                </span>
                <span className="block text-[10px] text-zinc-600 dark:text-zinc-300 font-medium mt-0.5 opacity-90">
                  Loi 07-11 • Règles comptables officielles
                </span>
              </div>
            </div>
            
            <span 
              className="px-3 py-1.5 text-[9px] font-black uppercase tracking-widest rounded-full shrink-0 relative z-10"
              style={{
                background: 'color-mix(in srgb, var(--color-primary-400) 10%, transparent)',
                border: '1px solid color-mix(in srgb, var(--color-primary-400) 30%, transparent)',
                color: 'var(--color-primary-400)',
                boxShadow: '0 0 10px color-mix(in srgb, var(--color-primary-400) 10%, transparent)'
              }}
            >
              Certifié
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});
