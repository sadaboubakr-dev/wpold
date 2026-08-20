const fs = require('fs');
let str = fs.readFileSync('server.ts', 'utf8');

const target = `  // 7. Global Settings
  await client.query(\`
    CREATE TABLE IF NOT EXISTS global_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  \`);
}`;

const replacement = `  // 7. Global Settings
  await client.query(\`
    CREATE TABLE IF NOT EXISTS global_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  \`);

  // 8. Performance Indexes for fast startup loading
  await client.query('CREATE INDEX IF NOT EXISTS idx_comptes_company_id ON comptes(company_id);');
  await client.query('CREATE INDEX IF NOT EXISTS idx_factures_company_id ON factures(company_id);');
  await client.query('CREATE INDEX IF NOT EXISTS idx_ecritures_company_id ON ecritures(company_id);');
  await client.query('CREATE INDEX IF NOT EXISTS idx_audit_logs_company_id ON audit_logs(company_id);');
}`;

str = str.replace(target, replacement);
fs.writeFileSync('server.ts', str);
console.log('Added database indexes');
