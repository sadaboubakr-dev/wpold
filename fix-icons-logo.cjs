const fs = require('fs');

let fileApp = 'src/App.tsx';
let contentApp = fs.readFileSync(fileApp, 'utf8');
contentApp = contentApp.replace(
  /<Building2 className="w-5 h-5 text-white drop-shadow-sm" \/>/g,
  '<img src="/logo.png" alt="Logo" className="w-6 h-6 object-contain drop-shadow-sm" />'
);
contentApp = contentApp.replace(
  /<Building2 className="w-4 h-4 text-white drop-shadow-sm" \/>/g,
  '<img src="/logo.png" alt="Logo" className="w-5 h-5 object-contain drop-shadow-sm" />'
);
fs.writeFileSync(fileApp, contentApp);

let fileLogin = 'src/pages/auth/Login.tsx';
let contentLogin = fs.readFileSync(fileLogin, 'utf8');
contentLogin = contentLogin.replace(
  /<Building2 className="h-9 w-9 text-white drop-shadow-md" \/>/g,
  '<img src="/logo.png" alt="Logo" className="w-12 h-12 object-contain drop-shadow-md rounded-lg" />'
);
fs.writeFileSync(fileLogin, contentLogin);

console.log('App and Login updated for logo.png');
