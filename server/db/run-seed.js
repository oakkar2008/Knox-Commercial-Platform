import 'dotenv/config';
import { getDb } from './index.js';
import { seedDatabase } from './seed.js';

async function run() {
  const db = await getDb();
  await seedDatabase(db);
  const row = await db.queryOne('SELECT COUNT(*) AS count FROM products');
  console.log(`Database ready (${db.dialect}): ${row?.count ?? 0} products seeded.`);
  process.exit(0);
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
