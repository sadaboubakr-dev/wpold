const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

content = content.replace(
  "    { id: 'COMPANIES', label: 'Sociétés', icon: BuildingIcon },\n    { id: 'SETTINGS', label: t('nav.settings'), icon: SettingsIcon },",
  "    { id: 'COMPANIES', label: 'Sociétés', icon: BuildingIcon },\n    { id: 'SETTINGS', label: t('nav.settings'), icon: SettingsIcon, hasSub: true },"
);

fs.writeFileSync('src/App.tsx', content, 'utf-8');
console.log('Patched');
