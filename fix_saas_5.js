import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// Replace active subscription container
content = content.replace(
    'className="relative overflow-hidden p-6 md:p-8 rounded-[2rem] border border-white/60 dark:border-white/10 bg-white/40 dark:bg-zinc-900/40 backdrop-blur-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)]"',
    'className="ambient-card overflow-hidden p-6 md:p-8 rounded-[2rem] reflection-shine"'
);

// Remove the inline styles of quota bars
content = content.replace(
    /className="p-5 rounded-3xl bg-white\/70 dark:bg-zinc-800\/60 border border-white\/80 dark:border-white\/5 shadow-sm ring-1 ring-black\/5 dark:ring-white\/5 backdrop-blur-md"/g,
    'className="p-5 rounded-3xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/5 dark:border-white/5 shadow-sm"'
);

// Replace pricing plans cards
content = content.replace(
    /: 'border border-white\/60 dark:border-white\/5 bg-white\/40 dark:bg-zinc-900\/40 hover:bg-white\/60 dark:hover:bg-zinc-800\/60 hover:-translate-y-0.5'/g,
    ": 'ambient-card border-transparent hover:-translate-y-0.5'"
);

content = content.replace(
    /className="p-6 rounded-\[2rem\] border border-white\/60 dark:border-white\/5 bg-white\/40 dark:bg-zinc-900\/40 backdrop-blur-xl shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-6"/g,
    'className="ambient-card p-6 rounded-[2rem] flex flex-col md:flex-row md:items-center md:justify-between gap-6"'
);

// Plan cards hover states and base styles are complex, let's see.
fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Fixed SaaSPlans dashboard style.');
