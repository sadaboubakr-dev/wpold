import React, { useEffect } from 'react';
import { Facture, CompanyConfig } from '../types';
import { Printer, Edit2, X, Building2, CheckCircle2, FileText } from 'lucide-react';

interface FacturePrintPreviewModalProps {
  facture: Facture | null;
  companyConfig?: CompanyConfig;
  onClose: () => void;
  onEdit?: (facture: Facture) => void;
  autoPrint?: boolean;
}

export const FacturePrintPreviewModal: React.FC<FacturePrintPreviewModalProps> = ({
  facture,
  companyConfig,
  onClose,
  onEdit,
  autoPrint = false,
}) => {
  useEffect(() => {
    if (facture && autoPrint) {
      const timer = setTimeout(() => {
        window.print();
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [facture, autoPrint]);

  if (!facture) return null;

  const isVente = facture.type === 'VENTE';
  const formatAmount = (val: number) =>
    new Intl.NumberFormat('fr-DZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
      val || 0
    );

  const paymentLabel =
    facture.paymentMethod === 'CASH'
      ? 'Espèces (Timbre Fiscal 1%)'
      : facture.paymentMethod === 'BANK'
      ? 'Chèque / Virement Bancaire'
      : 'À Terme (Créance / Dette)';

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[150] flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[95vh] flex flex-col print:max-h-none print:shadow-none print:border-none print:rounded-none">
        {/* Top Action Bar (Hidden when printing) */}
        <div className="p-4 sm:px-6 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 print:hidden shrink-0">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center font-black ${
                isVente ? 'bg-emerald-500/20 text-emerald-400' : 'bg-indigo-500/20 text-indigo-400'
              }`}
            >
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black tracking-tight">
                  Aperçu {isVente ? 'Facture de Vente' : "Facture d'Achat"} — {facture.numero}
                </h3>
                <span
                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                    facture.status === 'PAID'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {facture.status === 'PAID'
                    ? isVente
                      ? 'Payée / Encaissée'
                      : 'Réglée'
                    : 'En attente de règlement'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Conforme aux normes fiscales algériennes (SCF / DGI)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(facture);
                }}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm"
              >
                <Edit2 className="w-3.5 h-3.5" /> Éditer la Facture
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-lg shadow-emerald-900/30"
            >
              <Printer className="w-4 h-4" /> Imprimer / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
              title="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-6 sm:p-10 overflow-y-auto space-y-6 bg-white text-slate-900 print:p-6 print:overflow-visible">
          {/* Header: Emitter vs Invoice Info */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pb-6 border-b-2 border-slate-900">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-sm print:border print:border-slate-900 print:text-slate-900 print:bg-transparent">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-lg sm:text-xl font-black uppercase tracking-tight text-slate-900">
                    {companyConfig?.raisonSociale || 'ENTREPRISE NATIONALE / SARL ALGERIE'}
                  </h1>
                  <p className="text-xs font-bold text-slate-500">
                    {companyConfig?.activite || 'Production, Distribution & Services'}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600">
                {companyConfig?.adresse || 'Zone Industrielle Oued Smar, Alger'} —{' '}
                {companyConfig?.wilaya || 'Alger'}
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[10px] font-mono text-slate-600 pt-1">
                <span>
                  <strong>NIF:</strong> {companyConfig?.nif || '001516099214567'}
                </span>
                <span>
                  <strong>RC:</strong> {companyConfig?.rc || '16/00-0992145B15'}
                </span>
                <span>
                  <strong>AI:</strong> {companyConfig?.ai || '16105432109'}
                </span>
                <span>
                  <strong>NIS:</strong> {companyConfig?.nis || '199916100234512'}
                </span>
              </div>
            </div>

            <div className="sm:text-right bg-slate-50 p-4 rounded-2xl border border-slate-200 min-w-[240px]">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 block">
                {isVente ? 'FACTURE DE VENTE / DOIT' : "FACTURE D'ACHAT / FOURNISSEUR"}
              </span>
              <h2 className="text-2xl font-black font-mono text-slate-900 mt-0.5">
                N° {facture.numero}
              </h2>
              <div className="text-xs text-slate-600 mt-2 space-y-0.5">
                <p>
                  <strong>Date d'émission :</strong> {facture.date}
                </p>
                <p>
                  <strong>Mode de règlement :</strong> {paymentLabel}
                </p>
              </div>
            </div>
          </div>

          {/* Client / Fournisseur Box */}
          <div className="bg-slate-50/80 rounded-2xl p-5 border border-slate-200">
            <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
              {isVente ? 'FACTURÉ AU CLIENT (DOIT) :' : 'FOURNISSEUR ÉMETTEUR :'}
            </div>
            <div className="text-base sm:text-lg font-black text-slate-900 uppercase">
              {facture.tiersNom}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 pt-3 border-t border-slate-200/80 text-xs font-mono">
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase font-sans">
                  N° Fiscal (NIF)
                </span>
                <span className="font-bold text-slate-800">{facture.tiersNIF || '—'}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase font-sans">
                  Registre Commerce (RC)
                </span>
                <span className="font-bold text-slate-800">{facture.tiersRC || '—'}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase font-sans">
                  Article Imposition (AI)
                </span>
                <span className="font-bold text-slate-800">{facture.tiersAI || '—'}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase font-sans">
                  N° Statistique (NIS)
                </span>
                <span className="font-bold text-slate-800">{facture.tiersNIS || '—'}</span>
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white text-[10px] font-black uppercase tracking-wider">
                  <th className="py-3 px-4 w-10 text-center">#</th>
                  <th className="py-3 px-3">Réf</th>
                  <th className="py-3 px-4">Désignation des Articles / Prestations</th>
                  <th className="py-3 px-3 text-center">Qté</th>
                  <th className="py-3 px-4 text-right">P.U HT (DA)</th>
                  <th className="py-3 px-3 text-center">TVA</th>
                  <th className="py-3 px-4 text-right">Montant HT (DA)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {facture.items.map((item, idx) => (
                  <tr key={item.id || idx} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-center font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-3 px-3 font-mono font-bold text-indigo-700">
                      {item.reference || '—'}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">{item.description}</td>
                    <td className="py-3 px-3 text-center font-mono font-black text-slate-800">
                      {item.quantity}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700">
                      {formatAmount(item.unitPriceHT)}
                    </td>
                    <td className="py-3 px-3 text-center font-mono text-slate-600">
                      {item.tvaRate}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-black text-slate-900">
                      {formatAmount(item.montantHT)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Financial Totals & Signatures */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start pt-2">
            <div className="md:col-span-7 space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                  Arrêté la présente facture à la somme de :
                </p>
                <p className="text-xs sm:text-sm font-black text-slate-900 uppercase">
                  {formatAmount(facture.totalTTC)} DINARS ALGÉRIENS (TTC)
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="border border-dashed border-slate-300 rounded-xl p-4 h-24 flex flex-col justify-between">
                  <span className="text-[10px] font-black uppercase text-slate-400">
                    Cachet & Signature Émetteur
                  </span>
                  <span className="text-[10px] text-slate-400 italic">Service Facturation</span>
                </div>
                <div className="border border-dashed border-slate-300 rounded-xl p-4 h-24 flex flex-col justify-between">
                  <span className="text-[10px] font-black uppercase text-slate-400">
                    Accusé de Réception Client
                  </span>
                  <span className="text-[10px] text-slate-400 italic">Date & Signature</span>
                </div>
              </div>
            </div>

            <div className="md:col-span-5 bg-slate-900 text-white rounded-2xl p-5 space-y-2.5 print:bg-slate-100 print:text-slate-900 print:border print:border-slate-900">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 print:text-slate-600 font-bold">Total Hors Taxes (HT)</span>
                <span className="font-mono font-bold">{formatAmount(facture.totalHT)} DA</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 print:text-slate-600 font-bold">Total TVA (19% / 9%)</span>
                <span className="font-mono font-bold">{formatAmount(facture.totalTVA)} DA</span>
              </div>
              {facture.timbreFiscal > 0 && (
                <div className="flex justify-between items-center text-xs text-amber-300 print:text-slate-800">
                  <span className="font-bold">Droit de Timbre Fiscal (1%)</span>
                  <span className="font-mono font-bold">
                    {formatAmount(facture.timbreFiscal)} DA
                  </span>
                </div>
              )}
              <div className="pt-3 border-t border-slate-700 print:border-slate-400 flex justify-between items-baseline">
                <span className="text-xs font-black uppercase tracking-wider text-emerald-400 print:text-slate-900">
                  NET À PAYER TTC
                </span>
                <span className="text-xl font-black font-mono text-emerald-400 print:text-slate-900">
                  {formatAmount(facture.totalTTC)} DA
                </span>
              </div>
              <div className="pt-2 flex items-center justify-end gap-1.5 text-[10px] text-slate-400 print:text-slate-600">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 print:text-slate-800" />
                <span>Pièce comptable validée SCF</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
