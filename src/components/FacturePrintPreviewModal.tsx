import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Facture, CompanyConfig, EnterpriseInfo } from '../types';
import { Printer, Edit2, X, Building2, CheckCircle2, FileText, Download, Loader2 } from 'lucide-react';
import { loadPdfModules } from '../utils/exportUtils';

type AnyCompanyConfig = CompanyConfig | EnterpriseInfo | undefined;

interface FacturePrintPreviewModalProps {
  facture: Facture | null;
  companyConfig?: AnyCompanyConfig;
  onClose: () => void;
  onEdit?: (facture: Facture) => void;
  autoPrint?: boolean;
  autoDownloadPdf?: boolean;
}

const formatCurrency = (val: number) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat('fr-DZ', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
    .format(num)
    .replace(/\u202f|\u00a0/g, ' ');
};

const UNITS_FR = [
  '',
  'un',
  'deux',
  'trois',
  'quatre',
  'cinq',
  'six',
  'sept',
  'huit',
  'neuf',
  'dix',
  'onze',
  'douze',
  'treize',
  'quatorze',
  'quinze',
  'seize',
  'dix-sept',
  'dix-huit',
  'dix-neuf',
];

const TENS_FR = [
  '',
  'dix',
  'vingt',
  'trente',
  'quarante',
  'cinquante',
  'soixante',
  'soixante',
  'quatre-vingt',
  'quatre-vingt',
];

function convertBelowHundredFR(n: number): string {
  if (n === 0) return '';
  if (n < 20) return UNITS_FR[n];

  const ten = Math.floor(n / 10);
  const unit = n % 10;

  if (ten === 7) {
    if (unit === 1) return 'soixante et onze';
    return `soixante-${UNITS_FR[10 + unit]}`;
  }

  if (ten === 8) {
    if (unit === 0) return 'quatre-vingts';
    return `quatre-vingt-${UNITS_FR[unit]}`;
  }

  if (ten === 9) {
    return `quatre-vingt-${UNITS_FR[10 + unit]}`;
  }

  if (unit === 0) return TENS_FR[ten];
  if (unit === 1) return `${TENS_FR[ten]} et un`;
  return `${TENS_FR[ten]}-${UNITS_FR[unit]}`;
}

function convertBelowThousandFR(n: number, isTrailingGroup: boolean): string {
  if (n === 0) return '';
  const hundred = Math.floor(n / 100);
  const rem = n % 100;

  let hundredPart = '';
  if (hundred === 1) {
    hundredPart = 'cent';
  } else if (hundred > 1) {
    hundredPart = `${UNITS_FR[hundred]} cent${rem === 0 && isTrailingGroup ? 's' : ''}`;
  }

  let remPart = convertBelowHundredFR(rem);
  if (!isTrailingGroup && rem === 80) {
    remPart = 'quatre-vingt';
  }

  if (hundredPart && remPart) return `${hundredPart} ${remPart}`;
  return hundredPart || remPart;
}

function convertIntegerToFrenchWords(n: number): string {
  if (n === 0) return 'zéro';
  if (n < 0) return `moins ${convertIntegerToFrenchWords(Math.abs(n))}`;

  const parts: string[] = [];

  const milliards = Math.floor(n / 1_000_000_000);
  const remAfterMilliards = n % 1_000_000_000;

  const millions = Math.floor(remAfterMilliards / 1_000_000);
  const remAfterMillions = remAfterMilliards % 1_000_000;

  const thousands = Math.floor(remAfterMillions / 1000);
  const units = remAfterMillions % 1000;

  if (milliards > 0) {
    const w = convertBelowThousandFR(milliards, true);
    parts.push(`${w} milliard${milliards > 1 ? 's' : ''}`);
  }

  if (millions > 0) {
    const w = convertBelowThousandFR(millions, true);
    parts.push(`${w} million${millions > 1 ? 's' : ''}`);
  }

  if (thousands > 0) {
    if (thousands === 1) {
      parts.push('mille');
    } else {
      const w = convertBelowThousandFR(thousands, false);
      parts.push(`${w} mille`);
    }
  }

  if (units > 0) {
    parts.push(convertBelowThousandFR(units, true));
  }

  return parts.join(' ');
}

/**
 * Converts a monetary amount into French words for Algerian Dinars (DZD) and Centimes.
 * Example: 142800 -> "CENT QUARANTE-DEUX MILLE HUIT CENTS DINARS ALGÉRIENS"
 */
