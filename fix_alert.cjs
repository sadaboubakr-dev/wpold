const fs = require('fs');
let file = 'src/components/Dashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  /className="bg-amber-500\/10 border border-amber-500\/30/g,
  'className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30'
);

content = content.replace(
  /className="p-2 bg-amber-500\/20 rounded-lg text-amber-400/g,
  'className="p-2 bg-amber-100 dark:bg-amber-500/20 rounded-lg text-amber-600 dark:text-amber-400'
);

content = content.replace(
  /className="text-amber-300 font-black text-xs/g,
  'className="text-amber-900 dark:text-amber-300 font-black text-xs'
);

content = content.replace(
  /className="text-\[9px\] bg-amber-500\/20 border border-amber-500\/30 text-amber-300/g,
  'className="text-[9px] bg-amber-100 dark:bg-amber-500/20 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300'
);

content = content.replace(
  /className="text-amber-200\/90 text-\[11px\]/g,
  'className="text-amber-800 dark:text-amber-200/90 text-[11px]'
);

content = content.replace(
  /text-zinc-950 rounded-lg transition-all shadow-md active:scale-95 cursor-pointer flex items-center justify-center hover:shadow-amber-500\/20/g,
  'text-white dark:text-zinc-950 rounded-lg transition-all shadow-md active:scale-95 cursor-pointer flex items-center justify-center hover:shadow-amber-500/20'
);

content = content.replace(
  /className="p-2 text-amber-200\/80 hover:text-white rounded-lg hover:bg-amber-500\/20/g,
  'className="p-2 text-amber-700 dark:text-amber-200/80 hover:text-amber-900 dark:hover:text-white rounded-lg hover:bg-amber-200 dark:hover:bg-amber-500/20'
);

fs.writeFileSync(file, content);
console.log('Fixed G50 alert styling');
