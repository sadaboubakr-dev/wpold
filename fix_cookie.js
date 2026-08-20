import fs from 'fs';
let code = fs.readFileSync('server.ts', 'utf-8');

const routeToAdd = `
// Handle dev preview cookie check
app.get('/__cookie_check.html', (req, res) => {
  res.send('<html><body><script>window.location.href = new URLSearchParams(window.location.search).get("return_url") || "/";</script></body></html>');
});

// Serve frontend assets
`;

code = code.replace('// Serve frontend assets', routeToAdd);
fs.writeFileSync('server.ts', code);
