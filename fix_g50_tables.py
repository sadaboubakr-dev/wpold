import re
content = open('src/components/G50.tsx').read()

# Make rows smaller
content = content.replace('text-[11px] hover:bg-zinc-900/10 print:hover:bg-transparent print:border-zinc-300', 'text-[11px] print:text-[8px] hover:bg-zinc-900/10 print:hover:bg-transparent print:border-[#164e8c]')
content = content.replace('print:py-0.5 print:border-zinc-300', 'print:py-0 print:border-[#164e8c]')
content = content.replace('print:text-zinc-900 flex flex-col justify-center text-left', 'print:text-[#164e8c] print:font-bold flex flex-col justify-center text-left print:leading-tight')
content = content.replace('font-mono text-xs font-black pr-2 text-zinc-400 print:text-black', 'font-mono text-xs font-black pr-2 text-zinc-400 print:text-black print:text-[9px]')
content = content.replace('font-mono text-xs font-bold text-emerald-400', 'font-mono text-xs font-bold text-emerald-400 print:text-[9px]')
content = content.replace('font-mono text-xs font-black text-white print:text-black print:border-zinc-300', 'font-mono text-xs font-black text-white print:text-black print:border-[#164e8c] print:text-[9px]')

# And header tables
content = content.replace('text-[10px] font-black text-zinc-400 uppercase tracking-wider py-2.5 print:py-1 print:bg-zinc-100 print:text-zinc-900 print:border-zinc-300', 'text-[10px] font-black text-zinc-400 uppercase tracking-wider py-2.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[8px]')
content = content.replace('print:text-zinc-900 print:border-zinc-300', 'print:text-[#164e8c] print:border-[#164e8c]')

# We should also replace the remaining border-zinc-300 to border-[#164e8c] for the official style
content = content.replace('print:border-zinc-300', 'print:border-[#164e8c]')
content = content.replace('border border-zinc-800 rounded-2xl overflow-hidden print:border-[#164e8c]', 'border border-zinc-800 rounded-2xl overflow-hidden print:border-[#164e8c] print:border-[1.5px]')
content = content.replace('print:border-[#007A3D]', 'print:border-[#164e8c]')

# For "correction problem d exportation pdf" -> let's revert back to jsPDF export because they want a PDF downloaded? Or maybe the CSS changes made it so window.print() is better, but maybe they want the actual PDF generation back.
# If they want the PDF generation back, let's restore it with `jsPDF` and `domtoimage` (using jpeg for smaller size as I did earlier, or html2canvas for better reliability).
# Actually, the user says "correction problem d exportation pdf". Earlier I used jsPDF and they said there was an issue. Maybe the PDF was empty? or cut off? 
# If they used window.print(), it prints. Maybe the export to PDF button literally did not work before.
# Let's restore the window.print() or just a better PDF export.
open('src/components/G50.tsx', 'w').write(content)
