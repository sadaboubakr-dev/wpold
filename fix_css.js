import fs from 'fs';

let content = fs.readFileSync('src/index.css', 'utf8');

// There is a CSS rule that turns text-white into #18181b !important in light mode.
// .light .text-white:not(...) { color: #18181b !important; }

content = content.replace(/\.light \.text-white:not\([^)]*\)\s*\{\s*color:\s*#18181b\s*!important;\s*\}/g, `/* Removed aggressive text-white override */`);
content = content.replace(/\.light h1, \.light h2:not\([^)]*\), \.light h3, \.light h4, \.light h5\s*\{\s*color:\s*#18181b\s*!important;\s*\}/g, `/* Removed aggressive heading override */`);

fs.writeFileSync('src/index.css', content);
console.log('FIXED INDEX.CSS OVERRIDES');
