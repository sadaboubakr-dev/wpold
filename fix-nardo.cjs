const fs = require('fs');
const glob = require('glob');

const files = glob.sync('src/components/**/*.tsx');

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  // Replace text inside fields to text-black
  // We recently injected `bg-white text-zinc-900` or `bg-white text-zinc-900/60`
  content = content.replace(/bg-white text-zinc-900/g, 'bg-white text-black');
  
  // Also any stray text-zinc-900 in inputs
  // We can do this by regexing <input ... text-zinc-900 ... />
  // but just replacing `bg-white text-zinc-900` covers most since they were updated together.

  // Labels:
  // text-zinc-700 dark:text-zinc-300 -> text-[#686A6C] dark:text-[#686A6C]
  content = content.replace(/text-zinc-700 dark:text-zinc-300/g, 'text-[#686A6C] dark:text-[#686A6C]');
  
  // text-zinc-400 in labels
  content = content.replace(/<label([^>]*)text-zinc-400([^>]*)>/g, '<label$1text-[#686A6C] dark:text-[#686A6C]$2>');
  
  // text-zinc-500 in labels
  content = content.replace(/<label([^>]*)text-zinc-500([^>]*)>/g, '<label$1text-[#686A6C] dark:text-[#686A6C]$2>');

  if (content !== original) {
    fs.writeFileSync(file, content);
    console.log('Updated', file);
  }
});
