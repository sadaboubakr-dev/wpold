const fs = require('fs');
let str = fs.readFileSync('src/components/Users.tsx', 'utf8');

str = str.replace(
  /<select value=\{u\.role\}\s*onChange=\{\(e\) =>\s*\{availableRoles\.map\(r => \(\s*<option key=\{r\.id\} value=\{r\.id\}>\{r\.name\}<\/option>\s*\)\)\}\s*<\/select>/,
  `<select
      value={u.role}
      onChange={(e) => handleUpdateRole(u.id, e.target.value)}
      disabled={currentUser?.id === u.id}
      className="p-1 border border-gray-300 rounded text-sm bg-white disabled:opacity-50"
    >
      {availableRoles.map(r => (
        <option key={r.id} value={r.id}>{r.name}</option>
      ))}
    </select>`
);

// I'm also going to make sure the end of the file doesn't have broken JSX.
const endOfFileMatch = str.match(/<\/div>\s*<\/div>\s*<\/>\s*\)\s*}\s*\{\/\* Custom Confirmation Modal \*\/\}/);
if (endOfFileMatch) {
  str = str.replace(
    /<\/div>\s*<\/div>\s*<\/>\s*\)\s*}\s*\{\/\* Custom Confirmation Modal \*\/\}/,
    `      </div>\n    </div>\n  </>\n)\n}\n{/* Custom Confirmation Modal */}`
  );
}

fs.writeFileSync('src/components/Users.tsx', str);
