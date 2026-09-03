const fs = require('fs');

let code = fs.readFileSync('server.ts', 'utf8');

// Replace all undefined fullDb with readFullDB() directly inline if it's a read,
// or insert const fullDb = readFullDB(); at the start of app.* blocks

function processCode(source) {
    let lines = source.split('\n');
    let outLines = [];
    
    // We will just declare let fullDb = readFullDB(); inside every route handler at the top.
    
    for (let i = 0; i < lines.length; i++) {
        let line = lines[i];
        if (line.match(/app\.(get|post|put|delete|patch|use)\(/)) {
            outLines.push(line);
            
            // Check if it's a one-liner or multi-line
            if (line.includes('{')) {
               outLines.push('  const fullDb = readFullDB();');
            } else {
               // Next line might have it
               let j = i + 1;
               while (j < lines.length && !lines[j].includes('{')) {
                   outLines.push(lines[j]);
                   j++;
               }
               if (j < lines.length) {
                   outLines.push(lines[j]);
                   outLines.push('  const fullDb = readFullDB();');
                   i = j;
               }
            }
        } else {
            // Remove existing `const fullDb = readFullDB();` to avoid redeclarations
            if (!line.includes('const fullDb = readFullDB();')) {
                outLines.push(line);
            }
        }
    }
    
    return outLines.join('\n');
}

fs.writeFileSync('server.ts', processCode(code));
