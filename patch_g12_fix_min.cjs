const fs = require('fs');
let code = fs.readFileSync('src/components/G12.tsx', 'utf8');

code = code.replace(
  '                    </tr>\n                    \n                  <tr className="bg-emerald-600 text-white font-bold text-sm">',
  '                    </tr>\n                  )}\n                  <tr className="bg-emerald-600 text-white font-bold text-sm">'
);

fs.writeFileSync('src/components/G12.tsx', code);