export const numberToFrenchWordsDZD = (amount: number): string => {
  const cleanAmount = Math.max(0, Number(amount) || 0);
  const totalCentimes = Math.round(cleanAmount * 100);
  const dinars = Math.floor(totalCentimes / 100);
  const centimes = totalCentimes % 100;

  const dinarsWords = convertIntegerToFrenchWords(dinars);
  const dinarUnit = dinars <= 1 ? 'dinar algérien' : 'dinars algériens';

  let result = `${dinarsWords} ${dinarUnit}`;

  if (centimes > 0) {
    const centimesWords = convertIntegerToFrenchWords(centimes);
    const centimeUnit = centimes === 1 ? 'centime' : 'centimes';
    result += ` et ${centimesWords} ${centimeUnit}`;
  }

  return result.toUpperCase();
};

const extractItemFields = (item: any, idx: number) => {
  let reference = item.reference || '';
  let description = item.description || item.libelle || 'Article / Prestation';

  if (!reference && typeof description === 'string') {
    const match = description.match(/^\[([^\]]+)\]\s*(.+)$/);
    if (match) {
      reference = match[1];
      description = match[2];
    }
  }

  const quantity = Number(item.quantity ?? item.quantite ?? 1);
  const unitPrice = Number(item.unitPrice ?? item.unitPriceHT ?? item.prixUnitaire ?? 0);
  const tvaRate = Number(item.tvaRate ?? item.tva ?? 19);
  const montantHT = Number(item.montantHT ?? quantity * unitPrice);

  return {
    index: idx + 1,
    reference: reference || `ART-${String(idx + 1).padStart(2, '0')}`,
    description,
    quantity,
    unitPrice,
    tvaRate,
    montantHT,
  };
};

const getCompanyFields = (companyConfig?: AnyCompanyConfig) => {
  const cfg = (companyConfig || {}) as any;
  return {
    nom: cfg.nom || cfg.raisonSociale || 'ENTREPRISE NATIONALE / SARL ALGÉRIE',
    activite: cfg.activite || 'Production, Distribution & Services',
    adresse: cfg.adresse || 'Zone Industrielle Oued Smar, Alger',
    wilaya: cfg.wilaya || 'Alger',
    nif: cfg.nif || '001516099214567',
    rc: cfg.rc || '16/00-0992145B15',
    ai: cfg.ai || '16105432109',
    nis: cfg.nis || '199916100234512',
  };
};

const getPaymentLabel = (paymentMethod?: string) => {
  if (paymentMethod === 'CASH') return 'Espèces (Timbre Fiscal 1%)';
  if (paymentMethod === 'BANK') return 'Chèque / Virement Bancaire';
  return 'À Terme (Créance / Dette)';
};

/**
 * Prints ONLY the invoice inside an isolated hidden iframe so the background application
 * (sidebar, header, tables, modals) is never printed.
 */
