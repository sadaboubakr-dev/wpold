const fs = require('fs');
let code = fs.readFileSync('src/components/SuperAdminSaaS.tsx', 'utf8');

// Fix the broken ListItem tag
code = code.replace('<ListItem, ListItemButton', '<ListItem');

// Add List, ListItem, ListItemButton to imports if they are missing
if (!code.includes('ListItem,') && !code.includes('List,')) {
   code = code.replace(
     '} from \'@mui/material\';',
     '  List,\n  ListItem,\n  ListItemButton,\n} from \'@mui/material\';'
   );
}

fs.writeFileSync('src/components/SuperAdminSaaS.tsx', code);
console.log('Fixed broken ListItem and added imports');
