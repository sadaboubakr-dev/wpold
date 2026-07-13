const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');
code = code.replace("  declarationsG50?: any[];\n}", "  declarationsG50?: any[];\n  declarationsG12?: any[];\n}");
fs.writeFileSync('server.ts', code);
