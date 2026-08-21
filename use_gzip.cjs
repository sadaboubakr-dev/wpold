const fs = require('fs');
const file = 'server.ts';
let content = fs.readFileSync(file, 'utf8');
if (!content.includes('import compression')) {
  content = "import compression from 'compression';\n" + content;
}
if (!content.includes('app.use(compression())')) {
  content = content.replace('const app = express();\n', 'const app = express();\napp.use(compression());\n');
}
fs.writeFileSync(file, content);
console.log('Gzip applied');
