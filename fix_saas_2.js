import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// Fix payment details container text color
content = content.replace(/text-xs text-zinc-300 space-y-1/g, 'text-xs text-zinc-700 dark:text-zinc-300 space-y-1');

// Let's also check for any text-zinc-400 remaining without dark mode
// But text-zinc-400 is readable enough on light themes compared to zinc-300.
// Let's check text-zinc-400 instances
fs.writeFileSync('src/components/SaaSPlans.tsx', content);
