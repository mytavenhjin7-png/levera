// LEVERA — every fragrance gets exactly three pictures:
//   1. the bottle (its main photo; repeated/near-identical photos are dropped)
//   2. "introducing": the bottle cut out and set on the brand's campaign photo, with its name and scent family
//   3. "notes": the bottle among photos of its signature notes (top, heart, base), labelled in Mongolian
// When a perfume's notes aren't known (js/frag-notes.js), picture 3 is its next distinct real photo instead.
//   node tools/frag-cards.mjs                → every active fragrance
//   node tools/frag-cards.mjs --id <id> …   → a few (for checking)
// Ingredient photos: Fragrantica's 1200-px note pictures (fimgs.net/mdimg/sastojci/o.<id>.jpg), cached in data/notes-img/;
// note ids come from data/note-ids.json. Output: uploads/products/<id>/intro.webp and notes.webp (640×800).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const sharp = createRequire(import.meta.url)('sharp');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const W = 640, H = 800;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const NOTE_IDS = JSON.parse(readFileSync(join(ROOT, 'data', 'note-ids.json'), 'utf8'));
const LOGO_KIND = (() => { try { return JSON.parse(readFileSync(join(ROOT, 'js', 'logos.js'), 'utf8').match(/LV_LOGOS = (\{.*?\});/)[1]); } catch { return {}; } })();
const PARFUMO = existsSync(join(ROOT, 'data', 'parfumo.json')) ? JSON.parse(readFileSync(join(ROOT, 'data', 'parfumo.json'), 'utf8')) : {};
const CACHE = join(ROOT, 'data', 'notes-img'); mkdirSync(CACHE, { recursive: true });

