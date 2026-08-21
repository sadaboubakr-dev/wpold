const fs = require('fs');
let file = 'src/components/BilanTCR.tsx';
let content = fs.readFileSync(file, 'utf8');

// Replace general text-white with text-zinc-900 dark:text-white
content = content.replace(/text-white/g, 'text-zinc-900 dark:text-white');

// Fix bg-primary which should remain text-white (or text-white instead of text-zinc-900 dark:text-white)
content = content.replace(/bg-primary text-zinc-900 dark:text-white/g, 'bg-primary text-white');
content = content.replace(/bg-primary(.*?)text-zinc-900 dark:text-white/g, 'bg-primary$1text-white');

// The resultatNet cell in the bg-primary row
content = content.replace(/<td className="px-6 py-4 text-end font-mono text-zinc-900 dark:text-white text-sm">\{resultatNet/g, '<td className="px-6 py-4 text-end font-mono text-white text-sm">{resultatNet');

// The "Equilibre" title
// <h4 className="font-extrabold text-white text-sm">Équilibre du Bilan Actif / Passif</h4>
// we replaced it with text-zinc-900 dark:text-white, which is good.

// The text-zinc-200 can also be illegible in light mode. Let's fix text-zinc-200 and text-zinc-400 to adapt to light mode as well.
content = content.replace(/text-zinc-200/g, 'text-zinc-700 dark:text-zinc-200');
content = content.replace(/text-zinc-300/g, 'text-zinc-800 dark:text-zinc-300');

fs.writeFileSync(file, content);
console.log('Fixed BilanTCR text colors for light/dark mode');
