import fs from 'fs';
import path from 'path';

const dir = 'src/components';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.tsx'));

for (const file of files) {
  const filePath = path.join(dir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  
  content = content.replace(/<h2 className="([^"]*)text-white([^"]*)"/g, '<h2 className="$1text-black dark:text-white$2"');
  content = content.replace(/<h2 className="([^"]*)text-zinc-100([^"]*)"/g, '<h2 className="$1text-black dark:text-white$2"');
  content = content.replace(/<h2 className="([^"]*)text-zinc-200([^"]*)"/g, '<h2 className="$1text-black dark:text-white$2"');
  content = content.replace(/<h2 className="([^"]*)text-gray-900 dark:text-white([^"]*)"/g, '<h2 className="$1text-black dark:text-white$2"');
  content = content.replace(/<h2 className="([^"]*)text-zinc-950 dark:text-white([^"]*)"/g, '<h2 className="$1text-black dark:text-white$2"');
  content = content.replace(/<h2 className="([^"]*)text-zinc-900 dark:text-white([^"]*)"/g, '<h2 className="$1text-black dark:text-white$2"');
  
  fs.writeFileSync(filePath, content);
}
console.log('UPDATED H2 COLORS TO BLACK');
