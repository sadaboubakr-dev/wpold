const fs = require('fs');

let file = 'src/App.tsx';
let content = fs.readFileSync(file, 'utf8');

// Replace top bar icon
content = content.replace(
  /<Building2 className="w-5 h-5 text-white drop-shadow-sm" \/>/g,
  '<img src="/Code_Generated_Image.png" alt="Logo" className="w-6 h-6 object-contain drop-shadow-sm" />'
);

// Replace mobile top bar icon
content = content.replace(
  /<Building2 className="w-4 h-4 text-white drop-shadow-sm" \/>/g,
  '<img src="/Code_Generated_Image.png" alt="Logo" className="w-5 h-5 object-contain drop-shadow-sm" />'
);

fs.writeFileSync(file, content);
console.log('App.tsx updated');
