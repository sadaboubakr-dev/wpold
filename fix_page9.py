import re
content = open('src/components/G50.tsx').read()

old_p9_header = """              <div className="flex bg-zinc-950/80 border-b border-zinc-850 text-[10px] font-black text-zinc-400 uppercase tracking-wider py-2.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Ligne</div>
                <div className="flex-1 px-3 text-left flex items-center">Nature des taxes et impôts liquidés</div>
                <div className="w-40 text-center shrink-0">Compte d'Imputation</div>
                <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Montant net à payer (DA)</div>
              </div>"""

new_p9_header = """              <div className="flex bg-zinc-950/80 border-b border-zinc-850 text-[10px] font-black text-zinc-400 uppercase tracking-wider py-2.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Ligne</div>
                <div className="flex-1 px-3 text-left flex items-center">Nature des taxes et impôts liquidés</div>
                <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Compte d'Imputation</div>
                <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Montant net à payer (DA)</div>
              </div>"""

content = content.replace(old_p9_header, new_p9_header)

def fix_p9_row(match):
    row = match.group(0)
    # Ligne col
    row = re.sub(r'(<div className="w-14 shrink-0 font-bold text-center text-zinc-400)">', r'\1 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">', row)
    
    # Nature col
    row = re.sub(r'(<div className="flex-1 px-3 font-semibold text-zinc-350 print:text-zinc-900 print:text-\[7.5px\])">', r'\1 flex items-center">', row)
    
    # Compte col
    row = re.sub(r'(<div className="w-40 shrink-0 text-center font-mono text-zinc-500)">', r'\1 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">', row)
    
    # Montant col
    row = re.sub(r'(<div className="w-36 shrink-0 text-end pr-2 font-mono text-xs font-black text-zinc-200 print:text-black print:text-\[7.5px\])">', r'<div className="w-36 shrink-0 text-end px-2 font-mono text-xs font-black text-zinc-200 print:text-black print:text-[7.5px] border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">', row)
    return row

p9_pattern = re.compile(r'<div className="flex border-b border-zinc-850 text-\[11px\] py-2 print:py-0 print:border-\[\#164e8c\] text-left">.*?</div>\n\s*</div>', re.DOTALL)
content = p9_pattern.sub(fix_p9_row, content)

open('src/components/G50.tsx', 'w').write(content)
