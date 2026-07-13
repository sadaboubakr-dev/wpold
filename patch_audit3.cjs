const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf-8');

content = content.replace(
  /  const existingIndex = active\.ecritures\.findIndex\(e => e\.id === newEntry\.id\);\n  if \(existingIndex > -1\) \{\n    active\.ecritures\[existingIndex\] = newEntry;\n  \} else \{\n    active\.ecritures\.push\(newEntry\);\n  \}\n\n  \/\/ Sort by date then id\n  active\.ecritures\.sort\(\(a, b\) => a\.date\.localeCompare\(b\.date\)\);\n  writeFullDB\(fullDb\);/g,
  `  const existingIndex = active.ecritures.findIndex(e => e.id === newEntry.id);
  const action = existingIndex > -1 ? 'UPDATE' : 'CREATE';
  const previousState = existingIndex > -1 ? active.ecritures[existingIndex] : undefined;
  if (existingIndex > -1) {
    active.ecritures[existingIndex] = newEntry;
  } else {
    active.ecritures.push(newEntry);
  }

  // Sort by date then id
  active.ecritures.sort((a, b) => a.date.localeCompare(b.date));
  logAudit(fullDb, req, fullDb.activeCompanyId, action, 'ECRITURE', newEntry.id, \`Écriture \${newEntry.pieceRef}\`, previousState, newEntry);
  writeFullDB(fullDb);`
);

content = content.replace(
  /  const \{ id \} = req\.params;\n  active\.ecritures = active\.ecritures\.filter\(e => e\.id !== id\);\n  writeFullDB\(fullDb\);/g,
  `  const { id } = req.params;
  const previousState = active.ecritures.find(e => e.id === id);
  active.ecritures = active.ecritures.filter(e => e.id !== id);
  if (previousState) logAudit(fullDb, req, fullDb.activeCompanyId, 'DELETE', 'ECRITURE', id, \`Écriture \${previousState.pieceRef}\`, previousState, undefined);
  writeFullDB(fullDb);`
);

fs.writeFileSync('server.ts', content, 'utf-8');
console.log('Patched');
