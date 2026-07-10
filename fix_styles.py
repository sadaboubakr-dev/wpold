content = open('src/components/G50.tsx').read()

# Replace border-zinc-300 in print with the official blue color
content = content.replace('print:border-zinc-300', 'print:border-[#164e8c] print:border-[1.5px]')
content = content.replace('print:border-zinc-400', 'print:border-[#164e8c]')

# For text, the official form has black text mostly, but some headers are bold.
# The table headers in the official form are often light blue or just have blue borders.
content = content.replace('print:bg-zinc-100', 'print:bg-[#f0f5fa] print:text-[#164e8c]')

# The user targeted this element:
# <div className="bg-zinc-950/40 p-2 rounded-2xl border border-zinc-850/60 space-y-2 print:bg-transparent print:border-[#164e8c] print:border-[1.5px] text-left">
# Let's make sure it has rounded corners in print too, and a solid border.
# The official form has thick rounded borders for the outer sections.
content = content.replace('print:bg-transparent print:border-[#164e8c] print:border-[1.5px] text-left', 'print:bg-transparent print:border-[#164e8c] print:border-2 text-left')

# Also, the user previously added some css in src/index.css to remove borders on print.
# I need to undo that because the user now wants "sans changement des table ou bien du style officiel"
