const fs = require('fs');
const glob = require('glob');
const path = require('path');

const files = glob.sync('src/components/**/*.tsx');
files.push('src/App.tsx');

let updatedFiles = 0;

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  // 1. Standardize Backdrop
  // We look for fixed inset-0 z-[9999] flex items-center justify-center ... 
  content = content.replace(/className="fixed inset-0[^"]*z-\[9999\][^"]*"/g, (match) => {
    // Keep fixed inset-0 z-[9999] flex items-center justify-center
    // Some have flex justify-end (like Tiers slider). We should preserve flex-direction/justify
    let res = match;
    // Strip out old bg and blur
    res = res.replace(/bg-(black|zinc-[0-9]+)\/[0-9]+/g, '');
    res = res.replace(/backdrop-blur-(xs|sm|md|lg|xl)/g, '');
    res = res.replace(/p-[0-9]+/g, '');
    res = res.replace(/animate-fade-in/g, '');
    res = res.replace(/overflow-y-auto/g, '');
    
    // Clean up multiple spaces
    res = res.replace(/\s+/g, ' ').replace(/ "/g, '"').replace(/" /g, '"');
    
    // Add standard ones: p-4 sm:p-6 bg-zinc-950/60 backdrop-blur-sm animate-fade-in overflow-y-auto
    return res.replace('"', '"p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto ');
  });

  // 2. Standardize Containers
  // Look for modal containers immediately inside the backdrop or generally `w-full max-w-` with bg-white or bg-zinc-900.
  // Actually it's easier to just replace `rounded-3xl` with `rounded-2xl` inside modal contexts, or everywhere since 3xl is too big according to guidelines.
  content = content.replace(/rounded-3xl/g, 'rounded-2xl');
  
  // Refine shadows: shadow-2xl -> shadow-2xl shadow-black/20 dark:shadow-black/40
  // But only if it doesn't already have shadow-black
  content = content.replace(/shadow-2xl(?!\s+shadow-)/g, 'shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-zinc-900/5 dark:ring-white/10');

  // If there's dark:bg-zinc-900, make sure it's dark:bg-zinc-950 for a more premium dark contrast (or keep 900 if preferred, but zinc-950 is often better for modals floating on top).
  // Actually, zinc-900 is good for surface. Let's keep bg-zinc-900/bg-white but ensure border is clean.
  // Let's replace border-zinc-200 dark:border-zinc-800 with border-zinc-200/80 dark:border-zinc-800/80
  content = content.replace(/border-zinc-200 dark:border-zinc-800(?![\/])/g, 'border-zinc-200/80 dark:border-zinc-800/80');

  if (content !== originalContent) {
    fs.writeFileSync(file, content);
    updatedFiles++;
    console.log('Updated ' + file);
  }
});

console.log(`Updated ${updatedFiles} files.`);
