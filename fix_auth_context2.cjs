const fs = require('fs');
let str = fs.readFileSync('src/contexts/AuthContext.tsx', 'utf8');

if (!str.includes('const resolveRole =')) {
  const insertIndex = str.indexOf('export function AuthProvider');
  const helper = `
const resolveRole = (email: string, dbRole?: string) => {
  if (dbRole === 'SUPER_ADMIN') return 'SUPER_ADMIN';
  if (
    email === 'sadou.aboubakr@gmail.com' ||
    email === 'sadaboubakr@gmail.com' ||
    email === 'admin@accounting.local' ||
    email === 'admin@compta-algerie.dz'
  ) {
    return 'SUPER_ADMIN';
  }
  return dbRole || 'ADMIN';
};
`;
  str = str.slice(0, insertIndex) + helper + str.slice(insertIndex);
}

// Now replace role: 'ADMIN' with role: resolveRole(sbUser.email || ''),
str = str.replace(/role:\s*'ADMIN',/g, "role: resolveRole(session?.user?.email || sbUser?.email || ''),");
fs.writeFileSync('src/contexts/AuthContext.tsx', str);
console.log('Fixed AuthContext hardcoded role');
