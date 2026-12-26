import { toNodeHandler } from 'better-auth/node';
import { ensureSchema, getAuth, isDbConfigured } from '../_lib/auth.js';

export default async function handler(req, res) {
  if (!isDbConfigured()) {
    return res.status(503).json({
      error: 'Cloud database not connected yet. Connect a Neon database to examsprint in Vercel Storage.',
    });
  }

  try {
    await ensureSchema();
    const auth = getAuth();
    const nodeHandler = toNodeHandler(auth);
    return nodeHandler(req, res);
  } catch (err) {
    console.error('[api/auth] Error:', err);
    return res.status(500).json({ error: err?.message || 'Authentication service error' });
  }
}
