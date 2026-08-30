const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Fix Chargily endpoint back
code = code.replace(
  'const { planId, billingCycle, isPaymentConfirmed } = req.body;\n    const fullDb = readFullDB();\n    const userId = req.user?.id || \'system\';\n    const settings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;\n    \n    if (!settings.chargilyApiKey) {',
  'const { planId, billingCycle } = req.body;\n    const fullDb = readFullDB();\n    const userId = req.user?.id || \'system\';\n    const settings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;\n    \n    if (!settings.chargilyApiKey) {'
);

// Fix subscribe endpoint
code = code.replace(
  'const { planId, billingCycle } = req.body;\n    const fullDb = readFullDB();\n    const userId = req.user?.id || \'system\';\n    const settings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;\n    const targetPlan = settings.plans.find(p => p.id === planId) || settings.plans[0];',
  'const { planId, billingCycle, isPaymentConfirmed } = req.body;\n    const fullDb = readFullDB();\n    const userId = req.user?.id || \'system\';\n    const settings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;\n    const targetPlan = settings.plans.find(p => p.id === planId) || settings.plans[0];'
);

fs.writeFileSync('server.ts', code);
console.log('Fixed server.ts successfully');
