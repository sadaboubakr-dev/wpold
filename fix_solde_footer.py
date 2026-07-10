import re
content = open('src/components/G50.tsx').read()

def fix_row(row_str):
    # Add border classes to the columns in this row
    # Col 1 (w-14)
    row_str = re.sub(r'(<div className="w-14[^>]*?shrink-0[^>]*?text-center[^>]*?)(">)', r'\1 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center\2', row_str)
    
    # Col 2 (flex-1)
    row_str = re.sub(r'(<div className="flex-1 [^"]+text-left)")>', r'\1 flex items-center">', row_str)
    # sometimes there is no text-left, just find flex-1
    # row_str = re.sub(r'(<div className="flex-1 [^>]+)>', r'\1 flex items-center>', row_str)  # be careful
    
    # Let's do string replacement for safety
    
    return row_str

# 1. E3L60 row
old_E3L60 = """                <div className="flex bg-zinc-950/20 border-b border-zinc-850 text-[11px] py-1.5 print:border-[#164e8c] text-left">
                  <div className="w-14 shrink-0 text-center font-bold text-zinc-500">E3L60</div>
                  <div className="flex-1 px-3 font-medium text-zinc-400 print:text-zinc-700">B) - Montant global à déduire (1+2+3+4)</div>
                  <div className="w-40 shrink-0 text-end pr-6 font-mono text-xs text-zinc-400 print:text-black print:text-[7.5px]">
                    {E3L60_amt.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                  <div className="w-14 text-center shrink-0">-</div>
                  <div className="w-36 shrink-0 text-end pr-2 font-mono text-zinc-400 print:text-black print:text-[7.5px]">-</div>
                </div>"""

new_E3L60 = """                <div className="flex bg-zinc-950/20 border-b border-zinc-850 text-[11px] py-1.5 print:border-[#164e8c] text-left">
                  <div className="w-14 shrink-0 text-center font-bold text-zinc-500 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">E3L60</div>
                  <div className="flex-1 px-3 font-medium text-zinc-400 print:text-zinc-700 flex items-center">B) - Montant global à déduire (1+2+3+4)</div>
                  <div className="w-40 shrink-0 text-end px-2 font-mono text-xs text-zinc-400 print:text-black print:text-[7.5px] border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                    {E3L60_amt.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                  <div className="w-14 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                  <div className="w-36 shrink-0 text-end px-2 font-mono text-zinc-400 print:text-black print:text-[7.5px] border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">-</div>
                </div>"""

content = content.replace(old_E3L60, new_E3L60)

# 2. Sous Total 5 row
old_sub5 = """                <div className="flex bg-zinc-950/30 text-xs font-black text-zinc-300 py-2.5 pr-2 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0">5</div>
                  <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left">Sous Total 5 (Solde IRG Professionnel)</div>
                  <div className="w-40 shrink-0 text-end font-mono pr-2">
                    {customOfficialValues.E3L10_base.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                  <div className="w-14 shrink-0 text-center">-</div>
                  <div className="w-36 shrink-0 text-end font-mono pr-2 text-primary print:text-black print:text-[7.5px]">{p2_sub5.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>"""

new_sub5 = """                <div className="flex bg-zinc-950/30 text-xs font-black text-zinc-300 py-2.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">5</div>
                  <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left flex items-center">Sous Total 5 (Solde IRG Professionnel)</div>
                  <div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">
                    {customOfficialValues.E3L10_base.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                  <div className="w-14 shrink-0 text-center border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                  <div className="w-36 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] text-primary print:text-black print:text-[7.5px] flex items-center justify-end">{p2_sub5.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>"""

content = content.replace(old_sub5, new_sub5)
open('src/components/G50.tsx', 'w').write(content)
