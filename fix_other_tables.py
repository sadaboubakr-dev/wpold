import re
content = open('src/components/G50.tsx').read()

# Make th/td smaller in print for regular tables
content = content.replace('px-4 py-2.5', 'px-4 py-2.5 print:py-0.5 print:px-2')
content = content.replace('px-4 py-2', 'px-4 py-2 print:py-0.5 print:px-2')
content = content.replace('print:text-black"', 'print:text-black print:text-[8px]"')
content = content.replace('print:text-zinc-800"', 'print:text-zinc-800 print:text-[8px]"')
content = content.replace('print:text-zinc-900"', 'print:text-zinc-900 print:text-[8px]"')
content = content.replace('print:bg-zinc-100 print:text-[#164e8c] print:border-[#164e8c]', 'print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c]')

open('src/components/G50.tsx', 'w').write(content)
