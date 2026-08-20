const fs = require('fs');
let str = fs.readFileSync('src/components/Users.tsx', 'utf8');

// The incorrect block in the create form
const incorrectBlock = `{availableRoles.some(r => r.id === u.role) 
        ? availableRoles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)
        : [
            <option key={u.role} value={u.role}>
              {u.role === 'SUPER_ADMIN' ? 'Super Administrateur' : u.role === 'ADMIN' ? 'Administrateur' : u.role}
            </option>,
            ...availableRoles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)
          ]
      }`;

// The simple block
const simpleBlock = `{availableRoles.map(r => (
        <option key={r.id} value={r.id}>{r.name}</option>
      ))}`;

const correctTableBlock = `{availableRoles.some(r => r.id === u.role) 
        ? availableRoles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)
        : [
            <option key={u.role} value={u.role}>
              {u.role === 'SUPER_ADMIN' ? 'Super Administrateur' : u.role === 'ADMIN' ? 'Administrateur' : u.role}
            </option>,
            ...availableRoles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)
          ]
      }`;

// We know the incorrect block is currently at the top. Let's find it and replace it.
str = str.replace(incorrectBlock, simpleBlock);

// Now let's replace the one in the table (which is currently simpleBlock).
// Wait, simpleBlock might appear twice if the first replace makes them identical.
// Let's use string splitting or regex to target the table one.
// Let's just do it again:

str = fs.readFileSync('src/components/Users.tsx', 'utf8');
str = str.replace(incorrectBlock, "TMP_REPLACE");
str = str.replace(simpleBlock, correctTableBlock);
str = str.replace("TMP_REPLACE", simpleBlock);

fs.writeFileSync('src/components/Users.tsx', str);
console.log('Fixed users dropdowns FOR REAL');
