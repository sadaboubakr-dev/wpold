const fs = require('fs');
let code = fs.readFileSync('src/components/G12.tsx', 'utf8');
code = code.replace(/      <\/div>\s*<\/div>\s*\);\s*\}/, "      </div>\n      )}\n    </div>\n  );\n}");
fs.writeFileSync('src/components/G12.tsx', code);
