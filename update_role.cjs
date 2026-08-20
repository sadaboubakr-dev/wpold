const fs = require('fs');

const updateDb = (filePath) => {
  if (!fs.existsSync(filePath)) return;
  try {
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    let updated = false;
    if (data.users && Array.isArray(data.users)) {
      data.users = data.users.map(u => {
        if (u.email === 'sadaboubakr@gmail.com') {
          u.role = 'SUPER_ADMIN';
          updated = true;
          console.log(`Updated sadaboubakr@gmail.com in ${filePath}`);
        }
        return u;
      });
    }
    if (updated) {
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    }
  } catch (err) {
    console.error('Error updating', filePath, err);
  }
};

updateDb('database.json');
updateDb('/tmp/database.json');