// notes + family per line, and the Mongolian note names, straight from the shop's own notes file
const fsrc = readFileSync(join(ROOT, 'js', 'frag-notes.js'), 'utf8');
// read `const NAME = { … }` out of the notes file by matching braces (skipping quoted strings)
const block = (name) => {
  const s = fsrc.indexOf('const ' + name + ' = {') + ('const ' + name + ' = ').length;
  let depth = 0, q = null;
  for (let i = s; i < fsrc.length; i++) {
    const ch = fsrc[i];
    if (q) { if (ch === '\\') i++; else if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'") q = ch; else if (ch === '{') depth++; else if (ch === '}' && --depth === 0) return eval('(' + fsrc.slice(s, i + 1) + ')');
  }
  return {};
};
const D = block('D'), NOTE_MN = block('NOTE_MN'), FAMILY = block('FAMILY');
// our line names vs the notes file: case, EDP/EDT and punctuation differ ("Sauvage EDT" = "Sauvage Eau de Toilette")
const nk = x => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\bedp\b/g, 'eau de parfum').replace(/\bedt\b/g, 'eau de toilette').replace(/[^a-z0-9]+/g, ' ').trim();
const bare = x => nk(x).replace(/\b(eau de parfum|eau de toilette|eau de cologne|parfum|extrait)\b/g, '').replace(/\s+/g, ' ').trim();
const DN = {}, DB = {}; for (const [k, v] of Object.entries(D)) { DN[nk(k)] = v; if (!(bare(k) in DB)) DB[bare(k)] = v; }
const notesOf = line => D[line] || DN[nk(line)] || DB[bare(line)] || null;
const FAMILY_BG = { fresh: '#E6EDF1', citrus: '#F5EED8', aquatic: '#DFECF1', aromatic: '#E5ECE2', woody: '#EEE5D8', amber: '#F0DFC7', gourmand: '#F1E2D3', leather: '#E7DED3', floral: '#F5E5E7', fruity: '#F6E2DD', chypre: '#E7E5D8' };

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// lab-made notes have chemistry drawings for pictures: show their natural relative instead (null = skip to the next note)
const ALIAS = { 'white musk': 'musk', 'virginia cedar': 'cedar', cedarwood: 'cedar', 'woody notes': 'woody notes', 'sea notes': 'sea foam', 'marine notes': 'sea foam', 'aquatic notes': 'sea foam', spices: 'indian spices', 'calabrian bergamot': 'bergamot', ambroxan: 'ambergris', ambroxide: 'ambergris', ambrox: 'ambergris', 'iso e super': 'cedar', cashmeran: 'woody notes', 'cashmere wood': 'woody notes', calone: 'sea foam', hedione: 'jasmine', aldehydes: null, aquozone: 'sea foam', 'aquatic accord': 'sea foam', ozonic: 'sea foam', 'ozonic notes': 'sea foam', 'marine accord': 'sea foam', akigalawood: 'patchouli', ambrofix: 'ambergris', 'ambermax': 'ambergris', 'cashmeran wood': 'woody notes', 'iso e super®': 'cedar', 'evernyl': 'oakmoss', 'sylkolide': 'musk', 'habanolide': 'musk', 'muscenone': 'musk', 'serenolide': 'musk', 'paradisone': 'jasmine', 'pink pepper accord': 'pink pepper', 'clearwood': 'patchouli', 'norlimbanol': 'cedar', 'javanol': 'sandalwood', 'helional': 'sea foam', 'ambrocenide': 'ambergris', 'cetalox': 'ambergris', 'fruity notes': 'peach', 'floral notes': 'rose', 'spicy notes': 'indian spices', 'green notes': 'green notes', 'musk': 'musk' };
const noteId = n => { const k = n.toLowerCase().trim(); if (k in ALIAS && ALIAS[k] === null) return null; const a = ALIAS[k] || k; return NOTE_IDS[a] || NOTE_IDS[a.replace(/s$/, '')] || NOTE_IDS[a.split(' ').slice(-1)[0]] || null; };
// lab-made notes come with a chemistry drawing instead of a photo: mostly white, almost no colour → skip them
const DIAG = new Map();
async function isDiagram(file) {
  if (DIAG.has(file)) return DIAG.get(file);
  const { data, info } = await sharp(file).resize(64, 64, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let white = 0, colour = 0; const n = info.width * info.height;
  for (let i = 0; i < data.length; i += 3) { const r = data[i], g = data[i + 1], b = data[i + 2]; if (r > 225 && g > 225 && b > 225) white++; else if (Math.max(r, g, b) - Math.min(r, g, b) > 30) colour++; }
  const v = white / n > 0.72 && colour / n < 0.06; DIAG.set(file, v); return v;
}
async function notePhoto(id) {
  const f = join(CACHE, id + '.jpg');
  if (!existsSync(f)) {
    const r = await fetch('https://fimgs.net/mdimg/sastojci/o.' + id + '.jpg', { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) return null;
    await sharp(Buffer.from(await r.arrayBuffer())).resize(700, 700, { fit: 'inside' }).jpeg({ quality: 85 }).toFile(f);
  }
  return f;
}

// cut the bottle out of its white background: flood from the edges over near-white pixels, soften the edge, trim
async function cutout(file) {
  const { data, info } = await sharp(file).resize(800, 1000, { fit: 'inside' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height, seen = new Uint8Array(w * h), q = [];
  const white = i => data[i * 4] > 232 && data[i * 4 + 1] > 232 && data[i * 4 + 2] > 232;
  for (let x = 0; x < w; x++) { q.push(x, (h - 1) * w + x); } for (let y = 0; y < h; y++) { q.push(y * w, y * w + w - 1); }
  while (q.length) { const i = q.pop(); if (seen[i] || !white(i)) continue; seen[i] = 1; const x = i % w, y = (i / w) | 0; if (x > 0) q.push(i - 1); if (x < w - 1) q.push(i + 1); if (y > 0) q.push(i - w); if (y < h - 1) q.push(i + w); }
  const mask = Buffer.alloc(w * h); for (let i = 0; i < w * h; i++) mask[i] = seen[i] ? 0 : 255;
  const soft = await sharp(mask, { raw: { width: w, height: h, channels: 1 } }).blur(1.2).extractChannel(0).raw().toBuffer();   // blur returns 3 channels: keep one
  for (let i = 0; i < w * h; i++) data[i * 4 + 3] = soft[i];
  return sharp(data, { raw: info }).trim({ threshold: 1 }).png().toBuffer();
}
const hash = async f => { const b = await sharp(f).greyscale().resize(9, 8, { fit: 'fill' }).raw().toBuffer(); let s = ''; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) s += b[y * 9 + x] > b[y * 9 + x + 1] ? 1 : 0; return s; };
const ham = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d += a[i] !== b[i]; return d; };
const shadow = (cx, cy, rw, rh, op) => Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><defs><filter id="b"><feGaussianBlur stdDeviation="14"/></filter></defs><ellipse cx="${cx}" cy="${cy}" rx="${rw}" ry="${rh}" fill="rgba(0,0,0,${op})" filter="url(#b)"/></svg>`);

async function intro(p, bottle, fam) {
  const cover = join(ROOT, 'assets', 'covers', p.brand_slug + '.jpg');
  const bg = existsSync(cover)
    ? await sharp(cover).resize(W, H, { fit: 'cover', position: 'attention' }).blur(2.5).modulate({ brightness: 0.6, saturation: 0.9 }).toBuffer()
    : await sharp({ create: { width: W, height: H, channels: 3, background: '#14161b' } }).png().toBuffer();
  const b = await sharp(bottle).resize(Math.round(W * 0.66), Math.round(H * 0.56), { fit: 'inside' }).toBuffer(), bm = await sharp(b).metadata();
  const left = Math.round((W - bm.width) / 2), top = Math.round(H * 0.9 - bm.height);
  const logo = join(ROOT, 'assets', 'logos', p.brand_slug + '.png'), kind = LOGO_KIND[p.brand_slug];
  let logoBuf = null;
  if (existsSync(logo) && kind === 'm') { const l = await sharp(logo).resize(260, 64, { fit: 'inside' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); for (let i = 0; i < l.data.length; i += 4) { l.data[i] = l.data[i + 1] = l.data[i + 2] = 255; } logoBuf = await sharp(l.data, { raw: l.info }).png().toBuffer(); }
  const lm = logoBuf ? await sharp(logoBuf).metadata() : null;
  const name = p.line.length > 26 ? p.line.slice(0, 26) + '…' : p.line;
  const txt = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#08080a" stop-opacity=".55"/><stop offset=".45" stop-color="#08080a" stop-opacity=".05"/><stop offset="1" stop-color="#08080a" stop-opacity=".55"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#g)"/>
    ${logoBuf ? '' : `<text x="${W / 2}" y="86" text-anchor="middle" font-family="Georgia, serif" font-size="30" fill="#fff" letter-spacing="4">${esc(p.brand.toUpperCase())}</text>`}
    <text x="${W / 2}" y="168" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${name.length > 18 ? 34 : 42}" fill="#fff">${esc(name)}</text>
    ${fam ? `<text x="${W / 2}" y="206" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" letter-spacing="4" fill="#E7D9B5">${esc(fam.toUpperCase())}</text>` : ''}
    </svg>`);
  const layers = [{ input: txt, left: 0, top: 0 }, { input: shadow(W / 2, top + bm.height - 6, bm.width * 0.42, 16, 0.55), left: 0, top: 0 }, { input: b, left, top }];
  if (logoBuf) layers.splice(1, 0, { input: logoBuf, left: Math.round((W - lm.width) / 2), top: 60 });
  return sharp(bg).composite(layers).webp({ quality: 78 }).toBuffer();
}

const mnNote = n => { const k = n.toLowerCase().trim(), w = k.split(' '); return NOTE_MN[k] || NOTE_MN[w.slice(1).join(' ')] || NOTE_MN[w[w.length - 1]] || NOTE_MN[w[0]] || (n[0].toUpperCase() + n.slice(1)); };
async function notesCard(p, bottle, fam, picks) {
  const bgc = FAMILY_BG[fam] || '#EFEAE2';
  // three ingredient photos multiplied onto the coloured paper (their white disappears), loosely arranged around the bottle
  const spots = [{ s: 400, x: -40, y: 40, r: -6 }, { s: 360, x: 300, y: 120, r: 5 }, { s: 340, x: 40, y: 400, r: 3 }];
  const layers = [];
  for (let k = 0; k < picks.length; k++) {
    const sp = spots[k];
    const im = await sharp(picks[k].file).resize(sp.s, sp.s, { fit: 'cover' }).rotate(sp.r, { background: '#ffffff' }).flatten({ background: '#ffffff' }).toBuffer();
    const m = await sharp(im).metadata();
    const cl = Math.max(0, sp.x), ct = Math.max(0, sp.y), cw = Math.min(m.width - (cl - sp.x), W - cl), ch = Math.min(m.height - (ct - sp.y), H - ct);
    layers.push({ input: await sharp(im).extract({ left: cl - sp.x, top: ct - sp.y, width: cw, height: ch }).toBuffer(), left: cl, top: ct, blend: 'multiply' });
  }
  const b = await sharp(bottle).resize(Math.round(W * 0.5), Math.round(H * 0.5), { fit: 'inside' }).toBuffer(), bm = await sharp(b).metadata();
  const left = Math.round((W - bm.width) / 2) + 20, top = Math.round(H * 0.79 - bm.height);
  layers.push({ input: shadow(left + bm.width / 2, top + bm.height - 4, bm.width * 0.45, 14, 0.35), left: 0, top: 0 });
  layers.push({ input: b, left, top });
  const lab = ['Эхний', 'Дунд', 'Суурь'];
  const cols = picks.map((x, k) => ({ k: lab[x.tier], v: mnNote(x.name) }));
  const cw = W / cols.length;
  layers.push({ input: Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="${H - 112}" width="${W}" height="112" fill="#ffffff" fill-opacity=".86"/>
    ${cols.map((c, k) => `<text x="${cw * k + cw / 2}" y="${H - 70}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" letter-spacing="3" fill="#8A6A3B">${esc(c.k.toUpperCase())}</text>
    <text x="${cw * k + cw / 2}" y="${H - 40}" text-anchor="middle" font-family="Georgia, serif" font-size="24" fill="#16171A">${esc(c.v.length > 16 ? c.v.slice(0, 16) + '…' : c.v)}</text>`).join('')}
    </svg>`), left: 0, top: 0 });
  return sharp({ create: { width: W, height: H, channels: 3, background: bgc } }).composite(layers).webp({ quality: 78 }).toBuffer();
}

