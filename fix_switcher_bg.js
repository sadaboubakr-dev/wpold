import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

content = content.replace(
    'className="p-1 rounded-2xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center gap-1"',
    'className="p-1.5 rounded-2xl bg-white dark:bg-zinc-800/80 shadow-sm border border-zinc-200/60 dark:border-zinc-700/60 flex items-center gap-1.5"'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Restyled switcher background');
