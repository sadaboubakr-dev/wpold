const fs = require('fs');
let content = fs.readFileSync('vite.config.ts', 'utf8');

content = content.replace(/'pwa-logo\.svg',\s*'pwa-logo-192\.svg'/, "'logo-192.png', 'logo-512.png'");
content = content.replace(/pwa-logo-192\.svg/g, "logo-192.png");
content = content.replace(/pwa-logo\.svg/g, "logo-512.png");
content = content.replace(/'image\/svg\+xml'/g, "'image/png'");

fs.writeFileSync('vite.config.ts', content);
console.log('vite.config.ts updated to use PNGs');
