const fs = require('fs');
let file = 'src/components/Tiers.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  /<div className="text-2xl font-black text-white leading-none mt-1.5">\{totalClients\}<\/div>/g,
  '<div className="text-2xl font-black text-primary leading-none mt-1.5">{totalClients}</div>'
);

content = content.replace(
  /<div className="text-2xl font-black text-white leading-none mt-1.5">\{totalSuppliers\}<\/div>/g,
  '<div className="text-2xl font-black text-indigo-400 leading-none mt-1.5">{totalSuppliers}</div>'
);

fs.writeFileSync(file, content);
console.log('Fixed tier KPI colors');
