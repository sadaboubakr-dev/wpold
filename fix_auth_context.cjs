const fs = require('fs');
let str = fs.readFileSync('src/contexts/AuthContext.tsx', 'utf8');

const replacement = `const resolveRole = (email: string, dbRole?: string) => {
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
};`;

// We need to inject this helper and replace the hardcoded 'ADMIN' in AuthContext.
// Let's use a regex or string replace.
