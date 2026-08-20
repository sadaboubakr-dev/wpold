const fs = require('fs');

const filesToFix = ['src/components/SuperAdminSaaS.tsx', 'src/components/SaaSPlans.tsx', 'src/components/Companies.tsx'];

filesToFix.forEach(file => {
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf8');
    
    // Replace bg-zinc-50 dark:bg-zinc-800 with bg-white dark:bg-zinc-950
    // We only want to do this for fields. Since in these files, most of these classes ARE fields, let's just do a blanket replace for the ones that look like field classes.
    // Like: bg-zinc-50 dark:bg-zinc-800 font-medium
    // Or: bg-zinc-50 dark:bg-zinc-800 font-bold
    
    content = content.replace(/bg-zinc-50 dark:bg-zinc-800/g, 'bg-white dark:bg-zinc-950');
    // Also SaaSPlans has bg-zinc-50 dark:bg-zinc-800/60 maybe?
    
    fs.writeFileSync(file, content);
    console.log('Fixed ' + file);
  }
});
