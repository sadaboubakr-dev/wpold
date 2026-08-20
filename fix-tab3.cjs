const fs = require('fs');
let file = 'src/components/SuperAdminSaaS.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  '<div className="p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white text-black shadow-xs space-y-6">',
  '<div className="ambient-card p-6 rounded-2xl reflection-shine space-y-6">'
);

fs.writeFileSync(file, content);
console.log('Fixed tab 3');
