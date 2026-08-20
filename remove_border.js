import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

content = content.replace(
    'className="p-1.5 rounded-2xl bg-white dark:bg-zinc-800/80 shadow-sm border border-zinc-200/60 dark:border-zinc-700/60 flex items-center gap-1.5"',
    'className="p-1.5 rounded-2xl bg-white dark:bg-zinc-800/80 shadow-sm flex items-center gap-1.5"'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Removed border from switcher');
