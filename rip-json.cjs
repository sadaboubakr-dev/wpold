const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

// Replace initializeDBFromJson completely
const newInit = `
async function initializeDBFromJson(): Promise<MultiCompanyDB> {
  const dbFromPooler = await initializeDBFromPoolerWithTimeout(6000);
  if (dbFromPooler) {
    cachedDb = dbFromPooler;
    return dbFromPooler;
  }
  console.warn("Connection Pooler failed to initialize. Returning empty default state.");
  const defState = createDefaultState();
  cachedDb = defState;
  return defState;
}
`;

const regex = /async function initializeDBFromJson\(\): Promise<MultiCompanyDB> \{[\s\S]*?\n\}\n\n\/\/ Helper to read/g;

code = code.replace(regex, newInit + '\n// Helper to read');

fs.writeFileSync('server.ts', code);
