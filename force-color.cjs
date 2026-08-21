const fs = require('fs');
let file = 'src/components/Dashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

// For KPI 3 (Result) -> Make it match DollarSign icon color (text-primary-400 / text-primary)
content = content.replace(
  /<div className={`text-2xl font-black font-mono tracking-tight text-emerald-500 dark:text-emerald-400`}>/g,
  '<div className={`text-2xl font-black font-mono tracking-tight text-primary-600 dark:text-primary-400`}>'
);

content = content.replace(
  /rawResult\?.toLocaleString\(\)\} <span className="text-xs font-semibold text-emerald-500\/70 dark:text-emerald-400\/70">DA<\/span>/g,
  'rawResult?.toLocaleString()} <span className="text-xs font-semibold text-primary-600\/70 dark:text-primary-400\/70">DA</span>'
);

// For KPI 4 (Treasury) -> Make it match Wallet icon color (text-success)
content = content.replace(
  /\{totalTreasury\?\.toLocaleString\(\)\} <span className="text-xs font-semibold text-emerald-500\/70 dark:text-emerald-400\/70">DA<\/span>/g,
  '{totalTreasury?.toLocaleString()} <span className="text-xs font-semibold text-success/70">DA</span>'
);

content = content.replace(
  /<div className="text-2xl font-black font-mono text-emerald-500 dark:text-emerald-400 tracking-tight">\s*\{totalTreasury/g,
  '<div className="text-2xl font-black font-mono text-success tracking-tight">\n              {totalTreasury'
);


fs.writeFileSync(file, content);
console.log('Forced colors to match icons');
