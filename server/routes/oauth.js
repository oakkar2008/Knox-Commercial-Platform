import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { USER_PUBLIC_COLS, requireAuth } from '../middleware/auth.js';
import {
  formatUser,
  hashPassword,
  setAuthCookie,
  signToken,
} from '../utils/security.js';
import { guestItemSchema, syncGuestCart } from './auth.js';

const router = Router();

const googleAuthSchema = z.object({
  credential: z.string().min(10).optional(),
  email: z.string().trim().email('Enter a valid Google email address').max(120).optional(),
  fullName: z.string().trim().min(2, 'Enter your display name').max(80).optional(),
  rememberMe: z.boolean().optional(),
  guestCart: z.array(guestItemSchema).optional(),
});

const telegramWidgetSchema = z.object({
  id: z.union([z.number(), z.string()]),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  username: z.string().optional(),
  photo_url: z.string().optional(),
  auth_date: z.union([z.number(), z.string()]),
  hash: z.string().min(32),
});

const telegramAuthSchema = z.object({
  widgetData: telegramWidgetSchema.optional(),
  telegramUsername: z
    .string()
    .trim()
    .transform((val) => val.replace(/^@+/, ''))
    .refine((val) => /^[a-zA-Z0-9_]{3,32}$/.test(val), {
      message: 'Telegram username must be 3-32 letters, numbers, or underscores.',
    })
    .optional(),
  fullName: z.string().trim().min(2, 'Enter your display name').max(80).optional(),
  rememberMe: z.boolean().optional(),
  guestCart: z.array(guestItemSchema).optional(),
});

const linkAccountSchema = z.discriminatedUnion('provider', [
  z.object({
    provider: z.literal('google'),
    credential: z.string().min(10).optional(),
    email: z.string().trim().email('Enter a valid Google email address').max(120).optional(),
  }),
  z.object({
    provider: z.literal('telegram'),
    widgetData: telegramWidgetSchema.optional(),
    telegramUsername: z
      .string()
      .trim()
      .transform((val) => val.replace(/^@+/, ''))
      .refine((val) => /^[a-zA-Z0-9_]{3,32}$/.test(val), {
        message: 'Telegram username must be 3-32 letters, numbers, or underscores.',
      })
      .optional(),
  }),
]);

async function verifyGoogleCredential(idToken, expectedClientId) {
  const response = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
  );
  if (!response.ok) {
    throw new Error('Google credential could not be verified.');
  }
  const payload = await response.json();
  if (expectedClientId && payload.aud !== expectedClientId) {
    throw new Error('Google client audience mismatch.');
  }
  if (!payload.sub || !payload.email) {
    throw new Error('Google token missing account identity.');
  }
  return {
    googleId: String(payload.sub),
    email: String(payload.email).toLowerCase(),
    fullName: String(payload.name || payload.email.split('@')[0]),
    avatarUrl: payload.picture ? String(payload.picture) : null,
  };
}

function verifyTelegramWidget(widgetData, botToken) {
  const { hash, ...fields } = widgetData;
  const checkLines = Object.keys(fields)
    .filter((key) => fields[key] !== undefined && fields[key] !== null && fields[key] !== '')
    .sort()
    .map((key) => `${key}=${fields[key]}`);

  const secretKey = crypto.createHash('sha256').update(botToken).digest();
  const computedHash = crypto
    .createHmac('sha256', secretKey)
    .update(checkLines.join('\n'))
    .digest('hex');

  const expectedBuf = Buffer.from(computedHash, 'hex');
  const receivedBuf = Buffer.from(String(hash), 'hex');
  if (
    expectedBuf.length !== receivedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, receivedBuf)
  ) {
    throw new Error('Invalid Telegram authentication signature.');
  }

  const authAgeSeconds = Math.floor(Date.now() / 1000) - Number(widgetData.auth_date);
  if (Number.isNaN(authAgeSeconds) || authAgeSeconds > 86400) {
    throw new Error('Telegram login session expired. Please try again.');
  }

  const username = String(widgetData.username || `tg_${widgetData.id}`).replace(/^@+/, '');
  const fullName =
    [widgetData.first_name, widgetData.last_name].filter(Boolean).join(' ').trim() || username;

  return {
    telegramId: String(widgetData.id),
    telegramUsername: username,
    fullName,
    avatarUrl: widgetData.photo_url ? String(widgetData.photo_url) : null,
  };
}

function makeRandomPasswordHash() {
  return hashPassword(crypto.randomBytes(24).toString('hex'));
}

router.get('/config', (_req, res) => {
  const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || null;
  const telegramBotUsername = process.env.TELEGRAM_BOT_USERNAME?.trim() || null;
  const hasTelegramToken = Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim());

  return res.json({
    googleClientId,
    telegramBotUsername: hasTelegramToken ? telegramBotUsername : null,
    googleLive: Boolean(googleClientId),
    telegramLive: Boolean(telegramBotUsername && hasTelegramToken),
  });
});

