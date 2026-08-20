const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Update filter condition 1
code = code.replace(/filter\(c => isSuperAdminUser\(req\.user\) \|\| c\.ownerId === req\.user\?\.id \)/g, "filter(c => isSuperAdminUser(req.user) || c.ownerId === req.user?.id || (c.authorizedUsers && c.authorizedUsers.includes(req.user?.id as string)))");

// Update filter condition 2
code = code.replace(/filter\(c => isSuperAdmin \|\| c\.ownerId === userId \)/g, "filter(c => isSuperAdmin || c.ownerId === userId || (c.authorizedUsers && c.authorizedUsers.includes(userId as string)))");

code = code.replace(/filter\(\n\s*c => isSuperAdmin \|\| c\.ownerId === userId\n\s*\)/g, "filter(c => isSuperAdmin || c.ownerId === userId || (c.authorizedUsers && c.authorizedUsers.includes(userId as string)))");

// Also there is an explicit check:
// if (!isSuperAdmin && company.ownerId && company.ownerId !== userId) {
code = code.replace(/if \(!isSuperAdmin && company\.ownerId !== userId\) \{/g, "if (!isSuperAdmin && company.ownerId !== userId && !(company.authorizedUsers || []).includes(userId as string)) {");

// Add ownerId and authorizedUsers to companiesList map
code = code.replace(/id: c\.id,\n\s*nom: c\.enterprise\.nom,/g, "id: c.id,\n      ownerId: c.ownerId,\n      authorizedUsers: c.authorizedUsers || [],\n      nom: c.enterprise.nom,");

code = code.replace(/id: c\.id,\n\s*nom: c\.enterprise\?\.nom \|\| 'Entreprise',/g, "id: c.id,\n        ownerId: c.ownerId,\n        authorizedUsers: c.authorizedUsers || [],\n        nom: c.enterprise?.nom || 'Entreprise',");

fs.writeFileSync('server.ts', code);
