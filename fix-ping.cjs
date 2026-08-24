const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

const faultyStr = `    const tables = ['users', 'companies', 'comptes', 'factures', 'ecritures', 'audit_logs', 'global_settings'];
    for (const table of tables) {
      try {
        const res = await dbPool.query(\`SELECT count(*) FROM "\${table}"\`);
        status.supabaseApi.tableCounts[table] = parseInt(res.rows[0].count, 10);
      } catch (err) {
        status.supabaseApi.tableCounts[table] = -1;
      }
    } = await supabaseServer.from(table).select('*', { count: 'exact', head: true });
        status.supabaseApi.tableCounts[table] = error ? -1 : (count || 0);
      } catch (err) {
        status.supabaseApi.tableCounts[table] = -1;
      }
    }`;

const correctStr = `    const tables = ['users', 'companies', 'comptes', 'factures', 'ecritures', 'audit_logs', 'global_settings'];
    for (const table of tables) {
      try {
        const res = await dbPool.query(\`SELECT count(*) FROM "\${table}"\`);
        status.supabaseApi.tableCounts[table] = parseInt(res.rows[0].count, 10);
      } catch (err) {
        status.supabaseApi.tableCounts[table] = -1;
      }
    }`;

code = code.replace(faultyStr, correctStr);
fs.writeFileSync('server.ts', code);
