const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const regex = /<ListItem key=\{item\.id\} disablePadding>([\s\S]*?)<\/ListItem>/;

const replacement = `
              <React.Fragment key={item.id}>
                <ListItem disablePadding>
                  <ListItemButton
                    onClick={() => {
                      if (item.hasSub) {
                        setSettingsOpen(!settingsOpen);
                      } else {
                        setActiveTab(item.id);
                        if (isMobile) setIsMobileMenuOpen(false);
                      }
                    }}
                    sx={{
                      borderRadius: 3,
                      py: 1.25,
                      px: 2,
                      bgcolor: isActive ? 'primary.main' : 'transparent',
                      color: isActive ? 'primary.contrastText' : 'text.secondary',
                      fontWeight: isActive ? 700 : 500,
                      transition: 'all 0.2s',
                      '&:hover': {
                        bgcolor: isActive ? 'primary.dark' : 'action.hover',
                        color: isActive ? 'primary.contrastText' : 'text.primary',
                      },
                      boxShadow: isActive ? '0 4px 12px rgba(0, 111, 238, 0.2)' : 'none',
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
                      <Icon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText 
                      primary={
                        <Typography sx={{ 
                          fontSize: '0.825rem', 
                          fontWeight: isActive ? 700 : 600,
                          letterSpacing: '0.01em'
                        }}>
                          {item.label}
                        </Typography>
                      } 
                    />
                    {item.hasSub && (settingsOpen ? <ExpandLess /> : <ExpandMore />)}
                  </ListItemButton>
                </ListItem>
                {item.hasSub && (
                  <Collapse in={settingsOpen} timeout="auto" unmountOnExit>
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
                        <ListItemText primary="Journal d'Audit" primaryTypographyProps={{ fontSize: '0.8rem', fontWeight: activeTab === 'AUDIT' ? 700 : 500 }} />
                      </ListItemButton>
                    </List>
                  </Collapse>
                )}
              </React.Fragment>
`;

content = content.replace(regex, replacement.trim());

fs.writeFileSync('src/App.tsx', content, 'utf-8');
console.log('Patched render menu');
