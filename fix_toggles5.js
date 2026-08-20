import fs from 'fs';

let content = fs.readFileSync('src/App.tsx', 'utf8');

content = content.replace(/const toggleTheme = \(\) => \{[\s\S]*?\};/g, '');

fs.writeFileSync('src/App.tsx', content);

let loginContent = fs.readFileSync('src/pages/auth/Login.tsx', 'utf8');
loginContent = loginContent.replace(/const toggleTheme = \(\) => \{[\s\S]*?\};/g, '');

fs.writeFileSync('src/pages/auth/Login.tsx', loginContent);

console.log('REMOVED FUNCTIONS');
