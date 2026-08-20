import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

// I'll make sure Treasury is violet (since Sales replacement might have made it emerald)
content = content.replace(/<Wallet className="w-5 h-5" \/>\s*<\/div>/g, '<Wallet className="w-5 h-5" />\n          </div>');

// Wait, the treasury one has the Wallet icon. Let's find the exact div wrapper.
let lines = content.split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('<Wallet className="w-5 h-5" />')) {
    // the line before is the div
    if (lines[i-1].includes('bg-emerald-50')) {
      lines[i-1] = lines[i-1].replace(/bg-emerald-50 dark:bg-emerald-500\/10 text-emerald-600 dark:text-emerald-400 rounded-xl ring-1 ring-inset ring-emerald-600\/20 dark:ring-emerald-500\/20 shadow-sm relative z-10/g, 'bg-violet-50 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400 rounded-xl ring-1 ring-inset ring-violet-600/20 dark:ring-violet-500/20 shadow-sm relative z-10');
    }
  }
}

fs.writeFileSync('src/components/Dashboard.tsx', lines.join('\n'));
console.log('UPDATED TREASURY ICON TO VIOLET');
