const fs = require('fs');
let code = fs.readFileSync('src/components/Settings.tsx', 'utf-8');

code = code.replace(/Prisma ORM & Supabase Pooler/g, 'Supabase Postgres Pool (API)');
code = code.replace(/Prisma ORM \(Moteur par Défaut\)/g, 'Postgres Pool API (Moteur par Défaut)');
code = code.replace(/dbStatus\.prisma\?\.connected/g, 'dbStatus?.postgres?.connected');
code = code.replace(/Prisma Actif \(\{dbStatus\.prisma\.pingMs\}ms\)/g, 'Connecté ({dbStatus.postgres.pingMs}ms)');
code = code.replace(/Erreur Prisma/g, 'Erreur de connexion');
code = code.replace(/dbStatus\?\.prisma\?\.error/g, 'dbStatus?.postgres?.error');
code = code.replace(/dbStatus\.prisma\.error/g, 'dbStatus.postgres.error');
code = code.replace(/Prisma ORM v7\.9\.1 via Connection Pooler \(Port 6543\)/g, 'Supabase Connection Pooler (Port 6543)');
code = code.replace(/Statistiques des tables Prisma/g, 'Statistiques des tables PostgreSQL');
code = code.replace(/Object\.entries\(dbStatus\.prisma\.tables \|\| dbStatus\.postgres\?\.tableCounts \|\| \{\}\)/g, 'Object.entries(dbStatus.postgres?.tableCounts || {})');
code = code.replace(/dbStatus\?\.prisma\?\.connected \? \`Actif \(\$\{dbStatus\.prisma\.pingMs\}ms\)\` : 'Prêt'/g, 'dbStatus?.postgres?.connected ? `Actif (${dbStatus.postgres.pingMs}ms)` : \'Prêt\'');
code = code.replace(/Le client Supabase JS et Prisma sont initialisés avec succès et prêts pour les requêtes typées\./g, 'Le client Postgres Pool et Supabase JS sont initialisés avec succès.');

fs.writeFileSync('src/components/Settings.tsx', code);
