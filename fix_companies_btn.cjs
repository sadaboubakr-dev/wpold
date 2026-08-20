const fs = require('fs');

let compStr = fs.readFileSync('src/components/Companies.tsx', 'utf8');

// Hide the header button entirely if length is 0
compStr = compStr.replace(
    /<button\s+onClick=\{\(\) => \{\s+if \(companiesList\.length > 0\) \{\s+setIsCreating\(!isCreating\);\s+setErrorMsg\(''\);\s+\}\s+\}\}\s+className="inline-flex items-center justify-center px-5 py-2.5 bg-primary hover:bg-primary\/90 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-primary\/20 gap-2 cursor-pointer active:scale-95"\s*>\s*<Plus className="w-4 h-4" \/>\s*\{companiesList\.length === 0 \? 'Créer ma première société' : \(isCreating \? 'Retour à la liste' : 'Nouvelle Société'\)\}\s*<\/button>/g,
    `{companiesList.length > 0 && (
        <button
          onClick={() => {
            setIsCreating(!isCreating);
            setErrorMsg('');
          }}
          className="inline-flex items-center justify-center px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-primary/20 gap-2 cursor-pointer active:scale-95"
        >
          <Plus className="w-4 h-4" />
          {isCreating ? 'Retour à la liste' : 'Nouvelle Société'}
        </button>
      )}`
);

fs.writeFileSync('src/components/Companies.tsx', compStr);
console.log('Fixed header button hiding');
