const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

code = code.replace(
  'process.env.SUPABASE_SERVICE_ROLE_KEY || \\n  process.env.SUPABASE_SECRET_KEY || ',
  'process.env.SUPABASE_SERVICE_ROLE_KEY || \\n  process.env.SUPABASE_SECRET_KEY || ' // oops wait, let's just use string replace properly
);

fs.writeFileSync('server.ts', code);
