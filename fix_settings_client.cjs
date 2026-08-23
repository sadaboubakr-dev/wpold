const fs = require('fs');
let code = fs.readFileSync('src/components/Settings.tsx', 'utf-8');

code = code.replace(/Postgres Pool API \(Moteur par Défaut\)/g, 'Supabase Client JS (Moteur par Défaut)');
code = code.replace(/dbStatus\?\.postgres\?\.connected/g, 'dbStatus?.supabaseApi?.connected');
code = code.replace(/dbStatus\.postgres\.pingMs/g, 'dbStatus.supabaseApi.pingMs');
code = code.replace(/dbStatus\?\.postgres\?\.error/g, 'dbStatus?.supabaseApi?.error');
code = code.replace(/dbStatus\.postgres\.error/g, 'dbStatus.supabaseApi.error');
code = code.replace(/Statistiques des tables PostgreSQL/g, 'Statistiques des tables Supabase JS');
code = code.replace(/Object\.entries\(dbStatus\.postgres\?\.tableCounts \|\| \{\}\)/g, 'Object.entries(dbStatus.supabaseApi?.tableCounts || {})');
code = code.replace(/Le client Postgres Pool et Supabase JS sont initialisés/g, 'Le client Supabase JS est initialisé');

fs.writeFileSync('src/components/Settings.tsx', code);
