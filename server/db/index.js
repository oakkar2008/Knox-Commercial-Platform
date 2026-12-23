import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

let db = null;

function toPgPlaceholders(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

class SqliteDB {
  constructor(filePath) {
    this.dialect = 'sqlite';
    this.filePath = filePath;
    this.conn = null;
  }

  async connect() {
    const folder = path.dirname(this.filePath);
    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
    }
    const { DatabaseSync } = await import('node:sqlite');
    this.conn = new DatabaseSync(this.filePath);
    this.conn.exec('PRAGMA foreign_keys = ON;');
    this.conn.exec('PRAGMA journal_mode = WAL;');
  }

  async query(sql, params = []) {
    return this.conn.prepare(sql).all(...params);
  }

  async queryOne(sql, params = []) {
    return this.conn.prepare(sql).get(...params) ?? null;
  }

  async execute(sql, params = []) {
    const result = this.conn.prepare(sql).run(...params);
    return {
      changes: Number(result.changes ?? 0),
      lastInsertRowid: result.lastInsertRowid ? Number(result.lastInsertRowid) : null,
    };
  }

  async execRaw(sql) {
    this.conn.exec(sql);
  }
}

class PostgresDB {
  constructor(connectionString) {
    this.dialect = 'postgres';
    this.connectionString = connectionString;
    this.pool = null;
  }

  async connect() {
    const pg = await import('pg');
    const Pool = pg.default?.Pool ?? pg.Pool;
    const isLocal =
      this.connectionString.includes('localhost') ||
      this.connectionString.includes('127.0.0.1');

    this.pool = new Pool({
      connectionString: this.connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
    await this.pool.query('SELECT 1');
  }

  async query(sql, params = []) {
    const res = await this.pool.query(toPgPlaceholders(sql), params);
    return res.rows;
  }

  async queryOne(sql, params = []) {
    const rows = await this.query(sql, params);
    return rows[0] ?? null;
  }

  async execute(sql, params = []) {
    const res = await this.pool.query(toPgPlaceholders(sql), params);
    return {
      changes: res.rowCount ?? 0,
      lastInsertRowid: res.rows?.[0]?.id ? Number(res.rows[0].id) : null,
    };
  }

  async execRaw(sql) {
    await this.pool.query(sql);
  }
}

async function runColumnMigrations(conn) {
  const migrations = [
    ['orders', 'payment_method', "TEXT NOT NULL DEFAULT 'Card (Test)'"],
    ['orders', 'payment_status', "TEXT NOT NULL DEFAULT 'Paid'"],
    ['orders', 'payment_ref', 'TEXT'],
    ['users', 'avatar_url', 'TEXT'],
    ['users', 'phone', 'TEXT'],
    ['users', 'address_line', 'TEXT'],
    ['users', 'city', 'TEXT'],
    ['users', 'postal_code', 'TEXT'],
    ['users', 'country', "TEXT DEFAULT 'United States'"],
    ['users', 'bio', 'TEXT'],
    ['users', 'auth_provider', "TEXT NOT NULL DEFAULT 'email'"],
    ['users', 'google_id', 'TEXT'],
    ['users', 'google_email', 'TEXT'],
    ['users', 'telegram_id', 'TEXT'],
    ['users', 'telegram_username', 'TEXT'],
  ];

  for (const [table, col, def] of migrations) {
    try {
      await conn.execRaw(`ALTER TABLE ${table} ADD COLUMN ${col} ${def};`);
    } catch {
      // Column already exists
    }
  }
}

async function setupTables(conn) {
  const idType =
    conn.dialect === 'postgres' ? 'SERIAL PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
  const nowDefault =
    conn.dialect === 'postgres'
      ? 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP'
      : "TEXT DEFAULT (datetime('now'))";

  const statements = [
    `CREATE TABLE IF NOT EXISTS users (
      id ${idType},
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      avatar_url TEXT,
      phone TEXT,
      address_line TEXT,
      city TEXT,
      postal_code TEXT,
      country TEXT DEFAULT 'United States',
      bio TEXT,
      auth_provider TEXT NOT NULL DEFAULT 'email',
      google_id TEXT,
      google_email TEXT,
      telegram_id TEXT,
      telegram_username TEXT,
      created_at ${nowDefault}
    );`,
    `CREATE TABLE IF NOT EXISTS brands (
      id ${idType},
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      origin TEXT NOT NULL,
      specialty TEXT NOT NULL,
      founded_year INTEGER NOT NULL,
      featured INTEGER NOT NULL DEFAULT 1
    );`,
    `CREATE TABLE IF NOT EXISTS products (
      id ${idType},
      slug TEXT NOT NULL UNIQUE,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      brand_id INTEGER NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
      category TEXT NOT NULL,
      price_cents INTEGER NOT NULL,
      compare_at_cents INTEGER,
      short_description TEXT NOT NULL,
      description TEXT NOT NULL,
      specs_json TEXT NOT NULL,
      highlights_json TEXT NOT NULL,
      image_url TEXT NOT NULL,
      stock_count INTEGER NOT NULL DEFAULT 25,
      rating REAL NOT NULL DEFAULT 4.8,
      review_count INTEGER NOT NULL DEFAULT 24,
      badge TEXT,
      featured INTEGER NOT NULL DEFAULT 0,
      created_at ${nowDefault}
    );`,
    `CREATE TABLE IF NOT EXISTS cart_items (
      id ${idType},
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL DEFAULT 1,
      updated_at ${nowDefault},
      UNIQUE(user_id, product_id)
    );`,
    `CREATE TABLE IF NOT EXISTS orders (
      id ${idType},
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'Confirmed',
      subtotal_cents INTEGER NOT NULL,
      shipping_cents INTEGER NOT NULL,
      tax_cents INTEGER NOT NULL,
      total_cents INTEGER NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'Card (Test)',
      payment_status TEXT NOT NULL DEFAULT 'Paid',
      payment_ref TEXT,
      shipping_name TEXT NOT NULL,
      shipping_email TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      shipping_city TEXT NOT NULL,
      shipping_postal TEXT NOT NULL,
      shipping_country TEXT NOT NULL,
      created_at ${nowDefault}
    );`,
    `CREATE TABLE IF NOT EXISTS order_items (
      id ${idType},
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
      product_name TEXT NOT NULL,
      product_sku TEXT NOT NULL,
      product_image TEXT NOT NULL,
      unit_price_cents INTEGER NOT NULL,
      quantity INTEGER NOT NULL
    );`,
    `CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);`,
    `CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand_id);`,
    `CREATE INDEX IF NOT EXISTS idx_cart_user ON cart_items(user_id);`,
    `CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);`,
  ];

  for (const sql of statements) {
    await conn.execRaw(sql);
  }

  await runColumnMigrations(conn);
}

export async function getDb() {
  if (db) return db;

  const url = process.env.DATABASE_URL?.trim();
  if (url && (url.startsWith('postgres://') || url.startsWith('postgresql://'))) {
    db = new PostgresDB(url);
  } else {
    db = new SqliteDB(path.join(ROOT_DIR, 'data', 'knox.db'));
  }

  await db.connect();
  await setupTables(db);
  return db;
}
