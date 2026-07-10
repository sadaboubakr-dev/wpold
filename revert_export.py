import re
content = open('src/components/G50.tsx').read()

new_func = """  const handleExportPDF = async () => {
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
          
          const dataUrl = await domtoimage.toPng(pageEl, {
            quality: 0.98,
            bgcolor: "#ffffff",
            width: pageEl.clientWidth * scale,
            height: pageEl.clientHeight * scale,
            style: {
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              width: `${pageEl.clientWidth}px`,
              height: `${pageEl.clientHeight}px`
            }
          });
          
          const pdfWidth = pdf.internal.pageSize.getWidth();
          const pdfHeight = (pageEl.clientHeight * pdfWidth) / pageEl.clientWidth;
          
          if (addedFirstPage) {
            pdf.addPage();
          }
          pdf.addImage(dataUrl, "PNG", 0, 0, pdfWidth, pdfHeight);
          addedFirstPage = true;
        }
        
        if (addedFirstPage) {
          pdf.save(`G50_${enterprise.nom}_${new Date().toISOString().split("T")[0]}.pdf`);
        }
      } catch(e) {
        console.error("PDF Export failed", e);
      }
      
      document.documentElement.classList.remove("light");
      setFormLayout(previousLayout);
      setOfficialPage(previousPage);
      setIsExporting(false);
    }, 500);
  };"""

content = re.sub(
    r'  const handleExportPDF = async \(\) => \{.*?(?=  const handlePrint = \(\) => \{)',
    new_func + '\n',
    content,
    flags=re.DOTALL
)

open('src/components/G50.tsx', 'w').write(content)
