const fs = require('fs');
let content = fs.readFileSync('src/components/BilanTCR.tsx', 'utf8');

// The totals rows
content = content.replace(/bg-primary text-white font-sans font-black text-\[10px\] uppercase tracking-wider/g, 'bg-zinc-850/50 font-black text-white text-xs border-t-2 border-zinc-700/80 uppercase tracking-wider');
// The inner td paddings `py-4.5`
content = content.replace(/py-4\.5/g, 'py-4');

fs.writeFileSync('src/components/BilanTCR.tsx', content);
