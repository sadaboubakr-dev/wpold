const fs = require('fs');

let saasStr = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

saasStr = saasStr.replace(
    /const isSuperAdmin =\s+userRole === 'SUPER_ADMIN' \|\|\s+userRole === 'ADMIN';/g,
    `const isSuperAdmin = userRole === 'SUPER_ADMIN';`
);

fs.writeFileSync('src/components/SaaSPlans.tsx', saasStr);
console.log('updated SaaSPlans');
