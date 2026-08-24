const fs = require('fs');

let serverTs = fs.readFileSync('server.ts', 'utf-8');

serverTs = serverTs.replace(/await supabaseServer\.from\('users'\)\.select\('\*'\)/g, `await dbPool.query('SELECT * FROM users')`);
// For the others, we need to map res to res.rows because supabase returns { data } whereas pg returns { rows }
// Actually it's easier to regex replace:
// const { data: users, error: uErr } = await supabaseServer.from('users').select('*');
// With:
// let users, uErr; try { const res = await dbPool.query('SELECT * FROM users'); users = res.rows; } catch (e) { uErr = e; }

function replaceQuery(table, orderBy = '', limit = '') {
  let q = `SELECT * FROM ${table}`;
  if (orderBy) q += ` ORDER BY ${orderBy}`;
  if (limit) q += ` LIMIT ${limit}`;
  const search = new RegExp(`const \\{ data: ${table === 'global_settings' ? 'activeCompany' : table}(\\s*, error: [a-zA-Z]+)? \\} = await supabaseServer\\.from\\('${table}'\\)\\.select\\([^)]+\\)(?:\\.eq\\([^)]+\\))?(?:\\.order\\([^)]+\\))?(?:\\.limit\\([^)]+\\))?;`, 'g');
  
  return search;
}

// Manual replacement using AST or just replace the whole function text.
// Replacing the whole function text is much safer.
