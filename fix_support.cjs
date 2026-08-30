const fs = require('fs');
let code = fs.readFileSync('src/components/SupportTicketsDialog.tsx', 'utf8');

code = code.replace(
  'fontWeight="bold"',
  'sx={{ fontWeight: \'bold\' }}'
);

code = code.replace(
  'fontWeight="bold"',
  'sx={{ fontWeight: \'bold\' }}'
);

code = code.replace(
  'fontWeight="bold"',
  'sx={{ fontWeight: \'bold\' }}'
);
// replace globally
code = code.replace(/fontWeight="bold"/g, 'sx={{ fontWeight: \'bold\' }}');

// Fix ListItem button => ListItemButton
code = code.replace(
  '<ListItem \n                    key={ticket.id}\n                    button',
  '<ListItemButton \n                    key={ticket.id}\n'
);
code = code.replace(
  '</ListItem>',
  '</ListItemButton>'
);

fs.writeFileSync('src/components/SupportTicketsDialog.tsx', code);
