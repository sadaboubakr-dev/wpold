const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');
code = code.replace(/} catch \(err\) {/g, '} catch (err: any) {\n        console.error("DB Error:", err);');
fs.writeFileSync('server.ts', code);
