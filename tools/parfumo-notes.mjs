// LEVERA — notes for the fragrances js/frag-notes.js doesn't cover, from Parfumo → data/parfumo.json
//   { "<brand_slug>|<line>": { url, top: [names], mid: [names], base: [names] } }   (null = looked, no match)
//   node tools/parfumo-notes.mjs [--brand lattafa]
// Each brand's Parfumo listing (parfumo.com/Perfumes/<Brand>, ~30 per page) is read, our line is matched to it by name
// (EDP/EDT spelled out), and the perfume's page gives the pyramid (data-nt t/m/b). Gentle pace; stops cleanly on 403/429.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'data', 'parfumo.json');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const wait = ms => new Promise(r => setTimeout(r, ms));
const data = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};

const BRAND = {
  lattafa: ['Lattafa'], 'calvin-klein': ['Calvin_Klein'], 'ysl-beauty': ['Yves_Saint_Laurent'], 'tom-ford-beauty': ['Tom_Ford'], boss: ['Hugo_Boss'], rabanne: ['Paco_Rabanne', 'Rabanne'],
  burberry: ['Burberry'], gucci: ['Gucci'], 'dolce-gabbana': ['Dolce_Gabbana'], 'giorgio-armani': ['Giorgio_Armani'], givenchy: ['Givenchy'], armaf: ['Armaf'],
  'carolina-herrera': ['Carolina_Herrera'], versace: ['Versace'], prada: ['Prada'], dior: ['Dior'], 'ralph-lauren': ['Ralph_Lauren'], bvlgari: ['Bvlgari'],
  'jean-paul-gaultier': ['Jean_Paul_Gaultier'], coach: ['Coach'], 'louis-vuitton': ['Louis_Vuitton'], 'narciso-rodriguez': ['Narciso_Rodriguez'], 'marc-jacobs': ['Marc_Jacobs'],
  azzaro: ['Azzaro'], 'jimmy-choo': ['Jimmy_Choo'], montblanc: ['Montblanc'], 'salvatore-ferragamo': ['Salvatore_Ferragamo', 'Ferragamo'], valentino: ['Valentino'],
  lacoste: ['Lacoste'], 'jo-malone': ['Jo_Malone', 'Jo_Malone_London'], kenzo: ['Kenzo'], 'michael-kors': ['Michael_Kors'], hermes: ['Hermes'], lancome: ['Lancome'],
  'maison-margiela': ['Maison_Margiela'], 'issey-miyake': ['Issey_Miyake'], cartier: ['Cartier'], davidoff: ['Davidoff'], moschino: ['Moschino'], guerlain: ['Guerlain'],
  diesel: ['Diesel'], 'parfums-de-marly': ['Parfums_de_Marly'], 'viktor-rolf': ['Viktor_Rolf'], mugler: ['Mugler', 'Thierry_Mugler'], chloe: ['Chloe'], tiffany: ['Tiffany_Co', 'Tiffany'],
  kilian: ['Kilian', 'By_Kilian'], dsquared2: ['Dsquared2'], 'tommy-hilfiger': ['Tommy_Hilfiger'], 'van-cleef-arpels': ['Van_Cleef_Arpels'], loewe: ['Loewe'], 'miu-miu': ['Miu_Miu']
};
const EXP = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ')
  .replace(/\bedp\b/g, 'eau de parfum').replace(/\bedt\b/g, 'eau de toilette').replace(/\bedc\b/g, 'eau de cologne').replace(/[^a-z0-9]+/g, ' ').trim();
