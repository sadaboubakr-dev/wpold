const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');
let lines = code.split('\n');

for (let i = 0; i < 200; i++) {
    if (lines[i].includes('const fullDb = readFullDB();') && !lines[i].includes('function') && !lines[i-1].includes('=> {')) {
        // Just remove the ones not inside a block
        // Actually, let's just use a regex to replace global const fullDb = readFullDB();
    }
}
