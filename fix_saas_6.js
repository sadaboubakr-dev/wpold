import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// The active quota block is missing ambient-card because the old class was different. Let's make sure.
content = content.replace(
    /className="relative overflow-hidden p-6 md:p-8 rounded-\[2rem\] border border-white\/60 dark:border-white\/10 bg-white\/40 dark:bg-zinc-900\/40 backdrop-blur-2xl shadow-\[0_8px_30px_rgb\(0,0,0,0.04\)\] dark:shadow-\[0_8px_30px_rgb\(0,0,0,0.2\)\]"/g,
    'className="ambient-card overflow-hidden p-6 md:p-8 rounded-[2rem] reflection-shine relative"'
);

// We replaced it partially before. Let's make sure it's correct.
content = content.replace(
    'className="ambient-card overflow-hidden p-6 md:p-8 rounded-[2rem] reflection-shine"',
    'className="ambient-card overflow-hidden p-6 md:p-8 rounded-[2rem] reflection-shine relative"'
);

// Quotas Progress Bars
content = content.replace(
    /className="p-5 rounded-3xl bg-black\/\[0.02\] dark:bg-white\/\[0.02\] border border-black\/5 dark:border-white\/5 shadow-sm"/g,
    'className="ambient-card p-5 rounded-3xl reflection-shine"'
);

// Pricing plans cards
content = content.replace(
    /className={`group relative flex flex-col justify-between h-full p-6 md:p-8 rounded-\[2rem\] transition-all duration-300 backdrop-blur-xl shadow-\[0_8px_30px_rgb\(0,0,0,0.04\)\] dark:shadow-\[0_8px_30px_rgb\(0,0,0,0.2\)\] \${/g,
    'className={`group relative flex flex-col justify-between h-full p-6 md:p-8 rounded-[2rem] transition-all duration-300 ${'
);
content = content.replace(
    /border-2 border-emerald-500\/50 bg-white\/80 dark:bg-zinc-800\/80 hover:-translate-y-1/g,
    'ambient-card border-2 border-emerald-500/50 hover:-translate-y-1'
);
content = content.replace(
    /border-2 border-emerald-500\/80 bg-emerald-50\/60 dark:bg-emerald-900\/20 hover:-translate-y-0.5/g,
    'ambient-card border-2 border-emerald-500/80 hover:-translate-y-0.5'
);

content = content.replace(
    /className="p-3.5 rounded-3xl bg-white\/50 dark:bg-zinc-800\/40 border border-white\/60 dark:border-white\/5 shadow-inner space-y-2.5 text-xs"/g,
    'className="p-3.5 rounded-3xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/5 dark:border-white/5 space-y-2.5 text-xs"'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Fixed SaaSPlans 6');
