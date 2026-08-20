import fs from 'fs';

let content = fs.readFileSync('src/App.tsx', 'utf8');

content = content.replace(/<IconButton\s+onClick=\{toggleTheme\}.*?>[\s\S]*?<\/IconButton>/g, '');
content = content.replace(/<button\s+[^>]*onClick=\{toggleTheme\}[^>]*>[\s\S]*?<\/button>/g, '');
content = content.replace(/<MuiIconButton\s+onClick=\{toggleTheme\}.*?>[\s\S]*?<\/MuiIconButton>/g, '');

fs.writeFileSync('src/App.tsx', content);

console.log('REMOVED ICONBUTTONS');
