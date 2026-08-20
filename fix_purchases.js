import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

// Find KPI 2 block by splitting on dashboard.purchasesHT
let parts = content.split("t('dashboard.purchasesHT')");
if (parts.length === 2) {
    let rightPart = parts[1];
    
    // Replace the first occurrence of the number classes
    rightPart = rightPart.replace(
        '<div className="text-2xl font-black font-mono text-zinc-900 dark:text-white tracking-tight">\n              {totalPurchasesHT?.toLocaleString()} <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">DA</span>\n            </div>',
        '<div className="text-2xl font-black font-mono text-warning tracking-tight">\n              {totalPurchasesHT?.toLocaleString()} <span className="text-xs font-semibold text-warning/70">DA</span>\n            </div>'
    );
    
    content = parts[0] + "t('dashboard.purchasesHT')" + rightPart;
    fs.writeFileSync('src/components/Dashboard.tsx', content);
    console.log('UPDATED PURCHASES HT NUMBER TO WARNING COLOR');
} else {
    console.log('COULD NOT FIND PURCHASES HT MARKER');
}
