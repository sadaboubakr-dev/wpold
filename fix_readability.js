import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// Fix H1 conflicting dark mode text classes
content = content.replace(
    'className="text-3xl md:text-4xl font-black text-zinc-950 dark:text-black dark:text-white tracking-tight"',
    'className="text-3xl md:text-4xl font-black text-zinc-900 dark:text-white tracking-tight"'
);

// Fix H2 unreadable Nardo Grey
content = content.replace(
    'className="text-3xl font-black text-[#686A6C] dark:text-[#686A6C] tracking-tight"',
    'className="text-3xl font-black text-zinc-900 dark:text-white tracking-tight"'
);

// Fix H3 unreadable Nardo Grey
content = content.replace(
    /className="text-2xl font-black text-\[#686A6C\] dark:text-\[#686A6C\] tracking-tight"/g,
    'className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight"'
);
content = content.replace(
    /className="text-lg font-extrabold text-\[#686A6C\] dark:text-\[#686A6C\]"/g,
    'className="text-lg font-extrabold text-zinc-900 dark:text-white"'
);

// Fix other Nardo Grey elements that might be unreadable
content = content.replace(
    /className="text-sm font-medium text-\[#686A6C\] dark:text-\[#686A6C\] mt-1"/g,
    'className="text-sm font-medium text-zinc-600 dark:text-zinc-400 mt-1"'
);

content = content.replace(
    /className="flex items-center gap-2 text-\[#686A6C\] dark:text-\[#686A6C\] font-bold text-xs"/g,
    'className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300 font-bold text-xs"'
);

content = content.replace(
    /className="text-sm font-black text-\[#686A6C\] dark:text-\[#686A6C\] font-mono"/g,
    'className="text-sm font-black text-zinc-900 dark:text-white font-mono"'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Fixed readability');
