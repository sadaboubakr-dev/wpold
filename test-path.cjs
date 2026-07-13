const express = require('express');
const app = express();
app.use('/api', (req, res, next) => {
  res.send({ originalUrl: req.originalUrl, path: req.path });
});
app.listen(3001, () => {
  fetch('http://localhost:3001/api/factures/scan').then(r => r.json()).then(j => {
    console.log(j);
    process.exit(0);
  });
});
