const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  "app.post('/api/declarations-g50', (req: any, res) => {\n  const fullDb = readFullDB();\n  const activeId = fullDb.activeCompanyId;",
  "app.post('/api/declarations-g50', (req: any, res) => {\n  const fullDb = readFullDB();\n  const activeId = fullDb.activeCompanyId;\n  if (!fullDb.companies[activeId]) return res.json({ success: false });"
);

fs.writeFileSync('server.ts', code);
