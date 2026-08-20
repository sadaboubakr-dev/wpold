import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// Replace price numbers
content = content.replace(
    /className="text-3xl sm:text-4xl font-black text-zinc-950 dark:text-white font-mono tracking-tight"/g,
    'className="text-3xl sm:text-4xl font-black text-emerald-600 dark:text-emerald-500 font-mono tracking-tight"'
);

// Replace currency
content = content.replace(
    /className="text-xs font-black text-zinc-800 dark:text-zinc-400 uppercase tracking-widest"/g,
    'className="text-xs font-black text-emerald-600 dark:text-emerald-500 uppercase tracking-widest"'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Restyled price numbers to emerald');
