import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

// Replace KPI numbers and "DA" units with green
content = content.replace(/text-zinc-500 dark:text-zinc-400/g, 'text-emerald-500 dark:text-emerald-400');

// KPI 4 is already text-emerald-600, let's make it text-emerald-500 for consistency if needed, or leave it. 
// Let's replace text-emerald-600 with text-emerald-500 to match.
content = content.replace(/text-emerald-600 dark:text-emerald-400/g, 'text-emerald-500 dark:text-emerald-400');
content = content.replace(/text-emerald-600\/70 dark:text-emerald-200\/70/g, 'text-emerald-500 dark:text-emerald-400');

fs.writeFileSync('src/components/Dashboard.tsx', content);
console.log('UPDATED KPI COLORS');
