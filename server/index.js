import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { getDb } from './db/database.js';
import { seedDatabase } from './db/seedData.js';
import { attachUser } from './utils/auth.js';
import authRoutes from './routes/auth.js';
import catalogRoutes from './routes/catalog.js';
import cartRoutes from './routes/cart.js';
import ordersRoutes from './routes/orders.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const PORT = Number(process.env.PORT || 4000);

async function startServer() {
  const db = await getDb();
  await seedDatabase(db);

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  app.use(
    cors({
      origin: process.env.CLIENT_URL || true,
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(attachUser);

  app.get('/api/health', async (_req, res) => {
    const productCount = await db.queryOne('SELECT COUNT(*) AS count FROM products');
    return res.json({
      status: 'ok',
      service: 'knox-commerce',
      database: db.dialect,
      products: Number(productCount?.count ?? 0),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api', catalogRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/orders', ordersRoutes);

  if (fs.existsSync(PUBLIC_DIR)) {
    app.use('/images', express.static(path.join(PUBLIC_DIR, 'images'), { maxAge: '7d' }));
  }

  if (fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    console.error('[Knox API Error]', err);
    return res.status(500).json({
      error: 'An unexpected server error occurred. Please try again.',
    });
  });

  app.listen(PORT, () => {
    console.log(`Knox server listening on http://localhost:${PORT} (DB: ${db.dialect})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Knox server:', err);
  process.exit(1);
});
