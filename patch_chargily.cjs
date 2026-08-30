const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const chargilyEndpoint = `
// 6. Chargily Pay Integration
app.post('/api/chargily/checkout', authenticateToken, async (req: any, res: any) => {
  try {
    const { planId, billingCycle } = req.body;
    const fullDb = readFullDB();
    const userId = req.user?.id || 'system';
    const settings = fullDb.saasSettings || DEFAULT_SAAS_SETTINGS;
    
    if (!settings.chargilyApiKey) {
      return res.status(400).json({ error: "La clé API Chargily n'est pas configurée. Veuillez contacter l'administrateur." });
    }

    const targetPlan = settings.plans.find((p: any) => p.id === planId);
    if (!targetPlan) {
      return res.status(404).json({ error: 'Plan non trouvé.' });
    }

    const price = billingCycle === 'YEARLY' ? targetPlan.priceYearly : targetPlan.priceMonthly;
    if (price === 0) {
      return res.status(400).json({ error: "Ce plan est gratuit, utilisez l'activation standard." });
    }

    // Determine environment URL based on API key prefix
    const isLive = settings.chargilyApiKey.startsWith('live_sk_');
    const apiUrl = isLive ? 'https://pay.chargily.net/api/v2/checkouts' : 'https://pay.chargily.net/test/api/v2/checkouts';
    
    const host = req.get('host');
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const baseUrl = \`\${protocol}://\${host}\`;

    const payload = {
      amount: price,
      currency: "dzd",
      success_url: \`\${baseUrl}/?payment=success&planId=\${planId}&billingCycle=\${billingCycle}\`,
      failure_url: \`\${baseUrl}/?payment=failure\`
    };

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': \`Bearer \${settings.chargilyApiKey}\`
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    if (!response.ok) {
      console.error('Chargily API Error:', data);
      return res.status(500).json({ error: 'Erreur lors de la création de la session de paiement avec Chargily.', details: data });
    }

    res.json({ success: true, checkout_url: data.checkout_url });

  } catch (error: any) {
    console.error('Erreur chargement Chargily:', error);
    res.status(500).json({ error: 'Erreur interne lors du paiement.' });
  }
});
`;

code = code.replace(
  'res.status(500).json({ error: err.message });\n  }\n});',
  'res.status(500).json({ error: err.message });\n  }\n});\n' + chargilyEndpoint
);

fs.writeFileSync('server.ts', code);
console.log('Patched server.ts successfully');
