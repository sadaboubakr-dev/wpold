import fs from 'fs';

let content = fs.readFileSync('server.ts', 'utf8');
content = content.replace(/sourceCompany\.ownerId \|\| req\.user\?\.id \|\| 'system'/g, "req.user?.id || 'system'");
content = content.replace(/sourceCompany\.authorizedUsers \|\| \[\]/g, "[]");

fs.writeFileSync('server.ts', content);
console.log('FIXED SERVER');
