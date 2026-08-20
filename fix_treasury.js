import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

let parts = content.split("t('dashboard.treasury')");
if (parts.length === 2) {
    let rightPart = parts[1];
    
    // Replace the first occurrence of the number classes
    rightPart = rightPart.replace(
        '<div className="text-2xl font-black font-mono text-zinc-900 dark:text-white tracking-tight">\n              {totalTreasury?.toLocaleString()} <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">DA</span>\n            </div>',
        '<div className="text-2xl font-black font-mono text-emerald-700 dark:text-emerald-500 tracking-tight">\n              {totalTreasury?.toLocaleString()} <span className="text-xs font-semibold text-emerald-700/70 dark:text-emerald-500/70">DA</span>\n            </div>'
    );
    
    content = parts[0] + "t('dashboard.treasury')" + rightPart;
    fs.writeFileSync('src/components/Dashboard.tsx', content);
    console.log('UPDATED TREASURY HT NUMBER TO DARK GREEN COLOR');
} else {
    console.log('COULD NOT FIND TREASURY HT MARKER');
}
