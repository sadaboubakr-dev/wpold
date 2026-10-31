import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { BonMagasin, CompanyConfig, EnterpriseInfo } from '../types';
import { Printer, X, Download, Loader2, Truck, Package, Building2, CheckCircle2 } from 'lucide-react';
import { loadPdfModules } from '../utils/exportUtils';
import { numberToFrenchWordsDZD } from './FacturePrintPreviewModal';

type AnyCompanyConfig = CompanyConfig | EnterpriseInfo | undefined;

interface BonMagasinPrintPreviewModalProps {
  bon: BonMagasin;
  commandeNumero?: string;
  companyConfig?: AnyCompanyConfig;
  autoPrint?: boolean;
  onClose: () => void;
  onNavigateToMagasin?: () => void;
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

const getCompanyFields = (companyConfig?: AnyCompanyConfig) => {
  const cfg = (companyConfig || {}) as any;
  return {
    nom: cfg.nom || cfg.raisonSociale || 'SARL EL-BAHDJA IMPORT-EXPORT',
    activite: cfg.activite || 'Production, Distribution & Services',
    adresse: cfg.adresse || '12 Rue Didouche Mourad, Alger Centre, Algérie',
    wilaya: cfg.wilaya || 'Alger',
    nif: cfg.nif || '001516091000234',
    rc: cfg.rc || '16/00-1234567B15',
    ai: cfg.ai || cfg.articleImposition || '16010023445',
    nis: cfg.nis || '198816110009988',
  };
};

const extractBonItemFields = (item: any, idx: number, isSortie: boolean) => {
  let reference = item.reference || '';
  let description = item.description || item.libelle || 'Article / Marchandise';

  if (!reference && typeof description === 'string') {
    const match = description.match(/^\[([^\]]+)\]\s*(.+)$/);
    if (match) {
      reference = match[1];
      description = match[2];
    }
  }

  const quantity = Number(item.quantity ?? item.quantite ?? 1);
  const unitPrice = Number(item.unitPrice ?? item.prixUnitaire ?? 0);
  const montantHT = quantity * unitPrice;
  const compteStock = item.compteStock || '30';
  const compteContrepartie = item.compteContrepartie || (isSortie ? '600' : '380');

  return {
    index: idx + 1,
    reference: reference || `ART-${String(idx + 1).padStart(2, '0')}`,
    description,
    compteSCF: `${compteStock} / ${compteContrepartie}`,
    quantity,
    unitPrice,
    montantHT,
  };
};

const getBonLabels = (bon: BonMagasin) => {
  const isSortie = bon.type === 'BS_VENTE' || bon.type === 'SORTIE_INTERNE';
  const isEntreeAchat = bon.type === 'BL_ACHAT';

  const docTitle =
    bon.type === 'BS_VENTE'
      ? 'BON DE SORTIE / LIVRAISON (BS)'
      : bon.type === 'BL_ACHAT'
        ? "BON D'ENTRÉE / RÉCEPTION MAGASIN (BL)"
        : bon.type === 'ENTREE_INTERNE'
          ? "BON D'ENTRÉE INTERNE MAGASIN"
          : 'BON DE SORTIE INTERNE MAGASIN';

  const previewShortTitle =
    bon.type === 'BS_VENTE'
      ? 'Bon de Sortie / Livraison (BS)'
      : bon.type === 'BL_ACHAT'
        ? "Bon d'Entrée / Réception (BL)"
        : bon.type === 'ENTREE_INTERNE'
          ? "Bon d'Entrée Interne"
          : 'Bon de Sortie Interne';

  const tiersLabel = isSortie
    ? 'CLIENT / DESTINATAIRE :'
    : 'FOURNISSEUR / EXPÉDITEUR :';

  const qtyColHeader = isSortie ? 'Qté Sortie' : 'Qté Entrée';
  const qtyTotalLabel = isSortie ? 'Quantité Totale Sortie / Livrée' : 'Quantité Totale Entrée / Reçue';
  const arreteLabel = isSortie
    ? 'Arrêté le présent Bon de Sortie à la somme hors taxes de :'
    : "Arrêté le présent Bon d'Entrée / Réception à la somme hors taxes de :";
  const unitsStockLabel = isSortie
    ? "Nombre total d'unités sorties du stock :"
    : "Nombre total d'unités entrées en stock :";

  const sig1Title = isSortie
    ? 'Visa Magasinier (Sortie Stock)'
    : isEntreeAchat
      ? 'Fournisseur / Expéditeur'
      : 'Service Émetteur';
  const sig1Sub = isSortie
    ? 'Date & Signature Magasinier'
    : 'Cachet & Signature Expéditeur';

  const sig2Title = 'Transporteur / Livreur';
  const sig2Sub = 'Nom, Matricule & Signature';

  const sig3Title = isSortie
    ? 'Accusé de Réception Client'
    : 'Visa Magasinier (Entrée Stock)';
  const sig3Sub = isSortie
    ? 'Cachet, Date & Signature Client'
    : 'Contrôle Qualité/Qté & Signature';

  return {
    isSortie,
    docTitle,
    previewShortTitle,
    tiersLabel,
    qtyColHeader,
    qtyTotalLabel,
    arreteLabel,
    unitsStockLabel,
    sig1Title,
    sig1Sub,
    sig2Title,
    sig2Sub,
    sig3Title,
    sig3Sub,
  };
};

