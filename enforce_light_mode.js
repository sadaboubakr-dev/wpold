import fs from 'fs';

let content = fs.readFileSync('src/App.tsx', 'utf8');

// The initialization for theme in App.tsx
// const root = document.documentElement;
// if (theme === 'light') {
//   root.classList.add('light');
//   root.classList.remove('dark');
// }

const useEffectRegex = /useEffect\(\(\) => \{[\s\S]*?const root = document\.documentElement;[\s\S]*?localStorage\.setItem\('theme', theme\);\n\s*\}, \[theme\]\);/m;

content = content.replace(useEffectRegex, `useEffect(() => {
    const root = document.documentElement;
    root.classList.add('light');
    root.classList.remove('dark');
    localStorage.setItem('theme', 'light');
  }, [theme]);`);

fs.writeFileSync('src/App.tsx', content);

let loginContent = fs.readFileSync('src/pages/auth/Login.tsx', 'utf8');

const loginUseEffectRegex = /useEffect\(\(\) => \{[\s\S]*?const root = document\.documentElement;[\s\S]*?localStorage\.setItem\('theme', theme\);\n\s*\}, \[theme\]\);/m;

loginContent = loginContent.replace(loginUseEffectRegex, `useEffect(() => {
    const root = document.documentElement;
    root.classList.add('light');
    root.classList.remove('dark');
    localStorage.setItem('theme', 'light');
  }, [theme]);`);

fs.writeFileSync('src/pages/auth/Login.tsx', loginContent);

console.log('FORCED LIGHT MODE IN USE_EFFECTS');
