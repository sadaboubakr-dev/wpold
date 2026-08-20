import fs from 'fs';

// Helper to look for text-related classes
function grepText(filename) {
    let content = fs.readFileSync(filename, 'utf8');
    let lines = content.split('\n');
    let h1_lines = lines.filter(l => l.includes('<h1'));
    if(h1_lines.length > 0) {
        console.log(filename, 'has h1:');
        console.log(h1_lines);
    }
}

grepText('src/components/SaaSPlans.tsx');
grepText('src/components/Dashboard.tsx');
grepText('src/App.tsx');
