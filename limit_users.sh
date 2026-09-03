sed -i -e '/if (!Array.isArray(authorizedUsers)) {/i\
  if (!isSuperAdmin) {\
    const userSub = fullDb.subscriptions?.[company.ownerId] || { ...DEFAULT_SUBSCRIPTION, userId: company.ownerId };\
    const saasSettings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;\
    const plan = saasSettings.plans.find((p: any) => p.id === userSub.planId) || saasSettings.plans[0];\
    if (plan.maxUsers !== -1) {\
      if (authorizedUsers.length > plan.maxUsers) {\
        return res.status(403).json({\
          error: `Limite atteinte. Le plan actuel (${plan.name}) permet un maximum de ${plan.maxUsers} collaborateurs. Veuillez mettre à niveau.`, \
          upgradeRequired: true\
        });\
      }\
    }\
  }\
' server.ts
