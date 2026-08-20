const fs = require('fs');

// 1. Update types.ts
let types = fs.readFileSync('src/types.ts', 'utf8');
types = types.replace(
    "activeCompanyId?: string;",
    "activeCompanyId?: string;\n  noCompany?: boolean;"
);
fs.writeFileSync('src/types.ts', types);

// 2. Update App.tsx
let appStr = fs.readFileSync('src/App.tsx', 'utf8');

// Add the useEffect to force COMPANIES tab if no company
const effectStr = `  useEffect(() => {
    if (db?.noCompany && activeTab !== 'COMPANIES') {
      setActiveTab('COMPANIES');
    }
  }, [db?.noCompany, activeTab]);

  const toggleTheme = () => {`;

appStr = appStr.replace('  const toggleTheme = () => {', effectStr);

// Disable sidebar clicks if no company
appStr = appStr.replace(
    'if (item.hasSub) {',
    'if (db?.noCompany) { return; }\n                      if (item.hasSub) {'
);

// We need to render the COMPANIES tab if noCompany, maybe hide others
// but the useEffect will handle the activeTab forcing.

fs.writeFileSync('src/App.tsx', appStr);
console.log('App.tsx updated to force companies tab if empty');
