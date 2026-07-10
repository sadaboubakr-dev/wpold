import re
content = open('src/components/G50.tsx').read()

old_header_p3 = """                <div className="flex bg-zinc-950/80 border-b border-zinc-800 text-[10px] font-black text-zinc-400 uppercase tracking-wider py-2.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0">Code</div>
                  <div className="flex-1 px-3 text-left">Nature de la liquidation d'impôt</div>
                  <div className="w-40 text-end shrink-0 pr-4">Résultat/Acomptes</div>
                  <div className="w-14 text-center shrink-0">Taux</div>
                  <div className="w-36 text-end shrink-0 pr-4">Montant liquide (DA)</div>
                </div>"""

new_header_p3 = """                <div className="flex bg-zinc-950/80 border-b border-zinc-850 text-[10px] font-black text-zinc-400 uppercase tracking-wider py-2.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Code</div>
                  <div className="flex-1 px-3 text-left flex items-center">Nature de la liquidation d'impôt</div>
                  <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Résultat/Acomptes</div>
                  <div className="w-14 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Taux</div>
                  <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Montant liquide (DA)</div>
                </div>"""

content = content.replace(old_header_p3, new_header_p3)
open('src/components/G50.tsx', 'w').write(content)

