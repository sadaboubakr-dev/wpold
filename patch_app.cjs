const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const chargilyEffect = `
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const payment = params.get('payment');
      if (payment === 'success') {
        const planId = params.get('planId');
        const billingCycle = params.get('billingCycle');
        
        if (planId && token) {
          // Confirm the payment
          fetch('/api/saas/subscribe', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify({ planId, billingCycle, isPaymentConfirmed: true })
          }).then(res => res.json()).then(data => {
             console.log("Paiement confirmé, abonnement activé.", data);
             // Remove query params
             window.history.replaceState({}, document.title, window.location.pathname);
          }).catch(console.error);
        }
      } else if (payment === 'failure') {
        alert("Le paiement Chargily a échoué ou a été annulé.");
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, [token]);

`;

code = code.replace(
  'const dbStringCache = React.useRef<string>(\'\');\n',
  'const dbStringCache = React.useRef<string>(\'\');\n' + chargilyEffect
);

fs.writeFileSync('src/App.tsx', code);
console.log('Patched App.tsx successfully');