/**
 * Prints ONLY the Bon de Sortie / Bon d'Entrée inside an isolated hidden iframe
 * so the background application is never printed.
 */
export const printBonMagasinOnly = (
  bon: BonMagasin,
  companyConfig?: AnyCompanyConfig,
  commandeNumero?: string
) => {
  const company = getCompanyFields(companyConfig);
  const labels = getBonLabels(bon);
  const rows = (bon.items || []).map((it, idx) => extractBonItemFields(it, idx, labels.isSortie));
  const totalHT =
    Number(bon.totalHT) || rows.reduce((s, r) => s + r.montantHT, 0);
  const totalQuantite =
    Number(bon.totalQuantite) || rows.reduce((s, r) => s + r.quantity, 0);
  const amountInWords = numberToFrenchWordsDZD(totalHT);

  const existingIframe = document.getElementById('isolated-bon-magasin-print-iframe');
  if (existingIframe) {
    existingIframe.remove();
  }

  const iframe = document.createElement('iframe');
  iframe.id = 'isolated-bon-magasin-print-iframe';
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
  <title>${labels.previewShortTitle} ${bon.numero}</title>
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
    .bon-container {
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
    .bon-badge-box {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 14px;
      padding: 12px 16px;
      text-align: right;
      min-width: 245px;
    }
    .bon-type {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: ${labels.isSortie ? '#047857' : '#4338ca'};
    }
    .bon-num {
      font-size: 20px;
      font-weight: 900;
      font-family: monospace;
      color: #0f172a;
      margin: 4px 0 6px 0;
    }
    .bon-meta {
      font-size: 11px;
      color: #334155;
      margin: 2px 0;
    }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 16px;
    }
    .info-box {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 14px;
      padding: 12px 14px;
    }
    .info-label {
      font-size: 9px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #64748b;
      margin-bottom: 3px;
    }
    .info-title {
      font-size: 14px;
      font-weight: 900;
      text-transform: uppercase;
      color: #0f172a;
      margin-bottom: 6px;
    }
    .info-subgrid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px 10px;
      padding-top: 6px;
      border-top: 1px solid #e2e8f0;
      font-family: monospace;
      font-size: 10px;
      color: #334155;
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
      margin-bottom: 16px;
    }
    .amount-words-box {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 14px;
      padding: 12px 14px;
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
      margin: 0 0 6px 0;
      line-height: 1.4;
    }
    .amount-words-sub {
      font-size: 10px;
      color: #475569;
      margin: 0;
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
      font-size: 16px;
      font-family: monospace;
      color: #000000;
    }
    .signatures-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      padding-top: 8px;
    }
    .sig-box {
      border: 1px dashed #94a3b8;
      border-radius: 12px;
      padding: 10px;
      height: 82px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      font-size: 9.5px;
      color: #64748b;
    }
    .sig-title {
      font-weight: 800;
      text-transform: uppercase;
      color: #0f172a;
    }
  </style>
