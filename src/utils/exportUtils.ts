// Cached promises for on-demand lazy loading
let pdfModulesPromise: Promise<{
  jsPDF: any;
  autoTable: any;
}> | null = null;

export const loadPdfModules = () => {
  if (!pdfModulesPromise) {
    pdfModulesPromise = Promise.all([
      import('jspdf'),
      import('jspdf-autotable')
    ]).then(([jspdfModule, autoTableModule]) => ({
      jsPDF: jspdfModule.jsPDF,
      autoTable: autoTableModule.default || autoTableModule
    })).catch(err => {
      pdfModulesPromise = null;
      throw err;
    });
  }
  return pdfModulesPromise;
};

let xlsxModulePromise: Promise<typeof import('xlsx')> | null = null;

export const loadXlsxModule = () => {
  if (!xlsxModulePromise) {
    xlsxModulePromise = import('xlsx').catch(err => {
      xlsxModulePromise = null;
      throw err;
    });
  }
  return xlsxModulePromise;
};

/**
 * Preloads export modules on user interaction (e.g. mouse hover over export button)
 * for instant zero-latency PDF/Excel generation.
 */
export const preloadExportModules = (type: 'pdf' | 'excel' | 'all' = 'all') => {
  try {
    if (type === 'pdf' || type === 'all') loadPdfModules();
    if (type === 'excel' || type === 'all') loadXlsxModule();
  } catch (_) {}
};

export interface ExportPdfOptions {
  orientation?: 'portrait' | 'landscape' | 'auto';
  subtitle?: string;
  themeColor?: [number, number, number]; // RGB
}

export const exportToPDF = async (
  title: string,
  columns: string[],
  data: any[][],
  filename: string,
  options?: ExportPdfOptions
): Promise<void> => {
  try {
    const { jsPDF, autoTable } = await loadPdfModules();

    // Determine optimal orientation automatically: wide tables (> 5 columns) benefit from landscape
    const autoOrientation = columns.length > 5 ? 'landscape' : 'portrait';
    const orientation = options?.orientation === 'auto' || !options?.orientation
      ? autoOrientation
      : options.orientation;

    const doc = new jsPDF({
      orientation,
      unit: 'mm',
      format: 'a4',
      compress: true
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const themeColor: [number, number, number] = options?.themeColor || [0, 150, 75]; // Algerian Compta Emerald

    // Set PDF document metadata
    doc.setProperties({
      title: title,
      subject: 'Export Comptable SCF - Algérie',
      creator: 'Compta Algérie',
      author: 'Compta Algérie SaaS'
    });

    // Decorative Top Accent Bar
    doc.setFillColor(themeColor[0], themeColor[1], themeColor[2]);
    doc.rect(0, 0, pageWidth, 3.5, 'F');

    // Header Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(24, 24, 27); // zinc-900
    doc.text(title, 14, 13);

    // Subtitle & Timestamp
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(113, 113, 122); // zinc-500
    const editionDate = new Date().toLocaleDateString('fr-DZ', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    const subtitleText = options?.subtitle
      ? `${options.subtitle} • Édité le ${editionDate}`
      : `Document certifié conforme SCF • Édité le ${editionDate}`;
    doc.text(subtitleText, 14, 18);

    // Identify numerical / currency columns for right alignment
    const columnStyles: Record<number, any> = {};
    columns.forEach((col, idx) => {
      const colLower = col.toLowerCase();
      const isNumeric = colLower.includes('débit') || 
                        colLower.includes('debit') || 
                        colLower.includes('crédit') || 
                        colLower.includes('credit') || 
                        colLower.includes('solde') || 
                        colLower.includes('total') || 
                        colLower.includes('montant') || 
                        colLower.includes('taux') || 
                        colLower.includes('%') || 
                        colLower.includes('da');

      if (isNumeric) {
        columnStyles[idx] = { halign: 'right' };
      }
    });

    // Generate table with fast rendering settings
    autoTable(doc, {
      startY: 23,
      head: [columns],
      body: data,
      theme: 'grid',
      styles: {
        fontSize: columns.length > 7 ? 7 : 8,
        cellPadding: 2,
        overflow: 'linebreak',
        font: 'helvetica'
      },
      headStyles: {
        fillColor: [15, 23, 42], // slate-900 header
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: columns.length > 7 ? 7.5 : 8.5
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252] // slate-50 alternating rows
      },
      columnStyles,
      margin: { left: 14, right: 14, bottom: 16 },
      didDrawPage: (dataHook: any) => {
        // Page footer with number
        const str = `Page ${dataHook.pageNumber}`;
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184); // slate-400
        doc.text(str, pageWidth - 14, pageHeight - 8, { align: 'right' });
        doc.text('Compta Algérie - Système Comptable Financier (SCF)', 14, pageHeight - 8);
      }
    });

    doc.save(`${filename}.pdf`);
  } catch (err) {
    console.error('Erreur exportToPDF:', err);
    throw err;
  }
};

export const exportToXLS = async (title: string, columns: string[], data: any[][], filename: string): Promise<void> => {
  try {
    const XLSX = await loadXlsxModule();
    const ws = XLSX.utils.aoa_to_sheet([[title], [], columns, ...data]);
    
    // Auto column widths
    const colWidths = columns.map((col, i) => {
      let maxLen = col.length;
      data.slice(0, 50).forEach(row => {
        const val = row[i] ? String(row[i]) : '';
        if (val.length > maxLen) maxLen = val.length;
      });
      return { wch: Math.min(Math.max(maxLen + 2, 10), 45) };
    });
    ws['!cols'] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Données");
    XLSX.writeFile(wb, `${filename}.xlsx`);
  } catch (err) {
    console.error('Erreur exportToXLS:', err);
    throw err;
  }
};

export const exportToCSV = async (columns: string[], data: any[][], filename: string): Promise<void> => {
  try {
    const XLSX = await loadXlsxModule();
    const ws = XLSX.utils.aoa_to_sheet([columns, ...data]);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `${filename}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  } catch (err) {
    console.error('Erreur exportToCSV:', err);
    throw err;
  }
};

