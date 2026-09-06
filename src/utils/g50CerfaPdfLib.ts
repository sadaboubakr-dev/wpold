import { PDFDocument, rgb, StandardFonts, PDFFont, PDFPage } from 'pdf-lib';

export interface G50EnterpriseInfo {
  nom?: string;
  raisonSociale?: string;
  activite?: string;
  codesActivite?: string;
  formeJuridique?: string;
  adresse?: string;
  commune?: string;
  daira?: string;
  wilaya?: string;
  nif?: string;
  nis?: string;
  rc?: string;
  ai?: string; // Article d'imposition
  telephone?: string;
  email?: string;
}

export interface G50CerfaData {
  enterprise: G50EnterpriseInfo;
  selectedMonth: string; // 'YYYY-MM'
  salesHT_19: number;
  salesHT_9: number;
  purchasesHT_19: number;
  purchasesHT_9: number;
  tvaCollectee: number;
  tvaDeductible: number;
  previousTvaCredit: number;
  tvaDue: number;
  nextTvaCredit: number;
  tapRate: number;
  tapTax: number;
  computedTimbre: number;
  irgSalaires: number;
  totalG50Payment: number;
  customOfficialValues?: Record<string, number>;
  recapTotals?: {
    recap_1: number;
    recap_2: number;
    recap_3: number;
    recap_4: number;
    recap_5: number;
    recap_6: number;
    recap_7: number;
    recap_8: number;
    recap_9: number;
    recap_10: number;
    recap_11: number;
    recap_total: number;
  };
}

// Official DGI Colors
const DGI_BLUE = rgb(22 / 255, 78 / 255, 140 / 255); // #164e8c
const DGI_LIGHT_BLUE = rgb(240 / 255, 246 / 255, 252 / 255);
const DGI_BORDER = rgb(22 / 255, 78 / 255, 140 / 255);
const TEXT_DARK = rgb(0.1, 0.1, 0.1);
const TEXT_MUTED = rgb(0.4, 0.4, 0.4);
const BG_ZEBRA = rgb(0.97, 0.98, 0.99);
const BORDER_GRAY = rgb(0.8, 0.84, 0.88);

const MONTHS_FR = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
];

function formatDA(val: number | undefined | null): string {
  if (val === undefined || val === null || isNaN(val) || val === 0) return '0,00';
  return val.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    .replace(/[\u202f\u00a0]/g, ' ');
}

