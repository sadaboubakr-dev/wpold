const fs = require('fs');

const file = 'src/components/Companies.tsx';
let content = fs.readFileSync(file, 'utf8');

// Update groupedCompanies type
content = content.replace(
  /regime: 'REEL' \| 'IFU';\s*years:/g,
  "regime: 'REEL' | 'IFU'; ownerId?: string; years:"
);

// Update groupedCompanies initialization
content = content.replace(
  /regime: company\.regime,\s*years: \[\]/g,
  "regime: company.regime, ownerId: company.ownerId, years: []"
);

// Display creator
content = content.replace(
  /<p className="text-\[10px\] text-zinc-500 font-mono tracking-tight mt-0\.5">\s*Régime : \{group\.regime === 'REEL' \? 'Réel' : 'IFU'\}\s*<\/p>/g,
  `<p className="text-[10px] text-zinc-500 font-mono tracking-tight mt-0.5">
                            Régime : {group.regime === 'REEL' ? 'Réel' : 'IFU'}
                            {group.ownerId && (
                              <span className="ml-2 pl-2 border-l border-zinc-700/50">
                                Créé par : {usersList?.find(u => u.id === group.ownerId)?.name || usersList?.find(u => u.id === group.ownerId)?.email || 'Inconnu'}
                              </span>
                            )}
                          </p>`
);

fs.writeFileSync(file, content);
console.log('Fixed creator info');
