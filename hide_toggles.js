import fs from 'fs';

let content = fs.readFileSync('src/App.tsx', 'utf8');

// The toggle button is probably an IconButton with Sun/Moon icons. Let's find it and remove it.
// Wait, we can just hide it or remove it entirely.
// `onClick={toggleTheme}`
content = content.replace(/<MuiIconButton\s+onClick=\{toggleTheme\}.*?>[\s\S]*?<\/MuiIconButton>/g, '');

fs.writeFileSync('src/App.tsx', content);

let loginContent = fs.readFileSync('src/pages/auth/Login.tsx', 'utf8');
loginContent = loginContent.replace(/<button\s+onClick=\{toggleTheme\}.*?>[\s\S]*?<\/button>/g, '');
loginContent = loginContent.replace(/<button\s+[^>]*onClick=\{toggleTheme\}[^>]*>[\s\S]*?<\/button>/g, '');

fs.writeFileSync('src/pages/auth/Login.tsx', loginContent);
console.log('REMOVED TOGGLES');
