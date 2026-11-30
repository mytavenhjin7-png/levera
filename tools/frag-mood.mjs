// LEVERA — real "mood" photos for fragrances (the bottle in a scene: rocks, water, fabric, light), replacing the
// generated intro/notes cards. Gallery becomes: bottle (white) · mood 1 · mood 2.
//   node tools/frag-mood.mjs                 → every active fragrance line without mood photos yet
//   node tools/frag-mood.mjs --line "Sauvage" → lines matching (redo)
//   node tools/frag-mood.mjs --sheet          → contact sheet of what was chosen (data/mood-sheet-*.jpg) for review
// Search: Yandex images "<brand> <line> perfume aesthetic". A picture is kept only when it is big enough, roughly
// portrait or square, NOT a white-background product shot, not mostly text, and not a near-duplicate of the other.
// When nothing qualifies the old gallery stays. Mood files: uploads/products/<id>/m1.webp, m2.webp (800×1000).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const sharp = createRequire(import.meta.url)('sharp');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const wait = ms => new Promise(r => setTimeout(r, ms));
const DONE = join(ROOT, 'data', 'frag-mood.json');
const done = existsSync(DONE) ? JSON.parse(readFileSync(DONE, 'utf8')) : {};
const arg = k => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);

async function yandex(q) {
  const h = await (await fetch('https://yandex.com/images/search?text=' + encodeURIComponent(q) + '&isize=large', { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) })).text();
  if (/SmartCaptcha|showcaptcha/.test(h)) throw new Error('captcha');
  return [...new Set([...h.matchAll(/img_url=([^&"]+)/g)].map(m => decodeURIComponent(m[1])))];
}
// look of a picture: share of near-white pixels (product shot), colourfulness, a tiny hash
async function look(buf) {
  const { data, info } = await sharp(buf).resize(48, 60, { fit: 'cover' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let white = 0, edgeWhite = 0, edges = 0; const n = info.width * info.height;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const i = (y * info.width + x) * 3, w = data[i] > 232 && data[i + 1] > 232 && data[i + 2] > 232;
    if (w) white++;
    if (x === 0 || y === 0 || x === info.width - 1 || y === info.height - 1) { edges++; if (w) edgeWhite++; }
  }
  const g = await sharp(buf).greyscale().resize(9, 8, { fit: 'fill' }).raw().toBuffer(); let h = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) h += g[y * 9 + x] > g[y * 9 + x + 1] ? 1 : 0;
  return { white: white / n, edgeWhite: edgeWhite / edges, hash: h };
}
const ham = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d += a[i] !== b[i]; return d; };

const dbm = await import('../server/db.mjs'); await dbm.ready;
const lineArg = arg('--line');
const rows = await dbm.db.all("SELECT p.id, p.brand_slug, p.line, p.photos, b.name brand FROM products p JOIN brands b ON b.slug=p.brand_slug WHERE p.active=1 AND p.cat='fragrance'" + (lineArg ? ' AND p.line LIKE ?' : ''), lineArg ? ['%' + lineArg + '%'] : []);
const byLine = new Map(); for (const r of rows) { const k = r.brand_slug + '|' + r.line; if (!byLine.has(k)) byLine.set(k, []); byLine.get(k).push(r); }

if (process.argv.includes('--sheet')) {
  const keys = [...byLine.keys()].filter(k => done[k]).slice(0, +arg('--n') || 60), comp = []; let r = 0;
  for (const k of keys) { const p = byLine.get(k)[0], d = join(ROOT, 'uploads', 'products', p.id);
    for (const [j, f] of ['m1.webp', 'm2.webp'].entries()) if (existsSync(join(d, f))) comp.push({ input: await sharp(join(d, f)).resize(160, 200).toBuffer(), left: (r % 6) * 340 + j * 165, top: Math.floor(r / 6) * 225 });
    comp.push({ input: Buffer.from(`<svg width="330" height="20" xmlns="http://www.w3.org/2000/svg"><text x="2" y="14" font-size="12" font-family="Arial">${k.slice(0, 48).replace(/&/g, '&amp;').replace(/</g, '')}</text></svg>`), left: (r % 6) * 340, top: Math.floor(r / 6) * 225 + 202 }); r++; }
  const f = join(ROOT, 'data', 'mood-sheet.jpg');
  await sharp({ create: { width: 6 * 340, height: Math.ceil(r / 6) * 225, channels: 3, background: '#999' } }).composite(comp).jpeg({ quality: 78 }).toFile(f);
  console.log('sheet', f, r); process.exit(0);
}

let n = 0, ok = 0;
try {
  for (const [k, ps] of byLine) {
    if (done[k] && !lineArg) continue;
    n++;
    const p0 = ps[0], name = p0.line.replace(/\b(EDP|EDT)\b/g, m => (m === 'EDP' ? 'Eau de Parfum' : 'Eau de Toilette'));
    let urls = [];
    try { urls = await yandex(p0.brand + ' ' + name + ' perfume aesthetic'); }
    catch (e) { if (/captcha/.test(e.message)) throw e; await wait(5000); continue; }   // a slow answer: skip this one, retry it next run
    const kept = [];
    for (const u of urls) {
      if (kept.length >= 2) break;
      if (/pinterest\.com\/pin|logo|banner|sale|discount|aliexpress|ebay/i.test(u)) continue;
      try {
        const buf = Buffer.from(await (await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) })).arrayBuffer());
        const m = await sharp(buf).metadata(); if (!m.width || m.width < 600 || m.height < 600) continue;
        const ar = m.width / m.height; if (ar > 1.25 || ar < 0.55) continue;            // portrait or square only
        const L = await look(buf);
        if (L.white > 0.35 || L.edgeWhite > 0.5) continue;                              // a white-background product shot
        if (kept.some(x => ham(x.hash, L.hash) < 12)) continue;
        kept.push({ buf, hash: L.hash });
      } catch { }
    }
    if (kept.length) {
      const v = Date.now().toString(36);
      for (const p of ps) {
        const d = join(ROOT, 'uploads', 'products', p.id); mkdirSync(d, { recursive: true });
        const files = [];
        for (const [j, x] of kept.entries()) { await sharp(x.buf).resize(800, 1000, { fit: 'cover', position: 'attention' }).webp({ quality: 80 }).toFile(join(d, 'm' + (j + 1) + '.webp')); files.push('uploads/products/' + p.id + '/m' + (j + 1) + '.webp?v=' + v); }
        let gal = []; try { gal = JSON.parse(p.photos || '[]'); } catch { }
        const bottle = gal.find(u => !/(intro|notes|detail|m[12])\.webp/.test(u)) || gal[0];
        const keepOld = gal.filter(u => /notes\.webp/.test(u)).slice(0, Math.max(0, 2 - kept.length));   // only to fill a gap
        const photos = [bottle, ...files, ...keepOld].filter(Boolean);
        await dbm.db.run('UPDATE products SET photo=?, photos=? WHERE id=?', [photos[0], JSON.stringify(photos), p.id]);
      }
      ok++;
    }
    done[k] = kept.length;
    if (n % 20 === 0) { writeFileSync(DONE, JSON.stringify(done)); console.log(n, 'lines,', ok, 'with mood photos'); }
    await wait(1500);
  }
} catch (e) { console.log('stopped:', e.message, '— run again later to continue'); }
writeFileSync(DONE, JSON.stringify(done));
console.log('done', n, 'lines,', ok, 'with mood photos');
process.exit(0);
