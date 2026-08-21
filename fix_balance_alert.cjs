const fs = require('fs');
let file = 'src/components/BilanTCR.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  /<h4 className="font-extrabold text-black text-sm">Équilibre du Bilan Actif \/ Passif<\/h4>/g,
  '<h4 className="font-extrabold text-zinc-900 dark:text-white text-sm">Équilibre du Bilan Actif / Passif</h4>'
);

content = content.replace(
  /<p className="text-xs text-black font-medium mt-0\.5">/g,
  '<p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium mt-0.5">'
);

fs.writeFileSync(file, content);
console.log('Fixed Balance Alert Legibility');
