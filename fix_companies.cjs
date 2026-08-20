const fs = require('fs');

let compStr = fs.readFileSync('src/components/Companies.tsx', 'utf8');

compStr = compStr.replace(
    "const [isCreating, setIsCreating] = useState(false);",
    "const [isCreating, setIsCreating] = useState(companiesList.length === 0);"
);

// We also should watch companiesList length to trigger it back to create mode if they delete the last one
compStr = compStr.replace(
    "const [isCreating, setIsCreating] = useState(companiesList.length === 0);",
    `const [isCreating, setIsCreating] = useState(companiesList.length === 0);
  
  useEffect(() => {
    if (companiesList.length === 0) {
      setIsCreating(true);
    }
  }, [companiesList.length]);`
);

fs.writeFileSync('src/components/Companies.tsx', compStr);
console.log('updated Companies to force creation view if empty');
