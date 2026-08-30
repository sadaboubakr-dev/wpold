const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// 1. Add supportTickets?: SupportTicket[] to MultiCompanyDB interface
code = code.replace(
  '  auditLogs?: AuditLog[];',
  '  auditLogs?: AuditLog[];\n  supportTickets?: any[]; // Allow SupportTicket[] here'
);

// 2. Initialize it in createDefaultState
code = code.replace(
  'activeCompanyId: \'default\',',
  'activeCompanyId: \'default\',\n    supportTickets: [],'
);

// 3. Initialize it in initializeDBFromPostgres
code = code.replace(
  'auditLogs: []\n    };',
  'auditLogs: [],\n      supportTickets: []\n    };'
);

// 4. Initialize it in initializeDBFromSupabaseClient
code = code.replace(
  'auditLogs: []\n    };\n\n    state.users =',
  'auditLogs: [],\n      supportTickets: []\n    };\n\n    state.users ='
);

fs.writeFileSync('server.ts', code);
console.log('Database type patched in server.ts');
