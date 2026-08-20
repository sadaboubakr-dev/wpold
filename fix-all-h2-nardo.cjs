const fs = require('fs');
const path = require('path');

function walk(dir, filelist = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filepath = path.join(dir, file);
    const stat = fs.statSync(filepath);
    if (stat.isDirectory()) {
      filelist = walk(filepath, filelist);
    } else if (filepath.endsWith('.tsx')) {
      filelist.push(filepath);
    }
  }
  return filelist;
}

const files = walk('./src');

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  // We find all <h2 className="..."> and process the class names
  content = content.replace(/<h2(\s+[^>]*)className="([^"]+)"/g, (match, beforeClass, classStr) => {
    // Remove existing text color classes
    let classes = classStr.split(' ');
    classes = classes.filter(c => !c.match(/^(text|dark:text)-(white|black|transparent|current|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+$/) &&
                                  !c.match(/^(text|dark:text)-(white|black)$/) &&
                                  !c.match(/^(text|dark:text)-\[#[0-9A-Fa-f]+\]$/));
    
    // Add nardo grey
    classes.push('text-[#686A6C]', 'dark:text-[#686A6C]');
    
    return `<h2${beforeClass}className="${classes.join(' ')}"`;
  });

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated H2 in ${file}`);
  }
});
