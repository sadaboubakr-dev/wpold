const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf-8');

const target = `    if (parsed) {
      // Ensure active company exists
      if (parsed.companies && Object.keys(parsed.companies).length > 0) {`;

const retro = `    if (parsed) {
      if (!parsed.auditLogs) parsed.auditLogs = [];
      if (parsed.auditLogs.length === 0 && parsed.companies) {
        const timestamp = new Date().toISOString();
        for (const compId in parsed.companies) {
          const comp = parsed.companies[compId];
          for (const fact of comp.factures || []) {
            parsed.auditLogs.unshift({
              id: "audit-retro-fact-" + fact.id,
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
            parsed.auditLogs.unshift({
              id: "audit-retro-ecr-" + ecr.id,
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
      }

      // Ensure active company exists
      if (parsed.companies && Object.keys(parsed.companies).length > 0) {`;

content = content.replace(target, retro);

const readDbMatch = `  cachedDb = state;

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

const readDbReplace = `  cachedDb = state;

  if (writeTimeout) {`;

content = content.replace(readDbMatch, readDbReplace);

fs.writeFileSync('server.ts', content, 'utf-8');
console.log('Patched');
