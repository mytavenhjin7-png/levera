// LEVERA — copy this computer's shop into the live (hosted) database.
//   DATABASE_URL="mysql://user:pass@host:4000/levera?ssl=true" npm run db:push
// 1. exports the local MySQL (Laragon) to data/levera-seed.sql (brands, products, photos, prices, settings, reviews);
// 2. connects to DATABASE_URL, creates the tables if they are missing, and loads the export:
//    an empty database gets everything; a live one is updated (orders, customers and subscribers are never touched).
// Run it after adding products locally; the website itself redeploys on every git push.
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = process.env.DATABASE_URL || process.env.MYSQL_URL;
if (!target) { console.error('Set DATABASE_URL to the live database first, e.g.\n  DATABASE_URL="mysql://user:pass@host:4000/levera?ssl=true" npm run db:push'); process.exit(1); }

// 1. export the local database (run without DATABASE_URL so it reads Laragon)
const local = { ...process.env }; delete local.DATABASE_URL; delete local.MYSQL_URL;
execFileSync(process.execPath, [join(ROOT, 'tools', 'export-db.mjs')], { env: local, stdio: 'inherit' });

// 2. load it into the live database
const dbm = await import('../server/db.mjs');
await dbm.ready;                                   // creates tables; an empty database loads the export here
const before = (await dbm.db.get('SELECT COUNT(*) n FROM products')).n;
const r = await dbm.applySeed();                   // a live database: update brands/products/settings, keep orders
console.log('Live database:', before ? 'updated' : 'filled', '—', JSON.stringify(r || {}));
process.exit(0);
