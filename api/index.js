import { handleApi, sendJson } from '../server/apiHandler.js';

export default async function handler(req, res) {
  try {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const routeParam = urlObj.searchParams.get('route');
    const pathname =
      routeParam !== null
        ? `/api/${String(routeParam).replace(/^\/+/, '')}`
        : urlObj.pathname;
    await handleApi(req, res, pathname);
  } catch (err) {
    console.error('Vercel API error:', err);
    sendJson(res, err?.statusCode || 500, { error: err?.message || 'Internal server error' });
  }
}
