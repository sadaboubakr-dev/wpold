const fs = require('fs');
let file = 'src/components/BilanTCR.tsx';
let content = fs.readFileSync(file, 'utf8');

// Replace everything back to pure black/dark for table elements
content = content.replace(/text-zinc-900 dark:text-white/g, 'text-black');
content = content.replace(/text-zinc-700 dark:text-zinc-200/g, 'text-black');
content = content.replace(/text-zinc-800 dark:text-zinc-300/g, 'text-black');
content = content.replace(/text-zinc-400/g, 'text-black');
content = content.replace(/text-zinc-500/g, 'text-black');
content = content.replace(/text-zinc-300/g, 'text-black');
content = content.replace(/text-zinc-200/g, 'text-black');
content = content.replace(/text-zinc-100/g, 'text-black');
content = content.replace(/text-white/g, 'text-black');

// Exceptions: we might have ruined the "BilanTCR" header or buttons. 
// Let's restore the primary button / headers if they got messed up, but the user said "tous au couleur noir". 
// Actually, let's target just the table area if possible, or just apply it globally in the file and see.
fs.writeFileSync(file, content);
console.log('Made text black');
