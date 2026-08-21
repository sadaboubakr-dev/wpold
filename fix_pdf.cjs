const fs = require('fs');
let content = fs.readFileSync('src/components/BilanTCR.tsx', 'utf8');

const targetStr = `<button onClick={() => handleExport('pdf')} className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold rounded-lg border border-zinc-700 transition-all flex items-center gap-1.5 cursor-pointer">`;
const replaceStr = `<button onClick={() => handleExport('pdf')} className="px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold rounded-lg border border-primary/20 transition-all flex items-center gap-1.5 cursor-pointer">`;

if (content.includes(targetStr)) {
  content = content.replace(targetStr, replaceStr);
  fs.writeFileSync('src/components/BilanTCR.tsx', content);
  console.log('PDF button restyled.');
}
