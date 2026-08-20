const fs = require('fs');

let serverStr = fs.readFileSync('server.ts', 'utf8');

const targetStr = `  const { id } = req.params;
  const { role } = req.body;
  if (!role) return res.status(400).json({ error: 'Nouveau rôle manquant.' });

  const fullDb = readFullDB();`;

const replaceStr = `  const { id } = req.params;
  const { role } = req.body;
  if (!role) return res.status(400).json({ error: 'Nouveau rôle manquant.' });

  const fullDb = readFullDB();
  
  if (role === 'SUPER_ADMIN' && !isSuperAdminUser(req.user)) {
    return res.status(403).json({ error: 'Seul un Super Administrateur peut assigner le rôle SUPER_ADMIN.' });
  }`;

serverStr = serverStr.replace(targetStr, replaceStr);
fs.writeFileSync('server.ts', serverStr);
console.log('Fixed server.ts');
