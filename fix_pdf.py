import re

content = open('src/components/G50.tsx').read()

new_export = """  const handleExportPDF = () => {
    const previousLayout = formLayout;
    const previousPage = officialPage;
    
    setFormLayout('official');
    setOfficialPage(10);
    
    setTimeout(() => {
      window.print();
      
      setTimeout(() => {
        setFormLayout(previousLayout);
        setOfficialPage(previousPage);
      }, 100);
    }, 600);
  };
  
  const handlePrint = () => {
    handleExportPDF();
  };"""

content = re.sub(
    r'  const handleExportPDF = async \(\) => \{.*?(?=  const handleRefill = \(\) => \{)',
    new_export + '\n',
    content,
    flags=re.DOTALL
)

open('src/components/G50.tsx', 'w').write(content)
