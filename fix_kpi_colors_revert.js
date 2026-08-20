import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');
let lines = content.split('\n');

// Restore Purchases HT (lines ~427, 428)
for (let i = 420; i <= 435; i++) {
  if (lines[i] && lines[i].includes('totalPurchasesHT')) {
    lines[i-1] = lines[i-1].replace(/text-emerald-500 dark:text-emerald-400/g, 'text-zinc-500 dark:text-zinc-400');
    lines[i] = lines[i].replace(/text-emerald-500 dark:text-emerald-400/g, 'text-zinc-500 dark:text-zinc-400');
  }
}

// Restore Result HT (lines ~443, 444)
for (let i = 435; i <= 450; i++) {
  if (lines[i] && lines[i].includes('rawResult')) {
    lines[i] = lines[i].replace(/text-emerald-500 dark:text-emerald-400/g, 'text-zinc-500 dark:text-zinc-400');
    lines[i+1] = lines[i+1].replace(/text-emerald-500 dark:text-emerald-400/g, 'text-zinc-500 dark:text-zinc-400');
  }
}

// Restore Treasury (lines ~459, 460)
for (let i = 450; i <= 470; i++) {
  if (lines[i] && lines[i].includes('totalTreasury')) {
    lines[i-1] = lines[i-1].replace(/text-emerald-500 dark:text-emerald-400/g, 'text-emerald-600 dark:text-emerald-400');
    lines[i] = lines[i].replace(/text-emerald-500 dark:text-emerald-400/g, 'text-emerald-600/70 dark:text-emerald-200/70');
  }
}

fs.writeFileSync('src/components/Dashboard.tsx', lines.join('\n'));
console.log('REVERTED OTHER KPI COLORS');
