import re
content = open('src/components/G50.tsx').read()

old_block = """              <div className="grid grid-cols-3 gap-2 print:gap-0.5">
                <div>
                  <label className="block text-[10px] font-black text-zinc-500 uppercase">Forme Juridique</label>
                  {renderCharBoxes('SARL', 3)}
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-black text-zinc-500 uppercase">Article d'Imposition</label>
                  {renderCharBoxes(enterprise.ai || '16032456789', 11)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 print:gap-0.5 pt-1 print:pt-0">
                <div className="text-xs">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase block">M. (nom et prénom - raison sociale) / السيد(ة)</span>
                  <span className="font-extrabold text-white text-sm print:text-black print:text-[7.5px]">{enterprise.nom}</span>
                </div>
                <div className="text-xs">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase block">Profession / Activité / النشاط أو المهنة</span>
                  <span className="font-bold text-zinc-300 print:text-black print:text-[7.5px]">Services du Numérique / Conseil</span>
                </div>
              </div>

              <div className="text-xs">
                <span className="text-[10px] font-bold text-zinc-500 uppercase block">Adresse / العنوان</span>
                <span className="font-semibold text-zinc-400 print:text-black print:text-[7.5px]">{enterprise.adresse || 'Cité des 500 Logements, Alger'}</span>
              </div>"""

new_block = """              <div className="grid grid-cols-1 md:grid-cols-12 gap-2 print:gap-0.5 pt-1 print:pt-0 items-end">
                <div className="md:col-span-3">
                  <label className="block text-[10px] font-black text-zinc-500 uppercase mb-1">Forme Juridique</label>
                  {renderCharBoxes('SARL', 4)}
                </div>
                <div className="md:col-span-5">
                  <label className="block text-[10px] font-black text-zinc-500 uppercase mb-1">Article d'Imposition</label>
                  {renderCharBoxes(enterprise.ai || '16032456789', 11)}
                </div>
                <div className="md:col-span-4 text-xs pb-0.5">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase block">Profession / Activité</span>
                  <span className="font-bold text-zinc-300 print:text-black print:text-[7.5px]">Services du Numérique / Conseil</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:gap-0.5 pt-1 print:pt-0">
                <div className="text-xs">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase block">M. (nom et prénom - raison sociale) / السيد(ة)</span>
                  <span className="font-extrabold text-white text-sm print:text-black print:text-[7.5px]">{enterprise.nom}</span>
                </div>
                <div className="text-xs">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase block">Adresse / العنوان</span>
                  <span className="font-semibold text-zinc-400 print:text-black print:text-[7.5px]">{enterprise.adresse || 'Cité des 500 Logements, Alger'}</span>
                </div>
              </div>"""

content = content.replace(old_block, new_block)
open('src/components/G50.tsx', 'w').write(content)
