const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

code = code.replace(
  /.select\('id', \{ count: 'exact', head: true \}\);/g,
  ".select('*', { count: 'exact', head: true });"
);

fs.writeFileSync('server.ts', code);
