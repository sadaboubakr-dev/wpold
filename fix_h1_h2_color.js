import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// Replace H1 color
content = content.replace(
    'className="text-2xl sm:text-3xl md:text-4xl font-black text-[#686A6C] dark:text-[#686A6C] tracking-tight"',
    'className="text-2xl sm:text-3xl md:text-4xl font-black text-emerald-900 dark:text-emerald-500 tracking-tight"'
);

// Replace H2 color
content = content.replace(
    'className="text-3xl font-black text-[#686A6C] dark:text-[#686A6C] tracking-tight"',
    'className="text-3xl font-black text-emerald-900 dark:text-emerald-500 tracking-tight"'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Restyled H1 and H2 to dark green');
