import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

export const FREE_SHIPPING_THRESHOLD_CENTS = 25000;
export const STANDARD_SHIPPING_CENTS = 1500;
export const TAX_RATE = 0.08;

export async function getUserCart(db, userId) {
  const rows = await db.query(
    `SELECT
       ci.product_id,
       ci.quantity,
       p.slug,
       p.sku,
       p.name,
       p.category,
       p.price_cents,
       p.image_url,
       p.stock_count,
       b.name AS brand_name,
       b.slug AS brand_slug
     FROM cart_items ci
     INNER JOIN products p ON p.id = ci.product_id
     INNER JOIN brands b ON b.id = p.brand_id
     WHERE ci.user_id = ?
     ORDER BY ci.id ASC`,
    [userId]
  );

  const items = rows.map((row) => {
    const priceCents = Number(row.price_cents);
    const quantity = Number(row.quantity);
    return {
      productId: Number(row.product_id),
      slug: row.slug,
      sku: row.sku,
      name: row.name,
      category: row.category,
      brandName: row.brand_name,
      brandSlug: row.brand_slug,
      priceCents,
      imageUrl: row.image_url,
      stockCount: Number(row.stock_count),
      quantity,
      lineTotalCents: priceCents * quantity,
    };
  });

  const subtotalCents = items.reduce((sum, item) => sum + item.lineTotalCents, 0);
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const shippingCents =
    subtotalCents === 0 || subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
      ? 0
      : STANDARD_SHIPPING_CENTS;
  const taxCents = Math.round(subtotalCents * TAX_RATE);

  return {
    items,
    summary: {
      totalItems,
      subtotalCents,
      shippingCents,
      freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD_CENTS,
      taxCents,
      totalCents: subtotalCents + shippingCents + taxCents,
    },
  };
}

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const db = await getDb();
    return res.json(await getUserCart(db, req.user.id));
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const schema = z.object({
      productId: z.number().int().positive(),
      quantity: z.number().int().min(1).max(99).default(1),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid product or quantity.' });
    }

    const { productId, quantity } = parsed.data;
    const db = await getDb();

    const product = await db.queryOne(
      'SELECT id, stock_count FROM products WHERE id = ?',
      [productId]
    );
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    if (Number(product.stock_count) <= 0) {
      return res.status(400).json({ error: 'This product is out of stock.' });
    }

    const existing = await db.queryOne(
      'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?',
      [req.user.id, productId]
    );

    const nextQty = Math.min(
      Number(product.stock_count),
      (existing ? Number(existing.quantity) : 0) + quantity
    );

    if (existing) {
      await db.execute(
        'UPDATE cart_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [nextQty, existing.id]
      );
    } else {
      await db.execute(
        'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
        [req.user.id, productId, nextQty]
      );
    }

    return res.status(201).json(await getUserCart(db, req.user.id));
  } catch (err) {
    return next(err);
  }
});

router.patch('/:productId', async (req, res, next) => {
  try {
    const productId = Number(req.params.productId);
    const parsed = z.object({ quantity: z.number().int().min(0).max(99) }).safeParse(req.body);
    if (!Number.isInteger(productId) || productId <= 0 || !parsed.success) {
      return res.status(400).json({ error: 'Invalid cart update.' });
    }

    const db = await getDb();
    if (parsed.data.quantity === 0) {
      await db.execute(
        'DELETE FROM cart_items WHERE user_id = ? AND product_id = ?',
        [req.user.id, productId]
      );
    } else {
      const product = await db.queryOne(
        'SELECT id, stock_count FROM products WHERE id = ?',
        [productId]
      );
      if (!product) return res.status(404).json({ error: 'Product not found.' });

      const qty = Math.min(Number(product.stock_count), parsed.data.quantity);
      const existing = await db.queryOne(
        'SELECT id FROM cart_items WHERE user_id = ? AND product_id = ?',
        [req.user.id, productId]
      );

      if (existing) {
        await db.execute(
          'UPDATE cart_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
          [qty, existing.id]
        );
      } else {
        await db.execute(
          'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
          [req.user.id, productId, qty]
        );
      }
    }

    return res.json(await getUserCart(db, req.user.id));
  } catch (err) {
    return next(err);
  }
});

router.delete('/:productId', async (req, res, next) => {
  try {
    const productId = Number(req.params.productId);
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'Invalid product id.' });
    }
    const db = await getDb();
    await db.execute(
      'DELETE FROM cart_items WHERE user_id = ? AND product_id = ?',
      [req.user.id, productId]
    );
    return res.json(await getUserCart(db, req.user.id));
  } catch (err) {
    return next(err);
  }
});

router.delete('/', async (req, res, next) => {
  try {
    const db = await getDb();
    await db.execute('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
    return res.json(await getUserCart(db, req.user.id));
  } catch (err) {
    return next(err);
  }
});

export default router;
