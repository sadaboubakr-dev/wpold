import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

// The enterprise name is currently: className="text-xl sm:text-2xl lg:text-3xl font-black font-sans tracking-tight text-emerald-300 dark:text-white leading-tight"
// The user wants text and titles in the banner to be "blanc light" (white)

// Let's replace text-emerald-300 with text-white
content = content.replace(/text-emerald-300/g, 'text-white');

fs.writeFileSync('src/components/Dashboard.tsx', content);
console.log('REPLACED TEXT-EMERALD-300 WITH TEXT-WHITE');
