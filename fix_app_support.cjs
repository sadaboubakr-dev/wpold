const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Add SupportTicketsDialog import
if (!code.includes("import SupportTicketsDialog")) {
  code = code.replace(
    "import { MarketingLanding } from './components/MarketingLanding';",
    "import SupportTicketsDialog from './components/SupportTicketsDialog';\nimport { MarketingLanding } from './components/MarketingLanding';"
  );
}

// 2. Render SupportTicketsDialog at the bottom
const dialogInsertPoint = "</Dialog>\n\n    </ThemeProvider>";
const dialogAltInsertPoint = "</Dialog>\n    </ThemeProvider>";

const supportDialogJSX = `\n      {/* Support Tickets Dialog */}\n      <SupportTicketsDialog\n        open={supportOpen}\n        onClose={() => setSupportOpen(false)}\n        token={token}\n      />\n`;

if (code.includes(dialogInsertPoint)) {
  code = code.replace(dialogInsertPoint, `</Dialog>${supportDialogJSX}\n    </ThemeProvider>`);
} else if (code.includes(dialogAltInsertPoint)) {
  code = code.replace(dialogAltInsertPoint, `</Dialog>${supportDialogJSX}\n    </ThemeProvider>`);
} else {
  code = code.replace("</ThemeProvider>", `${supportDialogJSX}\n    </ThemeProvider>`);
}

// 3. Make mobile sidebar support button close mobile menu
code = code.replace(
  `onClick={() => setSupportOpen(true)}\n             sx={{\n                borderRadius: 2,\n                textTransform: 'none',\n                fontWeight: 'bold',\n               justifyContent: 'flex-start',\n               px: 2\n             }}`,
  `onClick={() => {\n               setSupportOpen(true);\n               setIsMobileMenuOpen(false);\n             }}\n             sx={{\n                borderRadius: 2,\n                textTransform: 'none',\n                fontWeight: 'bold',\n               justifyContent: 'flex-start',\n               px: 2\n             }}`
);

fs.writeFileSync('src/App.tsx', code);
console.log('App.tsx updated successfully');
