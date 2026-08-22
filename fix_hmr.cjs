const fs = require('fs');
let content = fs.readFileSync('vite.config.ts', 'utf8');
content = content.replace(/server:\s*\{[\s\S]*?\},/, 'server: {\n      hmr: true,\n      watch: {\n        usePolling: true,\n      },\n    },');
fs.writeFileSync('vite.config.ts', content);
