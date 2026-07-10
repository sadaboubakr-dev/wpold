content = open('src/components/G50.tsx').read()
content = content.replace(
'''            <div className="bg-zinc-950/40 p-2 rounded-2xl border border-zinc-850/60 space-y-2 print:bg-transparent print:border-[#164e8c] print:border-2 text-left">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black text-zinc-500 uppercase tracking-wider">NIF (N° d'identification Fiscale)</label>
                  {renderCharBoxes(enterprise.nif || '123456789012345', 15)}
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black text-zinc-500 uppercase tracking-wider">NIN (N° d'identification Nationale)</label>
                  {renderCharBoxes(enterprise.nis || '999999999999999', 15)}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-zinc-500 uppercase">Forme Juridique</label>
                  {renderCharBoxes('SARL', 3)}
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black text-zinc-500 uppercase">Article d'Imposition</label>
                  {renderCharBoxes(enterprise.ai || '16032456789', 11)}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div className="text-xs">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase block">M. (nom et prénom - raison sociale) / السيد(ة)</span>
                  <span className="font-extrabold text-white text-sm print:text-black">{enterprise.nom}</span>
                </div>
                <div className="text-xs">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase block">Profession / Activité / النشاط أو المهنة</span>
                  <span className="font-bold text-zinc-300 print:text-black">Services du Numérique / Conseil</span>
                </div>
              </div>

              <div className="text-xs">
                <span className="text-[10px] font-bold text-zinc-500 uppercase block">Adresse / العنوان</span>
                <span className="font-semibold text-zinc-400 print:text-black">{enterprise.adresse || 'Cité des 500 Logements, Alger'}</span>
              </div>
            </div>''',
'''            <div className="bg-zinc-950/40 p-1.5 rounded-xl border border-zinc-850/60 space-y-1 print:bg-transparent print:border-[#164e8c] print:border-[1.5px] text-left">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <label className="block text-[9px] font-black text-zinc-500 uppercase tracking-wider">NIF (N° d'identification Fiscale)</label>
                  {renderCharBoxes(enterprise.nif || '123456789012345', 15)}
                </div>
                <div className="space-y-0.5">
                  <label className="block text-[9px] font-black text-zinc-500 uppercase tracking-wider">NIN (N° d'identification Nationale)</label>
                  {renderCharBoxes(enterprise.nis || '999999999999999', 15)}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[9px] font-black text-zinc-500 uppercase">Forme Juridique</label>
                  {renderCharBoxes('SARL', 3)}
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[9px] font-black text-zinc-500 uppercase">Article d'Imposition</label>
                  {renderCharBoxes(enterprise.ai || '16032456789', 11)}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-0.5">
                <div className="text-xs">
                  <span className="text-[8.5px] font-bold text-zinc-500 uppercase block">M. (nom et prénom - raison sociale) / السيد(ة)</span>
                  <span className="font-extrabold text-white text-[11px] print:text-black">{enterprise.nom}</span>
                </div>
                <div className="text-xs">
                  <span className="text-[8.5px] font-bold text-zinc-500 uppercase block">Profession / Activité / النشاط أو المهنة</span>
                  <span className="font-bold text-zinc-300 text-[11px] print:text-black">Services du Numérique / Conseil</span>
                </div>
              </div>

              <div className="text-xs">
                <span className="text-[8.5px] font-bold text-zinc-500 uppercase block">Adresse / العنوان</span>
                <span className="font-semibold text-zinc-400 text-[11px] print:text-black">{enterprise.adresse || 'Cité des 500 Logements, Alger'}</span>
              </div>
            </div>''')

open('src/components/G50.tsx', 'w').write(content)
