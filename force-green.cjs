const fs = require('fs');
let file = 'src/components/Dashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  /text-emerald-700 dark:text-emerald-500/g,
  'text-emerald-500 dark:text-emerald-400'
);

fs.writeFileSync(file, content);
console.log('Forced text color to light green');
