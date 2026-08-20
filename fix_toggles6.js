import fs from 'fs';

let content = fs.readFileSync('src/App.tsx', 'utf8');

content = content.replace(/\{theme === 'dark' \? <SunIcon[\s\S]*?<\/MoonIcon>\}/g, '');
content = content.replace(/\{theme === 'dark' \? <SunIcon[^>]*\/> : <MoonIcon[^>]*\/>\}/g, '');

fs.writeFileSync('src/App.tsx', content);

let loginContent = fs.readFileSync('src/pages/auth/Login.tsx', 'utf8');
loginContent = loginContent.replace(/\{theme === 'dark' \? <Sun[\s\S]*?<\/Moon>\}/g, '');
loginContent = loginContent.replace(/\{theme === 'dark' \? <Sun[^>]*\/> : <Moon[^>]*\/>\}/g, '');

fs.writeFileSync('src/pages/auth/Login.tsx', loginContent);

console.log('REMOVED CONDITIONAL ICONS');
