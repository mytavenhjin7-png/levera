// LEVERA — the −40°C Winter Edit: adds cold-weather pieces (parkas, expedition down, insulated boots, toques,
// base layers) and gives each one real photos before it goes live.
//   node tools/add-arctic.mjs            (server running: npm start, in another terminal)
//   node tools/add-arctic.mjs --dry      → only list what would be added
// What it does, per piece:
//   1. skips it if the shop already has the same brand + name;
//   2. creates it through the admin API (price = the usual formula from the Dewu ¥ estimate), hidden for now;
//   3. boots: tries StockX's 360° set (36 frames) for the listed StockX names — when it exists, the 5 photos come
//      from it and the piece gets the 360° turntable + Inspect (assets/spin.json);
//   4. everything else (and boots without a 360°): tools/fetch-photos.mjs --id <id> finds real product photos;
//   5. only pieces that ended up with a photo are switched on. The rest stay hidden — add photos in admin → Бараа.
// Prices are Dewu (得物) ESTIMATES in ¥ like the rest of the catalogue: check the live price before confirming an order.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const API = process.env.API || 'http://localhost:8787';
const DRY = process.argv.includes('--dry');
const SPIN = join(ROOT, 'assets', 'spin.json');
const tokF = join(ROOT, 'data', 'admin-token.txt');
const TOKEN = process.env.ADMIN_TOKEN || (existsSync(tokF) ? readFileSync(tokF, 'utf8').trim() : (readFileSync(join(ROOT, 'server', '.env'), 'utf8').match(/ADMIN_TOKEN=(.*)/) || [])[1]?.trim());
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

// brands that are not in the shop yet
const NEW = {
  sorel: { name: 'Sorel', city_en: 'Portland', city_mn: 'Портланд', blurb_en: 'Caribou and Joan of Arctic — boots rated for deep cold since 1962.', blurb_mn: '1962 оноос хойш хүйтэнд зориулсан гутал — Caribou, Joan of Arctic.', tier: 'street' },
  baffin: { name: 'Baffin', city_en: 'Stoney Creek', city_mn: 'Стоуни Крийк', blurb_en: 'Canadian expedition boots built for the Arctic.', blurb_mn: 'Арктикт зориулсан Канадын экспедицийн гутал.', tier: 'street' }
};
// [brand, model, type, Dewu ¥ (estimate), colour EN, colour MN, StockX 360° names to try (boots)]
const PLAN = [
  // expedition parkas & down
  ['canada-goose', 'Snow Mantra Parka', 'puffer', 14500, 'Black', 'Хар'],
  ['canada-goose', 'Langford Parka', 'puffer', 9800, 'Black', 'Хар'],
  ['canada-goose', 'Chateau Parka', 'puffer', 8900, 'Navy', 'Хар хөх'],
  ['canada-goose', 'Wyndham Parka', 'puffer', 8200, 'Black', 'Хар'],
  ['canada-goose', 'Trillium Parka (Women)', 'puffer', 9500, 'Black', 'Хар'],
  ['canada-goose', 'Crofton Puffer', 'puffer', 5200, 'Black', 'Хар'],
  ['canada-goose', 'Arctic Toque', 'beanie', 1100, 'Black', 'Хар'],
  ['moncler', 'Maya 70 Down Jacket', 'puffer', 13500, 'Black', 'Хар'],
  ['moncler', 'Montgenevre Down Jacket', 'puffer', 11800, 'Black', 'Хар'],
  ['moncler', 'Wool Beanie', 'beanie', 1800, 'Black', 'Хар'],
  ['the-north-face', 'Arctic Parka (Women)', 'puffer', 2600, 'Black', 'Хар'],
  ['the-north-face', 'McMurdo Parka', 'puffer', 2400, 'Summit Navy', 'Хар хөх'],
  ['the-north-face', 'Himalayan Down Parka', 'puffer', 2700, 'Summit Gold', 'Алтан шар'],
  ['the-north-face', 'Salty Dog Beanie', 'beanie', 250, 'Black', 'Хар'],
  ['arcteryx', 'Thorium SV Parka', 'puffer', 4200, 'Black', 'Хар'],
  ['arcteryx', 'Therme Parka', 'puffer', 4600, 'Black', 'Хар'],
  ['arcteryx', 'Macai Jacket', 'puffer', 7200, 'Black', 'Хар'],
  ['arcteryx', 'Bird Head Toque', 'beanie', 400, 'Black', 'Хар'],
  ['columbia', 'Marquam Peak Fusion Parka', 'puffer', 1600, 'Black', 'Хар'],
  // base layer
  ['uniqlo', 'HEATTECH Ultra Warm Crew Neck T-Shirt', 'longsleeve', 129, 'Black', 'Хар'],
  ['uniqlo', 'HEATTECH Ultra Warm Crew Neck T-Shirt', 'longsleeve', 129, 'Dark Gray', 'Бараан саарал'],
  // insulated boots
  ['sorel', 'Caribou Boot', 'boot', 1300, 'Buff', 'Шаргал', ['Sorel-Caribou-Buff', 'Sorel-Caribou-Boot-Buff']],
  ['sorel', 'Caribou Boot', 'boot', 1300, 'Black', 'Хар', ['Sorel-Caribou-Black', 'Sorel-Caribou-Boot-Black']],
  ['sorel', 'Joan of Arctic Next (Women)', 'boot', 1500, 'Black', 'Хар', ['Sorel-Joan-of-Arctic-Next-Black-Womens']],
  ['sorel', 'Buxton Lace Boot', 'boot', 1000, 'Black', 'Хар', ['Sorel-Buxton-Lace-Black']],
  ['baffin', 'Impact Boot', 'boot', 2200, 'Black', 'Хар'],
  ['baffin', 'Apex Boot', 'boot', 2300, 'Black', 'Хар'],
  ['ugg', 'Butte Boot', 'boot', 1500, 'Black', 'Хар', ['UGG-Butte-Boot-Black', 'UGG-Butte-Black']],
  ['ugg', 'Adirondack III Boot (Women)', 'boot', 1400, 'Black', 'Хар', ['UGG-Adirondack-III-Black-Womens', 'UGG-Adirondack-Boot-III-Black-Womens']],
  ['ugg', 'Classic Tall II Boot (Women)', 'boot', 1300, 'Chestnut', 'Хүрэн', ['UGG-Classic-Tall-II-Boot-Chestnut-Womens', 'UGG-Classic-Tall-II-Chestnut-Womens']],
  ['columbia', 'Bugaboot Celsius', 'boot', 900, 'Black', 'Хар', ['Columbia-Bugaboot-Celsius-Black']],
  ['the-north-face', 'Chilkat V 400 Waterproof Boot', 'boot', 900, 'Brown', 'Бор', ['The-North-Face-Chilkat-V-400-Waterproof-Brown']],
  ['salomon', 'Toundra Pro CSWP', 'boot', 1600, 'Black', 'Хар', ['Salomon-Toundra-Pro-CSWP-Black']]
];

