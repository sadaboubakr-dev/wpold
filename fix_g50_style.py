import re

content = open('src/components/G50.tsx').read()

# 1. Replace the export function to use window.print()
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
    
    setTimeout(() => {
      window.print();
      
      setTimeout(() => {
        setFormLayout(previousLayout);
        setOfficialPage(previousPage);
        setIsExporting(false);
      }, 500);
    }, 500);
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


# 2. Replace the compact header block on Page 1 with the exact PDF layout
new_id_block = """            <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850/60 print:bg-transparent print:border-[#164e8c] print:border-2 text-left mb-4">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mb-3">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[10px] print:text-black">NIF :</span>
                  {renderCharBoxes(enterprise.nif || '123456789012345', 15)}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[10px] print:text-black">FORME JURIDIQUE :</span>
                  {renderCharBoxes('SARL', 3)}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[10px] print:text-black">ARTICLE D'IMPOSITION :</span>
                  {renderCharBoxes(enterprise.ai || '16032456789', 11)}
                </div>
              </div>
              
              <div className="flex items-center gap-2 mb-4">
                <span className="font-bold text-[10px] print:text-black">NIN:</span>
                {renderCharBoxes(enterprise.nis || '999999999999999', 15)}
              </div>
              
              <div className="space-y-4 text-[11px] font-bold text-zinc-400 print:text-black">
                <div className="flex justify-between items-end border-b border-dotted border-zinc-600 print:border-black pb-1 relative">
                  <span>M. <span className="font-extrabold text-white print:text-black text-sm ml-4">{enterprise.nom}</span></span>
                  <span>السيد (ة) :</span>
                  <div className="absolute top-full left-10 right-10 flex justify-between text-[8px] font-normal text-zinc-500 print:text-black mt-0.5">
                    <span>(nom et prénom - raison sociale)</span>
                    <span>(الاسم و اللقب - اسم الشركة)</span>
                  </div>
                </div>
                
                <div className="flex justify-between items-end border-b border-dotted border-zinc-600 print:border-black pb-1 pt-2">
                  <span>Activité/Profession: <span className="text-white print:text-black text-sm ml-4">Services du Numérique / Conseil</span></span>
                  <span>النشاط أو المهنة:</span>
                </div>
                
                <div className="flex justify-between items-end border-b border-dotted border-zinc-600 print:border-black pb-1">
                  <span>Adresse : <span className="text-white print:text-black text-sm ml-4">{enterprise.adresse || 'Cité des 500 Logements, Alger'}</span></span>
                  <span>العنوان:</span>
                </div>
              </div>
            </div>"""

content = re.sub(
    r'            <div className="bg-zinc-950/40 p-1\.5 rounded-xl border border-zinc-850/60 space-y-1 print:bg-transparent print:border-\[#164e8c\] print:border-\[1\.5px\] text-left">.*?</div>\n            </div>',
    new_id_block,
    content,
    flags=re.DOTALL
)

# 3. Ensure proper margins and size for the official print container
# The user wants "make it smaller", we can adjust print scaling slightly or ensure it fits perfectly.
content = content.replace('className="lg:col-span-3 space-y-6 print:w-full print:p-0"', 'className="lg:col-span-3 space-y-6 print:w-full print:p-0 print:text-[10px]"')

open('src/components/G50.tsx', 'w').write(content)

