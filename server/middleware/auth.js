import { getDb } from '../db/index.js';
import { SESSION_COOKIE, formatUser, verifyToken } from '../utils/security.js';

export const USER_PUBLIC_COLS =
  'id, full_name, email, role, avatar_url, phone, address_line, city, postal_code, country, bio, auth_provider, google_id, google_email, telegram_id, telegram_username, created_at';

export async function attachUser(req, _res, next) {
  try {
    let token = req.cookies?.[SESSION_COOKIE];
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.slice(7).trim();
    }

    if (!token) {
      req.user = null;
      return next();
    }

    const payload = verifyToken(token);
    const db = await getDb();
    const row = await db.queryOne(
      `SELECT ${USER_PUBLIC_COLS} FROM users WHERE id = ?`,
      [Number(payload.sub)]
    );

    req.user = row ? formatUser(row) : null;
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }
  return next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  return next();
}
