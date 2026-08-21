const fs = require('fs');
let file = 'src/components/Dashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

// Update banner padding
content = content.replace(
  /className="relative rounded-2xl overflow-hidden p-6 sm:p-8 backdrop-blur-xl border transition-all duration-300 text-white dark:text-zinc-300"/g,
  'className="relative rounded-2xl overflow-hidden p-4 sm:p-5 md:p-6 backdrop-blur-xl border transition-all duration-300 text-white dark:text-zinc-300"'
);

// Update gap and flex directions
content = content.replace(
  /<div className="relative z-10 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-8">/g,
  '<div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 lg:gap-6">'
);

// Update metric badges grid classes
content = content.replace(
  /<div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full xl:w-auto shrink-0">/g,
  '<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-3 w-full lg:w-auto shrink-0">'
);

fs.writeFileSync(file, content);
console.log('Fixed dashboard banner');
