const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const target = `function readFullDB(): MultiCompanyDB {
  if (cachedDb) {
    return cachedDb;
  }`;

const replace = `function readFullDB(): MultiCompanyDB {
  if (cachedDb) {
    // Auto-fix missing ownerIds
    const adminUser = cachedDb.users.find(u => u.role === 'ADMIN') || cachedDb.users[0];
    if (adminUser) {
      let changed = false;
      Object.values(cachedDb.companies || {}).forEach(c => {
        if (!c.ownerId || c.ownerId === 'system') {
          c.ownerId = adminUser.id;
          changed = true;
        }
      });
      if (changed) writeFullDB(cachedDb);
    }
    return cachedDb;
  }`;

if (code.includes(target)) {
  code = code.replace(target, replace);
  fs.writeFileSync('server.ts', code);
  console.log('Fixed readFullDB');
} else {
  console.log('Target not found');
}
