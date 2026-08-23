const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

code = code.replace(/via Postgres API/g, 'via Supabase Client JS');
code = code.replace(/via API/g, 'via Supabase Client JS');

fs.writeFileSync('server.ts', code);
