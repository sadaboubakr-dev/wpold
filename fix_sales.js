import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

// The KPI 1 label
content = content.replace(/<span className="text-\[10px\] text-zinc-400 font-black uppercase tracking-widest">\{t\('dashboard\.salesHT'\)\}<\/span>/g, '<span className="text-[10px] text-emerald-500 dark:text-emerald-400 font-black uppercase tracking-widest">{t(\'dashboard.salesHT\')}</span>');

// The KPI 1 number
content = content.replace(/<div className="text-2xl font-black font-mono text-zinc-900 dark:text-white tracking-tight">\s*\{totalSalesHT\?\.toLocaleString\(\)\} <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">DA<\/span>\s*<\/div>/g, '<div className="text-2xl font-black font-mono text-emerald-500 dark:text-emerald-400 tracking-tight">\n              {totalSalesHT?.toLocaleString()} <span className="text-xs font-semibold text-emerald-500/70 dark:text-emerald-400/70">DA</span>\n            </div>');

fs.writeFileSync('src/components/Dashboard.tsx', content);
console.log('UPDATED SALES HT TO GREEN');
