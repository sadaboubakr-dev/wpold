const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf-8');

const auditEndpoints = `
// Audit Logs
app.get('/api/audit', authenticateToken, authorizeRole(['ADMIN']), (req, res) => {
  const fullDb = readFullDB();
  const logs = (fullDb.auditLogs || []).filter(l => l.companyId === fullDb.activeCompanyId);
  res.json({ success: true, auditLogs: logs });
});

app.post('/api/audit/:id/restore', authenticateToken, authorizeRole(['ADMIN']), (req, res) => {
  const fullDb = readFullDB();
  const { id } = req.params;
  const log = (fullDb.auditLogs || []).find(l => l.id === id);
  
  if (!log) return res.status(404).json({ error: 'Log introuvable.' });
  if (log.companyId !== fullDb.activeCompanyId) return res.status(403).json({ error: 'Accès refusé.' });
  
  const active = fullDb.companies[fullDb.activeCompanyId];
  if (!active) return res.status(404).json({ error: 'Société active non trouvée.' });

  let restoreAction = '';
  let entityTitle = '';
  
  if (log.entityType === 'FACTURE') {
    if (log.action === 'CREATE') {
      active.factures = active.factures.filter(f => f.id !== log.entityId);
      restoreAction = 'DELETE';
      entityTitle = \`Restauration (Annulation création facture \${log.entityId})\`;
    } else if (log.action === 'DELETE') {
      if (log.previousState) {
        active.factures.push(log.previousState);
        restoreAction = 'CREATE';
        entityTitle = \`Restauration (Rétablissement facture \${log.entityId})\`;
      }
    } else if (log.action === 'UPDATE') {
      if (log.previousState) {
        const idx = active.factures.findIndex(f => f.id === log.entityId);
        if (idx > -1) {
          active.factures[idx] = log.previousState;
          restoreAction = 'UPDATE';
          entityTitle = \`Restauration (Annulation modification facture \${log.entityId})\`;
        } else {
          active.factures.push(log.previousState);
        }
      }
    }
  } else if (log.entityType === 'ECRITURE') {
    if (log.action === 'CREATE') {
      active.ecritures = active.ecritures.filter(e => e.id !== log.entityId);
      restoreAction = 'DELETE';
      entityTitle = \`Restauration (Annulation création écriture \${log.entityId})\`;
    } else if (log.action === 'DELETE') {
      if (log.previousState) {
        active.ecritures.push(log.previousState);
        restoreAction = 'CREATE';
        entityTitle = \`Restauration (Rétablissement écriture \${log.entityId})\`;
      }
    } else if (log.action === 'UPDATE') {
      if (log.previousState) {
        const idx = active.ecritures.findIndex(e => e.id === log.entityId);
        if (idx > -1) {
          active.ecritures[idx] = log.previousState;
          restoreAction = 'UPDATE';
          entityTitle = \`Restauration (Annulation modification écriture \${log.entityId})\`;
        } else {
          active.ecritures.push(log.previousState);
        }
      }
    }
    active.ecritures.sort((a, b) => a.date.localeCompare(b.date));
  }
  
  logAudit(fullDb, req, fullDb.activeCompanyId, 'UPDATE', log.entityType, log.entityId, entityTitle, undefined, undefined);
  writeFullDB(fullDb);
  res.json({ success: true, message: 'Restauration effectuée avec succès.' });
});
`;

content = content.replace('// Settings & Profile', auditEndpoints + '\n// Settings & Profile');
fs.writeFileSync('server.ts', content, 'utf-8');
console.log('Patched');
