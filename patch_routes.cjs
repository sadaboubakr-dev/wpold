const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');
const routes = `
// G50 Declarations
app.get('/api/declarations-g50', (req: any, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  const company = fullDb.companies[activeId];
  res.json(company.declarationsG50 || []);
});

app.post('/api/declarations-g50', (req: any, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  if (!fullDb.companies[activeId].declarationsG50) {
    fullDb.companies[activeId].declarationsG50 = [];
  }
  const newDec = { ...req.body, id: Date.now().toString(), dateDeclaration: new Date().toISOString() };
  fullDb.companies[activeId].declarationsG50.push(newDec);
  writeFullDB(fullDb);
  res.json({ success: true, id: newDec.id, declaration: newDec });
});

// AI Invoice Scan with Gemini
`;

code = code.replace('// AI Invoice Scan with Gemini', routes);
fs.writeFileSync('server.ts', code);
