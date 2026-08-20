const fs = require('fs');
let str = fs.readFileSync('server.ts', 'utf8');

const target = `  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !role) return res.status(400).json({ error: 'Champs requis manquants.' });

  const fullDb = readFullDB();`;

const replacement = `  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !role) return res.status(400).json({ error: 'Champs requis manquants.' });

  if (role === 'SUPER_ADMIN' && !isSuperAdminUser(req.user)) {
    return res.status(403).json({ error: 'Seul un Super Administrateur peut créer un compte SUPER_ADMIN.' });
  }

  const fullDb = readFullDB();`;

str = str.replace(target, replacement);
fs.writeFileSync('server.ts', str);
console.log('Fixed super admin creation security');