export const printFactureOnly = (facture: Facture, companyConfig?: AnyCompanyConfig) => {
  const isVente = facture.type === 'VENTE';
  const company = getCompanyFields(companyConfig);
  const paymentLabel = getPaymentLabel(facture.paymentMethod);
  const rows = (facture.items || []).map((it, idx) => extractItemFields(it, idx));
  const computedHT = rows.reduce((s, r) => s + r.montantHT, 0);
  const computedTVA = rows.reduce((s, r) => s + r.montantHT * (r.tvaRate / 100), 0);
  const timbre = Number(facture.timbre ?? (facture as any).timbreFiscal ?? 0);
  const totalHT = Number(facture.totalHT) || computedHT;
  const totalTVA = Number(facture.totalTVA) || computedTVA;
  const totalTTC = Number(facture.totalTTC) || totalHT + totalTVA + timbre;
  const amountInWords = numberToFrenchWordsDZD(totalTTC);
  const bonRefLabel = isVente ? 'Réf. Bon de Sortie (BS)' : "Réf. Bon d'Entrée (BL)";

  const existingIframe = document.getElementById('isolated-facture-print-iframe');
  if (existingIframe) {
    existingIframe.remove();
  }

  const iframe = document.createElement('iframe');
  iframe.id = 'isolated-facture-print-iframe';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const htmlContent = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>Facture ${facture.numero}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 0;
      font-size: 12px;
      line-height: 1.45;
    }
    .invoice-container {
      width: 100%;
      max-width: 190mm;
      margin: 0 auto;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding-bottom: 14px;
      border-bottom: 2px solid #0f172a;
      margin-bottom: 16px;
    }
    .company-title {
      font-size: 18px;
      font-weight: 900;
      text-transform: uppercase;
      color: #0f172a;
      margin: 0 0 2px 0;
    }
    .company-sub {
      font-size: 11px;
      font-weight: 700;
      color: #475569;
      margin: 0 0 6px 0;
    }
    .company-address {
      font-size: 11px;
      color: #334155;
      margin: 0 0 6px 0;
    }
    .fiscal-grid {
      display: grid;
      grid-template-columns: repeat(2, auto);
      gap: 2px 16px;
      font-family: monospace;
      font-size: 10px;
      color: #334155;
    }
    .invoice-badge-box {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 14px;
      padding: 12px 16px;
      text-align: right;
      min-width: 230px;
    }
    .invoice-type {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: ${isVente ? '#047857' : '#4338ca'};
    }
    .invoice-num {
      font-size: 20px;
      font-weight: 900;
      font-family: monospace;
      color: #0f172a;
      margin: 4px 0 6px 0;
    }
    .invoice-meta {
      font-size: 11px;
      color: #334155;
      margin: 2px 0;
    }
    .tiers-box {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 14px;
      padding: 12px 16px;
      margin-bottom: 16px;
    }
    .tiers-label {
      font-size: 9px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #64748b;
      margin-bottom: 3px;
    }
    .tiers-name {
      font-size: 15px;
      font-weight: 900;
      text-transform: uppercase;
      color: #0f172a;
      margin-bottom: 8px;
    }
    .tiers-ids {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      padding-top: 8px;
      border-top: 1px solid #e2e8f0;
      font-family: monospace;
      font-size: 10.5px;
    }
    .tiers-id-label {
      display: block;
      font-family: sans-serif;
      font-size: 8.5px;
      font-weight: 700;
      text-transform: uppercase;
      color: #64748b;
    }
    .table-wrapper {
      border: 1px solid #cbd5e1;
      border-radius: 16px;
      overflow: hidden;
      margin-bottom: 18px;
      background: #ffffff;
    }
    table.items-table {
      width: 100%;
      border-collapse: collapse;
      margin: 0;
      border: none;
    }
    table.items-table thead tr {
      background: #ffffff;
      color: #000000;
      font-size: 9.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    table.items-table thead tr th {
      border-bottom: 1.5px solid #0f172a;
      color: #000000;
    }
    table.items-table thead tr th:first-child {
      border-top-left-radius: 15px;
    }
    table.items-table thead tr th:last-child {
      border-top-right-radius: 15px;
    }
    table.items-table th,
    table.items-table td {
      padding: 9px 10px;
      border-bottom: 1px solid #e2e8f0;
    }
    table.items-table tbody tr:nth-child(even) {
      background: #f8fafc;
    }
    table.items-table tbody tr:last-child td {
      border-bottom: none;
    }
    table.items-table tbody tr:last-child td:first-child {
      border-bottom-left-radius: 15px;
    }
    table.items-table tbody tr:last-child td:last-child {
      border-bottom-right-radius: 15px;
    }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .font-mono { font-family: monospace; }
    .font-bold { font-weight: 700; }
    .font-black { font-weight: 900; }
    .footer-grid {
      display: grid;
      grid-template-columns: 7fr 5fr;
      gap: 18px;
      align-items: start;
    }
    .amount-words-box {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 14px;
      padding: 12px 14px;
      margin-bottom: 12px;
    }
    .amount-words-label {
      font-size: 9px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #64748b;
      margin: 0 0 4px 0;
    }
    .amount-words-val {
      font-size: 11.5px;
      font-weight: 900;
      text-transform: uppercase;
      color: #0f172a;
      margin: 0;
      line-height: 1.4;
    }
    .signatures-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .sig-box {
      border: 1px dashed #94a3b8;
      border-radius: 12px;
      padding: 10px;
      height: 85px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      font-size: 9.5px;
      color: #64748b;
    }
    .sig-title {
      font-weight: 800;
      text-transform: uppercase;
    }
    .totals-box {
      background: #ffffff;
      color: #000000;
      border: 1px solid #cbd5e1;
      border-radius: 16px;
      padding: 14px 16px;
    }
    .totals-row {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      margin-bottom: 6px;
      color: #000000;
    }
    .totals-row.timbre {
      color: #000000;
    }
    .totals-net {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      padding-top: 10px;
      margin-top: 8px;
      border-top: 1.5px solid #0f172a;
      color: #000000;
      font-weight: 900;
    }
    .totals-net-label {
      font-size: 11px;
      text-transform: uppercase;
      color: #000000;
    }
    .totals-net-val {
      font-size: 17px;
      font-family: monospace;
      color: #000000;
    }
  </style>
</head>
<body>
  <div class="invoice-container">
    <div class="header">
      <div>
        <h1 class="company-title">${company.nom}</h1>
        <p class="company-sub">${company.activite}</p>
        <p class="company-address">${company.adresse} — ${company.wilaya}</p>
        <div class="fiscal-grid">
          <span><strong>NIF:</strong> ${company.nif}</span>
          <span><strong>RC:</strong> ${company.rc}</span>
          <span><strong>AI:</strong> ${company.ai}</span>
          <span><strong>NIS:</strong> ${company.nis}</span>
        </div>
      </div>
      <div class="invoice-badge-box">
        <div class="invoice-type">${isVente ? 'FACTURE DE VENTE / DOIT' : "FACTURE D'ACHAT / FOURNISSEUR"}</div>
        <div class="invoice-num">N° ${facture.numero}</div>
        <div class="invoice-meta"><strong>Date d'émission :</strong> ${facture.date}</div>
        <div class="invoice-meta"><strong>Mode de règlement :</strong> ${paymentLabel}</div>
        ${
          facture.bonMagasinNumero
            ? `<div class="invoice-meta"><strong>${bonRefLabel} :</strong> ${facture.bonMagasinNumero}</div>`
            : ''
        }
      </div>
    </div>

    <div class="tiers-box">
      <div class="tiers-label">${isVente ? 'FACTURÉ AU CLIENT (DOIT) :' : 'FOURNISSEUR ÉMETTEUR :'}</div>
      <div class="tiers-name">${facture.tiersNom}</div>
      <div class="tiers-ids">
        <div>
          <span class="tiers-id-label">N° Fiscal (NIF)</span>
          <strong>${facture.tiersNIF || '—'}</strong>
        </div>
        <div>
          <span class="tiers-id-label">Registre Commerce (RC)</span>
          <strong>${facture.tiersRC || '—'}</strong>
        </div>
        <div>
          <span class="tiers-id-label">Article Imposition (AI)</span>
          <strong>${facture.tiersAI || '—'}</strong>
        </div>
        <div>
          <span class="tiers-id-label">N° Statistique (NIS)</span>
          <strong>${facture.tiersNIS || '—'}</strong>
        </div>
      </div>
    </div>

    <div class="table-wrapper">
      <table class="items-table">
        <thead>
          <tr>
            <th class="text-center" style="width: 34px;">#</th>
            <th style="width: 85px;">Réf</th>
            <th>Désignation des Articles / Prestations</th>
            <th class="text-center" style="width: 55px;">Qté</th>
            <th class="text-right" style="width: 105px;">P.U HT (DA)</th>
            <th class="text-center" style="width: 55px;">TVA</th>
            <th class="text-right" style="width: 115px;">Montant HT (DA)</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              r => `<tr>
            <td class="text-center font-mono">${r.index}</td>
            <td class="font-mono font-bold" style="color: #4338ca;">${r.reference}</td>
            <td class="font-bold">${r.description}</td>
            <td class="text-center font-mono font-black">${r.quantity}</td>
            <td class="text-right font-mono">${formatCurrency(r.unitPrice)}</td>
            <td class="text-center font-mono">${r.tvaRate}%</td>
            <td class="text-right font-mono font-black">${formatCurrency(r.montantHT)}</td>
          </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>

    <div class="footer-grid">
      <div>
        <div class="amount-words-box">
          <p class="amount-words-label">Arrêté la présente facture à la somme de :</p>
          <p class="amount-words-val">${amountInWords}</p>
        </div>
        <div class="signatures-grid">
          <div class="sig-box">
            <span class="sig-title">Cachet & Signature Émetteur</span>
            <span>Service Facturation</span>
          </div>
          <div class="sig-box">
            <span class="sig-title">Accusé de Réception Client</span>
            <span>Date & Signature</span>
          </div>
        </div>
      </div>

      <div class="totals-box">
        <div class="totals-row">
          <span>Total Hors Taxes (HT)</span>
          <span class="font-mono font-bold">${formatCurrency(totalHT)} DA</span>
        </div>
        <div class="totals-row">
          <span>Total TVA (19% / 9%)</span>
          <span class="font-mono font-bold">${formatCurrency(totalTVA)} DA</span>
        </div>
        ${
          timbre > 0
            ? `<div class="totals-row timbre">
          <span>Droit de Timbre Fiscal (1%)</span>
          <span class="font-mono font-bold">${formatCurrency(timbre)} DA</span>
        </div>`
            : ''
        }
        <div class="totals-net">
          <span class="totals-net-label">NET À PAYER TTC</span>
          <span class="totals-net-val">${formatCurrency(totalTTC)} DA</span>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

  const iframeDoc = iframe.contentWindow?.document || iframe.contentDocument;
  if (iframeDoc) {
    iframeDoc.open();
    iframeDoc.write(htmlContent);
    iframeDoc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    }, 180);
  }
};

/**
 * Generates and downloads a standalone A4 PDF for the given invoice using jsPDF + jspdf-autotable.
 */
export const downloadFactureAsPDF = async (
  facture: Facture,
  companyConfig?: AnyCompanyConfig
): Promise<void> => {
  const { jsPDF, autoTable } = await loadPdfModules();
  const isVente = facture.type === 'VENTE';
  const company = getCompanyFields(companyConfig);
  const paymentLabel = getPaymentLabel(facture.paymentMethod);
  const rows = (facture.items || []).map((it, idx) => extractItemFields(it, idx));
  const computedHT = rows.reduce((s, r) => s + r.montantHT, 0);
  const computedTVA = rows.reduce((s, r) => s + r.montantHT * (r.tvaRate / 100), 0);
  const timbre = Number(facture.timbre ?? (facture as any).timbreFiscal ?? 0);
  const totalHT = Number(facture.totalHT) || computedHT;
  const totalTVA = Number(facture.totalTVA) || computedTVA;
  const totalTTC = Number(facture.totalTTC) || totalHT + totalTVA + timbre;
  const amountInWords = numberToFrenchWordsDZD(totalTTC);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const accentColor: [number, number, number] = isVente ? [5, 150, 105] : [67, 56, 202];

  doc.setProperties({
    title: `Facture ${facture.numero}`,
    subject: `${isVente ? 'Facture de Vente' : "Facture d'Achat"} - ${facture.tiersNom}`,
    creator: company.nom,
  });

  // Company Emitter Info (Left)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(company.nom.toUpperCase(), 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(company.activite, 14, 20);
  doc.text(`${company.adresse} — ${company.wilaya}`, 14, 24.5);

  doc.setFont('courier', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(`NIF: ${company.nif}   |   RC: ${company.rc}`, 14, 30);
  doc.text(`AI:  ${company.ai}   |   NIS: ${company.nis}`, 14, 34);

  // Invoice Badge Box (Right)
  const boxX = pageWidth - 86;
  const boxHeight = facture.bonMagasinNumero ? 29 : 26;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(boxX, 9, 72, boxHeight, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.text(
    isVente ? 'FACTURE DE VENTE / DOIT' : "FACTURE D'ACHAT / FOURNISSEUR",
    pageWidth - 17,
    14.5,
    { align: 'right' }
  );

  doc.setFont('courier', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(`N° ${facture.numero}`, pageWidth - 17, 20.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(`Date d'émission : ${facture.date}`, pageWidth - 17, 25.5, { align: 'right' });
  doc.text(`Règlement : ${paymentLabel}`, pageWidth - 17, 29.8, { align: 'right' });
  if (facture.bonMagasinNumero) {
    doc.setFont('courier', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `${isVente ? 'Réf. BS' : 'Réf. BL'} : ${facture.bonMagasinNumero}`,
      pageWidth - 17,
      34.2,
      { align: 'right' }
    );
  }

  // Separator line
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(14, 40, pageWidth - 14, 40);

  // Client / Fournisseur Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.roundedRect(14, 43, pageWidth - 28, 24, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    isVente ? 'FACTURÉ AU CLIENT (DOIT) :' : 'FOURNISSEUR ÉMETTEUR :',
    18,
    48.5
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text((facture.tiersNom || 'CLIENT / FOURNISSEUR').toUpperCase(), 18, 54.5);

  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  const colW = (pageWidth - 36) / 4;
  doc.text(`NIF: ${facture.tiersNIF || '—'}`, 18, 62);
  doc.text(`RC: ${facture.tiersRC || '—'}`, 18 + colW, 62);
  doc.text(`AI: ${facture.tiersAI || '—'}`, 18 + colW * 2, 62);
  doc.text(`NIS: ${facture.tiersNIS || '—'}`, 18 + colW * 3, 62);

  // Line Items Table with Rounded Corners (matching the preview)
  const tableStartY = 72;
  const tableX = 14;
  const tableW = pageWidth - 28;
  const tableRadius = 3.2;

  const tableColumns = [
    '#',
    'Réf',
    'Désignation des Articles / Prestations',
    'Qté',
    'P.U HT (DA)',
    'TVA',
    'Montant HT (DA)',
  ];

  const tableBody = rows.map(r => [
    String(r.index),
    r.reference,
    r.description,
    String(r.quantity),
    formatCurrency(r.unitPrice),
    `${r.tvaRate}%`,
    formatCurrency(r.montantHT),
  ]);

  autoTable(doc, {
    startY: tableStartY,
    head: [tableColumns],
    body: tableBody,
    theme: 'plain',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 3,
      textColor: [15, 23, 42],
      lineWidth: 0,
    },
    headStyles: {
      fillColor: false,
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      fontSize: 8,
      lineWidth: 0,
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10, textColor: [71, 85, 105] },
      1: { cellWidth: 24, fontStyle: 'bold', textColor: [67, 56, 202] },
      2: { cellWidth: 'auto', fontStyle: 'bold' },
      3: { halign: 'center', cellWidth: 15, fontStyle: 'bold' },
      4: { halign: 'right', cellWidth: 28 },
      5: { halign: 'center', cellWidth: 15 },
      6: { halign: 'right', cellWidth: 32, fontStyle: 'bold' },
    },
    margin: { left: tableX, right: tableX },
    willDrawCell: (data: any) => {
      // Draw top-rounded white header bar with bottom border line once per header row
      if (data.section === 'head' && data.column.index === 0) {
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(tableX, data.cell.y, tableW, data.cell.height, tableRadius, tableRadius, 'F');
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.35);
        doc.line(
          tableX,
          data.cell.y + data.cell.height,
          tableX + tableW,
          data.cell.y + data.cell.height
        );
      }

      // Draw alternating row background & row divider lines
      if (data.section === 'body' && data.column.index === 0) {
        const isLastRow = data.row.index === tableBody.length - 1;
        const isAlternating = data.row.index % 2 === 1;

        if (isAlternating) {
          doc.setFillColor(248, 250, 252);
          if (isLastRow) {
            doc.roundedRect(
              tableX,
              data.cell.y,
              tableW,
              data.cell.height,
              tableRadius,
              tableRadius,
              'F'
            );
            doc.rect(tableX, data.cell.y, tableW, tableRadius, 'F');
          } else {
            doc.rect(tableX, data.cell.y, tableW, data.cell.height, 'F');
          }
        }

        if (!isLastRow) {
          doc.setDrawColor(226, 232, 240);
          doc.setLineWidth(0.2);
          doc.line(
            tableX,
            data.cell.y + data.cell.height,
            tableX + tableW,
            data.cell.y + data.cell.height
          );
        }
      }
    },
  });

  const finalY = (doc as any).lastAutoTable?.finalY || 130;

  // Draw outer rounded border around the products table
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(tableX, tableStartY, tableW, finalY - tableStartY, tableRadius, tableRadius, 'D');

  const summaryY = Math.min(finalY + 8, 225);

  // Left: Arrêté la présente facture Box (with Net à Payer in French words)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  const wrappedWords: string[] = doc.splitTextToSize(amountInWords, 94);
  const wordsBoxHeight = Math.max(18, 10 + wrappedWords.length * 4.2);

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.roundedRect(14, summaryY, 102, wordsBoxHeight, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('ARRÊTÉ LA PRÉSENTE FACTURE À LA SOMME DE :', 18, summaryY + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(wrappedWords, 18, summaryY + 11.5);

  // Signature Boxes on Left
  const sigY = summaryY + wordsBoxHeight + 4;
  doc.setDrawColor(148, 163, 184);
  doc.roundedRect(14, sigY, 49, 24, 2.5, 2.5, 'D');
  doc.roundedRect(67, sigY, 49, 24, 2.5, 2.5, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('CACHET & SIGNATURE ÉMETTEUR', 17, sigY + 5.5);
  doc.text('ACCUSÉ DE RÉCEPTION CLIENT', 70, sigY + 5.5);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7);
  doc.text('Service Facturation', 17, sigY + 20);
  doc.text('Date & Signature', 70, sigY + 20);

  // Right: Financial Totals Box (White background, black text)
  const totalsX = 122;
  const totalsW = pageWidth - 14 - totalsX;
  const totalsH = timbre > 0 ? 38 : 32;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(totalsX, summaryY, totalsW, totalsH, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(0, 0, 0);
  doc.text('Total Hors Taxes (HT)', totalsX + 5, summaryY + 8);
  doc.setFont('courier', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text(`${formatCurrency(totalHT)} DA`, totalsX + totalsW - 5, summaryY + 8, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text('Total TVA (19% / 9%)', totalsX + 5, summaryY + 15);
  doc.setFont('courier', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text(`${formatCurrency(totalTVA)} DA`, totalsX + totalsW - 5, summaryY + 15, { align: 'right' });

  let netLineY = summaryY + 21;
  if (timbre > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('Timbre Fiscal (1%)', totalsX + 5, summaryY + 22);
    doc.setFont('courier', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text(`${formatCurrency(timbre)} DA`, totalsX + totalsW - 5, summaryY + 22, { align: 'right' });
    netLineY = summaryY + 27;
  }

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.35);
  doc.line(totalsX + 5, netLineY - 3, totalsX + totalsW - 5, netLineY - 3);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(0, 0, 0);
  doc.text('NET À PAYER TTC', totalsX + 5, netLineY + 4);

  doc.setFont('courier', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(0, 0, 0);
  doc.text(`${formatCurrency(totalTTC)} DA`, totalsX + totalsW - 5, netLineY + 4, { align: 'right' });

  // Footer
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Facture N° ${facture.numero} — Conforme aux normes fiscales algériennes (SCF / DGI)`,
    pageWidth / 2,
    pageHeight - 8,
    { align: 'center' }
  );

  const safeNum = (facture.numero || 'Facture').replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Facture_${safeNum}.pdf`);
};

export const FacturePrintPreviewModal: React.FC<FacturePrintPreviewModalProps> = ({
  facture,
  companyConfig,
  onClose,
  onEdit,
  autoPrint = false,
  autoDownloadPdf = false,
}) => {
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  useEffect(() => {
    if (facture && autoPrint) {
      const timer = setTimeout(() => {
        printFactureOnly(facture, companyConfig);
      }, 220);
      return () => clearTimeout(timer);
    }
  }, [facture, autoPrint, companyConfig]);

  useEffect(() => {
    if (facture && autoDownloadPdf) {
      const timer = setTimeout(async () => {
        setIsDownloadingPdf(true);
        try {
          await downloadFactureAsPDF(facture, companyConfig);
        } finally {
          setIsDownloadingPdf(false);
        }
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [facture, autoDownloadPdf, companyConfig]);

  if (!facture) return null;

  const isVente = facture.type === 'VENTE';
  const company = getCompanyFields(companyConfig);
  const paymentLabel = getPaymentLabel(facture.paymentMethod);
  const rows = (facture.items || []).map((it, idx) => extractItemFields(it, idx));
  const computedHT = rows.reduce((s, r) => s + r.montantHT, 0);
  const computedTVA = rows.reduce((s, r) => s + r.montantHT * (r.tvaRate / 100), 0);
  const timbre = Number(facture.timbre ?? (facture as any).timbreFiscal ?? 0);
  const totalHT = Number(facture.totalHT) || computedHT;
  const totalTVA = Number(facture.totalTVA) || computedTVA;
  const totalTTC = Number(facture.totalTTC) || totalHT + totalTVA + timbre;

  const handleDownloadPDF = async () => {
    setIsDownloadingPdf(true);
    try {
      await downloadFactureAsPDF(facture, companyConfig);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-[9999] flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      {/* Ensure that even native Ctrl+P only prints the invoice sheet */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-facture-sheet,
          #printable-facture-sheet * {
            visibility: visible !important;
          }
          #printable-facture-sheet {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 12mm !important;
            background: #ffffff !important;
            box-shadow: none !important;
            border: none !important;
            z-index: 999999 !important;
          }
        }
      `}</style>

      <div
        className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[94vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Action Bar (Hidden when printing) */}
        <div className="p-4 sm:px-6 bg-white text-slate-900 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 print:hidden shrink-0">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center font-black border ${
                isVente
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200'
              }`}
            >
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black tracking-tight text-slate-900">
                  Aperçu Officiel · {isVente ? 'Facture de Vente' : "Facture d'Achat"} — {facture.numero}
                </h3>
                <span
                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                    facture.status === 'PAID' || facture.isAccounted
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {facture.status === 'PAID' || facture.isAccounted
                    ? isVente
                      ? 'Validée / Comptabilisée'
                      : 'Réglée / Comptabilisée'
                    : 'Brouillon / En attente'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Impression isolée de la facture uniquement & export PDF direct (Normes SCF / DGI)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(facture);
                }}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" /> Éditer
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={isDownloadingPdf}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
              title="Télécharger la facture en fichier PDF"
            >
              {isDownloadingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>Télécharger PDF</span>
            </button>
            <button
              type="button"
              onClick={() => printFactureOnly(facture, companyConfig)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
              title="Imprimer uniquement cette facture"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimer la Facture</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              title="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div
          id="printable-facture-sheet"
          className="p-6 sm:p-10 overflow-y-auto space-y-6 bg-white text-slate-900"
        >
          {/* Header: Emitter vs Invoice Info */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pb-6 border-b-2 border-slate-900">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white text-slate-900 border border-slate-300 flex items-center justify-center font-black text-sm">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-lg sm:text-xl font-black uppercase tracking-tight text-slate-900">
                    {company.nom}
                  </h1>
                  <p className="text-xs font-bold text-slate-500">{company.activite}</p>
                </div>
              </div>
              <p className="text-xs text-slate-600">
                {company.adresse} — {company.wilaya}
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[10px] font-mono text-slate-600 pt-1">
                <span>
                  <strong>NIF:</strong> {company.nif}
                </span>
                <span>
                  <strong>RC:</strong> {company.rc}
                </span>
                <span>
                  <strong>AI:</strong> {company.ai}
                </span>
                <span>
                  <strong>NIS:</strong> {company.nis}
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
                {facture.bonMagasinNumero && (
                  <p className="font-mono font-bold text-emerald-800 pt-0.5">
                    <strong>{isVente ? 'Réf. Bon de Sortie (BS)' : "Réf. Bon d'Entrée (BL)"} :</strong>{' '}
                    {facture.bonMagasinNumero}
                  </p>
                )}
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
          <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white text-black border-b-2 border-slate-900 text-[10px] font-black uppercase tracking-wider">
                  <th className="py-3 px-4 w-10 text-center rounded-tl-2xl">#</th>
                  <th className="py-3 px-3">Réf</th>
                  <th className="py-3 px-4">Désignation des Articles / Prestations</th>
                  <th className="py-3 px-3 text-center">Qté</th>
                  <th className="py-3 px-4 text-right">P.U HT (DA)</th>
                  <th className="py-3 px-3 text-center">TVA</th>
                  <th className="py-3 px-4 text-right rounded-tr-2xl">Montant HT (DA)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {rows.map((r, rowIdx) => {
                  const isLast = rowIdx === rows.length - 1;
                  return (
                    <tr
                      key={r.index}
                      className={`${rowIdx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'} hover:bg-slate-100/60 transition-colors`}
                    >
                      <td
                        className={`py-3 px-4 text-center font-mono text-slate-400 ${
                          isLast ? 'rounded-bl-2xl' : ''
                        }`}
                      >
                        {r.index}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-indigo-700">{r.reference}</td>
                      <td className="py-3 px-4 font-bold text-slate-900">{r.description}</td>
                      <td className="py-3 px-3 text-center font-mono font-black text-slate-800">
                        {r.quantity}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-700">
                        {formatCurrency(r.unitPrice)}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-slate-600">
                        {r.tvaRate}%
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono font-black text-slate-900 ${
                          isLast ? 'rounded-br-2xl' : ''
                        }`}
                      >
                        {formatCurrency(r.montantHT)}
                      </td>
                    </tr>
                  );
                })}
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
                <p className="text-xs sm:text-sm font-black text-slate-900 uppercase leading-relaxed">
                  {numberToFrenchWordsDZD(totalTTC)}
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

            <div className="md:col-span-5 bg-white text-black border border-slate-300 rounded-2xl p-5 space-y-2.5">
              <div className="flex justify-between items-center text-xs text-black">
                <span className="font-bold text-black">Total Hors Taxes (HT)</span>
                <span className="font-mono font-bold text-black">{formatCurrency(totalHT)} DA</span>
              </div>
              <div className="flex justify-between items-center text-xs text-black">
                <span className="font-bold text-black">Total TVA (19% / 9%)</span>
                <span className="font-mono font-bold text-black">{formatCurrency(totalTVA)} DA</span>
              </div>
              {timbre > 0 && (
                <div className="flex justify-between items-center text-xs text-black">
                  <span className="font-bold text-black">Droit de Timbre Fiscal (1%)</span>
                  <span className="font-mono font-bold text-black">{formatCurrency(timbre)} DA</span>
                </div>
              )}
              <div className="pt-3 border-t-2 border-slate-900 flex justify-between items-baseline text-black">
                <span className="text-xs font-black uppercase tracking-wider text-black">
                  NET À PAYER TTC
                </span>
                <span className="text-xl font-black font-mono text-black">
                  {formatCurrency(totalTTC)} DA
                </span>
              </div>
              <div className="pt-2 flex items-center justify-end gap-1.5 text-[10px] text-black">
                <CheckCircle2 className="w-3.5 h-3.5 text-black" />
                <span className="font-medium text-black">Pièce comptable validée SCF</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
