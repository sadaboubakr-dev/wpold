const fs = require('fs');
let code = fs.readFileSync('src/components/SuperAdminSaaS.tsx', 'utf8');

code = code.replace(
  'useTheme\n  List,',
  'useTheme,\n  List,'
);

fs.writeFileSync('src/components/SuperAdminSaaS.tsx', code);
