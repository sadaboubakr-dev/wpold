import fs from 'fs';

let content = fs.readFileSync('src/App.tsx', 'utf8');
content = content.replace(/const \{ t, lang, setLang \} = useI18n\(\);/, `const { t, lang, setLang } = useI18n();\n  const theme = 'light';`);
fs.writeFileSync('src/App.tsx', content);

let loginContent = fs.readFileSync('src/pages/auth/Login.tsx', 'utf8');
loginContent = loginContent.replace(/export default function Login\(\) \{/, `export default function Login() {\n  const theme = 'light';`);
fs.writeFileSync('src/pages/auth/Login.tsx', loginContent);
console.log('ADDED CONST THEME = LIGHT');
