const fs = require('fs');
let str = fs.readFileSync('src/contexts/AuthContext.tsx', 'utf8');

str = str.replace(
  `            email: 'demo@accounting.local',
            passwordHash: '',
            role: resolveRole(session?.user?.email || sbUser?.email || ''),`,
  `            email: 'demo@accounting.local',
            passwordHash: '',
            role: 'ADMIN',`
);

str = str.replace(
  `            const authenticatedUser: User = {
              id: sbUser.id,
              name: sbUser.email?.split('@')[0] || 'Utilisateur',
              email: sbUser.email || '',
              passwordHash: '',
              role: resolveRole(session?.user?.email || sbUser?.email || ''),`,
  `            const authenticatedUser: User = {
              id: sbUser.id,
              name: sbUser.email?.split('@')[0] || 'Utilisateur',
              email: sbUser.email || '',
              passwordHash: '',
              role: resolveRole(sbUser.email || ''),`
);

str = str.replace(
  `            setUser({
              id: session.user.id,
              name: session.user.email?.split('@')[0] || 'Utilisateur',
              email: session.user.email || '',
              passwordHash: '',
              role: resolveRole(session?.user?.email || sbUser?.email || ''),`,
  `            setUser({
              id: session.user.id,
              name: session.user.email?.split('@')[0] || 'Utilisateur',
              email: session.user.email || '',
              passwordHash: '',
              role: resolveRole(session.user.email || ''),`
);

fs.writeFileSync('src/contexts/AuthContext.tsx', str);
console.log('Fixed reference errors in AuthContext');
