import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

// The h3 is currently: <h3 className="font-extrabold text-white text-sm uppercase tracking-wider flex items-center gap-2">
content = content.replace(/className="font-extrabold text-white text-sm uppercase tracking-wider flex items-center gap-2"/g, 'className="font-extrabold text-zinc-600 dark:text-zinc-400 text-sm uppercase tracking-wider flex items-center gap-2"');

fs.writeFileSync('src/components/Dashboard.tsx', content);
console.log('UPDATED H3 COLOR');
