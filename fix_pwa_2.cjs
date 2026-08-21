const fs = require('fs');
let content = fs.readFileSync('src/components/InstallPWA.tsx', 'utf8');
content = content.replace('PaperProps={{ ...({} as any),', 'PaperProps={{');
content = content.replace('PaperProps={{', '{...({ PaperProps: {');
content = content.replace('maxWidth: \'400px\'\n          }\n        }}', 'maxWidth: \'400px\'\n          }\n        } } as any)}');
fs.writeFileSync('src/components/InstallPWA.tsx', content);
