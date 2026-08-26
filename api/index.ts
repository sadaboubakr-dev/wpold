import app from '../server';

export default function handler(req: any, res: any) {
  try {
    return app(req, res);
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
  }
}
