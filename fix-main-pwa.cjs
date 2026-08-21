const fs = require('fs');
let file = 'src/main.tsx';
let content = fs.readFileSync(file, 'utf8');

if (!content.includes('virtual:pwa-register')) {
  content = content.replace(
    /import { I18nProvider } from '\.\/i18n\.tsx';/,
    "import { I18nProvider } from './i18n.tsx';\nimport { registerSW } from 'virtual:pwa-register';\n\nregisterSW({ immediate: true });"
  );
  fs.writeFileSync(file, content);
  console.log('Added PWA registration');
}
