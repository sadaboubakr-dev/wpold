const fs = require('fs');

const file = 'src/components/SuperAdminSaaS.tsx';
let content = fs.readFileSync(file, 'utf8');

// Table Container
content = content.replace(
  '<div className="bg-white dark:bg-zinc-950 rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-sm">',
  '<div className="bg-white dark:bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm overflow-hidden">'
);

// Table Element
content = content.replace(
  '<table className="w-full text-left text-xs">',
  '<table className="w-full border-collapse text-start text-xs text-zinc-600 dark:text-zinc-350">'
);

// Thead
content = content.replace(
  '<thead className="bg-transparent border-b border-zinc-200 dark:border-zinc-800 text-zinc-400 font-mono text-[10px] uppercase tracking-widest">',
  '<thead className="bg-zinc-50 dark:bg-zinc-950/40 text-[10px] font-black uppercase text-zinc-500 dark:text-zinc-400 border-b border-zinc-200/80 dark:border-zinc-800/60 tracking-wider">'
);

// THs
content = content.replace(/<th className="py-4 px-4 font-semibold">/g, '<th className="px-4 py-3 text-start">');
content = content.replace(/<th className="py-4 px-4 font-semibold text-right">/g, '<th className="px-4 py-3 text-end">');

// Tbody
content = content.replace(
  '<tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/50">',
  '<tbody className="divide-y divide-zinc-200/50 dark:divide-zinc-800/30">'
);

// TRs
content = content.replace(
  '<tr key={comp.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors group">',
  '<tr key={comp.id} className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/20 transition-all">'
);

// TDs
content = content.replace(/<td className="py-3 px-4/g, '<td className="px-4 py-3');
content = content.replace(/<td className="px-4 py-3 text-right">/g, '<td className="px-4 py-3 text-end">'); // make actions text-end

// Role Badge (reset to standard pills if needed, or something similar to PlanComptable)
// PlanComptable uses: inline-flex items-center gap-1 rounded-lg bg-zinc-950 px-2.5 py-1 text-[10px] font-black uppercase text-primary border border-primary/10
content = content.replace(
  /<span className="px-2 py-1 rounded-md text-\[9px\] font-mono border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-500 tracking-wider">/g,
  '<span className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 px-2 py-1 text-[10px] font-black uppercase text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700/50">'
);

// Email formatting
content = content.replace(
  /<td className="px-4 py-3 text-zinc-500 font-mono text-\[11px\]">/g,
  '<td className="px-4 py-3 text-zinc-500 font-mono">'
);

// User formatting
content = content.replace(
  /<td className="px-4 py-3 font-bold text-zinc-900 dark:text-white">/g,
  '<td className="px-4 py-3 font-extrabold text-zinc-900 dark:text-white">'
);

// Plan active formatting
content = content.replace(
  /<td className="px-4 py-3 font-mono text-\[11px\] font-bold text-zinc-900 dark:text-zinc-300">/g,
  '<td className="px-4 py-3 font-bold text-emerald-600 dark:text-emerald-400">'
);

// Status Badge styling revert to standard solid colored chips
content = content.replace(
  /className=\{`px-2 py-1 rounded-md text-\[9px\] font-mono tracking-wider border \$\{\n\s*sub\?.status === 'EXPIRED'\n\s*\? 'border-red-200 dark:border-red-900\/50 bg-red-50 dark:bg-red-900\/20 text-red-600 dark:text-red-400'\n\s*: sub\?.status === 'PENDING'\n\s*\? 'border-amber-200 dark:border-amber-900\/50 bg-amber-50 dark:bg-amber-900\/20 text-amber-600 dark:text-amber-400'\n\s*: 'border-emerald-200 dark:border-emerald-900\/50 bg-emerald-50 dark:bg-emerald-900\/20 text-emerald-600 dark:text-emerald-400'\n\s*\}\`\}/g,
  `className={\`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-black uppercase border \${
                              sub?.status === 'EXPIRED'
                                ? 'bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800/30'
                                : sub?.status === 'PENDING'
                                ? 'bg-amber-100 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/30'
                                : 'bg-emerald-100 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30'
                            }\`}`
);

// Buttons styling in the table actions
// Pending accept:
content = content.replace(
  /className="p-1\.5 rounded-lg border border-emerald-200 dark:border-emerald-800\/50 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900\/20 transition-all"/g,
  'className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors"'
);
// Settings edit:
content = content.replace(
  /className="p-1\.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"/g,
  'className="p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800/50 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700/50 border border-zinc-200 dark:border-zinc-700/50 transition-colors"'
);

// Building icon update
content = content.replace(
  /<Building2 className="w-4 h-4 text-zinc-400" \/>/g,
  '<Building2 className="w-4 h-4 text-emerald-600" />'
);

fs.writeFileSync(file, content);
console.log('Restored table styling');
