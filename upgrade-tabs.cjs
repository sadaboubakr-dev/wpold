const fs = require('fs');
let file = 'src/components/SuperAdminSaaS.tsx';
let content = fs.readFileSync(file, 'utf8');

// Replace standard flex tab wrapper
content = content.replace(
  '<div className="flex border-b border-zinc-200/80 dark:border-zinc-800/80 space-x-2 overflow-x-auto">',
  '<div className="flex p-1.5 rounded-2xl bg-white dark:bg-zinc-800/80 shadow-sm border border-zinc-200 dark:border-zinc-700/50 space-x-1 overflow-x-auto w-fit">'
);

// We need to change the active tab style to match SaaSPlans billing cycle style.
// In SuperAdminSaaS.tsx, active tab is: 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
// In SaaSPlans, it's: 'bg-emerald-600 text-white shadow-xs'

content = content.replace(
  /className=\{`flex items-center gap-2 px-4 py-3 border-b-2 text-xs md:text-sm font-extrabold transition-all whitespace-nowrap \$\{([^}]*)\}`\}/g,
  (match, p1) => {
    // We want to replace the whole string with our new styling
    return `className={\`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-extrabold transition-all whitespace-nowrap \${
            tabIndex === ${match.includes('tabIndex === 0') ? 0 : match.includes('tabIndex === 1') ? 1 : match.includes('tabIndex === 2') ? 2 : match.includes('tabIndex === 3') ? 3 : match.includes('tabIndex === 4') ? 4 : 5}
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-700/50 hover:text-zinc-900 dark:hover:text-zinc-300'
          }\`}`;
  }
);

fs.writeFileSync(file, content);
