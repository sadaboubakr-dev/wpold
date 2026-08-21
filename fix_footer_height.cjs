const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const target1 = `      {/* Drawer Footer with Glass Badge */}
      <Box sx={{ 
        p: 2.5, 
        borderTop: 1, `;
const replace1 = `      {/* Drawer Footer with Glass Badge */}
      <Box sx={{ 
        p: 1.5, 
        borderTop: 1, `;

const target2 = `        <Box 
          title={user?.email || ''}
          sx={{ 
          display: { xs: 'flex', md: 'none' }, 
          alignItems: 'center', 
          gap: 1.5, 
          mb: 2 
        }}>`;
const replace2 = `        <Box 
          title={user?.email || ''}
          sx={{ 
          display: { xs: 'flex', md: 'none' }, 
          alignItems: 'center', 
          gap: 1.5, 
          mb: 1.5 
        }}>`;

const target3 = `        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          mb: 1.5,
          p: 1.25,`;
const replace3 = `        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          p: 1.25,`;

if (content.includes(target1) && content.includes(target2) && content.includes(target3)) {
  content = content.replace(target1, replace1);
  content = content.replace(target2, replace2);
  content = content.replace(target3, replace3);
  fs.writeFileSync('src/App.tsx', content);
  console.log('Footer height reduced successfully!');
} else {
  console.log('One or more targets not found!');
  if (!content.includes(target1)) console.log('target1 missing');
  if (!content.includes(target2)) console.log('target2 missing');
  if (!content.includes(target3)) console.log('target3 missing');
}
