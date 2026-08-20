const fs = require('fs');
let typesStr = fs.readFileSync('src/types.ts', 'utf8');

typesStr = typesStr.replace(
  /export type UserRole = 'SUPER_ADMIN' \| 'ADMIN' \| 'ACCOUNTANT' \| 'VIEWER';/,
  `export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'ACCOUNTANT' | 'VIEWER' | string;

export interface CustomRole {
  id: string;
  name: string;
  description: string;
  isSystem: boolean;
  permissions: string[];
}`
);

typesStr = typesStr.replace(
  /users\?: Omit<User, 'passwordHash'>\[\];/,
  `users?: Omit<User, 'passwordHash'>[];
  roles?: CustomRole[];`
);

fs.writeFileSync('src/types.ts', typesStr);
console.log('Fixed src/types.ts');
