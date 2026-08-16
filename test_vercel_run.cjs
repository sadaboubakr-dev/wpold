const http = require('http');
const app = require('./dist/vercel_test.cjs').default;

const server = http.createServer((req, res) => {
  // Simulate Vercel routing
  req.url = '/api/db';
  app(req, res);
});
server.listen(3001, () => {
  console.log('Listening on 3001');
  http.get('http://localhost:3001', (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      console.log('Status:', res.statusCode);
      console.log('Body length:', data.length);
      console.log('Body start:', data.slice(0, 50));
      process.exit(0);
    });
  });
});
