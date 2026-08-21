const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const targetStr = `<Box 
          title={user?.email || ''}
          sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 1.5, 
          mb: 2 
        }}>`;
const replaceStr = `<Box 
          title={user?.email || ''}
          sx={{ 
          display: { xs: 'flex', md: 'none' }, 
          alignItems: 'center', 
          gap: 1.5, 
          mb: 2 
        }}>`;

if (content.includes(targetStr)) {
  content = content.replace(targetStr, replaceStr);
  fs.writeFileSync('src/App.tsx', content);
  console.log('Sidebar profile updated successfully!');
} else {
  console.log('Target string not found!');
}
