const fs = require('fs');
let code = fs.readFileSync('src/components/G50.tsx', 'utf8');

const tabHtml = `
          <button
            onClick={() => setSubTab('history')}
            className={\`flex items-center gap-2 px-4 py-2 print:py-0.5 print:px-2.5 print:py-0.5 print:px-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer \${
              subTab === 'history'
                ? 'bg-primary text-white font-extrabold shadow-md'
                : 'bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60 hover:bg-zinc-850'
            }\`}
          >
            <History className="w-4 h-4" />
            Liste des G50
          </button>
        </div>
`;

code = code.replace("Comment remplir (Notice Officielle)\n          </button>\n        </div>", "Comment remplir (Notice Officielle)\n          </button>\n" + tabHtml);
fs.writeFileSync('src/components/G50.tsx', code);
