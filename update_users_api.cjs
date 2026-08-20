const fs = require('fs');
let serverStr = fs.readFileSync('server.ts', 'utf8');

const postUsersOld = `app.post('/api/users', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !role) return res.status(400).json({ error: 'Champs requis manquants.' });

  const fullDb = readFullDB();
  if (fullDb.users.find(u => u.email === email)) {
    return res.status(400).json({ error: 'Cet email est déjà utilisé.' });
  }

  const newUser: User = {
    id: 'user-' + Date.now(),
    name,
    email,
    passwordHash: bcrypt.hashSync(password, 10),
    role: role as UserRole,
    createdAt: new Date().toISOString()
  };

  fullDb.users.push(newUser);
  writeFullDB(fullDb);

  const { passwordHash, ...userWithoutPassword } = newUser;
  res.json({ success: true, user: userWithoutPassword, users: fullDb.users.map(u => {
    const { passwordHash: _, ...rest } = u;
    return rest;
  }) });
});`;

const postUsersNew = `app.post('/api/users', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !role) return res.status(400).json({ error: 'Champs requis manquants.' });

  const fullDb = readFullDB();
  if (fullDb.users.find(u => u.email === email)) {
    return res.status(400).json({ error: 'Cet email est déjà utilisé.' });
  }

  const newUser: User = {
    id: 'user-' + Date.now(),
    name,
    email,
    passwordHash: bcrypt.hashSync(password, 10),
    role: role as UserRole,
    createdAt: new Date().toISOString(),
    createdBy: req.user?.id
  };

  fullDb.users.push(newUser);
  writeFullDB(fullDb);

  const isSuperAdmin = isSuperAdminUser(req.user) || req.user?.role === 'SUPER_ADMIN';
  const visibleUsers = isSuperAdmin 
    ? fullDb.users 
    : fullDb.users.filter(u => u.createdBy === req.user?.id || u.id === req.user?.id);

  res.json({ success: true, user: { id: newUser.id, name, email, role, createdAt: newUser.createdAt }, users: visibleUsers.map(u => {
    const { passwordHash: _, ...rest } = u;
    return rest;
  }) });
});`;

serverStr = serverStr.replace(postUsersOld, postUsersNew);

const getUsersOld = `app.get('/api/users', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const fullDb = readFullDB();
  const usersList = fullDb.users.map(u => {
    const { passwordHash, ...rest } = u;
    return rest;
  });
  res.json({ success: true, users: usersList });
});`;

const getUsersNew = `app.get('/api/users', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const fullDb = readFullDB();
  const isSuperAdmin = isSuperAdminUser(req.user) || req.user?.role === 'SUPER_ADMIN';
  
  // Chaque administrateur ne voit que ses propres utilisateurs ou lui-même
  const visibleUsers = isSuperAdmin 
    ? fullDb.users 
    : fullDb.users.filter(u => u.createdBy === req.user?.id || u.id === req.user?.id);
    
  const usersList = visibleUsers.map(u => {
    const { passwordHash, ...rest } = u;
    return rest;
  });
  res.json({ success: true, users: usersList });
});`;

serverStr = serverStr.replace(getUsersOld, getUsersNew);

const putUserOld = `app.put('/api/users/:id/role', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const { id } = req.params;
  const { role } = req.body;
  if (!role) return res.status(400).json({ error: 'Nouveau rôle manquant.' });

  const fullDb = readFullDB();
  
  if (role === 'SUPER_ADMIN' && !isSuperAdminUser(req.user)) {
    return res.status(403).json({ error: 'Seul un Super Administrateur peut assigner le rôle SUPER_ADMIN.' });
  }
  const userIndex = fullDb.users.findIndex(u => u.id === id);
  if (userIndex === -1) return res.status(404).json({ error: 'Utilisateur non trouvé.' });

  fullDb.users[userIndex].role = role as UserRole;
  writeFullDB(fullDb);

  const usersList = fullDb.users.map(u => {
    const { passwordHash, ...rest } = u;
    return rest;
  });
  res.json({ success: true, users: usersList });
});`;

