import fs from 'fs';
let content = fs.readFileSync('src/index.css', 'utf8');
// remove `.dark` styles maybe? It's fine to leave them, if `dark` class is never added, they won't apply.
// But we should make sure body isn't manually set to dark.
