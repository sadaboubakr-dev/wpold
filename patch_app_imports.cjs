const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

content = content.replace(
  "  DialogActions\n} from '@mui/material';",
  "  DialogActions,\n  Collapse\n} from '@mui/material';"
);

content = content.replace(
  "  Logout as LogoutIcon\n} from '@mui/icons-material';",
  "  Logout as LogoutIcon,\n  History as HistoryIcon,\n  ExpandLess,\n  ExpandMore\n} from '@mui/icons-material';"
);

fs.writeFileSync('src/App.tsx', content, 'utf-8');
console.log('Patched');
