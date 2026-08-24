const fs = require('fs');

let serverTs = fs.readFileSync('server.ts', 'utf-8');

// 1. Add pg Pool import
if (!serverTs.includes("import { Pool } from 'pg';")) {
  serverTs = serverTs.replace("import { fileURLToPath } from 'url';", "import { fileURLToPath } from 'url';\nimport { Pool } from 'pg';");
}

// 2. Define Pool connection
const poolCode = `
const dbPool = new Pool({
  connectionString: process.env.DATABASE_URL
});
`;
if (!serverTs.includes('const dbPool = new Pool')) {
  serverTs = serverTs.replace("const supabaseServerUrl = (", poolCode + "\nconst supabaseServerUrl = (");
}

// Replace DB Engine label
serverTs = serverTs.replace(/BAAS_HTTP_API/g, 'CONNECTION_POOLER');

// Replace ping count logic
serverTs = serverTs.replace(
/const tables = \['users', 'companies', 'comptes', 'factures', 'ecritures', 'audit_logs', 'global_settings'\];[\s\S]*?for \(const table of tables\) \{[\s\S]*?\}/,
`const tables = ['users', 'companies', 'comptes', 'factures', 'ecritures', 'audit_logs', 'global_settings'];
    for (const table of tables) {
      try {
        const res = await dbPool.query(\`SELECT count(*) FROM "\${table}"\`);
        status.supabaseApi.tableCounts[table] = parseInt(res.rows[0].count, 10);
      } catch (err) {
        status.supabaseApi.tableCounts[table] = -1;
      }
    }`
);

fs.writeFileSync('server.ts', serverTs);
console.log("Updated server.ts imports and ping logic");
