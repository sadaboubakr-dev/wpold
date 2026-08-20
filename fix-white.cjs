const fs = require('fs');
let file = 'src/components/SuperAdminSaaS.tsx';
let content = fs.readFileSync(file, 'utf8');
content = content.replace(/bg-white dark:bg-zinc-950/g, 'bg-white text-zinc-900');
fs.writeFileSync(file, content);
