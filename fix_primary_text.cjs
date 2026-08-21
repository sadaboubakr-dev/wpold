const fs = require('fs');
let file = 'src/components/BilanTCR.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/bg-primary text-black/g, 'bg-primary text-white');

// For the resultatNet cell in that row:
content = content.replace(/<td className="px-6 py-4 text-end font-mono text-black text-sm">\{resultatNet/g, '<td className="px-6 py-4 text-end font-mono text-white text-sm">{resultatNet');

fs.writeFileSync(file, content);
console.log('Fixed text colors in bg-primary rows');
