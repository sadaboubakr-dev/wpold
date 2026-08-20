const fs = require('fs');

let appStr = fs.readFileSync('src/App.tsx', 'utf8');

// For handleCreateCompany
appStr = appStr.replace(
    /const handleCreateCompany = async \(data: any\): Promise<boolean> => \{[\s\S]*?setDb\(resData\);/g,
    (match) => match.replace("setDb(resData);", "setDb(prev => prev ? { ...prev, ...resData, noCompany: false } : resData);")
);

// For handleSelectCompany
appStr = appStr.replace(
    /const handleSelectCompany = async \(id: string\): Promise<boolean> => \{[\s\S]*?setDb\(data\);/g,
    (match) => match.replace("setDb(data);", "setDb(prev => prev ? { ...prev, ...data, noCompany: false } : data);")
);

// For handleDeleteCompany
appStr = appStr.replace(
    /const handleDeleteCompany = async \(id: string\): Promise<boolean> => \{[\s\S]*?setDb\(data\);/g,
    (match) => match.replace("setDb(data);", "setDb(prev => prev ? { ...prev, ...data } : data);")
);

// For handleCreateNewExercice
appStr = appStr.replace(
    /const handleCreateNewExercice = async \(data: \{ sourceCompanyId: string; newExercice: string; carryOverBalances: boolean \}\): Promise<\{ success: boolean; error\?: string \}> => \{[\s\S]*?setDb\(resData\);/g,
    (match) => match.replace("setDb(resData);", "setDb(prev => prev ? { ...prev, ...resData } : resData);")
);

fs.writeFileSync('src/App.tsx', appStr);
console.log('updated App.tsx setDb merges');
