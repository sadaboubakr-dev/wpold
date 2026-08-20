const fs = require('fs');
let str = fs.readFileSync('server.ts', 'utf8');

const target = `app.get(['/health', '/api/health', '/_health'], (req: any, res: any) => {`;
const replacement = `app.get('/sw.js', (req: any, res: any) => {
  res.setHeader('Content-Type', 'application/javascript');
  res.send(\`
    self.addEventListener('install', function(e) { self.skipWaiting(); });
    self.addEventListener('activate', function(e) {
      self.registration.unregister().then(function() { return self.clients.matchAll(); }).then(function(clients) { clients.forEach(client => client.navigate(client.url)) });
    });
  \`);
});

app.get(['/health', '/api/health', '/_health'], (req: any, res: any) => {`;

str = str.replace(target, replacement);
fs.writeFileSync('server.ts', str);
console.log('Added SW kill script');
