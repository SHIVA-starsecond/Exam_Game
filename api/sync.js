import { fromNodeHeaders } from 'better-auth/node';
import { ensureSchema, getAuth, getPool, isDbConfigured } from './_lib/auth.js';

export default async function handler(req, res) {
  if (!isDbConfigured()) {
    return res.status(503).json({ error: 'Cloud database not connected yet.' });
  }

  try {
    await ensureSchema();
    const auth = getAuth();
    const pool = getPool();

    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session || !session.user) {
      return res.status(401).json({ error: 'Please sign in to sync your progress.' });
    }

    const userId = session.user.id;

    if (req.method === 'GET') {
      const result = await pool.query(
        'SELECT state_json, "updatedAt" FROM user_progress WHERE "userId" = $1',
        [userId]
      );
      if (result.rows.length === 0) {
        return res.status(200).json({ state: null, updatedAt: null });
      }
      return res.status(200).json({
        state: result.rows[0].state_json,
        updatedAt: result.rows[0].updatedAt,
      });
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const state = body.state;

      if (!state || typeof state !== 'object' || !state.user) {
        return res.status(400).json({ error: 'Invalid progress payload.' });
      }

      // Guard against oversized payloads (keep only recent generated questions cache)
      const sanitized = { ...state };
      if (Array.isArray(sanitized.questions) && sanitized.questions.length > 260) {
        const keepSeed = sanitized.questions.filter((q) => q.source !== 'endless');
        const keepRecent = sanitized.questions.filter((q) => q.source === 'endless').slice(-100);
        sanitized.questions = [...keepSeed, ...keepRecent];
      }

      const result = await pool.query(
        `
          INSERT INTO user_progress ("userId", state_json, "updatedAt")
          VALUES ($1, $2::jsonb, NOW())
          ON CONFLICT ("userId") DO UPDATE SET
            state_json = EXCLUDED.state_json,
            "updatedAt" = NOW()
          RETURNING "updatedAt"
        `,
        [userId, JSON.stringify(sanitized)]
      );

      return res.status(200).json({
        ok: true,
        updatedAt: result.rows[0].updatedAt,
      });
    }

    res.setHeader('Allow', 'GET, PUT, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('[api/sync] Error:', err);
    return res.status(500).json({ error: err?.message || 'Sync error' });
  }
}
