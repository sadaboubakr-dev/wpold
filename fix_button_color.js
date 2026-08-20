import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

content = content.replace(
    /: plan\.isPopular[\s\S]*?\?'bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-lg shadow-emerald-600\/25 active:scale-\[0\.98\]'[\s\S]*?: 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-100 shadow-md active:scale-\[0\.98\]'/g,
    `: plan.isPopular
                      ? 'bg-emerald-300 hover:bg-emerald-400 text-emerald-950 shadow-lg shadow-emerald-300/25 active:scale-[0.98]'
                      : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 dark:bg-emerald-900/60 dark:hover:bg-emerald-800/80 dark:text-emerald-100 shadow-md active:scale-[0.98]'`
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Restyled CTA buttons to light green');
