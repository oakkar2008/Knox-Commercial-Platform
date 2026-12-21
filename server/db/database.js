import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

let dbInstance = null;

function convertPlaceholdersToPg(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

class SqliteAdapter {
  constructor(dbPath) {
    this.dialect = 'sqlite';
    this.dbPath = dbPath;
    this.db = null;
  }

  async connect() {
    const dir = path.dirname(this.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const { DatabaseSync } = await import('node:sqlite');
    this.db = new DatabaseSync(this.dbPath);
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec('PRAGMA journal_mode = WAL;');
  }

  async query(sql, params = []) {
    const stmt = this.db.prepare(sql);
    return stmt.all(...params);
  }

  async queryOne(sql, params = []) {
    const stmt = this.db.prepare(sql);
    const row = stmt.get(...params);
    return row ?? null;
  }

  async execute(sql, params = []) {
    const stmt = this.db.prepare(sql);
    const result = stmt.run(...params);
    return {
      changes: Number(result.changes ?? 0),
      lastInsertRowid: result.lastInsertRowid ? Number(result.lastInsertRowid) : null,
    };
  }

  async execRaw(sql) {
    this.db.exec(sql);
  }
}

class PostgresAdapter {
  constructor(connectionString) {
    this.dialect = 'postgres';
    this.connectionString = connectionString;
    this.pool = null;
  }

  async connect() {
    const pg = await import('pg');
    const Pool = pg.default?.Pool ?? pg.Pool;
    const isLocalhost =
      this.connectionString.includes('localhost') ||
      this.connectionString.includes('127.0.0.1');

    this.pool = new Pool({
      connectionString: this.connectionString,
      ssl: isLocalhost ? false : { rejectUnauthorized: false },
    });
    await this.pool.query('SELECT 1');
  }

  async query(sql, params = []) {
    const pgSql = convertPlaceholdersToPg(sql);
    const res = await this.pool.query(pgSql, params);
    return res.rows;
  }

  async queryOne(sql, params = []) {
    const rows = await this.query(sql, params);
    return rows[0] ?? null;
  }

  async execute(sql, params = []) {
    const pgSql = convertPlaceholdersToPg(sql);
    const res = await this.pool.query(pgSql, params);
    return {
      changes: res.rowCount ?? 0,
      lastInsertRowid: res.rows?.[0]?.id ? Number(res.rows[0].id) : null,
    };
  }

  async execRaw(sql) {
    await this.pool.query(sql);
  }
}

export async function getDb() {
  if (dbInstance) {
    return dbInstance;
  }

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl && (databaseUrl.startsWith('postgres://') || databaseUrl.startsWith('postgresql://'))) {
    const pgAdapter = new PostgresAdapter(databaseUrl);
    await pgAdapter.connect();
    dbInstance = pgAdapter;
  } else {
    const dbPath = path.join(ROOT_DIR, 'data', 'knox.db');
    const sqliteAdapter = new SqliteAdapter(dbPath);
    await sqliteAdapter.connect();
    dbInstance = sqliteAdapter;
  }

  await initSchema(dbInstance);
  return dbInstance;
}

async function initSchema(db) {
  const idCol =
    db.dialect === 'postgres'
      ? 'SERIAL PRIMARY KEY'
      : 'INTEGER PRIMARY KEY AUTOINCREMENT';

  const timestampDefault =
    db.dialect === 'postgres'
      ? 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP'
      : "TEXT DEFAULT (datetime('now'))";

  const schemaStatements = [
    `CREATE TABLE IF NOT EXISTS users (
      id ${idCol},
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      created_at ${timestampDefault}
    );`,
    `CREATE TABLE IF NOT EXISTS brands (
      id ${idCol},
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      origin TEXT NOT NULL,
      specialty TEXT NOT NULL,
      founded_year INTEGER NOT NULL,
      featured INTEGER NOT NULL DEFAULT 1
    );`,
    `CREATE TABLE IF NOT EXISTS products (
      id ${idCol},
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
      created_at ${timestampDefault}
    );`,
    `CREATE TABLE IF NOT EXISTS cart_items (
      id ${idCol},
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL DEFAULT 1,
      updated_at ${timestampDefault},
      UNIQUE(user_id, product_id)
    );`,
    `CREATE TABLE IF NOT EXISTS orders (
      id ${idCol},
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'Confirmed',
      subtotal_cents INTEGER NOT NULL,
      shipping_cents INTEGER NOT NULL,
      tax_cents INTEGER NOT NULL,
      total_cents INTEGER NOT NULL,
      shipping_name TEXT NOT NULL,
      shipping_email TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      shipping_city TEXT NOT NULL,
      shipping_postal TEXT NOT NULL,
      shipping_country TEXT NOT NULL,
      created_at ${timestampDefault}
    );`,
    `CREATE TABLE IF NOT EXISTS order_items (
      id ${idCol},
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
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

  for (const statement of schemaStatements) {
    await db.execRaw(statement);
  }
}
