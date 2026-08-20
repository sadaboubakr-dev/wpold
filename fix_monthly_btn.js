import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

content = content.replace(
    /billingCycle === 'MONTHLY'\s*\?\s*'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs'/,
    "billingCycle === 'MONTHLY'\n                ? 'bg-emerald-600 text-white shadow-xs'"
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Restyled monthly button to match yearly active state');
