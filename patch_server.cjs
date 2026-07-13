const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');
code = code.replace(
  "const company = fullDb.companies[activeId];\n  res.json(company.declarationsG50 || []);",
  "const company = fullDb.companies[activeId];\n  if (!company) return res.json([]);\n  res.json(company.declarationsG50 || []);"
);
code = code.replace(
  "const company = fullDb.companies[activeId];\n  res.json(company.declarationsG12 || []);",
  "const company = fullDb.companies[activeId];\n  if (!company) return res.json([]);\n  res.json(company.declarationsG12 || []);"
);
fs.writeFileSync('server.ts', code);
