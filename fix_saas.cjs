const fs = require('fs');
let content = fs.readFileSync('src/components/SuperAdminSaaS.tsx', 'utf8');

// 1. Remove amber styling in header
content = content.replace(
  /p-2\.5 rounded-2xl bg-white dark:bg-zinc-800\/80 shadow-\[0_8px_16px_-6px_rgba\(245,158,11,0\.2\)\] border border-amber-100 dark:border-amber-900\/30 text-amber-600 dark:text-amber-400/,
  'p-2.5 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white'
);

// 2. Change text amber -> text zinc
content = content.replace(/text-amber-900 dark:text-amber-500/g, 'text-zinc-900 dark:text-white');
content = content.replace(/text-amber-700\/70 dark:text-amber-400\/70/g, 'text-zinc-500');

// 3. Ambient card / reflection-shine
content = content.replace(/ambient-card flex flex-col justify-between p-6 rounded-2xl reflection-shine space-y-4/g, 'bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between p-6 rounded-2xl space-y-4');
content = content.replace(/ambient-card p-5 rounded-2xl reflection-shine space-y-1/g, 'bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl space-y-1');
content = content.replace(/ambient-card p-6 rounded-2xl reflection-shine space-y-6/g, 'bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl space-y-6');

// 4. Tabs active state
content = content.replace(/bg-emerald-600 text-white shadow-xs/g, 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-sm');
// Tabs unactive state hover fix if needed, but 'text-zinc-500 hover:bg-zinc-100' is fine.

// 5. Primary buttons (emerald to zinc)
// Save button in header
content = content.replace(/bg-emerald-600 hover:bg-emerald-700 text-white/g, 'bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200 text-white');
content = content.replace(/accent-emerald-600/g, 'accent-zinc-900 dark:accent-white');

// 6. Pricing box background
content = content.replace(/bg-black\/\[0\.02\] dark:bg-white\/\[0\.02\] border border-black\/5 dark:border-white\/5/g, 'bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-800');

// 7. Text colors in pricing / features
content = content.replace(/text-emerald-600 dark:text-emerald-400/g, 'text-zinc-900 dark:text-white');
content = content.replace(/bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300/g, 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200');
content = content.replace(/bg-emerald-100 dark:bg-emerald-900\/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800\/30/g, 'bg-zinc-100 dark:bg-zinc-900/40 text-zinc-900 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800/60');
content = content.replace(/bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-900\/40 dark:hover:bg-emerald-900\/60 text-emerald-900 dark:text-emerald-100/g, 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-white');

// 8. Other emerald text
content = content.replace(/text-emerald-600/g, 'text-zinc-900 dark:text-white');

// 9. Modals styling fix
content = content.replace(/bg-zinc-950\/70 backdrop-blur-sm animate-fade-in/g, 'bg-zinc-900/40 backdrop-blur-sm animate-fade-in');
content = content.replace(/bg-white text-black rounded-2xl border border-zinc-200\/80 dark:border-zinc-800\/80 p-6 shadow-xl shadow-black\/10 dark:shadow-black\/40 ring-1 ring-zinc-900\/5 dark:ring-white\/10/g, 'bg-white dark:bg-zinc-950 text-black dark:text-white rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-xl');
content = content.replace(/bg-white text-black/g, 'bg-transparent text-zinc-900 dark:text-white'); // Fix inputs inside modals

fs.writeFileSync('src/components/SuperAdminSaaS.tsx', content);
console.log('Fixed styling in SuperAdminSaaS');
