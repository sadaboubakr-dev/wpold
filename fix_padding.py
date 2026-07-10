import re
content = open('src/components/G50.tsx').read()

# Replace all occurrences of:
# className="w-40 shrink-0 text-end font-mono pr-2 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end"
# with:
# className="w-40 shrink-0 text-end font-mono px-2 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end"

content = content.replace('pr-2 border-l border-zinc-850', 'px-2 border-l border-zinc-850')
open('src/components/G50.tsx', 'w').write(content)
