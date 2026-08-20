const fs = require('fs');
let str = fs.readFileSync('server.ts', 'utf8');

const postUserIndex = str.indexOf("app.post('/api/users'");
console.log(str.substring(postUserIndex, postUserIndex + 1000));
