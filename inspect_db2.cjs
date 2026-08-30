const fs = require('fs');
let db = { companies: {} };
if (fs.existsSync('database.json')) {
  db = JSON.parse(fs.readFileSync('database.json', 'utf8'));
}
const companies = Object.values(db.companies || {}).map(c => ({
  id: c.id, 
  nom: c.enterprise?.nom, 
  ownerId: c.ownerId,
  authorizedUsers: c.authorizedUsers
}));
console.log(JSON.stringify(companies, null, 2));
