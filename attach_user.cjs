const fs = require('fs');
let str = fs.readFileSync('server.ts', 'utf8');

const targetStr = `  fullDb.subscriptions[newUser.id] = {
    userId: newUser.id,
    planId: freePlan.id,
    planName: freePlan.name,
    status: 'ACTIVE',
    billingCycle: 'YEARLY',
    startDate: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    autoRenew: true,
    monthlyFacturesCount: 0,
    lastPaymentDate: new Date().toISOString()
  };`;

const attachStr = `
  // Automatically attach the new user to all companies owned by the creator
  if (req.user?.id) {
    Object.values(fullDb.companies).forEach(company => {
      if (company.ownerId === req.user.id || (company.authorizedUsers && company.authorizedUsers.includes(req.user.id))) {
        if (!company.authorizedUsers) company.authorizedUsers = [];
        if (!company.authorizedUsers.includes(newUser.id)) {
          company.authorizedUsers.push(newUser.id);
        }
      }
    });
  }`;

str = str.replace(targetStr, targetStr + attachStr);

fs.writeFileSync('server.ts', str);
console.log('Fixed users to attach to company');
