const fs = require('fs');
let str = fs.readFileSync('src/components/Users.tsx', 'utf8');

const target = `        let filteredRoles = data.roles;
        // L'admin classique ne voit pas les rôles SUPER_ADMIN et ADMIN
        if (currentUser?.role !== 'SUPER_ADMIN') {
          filteredRoles = data.roles.filter((r: any) => r.id !== 'SUPER_ADMIN' && r.id !== 'ADMIN');
        }
        setAvailableRoles(filteredRoles);`;

const replacement = `        let filteredRoles = data.roles;
        // On ne permet jamais de créer ou d'assigner le rôle SUPER_ADMIN depuis l'interface
        filteredRoles = data.roles.filter((r: any) => r.id !== 'SUPER_ADMIN');
        
        // L'admin classique ne voit pas non plus le rôle ADMIN
        if (currentUser?.role !== 'SUPER_ADMIN') {
          filteredRoles = filteredRoles.filter((r: any) => r.id !== 'ADMIN');
        }
        setAvailableRoles(filteredRoles);`;

str = str.replace(target, replacement);
fs.writeFileSync('src/components/Users.tsx', str);
console.log('Fixed super admin add restrictions');
