const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

// Import AuditLogView
content = content.replace(
  "import Settings from './components/Settings';",
  "import Settings from './components/Settings';\nimport AuditLogView from './components/AuditLogView';"
);

// Add state for settings submenu
content = content.replace(
  "const [activeTab, setActiveTab] = useState<string>('DASHBOARD');",
  "const [activeTab, setActiveTab] = useState<string>('DASHBOARD');\n  const [settingsOpen, setSettingsOpen] = useState(false);"
);

// Update renderActiveComponent
content = content.replace(
  "case 'SETTINGS':\n        return <Settings enterprise={db.enterprise} onUpdateEnterprise={handleUpdateEnterprise} onResetDB={handleResetDB} />;",
  "case 'SETTINGS':\n        return <Settings enterprise={db.enterprise} onUpdateEnterprise={handleUpdateEnterprise} onResetDB={handleResetDB} />;\n      case 'AUDIT':\n        return <AuditLogView />;"
);

fs.writeFileSync('src/App.tsx', content, 'utf-8');
console.log('Patched');
