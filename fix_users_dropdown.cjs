const fs = require('fs');
let str = fs.readFileSync('src/components/Users.tsx', 'utf8');

const target = `{availableRoles.map(r => (
        <option key={r.id} value={r.id}>{r.name}</option>
      ))}`;

const replacement = `{availableRoles.some(r => r.id === u.role) 
        ? availableRoles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)
        : [
            <option key={u.role} value={u.role}>
              {u.role === 'SUPER_ADMIN' ? 'Super Administrateur' : u.role === 'ADMIN' ? 'Administrateur' : u.role}
            </option>,
            ...availableRoles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)
          ]
      }`;

str = str.replace(target, replacement);
fs.writeFileSync('src/components/Users.tsx', str);
console.log('Fixed existing user dropdown');
