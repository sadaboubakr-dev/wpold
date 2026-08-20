const fs = require('fs');
let str = fs.readFileSync('server.ts', 'utf8');

const targetStr = `  // Only super admin or owner can modify users
  if (!isSuperAdmin && company.ownerId !== userId) {
    return res.status(403).json({ error: 'Accès refusé.' });
  }`;

const newStr = `  // Only super admin, owner, or an authorized ADMIN can modify users
  const isAuthorizedAdmin = req.user?.role === 'ADMIN' && (company.authorizedUsers && company.authorizedUsers.includes(userId));
  if (!isSuperAdmin && company.ownerId !== userId && !isAuthorizedAdmin) {
    return res.status(403).json({ error: 'Accès refusé.' });
  }`;

str = str.replace(targetStr, newStr);

fs.writeFileSync('server.ts', str);
console.log('Fixed company manage users logic');
