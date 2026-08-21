const fs = require('fs');
let content = fs.readFileSync('src/components/SuperAdminSaaS.tsx', 'utf8');

// Section headings in ambient-cards to #686A6C
content = content.replace(
  /<h2 className="text-sm font-black tracking-wide uppercase text-zinc-900 dark:text-white">/g,
  '<h2 className="text-sm font-black tracking-wide uppercase text-[#686A6C] dark:text-[#686A6C]">'
);

// General text-zinc-900 -> text-emerald-600 for important values
content = content.replace(
  /font-black text-zinc-900 dark:text-white/g,
  'font-black text-emerald-600 dark:text-emerald-400'
);
content = content.replace(
  /font-extrabold text-zinc-900 dark:text-white/g,
  'font-extrabold text-[#686A6C] dark:text-[#686A6C]'
);

// Re-color specific icons in the stats cards
content = content.replace(/<DollarSign className="w-4 h-4 text-zinc-900 dark:text-white" \/>/g, '<DollarSign className="w-4 h-4 text-emerald-600" />');

// Table styling
content = content.replace(
  /bg-zinc-100 dark:bg-zinc-900\/40 text-zinc-900 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800\/60/g,
  'bg-emerald-100 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30'
);
content = content.replace(
  /bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200/g,
  'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
);
content = content.replace(
  /bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-white/g,
  'bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:hover:bg-emerald-900/60 text-emerald-900 dark:text-emerald-100'
);

// Icons in table
content = content.replace(/Building2 className="w-4 h-4 text-zinc-900 dark:text-white"/g, 'Building2 className="w-4 h-4 text-emerald-600"');

// Fix border colors
content = content.replace(/border-zinc-100 dark:border-zinc-800/g, 'border-emerald-100 dark:border-emerald-800/30');
content = content.replace(/bg-zinc-50 dark:bg-zinc-900\/50/g, 'bg-emerald-50/50 dark:bg-emerald-900/10');

// Modal inputs
content = content.replace(/bg-white text-black/g, 'bg-transparent text-emerald-900 dark:text-emerald-100');

fs.writeFileSync('src/components/SuperAdminSaaS.tsx', content);
