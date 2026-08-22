const fs = require('fs');

function replaceInFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');

  content = content.replace(/rgba\(16,\s*185,\s*129,\s*(0\.\d+)\)/g, (match, opacity) => {
    const percent = Math.round(parseFloat(opacity) * 100);
    return `color-mix(in srgb, var(--color-primary-400) ${percent}%, transparent)`;
  });

  fs.writeFileSync(filePath, content);
}

replaceInFile('src/components/Dashboard.tsx');
console.log('Fixed');
