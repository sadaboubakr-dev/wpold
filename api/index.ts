// Set serverless environment flags before server loads
process.env.VERCEL = process.env.VERCEL || '1';
process.env.NODE_ENV = 'production';

import app from '../server';

export default async function handler(req: any, res: any) {
  return new Promise<void>((resolve, reject) => {
    res.on('finish', () => resolve());
    res.on('close', () => resolve());
    res.on('error', (err: any) => reject(err));

    app(req, res, (err: any) => {
      if (err) {
        console.error('Vercel Express Execution Error:', err);
        if (!res.headersSent) {
          res.status(500).json({ error: 'Internal Server Error', details: err?.message });
        }
        return resolve();
      }
      resolve();
    });
  });
}
