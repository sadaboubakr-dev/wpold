const fs = require('fs');
let db = { companies: {} };
if (fs.existsSync('database.json')) {
  db = JSON.parse(fs.readFileSync('database.json', 'utf8'));
}
const comp = Object.values(db.companies || {})[0];
console.log(JSON.stringify(comp, null, 2));
