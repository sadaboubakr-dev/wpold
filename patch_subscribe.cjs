const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  'const { planId, billingCycle } = req.body;',
  'const { planId, billingCycle, isPaymentConfirmed } = req.body;'
);

code = code.replace(
  "status: targetPlan.priceMonthly > 0 ? 'PENDING' : 'ACTIVE',",
  "status: (targetPlan.priceMonthly > 0 && !isPaymentConfirmed) ? 'PENDING' : 'ACTIVE',"
);

fs.writeFileSync('server.ts', code);
console.log('Patched server.ts successfully');
