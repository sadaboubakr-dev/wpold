const sharp = require('sharp');

async function convert() {
  await sharp('public/logo.svg')
    .resize(192, 192, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .png()
    .toFile('public/logo-192.png');
    
  await sharp('public/logo.svg')
    .resize(512, 512, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .png()
    .toFile('public/logo-512.png');
    
  console.log('Icons generated successfully');
}

convert().catch(console.error);
