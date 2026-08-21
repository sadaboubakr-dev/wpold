const fs = require('fs');
let file = 'src/components/BilanTCR.tsx';
let content = fs.readFileSync(file, 'utf8');

// Fix H1
content = content.replace(
  /<h1 className="text-2xl font-black text-black dark: tracking-tight flex items-center gap-2">/g,
  '<h1 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight flex items-center gap-2">'
);

// Fix paragraph
content = content.replace(
  /<p className="text-sm text-black font-medium">/g,
  '<p className="text-sm text-zinc-600 dark:text-zinc-400 font-medium">'
);

// Fix export buttons
content = content.replace(
  /bg-zinc-800 hover:bg-zinc-700 text-black/g,
  'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-white'
);

// Fix tabs hover text
content = content.replace(
  /text-zinc-450 hover:text-black/g,
  'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
);

// Fix summary banner text
content = content.replace(
  /text-\[10px\] font-black uppercase text-black tracking-wider">Chiffre/g,
  'text-[10px] font-black uppercase text-zinc-600 dark:text-zinc-400 tracking-wider">Chiffre'
);
content = content.replace(
  /text-xl font-black font-mono text-black mt-1\.5">\{v70/g,
  'text-xl font-black font-mono text-zinc-900 dark:text-white mt-1.5">{v70'
);
content = content.replace(
  /text-\[10px\] font-black uppercase text-black tracking-wider">Résultat Opérationnel/g,
  'text-[10px] font-black uppercase text-zinc-600 dark:text-zinc-400 tracking-wider">Résultat Opérationnel'
);
content = content.replace(
  /text-xl font-black font-mono text-black mt-1\.5">\{resultatOperationnel/g,
  'text-xl font-black font-mono text-zinc-900 dark:text-white mt-1.5">{resultatOperationnel'
);

fs.writeFileSync(file, content);
console.log('Fixed BilanTCR header and summary');
