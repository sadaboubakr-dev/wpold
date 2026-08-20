const fs = require('fs');

let serverFile = fs.readFileSync('server.ts', 'utf8');

// We remove the block that auto-creates Mon Entreprise.
const autoCreateBlock = `    if (userCompanies.length === 0) {
      const id = 'comp-' + Date.now();
      const newCompany: CompanyData = {
        id,
        ownerId: userId || 'system',
        enterprise: { ...DEFAULT_ENTERPRISE, nom: 'Mon Entreprise' },
        comptes: DEFAULT_COMPTES,
        factures: [],
        ecritures: []
      };
      fullDb.companies[id] = newCompany;
      fullDb.activeCompanyId = id;
      writeFullDB(fullDb);
      userCompanies = [newCompany];
    }`;

serverFile = serverFile.replace(autoCreateBlock, `    // Disabled auto-creation of default company per user request`);

// We also need to fix what happens when userCompanies is empty
const activeIdBlock = `    let activeId = fullDb.activeCompanyId;
    let active = userCompanies.find(c => c.id === activeId);
    if (!active) {
      active = userCompanies[0];
      activeId = active.id;
    }`;

const safeActiveBlock = `    let activeId = fullDb.activeCompanyId;
    let active = userCompanies.find(c => c.id === activeId);
    if (!active && userCompanies.length > 0) {
      active = userCompanies[0];
      activeId = active.id;
    }`;

serverFile = serverFile.replace(activeIdBlock, safeActiveBlock);

// Replace the response when active is undefined
const responseBlock = `    const userSub = fullDb.subscriptions?.[userId] || { ...DEFAULT_SUBSCRIPTION, userId };

    res.json({
      comptes: active.comptes || [],
      enterprise: active.enterprise || DEFAULT_ENTERPRISE,
      factures: active.factures || [],
      ecritures: active.ecritures || [],
      activeCompanyId: activeId,
      saasSettings: fullDb.saasSettings || DEFAULT_SAAS_SETTINGS,
      activeUserSubscription: userSub,
      allSubscriptions: Object.values(fullDb.subscriptions || {}),
      companiesList: Object.values(fullDb.companies).filter(c => isSuperAdminUser(req.user) || c.ownerId === req.user?.id || (c.authorizedUsers && c.authorizedUsers.includes(req.user?.id as string))).map(c => ({
        id: c.id,
        nom: c.enterprise?.nom || 'Sans Nom',
        exercice: c.enterprise?.exerciceCourant || new Date().getFullYear()
      })),
      users: isSuperAdmin ? Object.values(fullDb.users || {}).map(u => { const {passwordHash, ...rest} = u; return rest; }) : undefined
    });`;

const safeResponseBlock = `    const userSub = fullDb.subscriptions?.[userId] || { ...DEFAULT_SUBSCRIPTION, userId };
    
    if (!active) {
        return res.json({
          comptes: [],
          enterprise: null,
          factures: [],
          ecritures: [],
          activeCompanyId: null,
          saasSettings: fullDb.saasSettings || DEFAULT_SAAS_SETTINGS,
          activeUserSubscription: userSub,
          allSubscriptions: Object.values(fullDb.subscriptions || {}),
          companiesList: [],
          users: isSuperAdmin ? Object.values(fullDb.users || {}).map(u => { const {passwordHash, ...rest} = u; return rest; }) : undefined,
          noCompany: true
        });
    }

    res.json({
      comptes: active.comptes || [],
      enterprise: active.enterprise || DEFAULT_ENTERPRISE,
      factures: active.factures || [],
      ecritures: active.ecritures || [],
      activeCompanyId: activeId,
      saasSettings: fullDb.saasSettings || DEFAULT_SAAS_SETTINGS,
      activeUserSubscription: userSub,
      allSubscriptions: Object.values(fullDb.subscriptions || {}),
      companiesList: Object.values(fullDb.companies).filter(c => isSuperAdminUser(req.user) || c.ownerId === req.user?.id || (c.authorizedUsers && c.authorizedUsers.includes(req.user?.id as string))).map(c => ({
        id: c.id,
        nom: c.enterprise?.nom || 'Sans Nom',
        exercice: c.enterprise?.exerciceCourant || new Date().getFullYear()
      })),
      users: isSuperAdmin ? Object.values(fullDb.users || {}).map(u => { const {passwordHash, ...rest} = u; return rest; }) : undefined
    });`;

serverFile = serverFile.replace(responseBlock, safeResponseBlock);

fs.writeFileSync('server.ts', serverFile);
console.log('updated server logic successfully');
