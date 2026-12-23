import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(requireAdmin);

const ORDER_STATUSES = ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

const productCreateSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required').max(120),
  sku: z.string().trim().min(2, 'SKU is required').max(40),
  brandId: z.number().int().positive(),
  category: z.string().trim().min(2).max(60),
  priceDollars: z.number().positive('Price must be greater than 0'),
  compareAtDollars: z.number().positive().nullable().optional(),
  stockCount: z.number().int().min(0).max(9999),
  shortDescription: z.string().trim().min(5, 'Short description is required').max(220),
  description: z.string().trim().min(5).max(2000).optional(),
  imageUrl: z.string().trim().min(1, 'Image path or URL is required').max(500),
  badge: z.string().trim().max(20).nullable().optional(),
  featured: z.boolean().optional(),
});

const productUpdateSchema = productCreateSchema.partial();

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

router.get('/stats', async (_req, res, next) => {
  try {
    const db = await getDb();
    const revenueRow = await db.queryOne(
      "SELECT COALESCE(SUM(total_cents), 0) AS total FROM orders WHERE status != 'Cancelled'"
    );
    const ordersRow = await db.queryOne('SELECT COUNT(*) AS count FROM orders');
    const productsRow = await db.queryOne('SELECT COUNT(*) AS count FROM products');
    const customersRow = await db.queryOne(
      "SELECT COUNT(*) AS count FROM users WHERE role = 'customer'"
    );
    const lowStockRow = await db.queryOne(
      'SELECT COUNT(*) AS count FROM products WHERE stock_count <= 10'
    );

    return res.json({
      stats: {
        totalRevenueCents: Number(revenueRow?.total ?? 0),
        totalOrders: Number(ordersRow?.count ?? 0),
        totalProducts: Number(productsRow?.count ?? 0),
        totalCustomers: Number(customersRow?.count ?? 0),
        lowStockCount: Number(lowStockRow?.count ?? 0),
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/products', async (_req, res, next) => {
  try {
    const db = await getDb();
    const rows = await db.query(`
      SELECT p.*, b.name AS brand_name, b.slug AS brand_slug
      FROM products p
      INNER JOIN brands b ON b.id = p.brand_id
      ORDER BY p.id DESC
    `);

    return res.json({
      products: rows.map((row) => ({
        id: Number(row.id),
        slug: row.slug,
        sku: row.sku,
        name: row.name,
        brandId: Number(row.brand_id),
        brandName: row.brand_name,
        category: row.category,
        priceCents: Number(row.price_cents),
        compareAtCents: row.compare_at_cents ? Number(row.compare_at_cents) : null,
        shortDescription: row.short_description,
        description: row.description,
        imageUrl: row.image_url,
        stockCount: Number(row.stock_count),
        badge: row.badge || null,
        featured: Boolean(row.featured),
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/products', async (req, res, next) => {
  try {
    const parsed = productCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid product fields.',
      });
    }

    const d = parsed.data;
    const db = await getDb();

    const skuUsed = await db.queryOne('SELECT id FROM products WHERE sku = ?', [d.sku.toUpperCase()]);
    if (skuUsed) {
      return res.status(409).json({ error: 'A product with this SKU already exists.' });
    }

    let slug = slugify(d.name);
    const slugUsed = await db.queryOne('SELECT id FROM products WHERE slug = ?', [slug]);
    if (slugUsed) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }

    const priceCents = Math.round(d.priceDollars * 100);
    const compareAtCents = d.compareAtDollars ? Math.round(d.compareAtDollars * 100) : null;

    const specs = {
      SKU: d.sku.toUpperCase(),
      Category: d.category,
      Warranty: '2 Years',
    };
    const highlights = [d.shortDescription, 'Ships factory sealed with 2-year warranty'];

    const created = await db.queryOne(
      `INSERT INTO products (
         slug, sku, name, brand_id, category, price_cents, compare_at_cents,
         short_description, description, specs_json, highlights_json,
         image_url, stock_count, rating, review_count, badge, featured
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 4.8, 1, ?, ?)
       RETURNING *`,
      [
        slug,
        d.sku.toUpperCase(),
        d.name,
        d.brandId,
        d.category,
        priceCents,
        compareAtCents,
        d.shortDescription,
        d.description || d.shortDescription,
        JSON.stringify(specs),
        JSON.stringify(highlights),
        d.imageUrl,
        d.stockCount,
        d.badge || null,
        d.featured ? 1 : 0,
      ]
    );

    return res.status(201).json({ id: Number(created.id), slug: created.slug });
  } catch (err) {
    return next(err);
  }
});

router.patch('/products/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid product ID.' });
    }

    const parsed = productUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid update fields.',
      });
    }

    const db = await getDb();
    const existing = await db.queryOne('SELECT * FROM products WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const d = parsed.data;
    const priceCents =
      d.priceDollars !== undefined ? Math.round(d.priceDollars * 100) : Number(existing.price_cents);
    const compareAtCents =
      d.compareAtDollars !== undefined
        ? d.compareAtDollars
          ? Math.round(d.compareAtDollars * 100)
          : null
        : existing.compare_at_cents;

    await db.execute(
      `UPDATE products SET
         name = ?,
         sku = ?,
         brand_id = ?,
         category = ?,
         price_cents = ?,
         compare_at_cents = ?,
         stock_count = ?,
         short_description = ?,
         description = ?,
         image_url = ?,
         badge = ?,
         featured = ?
       WHERE id = ?`,
      [
        d.name ?? existing.name,
        d.sku ? d.sku.toUpperCase() : existing.sku,
        d.brandId ?? Number(existing.brand_id),
        d.category ?? existing.category,
        priceCents,
        compareAtCents,
        d.stockCount ?? Number(existing.stock_count),
        d.shortDescription ?? existing.short_description,
        d.description ?? existing.description,
        d.imageUrl ?? existing.image_url,
        d.badge !== undefined ? d.badge || null : existing.badge,
        d.featured !== undefined ? (d.featured ? 1 : 0) : Number(existing.featured),
        id,
      ]
    );

    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid product ID.' });
    }

    const db = await getDb();
    await db.execute('DELETE FROM cart_items WHERE product_id = ?', [id]);
    await db.execute('UPDATE order_items SET product_id = NULL WHERE product_id = ?', [id]);
    const result = await db.execute('DELETE FROM products WHERE id = ?', [id]);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.get('/orders', async (_req, res, next) => {
  try {
    const db = await getDb();
    const rows = await db.query(`
      SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
      FROM orders o
      INNER JOIN users u ON u.id = o.user_id
      ORDER BY o.id DESC
    `);

    const orders = [];
    for (const row of rows) {
      const items = await db.query(
        'SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC',
        [row.id]
      );
      orders.push({
        id: Number(row.id),
        orderNumber: row.order_number,
        status: row.status,
        customerName: row.customer_name,
        customerEmail: row.customer_email,
        totalCents: Number(row.total_cents),
        paymentMethod: row.payment_method || 'Card (Test)',
        paymentStatus: row.payment_status || 'Paid',
        paymentRef: row.payment_ref || null,
        shipping: {
          name: row.shipping_name,
          address: row.shipping_address,
          city: row.shipping_city,
          postal: row.shipping_postal,
          country: row.shipping_country,
        },
        createdAt: row.created_at,
        items: items.map((i) => ({
          productName: i.product_name,
          productSku: i.product_sku,
          quantity: Number(i.quantity),
          unitPriceCents: Number(i.unit_price_cents),
        })),
      });
    }

    return res.json({ orders, statuses: ORDER_STATUSES });
  } catch (err) {
    return next(err);
  }
});

router.patch('/orders/:id/status', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const status = String(req.body?.status || '');
    if (!Number.isInteger(id) || id <= 0 || !ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid order status.' });
    }

    const db = await getDb();
    const result = await db.execute('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    return res.json({ ok: true, status });
  } catch (err) {
    return next(err);
  }
});

