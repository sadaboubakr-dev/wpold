const fs = require('fs');
let content = fs.readFileSync('src/components/SuperAdminSaaS.tsx', 'utf8');

// Modals themselves
content = content.replace(/bg-transparent text-emerald-900 dark:text-emerald-100 rounded-\[2rem\] border/g, 'bg-white dark:bg-zinc-950 text-black dark:text-white rounded-[2rem] border');

// Inputs inside modals and elsewhere
content = content.replace(/bg-transparent text-emerald-900 dark:text-emerald-100/g, 'bg-transparent text-zinc-900 dark:text-white');

// Any remaining text-zinc-900? We wanted headings in ambient-card to be #686A6C. 
// Did text-zinc-900 dark:text-white for normal text get converted to emerald?
// Earlier I did: `font-black text-zinc-900 dark:text-white` -> `font-black text-emerald-600 dark:text-emerald-400`
// What about `text-emerald-600 dark:text-emerald-400` for headings? It's fine for stats numbers. 
// But let's check `text-zinc-900`
fs.writeFileSync('src/components/SuperAdminSaaS.tsx', content);
