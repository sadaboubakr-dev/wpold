const fs = require('fs');
let str = fs.readFileSync('server.ts', 'utf8');

const rolesEndpoints = `
// --- ROLES MANAGEMENT ---
app.get('/api/roles', authenticateToken, (req: any, res) => {
  const fullDb = readFullDB();
  res.json({ success: true, roles: fullDb.roles || DEFAULT_ROLES });
});

app.post('/api/roles', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const fullDb = readFullDB();
  if (!fullDb.roles) fullDb.roles = [...DEFAULT_ROLES];
  
  const { name, description, permissions } = req.body;
  if (!name || !permissions) return res.status(400).json({ error: 'Champs requis manquants.' });
  
  const newRole = {
    id: 'ROLE_' + Date.now(),
    name,
    description: description || '',
    isSystem: false,
    permissions
  };
  
  fullDb.roles.push(newRole);
  writeFullDB(fullDb);
  res.json({ success: true, roles: fullDb.roles });
});

app.put('/api/roles/:id', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const fullDb = readFullDB();
  const { id } = req.params;
  const { name, description, permissions } = req.body;
  
  if (!fullDb.roles) fullDb.roles = [...DEFAULT_ROLES];
  
  const roleIndex = fullDb.roles.findIndex(r => r.id === id);
  if (roleIndex === -1) return res.status(404).json({ error: 'Rôle non trouvé.' });
  
  if (fullDb.roles[roleIndex].isSystem) {
    return res.status(403).json({ error: 'Impossible de modifier un rôle système.' });
  }
  
  fullDb.roles[roleIndex] = {
    ...fullDb.roles[roleIndex],
    name: name || fullDb.roles[roleIndex].name,
    description: description !== undefined ? description : fullDb.roles[roleIndex].description,
    permissions: permissions || fullDb.roles[roleIndex].permissions
  };
  
  writeFullDB(fullDb);
  res.json({ success: true, roles: fullDb.roles });
});

app.delete('/api/roles/:id', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const fullDb = readFullDB();
  const { id } = req.params;
  
  if (!fullDb.roles) fullDb.roles = [...DEFAULT_ROLES];
  
  const roleIndex = fullDb.roles.findIndex(r => r.id === id);
  if (roleIndex === -1) return res.status(404).json({ error: 'Rôle non trouvé.' });
  
  if (fullDb.roles[roleIndex].isSystem) {
    return res.status(403).json({ error: 'Impossible de supprimer un rôle système.' });
  }
  
  // Check if role is in use
  const isUsed = fullDb.users.some(u => u.role === id);
  if (isUsed) {
    return res.status(400).json({ error: 'Ce rôle est actuellement assigné à un ou plusieurs utilisateurs.' });
  }
  
  fullDb.roles = fullDb.roles.filter(r => r.id !== id);
  writeFullDB(fullDb);
  res.json({ success: true, roles: fullDb.roles });
});

`;

str = str.replace("app.post('/api/users'", rolesEndpoints + "app.post('/api/users'");
fs.writeFileSync('server.ts', str);
console.log('Roles endpoints added.');
