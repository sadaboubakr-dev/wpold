import fs from 'fs';
import path from 'path';

const dir = 'src/components';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.tsx'));

for (const file of files) {
  const filePath = path.join(dir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  
  let lines = content.split('\n');
  let changed = false;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('<h3')) {
      if (lines[i].includes('text-zinc-900 dark:text-zinc-100')) {
         lines[i] = lines[i].replace(/text-zinc-900 dark:text-zinc-100/g, 'text-[#686A6C] dark:text-[#686A6C]');
         changed = true;
      }
    }
  }
  if (changed) {
     fs.writeFileSync(filePath, lines.join('\n'));
  }
}
console.log('UPDATED H3 TO NARDO GREY');
