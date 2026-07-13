const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

// Fix isActive logic
content = content.replace(
  "const isActive = activeTab === item.id;",
  "const isActive = activeTab === item.id || (item.id === 'SETTINGS' && activeTab === 'AUDIT');"
);

// Add General Submenu and fix Audit submenu
const oldCollapse = `<Collapse in={settingsOpen} timeout="auto" unmountOnExit>
                    <List component="div" disablePadding>
                      <ListItemButton 
                        sx={{ 
                          pl: 6, 
                          py: 1, 
                          borderRadius: 3,
                          mt: 0.5,
                          bgcolor: activeTab === 'AUDIT' ? 'primary.main' : 'transparent',
                          color: activeTab === 'AUDIT' ? 'primary.contrastText' : 'text.secondary',
                          '&:hover': {
                            bgcolor: activeTab === 'AUDIT' ? 'primary.dark' : 'action.hover',
                            color: activeTab === 'AUDIT' ? 'primary.contrastText' : 'text.primary',
                          }
                        }}
                        onClick={() => {
                          setActiveTab('AUDIT');
                          if (isMobile) setIsMobileMenuOpen(false);
                        }}
                      >
                        <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
                          <HistoryIcon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText primary={<Typography sx={{ fontSize: '0.8rem', fontWeight: activeTab === 'AUDIT' ? 700 : 500 }}>Journal d'Audit</Typography>} />
                      </ListItemButton>
                    </List>
                  </Collapse>`;

const newCollapse = `<Collapse in={settingsOpen} timeout="auto" unmountOnExit>
                    <List component="div" disablePadding>
                      <ListItemButton 
                        sx={{ 
                          pl: 6, 
                          py: 1, 
                          borderRadius: 3,
                          mt: 0.5,
                          bgcolor: activeTab === 'SETTINGS' ? 'primary.main' : 'transparent',
                          color: activeTab === 'SETTINGS' ? 'primary.contrastText' : 'text.secondary',
                          '&:hover': {
                            bgcolor: activeTab === 'SETTINGS' ? 'primary.dark' : 'action.hover',
                            color: activeTab === 'SETTINGS' ? 'primary.contrastText' : 'text.primary',
                          }
                        }}
                        onClick={() => {
                          setActiveTab('SETTINGS');
                          if (isMobile) setIsMobileMenuOpen(false);
                        }}
                      >
                        <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
                          <SettingsIcon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText primary={<Typography sx={{ fontSize: '0.8rem', fontWeight: activeTab === 'SETTINGS' ? 700 : 500 }}>Général</Typography>} />
                      </ListItemButton>
                      <ListItemButton 
                        sx={{ 
                          pl: 6, 
                          py: 1, 
                          borderRadius: 3,
                          mt: 0.5,
                          bgcolor: activeTab === 'AUDIT' ? 'primary.main' : 'transparent',
                          color: activeTab === 'AUDIT' ? 'primary.contrastText' : 'text.secondary',
                          '&:hover': {
                            bgcolor: activeTab === 'AUDIT' ? 'primary.dark' : 'action.hover',
                            color: activeTab === 'AUDIT' ? 'primary.contrastText' : 'text.primary',
                          }
                        }}
                        onClick={() => {
                          setActiveTab('AUDIT');
                          if (isMobile) setIsMobileMenuOpen(false);
                        }}
                      >
                        <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
                          <HistoryIcon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText primary={<Typography sx={{ fontSize: '0.8rem', fontWeight: activeTab === 'AUDIT' ? 700 : 500 }}>Journal d'Audit</Typography>} />
                      </ListItemButton>
                    </List>
                  </Collapse>`;

content = content.replace(oldCollapse, newCollapse);

fs.writeFileSync('src/App.tsx', content, 'utf-8');
console.log('Patched');
