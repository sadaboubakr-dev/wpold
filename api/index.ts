import app from '../server';

export default async function handler(req: any, res: any) {
  return new Promise<void>((resolve) => {
    // Ensure the Serverless execution context remains alive until response is finalized
    res.on('finish', () => resolve());
    res.on('close', () => resolve());
    res.on('error', (err: any) => {
      console.error('Response stream error in serverless handler:', err);
      resolve();
    });

    try {
      app(req, res, (err: any) => {
        if (err) {
          console.error('Express execution error in serverless handler:', err);
          if (!res.headersSent) {
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Content-Type', 'application/json');
            res.status(500).json({
              error: 'EXPRESS_UNHANDLED_ERROR',
              message: err?.message || 'Server error',
              timestamp: new Date().toISOString()
            });
          }
        }
        resolve();
      });
    } catch (err: any) {
      console.error('Vercel Serverless Function Invocation Error:', err);
      if (!res.headersSent) {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Content-Type', 'application/json');
        res.status(500).json({
          error: 'FUNCTION_INVOCATION_ERROR',
          message: err?.message || 'Unknown serverless error',
          timestamp: new Date().toISOString()
        });
      }
      resolve();
    }
  });
}
