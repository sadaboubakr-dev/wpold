import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

content = content.replace(
    /<span className="leading-relaxed">\{feat\}<\/span>/g,
    '<span className="leading-relaxed text-black dark:text-black">{feat}</span>'
);

content = content.replace(
    /className="flex items-start gap-2.5 text-xs text-zinc-900 dark:text-white font-semibold"/g,
    'className="flex items-start gap-2.5 text-xs text-black dark:text-black font-semibold"'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Restyled features span to black');
