const http = require('http');

http.get({
  hostname: 'localhost',
  port: 3000,
  path: '/api/audit',
  headers: {
    'Authorization': 'Bearer ' + require('jsonwebtoken').sign({id: 'admin', name: 'Admin', role: 'ADMIN', activeCompanyId: 'comp-1783810387688'}, 'fallback-secret-key-do-not-use-in-production')
  }
}, (res) => {
  let body = '';
  res.on('data', d => body += d);
  res.on('end', () => console.log(body.substring(0, 200)));
});
