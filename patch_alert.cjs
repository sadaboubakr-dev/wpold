const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  'alert("Le paiement Chargily a échoué ou a été annulé.");',
  'setError("Le paiement Chargily a échoué ou a été annulé.");'
);

fs.writeFileSync('src/App.tsx', code);
