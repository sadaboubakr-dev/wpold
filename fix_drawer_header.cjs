const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const targetStr = `      {/* Drawer Header with Clean Glass Finish */}
      <Box sx={{ 
        p: { xs: 2, md: 2.5 }, 
        display: 'flex',`;

const replaceStr = `      {/* Drawer Header with Clean Glass Finish */}
      <Box sx={{ 
        p: 1.5, 
        display: 'flex',`;

if (content.includes(targetStr)) {
  content = content.replace(targetStr, replaceStr);
  fs.writeFileSync('src/App.tsx', content);
  console.log('Drawer header padding reduced.');
} else {
  console.log('Target string not found');
}
