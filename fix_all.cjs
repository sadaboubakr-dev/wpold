const fs = require('fs');

// Fix SupportTicketsDialog
let supportCode = fs.readFileSync('src/components/SupportTicketsDialog.tsx', 'utf8');
supportCode = supportCode.replace('PaperProps={{ sx: { borderRadius: 3 } }}', 'sx={{ \'& .MuiDialog-paper\': { borderRadius: 3 } }}');
supportCode = supportCode.replace(/fontWeight="bold"/g, 'sx={{ fontWeight: \'bold\' }}');
supportCode = supportCode.replace(/<ListItemButton \n                    key={ticket\.id}\n                    button/g, '<ListItemButton \n                    key={ticket.id}\n');
supportCode = supportCode.replace(/HelpOutline as HelpIcon/g, 'HelpOutlined as HelpIcon');
fs.writeFileSync('src/components/SupportTicketsDialog.tsx', supportCode);

// Fix SuperAdminSaaS
let adminCode = fs.readFileSync('src/components/SuperAdminSaaS.tsx', 'utf8');
adminCode = adminCode.replace(/fontWeight="bold"/g, 'sx={{ fontWeight: \'bold\' }}');
adminCode = adminCode.replace(/<ListItem \n                    button /g, '<ListItemButton \n');
adminCode = adminCode.replace(/<\/ListItem>/g, '</ListItemButton>');
fs.writeFileSync('src/components/SuperAdminSaaS.tsx', adminCode);

console.log('Fixed typings');
