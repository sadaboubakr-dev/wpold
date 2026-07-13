const express = require('express');
const request = require('supertest');
const app = express();
app.use('/api', (req, res, next) => {
  res.send(req.path);
});
request(app).get('/api/factures/scan').then(res => console.log(res.text));
