const fs = require('fs');
let content = fs.readFileSync('src/main.tsx', 'utf8');

const importStatement = `import { LoadingScreen } from './components/LoadingScreen';\n`;
if (!content.includes('LoadingScreen')) {
  content = content.replace(`import { Login } from './pages/auth/Login';`, `import { Login } from './pages/auth/Login';\n${importStatement}`);
}

const oldAppLoading = `<div className="min-h-screen flex flex-col items-center justify-center bg-zinc-950 text-zinc-300">
        <div className="w-10 h-10 border-3 border-primary-500 border-t-transparent rounded-full animate-spin mb-4" />
        <span className="text-sm font-medium">Chargement de l'application...</span>
      </div>`;

content = content.replace(oldAppLoading, `<LoadingScreen />`);

const oldDashboardLoading = `<div className="min-h-screen flex flex-col items-center justify-center bg-zinc-950 text-zinc-300">
          <div className="w-10 h-10 border-3 border-primary-500 border-t-transparent rounded-full animate-spin mb-4" />
          <span className="text-sm font-medium">Chargement du tableau de bord...</span>
        </div>`;

content = content.replace(oldDashboardLoading, `<LoadingScreen />`);

fs.writeFileSync('src/main.tsx', content);
console.log('main.tsx updated');
