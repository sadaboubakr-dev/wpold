const fs = require('fs');
let content = fs.readFileSync('src/components/BilanTCR.tsx', 'utf8');

// 1. Header Area
content = content.replace(
  /<h1 className="text-2xl font-black text-black dark:text-white tracking-tight flex items-center gap-2">/,
  '<h1 className="text-2xl font-black text-black dark:text-white tracking-tight flex items-center gap-2">'
);
// Actually wait, GrandLivre has `text-black dark: tracking-tight` (typo). I'll fix it in both if needed, but BilanTCR has `dark:text-white` which is good.
// I'll make sure GrandLivre also has it right, but the prompt says "restyle la page Bilan & TCR de meme style".

// Export buttons
content = content.replace(/bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-white/g, 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300');
content = content.replace(/text-sm text-zinc-900 dark:text-zinc-300 font-medium/g, 'text-sm text-zinc-400 font-medium');

// 2. Tabs
content = content.replace(/border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white/g, 'border-transparent text-zinc-450 hover:text-zinc-200');

// 3. Table Headers
content = content.replace(/text-black border-b border-zinc-800\/60 tracking-wider/g, 'text-zinc-400 border-b border-zinc-800/60 tracking-wider');

// 4. Table Rows and Cells
content = content.replace(/text-black/g, 'text-zinc-100');
content = content.replace(/hover:bg-zinc-850\/10/g, 'hover:bg-zinc-800/20 transition-all');
content = content.replace(/hover:bg-zinc-800\/10/g, 'hover:bg-zinc-800/20 transition-all');
content = content.replace(/bg-zinc-950\/20/g, 'bg-zinc-950/40');
content = content.replace(/border-collapse/g, 'border-collapse'); // Ensure we keep it if exist

fs.writeFileSync('src/components/BilanTCR.tsx', content);
