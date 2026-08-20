import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// The main header description
content = content.replace(
    'className="text-sm font-medium text-[#686A6C] dark:text-[#686A6C] mt-1"',
    'className="text-sm font-medium text-emerald-700/70 dark:text-emerald-400/70 mt-1"'
);

// The active plan text
content = content.replace(
    'className="text-sm font-semibold text-zinc-800 dark:text-zinc-300"',
    'className="text-sm font-semibold text-emerald-800/80 dark:text-emerald-300/80"'
);
content = content.replace(
    'className="text-xs font-medium text-zinc-600 dark:text-zinc-400"',
    'className="text-xs font-medium text-emerald-700/70 dark:text-emerald-400/70"'
);

// The plan descriptions
content = content.replace(
    /className="text-xs text-zinc-600 dark:text-zinc-400 h-10 mb-5 leading-relaxed font-medium line-clamp-2"/g,
    'className="text-xs text-emerald-700/70 dark:text-emerald-400/70 h-10 mb-5 leading-relaxed font-medium line-clamp-2"'
);

// The bottom section description
content = content.replace(
    'className="text-sm font-medium text-zinc-600 dark:text-zinc-400 mt-1 max-w-2xl"',
    'className="text-sm font-medium text-emerald-700/70 dark:text-emerald-400/70 mt-1 max-w-2xl"'
);


fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Restyled paragraphs to grayish green');
