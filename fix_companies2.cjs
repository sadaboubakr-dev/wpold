const fs = require('fs');

let compStr = fs.readFileSync('src/components/Companies.tsx', 'utf8');

compStr = compStr.replace(
    /{isCreating \? 'Retour à la liste' : 'Nouvelle Société'}/g,
    `{companiesList.length === 0 ? 'Créer ma première société' : (isCreating ? 'Retour à la liste' : 'Nouvelle Société')}`
);

// We need to disable clicking "Retour à la liste" if length is 0
compStr = compStr.replace(
    "onClick={() => setIsCreating(!isCreating)}",
    "onClick={() => { if (companiesList.length > 0) setIsCreating(!isCreating); }}"
);

fs.writeFileSync('src/components/Companies.tsx', compStr);
console.log('updated Companies button');
