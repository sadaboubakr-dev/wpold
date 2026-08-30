const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Import SupportTicketsDialog
code = code.replace(
  'import { History as HistoryIcon,',
  'import SupportTicketsDialog from \'./components/SupportTicketsDialog\';\nimport { History as HistoryIcon, HelpOutline as HelpIcon,'
);

code = code.replace(
  'import { Menu as MenuIcon',
  'import { Menu as MenuIcon, HelpOutline as HelpIcon'
);

// 2. Add state for dialog
code = code.replace(
  'const [settingsOpen, setSettingsOpen] = useState(false);',
  'const [settingsOpen, setSettingsOpen] = useState(false);\n  const [supportOpen, setSupportOpen] = useState(false);'
);

// 3. Add button in Drawer footer (before Profile Section)
const supportButton = `
        {/* Support Tickets */}
        <Box sx={{ mb: 1.5, display: { xs: 'flex', md: 'none' }, borderBottom: 1, borderColor: 'divider', pb: 1.5 }}>
           <Button 
             fullWidth 
             variant="outlined" 
             startIcon={<HelpIcon />} 
             onClick={() => setSupportOpen(true)}
             sx={{ 
               borderRadius: 2, 
               textTransform: 'none', 
               fontWeight: 'bold',
               justifyContent: 'flex-start',
               px: 2
             }}
           >
             {lang === 'fr' ? 'Support & Aide' : 'الدعم والمساعدة'}
           </Button>
        </Box>
        <Box sx={{ mb: 1.5, display: { xs: 'none', md: 'flex' }, borderBottom: 1, borderColor: 'divider', pb: 1.5 }}>
           <Button 
             fullWidth 
             variant="outlined" 
             startIcon={<HelpIcon />} 
             onClick={() => setSupportOpen(true)}
             sx={{ 
               borderRadius: 2, 
               textTransform: 'none', 
               fontWeight: 'bold',
               justifyContent: 'flex-start',
               px: 2
             }}
           >
             {lang === 'fr' ? 'Support & Aide' : 'الدعم والمساعدة'}
           </Button>
        </Box>
`;
code = code.replace(
  '{/* Profile Section */}',
  supportButton + '\n        {/* Profile Section */}'
);

// 4. Add Dialog render at the bottom of App.tsx
code = code.replace(
  '{/* Shared Dialogs */}',
  '{/* Shared Dialogs */}\n      <SupportTicketsDialog open={supportOpen} onClose={() => setSupportOpen(false)} token={token} />'
);

fs.writeFileSync('src/App.tsx', code);
console.log('App.tsx patched to include Support UI');