router.post('/google', async (req, res, next) => {
  try {
    const parsed = googleAuthSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid Google login request.',
      });
    }

    const { credential, guestCart, rememberMe = true } = parsed.data;
    const configuredClientId = process.env.GOOGLE_CLIENT_ID?.trim() || null;

    let identity;
    let verifiedLive = false;

    if (credential) {
      try {
        identity = await verifyGoogleCredential(credential, configuredClientId);
        verifiedLive = true;
      } catch (verifyErr) {
        return res.status(401).json({
          error: verifyErr instanceof Error ? verifyErr.message : 'Google verification failed.',
        });
      }
    } else if (!configuredClientId) {
      const email = parsed.data.email?.toLowerCase();
      if (!email) {
        return res.status(400).json({ error: 'Enter a Google email address to continue.' });
      }
      const fallbackName = email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      identity = {
        googleId: `google_demo_${email}`,
        email,
        fullName: parsed.data.fullName?.trim() || fallbackName || 'Knox Customer',
        avatarUrl: null,
      };
    } else {
      return res.status(400).json({ error: 'Google ID credential is required.' });
    }

    const db = await getDb();
    let userRow = await db.queryOne(
      `SELECT ${USER_PUBLIC_COLS} FROM users WHERE google_id = ? OR email = ?`,
      [identity.googleId, identity.email]
    );

    if (userRow && userRow.role === 'admin' && !verifiedLive) {
      return res.status(403).json({
        error: 'Admin accounts require password login or live verified Google OAuth.',
      });
    }

    let isNewAccount = false;

    if (userRow) {
      if (!userRow.google_id) {
        userRow = await db.queryOne(
          `UPDATE users
           SET google_id = ?, google_email = ?
           WHERE id = ?
           RETURNING ${USER_PUBLIC_COLS}`,
          [identity.googleId, identity.email, userRow.id]
        );
      }
    } else {
      isNewAccount = true;
      userRow = await db.queryOne(
        `INSERT INTO users (
           full_name, email, password_hash, auth_provider,
           google_id, google_email, avatar_url
         )
         VALUES (?, ?, ?, 'google', ?, ?, ?)
         RETURNING ${USER_PUBLIC_COLS}`,
        [
          identity.fullName,
          identity.email,
          makeRandomPasswordHash(),
          identity.googleId,
          identity.email,
          identity.avatarUrl,
        ]
      );
    }

    await syncGuestCart(db, Number(userRow.id), guestCart);
    setAuthCookie(res, signToken(userRow, rememberMe), rememberMe);

    return res.status(isNewAccount ? 201 : 200).json({
      user: formatUser(userRow),
      isNewAccount,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/telegram', async (req, res, next) => {
  try {
    const parsed = telegramAuthSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid Telegram login request.',
      });
    }

    const { widgetData, guestCart, rememberMe = true } = parsed.data;
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || null;

    let identity;
    let verifiedLive = false;

    if (widgetData && botToken) {
      try {
        identity = verifyTelegramWidget(widgetData, botToken);
        verifiedLive = true;
      } catch (verifyErr) {
        return res.status(401).json({
          error: verifyErr instanceof Error ? verifyErr.message : 'Telegram verification failed.',
        });
      }
    } else if (!botToken) {
      const cleanHandle = parsed.data.telegramUsername?.toLowerCase();
      if (!cleanHandle) {
        return res.status(400).json({ error: 'Enter your Telegram @username to continue.' });
      }
      const displayName =
        parsed.data.fullName?.trim() ||
        cleanHandle.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      identity = {
        telegramId: `tg_demo_${cleanHandle}`,
        telegramUsername: cleanHandle,
        fullName: displayName,
        avatarUrl: null,
      };
    } else {
      return res.status(400).json({ error: 'Signed Telegram payload is required.' });
    }

    const db = await getDb();
    let userRow = await db.queryOne(
      `SELECT ${USER_PUBLIC_COLS}
       FROM users
       WHERE telegram_id = ? OR LOWER(telegram_username) = ?`,
      [identity.telegramId, identity.telegramUsername.toLowerCase()]
    );

    if (userRow && userRow.role === 'admin' && !verifiedLive) {
      return res.status(403).json({
        error: 'Admin accounts require password login or verified Telegram bot signature.',
      });
    }

    let isNewAccount = false;

    if (!userRow) {
      isNewAccount = true;
      let syntheticEmail = `${identity.telegramUsername.toLowerCase()}@telegram.knox.local`;
      const emailTaken = await db.queryOne('SELECT id FROM users WHERE email = ?', [
        syntheticEmail,
      ]);
      if (emailTaken) {
        syntheticEmail = `${identity.telegramUsername.toLowerCase()}.${crypto
          .randomBytes(2)
          .toString('hex')}@telegram.knox.local`;
      }

      userRow = await db.queryOne(
        `INSERT INTO users (
           full_name, email, password_hash, auth_provider,
           telegram_id, telegram_username, avatar_url
         )
         VALUES (?, ?, ?, 'telegram', ?, ?, ?)
         RETURNING ${USER_PUBLIC_COLS}`,
        [
          identity.fullName,
          syntheticEmail,
          makeRandomPasswordHash(),
          identity.telegramId,
          identity.telegramUsername,
          identity.avatarUrl,
        ]
      );
    }

    await syncGuestCart(db, Number(userRow.id), guestCart);
    setAuthCookie(res, signToken(userRow, rememberMe), rememberMe);

    return res.status(isNewAccount ? 201 : 200).json({
      user: formatUser(userRow),
      isNewAccount,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/link', requireAuth, async (req, res, next) => {
  try {
    const parsed = linkAccountSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid account linking request.',
      });
    }

    const db = await getDb();

    if (parsed.data.provider === 'google') {
      const configuredClientId = process.env.GOOGLE_CLIENT_ID?.trim() || null;
      let googleId;
      let googleEmail;

      if (parsed.data.credential) {
        const verified = await verifyGoogleCredential(parsed.data.credential, configuredClientId);
        googleId = verified.googleId;
        googleEmail = verified.email;
      } else if (!configuredClientId && parsed.data.email) {
        googleEmail = parsed.data.email.toLowerCase();
        googleId = `google_demo_${googleEmail}`;
      } else {
        return res.status(400).json({ error: 'Provide a Google email to connect.' });
      }

      const conflict = await db.queryOne(
        'SELECT id FROM users WHERE (google_id = ? OR LOWER(google_email) = ?) AND id != ?',
        [googleId, googleEmail, req.user.id]
      );
      if (conflict) {
        return res.status(409).json({
          error: 'That Google account is already connected to another Knox user.',
        });
      }

      const updated = await db.queryOne(
        `UPDATE users
         SET google_id = ?, google_email = ?
         WHERE id = ?
         RETURNING ${USER_PUBLIC_COLS}`,
        [googleId, googleEmail, req.user.id]
      );
      return res.json({ user: formatUser(updated) });
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || null;
    let telegramId;
    let telegramUsername;

    if (parsed.data.widgetData && botToken) {
      const verified = verifyTelegramWidget(parsed.data.widgetData, botToken);
      telegramId = verified.telegramId;
      telegramUsername = verified.telegramUsername;
    } else if (!botToken && parsed.data.telegramUsername) {
      telegramUsername = parsed.data.telegramUsername.toLowerCase();
      telegramId = `tg_demo_${telegramUsername}`;
    } else {
      return res.status(400).json({ error: 'Provide a Telegram @username to connect.' });
    }

    const conflict = await db.queryOne(
      'SELECT id FROM users WHERE (telegram_id = ? OR LOWER(telegram_username) = ?) AND id != ?',
      [telegramId, telegramUsername.toLowerCase(), req.user.id]
    );
    if (conflict) {
      return res.status(409).json({
        error: 'That Telegram handle is already connected to another Knox user.',
      });
    }

    const updated = await db.queryOne(
      `UPDATE users
       SET telegram_id = ?, telegram_username = ?
       WHERE id = ?
       RETURNING ${USER_PUBLIC_COLS}`,
      [telegramId, telegramUsername, req.user.id]
    );
    return res.json({ user: formatUser(updated) });
  } catch (err) {
    return next(err);
  }
});

