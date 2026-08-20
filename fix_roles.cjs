const fs = require('fs');
let str = fs.readFileSync('src/components/Users.tsx', 'utf8');

const oldCode = `      if (res.ok && data?.success) {
        setAvailableRoles(data.roles);
      }`;

const newCode = `      if (res.ok && data?.success) {
        let filteredRoles = data.roles;
        // L'admin classique ne voit pas les rôles SUPER_ADMIN et ADMIN
        if (currentUser?.role !== 'SUPER_ADMIN') {
          filteredRoles = data.roles.filter((r: any) => r.id !== 'SUPER_ADMIN' && r.id !== 'ADMIN');
        }
        setAvailableRoles(filteredRoles);
      }`;

str = str.replace(oldCode, newCode);
fs.writeFileSync('src/components/Users.tsx', str);
console.log('Fixed users roles filter');
