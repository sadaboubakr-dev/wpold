const fs = require('fs');
let content = fs.readFileSync('src/components/BilanTCR.tsx', 'utf8');

content = content.replace(/text-zinc-900 dark:text-white/g, 'text-zinc-100');

fs.writeFileSync('src/components/BilanTCR.tsx', content);
