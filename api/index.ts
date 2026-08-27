// @ts-ignore
import app from '../dist/server.cjs';

export default function handler(req: any, res: any) {
  try {
    return app(req, res);
  } catch (err: any) {
    console.error('Unhandled Vercel function error:', err);
    if (!res.headersSent) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Content-Type', 'application/json');
      res.status(500).json({
        error: 'SERVERLESS_FUNCTION_ERROR',
        message: err?.message || 'Internal Server Error'
      });
    }
  }
}




