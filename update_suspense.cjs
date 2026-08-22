const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const oldSuspense = `<Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 8 }}>
                  <CircularProgress size={36} sx={{ color: "var(--color-primary)", mb: 2 }} />
                  <Typography variant="body2" sx={{ color: theme === 'dark' ? '#9ca3af' : '#6b7280', fontWeight: 500 }}>
                    {t('common.loading', 'Chargement du module...')}
                  </Typography>
                </Box>`;

const newSuspense = `<Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 8 }}>
                  <Box sx={{ width: '150px' }}>
                    <LinearProgress sx={{ borderRadius: 2, height: 4, bgcolor: 'divider', '& .MuiLinearProgress-bar': { borderRadius: 2 } }} />
                  </Box>
                </Box>`;

content = content.replace(oldSuspense, newSuspense);
fs.writeFileSync('src/App.tsx', content);
console.log('App.tsx suspense updated');
