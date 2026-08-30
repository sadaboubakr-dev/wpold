const fs = require('fs');
if (!fs.existsSync('database.json')) {
  console.log('No database.json');
  process.exit(0);
}
let db = JSON.parse(fs.readFileSync('database.json', 'utf8'));
let updated = 0;

const users = db.users || [];
const sana = users.find(u => u.name === 'sana');
const assia = users.find(u => u.name === 'assia');
const sadou = users.find(u => u.email === 'sadaboubakr@gmail.com');
const admin = users.find(u => u.id === 'admin') || users[0];

for (const [id, comp] of Object.entries(db.companies || {})) {
  if (!comp.ownerId || comp.ownerId === 'system') {
    let name = (comp.enterprise?.nom || comp.nom || '').toLowerCase();
    
    if (sana && name.includes('sana')) {
      comp.ownerId = sana.id;
    } else if (assia && name.includes('assia')) {
      comp.ownerId = assia.id;
    } else if (sadou && name.includes('sadou')) {
      comp.ownerId = sadou.id;
    } else {
      comp.ownerId = admin.id;
    }
    updated++;
  }
}

if (updated > 0) {
  fs.writeFileSync('database.json', JSON.stringify(db, null, 2));
  console.log('Fixed', updated, 'companies');
} else {
  console.log('No companies needed fixing');
}
