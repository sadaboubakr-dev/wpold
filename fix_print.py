import re
content = open('src/components/G50.tsx').read()

new_export = """  const handleExportPDF = () => {
    const previousLayout = formLayout;
    const previousPage = officialPage;
    
    setFormLayout('official');
    setOfficialPage(10);
    
    const afterPrint = () => {
      setFormLayout(previousLayout);
      setOfficialPage(previousPage);
      window.removeEventListener('afterprint', afterPrint);
    };
    window.addEventListener('afterprint', afterPrint);
    
    setTimeout(() => {
      window.print();
    }, 500);
  };
  
  const handlePrint = () => {
    handleExportPDF();
  };"""

content = re.sub(
    r'  const handleExportPDF = \(\) => \{.*?(?=  const handleRefill = \(\) => \{)',
    new_export + '\n',
    content,
    flags=re.DOTALL
)

open('src/components/G50.tsx', 'w').write(content)
