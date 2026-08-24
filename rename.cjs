const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

code = code.replace(/initializeDBFromSupabaseClientWithTimeout/g, 'initializeDBFromPoolerWithTimeout');
code = code.replace(/initializeDBFromSupabaseClient/g, 'initializeDBFromPooler');
code = code.replace(/saveStateToSupabaseClient/g, 'saveStateToPooler');
code = code.replace(/Supabase Client JS/g, 'Connection Pooler');

fs.writeFileSync('server.ts', code);
