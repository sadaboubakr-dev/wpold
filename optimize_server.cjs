const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

// Optimize Supabase Config
content = content.replace(
  /allowExitOnIdle: true/g,
  "allowExitOnIdle: true,\n    keepAlive: true,\n    keepAliveInitialDelayMillis: 10000"
);

// We can also increase the max pool size for Vercel slightly (if it's using PgBouncer/Supabase Supavisor) or leave it. 
// Supabase's transaction pooler (port 6543) can handle hundreds of connections.
content = content.replace(
  /max: process.env.VERCEL \? 1 : 10,/g,
  "max: process.env.VERCEL ? 5 : 20,"
);

fs.writeFileSync('server.ts', content);
console.log('Server.ts optimized');
