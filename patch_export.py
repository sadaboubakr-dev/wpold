import re
content = open('src/components/G50.tsx').read()

# Add import if not present
if "import html2pdf" not in content:
    content = content.replace("import React,", "import html2pdf from 'html2pdf.js';\nimport React,")

# Replace handleExportPDF
new_export = """  const handleExportPDF = async () => {
    setIsExporting(true);
    
    // We need to render the print container correctly
    const element = document.getElementById('g50-print-container');
    if (!element) {
      setIsExporting(false);
      return;
    }
    
    // Temporarily make it visible if it's hidden
    const wasHidden = element.classList.contains('hidden');
    if (wasHidden) {
      element.classList.remove('hidden');
      element.classList.add('block');
    }
    
    // Add print class for styling during export
    document.documentElement.classList.add("pdf-export-mode");
    
    try {
      const opt = {
        margin:       [10, 10, 10, 10], // top, left, bottom, right
        filename:     `G50_${enterprise.nom}_${new Date().toISOString().split('T')[0]}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, logging: false },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };
      
      await html2pdf().set(opt).from(element).save();
    } catch (e) {
      console.error("Erreur lors de l'export PDF:", e);
    }
    
    // Cleanup
    document.documentElement.classList.remove("pdf-export-mode");
    if (wasHidden) {
      element.classList.remove('block');
      element.classList.add('hidden');
    }
    
    setIsExporting(false);
  };
  
  const handlePrint = () => {
    window.print();
  };"""

content = re.sub(
    r'  const handleExportPDF = \(\) => \{.*?(?=  const handleRefill = \(\) => \{)',
    new_export + '\n',
    content,
    flags=re.DOTALL
)

open('src/components/G50.tsx', 'w').write(content)