</head>
<body>
  <div class="bon-container">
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
      <div class="bon-badge-box">
        <div class="bon-type">${labels.docTitle}</div>
        <div class="bon-num">N° ${bon.numero}</div>
        <div class="bon-meta"><strong>Date du mouvement :</strong> ${bon.date}</div>
        <div class="bon-meta"><strong>Dépôt / Magasin :</strong> ${bon.depotNom || 'Magasin Central Alger'}</div>
        ${commandeNumero ? `<div class="bon-meta"><strong>Réf. Commande :</strong> ${commandeNumero}</div>` : ''}
        ${bon.factureNumero ? `<div class="bon-meta"><strong>Réf. Facture liée :</strong> ${bon.factureNumero}</div>` : ''}
      </div>
    </div>

    <div class="info-grid">
      <div class="info-box">
        <div class="info-label">${labels.tiersLabel}</div>
        <div class="info-title">${bon.tiersNom || 'Tiers'}</div>
        <div class="info-subgrid">
          <span><strong>NIF:</strong> ${bon.tiersNIF || '—'}</span>
          <span><strong>RC:</strong> ${bon.tiersRC || '—'}</span>
          <span><strong>AI:</strong> ${bon.tiersAI || '—'}</span>
          <span><strong>NIS:</strong> ${bon.tiersNIS || '—'}</span>
        </div>
      </div>
      <div class="info-box">
        <div class="info-label">INFORMATIONS MAGASIN & MOUVEMENT STOCK :</div>
        <div class="info-title" style="font-size: 12px; text-transform: none;">
          ${bon.motif || (commandeNumero ? `Mouvement suivant Commande ${commandeNumero}` : 'Mouvement de stock magasin')}
        </div>
        <div class="info-subgrid">
          <span><strong>Magasinier:</strong> ${bon.magasinier || 'Responsable Stock'}</span>
          <span><strong>Statut SCF:</strong> ${bon.isAccounted ? 'Comptabilisé' : 'Validé Magasin'}</span>
        </div>
      </div>
    </div>

    <div class="table-wrapper">
      <table class="items-table">
        <thead>
          <tr>
            <th class="text-center" style="width: 34px;">#</th>
            <th style="width: 85px;">Réf</th>
            <th>Désignation des Articles / Marchandises</th>
            <th class="text-center" style="width: 85px;">Compte SCF</th>
            <th class="text-center" style="width: 75px;">${labels.qtyColHeader}</th>
            <th class="text-right" style="width: 105px;">P.U HT (DA)</th>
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
            <td class="text-center font-mono">${r.compteSCF}</td>
            <td class="text-center font-mono font-black">${r.quantity}</td>
            <td class="text-right font-mono">${formatCurrency(r.unitPrice)}</td>
            <td class="text-right font-mono font-black">${formatCurrency(r.montantHT)}</td>
          </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>

    <div class="footer-grid">
      <div class="amount-words-box">
        <p class="amount-words-label">${labels.arreteLabel}</p>
        <p class="amount-words-val">${amountInWords}</p>
        <p class="amount-words-sub">${labels.unitsStockLabel} <strong class="font-mono">${totalQuantite} unité(s)</strong></p>
      </div>

      <div class="totals-box">
        <div class="totals-row">
          <span class="font-bold">${labels.qtyTotalLabel}</span>
          <span class="font-mono font-bold">${totalQuantite} U</span>
        </div>
        <div class="totals-net">
          <span class="totals-net-label">TOTAL VALORISÉ HT</span>
          <span class="totals-net-val">${formatCurrency(totalHT)} DA</span>
        </div>
      </div>
    </div>

    <div class="signatures-grid">
      <div class="sig-box">
        <span class="sig-title">${labels.sig1Title}</span>
        <span>${labels.sig1Sub}</span>
      </div>
      <div class="sig-box">
        <span class="sig-title">${labels.sig2Title}</span>
        <span>${labels.sig2Sub}</span>
      </div>
      <div class="sig-box">
        <span class="sig-title">${labels.sig3Title}</span>
        <span>${labels.sig3Sub}</span>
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
 * Generates and downloads a standalone A4 PDF for the Bon de Sortie (BS) or Bon d'Entrée (BL)
 * using jsPDF + jspdf-autotable with rounded corners, white header, and black text.
 */
