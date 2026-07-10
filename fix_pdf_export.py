import re

content = open('src/components/G50.tsx').read()

new_export = """  const handleExportPDF = async () => {
    setIsExporting(true);
    
    const previousLayout = formLayout;
    const previousPage = officialPage;
    
    if (formLayout !== 'official') {
      setFormLayout('official');
    }
    if (officialPage !== 10) {
      setOfficialPage(10);
    }
    
    setTimeout(async () => {
      document.documentElement.classList.add("light");
      document.documentElement.classList.add("pdf-export-mode");
      try {
        const scale = 2; 
        const pdf = new jsPDF({
          orientation: "portrait",
          unit: "mm",
          format: "a4"
        });
        const pagesToExport = [1, 2, 3, 4, 5, 6, 7, 8, 9];
        let addedFirstPage = false;
        
        for (let i = 0; i < pagesToExport.length; i++) {
          const pageEl = document.getElementById(`g50-page-${pagesToExport[i]}`);
          if (!pageEl) continue;
          
          // Force styles for snapshot
          const originalTransform = pageEl.style.transform;
          const originalHeight = pageEl.style.height;
          pageEl.style.transform = "none"; 
          pageEl.style.height = "auto";
          
          // Use html2canvas instead of domtoimage as it is much more reliable
          const canvas = await html2canvas(pageEl, {
            scale: scale,
            useCORS: true,
            logging: false,
            backgroundColor: "#ffffff",
          });
          
          const imgData = canvas.toDataURL("image/jpeg", 0.95);
          
          pageEl.style.transform = originalTransform;
          pageEl.style.height = originalHeight;
          
          const pdfWidth = pdf.internal.pageSize.getWidth();
          const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
          
          if (addedFirstPage) {
            pdf.addPage();
          }
          pdf.addImage(imgData, "JPEG", 0, 0, pdfWidth, pdfHeight);
          addedFirstPage = true;
        }
        
        if (addedFirstPage) {
          pdf.save(`G50_${enterprise.nom}_${new Date().toISOString().split("T")[0]}.pdf`);
        }
      } catch(e) {
        console.error("PDF Export failed", e);
      }
      
      document.documentElement.classList.remove("light");
      document.documentElement.classList.remove("pdf-export-mode");
      
      setFormLayout(previousLayout);
      setOfficialPage(previousPage);
      setIsExporting(false);
    }, 500);
  };
  
  const handlePrint = () => {
    const previousLayout = formLayout;
    const previousPage = officialPage;
    
    if (formLayout !== 'official') {
      setFormLayout('official');
    }
    if (officialPage !== 10) {
      setOfficialPage(10);
    }
    
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        setFormLayout(previousLayout);
        setOfficialPage(previousPage);
      }, 500);
    }, 500);
  };"""

content = re.sub(
    r'  const handleExportPDF = async \(\) => \{.*?(?=  const handleRefill = \(\) => \{)',
    new_export + '\n',
    content,
    flags=re.DOTALL
)

open('src/components/G50.tsx', 'w').write(content)
