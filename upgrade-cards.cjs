const fs = require('fs');

const file = 'src/components/SuperAdminSaaS.tsx';
let content = fs.readFileSync(file, 'utf8');

// Replace standard white cards with ambient cards
content = content.replace(
  /className="flex flex-col justify-between p-6 rounded-2xl border border-zinc-200\/80 dark:border-zinc-800\/80 bg-white text-black shadow-xs space-y-4"/g,
  'className="ambient-card flex flex-col justify-between p-6 rounded-2xl reflection-shine space-y-4"'
);

// Title of plans: text-zinc-900 dark:text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C]
content = content.replace(
  /text-zinc-900 dark:text-zinc-900 dark:text-\[#686A6C\] dark:text-\[#686A6C\]/g,
  'text-zinc-900 dark:text-white'
);

// The stats cards
content = content.replace(
  /className="p-5 rounded-2xl border border-zinc-200\/80 dark:border-zinc-800\/80 bg-white text-black shadow-xs space-y-1"/g,
  'className="ambient-card p-5 rounded-2xl reflection-shine space-y-1"'
);

fs.writeFileSync(file, content);
console.log("Upgraded cards");
