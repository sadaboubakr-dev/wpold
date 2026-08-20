import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// Fix the corrupted h3 classes
content = content.replace(/className="text-2xl font-black text-zinc-950 dark:text-zinc-900 dark:text-\[#686A6C\] dark:text-\[#686A6C\] tracking-tight"/g, 'className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight"');
content = content.replace(/className="text-lg font-extrabold text-zinc-900 dark:text-zinc-900 dark:text-\[#686A6C\] dark:text-\[#686A6C\]"/g, 'className="text-lg font-extrabold text-zinc-900 dark:text-white"');

// Fix cycle de facturation label
content = content.replace(/<label className="text-xs font-bold text-zinc-300">/g, '<label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">');

// Fix payment details text color issues
content = content.replace(/<p className="whitespace-pre-line text-zinc-400">/g, '<p className="whitespace-pre-line text-zinc-700 dark:text-zinc-400 mt-2">');

// Check around line 355
// <p className="text-xs text-zinc-400 h-10 mb-5 leading-relaxed font-medium line-clamp-2">
content = content.replace(/<p className="text-xs text-zinc-400 h-10 mb-5 leading-relaxed font-medium line-clamp-2">/g, '<p className="text-xs text-zinc-600 dark:text-zinc-400 h-10 mb-5 leading-relaxed font-medium line-clamp-2">');

// Check line 429
// <div key={idx} className="flex items-start gap-2.5 text-xs text-zinc-900 dark:text-zinc-300 font-semibold"> 
// This one is ok.

// Line 482
// <p className="text-sm font-medium text-zinc-400 mt-1 max-w-2xl">
content = content.replace(/<p className="text-sm font-medium text-zinc-400 mt-1 max-w-2xl">/g, '<p className="text-sm font-medium text-zinc-600 dark:text-zinc-400 mt-1 max-w-2xl">');

// Line 365
// <span className="text-xs font-black text-zinc-800 dark:text-zinc-400 uppercase tracking-widest">
// This is ok.

// Check text-zinc-400 globally that might be on light background without dark override, except where text-zinc-400 is fine
content = content.replace(/<span className="text-\[11px\] font-bold text-zinc-400 truncate mt-1">/g, '<span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 truncate mt-1">');
content = content.replace(/<div className="text-\[10px\] font-black uppercase tracking-widest text-zinc-400 pl-1">/g, '<div className="text-[10px] font-black uppercase tracking-widest text-zinc-500 dark:text-zinc-400 pl-1">');

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Fixed SaaSPlans readability issues.');
