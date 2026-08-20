import fs from 'fs';
import path from 'path';

const dir = 'src/components';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.tsx'));

for (const file of files) {
  const filePath = path.join(dir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  
  content = content.replace(/text-\[#666666\] dark:text-\[#666666\]/g, 'text-black dark:text-white');
  
  fs.writeFileSync(filePath, content);
}
console.log('UPDATED H1 COLORS TO BLACK');
