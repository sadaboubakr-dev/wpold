import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// Replace the normal button style from black to green
content = content.replace(
    "'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-100 shadow-md active:scale-[0.98]'",
    "'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md active:scale-[0.98]'"
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Restyled standard buttons to emerald green');
