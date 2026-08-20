import fs from 'fs';

let content = fs.readFileSync('src/App.tsx', 'utf8');

content = content.replace(/<div[^>]*onClick=\{toggleTheme\}[^>]*>[\s\S]*?<\/div>/g, '');

fs.writeFileSync('src/App.tsx', content);

console.log('REMOVED DIVS');
