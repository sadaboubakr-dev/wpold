import re
content = open('src/components/G50.tsx').read()

# Replace import
content = content.replace("import html2pdf from 'html2pdf.js';", "import { toJpeg } from 'html-to-image';\nimport { jsPDF } from 'jspdf';")

# Replace handleExportPDF
new_export = """  const handleExportPDF = async () => {
    setIsExporting(true);
    
    // We need to render the print container correctly
    const container = document.getElementById('g50-print-container');
    if (!container) {
      setIsExporting(false);
      return;
    }
    
    // Temporarily make it visible if it's hidden
    const wasHidden = container.classList.contains('hidden');
    if (wasHidden) {
      container.classList.remove('hidden');
      container.classList.add('block');
    }
    
    // Add print class for styling during export
    document.documentElement.classList.add("pdf-export-mode");
    
    try {
      // Small delay to let browser apply CSS
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      let firstPage = true;
      for (let p = 1; p <= 9; p++) {
        const pageElement = document.getElementById(`g50-page-${p}`);
        if (!pageElement) continue;
        
        // We use html-to-image to bypass html2canvas oklab parsing bug
        const dataUrl = await toJpeg(pageElement, {
          quality: 0.98,
          backgroundColor: '#ffffff',
          pixelRatio: 2 // for better resolution
        });
        
        if (!firstPage) {
          pdf.addPage();
        }
        firstPage = false;
        
        const margin = 10;
        const availableWidth = pdfWidth - 2 * margin;
        
        const imgProps = pdf.getImageProperties(dataUrl);
        const imgRatio = imgProps.height / imgProps.width;
        const renderHeight = availableWidth * imgRatio;
        
        pdf.addImage(dataUrl, 'JPEG', margin, margin, availableWidth, renderHeight);
      }
      
      const filename = `G50_${enterprise.nom}_${new Date().toISOString().split('T')[0]}.pdf`;
      pdf.save(filename);
      
    } catch (e) {
      console.error("Erreur lors de l'export PDF:", e);
    }
    
    // Cleanup
    document.documentElement.classList.remove("pdf-export-mode");
    if (wasHidden) {
      container.classList.remove('block');
      container.classList.add('hidden');
    }
    
    setIsExporting(false);
  };
  
  const handlePrint = () => {
    window.print();
  };"""

content = re.sub(
    r'  const handleExportPDF = async \(\) => \{.*?(?=  const handleRefill = \(\) => \{)',
    new_export + '\n',
    content,
    flags=re.DOTALL
)

open('src/components/G50.tsx', 'w').write(content)
