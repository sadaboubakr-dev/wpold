const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf-8');

// 2. /api/factures/:id DELETE
content = content.replace(
  /  active\.factures = active\.factures\.filter\(f => f\.id !== id\);\n  writeFullDB\(fullDb\);/g,
  `  const previousState = active.factures.find(f => f.id === id);
  active.factures = active.factures.filter(f => f.id !== id);
  if (previousState) logAudit(fullDb, req, fullDb.activeCompanyId, 'DELETE', 'FACTURE', id, \`Facture \${previousState.numero}\`, previousState, undefined);
  writeFullDB(fullDb);`
);

// 3. /api/ecritures/:id DELETE
content = content.replace(
  /  active\.ecritures = active\.ecritures\.filter\(e => e\.id !== id\);\n  writeFullDB\(fullDb\);/g,
  `  const previousState = active.ecritures.find(e => e.id === id);
  active.ecritures = active.ecritures.filter(e => e.id !== id);
  if (previousState) logAudit(fullDb, req, fullDb.activeCompanyId, 'DELETE', 'ECRITURE', id, \`Écriture \${previousState.pieceRef}\`, previousState, undefined);
  writeFullDB(fullDb);`
);

fs.writeFileSync('server.ts', content, 'utf-8');
console.log('Patched');
