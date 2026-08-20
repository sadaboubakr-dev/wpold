import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

// Replace badge labels
content = content.replace(/text-white dark:text-zinc-300 font-black uppercase/g, 'text-emerald-100 dark:text-emerald-100/80 font-black uppercase');

// Replace badge values
content = content.replace(/text-white dark:text-zinc-100 block truncate/g, 'text-emerald-50 dark:text-emerald-50 block truncate');

// Replace badge icons container
content = content.replace(/bg-white\/20 backdrop-blur-md rounded-lg text-white shadow-sm border border-white\/30 shrink-0/g, 'bg-emerald-500/30 backdrop-blur-md rounded-lg text-emerald-50 shadow-sm border border-emerald-400/30 shrink-0');

fs.writeFileSync('src/components/Dashboard.tsx', content);
console.log('UPDATED BADGE COLORS');
