const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

code = code.replace(/via Prisma ORM/g, 'via Postgres API');
code = code.replace(/via Prisma/g, 'via Postgres API');

fs.writeFileSync('server.ts', code);
