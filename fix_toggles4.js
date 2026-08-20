import fs from 'fs';

let content = fs.readFileSync('src/App.tsx', 'utf8');

content = content.replace(/<IconButton\s+onClick=\{toggleTheme\}[\s\S]*?<\/IconButton>/g, '');

fs.writeFileSync('src/App.tsx', content);

console.log('REMOVED ICONBUTTONS FOR REAL');
