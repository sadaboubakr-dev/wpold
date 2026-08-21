const fs = require('fs');
let file = 'src/components/Dashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

// Reduce metric card padding
content = content.replace(
  /className="flex items-center gap-3 p-3 rounded-xl/g,
  'className="flex items-center gap-2.5 p-2 sm:p-2.5 rounded-xl'
);

fs.writeFileSync(file, content);
console.log('Fixed dashboard metrics padding');
