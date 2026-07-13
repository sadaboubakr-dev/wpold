const fs = require('fs');
let content = fs.readFileSync('src/components/Settings.tsx', 'utf-8');

content = content.replace(
  /      \)\}\n    <\/div>\n  \);\n\}/,
  `      )}
        </div>
      ) : (
        <AuditLogView />
      )}
    </div>
  );
}`
);

fs.writeFileSync('src/components/Settings.tsx', content, 'utf-8');
console.log('Fixed');
