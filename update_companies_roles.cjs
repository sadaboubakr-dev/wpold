const fs = require('fs');
let code = fs.readFileSync('src/components/Companies.tsx', 'utf8');

// Ensure only SUPER_ADMIN or ADMIN can see the attach button
code = code.replace(/if \(sampleCompany && \(currentUserRole === 'SUPER_ADMIN' \|\| currentUserRole === 'ADMIN' \|\| currentUserId === sampleCompany\.ownerId\)\) \{/, "if (sampleCompany && (currentUserRole === 'SUPER_ADMIN' || currentUserRole === 'ADMIN')) {");

fs.writeFileSync('src/components/Companies.tsx', code);
