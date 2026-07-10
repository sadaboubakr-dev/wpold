import re
content = open('src/components/G50.tsx').read()

def fix_header(match):
    full_str = match.group(0)
    # Col 1 (Code)
    full_str = re.sub(r'(<div className="w-14 text-center shrink-0)">', r'\1 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">', full_str)
    # Col 2 (Desc)
    full_str = re.sub(r'(<div className="flex-1 px-3 text-left)">', r'\1 flex items-center">', full_str)
    # Col 3 (Base)
    full_str = re.sub(r'(<div className="w-40 text-end shrink-0 pr-4)">', r'<div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">', full_str)
    # Col 4 (Taux)
    full_str = re.sub(r'(<div className="w-14 text-center shrink-0)">', r'\1 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">', full_str)
    # Col 5 (Montant)
    full_str = re.sub(r'(<div className="w-36 text-end shrink-0 pr-4)">', r'<div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">', full_str)
    
    # fix border-b in the container wrapper just in case
    full_str = full_str.replace('border-b border-zinc-800', 'border-b border-zinc-850')
    
    return full_str

pattern = re.compile(r'<div className="flex bg-zinc-950/80 border-b border-zinc-8(?:00|50) text-\[10px\] font-black text-zinc-400 uppercase tracking-wider py-2.5 print:py-0.5 print:bg-\[\#f0f5fa\] print:text-\[\#164e8c\] print:border-\[\#164e8c\] print:text-\[7.5px\]">.*?</div>\n\s*</div>', re.DOTALL)

new_content = pattern.sub(fix_header, content)

open('src/components/G50.tsx', 'w').write(new_content)
