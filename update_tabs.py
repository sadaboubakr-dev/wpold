import re

with open('src/components/SuperAdminSaaS.tsx', 'r') as f:
    text = f.read()

old_code = """      <Paper
        elevation={0}
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 3,
          mb: 3,
          p: 0.5,
          bgcolor: 'background.paper',
          width: { xs: '100%', sm: 'fit-content' }
        }}
      >
        <Tabs
          value={tabIndex}
          onChange={(_, val) => setTabIndex(val)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          textColor="primary"
          indicatorColor="primary"
          sx={{
            minHeight: 44,
            width: '100%',
            '& .MuiTabs-flexContainer': {
              width: '100%',
              display: 'flex'
            },
            '& .MuiTab-root': {
              minHeight: 44,
              flex: { xs: 1, sm: 'initial' },
              py: 1,
              px: { xs: 1.5, sm: 2.5 },
              borderRadius: 2,
              fontWeight: 700,
              textTransform: 'none',
              fontSize: { xs: '0.8rem', sm: '0.875rem' },
              transition: 'all 0.2s',
              '&.Mui-selected': {
                bgcolor: 'primary.main',
                color: '#ffffff !important'
              }
            },
            '& .MuiTabs-indicator': {
              display: 'none'
            }
          }}
        >
          <Tab icon={<CreditCardIcon fontSize="small" />} iconPosition="start" label="1. Forfaits & Tarifs" />
          <Tab icon={<BusinessIcon fontSize="small" />} iconPosition="start" label={`2. Dossiers & Clients (${usersList.length})`} />
          <Tab icon={<TrendingUpIcon fontSize="small" />} iconPosition="start" label="3. Métriques & Revenus" />
          <Tab icon={<SettingsIcon fontSize="small" />} iconPosition="start" label="4. Paramètres Plateforme" />
          <Tab 
            icon={<HelpIcon fontSize="small" />} 
            iconPosition="start" 
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <span>5. Support & Tickets</span>
                {tickets.length > 0 && (
                  <Chip 
                    label={tickets.filter(t => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length || tickets.length} 
                    size="small" 
                    color={tickets.some(t => t.status === 'OPEN') ? 'error' : 'default'} 
                    sx={{ height: 20, fontSize: '0.7rem', fontWeight: 800 }}
                  />
                )}
              </Box>
            } 
          />
          <Tab icon={<CloudIcon fontSize="small" />} iconPosition="start" label="6. Service Cloudflare & Edge" />
        </Tabs>
      </Paper>"""

new_code = """      <Paper
        elevation={0}
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: '32px',
          mb: 4,
          p: 0.75,
          bgcolor: 'background.paper',
          width: { xs: '100%', sm: 'fit-content' },
          maxWidth: '100%',
          boxShadow: '0 2px 12px rgba(0,0,0,0.03)'
        }}
      >
        <Tabs
          value={tabIndex}
          onChange={(_, val) => setTabIndex(val)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          textColor="primary"
          indicatorColor="primary"
          sx={{
            minHeight: 44,
            width: '100%',
            '& .MuiTabs-flexContainer': {
              width: '100%',
              display: 'flex',
              gap: 0.5
            },
            '& .MuiTab-root': {
              minHeight: 44,
              flex: { xs: 1, sm: 'initial' },
              py: 1,
              px: { xs: 2, sm: 2.5 },
              borderRadius: '24px',
              fontWeight: 600,
              textTransform: 'none',
              fontSize: { xs: '0.85rem', sm: '0.9rem' },
              color: 'text.secondary',
              transition: 'all 0.2s ease-in-out',
              '&:hover': {
                bgcolor: 'action.hover',
                color: 'text.primary'
              },
              '&.Mui-selected': {
                bgcolor: 'primary.main',
                color: '#ffffff !important',
                fontWeight: 700,
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
              }
            },
            '& .MuiTabs-indicator': {
              display: 'none'
            }
          }}
        >
          <Tab icon={<CreditCardIcon fontSize="small" />} iconPosition="start" label="Forfaits & Tarifs" />
          <Tab 
            icon={<BusinessIcon fontSize="small" />} 
            iconPosition="start" 
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <span>Dossiers & Clients</span>
                <Chip 
                  label={usersList.length} 
                  size="small" 
                  sx={{ 
                    height: 20, 
                    minWidth: 20, 
                    fontSize: '0.7rem', 
                    fontWeight: 800,
                    bgcolor: tabIndex === 1 ? 'rgba(255,255,255,0.2)' : 'action.selected',
                    color: tabIndex === 1 ? 'white' : 'text.primary'
                  }}
                />
              </Box>
            } 
          />
          <Tab icon={<TrendingUpIcon fontSize="small" />} iconPosition="start" label="Métriques & Revenus" />
          <Tab icon={<SettingsIcon fontSize="small" />} iconPosition="start" label="Paramètres" />
          <Tab 
            icon={<HelpIcon fontSize="small" />} 
            iconPosition="start" 
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <span>Support & Tickets</span>
                {tickets.length > 0 && (
                  <Chip 
                    label={tickets.filter(t => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length || tickets.length} 
                    size="small" 
                    color={tickets.some(t => t.status === 'OPEN') ? 'error' : 'default'} 
                    sx={{ height: 20, fontSize: '0.7rem', fontWeight: 800 }}
                  />
                )}
              </Box>
            } 
          />
          <Tab icon={<CloudIcon fontSize="small" />} iconPosition="start" label="Cloudflare & Edge" />
        </Tabs>
      </Paper>"""

if old_code in text:
    text = text.replace(old_code, new_code)
    with open('src/components/SuperAdminSaaS.tsx', 'w') as f:
        f.write(text)
    print("SUCCESS")
else:
    print("NOT FOUND")
    
