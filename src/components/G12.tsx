/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Facture, EnterpriseInfo, DeclarationG12 } from '../types';
import { Percent, Printer, Info, CheckCircle, FileText, RefreshCw, Save, History, List } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { parseJsonSafe } from '../utils/apiUtils';

interface G12Props {
  factures: Facture[];
  enterprise: EnterpriseInfo;
}

export default function G12({ factures, enterprise }: G12Props) {
  const { token } = useAuth();
  const [fiscalYear, setFiscalYear] = useState<string>('2026');
  const [salesTurnover, setSalesTurnover] = useState(0);
  const [servicesTurnover, setServicesTurnover] = useState(0);

  // Default standard rates for Algerian IFU:
  // - 5% for production, sales of goods
  // - 12% for services, liberal professions, digital, etc.
  const [salesRate, setSalesRate] = useState(5);
  const [servicesRate, setServicesRate] = useState(12);
  const [subTab, setSubTab] = useState<'form' | 'history'>('form');
  const [declarations, setDeclarations] = useState<DeclarationG12[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!token) return;
    if (token === 'demo-token-12345') {
      try {
        const raw = localStorage.getItem('accounting_demo_db');
        if (raw) {
          const parsed = JSON.parse(raw);
          const active = parsed.companies?.[parsed.activeCompanyId] || Object.values(parsed.companies || {})[0];
          if (active?.declarationsG12 && Array.isArray(active.declarationsG12)) {
            setDeclarations(active.declarationsG12);
            return;
          }
        }
      } catch (_) {}
    }
    fetch('/api/declarations-g12', {
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      }
    })
      .then(async r => {
        if (r.ok) {
          const data = await parseJsonSafe<DeclarationG12[]>(r, []);
          return Array.isArray(data) ? data : [];
        }
        return [];
      })
      .then(data => setDeclarations(data))
      .catch(() => setDeclarations([]));
  }, [token]);

  const handleSaveDeclaration = async () => {
    if (!window.confirm('Voulez-vous enregistrer cette déclaration G12 ?')) return;
    setIsSaving(true);
    try {
      const payload = {
        year: fiscalYear,
        salesTurnover: salesTurnover,
        servicesTurnover: servicesTurnover,
        salesTax: salesTax,
        servicesTax: servicesTax,
        totalTax: totalIfuTax,
        status: 'FINAL'
      };
      const res = await fetch('/api/declarations-g12', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const data = await parseJsonSafe<any>(res);
        if (data && data.success && data.declaration) {
          setDeclarations(prev => Array.isArray(prev) ? [...prev, data.declaration] : [data.declaration]);
          setSubTab('history');
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRefill = () => {
    setSalesRate(5);
    setServicesRate(12);
  };

  useEffect(() => {
    let salesTO = 0;
    let servicesTO = 0;

    factures.forEach(f => {
      // Filter by year
      if (!f.date.startsWith(fiscalYear)) return;
      if (f.type !== 'VENTE') return;

      // Classify items based on descriptions or tags, or just assume the first items in default standard categories
      f.items.forEach(it => {
        const qty = it.quantity !== undefined ? it.quantity : ((it as any).quantite !== undefined ? (it as any).quantite : 0);
        const price = it.unitPrice !== undefined ? it.unitPrice : ((it as any).prixUnitaire !== undefined ? (it as any).prixUnitaire : 0);
        const lineVal = (qty || 0) * (price || 0);
        const desc = it.description || (it as any).libelle || "";
        // In our default data, let's treat sales of merchandise as "Sales" (5%) and Prestations as "Services" (12%)
        const descLower = desc.toLowerCase();
        if (descLower.includes('service') || descLower.includes('formation') || descLower.includes('location')) {
          servicesTO += lineVal;
        } else {
          salesTO += lineVal;
        }
      });
    });

    setSalesTurnover(salesTO);
    setServicesTurnover(servicesTO);
  }, [factures, fiscalYear]);

  const salesTax = salesTurnover * (salesRate / 100);
  const servicesTax = servicesTurnover * (servicesRate / 100);
  const totalIfuTax = salesTax + servicesTax;

  // Minimum IFU in Algeria is set to 10,000 DA for standard businesses (or 5,000 DA for youth startups/devices, let's show standard 10,000 DA)
  const isMinimumApplied = totalIfuTax < 10000 && (salesTurnover > 0 || servicesTurnover > 0);
  const finalIfuTax = isMinimumApplied ? 10000 : totalIfuTax;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-black dark: font-sans tracking-tight">Déclaration de l'Impôt Forfaitaire Unique (G12)</h1>
          <p className="text-sm text-zinc-400 font-medium">
            Formulaire de déclaration de l'IFU (G12) destiné aux petites entreprises sous le régime forfaitaire en Algérie.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefill}
            className="inline-flex items-center gap-2 px-3 py-1.5 bg-zinc-900/40 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
            title="Réinitialiser les taux par défaut"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Re-remplir
          </button>
          <label className="text-sm font-semibold text-zinc-300">Année fiscale :</label>
          <select
            value={fiscalYear}
            onChange={(e) => setFiscalYear(e.target.value)}
            className="bg-zinc-950 border border-zinc-850 text-zinc-100 rounded-xl p-2 text-xs focus:outline-none focus:border-primary font-mono font-bold"
          >
            <option value="2026" className="text-zinc-900 font-bold">2026 (Exercice Actuel)</option>
            <option value="2025" className="text-zinc-900 font-bold">2025</option>
          </select>
        </div>
      </div>

      {enterprise.regime !== 'IFU' && (
        <div className="p-4 bg-primary-500/10 text-primary-400 rounded-2xl border border-primary-500/20 flex gap-3 text-xs">
          <Info className="w-5 h-5 shrink-0 text-primary-400" />
          <div>
            <strong className="block text-sm font-bold mb-0.5">Note sur le régime fiscal de l'entreprise</strong>
            Votre régime principal est configuré sur <span className="font-bold">REEL (G50)</span>. 
            Cette page G12 est un simulateur interactif d'IFU pour les micro-entreprises ou si vous décidez de basculer vers ce régime simplifié.
          </div>
        </div>
      )}
      <div className="flex justify-between items-center bg-zinc-900/40 p-4 border border-zinc-800/80 rounded-2xl shadow-sm mb-6 print:hidden">
        <div className="flex gap-2">
          <button
            onClick={() => setSubTab('form')}
            className={`px-4 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer ${subTab === 'form' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-zinc-950 border border-zinc-850 text-zinc-400 hover:text-zinc-200'}`}
          >
            Formulaire G12
          </button>
          <button
            onClick={() => setSubTab('history')}
            className={`px-4 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-2 ${subTab === 'history' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-zinc-950 border border-zinc-850 text-zinc-400 hover:text-zinc-200'}`}
          >
            <History className="w-4 h-4" /> Liste des G12
          </button>
        </div>
        <button
          onClick={handleSaveDeclaration}
          disabled={isSaving}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-success hover:bg-success/90 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-success/15 disabled:opacity-50 cursor-pointer"
        >
          {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Enregistrer G12
        </button>
      </div>

      {subTab === 'history' ? (
        <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-2xl shadow-lg p-8">
          <h2 className="text-xl font-black mb-6 text-[#686A6C] dark:text-[#686A6C]">Historique des déclarations G12</h2>
          {declarations.length === 0 ? (
            <div className="text-center text-zinc-500 py-10 font-bold">Aucune déclaration G12 enregistrée.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.isArray(declarations) && declarations.map((dec, i) => (
                <div key={dec.id || i} className="bg-zinc-950/60 border border-zinc-850 p-5 rounded-2xl">
                  <div className="flex justify-between items-center mb-4">
                    <span className="bg-primary/10 text-primary font-black px-3 py-1 rounded-full text-xs">Année {dec.year}</span>
                    <span className="text-xs text-zinc-400 font-mono">{new Date(dec.dateDeclaration).toLocaleDateString()}</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-zinc-400"><span>Chiffre d'Affaire Total:</span> <span className="font-black text-zinc-100">{((dec.salesTurnover || 0) + (dec.servicesTurnover || 0))?.toLocaleString('fr-DZ')} DA</span></div>
                    <div className="flex justify-between text-zinc-400 border-t border-zinc-800 pt-2 mt-2 font-black text-primary"><span>Impôt Total (IFU):</span> <span>{(dec.totalTax || 0)?.toLocaleString('fr-DZ')} DA</span></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Parameters card */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-zinc-900/40 backdrop-blur-md p-5 rounded-2xl border border-zinc-800/80 shadow-sm space-y-4">
            <h3 className="font-black text-[#007A3D] dark:text-[#007A3D] text-xs uppercase tracking-wider">Taux Légaux IFU</h3>
            
            <div>
              <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Production & Ventes (%)</label>
              <input
                type="number"
                value={salesRate}
                onChange={(e) => setSalesRate(parseInt(e.target.value) || 0)}
                className="w-full bg-zinc-950 border border-zinc-850 text-zinc-100 rounded-xl p-2.5 text-xs focus:outline-none focus:border-primary font-mono font-bold"
              />
              <span className="text-[10px] text-zinc-500 mt-1 block">Taux légal d'Algérie: 5%</span>
            </div>

            <div>
              <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-1.5 uppercase tracking-wider">Services & Prestations (%)</label>
              <input
                type="number"
                value={servicesRate}
                onChange={(e) => setServicesRate(parseInt(e.target.value) || 0)}
                className="w-full bg-zinc-950 border border-zinc-850 text-zinc-100 rounded-xl p-2.5 text-xs focus:outline-none focus:border-primary font-mono font-bold"
              />
              <span className="text-[10px] text-zinc-500 mt-1 block">Taux légal d'Algérie: 12%</span>
            </div>

            <div className="pt-2 border-t border-zinc-800/60 space-y-1 text-xs text-zinc-400">
              <span className="text-[10px] text-zinc-500 block uppercase font-black">Impôt Minimum</span>
              <p className="leading-relaxed text-[11px]">
                En Algérie, l'impôt minimum forfaitaire annuel dû par tout contribuable éligible à l'IFU est fixé à <span className="font-bold text-zinc-100">10 000 DA</span>.
              </p>
            </div>
          </div>
        </div>

        {/* High-fidelity G12 Paper representation */}
        <div className="lg:col-span-3 bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-2xl shadow-lg p-8 space-y-6 relative print:p-0 print:border-none print:shadow-none">
          
          {/* Header */}
          <div className="border-b-2 border-zinc-700 pb-4 text-center space-y-1">
            <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">Ministère des Finances d'Algérie</span>
            <h2 className="text-sm font-bold uppercase text-[#686A6C] dark:text-[#686A6C]">Direction Générale des Impôts</h2>
            <div className="text-[11px] font-mono text-zinc-400">
              Déclaration de l'Impôt Forfaitaire Unique (IFU) | NIF: {enterprise.nif}
            </div>
            <div className="pt-2">
              <span className="inline-block bg-zinc-950 border border-zinc-800 text-zinc-100 font-mono font-bold px-4 py-1 text-sm rounded-xl">
                FORMULAIRE G N° 12 - EXERCICE DE DECLARATION : {fiscalYear}
              </span>
            </div>
          </div>

          {/* Table of categories */}
          <div className="space-y-4">
            <div className="border border-zinc-800 rounded-2xl overflow-hidden">
              <table className="w-full text-xs text-start">
                <thead className="bg-zinc-950/60 text-zinc-400 font-bold uppercase tracking-wider text-[11px] border-b border-zinc-800">
                  <tr>
                    <th className="p-3 w-1/2">Catégorie d'Activité / Chiffre d'Affaires éligible</th>
                    <th className="p-3 text-end">Chiffre d'Affaires HT (DA)</th>
                    <th className="p-3 text-center">Taux appliqué</th>
                    <th className="p-3 text-end">Impôt Calcule (DA)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 font-mono text-xs">
                  <tr>
                    <td className="p-3 font-sans">
                      <div className="font-bold text-zinc-100">Activités d'achat-revente et de production</div>
                      <div className="text-[10px] text-zinc-500 mt-0.5">Ventes de marchandises, biens manufacturés, produits agricoles, etc.</div>
                    </td>
                    <td className="p-3 text-end text-zinc-300">{salesTurnover?.toLocaleString()}</td>
                    <td className="p-3 text-center text-zinc-300">{salesRate}%</td>
                    <td className="p-3 text-end font-bold text-zinc-100">{salesTax?.toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-sans">
                      <div className="font-bold text-zinc-100">Activités de prestations de services</div>
                      <div className="text-[10px] text-zinc-500 mt-0.5">Services de transport, numériques, intermédiations, conseil, etc.</div>
                    </td>
                    <td className="p-3 text-end text-zinc-300">{servicesTurnover?.toLocaleString()}</td>
                    <td className="p-3 text-center text-zinc-300">{servicesRate}%</td>
                    <td className="p-3 text-end font-bold text-zinc-100">{servicesTax?.toLocaleString()}</td>
                  </tr>

                  {/* Calculations & minimum check */}
                  <tr className="bg-zinc-950/40 text-zinc-100 font-bold font-sans">
                    <td className="p-3" colSpan={3}>Total Cumulé des Impôts calculés</td>
                    <td className="p-3 text-end font-mono text-zinc-100">
                      {totalIfuTax?.toLocaleString()} DA
                    </td>
                  </tr>

                  {isMinimumApplied && (
                    <tr className="bg-amber-500/10 text-amber-400 text-xs font-sans">
                      <td className="p-3" colSpan={3}>
                        <div className="font-bold">Application du minimum fiscal légal d'Algérie</div>
                        <div className="text-[10px] text-amber-300/80">
                          La loi de finances algérienne impose un minimum annuel de 10 000 DA si la somme est inférieure.
                        </div>
                      </td>
                      <td className="p-3 text-end font-mono font-bold text-amber-400">
                        10,000 DA
                      </td>
                    </tr>
                  )}
                  <tr className="bg-primary-600 text-white font-bold text-sm">
                    <td className="p-4 uppercase" colSpan={3}>NET IMPÔT FORFAITAIRE UNIQUE (IFU) DÛ</td>
                    <td className="p-4 text-end font-mono text-white text-base">
                      {finalIfuTax?.toLocaleString()} DA
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* G12 print and instructions bottom */}
          <div className="p-5 border-2 border-dashed border-zinc-700 rounded-2xl bg-zinc-950/40 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div>
              <div className="text-[10px] font-bold text-zinc-500 uppercase">Information dépôt</div>
              <h3 className="text-sm font-bold text-[#007A3D] dark:text-[#007A3D] mt-0.5">DEPOT DE LA DECLARATION DEFINITIVE G12</h3>
              <p className="text-xs text-zinc-400 mt-1">Doit être souscrite au plus tard le 30 juin de chaque exercice.</p>
            </div>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold rounded-xl transition-colors print:hidden cursor-pointer"
            >
              <Printer className="w-4 h-4" /> Imprimer formulaire G12
            </button>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
