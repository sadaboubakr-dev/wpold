import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

// Sales KPI
content = content.replace(/text-success font-bold flex items-center/g, 'text-emerald-600 dark:text-emerald-400 font-bold flex items-center');
content = content.replace(/shrink-0 text-success/g, 'shrink-0 text-emerald-600 dark:text-emerald-400');
content = content.replace(/bg-success-500\/10 text-success rounded-xl border border-success-500\/25 shadow-sm shadow-success-500\/10 relative z-10/g, 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl ring-1 ring-inset ring-emerald-600/20 dark:ring-emerald-500/20 shadow-sm relative z-10');

// Purchases KPI
content = content.replace(/text-warning font-bold flex items-center/g, 'text-rose-600 dark:text-rose-400 font-bold flex items-center');
content = content.replace(/shrink-0 text-warning/g, 'shrink-0 text-rose-600 dark:text-rose-400');
content = content.replace(/bg-warning\/10 text-warning rounded-xl border border-warning\/25 shadow-sm shadow-warning\/10 relative z-10/g, 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-xl ring-1 ring-inset ring-rose-600/20 dark:ring-rose-500/20 shadow-sm relative z-10');

// Result KPI
content = content.replace(/bg-primary\/15 text-primary-400 rounded-xl border border-primary\/30 shadow-sm shadow-primary\/10 relative z-10/g, 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl ring-1 ring-inset ring-blue-600/20 dark:ring-blue-500/20 shadow-sm relative z-10');

// Treasury KPI (This one had the exact same classes as Sales initially, but Sales was replaced above, wait...)
// Actually, since I used global replace for Sales, Treasury might have been affected if they matched exactly.
// Let's check if there are any remaining `bg-success-500/10`
// Treasury icon is a Wallet
