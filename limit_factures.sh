sed -i -e '/const existingIndex = active.factures.findIndex(f => f.id === factureData.id);/a\
  if (existingIndex === -1) {\
    const userId = req.user?.id;\
    const isSuperAdmin = isSuperAdminUser(req.user);\
    if (!isSuperAdmin) {\
      const userSub = fullDb.subscriptions?.[userId] || { ...DEFAULT_SUBSCRIPTION, userId };\
      const saasSettings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;\
      const plan = saasSettings.plans.find((p: any) => p.id === userSub.planId) || saasSettings.plans[0];\
      if (plan.maxFacturesPerMonth !== -1) {\
        const currentMonth = new Date().toISOString().slice(0, 7);\
        let userFacturesCount = 0;\
        Object.values(fullDb.companies).filter((c: any) => c.ownerId === userId).forEach((c: any) => {\
          userFacturesCount += c.factures.filter((f: any) => f.date.startsWith(currentMonth)).length;\
        });\
        if (userFacturesCount >= plan.maxFacturesPerMonth) {\
          return res.status(403).json({ \
            error: `Limite atteinte. Votre plan actuel (${plan.name}) permet un maximum de ${plan.maxFacturesPerMonth} factures par mois. Veuillez mettre à niveau votre abonnement.`,\
            upgradeRequired: true \
          });\
        }\
      }\
    }\
  }
' server.ts
