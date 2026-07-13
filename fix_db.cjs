const fs = require('fs');

const path = '/tmp/database.json';
if (fs.existsSync(path)) {
  const rawData = fs.readFileSync(path, 'utf8');
  let parsed = JSON.parse(rawData);

  // remove test factures
  for (const compId in parsed.companies) {
    if (parsed.companies[compId].factures) {
      parsed.companies[compId].factures = parsed.companies[compId].factures.filter(f => f.numero !== 'TEST-02');
    }
  }
  
  // also audit logs
  if (parsed.auditLogs) {
    parsed.auditLogs = parsed.auditLogs.filter(l => !l.details.includes('TEST-02'));
  }

  fs.writeFileSync(path, JSON.stringify(parsed, null, 2));
  console.log("DB Fixed");
}
