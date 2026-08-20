const fs = require('fs');
let serverStr = fs.readFileSync('server.ts', 'utf8');

const registerOld = `  const newUser: User = {
    id: 'user_' + Date.now(),
    name: name || email.split('@')[0],
    email: email.toLowerCase(),
    passwordHash: bcrypt.hashSync(password, 10),
    role: 'ADMIN',
    createdAt: new Date().toISOString()
  };

  fullDb.users.push(newUser);
  writeFullDB(fullDb);`;

const registerNew = `  const newUser: User = {
    id: 'user_' + Date.now(),
    name: name || email.split('@')[0],
    email: email.toLowerCase(),
    passwordHash: bcrypt.hashSync(password, 10),
    role: 'ADMIN',
    createdAt: new Date().toISOString()
  };

  fullDb.users.push(newUser);

  // Add free subscription by default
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
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year by default
    autoRenew: true,
    monthlyFacturesCount: 0,
    lastPaymentDate: new Date().toISOString()
  };

  writeFullDB(fullDb);`;

serverStr = serverStr.replace(registerOld, registerNew);
fs.writeFileSync('server.ts', serverStr);
console.log('Fixed auth register');
