const http = require('http');

const data = JSON.stringify({
  date: "2024-01-01",
  pieceRef: "TEST-01",
  libelle: "Test Log",
  journal: "ACHAT",
  lignes: [
    { compteNumero: "401", debit: 0, credit: 100 },
    { compteNumero: "601", debit: 100, credit: 0 }
  ]
});

const req = http.request({
  hostname: 'localhost',
  port: 3000,
  path: '/api/ecritures',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
}, (res) => {
  let body = '';
  res.on('data', d => body += d);
  res.on('end', () => console.log(body));
});
req.write(data);
req.end();
