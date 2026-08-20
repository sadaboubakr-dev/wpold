const fs = require('fs');

let appStr = fs.readFileSync('src/App.tsx', 'utf8');

// The first time I replaced it, it seems it didn't match toggletheme because it was changed to just adding light theme. Let's find a safe place.
appStr = appStr.replace(
    "  const cacheRtl = createCache({",
    `  useEffect(() => {
    if (db?.noCompany && activeTab !== 'COMPANIES') {
      setActiveTab('COMPANIES');
    }
  }, [db?.noCompany, activeTab]);

  const cacheRtl = createCache({`
);

fs.writeFileSync('src/App.tsx', appStr);
console.log('App.tsx updated to force companies tab if empty');
