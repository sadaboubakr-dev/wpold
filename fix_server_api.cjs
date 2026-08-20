const fs = require('fs');
let serverStr = fs.readFileSync('server.ts', 'utf8');

const roleRoutes = `
// ================= ROLES MANAGEMENT =================
app.get('/api/roles', authenticateToken, (req: any, res) => {
  const fullDb = readFullDB();
  res.json({ success: true, roles: fullDb.roles });
});

app.post('/api/roles', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const { name, description, permissions } = req.body;
  if (!name) return res.status(400).json({ error: 'Le nom du rôle est requis.' });
  
  const fullDb = readFullDB();
  const id = 'role_' + Date.now();
  
  const newRole: CustomRole = {
    id,
    name,
    description: description || '',
    isSystem: false,
    permissions: permissions || []
  };
  
  fullDb.roles.push(newRole);
  writeFullDB(fullDb);
  
  res.json({ success: true, roles: fullDb.roles });
});

app.put('/api/roles/:id', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const { id } = req.params;
  const { name, description, permissions } = req.body;
  
  const fullDb = readFullDB();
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
  const { id } = req.params;
  
  const fullDb = readFullDB();
  const roleIndex = fullDb.roles.findIndex(r => r.id === id);
  if (roleIndex === -1) return res.status(404).json({ error: 'Rôle non trouvé.' });
  
  if (fullDb.roles[roleIndex].isSystem) {
    return res.status(403).json({ error: 'Impossible de supprimer un rôle système.' });
  }
  
  // Check if role is used by users
  const isUsed = fullDb.users.some(u => u.role === id);
  if (isUsed) {
    return res.status(400).json({ error: 'Impossible de supprimer ce rôle car il est assigné à des utilisateurs.' });
  }
  
  fullDb.roles.splice(roleIndex, 1);
  writeFullDB(fullDb);
  
  res.json({ success: true, roles: fullDb.roles });
});
`;

serverStr = serverStr.replace(
  /\/\/ ================= USERS MANAGEMENT =================/,
  roleRoutes + '\n// ================= USERS MANAGEMENT ================='
);

// We need to import CustomRole in server.ts
serverStr = serverStr.replace(
  /import \{ UserRole, SaaSPlatformSettings, UserSubscription, User \} from '\.\/src\/types';/,
  `import { UserRole, CustomRole, SaaSPlatformSettings, UserSubscription, User } from './src/types';`
);

fs.writeFileSync('server.ts', serverStr);
console.log('Fixed server API roles');
