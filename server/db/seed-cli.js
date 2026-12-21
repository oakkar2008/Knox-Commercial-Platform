import 'dotenv/config';
import { getDb } from './database.js';
import { seedDatabase } from './seedData.js';

async function main() {
  const db = await getDb();
  await seedDatabase(db);
  const count = await db.queryOne('SELECT COUNT(*) AS count FROM products');
  console.log(`Knox database initialized (${db.dialect}) with ${count?.count ?? 0} products.`);
  process.exit(0);
}

main().catch((err) => {
  console.error('Failed to seed database:', err);
  process.exit(1);
});