const CONC = ['eau de parfum', 'eau de toilette', 'eau de cologne', 'parfum', 'extrait', 'intense', 'elixir'];
const words = s => EXP(s).split(' ').filter(Boolean);
async function get(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(30000) });
  if (r.status === 429 || r.status === 403) throw new Error('parfumo ' + r.status);
  return r.ok ? r.text() : '';
}
async function listing(slug) {
  for (const b of BRAND[slug] || []) {
    const seen = new Map(); let pages = 1;
    for (let pg = 1; pg <= pages && pg <= 60; pg++) {
      const h = await get('https://www.parfumo.com/Perfumes/' + b + (pg > 1 ? '?current_page=' + pg : '')); await wait(1800);
      if (pg === 1) pages = Math.max(1, ...[...h.matchAll(/[?&]current_page=(\d+)/g)].map(m => +m[1]));
      for (const m of h.matchAll(new RegExp('https://www\\.parfumo\\.com/Perfumes/' + b + '/([A-Za-z0-9_%.-]+)', 'g'))) if (!seen.has(m[0])) seen.set(m[0], decodeURIComponent(m[1]).replace(/[_-]/g, ' '));
      if (pg === 1 && !seen.size) break;
    }
    if (seen.size) return [...seen].map(([url, name]) => ({ url, name }));
  }
  return [];
}
function match(line, list) {
  const core = words(line).filter(x => !CONC.join(' ').split(' ').includes(x)), conc = CONC.find(c => EXP(line).includes(c));
  let best = null, bestScore = -1e9;
  for (const e of list) {
    const ew = words(e.name).filter(w => !/^\d{4}$/.test(w)), set = new Set(ew);
    if (!core.length || !core.every(x => set.has(x))) continue;
    const econc = CONC.find(c => EXP(e.name).includes(c));
    let score = -(ew.length - core.length);
    if (conc && econc === conc) score += 5; else if (conc && econc && econc !== conc) score -= 6; else if (!conc && econc) score -= 2;
    if (score > bestScore) { best = e; bestScore = score; }
  }
  return best;
}
function notes(h) {
  const out = { top: [], mid: [], base: [] }, map = { t: 'top', m: 'mid', b: 'base' };
  for (const m of h.matchAll(/data-nt="([a-z])"[^>]*>[\s\S]{0,300}?alt="([^"]+)"/g)) (out[map[m[1]] || 'mid']).push(m[2].trim());
  return out;
}

// only lines the shop's own notes file doesn't know
const fsrc = readFileSync(join(ROOT, 'js', 'frag-notes.js'), 'utf8');
const known = new Set([...fsrc.matchAll(/^\s{4}'([^']+)':\s*'/gm)].map(m => EXP(m[1])));
const dbm = await import('../server/db.mjs'); await dbm.ready;
const brandArg = process.argv.includes('--brand') ? process.argv[process.argv.indexOf('--brand') + 1] : null;
const rows = await dbm.db.all("SELECT brand_slug, line FROM products WHERE active=1 AND cat='fragrance'" + (brandArg ? ' AND brand_slug=?' : '') + ' GROUP BY brand_slug, line', brandArg ? [brandArg] : []);
const by = {}; for (const r of rows) { const k = r.brand_slug + '|' + r.line; if (k in data || known.has(EXP(r.line))) continue; (by[r.brand_slug] ||= []).push(r.line); }
let pages = 0, ok = 0;
try {
  for (const [slug, lines] of Object.entries(by)) {
    const list = await listing(slug);
    console.log(slug, list.length, 'on Parfumo,', lines.length, 'to match');
    for (const line of lines) {
      const key = slug + '|' + line, e = list.length ? match(line, list) : null;
      if (!e) { data[key] = null; continue; }
      const n = notes(await get(e.url)); pages++;
      data[key] = { url: e.url, ...n };
      if (n.top.length + n.mid.length + n.base.length) ok++;
      if (pages % 10 === 0) { writeFileSync(OUT, JSON.stringify(data)); console.log('  ' + pages + ' pages, notes for', ok); }
      await wait(2200);
    }
    writeFileSync(OUT, JSON.stringify(data));
  }
} catch (e) { console.log('stopped:', e.message, '— run again later to continue'); }
writeFileSync(OUT, JSON.stringify(data));
console.log('pages', pages, '— notes for', ok);
process.exit(0);
