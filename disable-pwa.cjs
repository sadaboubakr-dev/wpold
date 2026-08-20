const fs = require('fs');
let str = fs.readFileSync('vite.config.ts', 'utf8');
str = str.replace(/VitePWA\(\{[\s\S]*?\}\)/g, '');
// Clean up comma if needed
str = str.replace(/,\s*,/g, ',');
str = str.replace(/plugins:\s*\[\s*react\(\),\s*tailwindcss\(\),\s*\]/g, 'plugins: [react(), tailwindcss()]');
fs.writeFileSync('vite.config.ts', str);
console.log('Disabled VitePWA');
