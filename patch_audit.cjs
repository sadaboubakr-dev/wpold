const fs = require('fs');

let content = fs.readFileSync('server.ts', 'utf-8');

// 1. /api/factures POST
content = content.replace(
  /  if \(existingIndex > -1\) \{\n    active\.factures\[existingIndex\] = factureData;\n  \} else \{\n    active\.factures\.push\(factureData\);\n  \}\n\n  writeFullDB\(fullDb\);/g,
  `  const action = existingIndex > -1 ? 'UPDATE' : 'CREATE';
  const previousState = existingIndex > -1 ? active.factures[existingIndex] : undefined;
  if (existingIndex > -1) {
    active.factures[existingIndex] = factureData;
  } else {
    active.factures.push(factureData);
  }
  logAudit(fullDb, req, fullDb.activeCompanyId, action, 'FACTURE', factureData.id, \`Facture \${factureData.numero} (\${factureData.type})\`, previousState, factureData);
  writeFullDB(fullDb);`
);

// 2. /api/factures DELETE
content = content.replace(
  /  active\.factures\.splice\(index, 1\);\n\n  writeFullDB\(fullDb\);/g,
  `  const previousState = active.factures[index];
  active.factures.splice(index, 1);
  logAudit(fullDb, req, fullDb.activeCompanyId, 'DELETE', 'FACTURE', id, \`Facture \${previousState.numero}\`, previousState, undefined);
  writeFullDB(fullDb);`
);

// 3. /api/ecritures POST
content = content.replace(
  /  const newEcriture: Ecriture = req\.body;\n  active\.ecritures\.push\(newEcriture\);\n  active\.ecritures\.sort\(\(a, b\) => a\.date\.localeCompare\(b\.date\)\);\n\n  writeFullDB\(fullDb\);/g,
  `  const newEcriture: Ecriture = req.body;
  active.ecritures.push(newEcriture);
  active.ecritures.sort((a, b) => a.date.localeCompare(b.date));
  logAudit(fullDb, req, fullDb.activeCompanyId, 'CREATE', 'ECRITURE', newEcriture.id, \`Écriture \${newEcriture.pieceRef} - \${newEcriture.libelle}\`, undefined, newEcriture);
  writeFullDB(fullDb);`
);

// 4. /api/ecritures/:id PUT
content = content.replace(
  /  active\.ecritures\[index\] = \{ \.\.\.active\.ecritures\[index\], \.\.\.req\.body \};\n  active\.ecritures\.sort\(\(a, b\) => a\.date\.localeCompare\(b\.date\)\);\n\n  writeFullDB\(fullDb\);/g,
  `  const previousState = active.ecritures[index];
  active.ecritures[index] = { ...active.ecritures[index], ...req.body };
  active.ecritures.sort((a, b) => a.date.localeCompare(b.date));
  logAudit(fullDb, req, fullDb.activeCompanyId, 'UPDATE', 'ECRITURE', req.params.id, \`Écriture \${active.ecritures[index].pieceRef}\`, previousState, active.ecritures[index]);
  writeFullDB(fullDb);`
);

// 5. /api/ecritures/:id DELETE
content = content.replace(
  /  active\.ecritures\.splice\(index, 1\);\n  writeFullDB\(fullDb\);/g,
  `  const previousState = active.ecritures[index];
  active.ecritures.splice(index, 1);
  logAudit(fullDb, req, fullDb.activeCompanyId, 'DELETE', 'ECRITURE', id, \`Écriture \${previousState.pieceRef}\`, previousState, undefined);
  writeFullDB(fullDb);`
);

fs.writeFileSync('server.ts', content, 'utf-8');
console.log('Patched server.ts');
