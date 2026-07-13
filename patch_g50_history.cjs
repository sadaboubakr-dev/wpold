const fs = require('fs');
let code = fs.readFileSync('src/components/G50.tsx', 'utf8');

const historyHtml = `
      {subTab === 'history' ? (
        <div className="space-y-6">
          <h2 className="text-xl font-black text-white">Historique des déclarations G50</h2>
          {declarations.length === 0 ? (
            <div className="p-8 text-center bg-zinc-900/40 border border-zinc-800/80 rounded-3xl text-zinc-500 font-bold">
              Aucune déclaration G50 enregistrée.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {declarations.map((dec, i) => (
                <div key={dec.id || i} className="bg-zinc-900/60 p-5 rounded-2xl border border-zinc-800 hover:border-primary/50 transition-colors">
                  <div className="flex justify-between items-start mb-3">
                    <div className="bg-primary/20 text-primary px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wide">
                      {dec.month}
                    </div>
                    <div className="text-xs text-zinc-500 font-mono">
                      {new Date(dec.dateDeclaration).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="space-y-2 text-sm text-zinc-300">
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Chiffre d'Affaire:</span>
                      <span className="font-mono font-bold">{dec.chiffreAffaire?.toLocaleString('fr-DZ')} DA</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">TVA à Payer:</span>
                      <span className="font-mono font-bold text-orange-400">{dec.tvaAPayer?.toLocaleString('fr-DZ')} DA</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">IRG Salaires:</span>
                      <span className="font-mono font-bold text-blue-400">{dec.irgSalaires?.toLocaleString('fr-DZ')} DA</span>
                    </div>
                    <div className="pt-2 mt-2 border-t border-zinc-800 flex justify-between">
                      <span className="text-zinc-400 font-bold uppercase text-xs">Total:</span>
                      <span className="font-mono font-black text-primary">{dec.totalAPayer?.toLocaleString('fr-DZ')} DA</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : subTab === 'guide' ? (
`;

code = code.replace("{subTab === 'guide' ? (", historyHtml);
fs.writeFileSync('src/components/G50.tsx', code);
