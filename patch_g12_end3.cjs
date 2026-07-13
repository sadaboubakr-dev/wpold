const fs = require('fs');
let code = fs.readFileSync('src/components/G12.tsx', 'utf8');
code = code.replace(/      <\/div>\n    <\/div>\n  \);\n\}/, "      </div>\n      )}\n    </div>\n  );\n}");
fs.writeFileSync('src/components/G12.tsx', code);
