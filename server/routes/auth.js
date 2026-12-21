import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/database.js';
import {
  clearSessionCookie,
  createSessionToken,
  hashPassword,
  requireAuth,
  sanitizeUser,
  setSessionCookie,
  verifyPassword,
} from '../utils/auth.js';

const router = Router();

const guestCartItemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(99),
});

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email address').max(120),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  guestCart: z.array(guestCartItemSchema).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  guestCart: z.array(guestCartItemSchema).optional(),
});

async function mergeGuestCart(db, userId, guestCart) {
  if (!Array.isArray(guestCart) || guestCart.length === 0) return;

  for (const item of guestCart) {
    const product = await db.queryOne(
      'SELECT id, stock_count FROM products WHERE id = ?',
      [item.productId]
    );
    if (!product || Number(product.stock_count) <= 0) continue;

    const existing = await db.queryOne(
      'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?',
      [userId, item.productId]
    );
    const maxStock = Number(product.stock_count);
    const nextQty = Math.min(
      maxStock,
      (existing ? Number(existing.quantity) : 0) + item.quantity
    );

    if (existing) {
      await db.execute(
        'UPDATE cart_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [nextQty, existing.id]
      );
    } else {
      await db.execute(
        'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
        [userId, item.productId, nextQty]
      );
    }
  }
}

router.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid registration data.',
      });
    }

    const { fullName, password, guestCart } = parsed.data;
    const email = parsed.data.email.toLowerCase();
    const db = await getDb();

    const existing = await db.queryOne('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(409).json({
        error: 'An account with this email already exists. Please sign in instead.',
      });
    }

    const passwordHash = hashPassword(password);
    const created = await db.queryOne(
      `INSERT INTO users (full_name, email, password_hash)
       VALUES (?, ?, ?)
       RETURNING id, full_name, email, role, created_at`,
      [fullName, email, passwordHash]
    );

    await mergeGuestCart(db, Number(created.id), guestCart);

    const token = createSessionToken(created);
    setSessionCookie(res, token);

    return res.status(201).json({
      user: sanitizeUser(created),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid credentials.',
      });
    }

    const email = parsed.data.email.toLowerCase();
    const { password, guestCart } = parsed.data;
    const db = await getDb();

    const userRow = await db.queryOne(
      'SELECT id, full_name, email, password_hash, role, created_at FROM users WHERE email = ?',
      [email]
    );

    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      return res.status(401).json({
        error: 'Incorrect email or password.',
      });
    }

    await mergeGuestCart(db, Number(userRow.id), guestCart);

    const token = createSessionToken(userRow);
    setSessionCookie(res, token);

    return res.json({
      user: sanitizeUser(userRow),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  return res.json({ ok: true });
});

router.get('/me', async (req, res, next) => {
  try {
    if (!req.user) {
      return res.json({ user: null });
    }
    const db = await getDb();
    const stats = await db.queryOne(
      'SELECT COUNT(*) AS order_count FROM orders WHERE user_id = ?',
      [req.user.id]
    );
    return res.json({
      user: {
        ...req.user,
        orderCount: Number(stats?.order_count ?? 0),
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({
      fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid name.' });
    }

    const db = await getDb();
    const updated = await db.queryOne(
      `UPDATE users SET full_name = ? WHERE id = ?
       RETURNING id, full_name, email, role, created_at`,
      [parsed.data.fullName, req.user.id]
    );
    return res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    return next(err);
  }
});

export default router;
