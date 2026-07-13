/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Facture, Ecriture, Compte, EnterpriseInfo, DeclarationG50 } from '../types';
import { FileText, TrendingUp, DollarSign, Wallet, ArrowUpRight, ArrowDownRight, CheckCircle, AlertCircle, FileSpreadsheet, Calendar, Award, Fingerprint } from 'lucide-react';
import { useI18n } from '../i18n';
import { useAuth } from '../contexts/AuthContext';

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
  const [declarations, setDeclarations] = React.useState<DeclarationG50[]>([]);

  React.useEffect(() => {
    if (!token) return;
    fetch('/api/declarations-g50', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setDeclarations(Array.isArray(data) ? data : []))
      .catch(e => console.error('Failed to fetch declarations', e));
  }, [token]);

  // Calculations
  const getAccountBalance = (num: string): number => {
    let debits = 0;
    let credits = 0;
    ecritures.forEach(e => {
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
    ecritures.forEach(e => {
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
  const draftInvoices = factures.filter(f => !f.isAccounted);

  // G50 Deadline Alert (Deadline is 20th of each month)
  const today = new Date();
  const currentDay = today.getDate();
  const daysUntilDeadline = 20 - currentDay;

  // Find target period (previous month in YYYY-MM format)
  const getPreviousMonthString = (): string => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  };
  const targetPeriod = getPreviousMonthString();
  const isTargetPeriodDeclared = declarations.some(dec => dec.month === targetPeriod);

  const showG50Alert = daysUntilDeadline >= 0 && daysUntilDeadline <= 7 && !isTargetPeriodDeclared; // Show alert 7 days before deadline if not declared

  return (
    <div className="space-y-6">
      {/* G50 Deadline Notification */}
      {showG50Alert && (
        <div className="bg-warning/10 border border-warning/20 rounded-2xl p-4 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-warning/20 rounded-full">
              <AlertCircle className="w-5 h-5 text-warning" />
            </div>
            <div>
              <h4 className="text-warning font-bold text-sm">Déclaration G50 - Échéance Proche</h4>
              <p className="text-warning/80 text-xs mt-0.5">
                {daysUntilDeadline === 0 
                  ? "C'est le dernier jour pour déposer votre déclaration G50 !" 
                  : `Il vous reste ${daysUntilDeadline} jour${daysUntilDeadline > 1 ? 's' : ''} pour déposer votre déclaration G50 (date limite le 20 du mois).`}
              </p>
            </div>
          </div>
          <button 
            onClick={() => onSetTab('G50')}
            className="px-4 py-2 bg-warning text-warning-950 text-xs font-bold rounded-xl hover:bg-warning/90 transition-colors cursor-pointer"
          >
            Préparer le G50
          </button>
        </div>
      )}

      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-primary to-[#033a1c] text-white rounded-3xl p-8 shadow-2xl border border-white/10 relative overflow-hidden flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div className="space-y-2.5 z-10 max-w-2xl">
          <span className="text-[10px] uppercase tracking-widest text-primary-200 font-black px-2.5 py-1 bg-white/10 rounded-full border border-white/10 backdrop-blur-md">
            Système Comptable Financier (SCF) Algérien
          </span>
          <h2 className="text-2xl md:text-3xl font-black font-sans tracking-tight leading-none text-white">{enterprise.nom}</h2>
          <p className="text-sm text-primary-100/90 leading-relaxed font-medium">
            {t('dashboard.welcome')}
          </p>
        </div>
        <div className="bg-black/45 backdrop-blur-xl p-5 rounded-2xl border border-white/10 font-sans text-xs flex flex-col sm:flex-row lg:flex-col gap-4.5 shrink-0 z-10 w-full lg:w-64 shadow-2xl relative overflow-hidden">
          {/* Subtle glow background element */}
          <div className="absolute -right-8 -top-8 w-24 h-24 bg-[#007A3D]/10 rounded-full blur-2xl pointer-events-none" />
          
          <div className="flex items-center gap-3 border-b border-white/5 pb-2.5 sm:border-b-0 sm:pb-0 lg:border-b lg:pb-2.5">
            <div className="p-2 bg-white/5 rounded-xl border border-white/10 text-emerald-400 shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <span className="block text-[9px] text-zinc-400 font-black uppercase tracking-widest leading-none">EXERCICE</span>
              <span className="text-xs font-black font-mono text-white mt-1 block leading-none">{enterprise.exercice}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 border-b border-white/5 pb-2.5 sm:border-b-0 sm:pb-0 lg:border-b lg:pb-2.5">
            <div className="p-2 bg-white/5 rounded-xl border border-white/10 text-sky-400 shrink-0">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <span className="block text-[9px] text-zinc-400 font-black uppercase tracking-widest leading-none">{t('dashboard.regime')}</span>
              <span className="text-xs font-bold text-white mt-1 block leading-none">
                {enterprise.regime === 'REEL' ? 'Régime du Réel (G50)' : `IFU (${enterprise.ifuRate}%)`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/5 rounded-xl border border-white/10 text-rose-400 shrink-0">
              <Fingerprint className="w-4 h-4" />
            </div>
            <div>
              <span className="block text-[9px] text-zinc-400 font-black uppercase tracking-widest leading-none">{t('dashboard.nif')}</span>
              <span className="text-xs font-mono font-bold text-emerald-300 mt-1 block leading-none tracking-wider">{enterprise.nif}</span>
            </div>
          </div>
        </div>
        <div className="absolute end-0 bottom-0 top-0 w-1/3 bg-radial from-primary/30 to-transparent pointer-events-none" />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1 */}
        <div className="bg-zinc-900/40 backdrop-blur-md p-6 rounded-2xl border border-zinc-800/80 shadow-xl flex justify-between items-start hover:border-zinc-700/80 transition-all duration-200 hover:scale-[1.01]">
          <div className="space-y-2">
            <span className="text-[10px] text-zinc-500 font-black uppercase tracking-widest">{t('dashboard.salesHT')}</span>
            <div className="text-2xl font-black font-mono text-white tracking-tight">
              {totalSalesHT?.toLocaleString()} <span className="text-xs text-zinc-400">DA</span>
            </div>
            <span className="text-[10px] text-success font-bold flex items-center gap-1">
              <ArrowUpRight className="w-4 h-4 shrink-0 text-success" /> {t('dashboard.accounts70')}
            </span>
          </div>
          <div className="p-3 bg-success-500/10 text-success rounded-xl border border-success-500/20 shadow-sm">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-zinc-900/40 backdrop-blur-md p-6 rounded-2xl border border-zinc-800/80 shadow-xl flex justify-between items-start hover:border-zinc-700/80 transition-all duration-200 hover:scale-[1.01]">
          <div className="space-y-2">
            <span className="text-[10px] text-zinc-500 font-black uppercase tracking-widest">{t('dashboard.purchasesHT')}</span>
            <div className="text-2xl font-black font-mono text-white tracking-tight">
              {totalPurchasesHT?.toLocaleString()} <span className="text-xs text-zinc-400">DA</span>
            </div>
            <span className="text-[10px] text-warning font-bold flex items-center gap-1">
              <ArrowDownRight className="w-4 h-4 shrink-0 text-warning" /> {t('dashboard.accounts60')}
            </span>
          </div>
          <div className="p-3 bg-warning/10 text-warning rounded-xl border border-warning/20 shadow-sm">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-zinc-900/40 backdrop-blur-md p-6 rounded-2xl border border-zinc-800/80 shadow-xl flex justify-between items-start hover:border-zinc-700/80 transition-all duration-200 hover:scale-[1.01]">
          <div className="space-y-2">
            <span className="text-[10px] text-zinc-500 font-black uppercase tracking-widest">{t('dashboard.resultHT')}</span>
            <div className={`text-2xl font-black font-mono tracking-tight ${rawResult >= 0 ? 'text-white' : 'text-danger'}`}>
              {rawResult?.toLocaleString()} <span className="text-xs text-zinc-400">DA</span>
            </div>
            <span className="text-[10px] text-zinc-500 font-medium">
              {t('dashboard.salesMinusPurchases')}
            </span>
          </div>
          <div className="p-3 bg-primary/10 text-primary rounded-xl border border-primary/20 shadow-sm">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-zinc-900/40 backdrop-blur-md p-6 rounded-2xl border border-zinc-800/80 shadow-xl flex justify-between items-start hover:border-zinc-700/80 transition-all duration-200 hover:scale-[1.01]">
          <div className="space-y-2">
            <span className="text-[10px] text-zinc-500 font-black uppercase tracking-widest">{t('dashboard.treasury')}</span>
            <div className="text-2xl font-black font-mono text-success tracking-tight">
              {totalTreasury?.toLocaleString()} <span className="text-xs text-success-200">DA</span>
            </div>
            <span className="text-[10px] text-zinc-500 font-medium">
              {t('dashboard.banksAndCash')}
            </span>
          </div>
          <div className="p-3 bg-success-500/10 text-success rounded-xl border border-success-500/20 shadow-sm">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Actions / Drafts */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-xl overflow-hidden">
            <div className="px-6 py-4.5 border-b border-zinc-800/80 flex justify-between items-center bg-zinc-900/80">
              <h3 className="font-extrabold text-white text-sm uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-3 bg-primary rounded-xs" />
                Factures à comptabiliser ({draftInvoices.length})
              </h3>
              <button 
                onClick={() => onSetTab('FACTURES')} 
                className="text-xs text-primary hover:text-primary-400 font-extrabold tracking-wide transition-all hover:underline cursor-pointer"
              >
                Tout voir
              </button>
            </div>
            <div className="p-2 divide-y divide-zinc-800/50">
              {draftInvoices.length > 0 ? (
                draftInvoices.map((f) => (
                  <div key={f.id} className="p-4 flex justify-between items-center text-xs hover:bg-zinc-800/30 rounded-xl transition-all">
                    <div className="space-y-1">
                      <div className="font-mono font-black text-zinc-100 text-sm">{f.numero}</div>
                      <div className="text-zinc-400 font-medium">
                        Client/Fournisseur: <span className="font-bold text-zinc-300">{f.tiersNom}</span> <span className="text-zinc-600">|</span> Date: <span className="font-bold text-zinc-300">{f.date}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="font-mono font-extrabold text-zinc-100 bg-zinc-950/60 border border-zinc-800/50 px-2.5 py-1 rounded-lg">{(f.totalTTC || 0)?.toLocaleString()} DA</div>
                      <span className="bg-warning/10 text-warning text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border border-warning/20">
                        Brouillon
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-xs text-zinc-500 flex flex-col items-center justify-center gap-3">
                  <div className="p-3 bg-success-500/10 text-success rounded-full border border-success-500/20">
                    <CheckCircle className="w-7 h-7 text-success" />
                  </div>
                  <span className="font-bold text-zinc-300">Toutes les factures d'achat et vente sont comptabilisées !</span>
                </div>
              )}
            </div>
          </div>

          {/* Quick Stats on standard counts */}
          <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-xl p-6 space-y-5">
            <h3 className="font-extrabold text-white text-sm uppercase tracking-wider flex items-center gap-2">
              <span className="w-1.5 h-3 bg-primary rounded-xs" />
              Répartition des Écritures par Journal
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5 text-center">
              {['OD', 'ACHAT', 'VENTE', 'BANQUE', 'CAISSE'].map(j => {
                const count = ecritures.filter(e => e.journal === j).length;
                return (
                  <div key={j} className="bg-zinc-950/40 p-4 rounded-xl border border-zinc-800/50 space-y-1.5 hover:border-zinc-700/80 transition-all hover:scale-[1.02]">
                    <div className="text-[10px] uppercase font-black text-zinc-500 tracking-widest">{j}</div>
                    <div className="text-2xl font-black font-mono text-white leading-none">{count}</div>
                    <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">écritures</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column - User Guide & Setup checklist */}
        <div className="space-y-6">
          <div className="bg-zinc-900/40 backdrop-blur-md p-6 rounded-2xl border border-zinc-800/80 shadow-xl space-y-5">
            <h3 className="font-extrabold text-white text-xs uppercase tracking-widest flex items-center gap-2 pb-1 border-b border-zinc-800/80">
              Guide de Démarrage Rapide
            </h3>
            
            <div className="space-y-4.5 text-xs text-zinc-400">
              {/* Step 1 */}
              <div className="flex gap-3.5">
                <div className="bg-primary/10 text-primary-400 font-extrabold rounded-full w-6 h-6 flex items-center justify-center shrink-0 border border-primary/20 text-xs">
                  1
                </div>
                <div>
                  <strong className="text-zinc-200 font-bold text-sm">Personnalisez votre plan comptable :</strong>
                  <p className="mt-1 text-zinc-500 font-medium">Ajoutez de nouveaux comptes SCF de classe 1 à 7 selon vos besoins.</p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex gap-3.5">
                <div className="bg-primary/10 text-primary-400 font-extrabold rounded-full w-6 h-6 flex items-center justify-center shrink-0 border border-primary/20 text-xs">
                  2
                </div>
                <div>
                  <strong className="text-zinc-200 font-bold text-sm">Saisissez les factures :</strong>
                  <p className="mt-1 text-zinc-500 font-medium">Générez des factures de vente avec calcul automatique du timbre fiscal algérien.</p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex gap-3.5">
                <div className="bg-primary/10 text-primary-400 font-extrabold rounded-full w-6 h-6 flex items-center justify-center shrink-0 border border-primary/20 text-xs">
                  3
                </div>
                <div>
                  <strong className="text-zinc-200 font-bold text-sm">Comptabilisez en 1 clic :</strong>
                  <p className="mt-1 text-zinc-500 font-medium">Cliquez sur "Comptabiliser" pour insérer les écritures de débit/crédit correspondantes dans le Grand Livre.</p>
                </div>
              </div>

              {/* Step 4 */}
              <div className="flex gap-3.5">
                <div className="bg-primary/10 text-primary-400 font-extrabold rounded-full w-6 h-6 flex items-center justify-center shrink-0 border border-primary/20 text-xs">
                  4
                </div>
                <div>
                  <strong className="text-zinc-200 font-bold text-sm">Éditez les déclarations :</strong>
                  <p className="mt-1 text-zinc-500 font-medium">Consultez en temps réel la déclaration G50 ou l'IFU G12 calculée d'après vos flux.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-zinc-900/30 p-5 border border-zinc-800/80 rounded-2xl space-y-2 text-xs backdrop-blur-xs">
            <span className="flex items-center gap-1.5 font-extrabold text-warning uppercase tracking-wider text-[10px]">
              <AlertCircle className="w-4 h-4 text-warning shrink-0" /> Note de conformité SCF
            </span>
            <p className="text-zinc-400 leading-relaxed font-medium text-[11px]">
              Ce logiciel applique strictement le Système Comptable Financier algérien (loi 07-11) régissant la comptabilité financière des entités économiques opérant en Algérie.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
