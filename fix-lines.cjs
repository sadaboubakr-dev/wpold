const fs = require('fs');
let file = 'src/components/SuperAdminSaaS.tsx';
let content = fs.readFileSync(file, 'utf8');

// fix lines 405, 492, 508 
content = content.replace(/bg-white text-zinc-900\/50/g, 'bg-zinc-50 dark:bg-zinc-800/50');
content = content.replace(/bg-white text-zinc-900\/60/g, 'bg-zinc-50 dark:bg-zinc-800/60');
// wait, we wanted bg-white text-zinc-900 for fields, not thead or div wrappers. 
// It's okay to revert wrappers to their dark variants if needed, or just leave them as white.
fs.writeFileSync(file, content);
