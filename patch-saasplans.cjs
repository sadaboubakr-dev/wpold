const fs = require('fs');
let str = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

str = str.replace(
  /Félicitations ! Votre souscription au forfait « \$\{selectedPlanForModal.name\} » a été activée\./,
  `\${data.subscription?.status === 'PENDING' ? \`Votre demande de souscription au forfait « \${selectedPlanForModal.name} » a été enregistrée. Elle sera activée après validation de votre paiement.\` : \`Félicitations ! Votre souscription au forfait « \${selectedPlanForModal.name} » a été activée.\`}`
);

// also fix the fallback simulated sub
str = str.replace(
  /status: 'ACTIVE',/,
  `status: selectedPlanForModal.priceMonthly > 0 ? 'PENDING' : 'ACTIVE',`
);

fs.writeFileSync('src/components/SaaSPlans.tsx', str);
