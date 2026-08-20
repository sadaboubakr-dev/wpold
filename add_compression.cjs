const fs = require('fs');
let str = fs.readFileSync('server.ts', 'utf8');

if (!str.includes("import compression")) {
  const importTarget = `import cors from 'cors';`;
  str = str.replace(importTarget, `import cors from 'cors';\nimport compression from 'compression';`);
  
  const middlewareTarget = `app.use(express.json({ limit: '50mb' }));`;
  str = str.replace(middlewareTarget, `app.use(compression());\napp.use(express.json({ limit: '50mb' }));`);
  
  fs.writeFileSync('server.ts', str);
  console.log('Added compression middleware');
}