router.delete('/link/:provider', requireAuth, async (req, res, next) => {
  try {
    const provider = String(req.params.provider || '').toLowerCase();
    if (provider !== 'google' && provider !== 'telegram') {
      return res.status(400).json({ error: 'Unsupported provider.' });
    }

    const db = await getDb();
    const current = await db.queryOne(
      `SELECT ${USER_PUBLIC_COLS} FROM users WHERE id = ?`,
      [req.user.id]
    );
    if (!current) {
      return res.status(404).json({ error: 'Account not found.' });
    }

    if (
      provider === 'telegram' &&
      current.auth_provider === 'telegram' &&
      String(current.email).endsWith('@telegram.knox.local') &&
      !current.google_id
    ) {
      return res.status(400).json({
        error: 'Connect Google first before disconnecting your primary Telegram login.',
      });
    }

    if (
      provider === 'google' &&
      current.auth_provider === 'google' &&
      !current.telegram_id
    ) {
      return res.status(400).json({
        error: 'Connect Telegram or set a password before disconnecting your primary Google login.',
      });
    }

    const updated =
      provider === 'google'
        ? await db.queryOne(
            `UPDATE users
             SET google_id = NULL, google_email = NULL
             WHERE id = ?
             RETURNING ${USER_PUBLIC_COLS}`,
            [req.user.id]
          )
        : await db.queryOne(
            `UPDATE users
             SET telegram_id = NULL, telegram_username = NULL
             WHERE id = ?
             RETURNING ${USER_PUBLIC_COLS}`,
            [req.user.id]
          );

    return res.json({ user: formatUser(updated) });
  } catch (err) {
    return next(err);
  }
});

export default router;
