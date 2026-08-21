const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Sidebar Profile Section
const sidebarTarget = `{/* Profile Section */}
        <Box sx={{ 
          display: 'flex',`;
const sidebarReplace = `{/* Profile Section */}
        <Box 
          title={user?.email || ''}
          sx={{ 
          display: 'flex',`;

if (content.includes(sidebarTarget)) {
  content = content.replace(sidebarTarget, sidebarReplace);
  console.log('Sidebar tooltip added.');
} else {
  console.log('Sidebar target not found.');
}

// 2. Topbar Profile Section
const topbarTarget = `<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pl: 2, borderLeft: 1, borderColor: 'divider' }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'center' }}>`;
const topbarReplace = `<Box 
                  title={user?.email || ''}
                  sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pl: 2, borderLeft: 1, borderColor: 'divider' }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'center' }}>`;

if (content.includes(topbarTarget)) {
  content = content.replace(topbarTarget, topbarReplace);
  console.log('Topbar tooltip added.');
} else {
  console.log('Topbar target not found.');
}

fs.writeFileSync('src/App.tsx', content);
