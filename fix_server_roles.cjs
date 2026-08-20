const fs = require('fs');
let serverStr = fs.readFileSync('server.ts', 'utf8');

const defaultRolesStr = `
const DEFAULT_ROLES: CustomRole[] = [
  { id: 'SUPER_ADMIN', name: 'Super Administrateur', description: 'Accès total à la plateforme', isSystem: true, permissions: ['*'] },
  { id: 'ADMIN', name: 'Administrateur', description: 'Gestion complète de l\\'entreprise', isSystem: true, permissions: ['MANAGE_COMPANY', 'MANAGE_USERS', 'MANAGE_ACCOUNTING'] },
  { id: 'ACCOUNTANT', name: 'Comptable', description: 'Saisie comptable', isSystem: true, permissions: ['MANAGE_ACCOUNTING'] },
  { id: 'VIEWER', name: 'Lecteur', description: 'Consultation uniquement', isSystem: true, permissions: ['VIEW_REPORTS'] }
];
`;

if (!serverStr.includes('DEFAULT_ROLES')) {
  serverStr = serverStr.replace(
    /const defaultAdmin: User = \{/,
    defaultRolesStr + '\nconst defaultAdmin: User = {'
  );
}

// Add roles to FullDB type if needed, but it uses DatabaseState
// Also initialize roles in FullDB 
serverStr = serverStr.replace(
  /export interface FullDB \{/,
  `export interface FullDB {\n  roles: CustomRole[];`
);

serverStr = serverStr.replace(
  /users: \[defaultAdmin, adminCompta, adminSadou, adminSadou2\],/,
  `users: [defaultAdmin, adminCompta, adminSadou, adminSadou2],\n    roles: DEFAULT_ROLES,`
);

// Add readFullDB fallback for roles
serverStr = serverStr.replace(
  /if \(!data\.users\) \{/,
  `if (!data.roles) {
      data.roles = DEFAULT_ROLES;
      dirty = true;
    }
    if (!data.users) {`
);

fs.writeFileSync('server.ts', serverStr);
console.log('Fixed server.ts');
