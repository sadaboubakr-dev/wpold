import React, { useState, useRef } from 'react';
import { Sparkles, Upload, CheckCircle2, AlertCircle, FileText } from 'lucide-react';
import { FactureItem } from '../types';
import { parseJsonSafe } from '../utils/apiUtils';

export interface ScannedInvoiceData {
  numero?: string;
  date?: string;
  tiersNom?: string;
  tiersNIF?: string;
  tiersNIS?: string;
  tiersRC?: string;
  tiersAI?: string;
  paymentMethod?: 'CASH' | 'BANK' | 'CREDIT';
  categorieAchat?: string;
  items?: FactureItem[];
}

interface AiInvoiceScannerBoxProps {
  mode: 'VENTE' | 'ACHAT';
  onScanResult: (data: ScannedInvoiceData) => void;
  fileInputRef?: React.RefObject<HTMLInputElement | null>;
}

export const AiInvoiceScannerBox: React.FC<AiInvoiceScannerBoxProps> = ({
  mode,
  onScanResult,
  fileInputRef: externalFileInputRef,
}) => {
  const internalFileInputRef = useRef<HTMLInputElement | null>(null);
  const inputRef = externalFileInputRef || internalFileInputRef;

  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [scanSuccess, setScanSuccess] = useState('');

  const isVente = mode === 'VENTE';

  const triggerMockScan = () => {
    setIsScanning(true);
    setScanError('');
    setScanSuccess('');

    setTimeout(() => {
      if (isVente) {
        onScanResult({
          numero: `FV-${new Date().getFullYear()}-089`,
          date: new Date().toISOString().slice(0, 10),
          tiersNom: 'SARL AL-DJAZAIR EQUIPEMENT & DISTRIBUTION',
          tiersNIF: '001516091000234',
          tiersNIS: '198816110009988',
          tiersRC: '16/00-1234567B15',
          tiersAI: '16010023445',
          paymentMethod: 'CREDIT',
          items: [
            {
              id: `it-scan-${Date.now()}-0`,
              description: '[INF-001] Station de Travail Dell Precision Pro i7 32Go',
              quantity: 2,
              unitPrice: 185000,
              tvaRate: 19,
            },
            {
              id: `it-scan-${Date.now()}-1`,
              description: '[SRV-004] Licence & Déploiement Réseau Entreprise',
              quantity: 1,
              unitPrice: 65000,
              tvaRate: 19,
            },
          ],
        });
        setScanSuccess(
          "Simulation IA réussie ! Les informations de la facture de vente (Client, NIF/RC/AI et lignes d'articles) ont été pré-remplies automatiquement."
        );
      } else {
        onScanResult({
          numero: `FA-${new Date().getFullYear()}-142`,
          date: new Date().toISOString().slice(0, 10),
          tiersNom: 'SPA CONDOR ELECTRONICS ALGÉRIE',
          tiersNIF: '099934010234512',
          tiersNIS: '000234019004511',
          tiersRC: '34/00-0891234B02',
          tiersAI: '34010089123',
          paymentMethod: 'BANK',
          categorieAchat: '380',
          items: [
            {
              id: `fa-scan-${Date.now()}-0`,
              description: '[MAT-101] Lot Ordinateurs Portables Pro 15.6"',
              quantity: 5,
              unitPrice: 112000,
              tvaRate: 19,
              categorieAchat: '380',
              compteAchat: '380',
            },
            {
              id: `fa-scan-${Date.now()}-1`,
              description: '[MAT-108] Imprimantes Laser Multifonctions Réseau',
              quantity: 2,
              unitPrice: 48500,
              tvaRate: 19,
              categorieAchat: '380',
              compteAchat: '380',
            },
          ],
        });
        setScanSuccess(
          "Simulation IA réussie ! Les informations de la facture d'achat fournisseur (NIF/RC/AI, compte SCF 380 et articles) ont été pré-remplies automatiquement."
        );
      }
      setIsScanning(false);
    }, 650);
  };

  const handleFileScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsScanning(true);
    setScanError('');
    setScanSuccess('');

    try {
      const formData = new FormData();

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const isImage = file.type.startsWith('image/');
        const isPdf = file.type === 'application/pdf';

        if (!isImage && !isPdf) {
          setScanError(`Le fichier "${file.name}" n'est ni une image ni un document PDF valide.`);
          setIsScanning(false);
          return;
        }

        let fileToSend: File | Blob = file;

        if (isImage) {
          const bitmap = await createImageBitmap(file);
          const canvas = document.createElement('canvas');
          let width = bitmap.width;
          let height = bitmap.height;
          const maxDim = 1200;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(bitmap, 0, 0, width, height);
            const blob = await new Promise<Blob | null>(resolve =>
              canvas.toBlob(resolve, 'image/jpeg', 0.82)
            );
            if (blob) {
              fileToSend = blob;
            }
          }
        }
        formData.append('files', fileToSend, file.name);
      }

      const token = localStorage.getItem('token');
      const response = await fetch('/api/factures/scan', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });

      const resData = await parseJsonSafe<any>(response);
      if (!response.ok || !resData || !resData.success) {
        throw new Error(
          resData?.error || "Une erreur est survenue lors de l'analyse IA de la facture."
        );
      }

      const data = resData.data || {};
      const methodRaw = (data.paymentMethod || '').toUpperCase();
      const parsedMethod: 'CASH' | 'BANK' | 'CREDIT' | undefined =
        methodRaw === 'CASH' || methodRaw === 'BANK' || methodRaw === 'CREDIT'
          ? (methodRaw as 'CASH' | 'BANK' | 'CREDIT')
          : undefined;

      const parsedItems: FactureItem[] | undefined =
        Array.isArray(data.items) && data.items.length > 0
          ? data.items.map((it: any, index: number) => ({
              id: `it-scan-${Date.now()}-${index}`,
              description: it.description || 'Article scanné',
              quantity: typeof it.quantity === 'number' && it.quantity > 0 ? it.quantity : 1,
              unitPrice: typeof it.unitPrice === 'number' && it.unitPrice >= 0 ? it.unitPrice : 0,
              tvaRate: [0, 9, 19].includes(Number(it.tvaRate)) ? Number(it.tvaRate) : 19,
              categorieAchat: mode === 'ACHAT' ? '380' : undefined,
              compteAchat: mode === 'ACHAT' ? '380' : undefined,
            }))
          : undefined;

      onScanResult({
        numero: data.numero || undefined,
        date: data.date || undefined,
        tiersNom: data.tiersNom || undefined,
        tiersNIF: data.tiersNIF || undefined,
        tiersNIS: data.tiersNIS || undefined,
        tiersRC: data.tiersRC || undefined,
        tiersAI: data.tiersAI || undefined,
        paymentMethod: parsedMethod,
        items: parsedItems,
      });

      setScanSuccess(
        'Analyse IA terminée avec succès ! Les informations fiscales et les lignes de la facture ont été extraites.'
      );
    } catch (err: any) {
      console.error('AI Scan error:', err);
      setScanError(
        err.message || "Erreur lors de l'analyse par l'IA. Vous pouvez aussi tester la simulation IA."
      );
    } finally {
      setIsScanning(false);
      if (e.target) {
        e.target.value = '';
      }
    }
  };

  return (
    <div className="bg-white rounded-2xl border-2 border-indigo-500/25 p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900">
                Scan Intelligent par IA — Facture {isVente ? 'de Vente' : "d'Achat"}
              </h4>
              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                GEMINI OCR
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Importez une image (JPG, PNG) ou un PDF de votre facture pour extraire automatiquement le tiers (NIF, RC, AI), la date et les articles.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isScanning && (
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 px-3 py-1.5 bg-indigo-50 rounded-xl border border-indigo-200">
              <span className="inline-block animate-spin rounded-full h-3.5 w-3.5 border-2 border-indigo-600 border-t-transparent" />
              <span>Extraction IA en cours...</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={isScanning}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-colors shadow-xs cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Importer Image / PDF</span>
          </button>
          <button
            type="button"
            onClick={triggerMockScan}
            disabled={isScanning}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            title="Pré-remplir avec un exemple de facture algérienne conforme SCF"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Simulation Démo IA</span>
          </button>
        </div>
      </div>

      {/* Drag & Drop Zone */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div
          onClick={() => !isScanning && inputRef.current?.click()}
          className="lg:col-span-7 relative border-2 border-dashed border-slate-300 hover:border-indigo-500 bg-slate-50/70 hover:bg-indigo-50/30 rounded-xl p-4 text-center cursor-pointer transition-all group"
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*,application/pdf"
            multiple
            onChange={handleFileScan}
            disabled={isScanning}
            className="hidden"
          />
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-500 group-hover:text-indigo-600 group-hover:border-indigo-300 transition-colors shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold text-slate-800 group-hover:text-indigo-700">
                Cliquez ici ou glissez-déposez votre facture ({isVente ? 'Vente' : 'Achat Fournisseur'})
              </p>
              <p className="text-[11px] text-slate-500">
                Formats supportés : PDF, JPG, PNG (plusieurs pages possibles)
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-2 gap-2 text-[11px]">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <span className="font-bold text-slate-800 block">1. En-tête & Tiers</span>
            <span className="text-slate-500">N° Facture, Date, Nom, NIF, RC, AI</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <span className="font-bold text-slate-800 block">2. Lignes & TVA</span>
            <span className="text-slate-500">Articles, Qté, P.U HT, TVA (19%/9%)</span>
          </div>
        </div>
      </div>

      {scanError && (
        <div className="p-3 bg-red-50 text-red-800 rounded-xl text-xs border border-red-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{scanError}</span>
          </div>
          <button
            type="button"
            onClick={triggerMockScan}
            className="px-2.5 py-1 bg-white hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-[11px] font-bold cursor-pointer"
          >
            Utiliser la simulation IA
          </button>
        </div>
      )}

      {scanSuccess && (
        <div className="p-3 bg-emerald-50 text-emerald-900 rounded-xl text-xs border border-emerald-200 flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{scanSuccess}</span>
        </div>
      )}
    </div>
  );
};
