const fs = require('fs');

let appStr = fs.readFileSync('src/App.tsx', 'utf8');

// Hide the company switcher button if they have 0 companies
appStr = appStr.replace(
    `{/* Global Company Switcher Dropdown Menu */}`,
    `{/* Global Company Switcher Dropdown Menu */}\n        {!(db?.noCompany) && (`
);

// We need to find the end of the Menu component
appStr = appStr.replace(
    `</Menu>`,
    `</Menu>\n        )}`
);

// Also hide the trigger button
appStr = appStr.replace(
    `          {/* Selected Company Trigger */}`,
    `          {/* Selected Company Trigger */}\n          {!(db?.noCompany) && (`
);

// The button ends with `</Button>` before `{/* Settings Trigger */}`
// So we replace:
appStr = appStr.replace(
    `</Button>\n          {/* Settings Trigger */}`,
    `</Button>\n          )} {/* End Selected Company Trigger */}\n          {/* Settings Trigger */}`
);

fs.writeFileSync('src/App.tsx', appStr);
console.log('App.tsx updated to hide switcher if no company');