const call = async (path, body, method = 'POST') => {
  const r = await fetch(API + path, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + TOKEN }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(path + ': ' + (j.error || r.status)); return j;
};
const has360 = async b => { for (const n of ['01', '36']) { const r = await fetch(`https://images.stockx.com/360/${b}/Images/${b}/Lv2/img${n}.jpg?w=40`, { headers: { 'User-Agent': UA } }).catch(() => null); if (!r || !r.ok) return false; } return true; };
const frame = (b, n) => `https://images.stockx.com/360/${b}/Images/${b}/Lv2/img${String(n).padStart(2, '0')}.jpg?fit=fill&bg=FFFFFF&w=800&h=1000&fm=webp&trim=color&trim-tol=25&pad=40&q=80`;

if (!TOKEN) { console.error('Admin token not found (data/admin-token.txt or ADMIN_TOKEN).'); process.exit(1); }
let cat;
try { cat = await (await fetch(API + '/api/catalog')).json(); } catch (e) { console.error('Start the server first: npm start   (' + e.message + ')'); process.exit(1); }
const have = new Set(cat.products.map(p => p.b + '|' + p.en.toLowerCase()));
const brands = new Set(cat.brands.map(b => b.slug));
const spin = existsSync(SPIN) ? JSON.parse(readFileSync(SPIN, 'utf8')) : {};
const dbm = await import('../server/db.mjs'); await dbm.ready;
const made = [], live = [], hidden = [];

for (const [brand, model, type, cny, colour, colourMn, stockx] of PLAN) {
  const name = model + ' — ' + colour;
  if (have.has(brand + '|' + name.toLowerCase())) { console.log('  = have', brand, name); continue; }
  if (DRY) { console.log('  + would add', brand, name, '¥' + cny); continue; }
  const body = { type, model, colour, colour_mn: colourMn, cny, sizes: [] };
  if (brands.has(brand)) body.brand_slug = brand; else if (NEW[brand]) body.new_brand = NEW[brand]; else { console.log('  ! unknown brand', brand); continue; }
  const p = await call('/api/admin/products', body);
  brands.add(p.brand_slug);
  await call('/api/admin/products/' + encodeURIComponent(p.id), { active: false, name_mn: model + ' — ' + colourMn }, 'PATCH');
  made.push(p.id); console.log('  +', p.id, '₮' + Number(p.price_mnt || 0).toLocaleString());
  // 360° first for boots
  let got = false;
  for (const base of stockx || []) {
    if (await has360(base)) {
      const photos = [1, 5, 10, 19, 28].map(n => frame(base, n));
      await dbm.db.run('UPDATE products SET photo=?, photos=?, photo_src=? WHERE id=?', [photos[0], JSON.stringify(photos), 'https://stockx.com/' + base.toLowerCase(), p.id]);
      spin[p.id] = base; writeFileSync(SPIN, JSON.stringify(spin)); got = true; console.log('    360° ←', base); break;
    }
  }
  if (!got) {
    try { execFileSync(process.execPath, ['--no-warnings', join(ROOT, 'tools', 'fetch-photos.mjs'), '--id', p.id], { stdio: 'inherit', cwd: ROOT }); } catch (e) { console.log('    photo search failed:', e.message.split('\n')[0]); }
  }
  const row = await dbm.db.get('SELECT photo FROM products WHERE id=?', [p.id]);
  if (row && row.photo) { await call('/api/admin/products/' + encodeURIComponent(p.id), { active: true }, 'PATCH'); live.push(p.id); }
  else hidden.push(p.id);
}
if (!DRY) {
  await call('/api/admin/reload', {}).catch(() => {});
  console.log(`\nAdded ${made.length}: ${live.length} live with photos, ${hidden.length} hidden until you add photos (admin → Бараа).`);
  if (hidden.length) console.log('Hidden:', hidden.join(', '));
  console.log('Then: npm run db:export   (so the next deploy carries them)');
}
process.exit(0);
