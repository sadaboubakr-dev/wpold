let app: any;

export default async function handler(req: any, res: any) {
  try {
    if (!app) {
      // Use dynamic import to be fully compatible with ES Modules on Vercel Node 18/20
      const serverModule = await import('../server.js').catch(() => import('../server'));
      app = serverModule.default || serverModule;
    }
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