router.get('/customers', async (_req, res, next) => {
  try {
    const db = await getDb();
    const rows = await db.query(`
      SELECT
        u.id,
        u.full_name,
        u.email,
        u.role,
        u.avatar_url,
        u.phone,
        u.city,
        u.country,
        u.auth_provider,
        u.google_id,
        u.google_email,
        u.telegram_id,
        u.telegram_username,
        u.created_at,
        COALESCE(os.order_count, 0) AS order_count,
        COALESCE(os.total_spent_cents, 0) AS total_spent_cents
      FROM users u
      LEFT JOIN (
        SELECT
          user_id,
          COUNT(*) AS order_count,
          COALESCE(
            SUM(CASE WHEN status != 'Cancelled' THEN total_cents ELSE 0 END),
            0
          ) AS total_spent_cents
        FROM orders
        GROUP BY user_id
      ) os ON os.user_id = u.id
      ORDER BY CASE WHEN u.role = 'customer' THEN 0 ELSE 1 END, u.id DESC
    `);

    return res.json({
      customers: rows.map((row) => ({
        id: Number(row.id),
        fullName: row.full_name,
        email: row.email,
        role: row.role,
        avatarUrl: row.avatar_url || null,
        phone: row.phone || '',
        city: row.city || '',
        country: row.country || 'United States',
        authProvider: row.auth_provider || 'email',
        googleLinked: Boolean(row.google_id),
        googleEmail: row.google_email || null,
        telegramLinked: Boolean(row.telegram_id),
        telegramUsername: row.telegram_username || null,
        orderCount: Number(row.order_count ?? 0),
        totalSpentCents: Number(row.total_spent_cents ?? 0),
        createdAt: row.created_at,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
