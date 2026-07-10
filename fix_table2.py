import re
content = open('src/components/G50.tsx').read()

old_header_p2 = """                <div className="flex bg-zinc-950/80 border-b border-zinc-800 text-[10px] font-black text-zinc-400 uppercase tracking-wider py-2.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0">Code</div>
                  <div className="flex-1 px-3 text-left">Désignation des traitements et indemnités</div>
                  <div className="w-40 text-end shrink-0 pr-4">Bases de calcul</div>
                  <div className="w-14 text-center shrink-0">Tarif</div>
                  <div className="w-36 text-end shrink-0 pr-4">Montant dû (DA)</div>
                </div>"""

new_header_p2 = """                <div className="flex bg-zinc-950/80 border-b border-zinc-850 text-[10px] font-black text-zinc-400 uppercase tracking-wider py-2.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Code</div>
                  <div className="flex-1 px-3 text-left flex items-center">Désignation des traitements et indemnités</div>
                  <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Bases de calcul</div>
                  <div className="w-14 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Tarif</div>
                  <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Montant dû (DA)</div>
                </div>"""

content = content.replace(old_header_p2, new_header_p2)

# Now fix the subtotals manually to ensure they get correct borders
# In page 1, we have:
# Sous Total A (Prestations Etrangères)
# Sous Total B (Capitaux Mobiliers)
# Sous Total C (Revenus Locatifs)
# Total Retenue à la source (IRG) (1+2+3)
# Sous Total 4 (Traitements et Salaires)
# Solde de liquidation IRG / Professionnel - This one is different

def fix_subtotal(search_text):
    global content
    idx = content.find(search_text)
    if idx == -1: return
    
    # find the start of this row
    start_idx = content.rfind('<div className="flex bg-zinc-950/30', 0, idx)
    end_idx = content.find('</div>\n              </div>', start_idx) + 6 # end of row
    
    if start_idx == -1 or end_idx == -1: return
    
    row = content[start_idx:end_idx]
    
    # Add border classes to the columns in this row
    # Col 1 (w-14) -> add border-r flex items-center justify-center
    row = re.sub(r'(<div className="w-14 text-center shrink-0)">', r'\1 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">', row)
    
    # Col 2 (flex-1) -> add flex items-center
    row = re.sub(r'(<div className="flex-1 [^"]+text-left)">', r'\1 flex items-center">', row)
    
    # Col 3 (w-40) -> add border-l flex items-center justify-end
    row = re.sub(r'(<div className="w-40 shrink-0 text-end [^"]+)">', r'\1 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">', row)
    
    # Col 4 (w-14) -> add border-l flex items-center justify-center
    row = re.sub(r'(<div className="w-14 shrink-0 text-center)">', r'\1 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">', row)
    
    # Col 5 (w-36) -> add border-l flex items-center justify-end
    row = re.sub(r'(<div className="w-36 shrink-0 text-end [^"]+)">', r'\1 border-l border-zinc-850 px-2 print:border-[#164e8c] flex items-center justify-end">', row)
    
    content = content[:start_idx] + row + content[end_idx:]

fix_subtotal('Sous Total A')
fix_subtotal('Sous Total B')
fix_subtotal('Sous Total C')
fix_subtotal('Total Retenue à la source (IRG)')
fix_subtotal('Sous Total 4')

# Finally check "Solde de liquidation IRG / Professionnel" table
# It has columns: 120 (Désignation), 40 (Droits), 14 (-), 36 (A Payer)
# Let's verify it before modifying.
open('src/components/G50.tsx', 'w').write(content)

