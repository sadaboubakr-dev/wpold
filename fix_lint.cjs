const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const target = `<ListItemText primary="Journal d'Audit" primaryTypographyProps={{ fontSize: '0.8rem', fontWeight: activeTab === 'AUDIT' ? 700 : 500 }} />`;
const replacement = `<ListItemText primary={<Typography sx={{ fontSize: '0.8rem', fontWeight: activeTab === 'AUDIT' ? 700 : 500 }}>Journal d'Audit</Typography>} />`;

content = content.replace(target, replacement);

fs.writeFileSync('src/App.tsx', content, 'utf-8');
console.log('Fixed');
