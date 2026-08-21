const fs = require('fs');
let content = fs.readFileSync('src/components/InstallPWA.tsx', 'utf8');
content = content.replace('PaperProps={{', 'PaperProps={{ ...({} as any),');
fs.writeFileSync('src/components/InstallPWA.tsx', content);
