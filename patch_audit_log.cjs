const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf-8');

content = content.replace(
  "app.get('/api/audit', authenticateToken, (req, res) => {\n  const fullDb = readFullDB();\n  const logs = (fullDb.auditLogs || []).filter(l => l.companyId === fullDb.activeCompanyId);\n  res.json({ success: true, auditLogs: logs });\n});",
  "app.get('/api/audit', authenticateToken, (req, res) => {\n  const fullDb = readFullDB();\n  console.log('AUDIT ENDPOINT CALLED. fullDb.auditLogs length: ', fullDb.auditLogs?.length, 'activeCompany: ', fullDb.activeCompanyId);\n  const logs = (fullDb.auditLogs || []).filter(l => l.companyId === fullDb.activeCompanyId);\n  res.json({ success: true, auditLogs: logs });\n});"
);

fs.writeFileSync('server.ts', content, 'utf-8');
console.log('Patched');
