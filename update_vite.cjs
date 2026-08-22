const fs = require('fs');
let content = fs.readFileSync('vite.config.ts', 'utf8');

// replace 'logo.png' with 'pwa-logo.svg' and 'pwa-logo-192.svg'
content = content.replace("src: 'logo.png',", "src: 'pwa-logo-192.svg',");
content = content.replace("src: 'logo.png',", "src: 'pwa-logo.svg',");
content = content.replace("'image/png'", "'image/svg+xml'");
content = content.replace("'image/png'", "'image/svg+xml'");

fs.writeFileSync('vite.config.ts', content);
console.log('vite.config.ts updated');
