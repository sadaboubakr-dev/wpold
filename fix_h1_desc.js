import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// The short description under H1
content = content.replace(
    /className="text-sm font-medium text-zinc-600 dark:text-zinc-400 mt-1"/g,
    'className="text-sm font-medium text-[#686A6C] dark:text-[#686A6C] mt-1"'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Restyled h1 desc to Nardo Grey');
