const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');
const routes = `
// G12 Declarations
app.get('/api/declarations-g12', (req: any, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  const company = fullDb.companies[activeId];
  res.json(company.declarationsG12 || []);
});

app.post('/api/declarations-g12', (req: any, res) => {
  const fullDb = readFullDB();
  const activeId = fullDb.activeCompanyId;
  if (!fullDb.companies[activeId].declarationsG12) {
    fullDb.companies[activeId].declarationsG12 = [];
  }
  const newDec = { ...req.body, id: Date.now().toString(), dateDeclaration: new Date().toISOString() };
  fullDb.companies[activeId].declarationsG12.push(newDec);
  writeFullDB(fullDb);
  res.json({ success: true, id: newDec.id, declaration: newDec });
});

// G50 Declarations
`;

code = code.replace('// G50 Declarations', routes);
fs.writeFileSync('server.ts', code);
