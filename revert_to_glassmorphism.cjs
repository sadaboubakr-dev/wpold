const fs = require('fs');
let content = fs.readFileSync('src/components/SuperAdminSaaS.tsx', 'utf8');

// Header styles to emerald
content = content.replace(
  /p-2\.5 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white/,
  'p-2.5 rounded-2xl bg-white dark:bg-zinc-800/80 shadow-[0_8px_16px_-6px_rgba(16,185,129,0.2)] border border-emerald-100 dark:border-emerald-900/30 text-emerald-600 dark:text-emerald-400'
);
content = content.replace(
  /<h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-zinc-900 dark:text-white tracking-tight">/,
  '<h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-emerald-900 dark:text-emerald-500 tracking-tight">'
);
content = content.replace(
  /<p className="text-sm font-medium text-zinc-500 mt-1">/,
  '<p className="text-sm font-medium text-emerald-700/70 dark:text-emerald-400/70 mt-1">'
);

// Cards
content = content.replace(/bg-white dark:bg-zinc-900\/40 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between p-6 rounded-2xl space-y-4/g, 'ambient-card flex flex-col justify-between p-6 md:p-8 rounded-[2rem] reflection-shine space-y-4');
content = content.replace(/bg-white dark:bg-zinc-900\/40 border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl space-y-1/g, 'ambient-card p-5 rounded-[2rem] reflection-shine space-y-1');
content = content.replace(/bg-white dark:bg-zinc-900\/40 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl space-y-6/g, 'ambient-card p-6 md:p-8 rounded-[2rem] reflection-shine space-y-6');

// Buttons / Text / Labels
content = content.replace(/bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200 text-white/g, 'bg-emerald-600 hover:bg-emerald-700 text-white');
content = content.replace(/accent-zinc-900 dark:accent-white/g, 'accent-emerald-600');
content = content.replace(/bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-sm/g, 'bg-emerald-600 text-white shadow-xs');
content = content.replace(/bg-zinc-50 dark:bg-zinc-900\/50 border border-zinc-100 dark:border-zinc-800/g, 'bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-800/30');

// Modal styles
content = content.replace(/bg-zinc-900\/40 backdrop-blur-sm animate-fade-in/g, 'bg-zinc-950/70 backdrop-blur-sm animate-fade-in');
content = content.replace(/bg-white dark:bg-zinc-950 text-black dark:text-white rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-xl/g, 'bg-white text-black rounded-[2rem] border border-zinc-200/80 dark:border-zinc-800/80 p-6 shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10');
content = content.replace(/bg-transparent text-zinc-900 dark:text-white/g, 'bg-white text-black');

// Text colors back to emerald? Let's check text-zinc-900 dark:text-white 
// Since we did a blanket replace earlier for emerald text... I'll manually revert specific ones if needed, but maybe leave some zinc. Let's see what happens.
fs.writeFileSync('src/components/SuperAdminSaaS.tsx', content);
