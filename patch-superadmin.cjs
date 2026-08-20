const fs = require('fs');
let str = fs.readFileSync('src/components/SuperAdminSaaS.tsx', 'utf8');

// 1. Add PENDING option to the modal select
str = str.replace(
  /<option value="ACTIVE">ACTIF \(Payé\)<\/option>/,
  `<option value="ACTIVE">ACTIF (Payé)</option>
                  <option value="PENDING">EN ATTENTE (Paiement Manuel)</option>`
);

// 2. Change the status badge styling in the table to support PENDING
str = str.replace(
  /sub\?\.status === 'EXPIRED'/g,
  `sub?.status === 'EXPIRED'
                                ? 'bg-red-100 text-red-800'
                                : sub?.status === 'PENDING'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'`
);

// 3. Add a quick "Activer" button next to "Gérer" if status is PENDING
str = str.replace(
  /<button\s*onClick=\{\(\) => handleOpenEditCompanySub\(comp\)\}\s*className="inline-flex/g,
  `{sub?.status === 'PENDING' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const updated = { ...sub, status: 'ACTIVE', startDate: new Date().toISOString(), expiresAt: new Date(Date.now() + (sub.billingCycle === 'YEARLY' ? 365 : 30) * 86400000).toISOString() };
                                // Assuming we can call the modal save logic but we can't directly. 
                                // We'll just select it and open the modal, OR we can call a new handler.
                                // It's safer to just set selectedCompanySub with ACTIVE and then auto save, or just add a separate handler.
                                // Actually, let's just create an inline fetch here.
                                fetch(\`/api/saas/subscriptions/\${comp.id}\`, {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json', Authorization: \`Bearer \${localStorage.getItem('token')}\` },
                                  body: JSON.stringify(updated)
                                }).then(res => res.json()).then(() => {
                                  if (onUpdateUserSubscription) onUpdateUserSubscription(comp.id, updated);
                                });
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 mr-2 bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:hover:bg-emerald-900/60 text-emerald-900 dark:text-emerald-100 rounded-lg font-bold transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Activer</span>
                            </button>
                          )}
                          <button
                            onClick={() => handleOpenEditCompanySub(comp)}
                            className="inline-flex`
);

fs.writeFileSync('src/components/SuperAdminSaaS.tsx', str);
