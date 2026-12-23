import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { getDb } from './db/index.js';
import { seedDatabase } from './db/seed.js';
import { attachUser } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import oauthRoutes from './routes/oauth.js';
import productRoutes from './routes/products.js';
import cartRoutes from './routes/cart.js';
import orderRoutes from './routes/orders.js';
import paymentRoutes from './routes/payments.js';
import adminRoutes from './routes/admin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const PORT = Number(process.env.PORT || 4000);

async function start() {
  const db = await getDb();
  await seedDatabase(db);

  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
  app.use(cors({ origin: process.env.CLIENT_URL || true, credentials: true }));
  app.use(express.json({ limit: '3mb' }));
  app.use(cookieParser());
  app.use(attachUser);

  app.get('/api/health', async (_req, res) => {
    const count = await db.queryOne('SELECT COUNT(*) AS count FROM products');
    res.json({
      status: 'ok',
      database: db.dialect,
      products: Number(count?.count ?? 0),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/auth/oauth', oauthRoutes);
  app.use('/api', productRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/admin', adminRoutes);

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
    console.error('[Server Error]', err);
    res.status(500).json({ error: 'Something went wrong on the server.' });
  });

  app.listen(PORT, () => {
    console.log(`Knox server running on http://localhost:${PORT} (${db.dialect})`);
  });
}

start().catch((err) => {
  console.error('Could not start Knox server:', err);
  process.exit(1);
});
