const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

code = code.replace(
  'role: u.role',
  'role: u.role,\n      createdAt: u.created_at || new Date().toISOString()'
);

const saveStateToJsonMissing = `async function saveStateToJson(state: MultiCompanyDB) {\n  await saveStateToSupabaseClient(state);\n}\n\n`;

// insert it before it's first used (e.g. before async function initializeDBFromSupabaseClientWithTimeout)
const insertIdx = code.indexOf('async function initializeDBFromSupabaseClientWithTimeout');
if (insertIdx !== -1) {
  code = code.substring(0, insertIdx) + saveStateToJsonMissing + code.substring(insertIdx);
}

fs.writeFileSync('server.ts', code);
