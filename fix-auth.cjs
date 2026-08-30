const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Replace these routes to use authenticateToken
const replacements = [
  { search: `app.post('/api/companies', (req: any, res) => {`, replace: `app.post('/api/companies', authenticateToken, (req: any, res) => {` },
  { search: `app.post('/api/companies/select', (req: any, res) => {`, replace: `app.post('/api/companies/select', authenticateToken, (req: any, res) => {` },
  { search: `app.post('/api/companies/new-exercice', (req: any, res) => {`, replace: `app.post('/api/companies/new-exercice', authenticateToken, (req: any, res) => {` },
  { search: `app.delete('/api/companies/:id', (req: any, res) => {`, replace: `app.delete('/api/companies/:id', authenticateToken, (req: any, res) => {` },
  { search: `app.get(['/api/db', '/api/db/'], (req: any, res) => {`, replace: `app.get(['/api/db', '/api/db/'], authenticateToken, (req: any, res) => {` }
];

replacements.forEach(({ search, replace }) => {
  if (code.includes(search)) {
    code = code.replace(search, replace);
  }
});

fs.writeFileSync('server.ts', code);
console.log('Fixed auth routes');
