import re
content = open('src/components/G50.tsx').read()

# 1. Fix main headers for page 1
old_header_p1 = """              <div className="flex bg-zinc-950/80 border-b border-zinc-800 text-[10px] font-black text-zinc-400 uppercase tracking-wider py-2.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                <div className="w-14 text-center shrink-0">Code</div>
                <div className="flex-1 px-3 text-left">Catégorie de revenus soumis à la retenue à la source (IRG)</div>
                <div className="w-40 text-end shrink-0 pr-4">Revenus imposables</div>
                <div className="w-14 text-center shrink-0">Taux</div>
                <div className="w-36 text-end shrink-0 pr-4">Montants à payer (DA)</div>
              </div>"""

new_header_p1 = """              <div className="flex bg-zinc-950/80 border-b border-zinc-850 text-[10px] font-black text-zinc-400 uppercase tracking-wider py-2.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Code</div>
                <div className="flex-1 px-3 text-left flex items-center">Catégorie de revenus soumis à la retenue à la source (IRG)</div>
                <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Revenus imposables</div>
                <div className="w-14 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Taux</div>
                <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Montants à payer (DA)</div>
              </div>"""
content = content.replace(old_header_p1, new_header_p1)

# 2. Fix Sub-totals matching regex
# Example pattern: 
# <div className="flex bg-zinc-950/30 border-b border-zinc-850 text-xs font-black text-zinc-300 py-2.5 pr-2 print:border-[#164e8c] print:text-black print:text-[7.5px]">
#                 <div className="w-14 text-center shrink-0">1</div>
#                 <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-zinc-400 print:text-black text-left">Sous Total A (Prestations Etrangères)</div>
#                 <div className="w-40 shrink-0 text-end font-mono pr-2">
#                   ...
#                 </div>
#                 <div className="w-14 shrink-0 text-center">-</div>
#                 <div className="w-36 shrink-0 text-end font-mono pr-2 text-primary print:text-black print:text-[7.5px]">{p1_sub1.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
#               </div>

def fix_subtotal(match):
    full_match = match.group(0)
    # Rebuild it with borders
    parts = full_match.split('<div')
    
    # parts[1] is the parent div wrapper
    if 'flex' in parts[1] and 'w-14' in parts[2] and 'flex-1' in parts[3] and 'w-40' in parts[4]:
        # it's a subtotal row or total row
        new_row = f"<div{parts[1]}"
        
        # Col 1 (Number)
        p2 = parts[2].replace('className="', 'className="border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center ')
        new_row += f"<div{p2}"
        
        # Col 2 (Text)
        p3 = parts[3].replace('className="', 'className="flex items-center ')
        new_row += f"<div{p3}"
        
        # Col 3 (Base)
        p4 = parts[4].replace('className="', 'className="border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end ')
        new_row += f"<div{p4}"
        
        # Col 4 (Taux or dash)
        if len(parts) > 5 and 'w-14' in parts[5]:
             p5 = parts[5].replace('className="', 'className="border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center ')
             new_row += f"<div{p5}"
             
        # Col 5 (Amount)
        if len(parts) > 6 and 'w-36' in parts[6]:
             p6 = parts[6].replace('className="', 'className="border-l border-zinc-850 px-2 print:border-[#164e8c] flex items-center justify-end ')
             new_row += f"<div{p6}"
             
        if len(parts) > 7:
            for extra in parts[7:]:
                new_row += f"<div{extra}"
                
        return new_row
    
    return full_match

# We use regex to find all flex rows that look like subtotals or totals in the table
# A good heuristic is className="flex bg-zinc-950/30 ...
subtotal_pattern = re.compile(r'<div className="flex bg-zinc-950/30[^>]+>.*?(?=<div className="bg-zinc-900|</div>\n              </div>)', re.DOTALL)
# Actually, it's safer to just replace them manually or write a precise script for the 3 subtotal rows and the total row on page 1.

open('src/components/G50.tsx', 'w').write(content)
