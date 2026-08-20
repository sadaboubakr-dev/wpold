const fs = require('fs');
let file = 'src/components/SuperAdminSaaS.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  '<div className="border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl overflow-hidden bg-white text-black shadow-xs">',
  '<div className="ambient-card rounded-[2rem] overflow-hidden reflection-shine border-zinc-200/50 dark:border-zinc-800/50">'
);
content = content.replace(
  '<thead className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800/80 text-zinc-400 font-bold">',
  '<thead className="bg-zinc-50/50 dark:bg-zinc-900/30 border-b border-zinc-200/80 dark:border-zinc-800/50 text-zinc-500 font-bold">'
);

fs.writeFileSync(file, content);
