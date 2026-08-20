const fs = require('fs');
let str = fs.readFileSync('server.ts', 'utf8');

const loginTarget = `  const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '24h' });
  const { passwordHash, ...userWithoutPassword } = user;
  res.json({ success: true, token, user: userWithoutPassword });`;

const loginReplacement = `  let effectiveRole = user.role;
  if (isSuperAdminUser(user)) {
    effectiveRole = 'SUPER_ADMIN';
  }
  const token = jwt.sign({ id: user.id, email: user.email, role: effectiveRole, name: user.name }, JWT_SECRET, { expiresIn: '24h' });
  const { passwordHash, ...userWithoutPassword } = user;
  res.json({ success: true, token, user: { ...userWithoutPassword, role: effectiveRole } });`;

const meTarget = `  const { passwordHash, ...userWithoutPassword } = user;
  res.json({ success: true, user: userWithoutPassword });`;

const meReplacement = `  const { passwordHash, ...userWithoutPassword } = user;
  let effectiveRole = user.role;
  if (isSuperAdminUser(user)) {
    effectiveRole = 'SUPER_ADMIN';
  }
  res.json({ success: true, user: { ...userWithoutPassword, role: effectiveRole } });`;

str = str.replace(loginTarget, loginReplacement);
str = str.replace(meTarget, meReplacement);

fs.writeFileSync('server.ts', str);
console.log('Fixed auth role for Super Admins');
