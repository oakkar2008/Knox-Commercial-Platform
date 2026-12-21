import { Router } from 'express';
import { getDb } from '../db/database.js';

const router = Router();

function mapProduct(row) {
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
        b.id,
        b.slug,
        b.name,
        b.tagline,
        b.origin,
        b.specialty,
        b.founded_year,
        b.featured,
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
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;

    const conditions = [];
    const params = [];

    if (q) {
      const pattern = `%${q}%`;
      conditions.push(`(
        LOWER(p.name) LIKE ? OR
        LOWER(p.sku) LIKE ? OR
        LOWER(p.category) LIKE ? OR
        LOWER(p.short_description) LIKE ? OR
        LOWER(p.description) LIKE ? OR
        LOWER(b.name) LIKE ?
      )`);
      params.push(pattern, pattern, pattern, pattern, pattern, pattern);
    }

    if (category && category !== 'All') {
      conditions.push('p.category = ?');
      params.push(category);
    }

    if (brand && brand !== 'all') {
      conditions.push('b.slug = ?');
      params.push(brand);
    }

    if (featuredOnly) {
      conditions.push('p.featured = 1');
    }

    if (minPrice !== null && !Number.isNaN(minPrice)) {
      conditions.push('p.price_cents >= ?');
      params.push(Math.round(minPrice * 100));
    }

    if (maxPrice !== null && !Number.isNaN(maxPrice)) {
      conditions.push('p.price_cents <= ?');
      params.push(Math.round(maxPrice * 100));
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderBy = 'ORDER BY p.featured DESC, p.rating DESC, p.id ASC';
    if (sort === 'price_asc') orderBy = 'ORDER BY p.price_cents ASC, p.id ASC';
    else if (sort === 'price_desc') orderBy = 'ORDER BY p.price_cents DESC, p.id ASC';
    else if (sort === 'rating') orderBy = 'ORDER BY p.rating DESC, p.review_count DESC';
    else if (sort === 'newest') orderBy = 'ORDER BY p.id DESC';

    const rows = await db.query(
      `SELECT
         p.*,
         b.slug AS brand_slug,
         b.name AS brand_name,
         b.origin AS brand_origin,
         b.tagline AS brand_tagline
       FROM products p
       INNER JOIN brands b ON b.id = p.brand_id
       ${whereClause}
       ${orderBy}`,
      params
    );

    const categoryRows = await db.query(
      'SELECT category, COUNT(*) AS count FROM products GROUP BY category ORDER BY category ASC'
    );

    return res.json({
      products: rows.map(mapProduct),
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
      product: mapProduct(row),
      related: relatedRows.map(mapProduct),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
