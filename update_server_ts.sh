sed -i -e '/app.post('"'"'\/api\/companies'"'"', authenticateToken, (req: any, res) => {/a\
  const userId = req.user?.id;\
  const isSuperAdmin = isSuperAdminUser(req.user);\
  if (!isSuperAdmin) {\
    const userSub = fullDb.subscriptions?.[userId] || { ...DEFAULT_SUBSCRIPTION, userId };\
    const saasSettings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;\
    const plan = saasSettings.plans.find((p: any) => p.id === userSub.planId) || saasSettings.plans[0];\
    if (plan.maxCompanies !== -1) {\
      const userCompaniesCount = Object.values(fullDb.companies).filter((c: any) => c.ownerId === userId).length;\
      const customMax = userSub.customMaxCompanies || plan.maxCompanies;\
      if (userCompaniesCount >= customMax) {\
        return res.status(403).json({\
          error: `Limite atteinte. Votre plan actuel (${plan.name}) permet un maximum de ${customMax} dossiers/sociétés. Veuillez mettre à niveau votre abonnement pour en ajouter d'"'"'autres.`,\
          upgradeRequired: true\
        });\
      }\
    }\
  }
' server.ts
