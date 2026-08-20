const fs = require('fs');
const glob = require('glob');

const files = glob.sync('src/components/**/*.tsx');

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  // Remove conflicting text color classes
  content = content.replace(/text-zinc-[1-9]00(\/[0-9]+)?/g, match => {
    // We only want to remove text-zinc-XXX if it's right next to text-black or bg-white?
    return match;
  });

  // A safer approach:
  content = content.replace(/className="([^"]*)text-black([^"]*)text-zinc-100([^"]*)"/g, 'className="$1text-black$2$3"');
  content = content.replace(/className="([^"]*)text-zinc-100([^"]*)text-black([^"]*)"/g, 'className="$1text-black$2$3"');
  
  // also check if there is text-white anywhere conflicting with text-black
  content = content.replace(/className="([^"]*)text-black([^"]*)text-white([^"]*)"/g, 'className="$1text-black$2$3"');
  content = content.replace(/className="([^"]*)text-white([^"]*)text-black([^"]*)"/g, 'className="$1text-black$2$3"');

  // ensure all inputs have text-black
  // It's probably easier to just inject it at the end of className for inputs if it's missing, but it might get messy.
  
  if (content !== original) {
    fs.writeFileSync(file, content);
    console.log('Updated', file);
  }
});
