import { Router } from 'express';
import { getDb } from '../db/index.js';

const router = Router();

function formatProduct(row) {
  let specs = {};
  let highlights = [];
  try {
    specs = JSON.parse(row.specs_json || '{}');
  } catch {
    specs = {};
  }
  try {
    highlights = JSON.parse(row.highlights_json || '[]');
  } catch {
    highlights = [];
  }

  return {
    id: Number(row.id),
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    category: row.category,
    priceCents: Number(row.price_cents),
    compareAtCents: row.compare_at_cents ? Number(row.compare_at_cents) : null,
    shortDescription: row.short_description,
    description: row.description,
    specs,
    highlights,
    imageUrl: row.image_url,
    stockCount: Number(row.stock_count),
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    badge: row.badge || null,
    featured: Boolean(row.featured),
    brand: {
      id: Number(row.brand_id),
      slug: row.brand_slug,
      name: row.brand_name,
      origin: row.brand_origin,
      tagline: row.brand_tagline,
    },
  };
}

router.get('/brands', async (_req, res, next) => {
  try {
    const db = await getDb();
    const rows = await db.query(`
      SELECT
        b.id, b.slug, b.name, b.tagline, b.origin,
        b.specialty, b.founded_year, b.featured,
        COUNT(p.id) AS product_count
      FROM brands b
      LEFT JOIN products p ON p.brand_id = b.id
      GROUP BY b.id, b.slug, b.name, b.tagline, b.origin, b.specialty, b.founded_year, b.featured
      ORDER BY b.id ASC
    `);

    const brands = rows.map((row) => ({
      id: Number(row.id),
      slug: row.slug,
      name: row.name,
      tagline: row.tagline,
      origin: row.origin,
      specialty: row.specialty,
      foundedYear: Number(row.founded_year),
      featured: Boolean(row.featured),
      productCount: Number(row.product_count ?? 0),
    }));

    return res.json({ brands });
  } catch (err) {
    return next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const db = await getDb();
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();
    const brand = String(req.query.brand || '').trim().toLowerCase();
    const sort = String(req.query.sort || 'featured').trim();
    const featuredOnly = req.query.featured === 'true';

    const where = [];
    const params = [];

    if (q) {
      const like = `%${q}%`;
      where.push(`(
        LOWER(p.name) LIKE ? OR
        LOWER(p.sku) LIKE ? OR
        LOWER(p.category) LIKE ? OR
        LOWER(p.short_description) LIKE ? OR
        LOWER(p.description) LIKE ? OR
        LOWER(b.name) LIKE ?
      )`);
      params.push(like, like, like, like, like, like);
    }

    if (category && category !== 'All') {
      where.push('p.category = ?');
      params.push(category);
    }

    if (brand && brand !== 'all') {
      where.push('b.slug = ?');
      params.push(brand);
    }

    if (featuredOnly) {
      where.push('p.featured = 1');
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

    const sortMap = {
      featured: 'ORDER BY p.featured DESC, p.rating DESC, p.id ASC',
      price_asc: 'ORDER BY p.price_cents ASC, p.id ASC',
      price_desc: 'ORDER BY p.price_cents DESC, p.id ASC',
      rating: 'ORDER BY p.rating DESC, p.review_count DESC',
      newest: 'ORDER BY p.id DESC',
    };
    const orderBy = sortMap[sort] || sortMap.featured;

    const rows = await db.query(
      `SELECT
         p.*,
         b.slug AS brand_slug,
         b.name AS brand_name,
         b.origin AS brand_origin,
         b.tagline AS brand_tagline
       FROM products p
       INNER JOIN brands b ON b.id = p.brand_id
       ${whereSql}
       ${orderBy}`,
      params
    );

    const categoryRows = await db.query(
      'SELECT category, COUNT(*) AS count FROM products GROUP BY category ORDER BY category ASC'
    );

    return res.json({
      products: rows.map(formatProduct),
      total: rows.length,
      categories: categoryRows.map((c) => ({
        name: c.category,
        count: Number(c.count),
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/products/:slug', async (req, res, next) => {
  try {
    const db = await getDb();
    const row = await db.queryOne(
      `SELECT
         p.*,
         b.slug AS brand_slug,
         b.name AS brand_name,
         b.origin AS brand_origin,
         b.tagline AS brand_tagline
       FROM products p
       INNER JOIN brands b ON b.id = p.brand_id
       WHERE p.slug = ?`,
      [req.params.slug]
    );

    if (!row) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const relatedRows = await db.query(
      `SELECT
         p.*,
         b.slug AS brand_slug,
         b.name AS brand_name,
         b.origin AS brand_origin,
         b.tagline AS brand_tagline
       FROM products p
       INNER JOIN brands b ON b.id = p.brand_id
       WHERE p.id != ? AND (p.category = ? OR p.brand_id = ?)
       ORDER BY p.featured DESC, p.rating DESC
       LIMIT 4`,
      [row.id, row.category, row.brand_id]
    );

    return res.json({
      product: formatProduct(row),
      related: relatedRows.map(formatProduct),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
