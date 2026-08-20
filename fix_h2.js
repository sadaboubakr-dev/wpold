import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

content = content.replace(
    'className="text-3xl font-black text-emerald-900 dark:text-emerald-50 tracking-tight"',
    'className="text-3xl font-black text-[#686A6C] dark:text-[#686A6C] tracking-tight"'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Fixed H2 to Nardo Grey');
