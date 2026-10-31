/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Facture, Ecriture, Compte, EnterpriseInfo, DeclarationG50 } from '../types';
import { FileText, TrendingUp, DollarSign, Wallet, ArrowUpRight, ArrowDownRight, ArrowRight, CheckCircle, AlertCircle, FileSpreadsheet, Calendar, Award, Fingerprint, X, Check, Building2, Hash, Receipt, ChevronDown, Filter, Sparkles, BarChart3 } from 'lucide-react';
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine } from 'recharts';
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
  const [chartMetricMode, setChartMetricMode] = useState<'SCF_HT' | 'FACTURES_TTC'>('SCF_HT');
  const [fiscalPeriodMode, setFiscalPeriodMode] = useState<'CURRENT_YEAR' | 'PREV_YEAR' | 'CUSTOM'>('CURRENT_YEAR');
  const [chartYear, setChartYear] = useState<string>(() => String(enterprise.exercice || new Date().getFullYear()));
  const [compareMultiYear, setCompareMultiYear] = useState<boolean>(true);
  const [compareYear, setCompareYear] = useState<string>(() => String((Number(enterprise.exercice) || new Date().getFullYear()) - 1));
  const [customRangeType, setCustomRangeType] = useState<'YEAR' | 'MONTH_RANGE'>('MONTH_RANGE');
  const [customStartMonth, setCustomStartMonth] = useState<string>(() => `${(Number(enterprise.exercice) || new Date().getFullYear()) - 1}-01`);
  const [customEndMonth, setCustomEndMonth] = useState<string>(() => `${enterprise.exercice || new Date().getFullYear()}-12`);

  useEffect(() => {
    if (enterprise.exercice) {
      const yr = String(enterprise.exercice);
      const prevYr = String((Number(yr) || new Date().getFullYear()) - 1);
      if (fiscalPeriodMode === 'CURRENT_YEAR') {
        setChartYear(yr);
        setCompareYear(prevYr);
      } else if (fiscalPeriodMode === 'PREV_YEAR') {
        setChartYear(prevYr);
        setCompareYear(String((Number(prevYr) || new Date().getFullYear()) - 1));
      }
    }
  }, [enterprise.exercice, fiscalPeriodMode]);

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
          'Authorization': `Bearer ${token || ''}`,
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

  // Available unique years from activity and enterprise fiscal year (plus N-1 and N-2 for multi-year analysis)
  const availableYears = useMemo(() => {
    const baseYear = Number(enterprise.exercice) || new Date().getFullYear();
    const yearsSet = new Set<string>([
      String(baseYear),
      String(baseYear - 1),
      String(baseYear - 2),
    ]);
    activityMonths.forEach(m => {
      const y = m.substring(0, 4);
      if (y) yearsSet.add(y);
    });
    return Array.from(yearsSet).sort().reverse();
  }, [activityMonths, enterprise.exercice]);

  const currentYearStr = String(enterprise.exercice || new Date().getFullYear());
  const prevYearStr = String((Number(currentYearStr) || new Date().getFullYear()) - 1);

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

  // Helper to compute monthly Sales & Purchases for a given YYYY-MM prefix
  const computeMonthMetrics = React.useCallback((prefix: string) => {
    let ventes = 0;
    let achats = 0;

    if (chartMetricMode === 'SCF_HT') {
      ecritures.forEach(e => {
        if (!e.date || !e.date.startsWith(prefix)) return;
        const isOpeningBalance = e.journal === 'OD' && (
          e.libelle && (
            e.libelle.toLowerCase().includes('à-nouveau') ||
            e.libelle.toLowerCase().includes('a-nouveau') ||
            e.libelle.toLowerCase().includes('capital') ||
            e.libelle.toLowerCase().includes('ouverture')
          )
        );
        if (isOpeningBalance) return;

        let entryHas60 = false;
        let entry38Debit = 0;

        (e.lignes || []).forEach(l => {
          const num = String(l.compteNumero || '');
          if (num.startsWith('70')) {
            ventes += (Number(l.credit) || 0) - (Number(l.debit) || 0);
          } else if (num.startsWith('60')) {
            entryHas60 = true;
            achats += (Number(l.debit) || 0) - (Number(l.credit) || 0);
          } else if (e.journal === 'ACHAT' && num.startsWith('38')) {
            entry38Debit += (Number(l.debit) || 0) - (Number(l.credit) || 0);
          }
        });

        if (!entryHas60 && entry38Debit > 0) {
          achats += entry38Debit;
        }
      });
    } else {
      factures.forEach(f => {
        if (!f.date || !f.date.startsWith(prefix)) return;
        if (f.type === 'VENTE') {
          ventes += Number(f.totalTTC) || 0;
        } else if (f.type === 'ACHAT') {
          achats += Number(f.totalTTC) || 0;
        }
      });
    }

    const cleanVentes = Math.max(0, Math.round(ventes));
    const cleanAchats = Math.max(0, Math.round(achats));
    return {
      ventes: cleanVentes,
      achats: cleanAchats,
      resultat: cleanVentes - cleanAchats
    };
  }, [ecritures, factures, chartMetricMode]);

  const isCustomMultiMonthRange = fiscalPeriodMode === 'CUSTOM' && customRangeType === 'MONTH_RANGE';

  // Monthly Sales vs Purchases data for the selected fiscal period & multi-year comparison
  const monthlyChartData = useMemo(() => {
    const shortMonths = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
    const fullMonths = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

    // Custom Month Range mode (e.g. 2025-01 -> 2026-12)
    if (isCustomMultiMonthRange) {
      const start = customStartMonth <= customEndMonth ? customStartMonth : customEndMonth;
      const end = customStartMonth <= customEndMonth ? customEndMonth : customStartMonth;
      const [startY, startM] = start.split('-').map(Number);
      const [endY, endM] = end.split('-').map(Number);

      if (!startY || !startM || !endY || !endM) return [];

      const result: Array<{
        monthKey: string;
        monthLabel: string;
        fullMonth: string;
        ventes: number;
        achats: number;
        resultat: number;
        ventesPrev: number;
        achatsPrev: number;
        resultatPrev: number;
        compareLabel: string;
      }> = [];

      let y = startY;
      let m = startM;
      let safety = 0;
      while ((y < endY || (y === endY && m <= endM)) && safety < 60) {
        safety++;
        const monthNum = String(m).padStart(2, '0');
        const prefix = `${y}-${monthNum}`;
        const prevPrefix = `${y - 1}-${monthNum}`;
        const curr = computeMonthMetrics(prefix);
        const prev = computeMonthMetrics(prevPrefix);

        result.push({
          monthKey: prefix,
          monthLabel: `${shortMonths[m - 1]} ${String(y).slice(-2)}`,
          fullMonth: `${fullMonths[m - 1]} ${y}`,
          ventes: curr.ventes,
          achats: curr.achats,
          resultat: curr.resultat,
          ventesPrev: prev.ventes,
          achatsPrev: prev.achats,
          resultatPrev: prev.resultat,
          compareLabel: `${fullMonths[m - 1]} ${y - 1}`
        });

        m++;
        if (m > 12) {
          m = 1;
          y++;
        }
      }
      return result;
    }

    // Standard 12-month Fiscal Year mode (Current Year, Previous Year, or Custom Fiscal Year)
    const targetYear = chartYear || currentYearStr;
    const refYear = compareYear || String(Number(targetYear) - 1);

    return shortMonths.map((shortLabel, idx) => {
      const monthNum = String(idx + 1).padStart(2, '0');
      const prefix = `${targetYear}-${monthNum}`;
      const prevPrefix = `${refYear}-${monthNum}`;
      const curr = computeMonthMetrics(prefix);
      const prev = computeMonthMetrics(prevPrefix);

      return {
        monthKey: prefix,
        monthLabel: shortLabel,
        fullMonth: `${fullMonths[idx]} ${targetYear}`,
        ventes: curr.ventes,
        achats: curr.achats,
        resultat: curr.resultat,
        ventesPrev: prev.ventes,
        achatsPrev: prev.achats,
        resultatPrev: prev.resultat,
        compareLabel: `${fullMonths[idx]} ${refYear}`
      };
    });
  }, [computeMonthMetrics, isCustomMultiMonthRange, customStartMonth, customEndMonth, chartYear, currentYearStr, compareYear]);

  const chartYearTotals = useMemo(() => {
    return monthlyChartData.reduce(
      (acc, m) => ({
        ventes: acc.ventes + m.ventes,
        achats: acc.achats + m.achats,
        resultat: acc.resultat + m.resultat,
        ventesPrev: acc.ventesPrev + m.ventesPrev,
        achatsPrev: acc.achatsPrev + m.achatsPrev,
        resultatPrev: acc.resultatPrev + m.resultatPrev,
        activeMonths: acc.activeMonths + (m.ventes > 0 || m.achats > 0 || (compareMultiYear && (m.ventesPrev > 0 || m.achatsPrev > 0)) ? 1 : 0)
      }),
      { ventes: 0, achats: 0, resultat: 0, ventesPrev: 0, achatsPrev: 0, resultatPrev: 0, activeMonths: 0 }
    );
  }, [monthlyChartData, compareMultiYear]);

  const formatVariationPct = (curr: number, prev: number): string | null => {
    if (prev === 0) return curr > 0 ? '+100%' : null;
    const diff = ((curr - prev) / Math.abs(prev)) * 100;
    const sign = diff >= 0 ? '+' : '';
    return `${sign}${diff.toFixed(1)}%`;
  };

  // Helper to get YYYY-MM of the month immediately preceding a given YYYY-MM
  const getPrecedingMonthPrefix = React.useCallback((ym: string): string => {
    const [yStr, mStr] = (ym || '').split('-');
    const y = Number(yStr);
    const m = Number(mStr);
    if (!y || !m) return prevMonthStr;
    if (m === 1) return `${y - 1}-12`;
    return `${y}-${String(m - 1).padStart(2, '0')}`;
  }, [prevMonthStr]);

  const formatShortMonthLabel = React.useCallback((ym: string): string => {
    const shortMonths = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
    const [yStr, mStr] = (ym || '').split('-');
    const m = Number(mStr);
    if (!yStr || !m || m < 1 || m > 12) return ym;
    return `${shortMonths[m - 1]} ${yStr.slice(-2)}`;
  }, []);

  // Compute SCF HT and Treasury metrics for any specific month YYYY-MM
  const computeScfMonthKpi = React.useCallback((monthPrefix: string) => {
    let salesHT = 0;
    let purchasesHT = 0;
    let treasuryFlow = 0;
    let treasuryCumul = 0;
    const monthEndLimit = `${monthPrefix}-31`;

    ecritures.forEach(e => {
      if (!e.date) return;
      const isUpToMonth = e.date <= monthEndLimit;
      const isInMonth = e.date.startsWith(monthPrefix);

      if (!isUpToMonth && !isInMonth) return;

      const isOpeningBalance = e.journal === 'OD' && (
        e.libelle && (
          e.libelle.toLowerCase().includes('à-nouveau') ||
          e.libelle.toLowerCase().includes('a-nouveau') ||
          e.libelle.toLowerCase().includes('capital') ||
          e.libelle.toLowerCase().includes('ouverture')
        )
      );

      let entryHas60 = false;
      let entry38Debit = 0;

      (e.lignes || []).forEach(l => {
        const num = String(l.compteNumero || '');
        const debit = Number(l.debit) || 0;
        const credit = Number(l.credit) || 0;

        if (num === '512' || num === '515' || num === '53') {
          if (isUpToMonth) {
            treasuryCumul += debit - credit;
          }
          if (isInMonth && !isOpeningBalance) {
            treasuryFlow += debit - credit;
          }
        }

        if (isInMonth && !isOpeningBalance) {
          if (num.startsWith('70')) {
            salesHT += credit - debit;
          } else if (num.startsWith('60')) {
            entryHas60 = true;
            purchasesHT += debit - credit;
          } else if (e.journal === 'ACHAT' && num.startsWith('38')) {
            entry38Debit += debit - credit;
          }
        }
      });

      if (isInMonth && !isOpeningBalance && !entryHas60 && entry38Debit > 0) {
        purchasesHT += entry38Debit;
      }
    });

    const cleanSales = Math.round(salesHT);
    const cleanPurchases = Math.round(purchasesHT);
    return {
      salesHT: cleanSales,
      purchasesHT: cleanPurchases,
      resultHT: cleanSales - cleanPurchases,
      treasuryFlow: Math.round(treasuryFlow),
      treasuryCumul: Math.round(treasuryCumul),
    };
  }, [ecritures]);

  // Reference current month vs previous month for the top 4 KPI cards
  const topKpiMonthTrends = useMemo(() => {
    let refCurrMonth = currMonthStr;

    if (selectedPeriod !== 'ALL' && selectedPeriod.length === 7) {
      refCurrMonth = selectedPeriod;
    } else if (selectedPeriod !== 'ALL' && selectedPeriod.length === 4) {
      const yearMonths = activityMonths.filter(m => m.startsWith(selectedPeriod));
      if (currMonthStr.startsWith(selectedPeriod) && yearMonths.includes(currMonthStr)) {
        refCurrMonth = currMonthStr;
      } else if (yearMonths.length > 0) {
        refCurrMonth = yearMonths[0];
      } else {
        refCurrMonth = currMonthStr.startsWith(selectedPeriod) ? currMonthStr : `${selectedPeriod}-12`;
      }
    } else {
      // 'ALL'
      const currData = computeScfMonthKpi(currMonthStr);
      const prevData = computeScfMonthKpi(prevMonthStr);
      const hasCurrentCalendarActivity =
        currData.salesHT !== 0 ||
        currData.purchasesHT !== 0 ||
        currData.treasuryFlow !== 0 ||
        prevData.salesHT !== 0 ||
        prevData.purchasesHT !== 0;

      if (!hasCurrentCalendarActivity && activityMonths.length > 0) {
        refCurrMonth = activityMonths[0];
      }
    }

    const refPrevMonth = getPrecedingMonthPrefix(refCurrMonth);
    const curr = computeScfMonthKpi(refCurrMonth);
    const prev = computeScfMonthKpi(refPrevMonth);

    return {
      currMonth: refCurrMonth,
      prevMonth: refPrevMonth,
      currLabel: formatShortMonthLabel(refCurrMonth),
      prevLabel: formatShortMonthLabel(refPrevMonth),
      curr,
      prev,
    };
  }, [
    selectedPeriod,
    currMonthStr,
    prevMonthStr,
    activityMonths,
    computeScfMonthKpi,
    getPrecedingMonthPrefix,
    formatShortMonthLabel,
  ]);

  // Reference current month vs previous month for the 3 Dynamic Chart KPI cards
  const chartKpiMonthTrends = useMemo(() => {
    let refCurrMonth = currMonthStr;
    const monthKeysInChart = monthlyChartData.map(d => d.monthKey);
    const activeInChart = monthlyChartData.filter(d => d.ventes > 0 || d.achats > 0);

    if (monthKeysInChart.includes(currMonthStr)) {
      const cMetrics = computeMonthMetrics(currMonthStr);
      const pMetrics = computeMonthMetrics(getPrecedingMonthPrefix(currMonthStr));
      if (cMetrics.ventes === 0 && cMetrics.achats === 0 && pMetrics.ventes === 0 && pMetrics.achats === 0 && activeInChart.length > 0) {
        refCurrMonth = activeInChart[activeInChart.length - 1].monthKey;
      } else {
        refCurrMonth = currMonthStr;
      }
    } else if (activeInChart.length > 0) {
      refCurrMonth = activeInChart[activeInChart.length - 1].monthKey;
    } else if (monthKeysInChart.length > 0) {
      refCurrMonth = monthKeysInChart[monthKeysInChart.length - 1];
    }

    const refPrevMonth = getPrecedingMonthPrefix(refCurrMonth);
    const curr = computeMonthMetrics(refCurrMonth);
    const prev = computeMonthMetrics(refPrevMonth);

    return {
      currMonth: refCurrMonth,
      prevMonth: refPrevMonth,
      currLabel: formatShortMonthLabel(refCurrMonth),
      prevLabel: formatShortMonthLabel(refPrevMonth),
      curr,
      prev,
    };
  }, [monthlyChartData, currMonthStr, computeMonthMetrics, getPrecedingMonthPrefix, formatShortMonthLabel]);

  // Render helper for compact Up/Down trend indicator next to KPI values
  const renderMonthTrendArrow = (
    currVal: number,
    prevVal: number,
    currLabel: string,
    prevLabel: string
  ) => {
    const diff = currVal - prevVal;
    const isUp = diff >= 0;
    let pctText = '0.0%';
    if (prevVal !== 0) {
      const pct = ((currVal - prevVal) / Math.abs(prevVal)) * 100;
      pctText = `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
    } else if (currVal > 0) {
      pctText = '+100%';
    } else if (currVal < 0) {
      pctText = '-100%';
    }

    const colorClass = isUp
      ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
      : 'text-red-400 bg-red-500/10 border-red-500/30';

    const diffSign = diff >= 0 ? '+' : '';

    return (
      <span
        title={`Tendance mensuelle (${currLabel} vs ${prevLabel}) : ${currVal.toLocaleString('fr-DZ')} DA vs ${prevVal.toLocaleString('fr-DZ')} DA (${diffSign}${diff.toLocaleString('fr-DZ')} DA)`}
        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md border text-[11px] font-mono font-bold tabular-nums shrink-0 ${colorClass}`}
      >
        {isUp ? (
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" aria-label="Tendance à la hausse (Up)" />
        ) : (
          <ArrowDownRight className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" aria-label="Tendance à la baisse (Down)" />
        )}
        <span>{pctText}</span>
      </span>
    );
  };

  const formatCompactDA = (value: number): string => {
    const abs = Math.abs(value);
    if (abs >= 1_000_000) {
      return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
    }
    if (abs >= 1_000) {
      return `${Math.round(value / 1_000)}k`;
    }
    return String(value);
  };

  const activePeriodLabel = isCustomMultiMonthRange
    ? `Période ${customStartMonth} → ${customEndMonth}`
    : `Exercice ${chartYear}`;
  const activeCompareLabel = isCustomMultiMonthRange
    ? 'N-1'
    : `Exercice ${compareYear}`;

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
        <div className="ambient-card p-6 rounded-2xl flex justify-between items-start gap-3 reflection-shine">
          <div className="space-y-2 relative z-10 min-w-0">
            <span className="text-[10px] text-zinc-400 font-black uppercase tracking-widest block">{t('dashboard.salesHT')}</span>
            <div className="flex flex-wrap items-center gap-2">
              <div className="text-2xl font-black font-mono tabular-nums text-primary-500 dark:text-primary-400 tracking-tight">
                {totalSalesHT?.toLocaleString()} <span className="text-xs font-semibold text-primary-500/70 dark:text-primary-400/70">DA</span>
              </div>
              {renderMonthTrendArrow(
                topKpiMonthTrends.curr.salesHT,
                topKpiMonthTrends.prev.salesHT,
                topKpiMonthTrends.currLabel,
                topKpiMonthTrends.prevLabel
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono tabular-nums text-zinc-400">
              <span className="text-success font-bold flex items-center gap-0.5">
                {topKpiMonthTrends.curr.salesHT >= topKpiMonthTrends.prev.salesHT ? (
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5 shrink-0 text-red-400" />
                )}
                {t('dashboard.accounts70')}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {topKpiMonthTrends.currLabel} vs {topKpiMonthTrends.prevLabel}
              </span>
            </div>
          </div>
          <div className="p-3 bg-success-500/10 text-success rounded-xl border border-success-500/25 shadow-sm shadow-success-500/10 relative z-10 shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 2 */}
        <div className="ambient-card p-6 rounded-2xl flex justify-between items-start gap-3 reflection-shine">
          <div className="space-y-2 relative z-10 min-w-0">
            <span className="text-[10px] text-zinc-400 font-black uppercase tracking-widest block">{t('dashboard.purchasesHT')}</span>
            <div className="flex flex-wrap items-center gap-2">
              <div className="text-2xl font-black font-mono tabular-nums text-warning tracking-tight">
                {totalPurchasesHT?.toLocaleString()} <span className="text-xs font-semibold text-warning/70">DA</span>
              </div>
              {renderMonthTrendArrow(
                topKpiMonthTrends.curr.purchasesHT,
                topKpiMonthTrends.prev.purchasesHT,
                topKpiMonthTrends.currLabel,
                topKpiMonthTrends.prevLabel
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono tabular-nums text-zinc-400">
              <span className="text-warning font-bold flex items-center gap-0.5">
                {topKpiMonthTrends.curr.purchasesHT >= topKpiMonthTrends.prev.purchasesHT ? (
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5 shrink-0 text-red-400" />
                )}
                {t('dashboard.accounts60')}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {topKpiMonthTrends.currLabel} vs {topKpiMonthTrends.prevLabel}
              </span>
            </div>
          </div>
          <div className="p-3 bg-warning/10 text-warning rounded-xl border border-warning/25 shadow-sm shadow-warning/10 relative z-10 shrink-0">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 3 */}
        <div className="ambient-card p-6 rounded-2xl flex justify-between items-start gap-3 reflection-shine">
          <div className="space-y-2 relative z-10 min-w-0">
            <span className="text-[10px] text-zinc-400 font-black uppercase tracking-widest block">{t('dashboard.resultHT')}</span>
            <div className="flex flex-wrap items-center gap-2">
              <div className="text-2xl font-black font-mono tabular-nums tracking-tight text-primary-600 dark:text-primary-400">
                {rawResult?.toLocaleString()} <span className="text-xs font-semibold text-primary-600/70 dark:text-primary-400/70">DA</span>
              </div>
              {renderMonthTrendArrow(
                topKpiMonthTrends.curr.resultHT,
                topKpiMonthTrends.prev.resultHT,
                topKpiMonthTrends.currLabel,
                topKpiMonthTrends.prevLabel
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono tabular-nums text-zinc-400">
              <span className="font-medium flex items-center gap-0.5">
                {topKpiMonthTrends.curr.resultHT >= topKpiMonthTrends.prev.resultHT ? (
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5 shrink-0 text-red-400" />
                )}
                {t('dashboard.salesMinusPurchases')}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {topKpiMonthTrends.currLabel} vs {topKpiMonthTrends.prevLabel}
              </span>
            </div>
          </div>
          <div className="p-3 bg-primary/15 text-primary-400 rounded-xl border border-primary/30 shadow-sm shadow-primary/10 relative z-10 shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 4 */}
        <div className="ambient-card p-6 rounded-2xl flex justify-between items-start gap-3 reflection-shine">
          <div className="space-y-2 relative z-10 min-w-0">
            <span className="text-[10px] text-zinc-400 font-black uppercase tracking-widest block">{t('dashboard.treasury')}</span>
            <div className="flex flex-wrap items-center gap-2">
              <div className="text-2xl font-black font-mono tabular-nums text-success tracking-tight">
                {totalTreasury?.toLocaleString()} <span className="text-xs font-semibold text-success/70">DA</span>
              </div>
              {renderMonthTrendArrow(
                topKpiMonthTrends.curr.treasuryCumul,
                topKpiMonthTrends.prev.treasuryCumul,
                topKpiMonthTrends.currLabel,
                topKpiMonthTrends.prevLabel
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono tabular-nums text-zinc-400">
              <span className="font-medium flex items-center gap-0.5">
                {topKpiMonthTrends.curr.treasuryCumul >= topKpiMonthTrends.prev.treasuryCumul ? (
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5 shrink-0 text-red-400" />
                )}
                {t('dashboard.banksAndCash')}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {topKpiMonthTrends.currLabel} vs {topKpiMonthTrends.prevLabel}
              </span>
            </div>
          </div>
          <div className="p-3 bg-success-500/10 text-success rounded-xl border border-success-500/25 shadow-sm shadow-success-500/10 relative z-10 shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Monthly Sales vs. Purchases Recharts Overview for the Fiscal Year */}
      <div className="ambient-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-zinc-900/60 backdrop-blur-md">
          <div className="space-y-1">
            <h3 className="font-extrabold text-[#007A3D] dark:text-[#007A3D] text-sm uppercase tracking-wider flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-primary shrink-0" />
              <span>
                Aperçu Financier Mensuel — Ventes vs Achats ({activePeriodLabel}{compareMultiYear ? ` vs ${activeCompareLabel}` : ''})
              </span>
            </h3>
            <p className="text-xs text-zinc-400">
              {chartMetricMode === 'SCF_HT'
                ? 'Analyse comparative pluriannuelle HT comptabilisée dans le Grand Livre (Comptes 70 Produits vs Comptes 60/38 Achats)'
                : 'Analyse comparative pluriannuelle TTC issue des factures de Vente et d\'Achat enregistrées'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Segmented Control: SCF HT vs Factures TTC */}
            <div className="inline-flex items-center p-1 rounded-xl bg-zinc-950/80 border border-zinc-800">
              <button
                type="button"
                onClick={() => setChartMetricMode('SCF_HT')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartMetricMode === 'SCF_HT'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Écritures SCF HT (70 / 60)
              </button>
              <button
                type="button"
                onClick={() => setChartMetricMode('FACTURES_TTC')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartMetricMode === 'FACTURES_TTC'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Factures TTC
              </button>
            </div>
          </div>
        </div>

        {/* Fiscal Period Selection Bar + "Comparer avec N-1" Switch Underneath */}
        <div className="px-6 py-3.5 bg-zinc-900/40 border-b border-zinc-800/70 space-y-3">
          {/* Row 1: Fiscal Period Selector */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5 mr-1">
              <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
              Période fiscale :
            </span>

            <div className="inline-flex flex-wrap items-center p-1 rounded-xl bg-zinc-950/90 border border-zinc-800 gap-1">
              <button
                type="button"
                onClick={() => {
                  setFiscalPeriodMode('CURRENT_YEAR');
                  setChartYear(currentYearStr);
                  setCompareYear(prevYearStr);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  fiscalPeriodMode === 'CURRENT_YEAR'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Exercice en cours ({currentYearStr})
              </button>

              <button
                type="button"
                onClick={() => {
                  setFiscalPeriodMode('PREV_YEAR');
                  setChartYear(prevYearStr);
                  setCompareYear(String(Number(prevYearStr) - 1));
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  fiscalPeriodMode === 'PREV_YEAR'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Année précédente ({prevYearStr})
              </button>

              <button
                type="button"
                onClick={() => {
                  setFiscalPeriodMode('CUSTOM');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  fiscalPeriodMode === 'CUSTOM'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Personnalisée
              </button>
            </div>

            {/* Custom Period Controls */}
            {fiscalPeriodMode === 'CUSTOM' && (
              <div className="flex flex-wrap items-center gap-2 pl-1">
                <div className="inline-flex items-center p-0.5 rounded-lg bg-zinc-950 border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setCustomRangeType('MONTH_RANGE')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      customRangeType === 'MONTH_RANGE'
                        ? 'bg-zinc-800 text-zinc-100'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Plage de mois
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomRangeType('YEAR')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      customRangeType === 'YEAR'
                        ? 'bg-zinc-800 text-zinc-100'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Exercice au choix
                  </button>
                </div>

                {customRangeType === 'MONTH_RANGE' ? (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <label className="text-zinc-400 font-medium">Du</label>
                    <input
                      type="month"
                      value={customStartMonth}
                      onChange={e => setCustomStartMonth(e.target.value)}
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1 text-xs font-mono font-bold text-zinc-200 focus:outline-none focus:border-primary"
                    />
                    <label className="text-zinc-400 font-medium">au</label>
                    <input
                      type="month"
                      value={customEndMonth}
                      onChange={e => setCustomEndMonth(e.target.value)}
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1 text-xs font-mono font-bold text-zinc-200 focus:outline-none focus:border-primary"
                    />
                  </div>
                ) : (
                  <div className="relative">
                    <select
                      aria-label="Choisir un exercice fiscal"
                      value={chartYear}
                      onChange={e => {
                        const yr = e.target.value;
                        setChartYear(yr);
                        setCompareYear(String(Number(yr) - 1));
                      }}
                      className="bg-zinc-950 border border-zinc-800 rounded-lg pl-2.5 pr-7 py-1 text-xs font-bold font-mono text-zinc-200 focus:outline-none focus:border-primary appearance-none cursor-pointer"
                    >
                      {availableYears.map(yr => (
                        <option key={yr} value={yr}>
                          Exercice {yr}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Row 2: Dedicated "Comparer avec N-1" Switch Directly Under Period Selector */}
          <div className="pt-2.5 border-t border-zinc-800/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={compareMultiYear}
                onClick={() => setCompareMultiYear(prev => !prev)}
                className="inline-flex items-center gap-2.5 text-xs font-bold text-zinc-200 hover:text-white cursor-pointer select-none group"
              >
                <span
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-lg border transition-colors ${
                    compareMultiYear
                      ? 'bg-primary border-primary/80'
                      : 'bg-zinc-950 border-zinc-700 group-hover:border-zinc-500'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 rounded-md bg-white transition-transform ${
                      compareMultiYear ? 'translate-x-4' : 'translate-x-0.5'
                    }`}
                  />
                </span>
                <span>
                  Comparer avec N-1 {!isCustomMultiMonthRange ? `(${compareYear})` : ''}
                </span>
              </button>

              {compareMultiYear && !isCustomMultiMonthRange && (
                <div className="flex items-center gap-1.5 text-xs pl-1">
                  <span className="text-zinc-400 font-medium">Exercice N-1 :</span>
                  <div className="relative">
                    <select
                      aria-label="Année N-1 de référence pour la comparaison"
                      value={compareYear}
                      onChange={e => setCompareYear(e.target.value)}
                      className="bg-zinc-950 border border-zinc-800 rounded-lg pl-2.5 pr-7 py-1 text-xs font-bold font-mono text-sky-300 focus:outline-none focus:border-sky-500 appearance-none cursor-pointer"
                    >
                      {availableYears
                        .filter(yr => yr !== chartYear)
                        .map(yr => (
                          <option key={yr} value={yr}>
                            Exercice {yr}
                          </option>
                        ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              )}
            </div>

            {compareMultiYear && (
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-zinc-400 font-mono">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-5 border-t-2 border-dashed border-emerald-400 inline-block" />
                  <span>Ventes ({isCustomMultiMonthRange ? 'N-1' : compareYear})</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-5 border-t-2 border-dashed border-amber-400 inline-block" />
                  <span>Achats ({isCustomMultiMonthRange ? 'N-1' : compareYear})</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-5 border-t-2 border-dashed border-violet-400 inline-block" />
                  <span>Résultat ({isCustomMultiMonthRange ? 'N-1' : compareYear})</span>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic KPI Cards for the Selected Fiscal Period */}
        <div className="px-6 pt-5 pb-2 bg-zinc-950/25 border-b border-zinc-800/50 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Dynamic KPI 1: Total Cumulé des Ventes */}
            <div className="p-4 rounded-xl bg-zinc-900/70 border border-zinc-800/90 flex justify-between items-start gap-3">
              <div className="space-y-1.5 min-w-0">
                <div className="text-xs font-bold text-zinc-300 truncate">
                  Total Cumulé des Ventes ({chartMetricMode === 'SCF_HT' ? 'HT' : 'TTC'})
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="text-xl sm:text-2xl font-black font-mono text-emerald-400 tabular-nums tracking-tight">
                    {chartYearTotals.ventes.toLocaleString('fr-DZ')} <span className="text-xs font-semibold text-emerald-400/75">DA</span>
                  </div>
                  {renderMonthTrendArrow(
                    chartKpiMonthTrends.curr.ventes,
                    chartKpiMonthTrends.prev.ventes,
                    chartKpiMonthTrends.currLabel,
                    chartKpiMonthTrends.prevLabel
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400 font-mono tabular-nums">
                  <span>{chartKpiMonthTrends.currLabel} vs {chartKpiMonthTrends.prevLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Moy: {Math.round(chartYearTotals.ventes / Math.max(1, monthlyChartData.length)).toLocaleString('fr-DZ')} DA/mois
                  </span>
                </div>
                {compareMultiYear && (
                  <div className="pt-1 text-[11px] font-mono tabular-nums text-zinc-400 flex flex-wrap items-center gap-1.5">
                    <span>Réf ({activeCompareLabel}) : {chartYearTotals.ventesPrev.toLocaleString('fr-DZ')} DA</span>
                    {formatVariationPct(chartYearTotals.ventes, chartYearTotals.ventesPrev) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className={chartYearTotals.ventes >= chartYearTotals.ventesPrev ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                          {formatVariationPct(chartYearTotals.ventes, chartYearTotals.ventesPrev)}
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
              <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/25 shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>

            {/* Dynamic KPI 2: Total Cumulé des Achats */}
            <div className="p-4 rounded-xl bg-zinc-900/70 border border-zinc-800/90 flex justify-between items-start gap-3">
              <div className="space-y-1.5 min-w-0">
                <div className="text-xs font-bold text-zinc-300 truncate">
                  Total Cumulé des Achats ({chartMetricMode === 'SCF_HT' ? 'HT' : 'TTC'})
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="text-xl sm:text-2xl font-black font-mono text-amber-400 tabular-nums tracking-tight">
                    {chartYearTotals.achats.toLocaleString('fr-DZ')} <span className="text-xs font-semibold text-amber-400/75">DA</span>
                  </div>
                  {renderMonthTrendArrow(
                    chartKpiMonthTrends.curr.achats,
                    chartKpiMonthTrends.prev.achats,
                    chartKpiMonthTrends.currLabel,
                    chartKpiMonthTrends.prevLabel
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400 font-mono tabular-nums">
                  <span>{chartKpiMonthTrends.currLabel} vs {chartKpiMonthTrends.prevLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Moy: {Math.round(chartYearTotals.achats / Math.max(1, monthlyChartData.length)).toLocaleString('fr-DZ')} DA/mois
                  </span>
                </div>
                {compareMultiYear && (
                  <div className="pt-1 text-[11px] font-mono tabular-nums text-zinc-400 flex flex-wrap items-center gap-1.5">
                    <span>Réf ({activeCompareLabel}) : {chartYearTotals.achatsPrev.toLocaleString('fr-DZ')} DA</span>
                    {formatVariationPct(chartYearTotals.achats, chartYearTotals.achatsPrev) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className={chartYearTotals.achats <= chartYearTotals.achatsPrev ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                          {formatVariationPct(chartYearTotals.achats, chartYearTotals.achatsPrev)}
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
              <div className="p-2.5 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/25 shrink-0">
                <FileText className="w-5 h-5" />
              </div>
            </div>

            {/* Dynamic KPI 3: Résultat Net Total */}
            <div className="p-4 rounded-xl bg-zinc-900/70 border border-zinc-800/90 flex justify-between items-start gap-3">
              <div className="space-y-1.5 min-w-0">
                <div className="text-xs font-bold text-zinc-300 truncate">
                  Résultat Net Total ({chartMetricMode === 'SCF_HT' ? 'HT' : 'TTC'})
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className={`text-xl sm:text-2xl font-black font-mono tabular-nums tracking-tight ${chartYearTotals.resultat >= 0 ? 'text-sky-400' : 'text-red-400'}`}>
                    {chartYearTotals.resultat >= 0 ? '+' : ''}{chartYearTotals.resultat.toLocaleString('fr-DZ')}{' '}
                    <span className="text-xs font-semibold opacity-75">DA</span>
                  </div>
                  {renderMonthTrendArrow(
                    chartKpiMonthTrends.curr.resultat,
                    chartKpiMonthTrends.prev.resultat,
                    chartKpiMonthTrends.currLabel,
                    chartKpiMonthTrends.prevLabel
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400 font-mono tabular-nums">
                  <span>{chartKpiMonthTrends.currLabel} vs {chartKpiMonthTrends.prevLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Marge: {chartYearTotals.ventes > 0 ? `${((chartYearTotals.resultat / chartYearTotals.ventes) * 100).toFixed(1)}%` : '0.0%'}
                  </span>
                </div>
                {compareMultiYear && (
                  <div className="pt-1 text-[11px] font-mono tabular-nums text-zinc-400 flex flex-wrap items-center gap-1.5">
                    <span>
                      Réf ({activeCompareLabel}) : {chartYearTotals.resultatPrev >= 0 ? '+' : ''}{chartYearTotals.resultatPrev.toLocaleString('fr-DZ')} DA
                    </span>
                    {formatVariationPct(chartYearTotals.resultat, chartYearTotals.resultatPrev) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className={chartYearTotals.resultat >= chartYearTotals.resultatPrev ? 'text-sky-400 font-bold' : 'text-red-400 font-bold'}>
                          {formatVariationPct(chartYearTotals.resultat, chartYearTotals.resultatPrev)}
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
              <div className={`p-2.5 rounded-xl border shrink-0 ${chartYearTotals.resultat >= 0 ? 'bg-sky-500/10 text-sky-400 border-sky-500/25' : 'bg-red-500/10 text-red-400 border-red-500/25'}`}>
                <DollarSign className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-1">
            <span>
              Synthèse calculée dynamiquement sur <strong className="text-zinc-200 font-semibold">{activePeriodLabel}</strong>
            </span>
            <span className="font-mono tabular-nums">
              {chartYearTotals.activeMonths} / {monthlyChartData.length} mois actifs
            </span>
          </div>
        </div>

        {/* Chart Body */}
        <div className="p-6">
          {chartYearTotals.activeMonths === 0 ? (
            <div className="h-72 flex flex-col items-center justify-center text-center gap-3 border border-dashed border-zinc-800 rounded-xl p-6">
              <BarChart3 className="w-8 h-8 text-zinc-500" />
              <div className="space-y-1 max-w-md">
                <p className="text-sm font-bold text-zinc-200">
                  Aucune opération enregistrée pour {activePeriodLabel}
                </p>
                <p className="text-xs text-zinc-400">
                  Changez la période fiscale ci-dessus ou saisissez une facture de vente ou d&apos;achat pour visualiser l&apos;analyse comparative.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {fiscalPeriodMode !== 'CURRENT_YEAR' && (
                  <button
                    type="button"
                    onClick={() => {
                      setFiscalPeriodMode('CURRENT_YEAR');
                      setChartYear(currentYearStr);
                      setCompareYear(prevYearStr);
                    }}
                    className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Revenir à l&apos;exercice {currentYearStr}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSetTab('FACTURES')}
                  className="px-4 py-2 bg-primary hover:bg-primary-600 text-white rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Saisir une facture
                </button>
              </div>
            </div>
          ) : (
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={monthlyChartData}
                  margin={{ top: 12, right: 16, left: 8, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(161, 161, 170, 0.14)" />
                  <XAxis
                    dataKey="monthLabel"
                    tickLine={false}
                    axisLine={{ stroke: 'rgba(161, 161, 170, 0.2)' }}
                    tick={{ fill: '#a1a1aa', fontSize: 12, fontWeight: 600 }}
                    dy={6}
                  />
                  <YAxis
                    tickFormatter={formatCompactDA}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#a1a1aa', fontSize: 11, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' }}
                    width={58}
                  />
                  <ReferenceLine y={0} stroke="rgba(161, 161, 170, 0.25)" strokeDasharray="2 2" />
                  <Tooltip
                    cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const row = payload[0]?.payload;
                      if (!row) return null;
                      const marginPct = row.ventes > 0 ? ((row.resultat / row.ventes) * 100).toFixed(1) : null;
                      const yoySalesPct = formatVariationPct(row.ventes, row.ventesPrev);
                      return (
                        <div className="bg-zinc-950/95 border border-zinc-800 rounded-xl p-3.5 shadow-xl text-xs space-y-2.5 min-w-[260px]">
                          <div className="font-bold text-zinc-100 border-b border-zinc-800 pb-1.5 flex items-center justify-between gap-4">
                            <span>{row.fullMonth}</span>
                            <span className="text-[10px] font-mono text-zinc-400">
                              {chartMetricMode === 'SCF_HT' ? 'SCF HT' : 'TTC'}
                            </span>
                          </div>
                          <div className="space-y-1.5 font-mono tabular-nums">
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-zinc-300 font-sans flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-xs bg-emerald-500 inline-block" />
                                Ventes ({isCustomMultiMonthRange ? 'N' : chartYear}) :
                              </span>
                              <span className="font-bold text-emerald-400">
                                {Number(row.ventes).toLocaleString('fr-DZ')} DA
                              </span>
                            </div>
                            {compareMultiYear && (
                              <div className="flex items-center justify-between gap-4 text-[11px]">
                                <span className="text-zinc-400 font-sans flex items-center gap-1.5 pl-1">
                                  <span className="w-3 border-t-2 border-dashed border-emerald-400 inline-block" />
                                  Ventes ({row.compareLabel}) :
                                </span>
                                <span className="text-emerald-300/80">
                                  {Number(row.ventesPrev).toLocaleString('fr-DZ')} DA {yoySalesPct ? `(${yoySalesPct})` : ''}
                                </span>
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-4 pt-1">
                              <span className="text-zinc-300 font-sans flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-xs bg-amber-500 inline-block" />
                                Achats ({isCustomMultiMonthRange ? 'N' : chartYear}) :
                              </span>
                              <span className="font-bold text-amber-400">
                                {Number(row.achats).toLocaleString('fr-DZ')} DA
                              </span>
                            </div>
                            {compareMultiYear && (
                              <div className="flex items-center justify-between gap-4 text-[11px]">
                                <span className="text-zinc-400 font-sans flex items-center gap-1.5 pl-1">
                                  <span className="w-3 border-t-2 border-dashed border-amber-400 inline-block" />
                                  Achats ({row.compareLabel}) :
                                </span>
                                <span className="text-amber-300/80">
                                  {Number(row.achatsPrev).toLocaleString('fr-DZ')} DA
                                </span>
                              </div>
                            )}

                            <div className="pt-1.5 border-t border-zinc-800/80 flex items-center justify-between gap-4">
                              <span className="text-zinc-200 font-sans font-semibold flex items-center gap-1.5">
                                <span className="w-3 h-0.5 bg-sky-400 inline-block" />
                                Résultat Net ({isCustomMultiMonthRange ? 'N' : chartYear}) :
                              </span>
                              <span className={`font-black ${row.resultat >= 0 ? 'text-sky-400' : 'text-red-400'}`}>
                                {row.resultat >= 0 ? '+' : ''}{Number(row.resultat).toLocaleString('fr-DZ')} DA
                              </span>
                            </div>
                            {compareMultiYear && (
                              <div className="flex items-center justify-between gap-4 text-[11px]">
                                <span className="text-zinc-400 font-sans flex items-center gap-1.5 pl-1">
                                  <span className="w-3 border-t-2 border-dashed border-violet-400 inline-block" />
                                  Résultat Net ({row.compareLabel}) :
                                </span>
                                <span className="text-violet-300">
                                  {row.resultatPrev >= 0 ? '+' : ''}{Number(row.resultatPrev).toLocaleString('fr-DZ')} DA
                                </span>
                              </div>
                            )}
                            {marginPct !== null && (
                              <div className="flex items-center justify-between gap-4 text-[11px] text-zinc-400">
                                <span className="font-sans">Marge nette mensuelle :</span>
                                <span>{marginPct}%</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    iconType="plainline"
                    wrapperStyle={{ paddingBottom: '12px', fontSize: '12px', fontWeight: 600 }}
                  />
                  <Bar
                    dataKey="ventes"
                    name={chartMetricMode === 'SCF_HT' ? `Ventes HT (${isCustomMultiMonthRange ? 'N' : chartYear})` : `Ventes TTC (${isCustomMultiMonthRange ? 'N' : chartYear})`}
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={26}
                  />
                  <Bar
                    dataKey="achats"
                    name={chartMetricMode === 'SCF_HT' ? `Achats HT (${isCustomMultiMonthRange ? 'N' : chartYear})` : `Achats TTC (${isCustomMultiMonthRange ? 'N' : chartYear})`}
                    fill="#f59e0b"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={26}
                  />
                  <Line
                    type="monotone"
                    dataKey="resultat"
                    name={`Résultat Net (${isCustomMultiMonthRange ? 'N' : chartYear})`}
                    stroke="#38bdf8"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#09090b', stroke: '#38bdf8', strokeWidth: 2 }}
                    activeDot={{ r: 5, fill: '#38bdf8', stroke: '#ffffff', strokeWidth: 1.5 }}
                  />
                  {compareMultiYear && (
                    <Line
                      type="monotone"
                      dataKey="ventesPrev"
                      name={chartMetricMode === 'SCF_HT' ? `Ventes HT (${isCustomMultiMonthRange ? 'N-1' : compareYear} · pointillés)` : `Ventes TTC (${isCustomMultiMonthRange ? 'N-1' : compareYear} · pointillés)`}
                      stroke="#34d399"
                      strokeWidth={2}
                      strokeDasharray="6 4"
                      dot={{ r: 2.5, fill: '#09090b', stroke: '#34d399', strokeWidth: 1.5 }}
                      activeDot={{ r: 4.5, fill: '#34d399', stroke: '#ffffff', strokeWidth: 1.5 }}
                    />
                  )}
                  {compareMultiYear && (
                    <Line
                      type="monotone"
                      dataKey="achatsPrev"
                      name={chartMetricMode === 'SCF_HT' ? `Achats HT (${isCustomMultiMonthRange ? 'N-1' : compareYear} · pointillés)` : `Achats TTC (${isCustomMultiMonthRange ? 'N-1' : compareYear} · pointillés)`}
                      stroke="#fbbf24"
                      strokeWidth={2}
                      strokeDasharray="6 4"
                      dot={{ r: 2.5, fill: '#09090b', stroke: '#fbbf24', strokeWidth: 1.5 }}
                      activeDot={{ r: 4.5, fill: '#fbbf24', stroke: '#ffffff', strokeWidth: 1.5 }}
                    />
                  )}
                  {compareMultiYear && (
                    <Line
                      type="monotone"
                      dataKey="resultatPrev"
                      name={`Résultat Net (${isCustomMultiMonthRange ? 'N-1' : compareYear} · pointillés)`}
                      stroke="#a78bfa"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={{ r: 2.5, fill: '#09090b', stroke: '#a78bfa', strokeWidth: 1.5 }}
                      activeDot={{ r: 4.5, fill: '#a78bfa', stroke: '#ffffff', strokeWidth: 1.5 }}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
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
