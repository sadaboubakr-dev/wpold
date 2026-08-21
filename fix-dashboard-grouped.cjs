const fs = require('fs');
let file = 'src/components/Dashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

const regex = /\{\/\* Right: Glass Metric Badges Grid \*\/\}.*?\{\/\* KPI Cards with Soft Gradients & Specular Reflections \*\/\}/s;

const replacement = `{/* Right: Consolidated Legal Info Tab */}
          <div className="w-full xl:w-auto shrink-0 flex">
            <div className="bg-white/10 backdrop-blur-md border border-white/20 shadow-sm rounded-xl p-4 flex flex-col gap-3 flex-1">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-100 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" /> Informations Légales
                </span>
                <span className="text-[9px] font-black uppercase tracking-widest text-emerald-50 bg-white/10 px-2 py-1 rounded-md border border-white/10 flex items-center gap-1.5">
                  <Award className="w-3 h-3" />
                  {enterprise.regime === 'REEL' ? 'Régime du Réel' : \`IFU (\${enterprise.ifuRate}%)\`}
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-x-8 sm:gap-x-12 gap-y-3">
                <div className="flex flex-col">
                  <span className="text-[9px] text-emerald-100/80 font-black uppercase tracking-widest flex items-center gap-1 mb-0.5">
                    <Fingerprint className="w-3 h-3" /> NIF
                  </span>
                  <span className="text-xs font-mono font-bold text-white truncate">{enterprise.nif || '—'}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] text-emerald-100/80 font-black uppercase tracking-widest flex items-center gap-1 mb-0.5">
                    <Hash className="w-3 h-3" /> NIS
                  </span>
                  <span className="text-xs font-mono font-bold text-white truncate">{enterprise.nis || '—'}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] text-emerald-100/80 font-black uppercase tracking-widest flex items-center gap-1 mb-0.5">
                    <Building2 className="w-3 h-3" /> RC
                  </span>
                  <span className="text-xs font-mono font-bold text-white truncate">{enterprise.rc || '—'}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] text-emerald-100/80 font-black uppercase tracking-widest flex items-center gap-1 mb-0.5">
                    <Receipt className="w-3 h-3" /> Art. Impo (AI)
                  </span>
                  <span className="text-xs font-mono font-bold text-white truncate">{enterprise.ai || '—'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards with Soft Gradients & Specular Reflections */}`;

if (regex.test(content)) {
  content = content.replace(regex, replacement);
  fs.writeFileSync(file, content);
  console.log('Successfully grouped metrics.');
} else {
  console.log('Could not find the section to replace.');
}
