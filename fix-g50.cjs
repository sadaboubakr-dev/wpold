const fs = require('fs');
let file = 'src/components/G50.tsx';
let content = fs.readFileSync(file, 'utf8');

// Replace text-emerald-400 with text-black in G50 if it's next to bg-white text-black
content = content.replace(/className="([^"]*)text-black([^"]*)text-emerald-400([^"]*)"/g, 'className="$1text-black$2$3"');
content = content.replace(/className="([^"]*)text-emerald-400([^"]*)text-black([^"]*)"/g, 'className="$1text-black$2$3"');

fs.writeFileSync(file, content);
