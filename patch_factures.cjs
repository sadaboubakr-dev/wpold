const fs = require('fs');
let content = fs.readFileSync('src/components/Factures.tsx', 'utf-8');

content = content.replace(/\{selectedFacture\.totalHT\.toLocaleString\(\)\}/g, '{(selectedFacture.totalHT || 0).toLocaleString()}');
content = content.replace(/\{selectedFacture\.totalTVA\.toLocaleString\(\)\}/g, '{(selectedFacture.totalTVA || 0).toLocaleString()}');
content = content.replace(/\{selectedFacture\.timbre\.toLocaleString\(\)\}/g, '{(selectedFacture.timbre || 0).toLocaleString()}');
content = content.replace(/\{\(selectedFacture\.totalTTC\)\.toLocaleString\(\)\}/g, '{((selectedFacture.totalTTC) || 0).toLocaleString()}');
content = content.replace(/\{facture\.totalHT\.toLocaleString\(\)\}/g, '{(facture.totalHT || 0).toLocaleString()}');
content = content.replace(/\{facture\.totalTTC\.toLocaleString\(\)\}/g, '{(facture.totalTTC || 0).toLocaleString()}');

fs.writeFileSync('src/components/Factures.tsx', content, 'utf-8');
console.log('Patched');
