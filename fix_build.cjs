const fs = require('fs');

// Fix App.tsx
let appCode = fs.readFileSync('src/App.tsx', 'utf8');
appCode = appCode.replace('HelpOutline as HelpIcon', 'HelpOutlined as HelpIcon');
fs.writeFileSync('src/App.tsx', appCode);

// Fix SupportTicketsDialog
let supportCode = fs.readFileSync('src/components/SupportTicketsDialog.tsx', 'utf8');
supportCode = supportCode.replace('ListItem, Divider', 'ListItem, ListItemButton, Divider');
fs.writeFileSync('src/components/SupportTicketsDialog.tsx', supportCode);

console.log('Fixed build issues');
