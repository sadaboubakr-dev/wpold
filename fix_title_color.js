import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

// Replace the title color
content = content.replace(/className="text-xl sm:text-2xl lg:text-3xl font-black font-sans tracking-tight text-white dark:text-white leading-tight"/g, 'className="text-xl sm:text-2xl lg:text-3xl font-black font-sans tracking-tight text-[#666666] dark:text-[#666666] leading-tight"');

fs.writeFileSync('src/components/Dashboard.tsx', content);
console.log('UPDATED TITLE COLOR TO #666666');