const putUserNew = `app.put('/api/users/:id/role', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const { id } = req.params;
  const { role } = req.body;
  if (!role) return res.status(400).json({ error: 'Nouveau rôle manquant.' });

  const fullDb = readFullDB();
  
  if (role === 'SUPER_ADMIN' && !isSuperAdminUser(req.user)) {
    return res.status(403).json({ error: 'Seul un Super Administrateur peut assigner le rôle SUPER_ADMIN.' });
  }
  const userIndex = fullDb.users.findIndex(u => u.id === id);
  if (userIndex === -1) return res.status(404).json({ error: 'Utilisateur non trouvé.' });

  const targetUser = fullDb.users[userIndex];
  const isSuperAdmin = isSuperAdminUser(req.user) || req.user?.role === 'SUPER_ADMIN';
  
  if (!isSuperAdmin && targetUser.createdBy !== req.user?.id) {
    return res.status(403).json({ error: 'Vous ne pouvez modifier que les utilisateurs que vous avez créés.' });
  }

  fullDb.users[userIndex].role = role as UserRole;
  writeFullDB(fullDb);

  const visibleUsers = isSuperAdmin 
    ? fullDb.users 
    : fullDb.users.filter(u => u.createdBy === req.user?.id || u.id === req.user?.id);

  const usersList = visibleUsers.map(u => {
    const { passwordHash, ...rest } = u;
    return rest;
  });
  res.json({ success: true, users: usersList });
});`;

serverStr = serverStr.replace(putUserOld, putUserNew);

const deleteUserOld = `app.delete('/api/users/:id', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const { id } = req.params;
  const fullDb = readFullDB();
  
  if (fullDb.users.length <= 1) return res.status(400).json({ error: 'Impossible de supprimer le seul utilisateur.' });
  
  const initialLen = fullDb.users.length;
  fullDb.users = fullDb.users.filter(u => u.id !== id);
  
  if (fullDb.users.length === initialLen) return res.status(404).json({ error: 'Utilisateur non trouvé.' });

  writeFullDB(fullDb);
  const usersList = fullDb.users.map(u => {
    const { passwordHash, ...rest } = u;
    return rest;
  });
  res.json({ success: true, users: usersList });
});`;

const deleteUserNew = `app.delete('/api/users/:id', authenticateToken, authorizeRole(['ADMIN']), (req: any, res) => {
  const { id } = req.params;
  const fullDb = readFullDB();
  
  if (fullDb.users.length <= 1) return res.status(400).json({ error: 'Impossible de supprimer le seul utilisateur.' });
  
  const targetUser = fullDb.users.find(u => u.id === id);
  if (!targetUser) return res.status(404).json({ error: 'Utilisateur non trouvé.' });

  const isSuperAdmin = isSuperAdminUser(req.user) || req.user?.role === 'SUPER_ADMIN';
  if (!isSuperAdmin && targetUser.createdBy !== req.user?.id) {
    return res.status(403).json({ error: 'Vous ne pouvez supprimer que les utilisateurs que vous avez créés.' });
  }
  
  fullDb.users = fullDb.users.filter(u => u.id !== id);
  writeFullDB(fullDb);
  
  const visibleUsers = isSuperAdmin 
    ? fullDb.users 
    : fullDb.users.filter(u => u.createdBy === req.user?.id || u.id === req.user?.id);

  const usersList = visibleUsers.map(u => {
    const { passwordHash, ...rest } = u;
    return rest;
  });
  res.json({ success: true, users: usersList });
});`;

serverStr = serverStr.replace(deleteUserOld, deleteUserNew);

fs.writeFileSync('server.ts', serverStr);
console.log('Updated server.ts successfully');
