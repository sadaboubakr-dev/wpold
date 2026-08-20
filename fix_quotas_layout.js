import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// Replace the flex row with a flex column layout for the three quota items.
content = content.replace(
    /<div className="flex items-center justify-between mb-3">/g,
    '<div className="flex flex-col gap-2 mb-4">'
);

content = content.replace(
    /className="text-sm font-black text-\[#686A6C\] dark:text-\[#686A6C\] font-mono"/g,
    'className="text-2xl font-black text-[#686A6C] dark:text-[#686A6C] font-mono tracking-tight"'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Restyled quota layouts');
