import re
content = open('src/components/G50.tsx').read()

# We look for `<div className="flex bg-zinc-950/30 text-xs font-black text-zinc-300 py-2.5 pr-2 print:border-[#164e8c] print:text-black print:text-[7.5px]"`
# Note: we might have replaced some with pr-0 in earlier steps, but we can just use a regex for the container

def fix_subtotal_row(match):
    full_str = match.group(0)
    
    # We only modify if it contains a `flex-1` with "Sous Total" or "Total"
    if "Total" not in full_str:
        return full_str
        
    # Replace the container's pr-2 to pr-0
    full_str = full_str.replace("pr-2 print:border", "pr-0 print:border")
    
    # Col 1 (w-14)
    full_str = re.sub(r'(<div className="w-14 text-center shrink-0)">', r'\1 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">', full_str)
    
    # Col 2 (flex-1)
    full_str = re.sub(r'(<div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left)">', r'\1 flex items-center">', full_str)
    
    # Col 3 (w-40)
    full_str = re.sub(r'(<div className="w-40 shrink-0 text-end font-mono pr-2)">', r'<div className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end">', full_str)
    
    # Col 4 (w-14)
    full_str = re.sub(r'(<div className="w-14 shrink-0 text-center)">', r'\1 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">', full_str)
    
    # Col 5 (w-36)
    full_str = re.sub(r'(<div className="w-36 shrink-0 text-end font-mono pr-2 text-primary print:text-black print:text-\[7.5px\])">', r'<div className="w-36 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] text-primary print:text-black print:text-[7.5px] flex items-center justify-end">', full_str)
    
    return full_str

pattern = re.compile(r'<div className="flex bg-zinc-950/30[^>]*>.*?</div>\n\s*</div>', re.DOTALL)
content = pattern.sub(fix_subtotal_row, content)

open('src/components/G50.tsx', 'w').write(content)

