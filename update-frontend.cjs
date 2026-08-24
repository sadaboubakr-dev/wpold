const fs = require('fs');
let code = fs.readFileSync('src/components/Settings.tsx', 'utf-8');

code = code.replace(/Supabase Client JS \(Backend Engine\)/g, 'PostgreSQL Connection Pooler');
code = code.replace(/@supabase\/supabase-js/g, 'pg (Node Postgres Pool)');
code = code.replace(/Backend-as-a-Service \(BaaS\) SDKs & HTTP APIs/g, 'Connection Pooler (Transaction Mode)');
code = code.replace(/Le client Supabase JS est initialisé avec succès/g, 'Le Pool de connexion est initialisé avec succès');
code = code.replace(/Client JS/g, 'Connection Pooler');

fs.writeFileSync('src/components/Settings.tsx', code);
