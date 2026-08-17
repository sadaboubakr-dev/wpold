/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Facture, Ecriture, Compte, EnterpriseInfo, DeclarationG50 } from '../types';
import { FileText, TrendingUp, DollarSign, Wallet, ArrowUpRight, ArrowDownRight, ArrowRight, CheckCircle, AlertCircle, FileSpreadsheet, Calendar, Award, Fingerprint, X, Check, Building2, Hash, Receipt, ChevronDown, Filter } from 'lucide-react';
import { useI18n } from '../i18n';
import { useAuth } from '../contexts/AuthContext';
import { parseJsonSafe } from '../utils/apiUtils';

interface DashboardProps {
  factures: Facture[];
  ecritures: Ecriture[];
  comptes: Compte[];
  enterprise: EnterpriseInfo;
  onSetTab: (tab: string) => void;
}

export default function Dashboard({ factures, ecritures, comptes, enterprise, onSetTab }: DashboardProps) {
  const { t } = useI18n();
  const { token } = useAuth();
  const [declarations, setDeclarations] = useState<DeclarationG50[]>([]);
  const [isAlertDismissed, setIsAlertDismissed] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('ALL'); // 'ALL' or specific year 'YYYY' or month 'YYYY-MM'

  useEffect(() => {
    if (!token) return;
    if (token === 'demo-token-12345') {
      try {
        const raw = localStorage.getItem('accounting_demo_db');
        if (raw) {
          const parsed = JSON.parse(raw);
          const active = parsed.companies?.[parsed.activeCompanyId] || Object.values(parsed.companies || {})[0];
          if (active?.declarationsG50 && Array.isArray(active.declarationsG50)) {
            setDeclarations(active.declarationsG50);
            return;
          }
        }
      } catch (_) {}
    }
    fetch('/api/declarations-g50', {
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      }
    })
      .then(async res => {
        if (res.ok) {
          const data = await parseJsonSafe<DeclarationG50[]>(res, []);
          return Array.isArray(data) ? data : [];
        }
        return [];
      })
      .then(data => setDeclarations(data))
      .catch(() => setDeclarations([]));
  }, [token]);

  // Helper to normalize declaration month into YYYY-MM
  const normalizeG50Month = (dec: any): string => {
    if (!dec) return '';
    if (typeof dec.month === 'string' && dec.month.includes('-')) {
      return dec.month;
    }
    if (dec.year && dec.month) {
      return `${dec.year}-${String(dec.month).padStart(2, '0')}`;
    }
    return String(dec.month || '');
  };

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

  // Months with accounting activity (invoices or entries)
  const activityMonths = useMemo(() => {
    const set = new Set<string>();
    factures.forEach(f => {
      if (f.date) {
        const m = f.date.substring(0, 7);
        if (m.match(/^\d{4}-\d{2}$/)) set.add(m);
      }
    });
    ecritures.forEach(e => {
      if (e.date) {
        const m = e.date.substring(0, 7);
        if (m.match(/^\d{4}-\d{2}$/)) set.add(m);
      }
    });
    return Array.from(set).sort().reverse();
  }, [factures, ecritures]);

  // Available unique years from activity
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

  const currentYearStr = String(new Date().getFullYear());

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

  // Find undeclared activity periods strictly for the CURRENT YEAR
  const currentYearActivityMonths = useMemo(() => {
    return activityMonths.filter(m => m.startsWith(currentYearStr));
  }, [activityMonths, currentYearStr]);

  const undeclaredCurrentYearMonths = useMemo(() => {
    return currentYearActivityMonths.filter(m => !declaredMonthsSet.has(m));
  }, [currentYearActivityMonths, declaredMonthsSet]);

  // Latest undeclared target period for current year
  const targetPeriodToDeclare = undeclaredCurrentYearMonths[0] || (
    prevMonthStr.startsWith(currentYearStr) && !declaredMonthsSet.has(prevMonthStr)
      ? prevMonthStr
      : (currMonthStr.startsWith(currentYearStr) && !declaredMonthsSet.has(currMonthStr) ? currMonthStr : null)
  );

  // Check if all relevant periods for the current year are declared
  const isG50FullyDeclared = currentYearActivityMonths.length > 0
    ? undeclaredCurrentYearMonths.length === 0
    : (prevMonthStr.startsWith(currentYearStr) ? declaredMonthsSet.has(prevMonthStr) : true);

  // G50 Deadline Alert (Deadline is 20th of each month in Algeria)
  const today = new Date();
  const currentDay = today.getDate();
  const daysUntilDeadline = 20 - currentDay;

  // Notification rule:
  // Show notification ONLY for the current year when there are undeclared months in current year
  const showG50Alert = enterprise.regime === 'REEL' && !isG50FullyDeclared && !isAlertDismissed && !!targetPeriodToDeclare && targetPeriodToDeclare.startsWith(currentYearStr);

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
      {/* G50 Deadline Notification - Automatically hidden when G50 is declared */}
      {showG50Alert && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 rounded-xl text-amber-400 shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-amber-300 font-black text-sm">Déclaration G50 - Échéance Proche</h4>
                <span className="text-[10px] bg-amber-500/20 border border-amber-500/30 text-amber-300 px-2 py-0.5 rounded-full font-bold uppercase">
                  Période {targetPeriodToDeclare || activityMonths[0] || prevMonthStr}
                </span>
              </div>
              <p className="text-amber-200/80 text-xs mt-0.5">
                {daysUntilDeadline === 0 
                  ? "Aujourd'hui est le dernier jour pour déposer et payer votre déclaration G50 !" 
                  : daysUntilDeadline > 0
                  ? `Il vous reste ${daysUntilDeadline} jour${daysUntilDeadline > 1 ? 's' : ''} pour déposer votre déclaration G50 (date limite le 20 du mois).`
                  : "La date limite de déclaration G50 pour cette période est échue. Veuillez régulariser."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-center">
            <button 
              onClick={() => onSetTab('G50')}
              className="p-2.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 rounded-xl transition-all shadow-md active:scale-95 cursor-pointer flex items-center justify-center hover:shadow-amber-500/20"
              title="Déclarer le G50"
              aria-label="Déclarer le G50"
            >
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
            <button
              onClick={() => setIsAlertDismissed(true)}
              className="p-2.5 text-amber-200/80 hover:text-white rounded-xl hover:bg-amber-500/20 transition-colors cursor-pointer flex items-center justify-center"
              title="Fermer la notification"
              aria-label="Fermer la notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Welcome Banner - Ultra-Refined Apple Glass & Executive Design */}
      <div 
        className="banner-white-force group relative overflow-hidden rounded-3xl p-6 sm:p-8 text-white transition-all duration-500 border border-white/20 dark:border-white/15" 
        style={{ 
          backgroundColor: '#007A3D',
          backgroundImage: 'radial-gradient(140% 140% at 0% 0%, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0.05) 45%, rgba(0, 0, 0, 0.15) 100%)',
          boxShadow: '0 24px 48px -12px rgba(0, 80, 40, 0.38), inset 0 1px 1px 0 rgba(255, 255, 255, 0.45), inset 0 -1px 1px 0 rgba(0, 0, 0, 0.12)',
          color: '#ffffff'
        }}
      >
        {/* Subtle Ambient Apple Sheen & Specular Reflections */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/[0.08] via-transparent to-black/[0.06] pointer-events-none" />
        <div className="absolute -top-32 -left-32 w-80 h-80 rounded-full bg-white/[0.12] blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-80 h-80 rounded-full bg-emerald-300/[0.12] blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-7">
          {/* Left: Enterprise title & summary */}
          <div className="space-y-4 max-w-2xl text-white">
            <div className="flex flex-wrap items-center gap-2">
              <span 
                className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white/15 backdrop-blur-xl rounded-full text-white text-[11px] font-bold tracking-wide border border-white/25 shadow-sm"
                style={{ color: '#ffffff' }}
              >
                <span className="w-2 h-2 rounded-full bg-white animate-pulse shadow-sm" />
                <span>Système Comptable Financier (SCF) Algérien</span>
              </span>
              {/* Static Exercice Year Badge */}
              <span 
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white/15 backdrop-blur-xl rounded-full text-white text-[11px] font-bold border border-white/25 shadow-sm"
                style={{ color: '#ffffff' }}
              >
                <Calendar className="w-3.5 h-3.5 text-white" />
                <span>Exercice Fiscal {enterprise.exercice}</span>
              </span>
            </div>

            <div className="flex items-start gap-4">
              <div className="hidden sm:flex p-3 bg-white/15 backdrop-blur-xl rounded-2xl border border-white/25 text-white shrink-0 shadow-sm">
                <Building2 className="w-7 h-7 text-white" />
              </div>
              <div>
                <h2 
                  className="text-2xl sm:text-3xl lg:text-[32px] font-extrabold font-sans tracking-tight text-white leading-tight" 
                  style={{ color: '#ffffff' }}
                >
                  {enterprise.nom}
                </h2>
                <p 
                  className="text-sm text-white mt-1.5 leading-relaxed font-normal max-w-xl" 
                  style={{ color: '#ffffff', opacity: 1 }}
                >
                  {t('dashboard.welcome')}
                </p>
              </div>
            </div>
          </div>

          {/* Right: Apple Glass Metric Badges Grid (NIF, RC, NIS, AI, Exercice, Régime) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 w-full xl:w-auto shrink-0 text-white">
            {/* Metric 1: NIF */}
            <div 
              className="group/card bg-white/[0.10] hover:bg-white/[0.18] backdrop-blur-2xl px-3.5 py-3 rounded-2xl border border-white/20 hover:border-white/40 transition-all duration-300 flex items-center gap-3 min-w-[145px] shadow-sm"
              style={{ 
                boxShadow: '0 8px 20px -6px rgba(0, 0, 0, 0.18), inset 0 1px 0 0 rgba(255, 255, 255, 0.3)',
                color: '#ffffff' 
              }}
            >
              <div className="p-2 bg-white/15 rounded-xl text-white shrink-0 border border-white/20 shadow-inner">
                <Fingerprint className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0 text-white" style={{ color: '#ffffff' }}>
                <span className="block text-[10px] text-white font-bold uppercase tracking-wider opacity-90" style={{ color: '#ffffff' }}>NIF</span>
                <span className="text-xs font-mono font-bold text-white block truncate tracking-wider" style={{ color: '#ffffff' }}>
                  {enterprise.nif || '—'}
                </span>
              </div>
            </div>

            {/* Metric 2: RC (Registre de Commerce) */}
            <div 
              className="group/card bg-white/[0.10] hover:bg-white/[0.18] backdrop-blur-2xl px-3.5 py-3 rounded-2xl border border-white/20 hover:border-white/40 transition-all duration-300 flex items-center gap-3 min-w-[145px] shadow-sm"
              style={{ 
                boxShadow: '0 8px 20px -6px rgba(0, 0, 0, 0.18), inset 0 1px 0 0 rgba(255, 255, 255, 0.3)',
                color: '#ffffff' 
              }}
            >
              <div className="p-2 bg-white/15 rounded-xl text-white shrink-0 border border-white/20 shadow-inner">
                <Building2 className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0 text-white" style={{ color: '#ffffff' }}>
                <span className="block text-[10px] text-white font-bold uppercase tracking-wider opacity-90" style={{ color: '#ffffff' }}>RC</span>
                <span className="text-xs font-mono font-bold text-white block truncate tracking-wider" style={{ color: '#ffffff' }}>
                  {enterprise.rc || '—'}
                </span>
              </div>
            </div>

            {/* Metric 3: NIS */}
            <div 
              className="group/card bg-white/[0.10] hover:bg-white/[0.18] backdrop-blur-2xl px-3.5 py-3 rounded-2xl border border-white/20 hover:border-white/40 transition-all duration-300 flex items-center gap-3 min-w-[145px] shadow-sm"
              style={{ 
                boxShadow: '0 8px 20px -6px rgba(0, 0, 0, 0.18), inset 0 1px 0 0 rgba(255, 255, 255, 0.3)',
                color: '#ffffff' 
              }}
            >
              <div className="p-2 bg-white/15 rounded-xl text-white shrink-0 border border-white/20 shadow-inner">
                <Hash className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0 text-white" style={{ color: '#ffffff' }}>
                <span className="block text-[10px] text-white font-bold uppercase tracking-wider opacity-90" style={{ color: '#ffffff' }}>NIS</span>
                <span className="text-xs font-mono font-bold text-white block truncate tracking-wider" style={{ color: '#ffffff' }}>
                  {enterprise.nis || '—'}
                </span>
              </div>
            </div>

            {/* Metric 4: AI (Article d'Imposition) */}
            <div 
              className="group/card bg-white/[0.10] hover:bg-white/[0.18] backdrop-blur-2xl px-3.5 py-3 rounded-2xl border border-white/20 hover:border-white/40 transition-all duration-300 flex items-center gap-3 min-w-[145px] shadow-sm"
              style={{ 
                boxShadow: '0 8px 20px -6px rgba(0, 0, 0, 0.18), inset 0 1px 0 0 rgba(255, 255, 255, 0.3)',
                color: '#ffffff' 
              }}
            >
              <div className="p-2 bg-white/15 rounded-xl text-white shrink-0 border border-white/20 shadow-inner">
                <Receipt className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0 text-white" style={{ color: '#ffffff' }}>
                <span className="block text-[10px] text-white font-bold uppercase tracking-wider opacity-90" style={{ color: '#ffffff' }}>Art. Imp. (AI)</span>
                <span className="text-xs font-mono font-bold text-white block truncate tracking-wider" style={{ color: '#ffffff' }}>
                  {enterprise.ai || '—'}
                </span>
              </div>
            </div>

            {/* Metric 5: Exercice */}
            <div 
              className="group/card bg-white/[0.10] hover:bg-white/[0.18] backdrop-blur-2xl px-3.5 py-3 rounded-2xl border border-white/20 hover:border-white/40 transition-all duration-300 flex items-center gap-3 min-w-[145px] shadow-sm relative overflow-hidden"
              style={{ 
                boxShadow: '0 8px 20px -6px rgba(0, 0, 0, 0.18), inset 0 1px 0 0 rgba(255, 255, 255, 0.3)',
                color: '#ffffff' 
              }}
            >
              <div className="p-2 bg-white/15 rounded-xl text-white shrink-0 border border-white/20 shadow-inner">
                <Calendar className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0 text-white" style={{ color: '#ffffff' }}>
                <span className="block text-[10px] text-white font-bold uppercase tracking-wider opacity-90" style={{ color: '#ffffff' }}>
                  Exercice
                </span>
                <span className="text-xs font-bold font-mono text-white block truncate tracking-tight" style={{ color: '#ffffff' }}>
                  {enterprise.exercice}
                </span>
              </div>
            </div>

            {/* Metric 6: Regime */}
            <div 
              className="group/card bg-white/[0.10] hover:bg-white/[0.18] backdrop-blur-2xl px-3.5 py-3 rounded-2xl border border-white/20 hover:border-white/40 transition-all duration-300 flex items-center gap-3 min-w-[145px] shadow-sm"
              style={{ 
                boxShadow: '0 8px 20px -6px rgba(0, 0, 0, 0.18), inset 0 1px 0 0 rgba(255, 255, 255, 0.3)',
                color: '#ffffff' 
              }}
            >
              <div className="p-2 bg-white/15 rounded-xl text-white shrink-0 border border-white/20 shadow-inner">
                <Award className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0 text-white" style={{ color: '#ffffff' }}>
                <span className="block text-[10px] text-white font-bold uppercase tracking-wider opacity-90" style={{ color: '#ffffff' }}>{t('dashboard.regime')}</span>
                <span className="text-xs font-bold text-white block truncate tracking-tight" style={{ color: '#ffffff' }}>
                  {enterprise.regime === 'REEL' ? 'Régime du Réel' : `IFU (${enterprise.ifuRate}%)`}
                </span>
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
            <div className="text-2xl font-black font-mono text-white tracking-tight">
              {totalSalesHT?.toLocaleString()} <span className="text-xs text-zinc-400">DA</span>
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
            <div className="text-2xl font-black font-mono text-white tracking-tight">
              {totalPurchasesHT?.toLocaleString()} <span className="text-xs text-zinc-400">DA</span>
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
            <div className={`text-2xl font-black font-mono tracking-tight ${rawResult >= 0 ? 'text-white' : 'text-danger'}`}>
              {rawResult?.toLocaleString()} <span className="text-xs text-zinc-400">DA</span>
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
            <div className="text-2xl font-black font-mono text-emerald-400 tracking-tight">
              {totalTreasury?.toLocaleString()} <span className="text-xs text-emerald-200/70">DA</span>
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
              <h3 className="font-extrabold text-white text-sm uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-3 bg-primary rounded-xs shadow-[0_0_8px_rgba(0,122,61,0.5)]" />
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
            <h3 className="font-extrabold text-white text-sm uppercase tracking-wider flex items-center gap-2">
              <span className="w-1.5 h-3 bg-primary rounded-xs shadow-[0_0_8px_rgba(0,122,61,0.5)]" />
              Répartition des Écritures par Journal
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5 text-center">
              {['OD', 'ACHAT', 'VENTE', 'BANQUE', 'CAISSE'].map(j => {
                const count = ecritures.filter(e => e.journal === j).length;
                return (
                  <div key={j} className="bg-zinc-950/40 p-4 rounded-xl border border-zinc-800/60 space-y-1.5 hover:border-zinc-700/90 transition-all hover:scale-[1.02] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                    <div className="text-[10px] uppercase font-black text-zinc-400 tracking-widest">{j}</div>
                    <div className="text-2xl font-black font-mono text-white leading-none drop-shadow-sm">{count}</div>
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
            <h3 className="font-extrabold text-white text-xs uppercase tracking-widest flex items-center gap-2 pb-1 border-b border-zinc-800/80">
              Guide de Démarrage Rapide
            </h3>
            
            <div className="space-y-4.5 text-xs text-zinc-400">
              {/* Step 1 */}
              <div className="flex gap-3.5">
                <div className="bg-primary/15 text-primary-300 font-extrabold rounded-full w-6 h-6 flex items-center justify-center shrink-0 border border-primary/30 text-xs shadow-[0_0_10px_rgba(0,122,61,0.2)]">
                  1
                </div>
                <div>
                  <strong className="text-zinc-200 font-bold text-sm">Personnalisez votre plan comptable :</strong>
                  <p className="mt-1 text-zinc-400 font-medium">Ajoutez de nouveaux comptes SCF de classe 1 à 7 selon vos besoins.</p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex gap-3.5">
                <div className="bg-primary/15 text-primary-300 font-extrabold rounded-full w-6 h-6 flex items-center justify-center shrink-0 border border-primary/30 text-xs shadow-[0_0_10px_rgba(0,122,61,0.2)]">
                  2
                </div>
                <div>
                  <strong className="text-zinc-200 font-bold text-sm">Saisissez les factures :</strong>
                  <p className="mt-1 text-zinc-400 font-medium">Générez des factures de vente avec calcul automatique du timbre fiscal algérien.</p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex gap-3.5">
                <div className="bg-primary/15 text-primary-300 font-extrabold rounded-full w-6 h-6 flex items-center justify-center shrink-0 border border-primary/30 text-xs shadow-[0_0_10px_rgba(0,122,61,0.2)]">
                  3
                </div>
                <div>
                  <strong className="text-zinc-200 font-bold text-sm">Comptabilisez en 1 clic :</strong>
                  <p className="mt-1 text-zinc-400 font-medium">Cliquez sur "Comptabiliser" pour insérer les écritures de débit/crédit correspondantes dans le Grand Livre.</p>
                </div>
              </div>

              {/* Step 4 */}
              <div className="flex gap-3.5">
                <div className="bg-primary/15 text-primary-300 font-extrabold rounded-full w-6 h-6 flex items-center justify-center shrink-0 border border-primary/30 text-xs shadow-[0_0_10px_rgba(0,122,61,0.2)]">
                  4
                </div>
                <div>
                  <strong className="text-zinc-200 font-bold text-sm">Éditez les déclarations :</strong>
                  <p className="mt-1 text-zinc-400 font-medium">Consultez en temps réel la déclaration G50 ou l'IFU G12 calculée d'après vos flux.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="ambient-card p-4 rounded-2xl flex items-center justify-between gap-3 text-xs border border-zinc-800/80 hover:border-zinc-700/80 transition-all">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20 shrink-0">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="min-w-0">
                <span className="block font-bold text-zinc-200 text-xs truncate">
                  Conformité SCF Algérien
                </span>
                <span className="block text-[10px] text-zinc-500 font-medium">
                  Loi 07-11 • Règles comptables officielles
                </span>
              </div>
            </div>
            <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 text-[10px] font-black uppercase tracking-wider rounded-full border border-emerald-500/25 shrink-0">
              Certifié
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
