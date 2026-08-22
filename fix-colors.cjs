const fs = require('fs');

let appTsx = fs.readFileSync('src/App.tsx', 'utf8');

appTsx = appTsx.replace(/rgba\(0,\s*122,\s*61,\s*(0\.\d+)\)/g, (match, opacity) => {
  const percent = Math.round(parseFloat(opacity) * 100);
  return `color-mix(in srgb, var(--color-primary) ${percent}%, transparent)`;
});

appTsx = appTsx.replace(/rgba\(0,\s*150,\s*75,\s*(0\.\d+)\)/g, (match, opacity) => {
  const percent = Math.round(parseFloat(opacity) * 100);
  return `color-mix(in srgb, var(--color-primary-400) ${percent}%, transparent)`;
});

// also for rgba(16, 185, 129, X) which is the dark mode green? Let's check if it exists.
appTsx = appTsx.replace(/rgba\(16,\s*185,\s*129,\s*(0\.\d+)\)/g, (match, opacity) => {
  const percent = Math.round(parseFloat(opacity) * 100);
  return `color-mix(in srgb, var(--color-primary-400) ${percent}%, transparent)`;
});

fs.writeFileSync('src/App.tsx', appTsx);
console.log('Colors fixed in App.tsx');
