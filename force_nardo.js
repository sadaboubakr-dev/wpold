import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// Replace in h1
content = content.replace(
  /<h1 className="([^"]*)text-zinc-[0-9]+ dark:text-white([^"]*)"/g, 
  '<h1 className="$1text-[#686A6C] dark:text-[#686A6C]$2"'
);
content = content.replace(
  /<h1 className="([^"]*)text-zinc-[0-9]+ dark:text-black dark:text-white([^"]*)"/g, 
  '<h1 className="$1text-[#686A6C] dark:text-[#686A6C]$2"'
);

// Replace in h2
content = content.replace(
  /<h2 className="([^"]*)text-zinc-[0-9]+ dark:text-white([^"]*)"/g, 
  '<h2 className="$1text-[#686A6C] dark:text-[#686A6C]$2"'
);

// Replace in h3
content = content.replace(
  /<h3 className="([^"]*)text-zinc-[0-9]+ dark:text-white([^"]*)"/g, 
  '<h3 className="$1text-[#686A6C] dark:text-[#686A6C]$2"'
);

// Replace in h4
content = content.replace(
  /<h4 className="([^"]*)text-zinc-[0-9]+ dark:text-white([^"]*)"/g, 
  '<h4 className="$1text-[#686A6C] dark:text-[#686A6C]$2"'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Forced H1 H2 H3 H4 to Nardo Grey');
