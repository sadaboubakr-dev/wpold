const fs = require('fs');
let str = fs.readFileSync('src/components/Users.tsx', 'utf8');

const wrongReplacement = `{availableRoles.some(r => r.id === u.role) 
        ? availableRoles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)
        : [
            <option key={u.role} value={u.role}>
              {u.role === 'SUPER_ADMIN' ? 'Super Administrateur' : u.role === 'ADMIN' ? 'Administrateur' : u.role}
            </option>,
            ...availableRoles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)
          ]
      }`;

const originalCreateDropdown = `{availableRoles.map(r => (
        <option key={r.id} value={r.id}>{r.name}</option>
      ))}`;

// Fix the first one (Create User form)
str = str.replace(wrongReplacement, originalCreateDropdown);

const targetSecond = `{availableRoles.map(r => (
        <option key={r.id} value={r.id}>{r.name}</option>
      ))}`; // This will now match the remaining one in the table

const newReplacementSecond = `{availableRoles.some(r => r.id === u.role) 
        ? availableRoles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)
        : [
            <option key={u.role} value={u.role}>
              {u.role === 'SUPER_ADMIN' ? 'Super Administrateur' : u.role === 'ADMIN' ? 'Administrateur' : u.role}
            </option>,
            ...availableRoles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)
          ]
      }`;

// Replace the second one (Table row)
str = str.replace(targetSecond, newReplacementSecond);

fs.writeFileSync('src/components/Users.tsx', str);
console.log('Fixed users dropdowns correctly');
