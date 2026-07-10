import re
content = open('src/components/G50.tsx').read()

old_total_p9 = """              <div className="flex bg-[#007A3D]/10 text-xs font-black text-[#007A3D] py-3 pr-2 print:bg-zinc-50 print:text-black print:text-[7.5px]">
                <div className="w-14 text-center shrink-0">-</div>
                <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-[#007A3D] print:text-black text-left">Montant Total à Payer (DA) / المجموع الإجمالي</div>
                <div className="w-40 shrink-0 text-center font-bold">-</div>
                <div className="w-36 shrink-0 text-end font-mono text-sm font-black pr-2 text-[#007A3D] print:text-black print:text-[7.5px]">
                  {recap_total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>"""

new_total_p9 = """              <div className="flex bg-[#007A3D]/10 text-xs font-black text-[#007A3D] py-3 pr-0 print:bg-zinc-50 print:text-black print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                <div className="flex-1 px-3 uppercase tracking-wider font-extrabold text-[#007A3D] print:text-black text-left flex items-center">Montant Total à Payer (DA) / المجموع الإجمالي</div>
                <div className="w-40 shrink-0 text-center font-bold border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">-</div>
                <div className="w-36 shrink-0 text-end font-mono px-2 text-sm font-black text-[#007A3D] border-l border-zinc-850 print:border-[#164e8c] print:text-black print:text-[7.5px] flex items-center justify-end">
                  {recap_total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>"""

content = content.replace(old_total_p9, new_total_p9)
open('src/components/G50.tsx', 'w').write(content)
