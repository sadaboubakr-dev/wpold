const fs = require('fs');

const path = '/tmp/database.json';
if (fs.existsSync(path)) {
  const rawData = fs.readFileSync(path, 'utf8');
  let parsed = JSON.parse(rawData);
  if (!parsed.auditLogs || parsed.auditLogs.length === 0) {
    parsed.auditLogs = [];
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
          details: `Facture ${fact.numero} (${fact.type}) (Rétroactif)`,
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
          details: `Écriture ${ecr.pieceRef} - ${ecr.libelle} (Rétroactif)`,
          newState: ecr
        });
      }
    }
    fs.writeFileSync(path, JSON.stringify(parsed, null, 2));
    console.log("Retro logs added");
  } else {
    console.log("Already has logs: " + parsed.auditLogs.length);
  }
}