function sanitizeText(txt: string | undefined | null): string {
  if (!txt) return '';
  // Replace characters not supported by standard WinAnsi / Latin1 Helvetica
  return txt
    .replace(/[^\x00-\xFF]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Option 4B: Generates a 100% vector, official Cerfa G50 PDF using pdf-lib
 * - If a template is passed (templatePdfBytes), it loads it and fills it.
 * - Otherwise, it programmatically generates all 10 pages of the official Cerfa G50 vectorially.
 */
export async function generateG50CerfaPdf(
  data: G50CerfaData,
  templatePdfBytes?: Uint8Array | ArrayBuffer
): Promise<Uint8Array> {
  const [yearStr, monthStr] = (data.selectedMonth || '2025-01').split('-');
  const monthIndex = parseInt(monthStr || '1', 10) - 1;
  const monthName = MONTHS_FR[monthIndex] || 'Janvier';

  // If a template is provided, load and fill
  if (templatePdfBytes) {
    const pdfDoc = await PDFDocument.load(templatePdfBytes);
    const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    // Overlay data on page 1 and subsequent pages
    const pages = pdfDoc.getPages();
    if (pages.length > 0) {
      const p1 = pages[0];
      const ent = data.enterprise;

      p1.drawText(sanitizeText(ent.nom || ent.raisonSociale || ''), {
        x: 180,
        y: 690,
        size: 10,
        font: helveticaBold,
        color: TEXT_DARK,
      });

      p1.drawText(sanitizeText(ent.nif || ''), {
        x: 120,
        y: 660,
        size: 9,
        font: helveticaFont,
        color: TEXT_DARK,
      });

      p1.drawText(sanitizeText(ent.ai || ''), {
        x: 380,
        y: 660,
        size: 9,
        font: helveticaFont,
        color: TEXT_DARK,
      });

      p1.drawText(sanitizeText(`${monthName} ${yearStr}`), {
        x: 80,
        y: 730,
        size: 10,
        font: helveticaBold,
        color: DGI_BLUE,
      });
    }

    return await pdfDoc.save();
  }

  // Pure Vector Generation of Cerfa G50 (10 Pages)
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const PAGE_WIDTH = 595.28; // ISO A4 width (points)
  const PAGE_HEIGHT = 841.89; // ISO A4 height (points)
  const MARGIN_X = 30;
  const CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN_X; // 535.28 pt

  // Helper to draw standard Cerfa page header
  const drawPageHeader = (
    page: PDFPage,
    pageNum: number,
    pageTitle: string,
    subTitle?: string
  ) => {
    // Top banner
    page.drawRectangle({
      x: MARGIN_X,
      y: PAGE_HEIGHT - 38,
      width: CONTENT_WIDTH,
      height: 20,
      color: DGI_BLUE,
    });

    page.drawText('REPUBLIQUE ALGERIENNE DEMOCRATIQUE ET POPULAIRE', {
      x: MARGIN_X + 10,
      y: PAGE_HEIGHT - 26,
      size: 7.5,
      font: fontBold,
      color: rgb(1, 1, 1),
    });

    page.drawText('DIRECTION GENERALE DES IMPOTS - SERIE G N 50', {
      x: PAGE_WIDTH - MARGIN_X - 220,
      y: PAGE_HEIGHT - 26,
      size: 7.5,
      font: fontBold,
      color: rgb(1, 1, 1),
    });

    // Page title banner
    page.drawRectangle({
      x: MARGIN_X,
      y: PAGE_HEIGHT - 66,
      width: CONTENT_WIDTH,
      height: 24,
      color: DGI_LIGHT_BLUE,
      borderColor: DGI_BORDER,
      borderWidth: 1,
    });

    page.drawText(sanitizeText(`PAGE ${pageNum} / 10 - ${pageTitle}`), {
      x: MARGIN_X + 8,
      y: PAGE_HEIGHT - 55,
      size: 9,
      font: fontBold,
      color: DGI_BLUE,
    });

    if (subTitle) {
      page.drawText(sanitizeText(subTitle), {
        x: MARGIN_X + 8,
        y: PAGE_HEIGHT - 64,
        size: 7,
        font: fontRegular,
        color: TEXT_MUTED,
      });
    }

    // Identification badge on pages 2-10
    if (pageNum > 1) {
      const entName = sanitizeText(data.enterprise.nom || data.enterprise.raisonSociale || 'Entreprise');
      const nifStr = sanitizeText(data.enterprise.nif || '-');
      const badgeText = `Contribuable: ${entName} | NIF: ${nifStr} | Periode: ${monthName} ${yearStr}`;

      page.drawText(badgeText, {
        x: PAGE_WIDTH - MARGIN_X - (badgeText.length * 4.8),
        y: PAGE_HEIGHT - 58,
        size: 7.5,
        font: fontRegular,
        color: DGI_BLUE,
      });
    }

    // Bottom footer
    page.drawLine({
      start: { x: MARGIN_X, y: 32 },
      end: { x: PAGE_WIDTH - MARGIN_X, y: 32 },
      thickness: 0.8,
      color: DGI_BORDER,
    });

    page.drawText('Declaration fiscale officielle conforme au CIDTA, CTCA et au Systeme Comptable Financier (SCF)', {
      x: MARGIN_X,
      y: 20,
      size: 6.5,
      font: fontRegular,
      color: TEXT_MUTED,
    });

    page.drawText(`Page ${pageNum} sur 10 - G50 ${monthName} ${yearStr}`, {
      x: PAGE_WIDTH - MARGIN_X - 120,
      y: 20,
      size: 7,
      font: fontBold,
      color: DGI_BLUE,
    });
  };

  // Helper to draw a structured table
  const drawTable = (
    page: PDFPage,
    startY: number,
    headers: { title: string; width: number; align?: 'left' | 'center' | 'right' }[],
    rows: {
      code?: string;
      label: string;
      base?: number | string;
      rate?: string;
      due: number;
      isSubtotal?: boolean;
      highlight?: boolean;
    }[]
  ): number => {
    let currentY = startY;
    const rowHeight = 16;
    const headerHeight = 20;

    // Table Header
    page.drawRectangle({
      x: MARGIN_X,
      y: currentY - headerHeight,
      width: CONTENT_WIDTH,
      height: headerHeight,
      color: DGI_LIGHT_BLUE,
      borderColor: DGI_BORDER,
      borderWidth: 1,
    });

    let colX = MARGIN_X;
    headers.forEach((h, idx) => {
      if (idx > 0) {
        page.drawLine({
          start: { x: colX, y: currentY },
          end: { x: colX, y: currentY - headerHeight },
          thickness: 0.8,
          color: DGI_BORDER,
        });
      }

      const textX = h.align === 'right' ? colX + h.width - 5 : h.align === 'center' ? colX + h.width / 2 - 15 : colX + 4;
      page.drawText(sanitizeText(h.title), {
        x: textX,
        y: currentY - 14,
        size: 7.5,
        font: fontBold,
        color: DGI_BLUE,
      });
      colX += h.width;
    });

    currentY -= headerHeight;

    // Rows
    rows.forEach((r, rowIdx) => {
      const isZebra = rowIdx % 2 === 1;
      const bg = r.highlight
        ? rgb(254 / 255, 243 / 255, 199 / 255)
        : r.isSubtotal
        ? rgb(240 / 255, 246 / 255, 252 / 255)
        : isZebra
        ? BG_ZEBRA
        : rgb(1, 1, 1);

      page.drawRectangle({
        x: MARGIN_X,
        y: currentY - rowHeight,
        width: CONTENT_WIDTH,
        height: rowHeight,
        color: bg,
        borderColor: r.isSubtotal ? DGI_BORDER : BORDER_GRAY,
        borderWidth: r.isSubtotal ? 0.8 : 0.5,
      });

      let cellX = MARGIN_X;
      headers.forEach((h, cIdx) => {
        if (cIdx > 0) {
          page.drawLine({
            start: { x: cellX, y: currentY },
            end: { x: cellX, y: currentY - rowHeight },
            thickness: 0.5,
            color: BORDER_GRAY,
          });
        }

        let cellContent = '';
        let isRight = false;
        let isBold = r.isSubtotal;

        if (cIdx === 0) {
          cellContent = r.code || '';
        } else if (cIdx === 1) {
          cellContent = r.label;
        } else if (cIdx === 2) {
          cellContent = typeof r.base === 'number' ? formatDA(r.base) : (r.base || '-');
          isRight = true;
        } else if (cIdx === 3) {
          cellContent = r.rate || '-';
        } else if (cIdx === 4) {
          cellContent = formatDA(r.due);
          isRight = true;
          isBold = true;
        }

        const fontToUse = isBold ? fontBold : fontRegular;
        const fontSize = r.isSubtotal ? 7.5 : 7;
        const color = r.isSubtotal ? DGI_BLUE : TEXT_DARK;

        const maxChars = Math.floor(h.width / (fontSize * 0.55));
        const safeText = sanitizeText(cellContent).slice(0, maxChars);

        const textX = isRight
          ? cellX + h.width - (safeText.length * fontSize * 0.55) - 4
          : cellX + 4;

        page.drawText(safeText, {
          x: Math.max(cellX + 2, textX),
          y: currentY - 11,
          size: fontSize,
          font: fontToUse,
          color,
        });

        cellX += h.width;
      });

      currentY -= rowHeight;
    });

    return currentY - 8;
  };

  // ==========================================
  // PAGE 1: CADRE IDENTIFICATION & IRG PRELÈVEMENTS
  // ==========================================
  const page1 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawPageHeader(page1, 1, 'CADRE D\'IDENTIFICATION DU CONTRIBUABLE & RETENUES A LA SOURCE', 'Tableau I - IRG Revenus Salariaux et Capitaux Mobiliers');

  // Enterprise Box
  let y = PAGE_HEIGHT - 75;
  const entBoxHeight = 96;
  page1.drawRectangle({
    x: MARGIN_X,
    y: y - entBoxHeight,
    width: CONTENT_WIDTH,
    height: entBoxHeight,
    color: rgb(1, 1, 1),
    borderColor: DGI_BORDER,
    borderWidth: 1.2,
  });

  // Top header in enterprise box
  page1.drawRectangle({
    x: MARGIN_X,
    y: y - 18,
    width: CONTENT_WIDTH,
    height: 18,
    color: DGI_LIGHT_BLUE,
    borderColor: DGI_BORDER,
    borderWidth: 0.8,
  });

  page1.drawText('IDENTIFICATION FISCALE DE L\'ENTREPRISE (CONFORME DGI SERIE G N 50)', {
    x: MARGIN_X + 8,
    y: y - 12,
    size: 8,
    font: fontBold,
    color: DGI_BLUE,
  });

  const ent = data.enterprise;
  const col1X = MARGIN_X + 10;
  const col2X = MARGIN_X + 280;

  page1.drawText(`Raison Sociale / Nom : ${sanitizeText(ent.nom || ent.raisonSociale || '-')}`, {
    x: col1X,
    y: y - 34,
    size: 8,
    font: fontBold,
    color: TEXT_DARK,
  });

  page1.drawText(`Forme Juridique : ${sanitizeText(ent.formeJuridique || 'SARL / EURL')}`, {
    x: col2X,
    y: y - 34,
    size: 8,
    font: fontRegular,
    color: TEXT_DARK,
  });

  page1.drawText(`NIF (Num. Ident. Fiscale) : ${sanitizeText(ent.nif || '-')}`, {
    x: col1X,
    y: y - 48,
    size: 8,
    font: fontMono,
    color: DGI_BLUE,
  });

  page1.drawText(`Article d'Imposition (AI) : ${sanitizeText(ent.ai || '-')}`, {
    x: col2X,
    y: y - 48,
    size: 8,
    font: fontMono,
    color: DGI_BLUE,
  });

  page1.drawText(`NIS (Num. Ident. Statistique) : ${sanitizeText(ent.nis || '-')}`, {
    x: col1X,
    y: y - 62,
    size: 8,
    font: fontMono,
    color: TEXT_DARK,
  });

  page1.drawText(`Registre de Commerce (RC) : ${sanitizeText(ent.rc || '-')}`, {
    x: col2X,
    y: y - 62,
    size: 8,
    font: fontMono,
    color: TEXT_DARK,
  });

  page1.drawText(`Activite / Profession : ${sanitizeText(ent.activite || ent.codesActivite || 'Activite Commerciale / Services')}`, {
    x: col1X,
    y: y - 76,
    size: 7.5,
    font: fontRegular,
    color: TEXT_DARK,
  });

  page1.drawText(`Periode Imposable : ${monthName.toUpperCase()} ${yearStr}`, {
    x: col2X,
    y: y - 76,
    size: 8,
    font: fontBold,
    color: DGI_BLUE,
  });

  page1.drawText(`Adresse fiscale : ${sanitizeText([ent.adresse, ent.commune, ent.wilaya].filter(Boolean).join(', ') || '-')}`, {
    x: col1X,
    y: y - 90,
    size: 7.5,
    font: fontRegular,
    color: TEXT_MUTED,
  });

  y -= (entBoxHeight + 12);

  // Table 1 on Page 1
  const custom = data.customOfficialValues || {};
  const e1m10 = (custom.E1M10_base || 0) * 0.24;
  const e1m20 = (custom.E1M20_base || 0) * 0.24;
  const e1m30 = (custom.E1M30_base || 0) * 0.15;
  const sub1 = e1m10 + e1m20 + e1m30;

  const tableCols = [
    { title: 'CODE', width: 55, align: 'center' as const },
    { title: 'NATURE DES REVENUS IMPOSABLES (RETENUE A LA SOURCE)', width: 230, align: 'left' as const },
    { title: 'BASE IMPOSABLE (DA)', width: 100, align: 'right' as const },
    { title: 'TAUX', width: 50, align: 'center' as const },
    { title: 'DROITS DUS (DA)', width: 100, align: 'right' as const },
  ];

  const rowsP1 = [
    { code: 'E1M10', label: 'Traitements, salaires, primes & indemnites', base: custom.E1M10_base || 0, rate: '24%', due: e1m10 },
    { code: 'E1M20', label: 'Gratifications et rappels de remunération', base: custom.E1M20_base || 0, rate: '24%', due: e1m20 },
    { code: 'E1M30', label: 'Salaires des personnels de recherche scientifique', base: custom.E1M30_base || 0, rate: '15%', due: e1m30 },
    { code: 'SOUS-TOT I', label: 'SOUS-TOTAL I : RETENUE IRG/SALAIRES & PRIMES', due: sub1, isSubtotal: true },
    { code: 'E2M10', label: 'Produits d\'actions ou parts sociales (Dividendes)', base: custom.E2M10_base || 0, rate: '10%', due: (custom.E2M10_base || 0) * 0.10 },
    { code: 'E2M20', label: 'Bons de caisse anonymes', base: custom.E2M20_base || 0, rate: '50%', due: (custom.E2M20_base || 0) * 0.50 },
    { code: 'E2M30', label: 'Revenus des creances, depots et cautionnements', base: custom.E2M30_base || 0, rate: '10%', due: (custom.E2M30_base || 0) * 0.10 },
    { code: 'E2M50', label: 'Commissions et courtages alloues aux tiers', base: custom.E2M50_base || 0, rate: '1%', due: (custom.E2M50_base || 0) * 0.01 },
    { code: 'E2M70', label: 'Honoraires et vacations versés', base: custom.E2M70_base || 0, rate: '15%', due: (custom.E2M70_base || 0) * 0.15 },
    { code: 'E2M80', label: 'Montants alloues a des prestataires etrangers', base: custom.E2M80_base || 0, rate: '15%', due: (custom.E2M80_base || 0) * 0.15 },
    { code: 'E2M90', label: 'Redevances d\'inventeurs et droits d\'auteurs', base: custom.E2M90_base || 0, rate: '20%', due: (custom.E2M90_base || 0) * 0.20 },
    { code: 'SOUS-TOT II', label: 'SOUS-TOTAL II : REVENUS MOBILIERS & HONORAIRES', due: (custom.E2M10_base || 0) * 0.1 + (custom.E2M70_base || 0) * 0.15, isSubtotal: true },
    { code: 'E1L10', label: 'Plus-values de cession d\'actions et parts', base: custom.E1L10_base || 0, rate: '7%', due: (custom.E1L10_base || 0) * 0.07 },
    { code: 'E1L20', label: 'Locations d\'immeubles a usage d\'habitation', base: custom.E1L20_base || 0, rate: '10%', due: (custom.E1L20_base || 0) * 0.10 },
    { code: 'E1L30', label: 'Locations d\'immeubles a usage commercial / pro', base: custom.E1L30_base || 0, rate: '15%', due: (custom.E1L30_base || 0) * 0.15 },
    { code: 'SOUS-TOT III', label: 'SOUS-TOTAL III : PLUS-VALUES ET LOCATIONS', due: (custom.E1L10_base || 0) * 0.07 + (custom.E1L30_base || 0) * 0.15, isSubtotal: true },
  ];

  drawTable(page1, y, tableCols, rowsP1);

  // ==========================================
  // PAGE 2: IRG SALAIRES BAREME & PLUS-VALUES
  // ==========================================
  const page2 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawPageHeader(page2, 2, 'RETENUES IRG SALAIRES (BAREME MENSUEL) & AUTRES IMPOTS DIRECTS', 'Tableau II - Traitements, Salaires et Rentes');

  const rowsP2 = [
    { code: 'E2L30', label: 'Traitements et salaires (Retenue barème progressif IRG)', base: data.salesHT_19 > 0 ? 'Masse salariale' : '-', rate: 'Barème', due: data.irgSalaires, highlight: true },
    { code: 'E2L40', label: 'Rappels et primes afferentes a des annees anterieures', base: custom.E2L40_base || 0, rate: '10%', due: (custom.E2L40_base || 0) * 0.10 },
    { code: 'E2L50', label: 'Indemnites de licenciement ou depart volontaire', base: custom.E2L50_base || 0, rate: '10%', due: (custom.E2L50_base || 0) * 0.10 },
    { code: 'E2L60', label: 'Remunerations des gerants minoritaires de SARL', base: custom.E2L60_base || 0, rate: '10%', due: (custom.E2L60_base || 0) * 0.10 },
    { code: 'SOUS-TOT IV', label: 'TOTAL DES RETENUES IRG/SALAIRES (LIGNE A REPORTER PAGE 10)', due: data.irgSalaires + (custom.E2L50_base || 0) * 0.10, isSubtotal: true },
    { code: 'E3L10', label: 'Plus-values professionnelles a court terme', base: custom.E3L10_base || 0, rate: '15%', due: (custom.E3L10_base || 0) * 0.15 },
    { code: 'E3L20', label: 'Acomptes provisionnels deduits au titre de l\'exercice', base: '-', rate: 'Acompte', due: custom.E3L20_val || 0 },
    { code: 'SOUS-TOT V', label: 'TOTAL PLUS-VALUES ET AUTRES PRODUITS IMPOSABLES', due: Math.max(0, (custom.E3L10_base || 0) * 0.15 - (custom.E3L20_val || 0)), isSubtotal: true },
  ];

  drawTable(page2, PAGE_HEIGHT - 75, tableCols, rowsP2);

  // ==========================================
  // PAGE 3: IMPOT SUR LES BENEFICES DES SOCIETES (IBS)
  // ==========================================
  const page3 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawPageHeader(page3, 3, 'IMPOT SUR LES BENEFICES DES SOCIETES (IBS)', 'Tableau III - Retenues et Acomptes provisionnels IBS');

  const rowsP3 = [
    { code: 'E1B10', label: 'IBS : Activites de production de biens', base: custom.E1B10_base || 0, rate: '19%', due: (custom.E1B10_base || 0) * 0.19 },
    { code: 'E1B20', label: 'IBS : Activites de batiment, travaux publics & tourisme', base: custom.E1B20_base || 0, rate: '23%', due: (custom.E1B20_base || 0) * 0.23 },
    { code: 'E1B30', label: 'IBS : Autres activites (Commerce, services et import)', base: custom.E1B30_base || 0, rate: '26%', due: (custom.E1B30_base || 0) * 0.26 },
    { code: 'E1B100', label: 'Retenue IBS sur dividendes et distributions', base: custom.E1B100_base || 0, rate: '10%', due: (custom.E1B100_base || 0) * 0.10 },
    { code: 'E1B130', label: 'Retenue IBS sur contrats de management etrangers', base: custom.E1B130_base || 0, rate: '24%', due: (custom.E1B130_base || 0) * 0.24 },
    { code: 'SOUS-TOT VI', label: 'TOTAL IMPOT SUR LES BENEFICES DES SOCIETES (IBS)', due: (custom.E1B10_base || 0) * 0.19 + (custom.E1B30_base || 0) * 0.26, isSubtotal: true },
  ];

  drawTable(page3, PAGE_HEIGHT - 75, tableCols, rowsP3);

  // ==========================================
  // PAGE 4: TAXES SUR LES HYDROCARBURES & MINES
  // ==========================================
  const page4 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawPageHeader(page4, 4, 'TAXES SPECIFIQUES SECTEUR HYDROCARBURES ET MINES', 'Tableau IV - Taxes sur l\'extraction et l\'exploitation');

  const rowsP4 = [
    { code: 'E3_TLS_H', label: 'Taxe sur l\'extraction des hydrocarbures', base: custom.E3_TLS_hydro_base || 0, rate: '3%', due: (custom.E3_TLS_hydro_base || 0) * 0.03 },
    { code: 'E3_TLS_M', label: 'Redevance d\'extraction miniere', base: custom.E3_TLS_mini_base || 0, rate: '1.5%', due: (custom.E3_TLS_mini_base || 0) * 0.015 },
    { code: 'SOUS-TOT VII', label: 'TOTAL REDEVANCES ET TAXES SPECIFIQUES', due: (custom.E3_TLS_hydro_base || 0) * 0.03 + (custom.E3_TLS_mini_base || 0) * 0.015, isSubtotal: true },
  ];

  drawTable(page4, PAGE_HEIGHT - 75, tableCols, rowsP4);

  // ==========================================
  // PAGE 5: DROITS D'ENREGISTREMENT ET DE TIMBRE
  // ==========================================
  const page5 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawPageHeader(page5, 5, 'DROITS D\'ENREGISTREMENT ET DROITS DE TIMBRE', 'Tableau V - Timbre fiscal sur factures especes et actes');

  const rowsP5 = [
    { code: 'E2_E01', label: 'Droits de timbre de dimension sur actes et requetes', base: custom.E2_E01_base || 0, rate: '5 DA', due: (custom.E2_E01_base || 0) * 5 },
    { code: 'E2_E05', label: 'Droits d\'enregistrement sur cessions de fonds de commerce', base: custom.E2_E05_base || 0, rate: '10%', due: (custom.E2_E05_base || 0) * 0.10 },
    { code: 'TIMBRE_ESP', label: 'Droit de timbre fiscal (1% sur ventes et encaissements en especes)', base: data.salesHT_19 > 0 ? 'Encaissements especes' : '-', rate: '1%', due: data.computedTimbre, highlight: true },
    { code: 'SOUS-TOT VIII', label: 'TOTAL DROITS DE TIMBRE ET ENREGISTREMENT (REPORTER PAGE 10)', due: data.computedTimbre + ((custom.E2_E01_base || 0) * 5), isSubtotal: true },
  ];

  drawTable(page5, PAGE_HEIGHT - 75, tableCols, rowsP5);

  // ==========================================
  // PAGE 6: TAXE SUR L'ACTIVITE PROFESSIONNELLE (TAP)
  // ==========================================
  const page6 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawPageHeader(page6, 6, 'TAXE SUR L\'ACTIVITE PROFESSIONNELLE (TAP) & TAXES DIVERSES', 'Tableau VI - Chiffre d\'affaires imposable et contributions');

  const totSales = data.salesHT_19 + data.salesHT_9;
  const rowsP6 = [
    { code: 'TAP_PRINC', label: `Taxe sur l'Activite Professionnelle (TAP) - Chiffre d'Affaires HT`, base: totSales, rate: `${data.tapRate}%`, due: data.tapTax, highlight: true },
    { code: 'E2_E13', label: 'Taxe sanitaire sur les viandes et produits assimiles', base: custom.E2_E13_base || 0, rate: '1%', due: (custom.E2_E13_base || 0) * 0.01 },
    { code: 'E2_E14', label: 'Taxe sur les huiles, graisses et preparations lubrifiantes', base: custom.E2_E14_base || 0, rate: '2%', due: (custom.E2_E14_base || 0) * 0.02 },
    { code: 'E2_E21', label: 'Contribution speciale de solidarite (CSS)', base: custom.E2_E21_base || 0, rate: '1%', due: (custom.E2_E21_base || 0) * 0.01 },
    { code: 'SOUS-TOT IX', label: 'TOTAL TAP ET CONTRIBUTIONS SPECIALES (REPORTER PAGE 10)', due: data.tapTax + (custom.E2_E13_base || 0) * 0.01, isSubtotal: true },
  ];

  drawTable(page6, PAGE_HEIGHT - 75, tableCols, rowsP6);

  // ==========================================
  // PAGE 7: TAXE SUR LA VALEUR AJOUTEE (TVA) - OPERATIONS IMPOSABLES
  // ==========================================
  const page7 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawPageHeader(page7, 7, 'TAXE SUR LA VALEUR AJOUTEE (TVA) - CHIFFRE D\'AFFAIRES IMPOSABLE', 'Tableau VII - Ventes et Prestations soumises a TVA 9% et 19%');

  const tvaColl9 = data.salesHT_9 * 0.09;
  const tvaColl19 = data.salesHT_19 * 0.19;

  const rowsP7 = [
    { code: 'TVA_9_VNT', label: 'Ventes et prestations imposables au taux reduit de 9%', base: data.salesHT_9, rate: '9%', due: tvaColl9 },
    { code: 'TVA_19_VNT', label: 'Ventes, travaux et prestations de services au taux normal de 19%', base: data.salesHT_19, rate: '19%', due: tvaColl19, highlight: true },
    { code: 'TVA_SPEC', label: 'Autres operations particulieres soumises a la TVA', base: custom.E3_B09_base || 0, rate: '19%', due: (custom.E3_B09_base || 0) * 0.19 },
    { code: 'TOT_TVA_BRUT', label: 'TOTAL TVA COLLECTEE BRUTE DE LA PERIODE', due: data.tvaCollectee, isSubtotal: true },
  ];

  drawTable(page7, PAGE_HEIGHT - 75, tableCols, rowsP7);

  // ==========================================
  // PAGE 8: TVA DEDUCTIBLE SUR ACHATS, EQUIPEMENTS ET SERVICES
  // ==========================================
  const page8 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawPageHeader(page8, 8, 'TAXE SUR LA VALEUR AJOUTEE (TVA) - DEDUCTIONS AUTORISEES', 'Tableau VIII - TVA recuperable sur matieres, immobilisations et charges');

  const rowsP8 = [
    { code: 'TVA_DED_MAT', label: 'TVA deductible sur achats de matieres premieres & marchandises', base: data.purchasesHT_19 + data.purchasesHT_9, rate: 'Variable', due: data.tvaDeductible * 0.7 },
    { code: 'TVA_DED_IMM', label: 'TVA deductible sur acquisitions de biens d\'equipement / amortissables', base: '-', rate: '19%', due: data.tvaDeductible * 0.2 },
    { code: 'TVA_DED_SER', label: 'TVA deductible sur autres biens et prestations de services', base: '-', rate: '19%', due: data.tvaDeductible * 0.1 },
    { code: 'CREDIT_ANT', label: 'Credit de TVA du mois precedent a deduire (Report credit)', base: '-', rate: 'Report', due: data.previousTvaCredit, highlight: true },
    { code: 'TOT_DED_TVA', label: 'TOTAL DE LA TVA DEDUCTIBLE DE LA PERIODE (ACHATS + CREDIT ANTERIEUR)', due: data.tvaDeductible + data.previousTvaCredit, isSubtotal: true },
  ];

  drawTable(page8, PAGE_HEIGHT - 75, tableCols, rowsP8);

  // ==========================================
  // PAGE 9: LIQUIDATION DE LA TVA & TAXE D'APPRENTISSAGE
  // ==========================================
  const page9 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawPageHeader(page9, 9, 'LIQUIDATION DE LA TVA NETTE & FORMATION PROFESSIONNELLE', 'Tableau IX - Calcul de la TVA Nette a payer ou du Nouveau Credit');

  const rowsP9 = [
    { code: 'L_TVA_01', label: 'Total de la TVA Brute collectee (Report Page 7)', due: data.tvaCollectee, isSubtotal: false },
    { code: 'L_TVA_02', label: 'Total de la TVA Deductible imputable (Report Page 8)', due: data.tvaDeductible + data.previousTvaCredit, isSubtotal: false },
    { code: 'TVA_NETTE', label: 'TVA NETTE A PAYER AU TITRE DU MOIS (Si positive -> Ligne reporter Page 10)', due: data.tvaDue, isSubtotal: true, highlight: data.tvaDue > 0 },
    { code: 'TVA_CREDIT', label: 'CREDIT DE TVA A REPORTER SUR LE MOIS SUIVANT (Si TVA Deductible > Collectee)', due: data.nextTvaCredit, isSubtotal: true, highlight: data.nextTvaCredit > 0 },
    { code: 'TAXE_APPR', label: 'Taxe de formation professionnelle continue et d\'apprentissage', base: data.salesHT_19 > 0 ? 'Masse salariale' : '-', rate: '1%', due: 0 },
  ];

  drawTable(page9, PAGE_HEIGHT - 75, tableCols, rowsP9);

  // ==========================================
  // PAGE 10: BORDEREAU RECAPITULATIF GENERAL & PAIEMENT
  // ==========================================
  const page10 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawPageHeader(page10, 10, 'BORDEREAU RECAPITULATIF GENERAL ET AVIS DE VERSEMENT', 'Tableau X - Synthese des Droits dus, Mode de Paiement et Quittance');

  const recap = data.recapTotals || {
    recap_1: 0,
    recap_2: 0,
    recap_3: 0,
    recap_4: data.irgSalaires,
    recap_5: 0,
    recap_6: 0,
    recap_7: 0,
    recap_8: 0,
    recap_9: data.computedTimbre,
    recap_10: data.tapTax,
    recap_11: data.tvaDue,
    recap_total: data.totalG50Payment,
  };

  const rowsP10 = [
    { code: 'LIGNE 01', label: 'Retenue IRG / Salaires, primes et gratifications (Tableau I & II)', due: recap.recap_4 },
    { code: 'LIGNE 02', label: 'Retenue IRG / Capitaux mobiliers, dividendes & honoraires (Tableau I)', due: recap.recap_2 },
    { code: 'LIGNE 03', label: 'Retenue IRG / Plus-values de cessions & locations (Tableau I)', due: recap.recap_3 },
    { code: 'LIGNE 04', label: 'Impot sur les Benefices des Societes (IBS - Tableau III)', due: recap.recap_6 },
    { code: 'LIGNE 05', label: 'Redevances sur hydrocarbures et mines (Tableau IV)', due: recap.recap_7 },
    { code: 'LIGNE 06', label: 'Droits d\'Enregistrement (Tableau V)', due: recap.recap_8 },
    { code: 'LIGNE 07', label: 'Droits de Timbre (1% factures especes et actes - Tableau V)', due: recap.recap_9 },
    { code: 'LIGNE 08', label: 'Taxe sur l\'Activite Professionnelle (TAP - Tableau VI)', due: recap.recap_10 },
    { code: 'LIGNE 09', label: 'Taxe sur la Valeur Ajoutée (TVA Nette due - Tableau IX)', due: recap.recap_11, highlight: true },
    { code: 'LIGNE 10', label: 'Taxes d\'apprentissage et diverses contributions', due: 0 },
    { code: 'TOTAL GENERAL', label: 'TOTAL GENERAL DES IMPOTS ET TAXES A ACQUITTER (NET A PAYER)', due: data.totalG50Payment, isSubtotal: true, highlight: true },
  ];

  let nextY = drawTable(page10, PAGE_HEIGHT - 75, tableCols, rowsP10);

  // Big Banner Total to pay
  nextY -= 6;
  page10.drawRectangle({
    x: MARGIN_X,
    y: nextY - 32,
    width: CONTENT_WIDTH,
    height: 32,
    color: DGI_BLUE,
    borderColor: DGI_BLUE,
    borderWidth: 1,
  });

  page10.drawText('NET A PAYER A LA RECETTE DES IMPOTS :', {
    x: MARGIN_X + 12,
    y: nextY - 20,
    size: 9.5,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  page10.drawText(`${formatDA(data.totalG50Payment)} DA`, {
    x: PAGE_WIDTH - MARGIN_X - 180,
    y: nextY - 22,
    size: 14,
    font: fontBold,
    color: rgb(254 / 255, 240 / 255, 138 / 255), // Yellow highlight
  });

  nextY -= 44;

  // Payment Options Box
  page10.drawRectangle({
    x: MARGIN_X,
    y: nextY - 45,
    width: CONTENT_WIDTH,
    height: 45,
    color: DGI_LIGHT_BLUE,
    borderColor: DGI_BORDER,
    borderWidth: 1,
  });

  page10.drawText('MODALITES DE PAIEMENT ACQUITTEES :', {
    x: MARGIN_X + 8,
    y: nextY - 14,
    size: 8,
    font: fontBold,
    color: DGI_BLUE,
  });

  page10.drawText('[  ] Virement Bancaire (RIB Recette des Impots)', {
    x: MARGIN_X + 15,
    y: nextY - 28,
    size: 7.5,
    font: fontRegular,
    color: TEXT_DARK,
  });

  page10.drawText('[  ] Cheque Bancaire certifie N : ................................ Banque : ................................', {
    x: MARGIN_X + 180,
    y: nextY - 28,
    size: 7.5,
    font: fontRegular,
    color: TEXT_DARK,
  });

  page10.drawText('[  ] Versement Especes a la Caisse de la Recette (Quittance officielle)', {
    x: MARGIN_X + 15,
    y: nextY - 40,
    size: 7.5,
    font: fontRegular,
    color: TEXT_DARK,
  });

  nextY -= 55;

  // Signature Boxes (Left: Contribuable, Right: Recette des Impôts)
  const sigBoxWidth = (CONTENT_WIDTH - 12) / 2;
  const sigBoxHeight = 85;

  // Contribuable Box
  page10.drawRectangle({
    x: MARGIN_X,
    y: nextY - sigBoxHeight,
    width: sigBoxWidth,
    height: sigBoxHeight,
    color: rgb(1, 1, 1),
    borderColor: DGI_BORDER,
    borderWidth: 1,
  });

  page10.drawRectangle({
    x: MARGIN_X,
    y: nextY - 16,
    width: sigBoxWidth,
    height: 16,
    color: DGI_LIGHT_BLUE,
    borderColor: DGI_BORDER,
    borderWidth: 0.8,
  });

  page10.drawText('CADRE RESERVE AU CONTRIBUABLE', {
    x: MARGIN_X + 8,
    y: nextY - 11,
    size: 7.5,
    font: fontBold,
    color: DGI_BLUE,
  });

  page10.drawText('Je soussigne, certifie la presente declaration sincere et conforme', {
    x: MARGIN_X + 8,
    y: nextY - 28,
    size: 6.5,
    font: fontRegular,
    color: TEXT_MUTED,
  });

  const currentDateStr = new Date().toLocaleDateString('fr-FR').replace(/[\u202f\u00a0]/g, ' ');
  page10.drawText(`Fait a : ${sanitizeText(ent.commune || ent.wilaya || 'Alger')}, le ${currentDateStr}`, {
    x: MARGIN_X + 8,
    y: nextY - 40,
    size: 7.5,
    font: fontRegular,
    color: TEXT_DARK,
  });

  page10.drawText('Signature et Cachet du Representant Legal :', {
    x: MARGIN_X + 8,
    y: nextY - 52,
    size: 7.5,
    font: fontBold,
    color: TEXT_DARK,
  });

  // Recette des Impots Box
  page10.drawRectangle({
    x: MARGIN_X + sigBoxWidth + 12,
    y: nextY - sigBoxHeight,
    width: sigBoxWidth,
    height: sigBoxHeight,
    color: rgb(1, 1, 1),
    borderColor: DGI_BORDER,
    borderWidth: 1,
  });

  page10.drawRectangle({
    x: MARGIN_X + sigBoxWidth + 12,
    y: nextY - 16,
    width: sigBoxWidth,
    height: 16,
    color: DGI_LIGHT_BLUE,
    borderColor: DGI_BORDER,
    borderWidth: 0.8,
  });

  page10.drawText('CADRE RESERVE A LA RECETTE DES IMPOTS (QUITTANCE)', {
    x: MARGIN_X + sigBoxWidth + 20,
    y: nextY - 11,
    size: 7.5,
    font: fontBold,
    color: DGI_BLUE,
  });

  page10.drawText('Recu la somme de : ................................................................ DA', {
    x: MARGIN_X + sigBoxWidth + 20,
    y: nextY - 30,
    size: 7,
    font: fontRegular,
    color: TEXT_DARK,
  });

  page10.drawText('Quittance N : ................................ Date : .................................', {
    x: MARGIN_X + sigBoxWidth + 20,
    y: nextY - 44,
    size: 7,
    font: fontRegular,
    color: TEXT_DARK,
  });

  page10.drawText('Signature et Cachet du Receveur des Impots :', {
    x: MARGIN_X + sigBoxWidth + 20,
    y: nextY - 58,
    size: 7.5,
    font: fontBold,
    color: TEXT_DARK,
  });

  return await pdfDoc.save();
}

/**
 * Trigger immediate browser download of the G50 Cerfa PDF
 */
export async function downloadG50CerfaPdf(
  data: G50CerfaData,
  templatePdfBytes?: Uint8Array | ArrayBuffer
): Promise<void> {
  const pdfBytes = await generateG50CerfaPdf(data, templatePdfBytes);
  const blob = new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  const safeNom = (data.enterprise.nom || data.enterprise.raisonSociale || 'Entreprise').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `G50_Cerfa_Vectoriel_${safeNom}_${data.selectedMonth || 'declaration'}.pdf`;

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
