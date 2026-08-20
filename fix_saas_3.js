import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

content = content.replace(/<p className="text-sm font-medium text-zinc-400 mt-1">/g, '<p className="text-sm font-medium text-zinc-600 dark:text-zinc-400 mt-1">');
content = content.replace(/<span className="text-xs font-bold text-zinc-400">/g, '<span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">');
content = content.replace(/<p className="text-xs font-medium text-zinc-400">/g, '<p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">');
content = content.replace(/<div className="text-sm text-zinc-400 md:text-right shrink-0">/g, '<div className="text-sm text-zinc-600 dark:text-zinc-400 md:text-right shrink-0">');
content = content.replace(/className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200"/g, 'className="p-1 rounded-lg text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"');
content = content.replace(/<p className="text-xs text-zinc-400">/g, '<p className="text-xs text-zinc-600 dark:text-zinc-400">');
content = content.replace(/'border-zinc-200 dark:border-zinc-700 text-zinc-400'/g, "'border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400'");

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
