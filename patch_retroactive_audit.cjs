const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf-8');

const readDbMatch = `  cachedDb = state;

  if (writeTimeout) {`;

const retro = `  cachedDb = state;

  // Retroactive Audit Logs for existing data
  if (!state.auditLogs) {
    state.auditLogs = [];
  }
  if (state.auditLogs.length === 0) {
    const timestamp = new Date().toISOString();
    for (const compId in state.companies) {
      const comp = state.companies[compId];
      for (const fact of comp.factures || []) {
        state.auditLogs.unshift({
          id: "audit-retro-" + fact.id,
          timestamp,
          userId: "system",
          userName: "Système (Migration)",
          companyId: compId,
          action: "CREATE",
          entityType: "FACTURE",
          entityId: fact.id,
          details: \`Facture \${fact.numero} (\${fact.type}) (Rétroactif)\`,
          newState: fact
        });
      }
      for (const ecr of comp.ecritures || []) {
        state.auditLogs.unshift({
          id: "audit-retro-" + ecr.id,
          timestamp,
          userId: "system",
          userName: "Système (Migration)",
          companyId: compId,
          action: "CREATE",
          entityType: "ECRITURE",
          entityId: ecr.id,
          details: \`Écriture \${ecr.pieceRef} - \${ecr.libelle} (Rétroactif)\`,
          newState: ecr
        });
      }
    }
    // Sort descending by timestamp
    state.auditLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  if (writeTimeout) {`;

content = content.replace(readDbMatch, retro);

fs.writeFileSync('server.ts', content, 'utf-8');
console.log('Patched');
