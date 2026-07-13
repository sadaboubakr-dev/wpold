const fs = require('fs');
let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf-8');

content = content.replace(/\{f\.totalTTC\.toLocaleString\(\)\}/g, '{(f.totalTTC || 0).toLocaleString()}');

fs.writeFileSync('src/components/Dashboard.tsx', content, 'utf-8');
console.log('Patched');
