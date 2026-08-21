const fs = require('fs');
let content = fs.readFileSync('src/components/BilanTCR.tsx', 'utf8');
content = content.replace('text-zinc-100 dark:text-white tracking-tight flex items-center gap-2', 'text-black dark:text-white tracking-tight flex items-center gap-2');
fs.writeFileSync('src/components/BilanTCR.tsx', content);

let glContent = fs.readFileSync('src/components/GrandLivre.tsx', 'utf8');
glContent = glContent.replace('text-black dark: tracking-tight', 'text-black dark:text-white tracking-tight');
fs.writeFileSync('src/components/GrandLivre.tsx', glContent);
