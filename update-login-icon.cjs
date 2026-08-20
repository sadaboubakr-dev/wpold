const fs = require('fs');

let file = 'src/pages/auth/Login.tsx';
let content = fs.readFileSync(file, 'utf8');

// Replace login icon
content = content.replace(
  /<Building2 className="h-9 w-9 text-white drop-shadow-md" \/>/g,
  '<img src="/Code_Generated_Image.png" alt="Logo" className="w-12 h-12 object-contain drop-shadow-md" />'
);

fs.writeFileSync(file, content);
console.log('Login.tsx updated');
