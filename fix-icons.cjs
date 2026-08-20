const fs = require('fs');

let fileApp = 'src/App.tsx';
let contentApp = fs.readFileSync(fileApp, 'utf8');
contentApp = contentApp.replace(
  /<img src="\/Code_Generated_Image\.png" alt="Logo" className="w-6 h-6 object-contain drop-shadow-sm" \/>/g,
  '<Building2 className="w-5 h-5 text-white drop-shadow-sm" />'
);
contentApp = contentApp.replace(
  /<img src="\/Code_Generated_Image\.png" alt="Logo" className="w-5 h-5 object-contain drop-shadow-sm" \/>/g,
  '<Building2 className="w-4 h-4 text-white drop-shadow-sm" />'
);
fs.writeFileSync(fileApp, contentApp);

let fileLogin = 'src/pages/auth/Login.tsx';
let contentLogin = fs.readFileSync(fileLogin, 'utf8');
contentLogin = contentLogin.replace(
  /<img src="\/Code_Generated_Image\.png" alt="Logo" className="w-12 h-12 object-contain drop-shadow-md" \/>/g,
  '<Building2 className="h-9 w-9 text-white drop-shadow-md" />'
);
fs.writeFileSync(fileLogin, contentLogin);

let fileHtml = 'index.html';
let contentHtml = fs.readFileSync(fileHtml, 'utf8');
contentHtml = contentHtml.replace(
  /<link rel="icon" href="\/Code_Generated_Image\.png" \/>\n    <link rel="apple-touch-icon" href="\/Code_Generated_Image\.png" \/>/g,
  '<link rel="apple-touch-icon" href="/icon.svg" />\n    <link rel="icon" href="/icon.svg" />'
);
fs.writeFileSync(fileHtml, contentHtml);

console.log('Icons fixed');
