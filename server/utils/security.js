import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

export const SESSION_COOKIE = 'knox_session';

function getSecret() {
  const envSecret = process.env.JWT_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  return 'knox-dev-secret-replace-in-production-2026';
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, expectedHex] = String(storedHash).split(':');
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function signToken(user, rememberMe = true) {
  return jwt.sign(
    { sub: Number(user.id), email: user.email, role: user.role },
    getSecret(),
    { expiresIn: rememberMe ? '30d' : '24h' }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, getSecret());
}

export function setAuthCookie(res, token, rememberMe = true) {
  const options = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
  if (rememberMe) {
    options.maxAge = 30 * 24 * 60 * 60 * 1000;
  }
  res.cookie(SESSION_COOKIE, token, options);
}

export function clearAuthCookie(res) {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
}

export function formatUser(row) {
  return {
    id: Number(row.id),
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    avatarUrl: row.avatar_url || null,
    phone: row.phone || '',
    addressLine: row.address_line || '',
    city: row.city || '',
    postalCode: row.postal_code || '',
    country: row.country || 'United States',
    bio: row.bio || '',
    authProvider: row.auth_provider || 'email',
    googleLinked: Boolean(row.google_id),
    googleEmail: row.google_email || null,
    telegramLinked: Boolean(row.telegram_id),
    telegramUsername: row.telegram_username || null,
    createdAt: row.created_at,
  };
}
