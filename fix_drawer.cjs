const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const targetStr = `{/* Drawer Footer with Glass Badge */}
      <Box sx={{ 
        p: 2.5, 
        borderTop: 1, 
        borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.07)' : 'rgba(226, 232, 240, 0.8)',
        background: theme === 'dark' ? 'rgba(255, 255, 255, 0.015)' : 'rgba(255, 255, 255, 0.4)'
      }}>`;

const insertStr = `
        {/* Profile Section */}
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 1.5, 
          mb: 2 
        }}>
          <Box sx={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #00964b 0%, #10b981 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontWeight: 'bold',
            fontSize: '14px',
            boxShadow: '0 2px 10px rgba(0, 150, 75, 0.3)',
            flexShrink: 0
          }}>
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </Box>
          <Box sx={{ overflow: 'hidden' }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', lineHeight: 1.2 }}>
              {lang === 'fr' ? 'Bonjour,' : 'مرحباً،'}
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.name || 'Utilisateur'}
            </Typography>
          </Box>
        </Box>
`;

if (content.includes(targetStr)) {
  content = content.replace(targetStr, targetStr + insertStr);
  fs.writeFileSync('src/App.tsx', content);
  console.log('Profile section added!');
} else {
  console.log('Target string not found');
}
