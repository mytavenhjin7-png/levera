// LEVERA — find StockX's 360° turntable (36 frames) for each piece (shoes first, then bags, clothing, accessories; not fragrances) and record it in assets/spin.json { "<product id>": "<StockX base>" }.
//   node tools/stockx-360.mjs            → every active footwear piece not in spin.json yet
//   node tools/stockx-360.mjs --brand nike
// The frames themselves stay on StockX's image server (images.stockx.com/360/<base>/Images/<base>/Lv2/img01…36.jpg);
// the product page loads them on demand. A base is only kept when its name carries the model's words and the colour,
// is not a kids' size run, and frames 1 and 36 both exist. Search: Bing images first, DuckDuckGo as backup (it rate-limits;
// the run stops cleanly, saves what it found, and can simply be started again later.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'assets', 'spin.json');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const wait = ms => new Promise(r => setTimeout(r, ms));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'"]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const STOP = new Set(['the', 'and', 'x', 'og', 'retro', 'wmns', 'womens', 'women', 'mens', 'men', 'low', 'high', 'mid', 'sp', 'premium', 'prm', 'qs']);

const spin = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const dbm = await import('../server/db.mjs'); await dbm.ready;
const brandArg = process.argv.includes('--brand') ? process.argv[process.argv.indexOf('--brand') + 1] : null;
const rows = await dbm.db.all("SELECT p.id, p.line, p.variant, p.name_en, b.name brand FROM products p JOIN brands b ON b.slug=p.brand_slug WHERE p.active=1 AND p.cat<>'fragrance'" + (brandArg ? ' AND p.brand_slug=?' : '') + " ORDER BY p.cat='footwear' DESC", brandArg ? [brandArg] : []);
const todo = rows.filter(r => !(r.id in spin));
console.log(todo.length, 'shoes to look up');

async function ddg(q) {
  const h = await (await fetch('https://duckduckgo.com/?q=' + encodeURIComponent(q) + '&iax=images&ia=images', { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) })).text();
  const vqd = (h.match(/vqd=["']?([\d-]+)/) || [])[1]; if (!vqd) throw new Error('token');
  const r = await fetch('https://duckduckgo.com/i.js?l=us-en&o=json&f=,,,,,&p=1&q=' + encodeURIComponent(q) + '&vqd=' + vqd, { headers: { 'User-Agent': UA, Referer: 'https://duckduckgo.com/' }, signal: AbortSignal.timeout(15000) });
  if (r.status === 202 || r.status === 403 || r.status === 429) throw new Error('limited');
  return ((await r.json()).results || []).map(x => x.image + ' ' + x.thumbnail);
}
// Bing image search: the result page carries each picture's address; StockX's image server names the product in it
async function bing(q) {
  const r = await fetch('https://www.bing.com/images/search?form=HDRSC2&q=' + encodeURIComponent(q), { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(20000) });
  if (r.status === 429 || r.status === 403) throw new Error('limited');
  const h = (await r.text()).replace(/&quot;/g, '"').replace(/\\\//g, '/');
  return [...h.matchAll(/https?:\/\/images\.stockx\.com\/[^"&\s\\]+/g)].map(m => m[0]);
}
let ddgOk = true;
const ok = async base => {
  for (const n of ['01', '36']) {
    const r = await fetch(`https://images.stockx.com/360/${base}/Images/${base}/Lv2/img${n}.jpg?w=60`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (!r || !r.ok) return false;
  }
  return true;
};

let found = 0, done = 0;
try {
  for (const p of todo) {
    done++;
    const model = norm(p.line).split(' ').filter(w => !STOP.has(w));
    const colour = norm(p.variant || p.name_en.split('—')[1]).split(' ').filter(w => w.length > 2 && !STOP.has(w));
    const q = `stockx ${p.brand} ${p.line} ${p.variant || ''}`.trim();
    let urls = await bing(q);
    if (!urls.length && ddgOk) { try { urls = await ddg(q); } catch { ddgOk = false; } }   // DuckDuckGo as a second opinion until it rate-limits
    const bases = new Map();
    for (const u of urls) {
      const m = u.match(/images\.stockx\.com\/360\/([^/?]+)\//) || u.match(/images\.stockx\.com\/images\/([^/?]+?)(?:-Product[^./?]*)?\.(?:jpg|png|webp)/i);
      if (m) bases.set(m[1], (bases.get(m[1]) || 0) + 1);
    }
    let best = null, bestScore = -1;
    for (const [base, hits] of bases) {
      const words = new Set(norm(base.replace(/-/g, ' ')).split(' '));
      if (/(^|-)(GS|PS|TD|Kids|Infant|Toddler|Preschool)(-|$)/i.test(base)) continue;
      if (!model.every(w => words.has(w))) continue;                         // every word of the model, e.g. kobe 6 protro
      const col = colour.filter(w => words.has(w)).length;
      if (col < Math.min(2, colour.length)) continue;                         // and the colour: two of its words (or its only word)
      const score = col * 10 + hits - words.size * 0.2;
      if (score > bestScore) { best = base; bestScore = score; }
    }
    if (best && await ok(best)) { spin[p.id] = best; found++; }
    else spin[p.id] = null;                                                  // looked, nothing reliable
    if (done % 10 === 0) { writeFileSync(OUT, JSON.stringify(spin)); console.log(done + '/' + todo.length, 'found', found); }
    await wait(2500);
  }
} catch (e) { console.log('stopped:', e.message, '— run again later to continue'); }
writeFileSync(OUT, JSON.stringify(spin));
console.log('done', done, 'looked up,', found, 'with a 360° view;', Object.values(spin).filter(Boolean).length, 'in total');
process.exit(0);
