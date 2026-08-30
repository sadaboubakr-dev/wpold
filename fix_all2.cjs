const fs = require('fs');

// Fix App.tsx
let appCode = fs.readFileSync('src/App.tsx', 'utf8');
appCode = appCode.replace(/<Button /g, '<MuiButton ');
appCode = appCode.replace(/<\/Button>/g, '</MuiButton>');
appCode = appCode.replace(
  'Menu as MenuIcon,',
  'Menu as MenuIcon,\n  HelpOutline as HelpIcon,'
);
fs.writeFileSync('src/App.tsx', appCode);

// Fix SuperAdminSaaS.tsx
let adminCode = fs.readFileSync('src/components/SuperAdminSaaS.tsx', 'utf8');
if (!adminCode.includes('useEffect,')) {
  adminCode = adminCode.replace(
    'useState',
    'useState, useEffect'
  );
}
fs.writeFileSync('src/components/SuperAdminSaaS.tsx', adminCode);

// Fix SupportTicketsDialog.tsx
let supportCode = fs.readFileSync('src/components/SupportTicketsDialog.tsx', 'utf8');
if (!supportCode.includes('ListItemButton')) {
  supportCode = supportCode.replace(
    'ListItem, Divider',
    'ListItem, ListItemButton, Divider'
  );
}
fs.writeFileSync('src/components/SupportTicketsDialog.tsx', supportCode);

console.log('Fixed all remaining issues');
