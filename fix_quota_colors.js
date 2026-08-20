import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// Update labels text color (gris cassé avec vert)
content = content.replace(
    /className="flex items-center gap-2 text-zinc-800 dark:text-white font-bold"/g,
    'className="flex items-center gap-2 text-emerald-800/70 dark:text-emerald-200/70 font-bold"'
);

// Update Sociétés number color
content = content.replace(
    /<span className="font-black text-zinc-950 dark:text-white font-mono text-\[12px\]">\s*\{plan\.maxCompanies === -1 \? 'Illimitées' : plan\.maxCompanies\}\s*<\/span>/,
    `<span className="font-black text-emerald-600 dark:text-emerald-400 font-mono text-[12px]">
                        {plan.maxCompanies === -1 ? 'Illimitées' : plan.maxCompanies}
                      </span>`
);

// Update Factures number color
content = content.replace(
    /<span className="font-black text-zinc-950 dark:text-white font-mono text-\[12px\]">\s*\{plan\.maxFacturesPerMonth === -1 \? 'Illimitées' : plan\.maxFacturesPerMonth\}\s*<\/span>/,
    `<span className="font-black text-blue-600 dark:text-blue-400 font-mono text-[12px]">
                        {plan.maxFacturesPerMonth === -1 ? 'Illimitées' : plan.maxFacturesPerMonth}
                      </span>`
);

// Update Collaborateurs number color
content = content.replace(
    /<span className="font-black text-zinc-950 dark:text-white font-mono text-\[12px\]">\s*\{plan\.maxUsers === -1 \? 'Illimités' : plan\.maxUsers\}\s*<\/span>/,
    `<span className="font-black text-purple-600 dark:text-purple-400 font-mono text-[12px]">
                        {plan.maxUsers === -1 ? 'Illimités' : plan.maxUsers}
                      </span>`
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Restyled quota numbers and text');
