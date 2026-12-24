import { fileURLToPath } from 'node:url';
import { hashPassword } from '../utils/security.js';
import { BRANDS, PRODUCTS } from './catalog.js';

export { BRANDS, PRODUCTS };

export async function seedDatabase(db) {
  for (const brand of BRANDS) {
    await db.execute(
      `INSERT INTO brands (slug, name, tagline, origin, specialty, founded_year, featured)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (slug) DO UPDATE SET
         name = excluded.name,
         tagline = excluded.tagline,
         origin = excluded.origin,
         specialty = excluded.specialty,
         founded_year = excluded.founded_year,
         featured = excluded.featured`,
      [
        brand.slug,
        brand.name,
        brand.tagline,
        brand.origin,
        brand.specialty,
        brand.founded_year,
        brand.featured,
      ]
    );
  }

  const brandRows = await db.query('SELECT id, slug FROM brands');
  const brandIds = new Map(brandRows.map((row) => [row.slug, Number(row.id)]));

  for (const item of PRODUCTS) {
    const brandId = brandIds.get(item.brandSlug);
    if (!brandId) continue;

    await db.execute(
      `INSERT INTO products (
         slug, sku, name, brand_id, category, price_cents, compare_at_cents,
         short_description, description, specs_json, highlights_json,
         image_url, stock_count, rating, review_count, badge, featured
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (slug) DO UPDATE SET
         sku = excluded.sku,
         name = excluded.name,
         brand_id = excluded.brand_id,
         category = excluded.category,
         price_cents = excluded.price_cents,
         compare_at_cents = excluded.compare_at_cents,
         short_description = excluded.short_description,
         description = excluded.description,
         specs_json = excluded.specs_json,
         highlights_json = excluded.highlights_json,
         image_url = excluded.image_url,
         rating = excluded.rating,
         review_count = excluded.review_count,
         badge = excluded.badge,
         featured = excluded.featured`,
      [
        item.slug,
        item.sku,
        item.name,
        brandId,
        item.category,
        item.price_cents,
        item.compare_at_cents,
        item.short_description,
        item.description,
        JSON.stringify(item.specs),
        JSON.stringify(item.highlights),
        item.image_url,
        item.stock_count,
        item.rating,
        item.review_count,
        item.badge,
        item.featured,
      ]
    );
  }

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@knox-store.com').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'AdminKnox2026!';
  const existingAdmin = await db.queryOne('SELECT id FROM users WHERE email = ?', [adminEmail]);
  if (!existingAdmin) {
    await db.execute(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES (?, ?, ?, 'admin')`,
      ['Knox Admin', adminEmail, hashPassword(adminPassword)]
    );
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { default: dotenv } = await import('dotenv');
  dotenv.config();
  const { getDb } = await import('./index.js');
  const db = await getDb();
  await seedDatabase(db);
  const row = await db.queryOne('SELECT COUNT(*) AS count FROM products');
  console.log(`Seeded ${row?.count ?? 0} products (${db.dialect}).`);
  process.exit(0);
}
