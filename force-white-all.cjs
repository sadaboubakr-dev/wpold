const fs = require('fs');
const glob = require('glob');

const files = glob.sync('src/components/**/*.tsx');
files.push('src/App.tsx');

let updated = 0;

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  // We want to target inputs, selects, textareas that have bg-zinc-950, bg-zinc-900, bg-zinc-800, etc.
  // Actually, we can just inject `bg-white text-zinc-900` into all inputs and selects.
  // Instead of complex parsing, let's just do it for Companies.tsx specifically since it has bg-zinc-950.
  if (file.includes('Companies.tsx')) {
    content = content.replace(/bg-zinc-950 border border-zinc-850/g, 'bg-white text-zinc-900 border border-zinc-200 dark:border-zinc-800');
    // Also selects
    content = content.replace(/bg-zinc-900 text-zinc-300 font-bold/g, 'bg-white text-zinc-900 font-bold');
  }

  // G50.tsx
  if (file.includes('G50.tsx')) {
    content = content.replace(/bg-zinc-950 border border-zinc-850 rounded-lg/g, 'bg-white text-zinc-900 border border-zinc-200 rounded-lg');
    // The main G50 inputs have bg-zinc-950 text-emerald-400
    content = content.replace(/bg-zinc-950 border border-zinc-850 rounded-lg py-0\.5 px-2 text-end font-mono text-xs font-bold text-emerald-400/g, 'bg-white border border-zinc-200 rounded-lg py-0.5 px-2 text-end font-mono text-xs font-bold text-emerald-700 dark:text-emerald-600');
  }

  if (content !== original) {
    fs.writeFileSync(file, content);
    updated++;
    console.log('Updated ' + file);
  }
});
console.log('Updated ' + updated + ' files.');
