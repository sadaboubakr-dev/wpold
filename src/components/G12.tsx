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
          <h1 className="text-2xl font-bold text-gray-900 font-sans tracking-tight">Déclaration de l'Impôt Forfaitaire Unique (G12)</h1>
          <p className="text-sm text-gray-500">
            Formulaire de déclaration de l'IFU (G12) destiné aux petites entreprises sous le régime forfaitaire en Algérie.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefill}
            className="inline-flex items-center gap-2 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-bold transition-all cursor-pointer"
            title="Réinitialiser les taux par défaut"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Re-remplir
          </button>
          <label className="text-sm font-semibold text-gray-700">Année fiscale :</label>
          <select
            value={fiscalYear}
            onChange={(e) => setFiscalYear(e.target.value)}
            className="bg-white border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono font-medium"
          >
            <option value="2026">2026 (Exercice Actuel)</option>
            <option value="2025">2025</option>
          </select>
        </div>
      </div>

      {enterprise.regime !== 'IFU' && (
        <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-100 flex gap-3 text-xs">
          <Info className="w-5 h-5 shrink-0 text-emerald-600" />
          <div>
            <strong className="block text-sm font-bold mb-0.5">Note sur le régime fiscal de l'entreprise</strong>
            Votre régime principal est configuré sur <span className="font-bold">REEL (G50)</span>. 
            Cette page G12 est un simulateur interactif d'IFU pour les micro-entreprises ou si vous décidez de basculer vers ce régime simplifié.
          </div>
        </div>
      )}
      <div className="flex justify-between items-center bg-white p-4 border border-gray-200 rounded-xl shadow-sm mb-6 print:hidden">
        <div className="flex gap-2">
          <button
            onClick={() => setSubTab('form')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg ${subTab === 'form' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'}`}
          >
            Formulaire G12
          </button>
          <button
            onClick={() => setSubTab('history')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg flex items-center gap-2 ${subTab === 'history' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'}`}
          >
            <History className="w-4 h-4" /> Liste des G12
          </button>
        </div>
        <button
          onClick={handleSaveDeclaration}
          disabled={isSaving}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50"
        >
          {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Enregistrer G12
        </button>
      </div>

      {subTab === 'history' ? (
        <div className="bg-white border border-gray-200 rounded-xl shadow-lg p-8">
          <h2 className="text-xl font-black text-gray-900 mb-6">Historique des déclarations G12</h2>
          {declarations.length === 0 ? (
            <div className="text-center text-gray-500 py-10">Aucune déclaration G12 enregistrée.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.isArray(declarations) && declarations.map((dec, i) => (
                <div key={dec.id || i} className="border border-gray-200 p-5 rounded-xl">
                  <div className="flex justify-between items-center mb-4">
                    <span className="bg-primary/10 text-primary font-bold px-3 py-1 rounded-full text-sm">Année {dec.year}</span>
                    <span className="text-sm text-gray-500">{new Date(dec.dateDeclaration).toLocaleDateString()}</span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-gray-600"><span>Chiffre d'Affaire Total:</span> <span className="font-semibold text-gray-900">{((dec.salesTurnover || 0) + (dec.servicesTurnover || 0))?.toLocaleString('fr-DZ')} DA</span></div>
                    <div className="flex justify-between text-gray-600 border-t pt-2 mt-2 font-bold text-primary"><span>Impôt Total (IFU):</span> <span>{(dec.totalTax || 0)?.toLocaleString('fr-DZ')} DA</span></div>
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
          <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-800 text-xs uppercase tracking-wider">Taux Légaux IFU</h3>
            
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Production & Ventes (%)</label>
              <input
                type="number"
                value={salesRate}
                onChange={(e) => setSalesRate(parseInt(e.target.value) || 0)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 text-xs focus:outline-none font-mono"
              />
              <span className="text-[10px] text-gray-400 mt-1 block">Taux légal d'Algérie: 5%</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Services & Prestations (%)</label>
              <input
                type="number"
                value={servicesRate}
                onChange={(e) => setServicesRate(parseInt(e.target.value) || 0)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 text-xs focus:outline-none font-mono"
              />
              <span className="text-[10px] text-gray-400 mt-1 block">Taux légal d'Algérie: 12%</span>
            </div>

            <div className="pt-2 border-t border-gray-100 space-y-1 text-xs text-gray-500">
              <span className="text-[10px] text-gray-400 block uppercase font-bold">Impôt Minimum</span>
              <p className="leading-relaxed text-[11px]">
                En Algérie, l'impôt minimum forfaitaire annuel dû par tout contribuable éligible à l'IFU est fixé à <span className="font-bold">10 000 DA</span>.
              </p>
            </div>
          </div>
        </div>

        {/* High-fidelity G12 Paper representation */}
        <div className="lg:col-span-3 bg-white border border-gray-200 rounded-xl shadow-lg p-8 space-y-6 relative print:p-0 print:border-none print:shadow-none">
          
          {/* Header */}
          <div className="border-b-2 border-gray-900 pb-4 text-center space-y-1">
            <span className="text-xs font-bold uppercase tracking-widest text-gray-500">Ministère des Finances d'Algérie</span>
            <h2 className="text-sm font-bold uppercase text-gray-800">Direction Générale des Impôts</h2>
            <div className="text-[11px] font-mono text-gray-500">
              Déclaration de l'Impôt Forfaitaire Unique (IFU) | NIF: {enterprise.nif}
            </div>
            <div className="pt-2">
              <span className="inline-block bg-gray-900 text-white font-mono font-bold px-4 py-1 text-sm rounded">
                FORMULAIRE G N° 12 - EXERCICE DE DECLARATION : {fiscalYear}
              </span>
            </div>
          </div>

          {/* Table of categories */}
          <div className="space-y-4">
            <div className="border border-gray-900 rounded-lg overflow-hidden">
              <table className="w-full text-xs text-start">
                <thead className="bg-gray-900 text-white font-bold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="p-3 w-1/2">Catégorie d'Activité / Chiffre d'Affaires éligible</th>
                    <th className="p-3 text-end">Chiffre d'Affaires HT (DA)</th>
                    <th className="p-3 text-center">Taux appliqué</th>
                    <th className="p-3 text-end">Impôt Calcule (DA)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 font-mono text-xs">
                  <tr>
                    <td className="p-3 font-sans">
                      <div className="font-semibold text-gray-800">Activités d'achat-revente et de production</div>
                      <div className="text-[10px] text-gray-400 mt-0.5">Ventes de marchandises, biens manufacturés, produits agricoles, etc.</div>
                    </td>
                    <td className="p-3 text-end text-gray-700">{salesTurnover?.toLocaleString()}</td>
                    <td className="p-3 text-center">{salesRate}%</td>
                    <td className="p-3 text-end font-bold">{salesTax?.toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-sans">
                      <div className="font-semibold text-gray-800">Activités de prestations de services</div>
                      <div className="text-[10px] text-gray-400 mt-0.5">Services de transport, numériques, intermédiations, conseil, etc.</div>
                    </td>
                    <td className="p-3 text-end text-gray-700">{servicesTurnover?.toLocaleString()}</td>
                    <td className="p-3 text-center">{servicesRate}%</td>
                    <td className="p-3 text-end font-bold">{servicesTax?.toLocaleString()}</td>
                  </tr>

                  {/* Calculations & minimum check */}
                  <tr className="bg-gray-50 text-gray-900 font-bold font-sans">
                    <td className="p-3" colSpan={3}>Total Cumulé des Impôts calculés</td>
                    <td className="p-3 text-end font-mono text-gray-900">
                      {totalIfuTax?.toLocaleString()} DA
                    </td>
                  </tr>

                  {isMinimumApplied && (
                    <tr className="bg-amber-50 text-amber-900 text-xs font-sans">
                      <td className="p-3" colSpan={3}>
                        <div className="font-bold">Application du minimum fiscal légal d'Algérie</div>
                        <div className="text-[10px] text-amber-700">
                          La loi de finances algérienne impose un minimum annuel de 10 000 DA si la somme est inférieure.
                        </div>
                      </td>
                      <td className="p-3 text-end font-mono font-bold text-amber-900">
                        10,000 DA
                      </td>
                    </tr>
                  )}
                  <tr className="bg-emerald-600 text-white font-bold text-sm">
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
          <div className="p-5 border-2 border-dashed border-gray-900 rounded-xl bg-gray-50 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div>
              <div className="text-[10px] font-bold text-gray-400 uppercase">Information dépôt</div>
              <h3 className="text-sm font-bold text-gray-900 mt-0.5">DEPOT DE LA DECLARATION DEFINITIVE G12</h3>
              <p className="text-xs text-gray-500 mt-1">Doit être souscrite au plus tard le 30 juin de chaque exercice.</p>
            </div>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white text-xs font-semibold rounded-lg transition-colors print:hidden"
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
