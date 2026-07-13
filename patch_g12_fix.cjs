const fs = require('fs');
let code = fs.readFileSync('src/components/G12.tsx', 'utf8');

code = code.replace(
  '          </div>\n        </div>\n       <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">',
  '          </div>\n        </div>\n      )}\n       <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">'
);

fs.writeFileSync('src/components/G12.tsx', code);
