const fs = require('fs');
let code = fs.readFileSync('src/components/SupportTicketsDialog.tsx', 'utf8');

code = code.replace(
  'sx={{ fontWeight: \'bold\' }} noWrap sx={{ maxWidth: \'70%\' }}',
  'noWrap sx={{ fontWeight: \'bold\', maxWidth: \'70%\' }}'
);

fs.writeFileSync('src/components/SupportTicketsDialog.tsx', code);
