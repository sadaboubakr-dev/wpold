const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf-8');

const regex = /(\/\/ 404 for unhandled API routes\napp\.use\('\/api', \(req: any, res: any\) => \{\n  res\.status\(404\)\.json\(\{ error: `Route API non trouvée: \$\{req\.method\} \$\{req\.originalUrl\}` \}\);\n\}\);\n\n\/\/ Global error handler for API routes\napp\.use\('\/api', \(err: any, req: any, res: any, next: any\) => \{\n  console\.error\('API Error:', err\);\n  res\.status\(500\)\.json\(\{ error: 'Erreur interne du serveur.', details: err\.message \}\);\n\}\);\n\n\/\/ Serve frontend assets\n\n)(\/\/ Audit Logs[\s\S]*?res\.json\(\{ success: true, message: 'Restauration effectuée avec succès\.' \}\);\n\}\);\n)/;

content = content.replace(regex, "$2\n$1");

fs.writeFileSync('server.ts', content, 'utf-8');
console.log('Patched');
