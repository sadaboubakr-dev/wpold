import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

// Revert the KPI 1 label back to zinc-400
content = content.replace(/<span className="text-\[10px\] text-emerald-500 dark:text-emerald-400 font-black uppercase tracking-widest">\{t\('dashboard\.salesHT'\)\}<\/span>/g, '<span className="text-[10px] text-zinc-400 font-black uppercase tracking-widest">{t(\'dashboard.salesHT\')}</span>');

fs.writeFileSync('src/components/Dashboard.tsx', content);
console.log('REVERTED SALES HT LABEL TO ZINC-400');
