const fs = require('fs');
let db = { users: [] };
if (fs.existsSync('database.json')) {
  db = JSON.parse(fs.readFileSync('database.json', 'utf8'));
}
console.log(JSON.stringify(db.users, null, 2));
