const fs = require('fs');
let str = fs.readFileSync('server.ts', 'utf8');

str = str.replace(
  /const newSub: UserSubscription = \{\s*userId: userId,\s*planId: targetPlan\.id,\s*planName: targetPlan\.name,\s*status: 'ACTIVE',/g,
  `const newSub: UserSubscription = {
      userId: userId,
      planId: targetPlan.id,
      planName: targetPlan.name,
      status: targetPlan.priceMonthly > 0 ? 'PENDING' : 'ACTIVE',`
);

fs.writeFileSync('server.ts', str);
