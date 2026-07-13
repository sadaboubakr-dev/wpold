const http = require('http');

const data = JSON.stringify({
  numero: "TEST-02",
  type: "VENTE",
  date: "2024-01-01",
  tiersNom: "Test Tiers",
  items: [
    { libelle: "Test Item", quantite: 1, prixUnitaire: 100, tva: 19 }
  ]
});

const req = http.request({
  hostname: 'localhost',
  port: 3000,
  path: '/api/factures',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length,
    'Authorization': 'Bearer ' + require('jsonwebtoken').sign({id: 'admin', name: 'Admin', role: 'ADMIN', activeCompanyId: 'default'}, 'fallback-secret-key-do-not-use-in-production')
  }
}, (res) => {
  let body = '';
  res.on('data', d => body += d);
  res.on('end', () => console.log("Created invoice: " + body.length + " bytes"));
});
req.write(data);
req.end();
