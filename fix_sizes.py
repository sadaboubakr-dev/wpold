import re
content = open('src/components/G50.tsx').read()

# 1. Fix renderCharBoxes size
old_char_boxes = """      <div className="flex gap-0.5 md:gap-1">
        {chars.map((c, i) => (
          <span key={i} className="w-4.5 h-5 md:w-5 md:h-6 flex items-center justify-center border border-zinc-700 bg-zinc-950 font-mono text-[9px] md:text-xs font-black text-primary print:border-zinc-400 print:bg-white print:text-black print:text-[7.5px]">
            {c.trim() === '' ? '\u00A0' : c}
          </span>
        ))}
      </div>"""

new_char_boxes = """      <div className="flex gap-[1px]">
        {chars.map((c, i) => (
          <span key={i} className="w-[14px] h-[18px] md:w-4 md:h-[20px] flex items-center justify-center border border-zinc-700 bg-zinc-950 font-mono text-[9px] md:text-[10px] font-black text-primary print:border-zinc-400 print:bg-white print:text-black print:text-[7px]">
            {c.trim() === '' ? '\u00A0' : c}
          </span>
        ))}
      </div>"""
content = content.replace(old_char_boxes, new_char_boxes)

# 2. Fix labels for NIF, NIS, Forme Juridique, Article d'Imposition
content = content.replace('text-[10px] font-black text-zinc-500 uppercase tracking-wider">NIF', 'text-[9px] font-black text-zinc-500 uppercase tracking-wider">NIF')
content = content.replace('text-[10px] font-black text-zinc-500 uppercase tracking-wider">NIS', 'text-[9px] font-black text-zinc-500 uppercase tracking-wider">NIS')
content = content.replace('text-[10px] font-black text-zinc-500 uppercase mb-1">Forme Juridique', 'text-[9px] font-black text-zinc-500 uppercase mb-1">Forme Juridique')
content = content.replace('text-[10px] font-black text-zinc-500 uppercase mb-1">Article d\'Imposition', 'text-[9px] font-black text-zinc-500 uppercase mb-1">Article d\'Imposition')
# Profession / Adresse / Nom
content = content.replace('text-[10px] font-bold text-zinc-500 uppercase block">Profession', 'text-[9px] font-bold text-zinc-500 uppercase block">Profession')
content = content.replace('text-[10px] font-bold text-zinc-500 uppercase block">M. (nom', 'text-[9px] font-bold text-zinc-500 uppercase block">M. (nom')
content = content.replace('text-[10px] font-bold text-zinc-500 uppercase block">Adresse', 'text-[9px] font-bold text-zinc-500 uppercase block">Adresse')

# 3. Fix tables size
# Headers: py-2.5 -> py-1.5
content = content.replace('text-[10px] font-black text-zinc-400 uppercase tracking-wider py-2.5', 'text-[9px] font-black text-zinc-400 uppercase tracking-wider py-1.5')
# Subtotals: py-2.5 -> py-1.5, text-xs -> text-[11px]
content = content.replace('text-xs font-black text-zinc-300 py-2.5', 'text-[11px] font-black text-zinc-300 py-1.5')
content = content.replace('text-xs font-black text-[#007A3D] py-3', 'text-[11px] font-black text-[#007A3D] py-2')

# renderOfficialRow
# text-[11px] -> text-[10px]
content = content.replace('className="flex border-b border-zinc-850 text-[11px]', 'className="flex border-b border-zinc-850 text-[10px]')
# py-1.5 -> py-1
content = content.replace('className="flex-1 px-3 py-1.5 font-medium', 'className="flex-1 px-3 py-1 font-medium')
# input py-1 -> py-0.5
content = content.replace('rounded-lg py-1 px-2 text-end', 'rounded-lg py-0.5 px-2 text-end')
# amount py-1 -> py-0.5
content = content.replace('px-2 py-1 flex items-center justify-end font-mono text-xs', 'px-2 py-0.5 flex items-center justify-end font-mono text-[11px]')

# E3L60 py-1.5 -> py-1
content = content.replace('text-[11px] py-1.5 print:border-[#164e8c]', 'text-[10px] py-1 print:border-[#164e8c]')

# Recap rows in page 9: py-2 -> py-1
content = content.replace('text-[11px] py-2 print:py-0 print:border-[#164e8c]', 'text-[10px] py-1 print:py-0 print:border-[#164e8c]')

open('src/components/G50.tsx', 'w').write(content)
