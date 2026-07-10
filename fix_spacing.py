import re
content = open('src/components/G50.tsx').read()

# 1. Page container spacing
content = content.replace('<div className="space-y-6">', '<div className="space-y-6 print:space-y-2">')

# 2. Header grid spacing
content = content.replace('<div className="grid grid-cols-3 gap-2 pb-4">', '<div className="grid grid-cols-3 gap-2 pb-4 print:pb-1 print:gap-1">')

# 3. NIF block spacing
content = content.replace('<div className="bg-zinc-950/40 p-2 rounded-2xl border border-zinc-850/60 space-y-2 print:bg-transparent print:border-zinc-300 text-left">', '<div className="bg-zinc-950/40 p-2 rounded-2xl border border-zinc-850/60 space-y-2 print:space-y-0.5 print:bg-transparent print:border-[#164e8c] print:border-2 text-left print:mb-1">')

# 4. Gaps inside NIF block
content = content.replace('<div className="grid grid-cols-1 lg:grid-cols-2 gap-4">', '<div className="grid grid-cols-1 lg:grid-cols-2 gap-4 print:gap-1">')
content = content.replace('<div className="grid grid-cols-1 md:grid-cols-3 gap-4">', '<div className="grid grid-cols-1 md:grid-cols-3 gap-4 print:gap-1">')
content = content.replace('<div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">', '<div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:gap-1 pt-1 print:pt-0">')

# 5. Some vertical padding in the first page tables
content = content.replace('py-2.5 print:bg-zinc-100', 'py-2.5 print:py-1 print:bg-zinc-100')
content = content.replace('py-2 print:border-zinc-300', 'py-2 print:py-0.5 print:border-zinc-300')
content = content.replace('py-1 flex items-center print:border-zinc-300', 'py-1 flex items-center print:py-0 print:border-zinc-300')

open('src/components/G50.tsx', 'w').write(content)
