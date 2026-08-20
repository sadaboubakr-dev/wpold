import fs from 'fs';

// Remove the theme toggle functionality and force light mode globally.

let appContent = fs.readFileSync('src/App.tsx', 'utf8');

// Replace the `useState` for theme
// const [theme, setTheme] = useState<'light' | 'dark'>(() => { ...
// Change it to always be 'light'
const themeStateRegex = /const \[theme, setTheme\] = useState<'light' \| 'dark'>\(\(\) => \{[\s\S]*?\}\);/m;
appContent = appContent.replace(themeStateRegex, `const [theme, setTheme] = useState<'light' | 'dark'>('light');`);

// Update the useEffect so it sets light mode and removes dark class, and remove the toggle button logic.
// The easiest is just forcing `theme` to 'light' everywhere.

// Login.tsx also has its own theme state
let loginContent = fs.readFileSync('src/pages/auth/Login.tsx', 'utf8');
const loginThemeRegex = /const \[theme, setTheme\] = useState\(\(\) => \{[\s\S]*?\}\);/m;
loginContent = loginContent.replace(loginThemeRegex, `const [theme, setTheme] = useState('light');`);


fs.writeFileSync('src/App.tsx', appContent);
fs.writeFileSync('src/pages/auth/Login.tsx', loginContent);
console.log('REPLACEMENT SUCCESS');
