const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Add Support button to desktop header before user profile
const desktopProfileTarget = `{/* User Profile & Sync Button */}\n              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>`;
const desktopProfileReplacement = `{/* User Profile & Sync Button */}\n              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>\n                <MuiButton\n                  variant="outlined"\n                  size="small"\n                  startIcon={<HelpIcon sx={{ fontSize: 16 }} />}\n                  onClick={() => setSupportOpen(true)}\n                  sx={{\n                    borderRadius: 2,\n                    textTransform: 'none',\n                    fontWeight: 700,\n                    fontSize: '12px',\n                    borderColor: 'divider',\n                    color: 'text.secondary',\n                    px: 1.5,\n                    py: 0.5,\n                    '&:hover': {\n                      borderColor: 'primary.main',\n                      color: 'primary.main',\n                      bgcolor: 'action.hover'\n                    }\n                  }}\n                >\n                  {lang === 'fr' ? 'Support' : 'المساعدة'}\n                </MuiButton>`;

if (code.includes(desktopProfileTarget)) {
  code = code.replace(desktopProfileTarget, desktopProfileReplacement);
}

// Add Support icon to mobile top AppBar before Logout
const mobileAppbarTarget = `<InstallPWA />\n                \n                <IconButton onClick={() => setIsLogoutDialogOpen(true)}`;
const mobileAppbarReplacement = `<InstallPWA />\n                <IconButton \n                  onClick={() => setSupportOpen(true)} \n                  color="inherit" \n                  size="small" \n                  sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}\n                  title={lang === 'fr' ? 'Support & Assistance' : 'الدعم الفني'}\n                >\n                  <HelpIcon fontSize="small" />\n                </IconButton>\n                <IconButton onClick={() => setIsLogoutDialogOpen(true)}`;

if (code.includes(mobileAppbarTarget)) {
  code = code.replace(mobileAppbarTarget, mobileAppbarReplacement);
}

fs.writeFileSync('src/App.tsx', code);
console.log('Added topbar support buttons');
