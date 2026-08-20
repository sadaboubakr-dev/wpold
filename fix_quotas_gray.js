import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// The labels (Sociétés, Factures, Collaborateurs)
content = content.replace(
    /className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300 font-bold text-xs"/g,
    'className="flex items-center gap-2 text-[#686A6C] dark:text-[#686A6C] font-bold text-xs"'
);

// The values (e.g. 1 / ∞)
content = content.replace(
    /className="text-sm font-black text-zinc-900 dark:text-white font-mono"/g,
    'className="text-sm font-black text-[#686A6C] dark:text-[#686A6C] font-mono"'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Restyled quota texts to Nardo Grey');