const dbm = await import('../server/db.mjs'); await dbm.ready;
const ids = process.argv.includes('--id') ? process.argv.slice(process.argv.indexOf('--id') + 1) : null;
const rows = await dbm.db.all("SELECT p.id, p.brand_slug, p.line, p.photo, p.photos, b.name brand FROM products p JOIN brands b ON b.slug=p.brand_slug WHERE p.active=1 AND p.cat='fragrance'" + (ids ? ' AND p.id IN (' + ids.map(() => '?').join(',') + ')' : ''), ids || []);
let done = 0, withNotes = 0, failed = 0;
for (const p of rows) {
  try {
    let gal = []; try { gal = JSON.parse(p.photos || '[]'); } catch { } if (!gal.length && p.photo) gal = [p.photo];
    const local = gal.map(u => join(ROOT, u.split('?')[0])).filter(f => existsSync(f) && !/(intro|notes|detail)\.webp$/.test(f));
    if (!local.length) continue;
    // drop repeats: keep each photo only if it doesn't look like one already kept
    const keep = []; const hs = [];
    for (const f of local) { const hh = await hash(f); if (hs.some(x => ham(x, hh) < 7)) continue; hs.push(hh); keep.push(f); }
    const row = notesOf(p.line), fam = row ? row.split('|')[0] : null, famName = fam && FAMILY[fam] ? FAMILY[fam][0] : '';
    const bottle = await cutout(keep[0]);
    const dir = join(ROOT, 'uploads', 'products', p.id); mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'intro.webp'), await intro(p, bottle, famName));
    const v = Date.now().toString(36), rel = f => f.replace(ROOT + '\\', '').replace(ROOT + '/', '').replace(/\\/g, '/') + '?v=' + v;
    let third = null;
    // notes: the shop's own notes file first, else what tools/parfumo-notes.mjs found
    const pf = PARFUMO[p.brand_slug + '|' + p.line];
    const tiers = row ? row.split('|').slice(1, 4).map(x => (x || '').split(',').map(s => s.trim()).filter(Boolean))
      : pf && (pf.top.length + pf.mid.length + pf.base.length) ? [pf.top, pf.mid, pf.base] : null;
    if (tiers) {
      const picks = [];
      for (let t = 0; t < 3; t++) for (const n of tiers[t]) { const id = noteId(n); if (!id) continue; const file = await notePhoto(id); if (file && !(await isDiagram(file))) { picks.push({ tier: t, name: n, file }); break; } }
      if (picks.length >= 2) { writeFileSync(join(dir, 'notes.webp'), await notesCard(p, bottle, fam, picks)); third = 'uploads/products/' + p.id + '/notes.webp?v=' + v; withNotes++; }
    }
    if (!third && keep[1]) third = rel(keep[1]);
    // still no third picture (no notes known, a single photo): a close-up of the bottle on a soft backdrop
    if (!third) {
      const big = await sharp(bottle).resize(Math.round(W * 1.15), Math.round(H * 1.15), { fit: 'inside' }).toBuffer(), m = await sharp(big).metadata();
      const crop = await sharp(big).extract({ left: 0, top: 0, width: m.width, height: Math.min(m.height, Math.round(H * 0.86)) }).toBuffer(), cm = await sharp(crop).metadata();
      const bg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="r" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="#FBF9F5"/><stop offset="1" stop-color="#E4DED3"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#r)"/></svg>`);
      const left = Math.round((W - Math.min(cm.width, W)) / 2), cl = cm.width > W ? await sharp(crop).extract({ left: Math.round((cm.width - W) / 2), top: 0, width: W, height: cm.height }).toBuffer() : crop;
      writeFileSync(join(dir, 'detail.webp'), await sharp(bg).composite([{ input: cl, left: Math.max(0, left), top: Math.round(H - cm.height) }]).webp({ quality: 80 }).toBuffer());
      third = 'uploads/products/' + p.id + '/detail.webp?v=' + v;
    }
    const photos = [rel(keep[0]), 'uploads/products/' + p.id + '/intro.webp?v=' + v].concat(third ? [third] : []);
    await dbm.db.run('UPDATE products SET photo=?, photos=? WHERE id=?', [photos[0], JSON.stringify(photos), p.id]);
    done++; if (done % 50 === 0) console.log(done + '/' + rows.length, 'with notes card', withNotes);
  } catch (e) { failed++; console.log('  ✗', p.id, e.message.slice(0, 80)); }
}
console.log('done', done, '— notes cards', withNotes, '— failed', failed);
process.exit(0);
