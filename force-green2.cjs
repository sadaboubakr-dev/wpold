const fs = require('fs');
let file = 'src/components/Dashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  /text-emerald-700\/70 dark:text-emerald-500\/70/g,
  'text-emerald-500\/70 dark:text-emerald-400\/70'
);

fs.writeFileSync(file, content);
console.log('Forced DA text color to light green');
