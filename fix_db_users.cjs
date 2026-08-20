const fs = require('fs');
let serverStr = fs.readFileSync('server.ts', 'utf8');

const dbUsersOld = `users: fullDb.users.map(u => ({ id: u.id, email: u.email, name: u.name, role: u.role, createdAt: u.createdAt })),`;

const dbUsersNew = `users: fullDb.users.filter(u => isSuperAdmin || u.createdBy === userId || u.id === userId).map(u => ({ id: u.id, email: u.email, name: u.name, role: u.role, createdAt: u.createdAt })),`;

serverStr = serverStr.replace(dbUsersOld, dbUsersNew);

// Also need to make sure that the user gets the companies they are authorized to access, not just the ones they own!
// In /api/db:
const userCompaniesOld = `let userCompanies = Object.values(fullDb.companies || {}).filter(
      c => isSuperAdmin || c.ownerId === userId 
    );`;

const userCompaniesNew = `let userCompanies = Object.values(fullDb.companies || {}).filter(
      c => isSuperAdmin || c.ownerId === userId || (c.authorizedUsers && c.authorizedUsers.includes(userId))
    );`;

serverStr = serverStr.replace(userCompaniesOld, userCompaniesNew);

fs.writeFileSync('server.ts', serverStr);
console.log('Fixed db users and companies');
