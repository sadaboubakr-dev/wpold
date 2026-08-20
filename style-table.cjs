const fs = require('fs');

const file = 'src/components/SuperAdminSaaS.tsx';
let content = fs.readFileSync(file, 'utf8');

// The table container
content = content.replace(
  '<div className="ambient-card rounded-[2rem] overflow-hidden reflection-shine border-zinc-200/50 dark:border-zinc-800/50">',
  '<div className="bg-white dark:bg-zinc-950 rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-sm">'
);

// Thead
content = content.replace(
  '<thead className="bg-zinc-50/50 dark:bg-zinc-900/30 border-b border-zinc-200/80 dark:border-zinc-800/50 text-zinc-500 font-bold">',
  '<thead className="bg-transparent border-b border-zinc-200 dark:border-zinc-800 text-zinc-400 font-mono text-[10px] uppercase tracking-widest">'
);

// THs (add py-4 px-4)
content = content.replace(/<th className="p-3\.5">/g, '<th className="py-4 px-4 font-semibold">');
content = content.replace(/<th className="p-3\.5 text-right">/g, '<th className="py-4 px-4 font-semibold text-right">');

// Tbody
content = content.replace(
  '<tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">',
  '<tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/50">'
);

// TR
content = content.replace(
  '<tr key={comp.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30 transition-colors">',
  '<tr key={comp.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors group">'
);

// TDs
content = content.replace(/<td className="p-3\.5/g, '<td className="py-3 px-4');

// Role Badge
content = content.replace(
  /<span className="px-2 py-0\.5 rounded-md text-\[10px\] font-bold bg-zinc-200 dark:bg-zinc-800 text-\[#686A6C\] dark:text-\[#686A6C\]">/g,
  '<span className="px-2 py-1 rounded-md text-[9px] font-mono border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-500 tracking-wider">'
);

// Plan Badge
content = content.replace(
  /<td className="py-3 px-4 font-bold text-emerald-600 dark:text-emerald-400">/g,
  '<td className="py-3 px-4 font-mono text-[11px] font-bold text-zinc-900 dark:text-zinc-300">'
);

// Status Badge - this is dynamic
content = content.replace(
  /className=\{`px-2 py-0\.5 rounded-full text-\[10px\] font-extrabold \$\{\n\s*sub\?.status === 'EXPIRED'\n\s*\? 'bg-red-100 text-red-800'\n\s*: sub\?.status === 'PENDING'\n\s*\? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'\n\s*: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'\n\s*\}\`\}/g,
  `className={\`px-2 py-1 rounded-md text-[9px] font-mono tracking-wider border \${
                              sub?.status === 'EXPIRED'
                                ? 'border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'
                                : sub?.status === 'PENDING'
                                ? 'border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400'
                                : 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400'
                            }\`}`
);

// Buttons styling in the table actions
// Let's modify the buttons to look more hipster
// In action column, there are two buttons.
// Pending accept:
content = content.replace(
  /className="p-1\.5 rounded-lg bg-emerald-500\/10 text-emerald-600 hover:bg-emerald-500\/20 transition-colors"/g,
  'className="p-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800/50 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-all"'
);
// Settings edit:
content = content.replace(
  /className="p-1\.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"/g,
  'className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"'
);

// Update building icon to be monochrome
content = content.replace(
  /<Building2 className="w-4 h-4 text-emerald-600" \/>/g,
  '<Building2 className="w-4 h-4 text-zinc-400" />'
);

// Email to text-[11px] if not already
content = content.replace(
  /<td className="py-3 px-4 text-zinc-500 font-mono">/g,
  '<td className="py-3 px-4 text-zinc-500 font-mono text-[11px]">'
);

fs.writeFileSync(file, content);
console.log('Updated table styling');
