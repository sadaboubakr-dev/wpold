const fs = require('fs');
let file = 'src/components/SuperAdminSaaS.tsx';
let content = fs.readFileSync(file, 'utf8');
content = content.replace(/className="([^"]*)bg-white dark:bg-zinc-900([^"]*)"/g, 'className="$1bg-white text-black$2"');
fs.writeFileSync(file, content);
