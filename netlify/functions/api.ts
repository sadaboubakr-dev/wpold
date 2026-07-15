import serverless from 'serverless-http';
import express from 'express';
import app from '../../server';

const wrappedApp = express();
wrappedApp.use('/.netlify/functions/api', app);
wrappedApp.use('/', app);

export const handler = serverless(wrappedApp);
