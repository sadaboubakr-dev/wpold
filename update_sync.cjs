const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Remove the sync button from the desktop topbar
const desktopSyncTarget = `                <IconButton 
                  onClick={() => syncDB(false)} 
                  size="small" 
                  sx={{ 
                    border: 1, 
                    borderColor: 'divider', 
                    borderRadius: 1.5, 
                    bgcolor: 'background.paper',
                    color: syncStatus === 'synced' ? 'success.main' : 'text.secondary',
                    animation: syncStatus === 'syncing' ? 'spin 1.5s linear infinite' : 'none',
                    '@keyframes spin': {
                      '0%': { transform: 'rotate(0deg)' },
                      '100%': { transform: 'rotate(360deg)' }
                    },
                    '&:hover': { bgcolor: 'action.hover' }
                  }}
                  title="Synchroniser"
                >
                  <SyncIcon fontSize="small" />
                </IconButton>
`;

if (content.includes(desktopSyncTarget)) {
  content = content.replace(desktopSyncTarget, '');
  console.log('Removed from desktop topbar.');
} else {
  console.log('Desktop sync target not found.');
}

// 2. Add it to the sidebar
const sidebarBadgeTarget = `        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 1.25, 
          mb: 1.5,
          p: 1.25,
          borderRadius: 2.5,
          bgcolor: theme === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(255, 255, 255, 0.7)',
          border: 1,
          borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(226, 232, 240, 0.8)',
          backdropFilter: 'blur(8px)',
          boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.1)'
        }}>
          <Box 
            sx={{ 
              width: 8, 
              height: 8, 
              borderRadius: '50%', 
              bgcolor: syncStatus === 'synced' ? '#10b981' : syncStatus === 'syncing' ? '#3b82f6' : '#ef4444',
              boxShadow: syncStatus === 'synced' ? '0 0 8px #10b981' : syncStatus === 'syncing' ? '0 0 8px #3b82f6' : '0 0 8px #ef4444',
              animation: syncStatus === 'syncing' ? 'pulse 1.5s infinite' : 'none',
              '@keyframes pulse': {
                '0%': { opacity: 0.4 },
                '50%': { opacity: 1 },
                '100%': { opacity: 0.4 },
              }
            }} 
          />
          <Typography variant="caption" sx={{ fontWeight: 700, color: syncStatus === 'error' ? 'error.main' : 'text.secondary', fontSize: '11px' }}>
            {syncStatus === 'synced' 
              ? \`\${t('app.synced')} (\${lastSyncedAt})\` 
              : syncStatus === 'syncing' 
                ? t('app.syncing') 
                : t('app.sync_error')}
          </Typography>
        </Box>`;

const sidebarBadgeReplace = `        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          mb: 1.5,
          p: 1.25,
          borderRadius: 2.5,
          bgcolor: theme === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(255, 255, 255, 0.7)',
          border: 1,
          borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(226, 232, 240, 0.8)',
          backdropFilter: 'blur(8px)',
          boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.1)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <Box 
              sx={{ 
                width: 8, 
                height: 8, 
                borderRadius: '50%', 
                bgcolor: syncStatus === 'synced' ? '#10b981' : syncStatus === 'syncing' ? '#3b82f6' : '#ef4444',
                boxShadow: syncStatus === 'synced' ? '0 0 8px #10b981' : syncStatus === 'syncing' ? '0 0 8px #3b82f6' : '0 0 8px #ef4444',
                animation: syncStatus === 'syncing' ? 'pulse 1.5s infinite' : 'none',
                '@keyframes pulse': {
                  '0%': { opacity: 0.4 },
                  '50%': { opacity: 1 },
                  '100%': { opacity: 0.4 },
                }
              }} 
            />
            <Typography variant="caption" sx={{ fontWeight: 700, color: syncStatus === 'error' ? 'error.main' : 'text.secondary', fontSize: '11px' }}>
              {syncStatus === 'synced' 
                ? \`\${t('app.synced')} (\${lastSyncedAt})\` 
                : syncStatus === 'syncing' 
                  ? t('app.syncing') 
                  : t('app.sync_error')}
            </Typography>
          </Box>
          <IconButton 
            onClick={() => syncDB(false)} 
            size="small" 
            sx={{ 
              color: syncStatus === 'synced' ? 'success.main' : 'text.secondary',
              animation: syncStatus === 'syncing' ? 'spin 1.5s linear infinite' : 'none',
              '@keyframes spin': {
                '0%': { transform: 'rotate(0deg)' },
                '100%': { transform: 'rotate(360deg)' }
              },
              '&:hover': { bgcolor: 'action.hover' }
            }}
            title="Synchroniser"
          >
            <SyncIcon fontSize="small" />
          </IconButton>
        </Box>`;

if (content.includes(sidebarBadgeTarget)) {
  content = content.replace(sidebarBadgeTarget, sidebarBadgeReplace);
  console.log('Sidebar badge updated.');
} else {
  console.log('Sidebar badge target not found.');
}

fs.writeFileSync('src/App.tsx', content);

