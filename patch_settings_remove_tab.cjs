const fs = require('fs');
let content = fs.readFileSync('src/components/Settings.tsx', 'utf-8');

// Remove AuditLogView import
content = content.replace("import AuditLogView from './AuditLogView';\n", "");

// Remove activeTab
content = content.replace("  const [activeTab, setActiveTab] = useState<'general' | 'audit'>('general');\n", "");

// Remove the tab UI
const uiToReplace = `      <div className="flex justify-between items-center border-b border-zinc-800 pb-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <SettingsIcon className="w-7 h-7 text-primary" />
            Paramètres
          </h1>
          <p className="text-sm text-zinc-400 font-medium">
            Configuration de l'entreprise et historique d'audit
          </p>
        </div>
        <div className="flex bg-zinc-900 rounded-xl p-1 border border-zinc-800">
          <button 
            onClick={() => setActiveTab('general')}
            className={\`px-4 py-2 rounded-lg text-sm font-bold transition-colors \${activeTab === 'general' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'}\`}
          >
            Général
          </button>
          <button 
            onClick={() => setActiveTab('audit')}
            className={\`px-4 py-2 rounded-lg text-sm font-bold transition-colors \${activeTab === 'audit' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'}\`}
          >
            Audit
          </button>
        </div>
      </div>
      
      {activeTab === 'general' ? (
        <div className="space-y-6">`;

const replacement = `      <div className="space-y-1">
        <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
          <SettingsIcon className="w-7 h-7 text-primary" />
          Configuration de l'Entreprise
        </h1>
        <p className="text-sm text-zinc-400 font-medium">
          Modifiez les paramètres juridiques et fiscaux de votre structure pour adapter les déclarations d'impôts G50 et G12.
        </p>
      </div>`;

content = content.replace(uiToReplace, replacement);

const tailToReplace = `      )}
        </div>
      ) : (
        <AuditLogView />
      )}
    </div>
  );
}`;

const tailReplacement = `      )}
    </div>
  );
}`;
content = content.replace(tailToReplace, tailReplacement);

fs.writeFileSync('src/components/Settings.tsx', content, 'utf-8');
console.log('Patched Settings.tsx to remove tab');
