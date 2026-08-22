const fs = require('fs');
let content = fs.readFileSync('vite.config.ts', 'utf8');

content = content.replace("'logo.png'", "'pwa-logo.svg', 'pwa-logo-192.svg'");

fs.writeFileSync('vite.config.ts', content);
console.log('vite.config.ts includeAssets updated');
