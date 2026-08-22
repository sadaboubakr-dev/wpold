const fs = require('fs');
let appTsx = fs.readFileSync('src/App.tsx', 'utf8');

appTsx = appTsx.replace(/GREEN:\s*'var\(--color-primary\)'/, "GREEN: '#007A3D'");
appTsx = appTsx.replace(/\|\|\s*'var\(--color-primary\)'/, "|| '#007A3D'");
appTsx = appTsx.replace(/color:\s*'var\(--color-primary\)'/g, "color: mainColor");

fs.writeFileSync('src/App.tsx', appTsx);
console.log('Fixed');