export const downloadBonMagasinAsPDF = async (
  bon: BonMagasin,
  companyConfig?: AnyCompanyConfig,
  commandeNumero?: string
): Promise<void> => {
  const { jsPDF, autoTable } = await loadPdfModules();
  const company = getCompanyFields(companyConfig);
  const labels = getBonLabels(bon);
  const rows = (bon.items || []).map((it, idx) => extractBonItemFields(it, idx, labels.isSortie));
  const totalHT =
    Number(bon.totalHT) || rows.reduce((s, r) => s + r.montantHT, 0);
  const totalQuantite =
    Number(bon.totalQuantite) || rows.reduce((s, r) => s + r.quantity, 0);
  const amountInWords = numberToFrenchWordsDZD(totalHT);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const accentColor: [number, number, number] = labels.isSortie ? [5, 150, 105] : [67, 56, 202];

  doc.setProperties({
    title: `${labels.previewShortTitle} ${bon.numero}`,
    subject: `${labels.docTitle} - ${bon.tiersNom}`,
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

  // Bon Badge Box (Right)
  const boxX = pageWidth - 92;
  const extraLines = (commandeNumero ? 1 : 0) + (bon.factureNumero ? 1 : 0);
  const boxH = 26 + extraLines * 4;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(boxX, 9, 78, boxH, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.text(labels.docTitle, pageWidth - 17, 14.5, { align: 'right' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(`N° ${bon.numero}`, pageWidth - 17, 20.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(`Date : ${bon.date}`, pageWidth - 17, 25.5, { align: 'right' });
  doc.text(`Dépôt : ${bon.depotNom || 'Magasin Central Alger'}`, pageWidth - 17, 29.8, {
    align: 'right',
  });

  let metaY = 34;
  if (commandeNumero) {
    doc.setFont('courier', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`Réf. BC : ${commandeNumero}`, pageWidth - 17, metaY, { align: 'right' });
    metaY += 4;
  }
  if (bon.factureNumero) {
    doc.setFont('courier', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`Réf. Facture : ${bon.factureNumero}`, pageWidth - 17, metaY, { align: 'right' });
  }

  const sepY = Math.max(40, 12 + boxH);
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(14, sepY, pageWidth - 14, sepY);

  // Client / Fournisseur Box
  const tiersBoxY = sepY + 4;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.roundedRect(14, tiersBoxY, pageWidth - 28, 24, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(labels.tiersLabel, 18, tiersBoxY + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text((bon.tiersNom || 'TIERS').toUpperCase(), 18, tiersBoxY + 11.5);

  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  const colW = (pageWidth - 36) / 4;
  doc.text(`NIF: ${bon.tiersNIF || '—'}`, 18, tiersBoxY + 19);
  doc.text(`RC: ${bon.tiersRC || '—'}`, 18 + colW, tiersBoxY + 19);
  doc.text(`AI: ${bon.tiersAI || '—'}`, 18 + colW * 2, tiersBoxY + 19);
  doc.text(`NIS: ${bon.tiersNIS || '—'}`, 18 + colW * 3, tiersBoxY + 19);

  // Items Table with Rounded Corners
  const tableStartY = tiersBoxY + 29;
  const tableX = 14;
  const tableW = pageWidth - 28;
  const tableRadius = 3.2;

  const tableColumns = [
    '#',
    'Réf',
    'Désignation des Articles / Marchandises',
    'Compte SCF',
    labels.qtyColHeader,
    'P.U HT (DA)',
    'Montant HT (DA)',
  ];

  const tableBody = rows.map(r => [
    String(r.index),
    r.reference,
    r.description,
    r.compteSCF,
    String(r.quantity),
    formatCurrency(r.unitPrice),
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
      3: { halign: 'center', cellWidth: 22 },
      4: { halign: 'center', cellWidth: 18, fontStyle: 'bold' },
      5: { halign: 'right', cellWidth: 26 },
      6: { halign: 'right', cellWidth: 30, fontStyle: 'bold' },
    },
    margin: { left: tableX, right: tableX },
    willDrawCell: (data: any) => {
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

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(tableX, tableStartY, tableW, finalY - tableStartY, tableRadius, tableRadius, 'D');

  const summaryY = Math.min(finalY + 8, 220);

  // Left: Arrêté le présent Bon Box
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  const wrappedWords: string[] = doc.splitTextToSize(amountInWords, 94);
  const wordsBoxHeight = Math.max(22, 14 + wrappedWords.length * 4.2);

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.roundedRect(14, summaryY, 102, wordsBoxHeight, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text(labels.arreteLabel.toUpperCase(), 18, summaryY + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(wrappedWords, 18, summaryY + 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${labels.unitsStockLabel} ${totalQuantite} unité(s)`,
    18,
    summaryY + wordsBoxHeight - 3
  );

  // Right: White Totals Box with Black Text
  const totalsX = 122;
  const totalsW = pageWidth - 14 - totalsX;
  const totalsH = 26;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(totalsX, summaryY, totalsW, totalsH, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(0, 0, 0);
  doc.text(labels.qtyTotalLabel, totalsX + 5, summaryY + 8);
  doc.setFont('courier', 'bold');
  doc.text(`${totalQuantite} U`, totalsX + totalsW - 5, summaryY + 8, { align: 'right' });

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.35);
  doc.line(totalsX + 5, summaryY + 13, totalsX + totalsW - 5, summaryY + 13);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(0, 0, 0);
  doc.text('TOTAL VALORISÉ HT', totalsX + 5, summaryY + 20);
  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.text(`${formatCurrency(totalHT)} DA`, totalsX + totalsW - 5, summaryY + 20, { align: 'right' });

  // 3 Signature Boxes at bottom
  const sigY = Math.max(summaryY + wordsBoxHeight + 6, summaryY + totalsH + 6);
  const sigW = (pageWidth - 28 - 8) / 3;
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.25);

  [
    { title: labels.sig1Title, sub: labels.sig1Sub },
    { title: labels.sig2Title, sub: labels.sig2Sub },
    { title: labels.sig3Title, sub: labels.sig3Sub },
  ].forEach((sig, i) => {
    const x = 14 + i * (sigW + 4);
    doc.roundedRect(x, sigY, sigW, 24, 2.5, 2.5, 'D');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(15, 23, 42);
    doc.text(sig.title.toUpperCase(), x + 3, sigY + 5.5);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(sig.sub, x + 3, sigY + 20);
  });

  // Footer
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `${labels.docTitle} N° ${bon.numero} — Conforme aux normes de gestion des stocks SCF Algérie`,
    pageWidth / 2,
    pageHeight - 8,
    { align: 'center' }
  );

  const safeNum = (bon.numero || 'Bon').replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`${safeNum}.pdf`);
};

export function BonMagasinPrintPreviewModal({
  bon,
  commandeNumero,
  companyConfig,
  autoPrint = false,
  onClose,
  onNavigateToMagasin,
}: BonMagasinPrintPreviewModalProps) {
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const company = getCompanyFields(companyConfig);
  const labels = getBonLabels(bon);
  const rows = (bon.items || []).map((it, idx) =>
    extractBonItemFields(it, idx, labels.isSortie)
  );
  const totalHT =
    Number(bon.totalHT) || rows.reduce((s, r) => s + r.montantHT, 0);
  const totalQuantite =
    Number(bon.totalQuantite) || rows.reduce((s, r) => s + r.quantity, 0);

  const handlePrintBon = () => {
    printBonMagasinOnly(bon, companyConfig, commandeNumero);
  };

  const handleDownloadPdf = async () => {
    if (isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    try {
      await downloadBonMagasinAsPDF(bon, companyConfig, commandeNumero);
    } catch (err) {
      console.error('Erreur téléchargement PDF Bon Magasin:', err);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  useEffect(() => {
    if (autoPrint) {
      const timer = setTimeout(() => {
        printBonMagasinOnly(bon, companyConfig, commandeNumero);
      }, 220);
      return () => clearTimeout(timer);
    }
  }, [autoPrint, bon, companyConfig, commandeNumero]);

  const modalContent = (
    <div
      id="bon-magasin-print-portal-root"
      className="fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #bon-magasin-printable-sheet,
          #bon-magasin-printable-sheet * {
            visibility: visible !important;
          }
          #bon-magasin-printable-sheet {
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
        id="bon-magasin-modal-shell"
        className="bg-white rounded-3xl max-w-4xl w-full max-h-[94vh] shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Action Bar (White background, black text, hidden when printing) */}
        <div className="no-print-toolbar p-4 sm:px-6 bg-white text-slate-900 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 print:hidden shrink-0">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center font-black border ${
                labels.isSortie
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200'
              }`}
            >
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black tracking-tight text-slate-900">
                  Aperçu Officiel · {labels.previewShortTitle} — {bon.numero}
                </h3>
                <span
                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                    bon.isAccounted
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {bon.isAccounted ? 'Comptabilisé SCF' : 'Validé Magasin'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Impression isolée du bon uniquement & export PDF direct (Normes Stocks SCF Algérie)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onNavigateToMagasin && (
              <button
                type="button"
                onClick={onNavigateToMagasin}
                className="px-3.5 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Ouvrir le module Gestion Magasin & Stocks"
              >
                <Package className="w-3.5 h-3.5 text-emerald-700" />
                <span>Gestion Magasin</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="px-4 py-2 text-xs font-black uppercase tracking-wider bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white rounded-xl inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              title="Télécharger le bon en fichier PDF"
            >
              {isDownloadingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{isDownloadingPdf ? 'Génération PDF...' : 'Télécharger PDF'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrintBon}
              className="px-4 py-2 text-xs font-black uppercase tracking-wider bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              title="Imprimer uniquement ce bon"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimer le Bon</span>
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
          id="bon-magasin-printable-sheet"
          className="p-6 sm:p-10 overflow-y-auto space-y-6 bg-white text-slate-900"
        >
          {/* Header: Emitter vs Bon Info */}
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

            <div className="sm:text-right bg-slate-50 p-4 rounded-2xl border border-slate-200 min-w-[250px]">
              <span
                className={`text-[10px] font-black uppercase tracking-widest block ${
                  labels.isSortie ? 'text-emerald-700' : 'text-indigo-700'
                }`}
              >
                {labels.docTitle}
              </span>
              <h2 className="text-2xl font-black font-mono text-slate-900 mt-0.5">
                N° {bon.numero}
              </h2>
              <div className="text-xs text-slate-600 mt-2 space-y-0.5">
                <p>
                  <strong>Date du mouvement :</strong> {bon.date}
                </p>
                <p>
                  <strong>Dépôt / Magasin :</strong> {bon.depotNom || 'Magasin Central Alger'}
                </p>
                {commandeNumero && (
                  <p className="font-mono font-bold text-emerald-800">
                    <strong>Réf. Bon de Commande :</strong> {commandeNumero}
                  </p>
                )}
                {bon.factureNumero && (
                  <p className="font-mono font-bold text-indigo-800">
                    <strong>Réf. Facture liée :</strong> {bon.factureNumero}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Client / Fournisseur & Logistique Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-slate-50/80 rounded-2xl p-5 border border-slate-200">
              <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                {labels.tiersLabel}
              </div>
              <div className="text-base sm:text-lg font-black text-slate-900 uppercase">
                {bon.tiersNom}
              </div>
              <div className="grid grid-cols-2 gap-2.5 mt-3 pt-3 border-t border-slate-200/80 text-xs font-mono">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase font-sans">
                    N° Fiscal (NIF)
                  </span>
                  <span className="font-bold text-slate-800">{bon.tiersNIF || '—'}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase font-sans">
                    Registre Commerce (RC)
                  </span>
                  <span className="font-bold text-slate-800">{bon.tiersRC || '—'}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase font-sans">
                    Article Imposition (AI)
                  </span>
                  <span className="font-bold text-slate-800">{bon.tiersAI || '—'}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase font-sans">
                    N° Statistique (NIS)
                  </span>
                  <span className="font-bold text-slate-800">{bon.tiersNIS || '—'}</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-50/80 rounded-2xl p-5 border border-slate-200 flex flex-col justify-between">
              <div>
                <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                  INFORMATIONS MAGASIN & MOUVEMENT STOCK :
                </div>
                <div className="text-xs sm:text-sm font-bold text-slate-900">
                  {bon.motif ||
                    (commandeNumero
                      ? `Mouvement de stock suivant Commande ${commandeNumero}`
                      : 'Mouvement physique de stock magasin')}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs font-mono text-slate-700 mt-3 pt-3 border-t border-slate-200/80">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase font-sans">
                    Magasinier / Visa
                  </span>
                  <span className="font-bold text-slate-900">
                    {bon.magasinier || 'Responsable Stock'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase font-sans">
                    Statut Stock SCF
                  </span>
                  <span className="font-bold text-emerald-700">
                    {bon.isAccounted ? 'Comptabilisé SCF' : 'Validé Magasin'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Items Table with Rounded Corners */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white text-black border-b-2 border-slate-900 text-[10px] font-black uppercase tracking-wider">
                  <th className="py-3 px-4 w-10 text-center rounded-tl-2xl">#</th>
                  <th className="py-3 px-3">Réf</th>
                  <th className="py-3 px-4">Désignation des Articles / Marchandises</th>
                  <th className="py-3 px-3 text-center">Compte SCF</th>
                  <th className="py-3 px-3 text-center">{labels.qtyColHeader}</th>
                  <th className="py-3 px-4 text-right">P.U HT (DA)</th>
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
                      <td className="py-3 px-3 font-mono font-bold text-indigo-700">
                        {r.reference}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">{r.description}</td>
                      <td className="py-3 px-3 text-center font-mono text-slate-600">
                        {r.compteSCF}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-black text-slate-900">
                        {r.quantity}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-700">
                        {formatCurrency(r.unitPrice)}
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

          {/* Totals Summary & Amount in Words */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start pt-2">
            <div className="md:col-span-7">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  {labels.arreteLabel}
                </p>
                <p className="text-xs sm:text-sm font-black text-slate-900 uppercase leading-relaxed">
                  {numberToFrenchWordsDZD(totalHT)}
                </p>
                <p className="text-[11px] text-slate-600 pt-1">
                  {labels.unitsStockLabel}{' '}
                  <strong className="text-slate-900 font-mono">{totalQuantite} unité(s)</strong>
                </p>
              </div>
            </div>

            <div className="md:col-span-5 bg-white text-black border border-slate-300 rounded-2xl p-5 space-y-2.5">
              <div className="flex justify-between items-center text-xs text-black">
                <span className="font-bold text-black">{labels.qtyTotalLabel}</span>
                <span className="font-mono font-bold text-black">{totalQuantite} U</span>
              </div>
              <div className="pt-3 border-t-2 border-slate-900 flex justify-between items-baseline text-black">
                <span className="text-xs font-black uppercase tracking-wider text-black">
                  TOTAL VALORISÉ HT
                </span>
                <span className="text-xl font-black font-mono text-black">
                  {formatCurrency(totalHT)} DA
                </span>
              </div>
              <div className="pt-1 flex items-center justify-end gap-1.5 text-[10px] text-black">
                <CheckCircle2 className="w-3.5 h-3.5 text-black" />
                <span className="font-medium text-black">
                  Pièce de stock conforme SCF (Classe 3)
                </span>
              </div>
            </div>
          </div>

          {/* Signatures Section */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="border border-dashed border-slate-300 rounded-xl p-4 h-24 flex flex-col justify-between">
              <span className="text-[10px] font-black uppercase text-slate-700">
                {labels.sig1Title}
              </span>
              <span className="text-[10px] text-slate-400 italic">{labels.sig1Sub}</span>
            </div>
            <div className="border border-dashed border-slate-300 rounded-xl p-4 h-24 flex flex-col justify-between">
              <span className="text-[10px] font-black uppercase text-slate-700">
                {labels.sig2Title}
              </span>
              <span className="text-[10px] text-slate-400 italic">{labels.sig2Sub}</span>
            </div>
            <div className="border border-dashed border-slate-300 rounded-xl p-4 h-24 flex flex-col justify-between">
              <span className="text-[10px] font-black uppercase text-slate-700">
                {labels.sig3Title}
              </span>
              <span className="text-[10px] text-slate-400 italic">{labels.sig3Sub}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
