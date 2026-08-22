const fs = require('fs');
const path = require('path');

function replaceInFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');

  content = content.replace(/rgba\(0,\s*122,\s*61,\s*(0\.\d+)\)/g, (match, opacity) => {
    const percent = Math.round(parseFloat(opacity) * 100);
    return `color-mix(in srgb, var(--color-primary) ${percent}%, transparent)`;
  });

  content = content.replace(/rgba\(0,\s*150,\s*75,\s*(0\.\d+)\)/g, (match, opacity) => {
    const percent = Math.round(parseFloat(opacity) * 100);
    return `color-mix(in srgb, var(--color-primary-400) ${percent}%, transparent)`;
  });

  fs.writeFileSync(filePath, content);
}

['src/components/Dashboard.tsx', 'src/components/ThemesSettings.tsx', 'src/index.css'].forEach(f => replaceInFile(f));
console.log('Fixed');
