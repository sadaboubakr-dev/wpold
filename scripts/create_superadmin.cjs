const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.resolve(__dirname, '../database.json');
if (!fs.existsSync(dbPath)) {
  console.error(`Database file not found at ${dbPath}`);
  process.exit(1);
}
let db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

if (!db.users) {
  db.users = [];
}

const superAdminEmail = 'sadou.aboubakr@gmail.com'; // User's email from metadata
const existing = db.users.find(u => u.email === superAdminEmail);

if (!existing) {
  const newUser = {
    id: 'user_superadmin_' + Date.now(),
    name: 'Super Administrateur',
    email: superAdminEmail,
    passwordHash: bcrypt.hashSync('admin123', 10),
    role: 'SUPER_ADMIN',
    createdAt: new Date().toISOString()
  };
  db.users.push(newUser);
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
  console.log(`Created Super Admin account! Email: ${superAdminEmail}, Password: admin123`);
} else {
  // Update password and role to ensure they are super admin
  existing.role = 'SUPER_ADMIN';
  existing.passwordHash = bcrypt.hashSync('admin123', 10);
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
  console.log(`Updated existing account! Email: ${superAdminEmail}, Password reset to: admin123`);
}
