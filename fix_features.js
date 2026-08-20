import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// Fix limit and capability section titles
content = content.replace(
    /className="text-\[10px\] font-black uppercase tracking-widest text-zinc-500 dark:text-zinc-400 pl-1"/g,
    'className="text-[10px] font-black uppercase tracking-widest text-[#686A6C] dark:text-[#686A6C] pl-1"'
);

// Fix feature items texts
content = content.replace(
    /className="flex items-start gap-2.5 text-xs text-zinc-900 dark:text-zinc-300 font-semibold"/g,
    'className="flex items-start gap-2.5 text-xs text-zinc-900 dark:text-white font-semibold"'
);

// Fix other specific item texts that should be readable
content = content.replace(
    /className="flex items-center gap-2 text-zinc-800 dark:text-zinc-300 font-bold"/g,
    'className="flex items-center gap-2 text-zinc-800 dark:text-white font-bold"'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
