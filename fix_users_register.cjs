const fs = require('fs');
let serverStr = fs.readFileSync('server.ts', 'utf8');

const postUsersOld = `  fullDb.users.push(newUser);
  writeFullDB(fullDb);`;

const postUsersNew = `  fullDb.users.push(newUser);

  // Give a free subscription to any new user just in case
  if (!fullDb.subscriptions) fullDb.subscriptions = {};
  const settings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;
  const freePlan = settings.plans.find(p => p.priceMonthly === 0) || settings.plans[0];
  
  fullDb.subscriptions[newUser.id] = {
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
  };

  writeFullDB(fullDb);`;

// Only replace inside the app.post('/api/users' block. Let's do it precisely.
let apiUsersPostIndex = serverStr.indexOf("app.post('/api/users'");
if (apiUsersPostIndex !== -1) {
  let targetIndex = serverStr.indexOf(postUsersOld, apiUsersPostIndex);
  if (targetIndex !== -1) {
    serverStr = serverStr.slice(0, targetIndex) + postUsersNew + serverStr.slice(targetIndex + postUsersOld.length);
    fs.writeFileSync('server.ts', serverStr);
    console.log('Fixed users API for free plan');
  }
}
