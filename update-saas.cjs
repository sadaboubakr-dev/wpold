const fs = require('fs');

const file = 'src/components/SuperAdminSaaS.tsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Update container padding
content = content.replace(
  '<div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">',
  '<div className="p-3 sm:p-4 md:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8 animate-fade-in">'
);

// 2. Update Header icon container
content = content.replace(
  '<div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">',
  '<div className="p-2.5 rounded-2xl bg-white dark:bg-zinc-800/80 shadow-[0_8px_16px_-6px_rgba(245,158,11,0.2)] border border-amber-100 dark:border-amber-900/30 text-amber-600 dark:text-amber-400">'
);
content = content.replace('<ShieldAlert className="w-7 h-7" />', '<ShieldAlert className="w-6 h-6" />');

// 3. Update Title & Subtitle text styling
content = content.replace(
  /<h1 className="text-2xl md:text-3xl font-extrabold text-zinc-900 dark:text-black dark: tracking-tight">/g,
  '<h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-amber-900 dark:text-amber-500 tracking-tight">'
);
content = content.replace(
  /<p className="text-sm text-zinc-500 dark:text-zinc-400">/g,
  '<p className="text-sm font-medium text-amber-700/70 dark:text-amber-400/70 mt-1">'
);

// 4. Tabs styling
content = content.replace(/border-b-2 text-xs md:text-sm font-bold transition-all whitespace-nowrap/g, 'border-b-2 text-xs md:text-sm font-extrabold transition-all whitespace-nowrap');

fs.writeFileSync(file, content);
console.log("Updated header logic");
