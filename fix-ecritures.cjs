const fs = require('fs');
const INITIAL_DB_PATH = '/app/applet/database.json';
if (fs.existsSync(INITIAL_DB_PATH)) {
  const db = JSON.parse(fs.readFileSync(INITIAL_DB_PATH, 'utf-8'));
  let changed = false;
  for (const compId in db.companies) {
    const comp = db.companies[compId];
    for (const ecr of comp.ecritures) {
      if (ecr.journal && ecr.journal.includes(' font-semibold')) {
        ecr.journal = ecr.journal.split(' ')[0];
        changed = true;
      }
    }
  }
  if (changed) {
    fs.writeFileSync(INITIAL_DB_PATH, JSON.stringify(db, null, 2));
    console.log("Fixed database.json");
  }
}
