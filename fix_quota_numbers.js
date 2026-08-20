import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// Replace Sociétés quota number
content = content.replace(
    /className="text-2xl font-black text-\[#686A6C\] dark:text-\[#686A6C\] font-mono tracking-tight"\>\s*\{companiesCount\}/,
    'className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono tracking-tight">\n                    {companiesCount}'
);

// Replace Factures quota number
content = content.replace(
    /className="text-2xl font-black text-\[#686A6C\] dark:text-\[#686A6C\] font-mono tracking-tight"\>\s*\{invoicesCount\}/,
    'className="text-xl font-black text-blue-600 dark:text-blue-400 font-mono tracking-tight">\n                    {invoicesCount}'
);

// Replace Utilisateurs quota number
content = content.replace(
    /className="text-2xl font-black text-\[#686A6C\] dark:text-\[#686A6C\] font-mono tracking-tight"\>\s*\{usersCount\}/,
    'className="text-xl font-black text-purple-600 dark:text-purple-400 font-mono tracking-tight">\n                    {usersCount}'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Restyled quota numbers to smaller size and respective colors');
