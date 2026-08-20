const fs = require('fs');
let str = fs.readFileSync('src/components/SuperAdminSaaS.tsx', 'utf8');

const badBlock = `sub?.status === 'EXPIRED'
                                ? 'bg-red-100 text-red-800'
                                : sub?.status === 'PENDING'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'`;

const goodBlock = `sub?.status === 'EXPIRED'
                                ? 'bg-red-100 text-red-800'
                                : sub?.status === 'PENDING'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'`;

str = str.replace(badBlock, goodBlock);
fs.writeFileSync('src/components/SuperAdminSaaS.tsx', str);
