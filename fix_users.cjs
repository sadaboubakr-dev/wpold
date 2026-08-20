const fs = require('fs');
let str = fs.readFileSync('src/components/Users.tsx', 'utf8');

// The first select is broken
str = str.replace(
  /<select value=\{role\} onChange=\{e =>\s*\{availableRoles\.map\(r => \(\s*<option key=\{r\.id\} value=\{r\.id\}>\{r\.name\}<\/option>\s*\)\)\}\s*<\/select>/,
  `<select value={role} onChange={e => setRole(e.target.value)} className="w-full p-2 border border-gray-300 rounded-md bg-white">
      {availableRoles.map(r => (
        <option key={r.id} value={r.id}>{r.name}</option>
      ))}
    </select>`
);

fs.writeFileSync('src/components/Users.tsx', str);
