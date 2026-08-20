import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

content = content.replace(
    'className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight"',
    'className="text-2xl font-black text-[#686A6C] dark:text-[#686A6C] tracking-tight"'
);

content = content.replace(
    'className="text-lg font-extrabold text-zinc-900 dark:text-white"',
    'className="text-lg font-extrabold text-[#686A6C] dark:text-[#686A6C]"'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
