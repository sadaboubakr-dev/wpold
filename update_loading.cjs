const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const oldLoading = `<Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', bgcolor: 'background.default', p: 3 }}>
            <CircularProgress size={40} sx={{ mb: 2 }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
              {t('app.loading')}
            </Typography>
          </Box>`;

const newLoading = `<Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', bgcolor: 'background.default', p: 3 }}>
            <Box className="animate-pulse" sx={{ mb: 4, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <img src="/logo.svg" alt="Logo" style={{ width: '80px', height: '80px', objectFit: 'contain' }} />
            </Box>
            <Box sx={{ width: '200px' }}>
              <LinearProgress sx={{ borderRadius: 2, height: 6, bgcolor: 'divider', '& .MuiLinearProgress-bar': { borderRadius: 2 } }} />
            </Box>
          </Box>`;

content = content.replace(oldLoading, newLoading);
fs.writeFileSync('src/App.tsx', content);
console.log('App loading replaced');
