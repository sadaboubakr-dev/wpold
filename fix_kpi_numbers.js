import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

// KPI 1 Number
content = content.replace(/text-2xl font-black font-mono text-emerald-500 dark:text-emerald-400 tracking-tight/g, 'text-2xl font-black font-mono text-zinc-900 dark:text-white tracking-tight');
content = content.replace(/text-xs text-emerald-500 dark:text-emerald-400/g, 'text-xs font-semibold text-zinc-500 dark:text-zinc-400');

// KPI 2 Number
content = content.replace(/text-2xl font-black font-mono text-zinc-500 dark:text-zinc-400 tracking-tight/g, 'text-2xl font-black font-mono text-zinc-900 dark:text-white tracking-tight');

// KPI 3 Number (conditional)
content = content.replace(/text-2xl font-black font-mono tracking-tight \$\{rawResult >= 0 \? 'text-zinc-500 dark:text-zinc-400' : 'text-danger'\}/g, 'text-2xl font-black font-mono tracking-tight text-zinc-900 dark:text-white');
// The span in KPI3 is already: <span className="text-xs text-zinc-500 dark:text-zinc-400">DA</span> - let's make it consistent with font-semibold
content = content.replace(/<span className="text-xs text-zinc-500 dark:text-zinc-400">DA<\/span>/g, '<span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">DA</span>');

// KPI 4 Number
content = content.replace(/text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400 tracking-tight/g, 'text-2xl font-black font-mono text-zinc-900 dark:text-white tracking-tight');
content = content.replace(/text-xs text-emerald-600\/70 dark:text-emerald-200\/70/g, 'text-xs font-semibold text-zinc-500 dark:text-zinc-400');

fs.writeFileSync('src/components/Dashboard.tsx', content);
console.log('UPDATED KPI NUMBERS TO PROFESSIONAL COLORS');
