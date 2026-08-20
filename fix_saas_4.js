import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// 1. h1 in header
content = content.replace(
    'className="text-3xl md:text-4xl font-black text-zinc-950 dark:text-white tracking-tight"',
    'className="text-3xl md:text-4xl font-black text-[#686A6C] dark:text-[#686A6C] tracking-tight"'
);

// 2. p in header
content = content.replace(
    '<p className="text-sm font-medium text-zinc-600 dark:text-zinc-400 mt-1">',
    '<p className="text-sm font-medium text-[#686A6C] dark:text-[#686A6C] mt-1">'
);

// 3. Quota headers (the label)
content = content.replace(
    /className="flex items-center gap-2 text-zinc-800 dark:text-zinc-200 font-bold text-xs"/g,
    'className="flex items-center gap-2 text-[#686A6C] dark:text-[#686A6C] font-bold text-xs"'
);

// 4. Quota values
content = content.replace(
    /className="text-sm font-black text-zinc-950 dark:text-white font-mono"/g,
    'className="text-sm font-black text-[#686A6C] dark:text-[#686A6C] font-mono"'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Fixed SaaSPlans texts to Nardo Grey');
