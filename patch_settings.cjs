const fs = require('fs');

let content = fs.readFileSync('src/components/Settings.tsx', 'utf-8');

// Add import
content = content.replace(
  "import { useAuth } from '../contexts/AuthContext';",
  "import { useAuth } from '../contexts/AuthContext';\nimport AuditLogView from './AuditLogView';"
);

// Add state
content = content.replace(
  "  const [regime, setRegime] = useState<'REEL' | 'IFU'>(enterprise.regime);",
  "  const [regime, setRegime] = useState<'REEL' | 'IFU'>(enterprise.regime);\n  const [activeTab, setActiveTab] = useState<'general' | 'audit'>('general');"
);

// Add tabs
content = content.replace(
  /    <div className="space-y-6 max-w-4xl">\n      <div className="space-y-1">\n        <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">\n          <SettingsIcon className="w-7 h-7 text-primary" \/>\n          Configuration de l'Entreprise\n        <\/h1>\n        <p className="text-sm text-zinc-400 font-medium">\n          Modifiez les paramètres juridiques et fiscaux de votre structure pour adapter les déclarations d'impôts G50 et G12\.\n        <\/p>\n      <\/div>/,
  `    <div className="space-y-6 max-w-4xl">
      <div className="flex justify-between items-center border-b border-zinc-800 pb-4">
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
        <div className="space-y-6">`
);

// Replace the very end
content = content.replace(
  /      <\/div>\n    <\/div>\n  \);\n\}\n/g,
  `      </div>
        </div>
      ) : (
        <AuditLogView />
      )}
    </div>
  );
}
`
);

fs.writeFileSync('src/components/Settings.tsx', content, 'utf-8');
console.log("Patched Settings.tsx");
