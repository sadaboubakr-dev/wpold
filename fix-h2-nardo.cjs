const fs = require('fs');

const file = 'src/components/SuperAdminSaaS.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  /<h2 className="text-lg font-bold text-zinc-900 dark:text-white">/g,
  '<h2 className="text-lg font-black text-[#686A6C] dark:text-[#686A6C] tracking-wide uppercase">'
);

fs.writeFileSync(file, content);
console.log('Fixed H2 colors');
