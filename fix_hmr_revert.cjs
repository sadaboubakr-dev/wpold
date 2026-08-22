const fs = require('fs');
let content = fs.readFileSync('vite.config.ts', 'utf8');
content = content.replace(/server:\s*\{[\s\S]*?\},/, `server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR === 'true' ? false : true,
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },`);
fs.writeFileSync('vite.config.ts', content);
console.log('vite.config.ts reverted to safe HMR settings');
