const fs = require('fs');
let usersStr = fs.readFileSync('src/components/Users.tsx', 'utf8');

if (!usersStr.includes('RolesManager')) {
  // Imports
  usersStr = usersStr.replace(
    /import \{ User, UserRole \} from '\.\.\/types';/,
    `import { User, UserRole, CustomRole } from '../types';\nimport RolesManager from './RolesManager';`
  );

  // State for active tab and roles
  usersStr = usersStr.replace(
    /const \[isCreating, setIsCreating\] = useState\(false\);/,
    `const [isCreating, setIsCreating] = useState(false);\n  const [activeTab, setActiveTab] = useState<'users' | 'roles'>('users');\n  const [availableRoles, setAvailableRoles] = useState<CustomRole[]>([]);`
  );

  // Fetch available roles
  const fetchRolesCode = `
  useEffect(() => {
    fetchAvailableRoles();
  }, []);

  const fetchAvailableRoles = async () => {
    try {
      const res = await fetch('/api/roles', {
        headers: { 'Authorization': \`Bearer \${localStorage.getItem('token')}\` }
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.success) {
        setAvailableRoles(data.roles);
      }
    } catch (e) {
      console.error(e);
    }
  };
  `;
  usersStr = usersStr.replace(
    /useEffect\(\(\) => \{\n    fetchUsers\(\);\n  \}, \[\]\);/,
    `useEffect(() => {\n    fetchUsers();\n  }, []);\n` + fetchRolesCode
  );

  // Render tabs
  const tabsHtml = `
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-black dark:text-white flex items-center gap-2">
            <UsersIcon className="w-6 h-6 text-primary" />
            Gestion des Utilisateurs et Rôles
          </h1>
          <p className="text-gray-500 dark:text-zinc-400 mt-1">Créez et gérez les comptes et leurs permissions</p>
        </div>
      </div>
      
      <div className="flex space-x-1 bg-zinc-100 dark:bg-zinc-800/50 p-1 rounded-xl mb-8 w-max">
        <button
          onClick={() => setActiveTab('users')}
          className={\`px-4 py-2 text-sm font-bold rounded-lg transition-all \${
            activeTab === 'users'
              ? 'bg-white dark:bg-zinc-900 shadow text-primary'
              : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200'
          }\`}
        >
          Utilisateurs
        </button>
        <button
          onClick={() => setActiveTab('roles')}
          className={\`px-4 py-2 text-sm font-bold rounded-lg transition-all \${
            activeTab === 'roles'
              ? 'bg-white dark:bg-zinc-900 shadow text-primary'
              : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200'
          }\`}
        >
          Rôles & Permissions
        </button>
      </div>

      {activeTab === 'roles' ? (
        <RolesManager />
      ) : (
        <>
          <div className="flex justify-end mb-4">
            <button
              onClick={() => setIsCreating(!isCreating)}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-emerald-700 transition-colors shadow-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              {isCreating ? 'Annuler' : 'Nouvel Utilisateur'}
            </button>
          </div>
  `;
  
  usersStr = usersStr.replace(
    /<div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">[\s\S]*?<\/button>\s*<\/div>/,
    tabsHtml
  );

  // Replace select options with dynamic roles
  usersStr = usersStr.replace(
    /<select value=\{role\}(.*?)>[\s\S]*?<\/select>/,
    `<select value={role}$1>
      {availableRoles.map(r => (
        <option key={r.id} value={r.id}>{r.name}</option>
      ))}
    </select>`
  );

  usersStr = usersStr.replace(
    /<select\s+value=\{u\.role\}([\s\S]*?)>[\s\S]*?<\/select>/,
    `<select value={u.role}$1>
      {availableRoles.map(r => (
        <option key={r.id} value={r.id}>{r.name}</option>
      ))}
    </select>`
  );

  // We should remove the old static Matrix Legend to keep things clean or wrap it in activeTab check
  // Wait, I already added a conditional above `{activeTab === 'roles' ? <RolesManager /> : ( <> ... )}`
  // I need to close the `<>` at the very end.
  usersStr = usersStr.replace(
    /\{\/\* Custom Confirmation Modal \*\/\}/,
    `</>\n      )\n      }\n      {/* Custom Confirmation Modal */}`
  );
  
  // Also remove the old Matrix completely if it's there, as it was hardcoded.
  usersStr = usersStr.replace(
    /\{\/\* Role Matrix Legend \*\/\}[\s\S]*?<\/div>(\s*)<div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">/,
    `<div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">`
  );

  fs.writeFileSync('src/components/Users.tsx', usersStr);
  console.log('Fixed users.tsx');
}
