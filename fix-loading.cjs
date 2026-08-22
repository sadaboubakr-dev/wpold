const fs = require('fs');

let loadingScreen = fs.readFileSync('src/components/LoadingScreen.tsx', 'utf8');
loadingScreen = loadingScreen.replace('bg-zinc-50 dark:bg-zinc-950', 'bg-white');
loadingScreen = loadingScreen.replace('bg-zinc-200 dark:bg-zinc-800', 'bg-zinc-100');
loadingScreen = loadingScreen.replace('bg-primary-600 dark:bg-primary-500', 'bg-primary');
fs.writeFileSync('src/components/LoadingScreen.tsx', loadingScreen);

let appTsx = fs.readFileSync('src/App.tsx', 'utf8');
appTsx = appTsx.replace("bgcolor: 'background.default'", "bgcolor: '#ffffff'");
fs.writeFileSync('src/App.tsx', appTsx);

console.log('Fixed');
