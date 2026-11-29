// LEVERA — each fragrance's notes from its Fragrantica page → data/fragrantica.json
//   { "<brand_slug>|<line>": { url, pid, name, top: [[noteId, name]…], mid: […], base: […] } }   (null = looked, no match)
//   node tools/fragrantica-notes.mjs            → every active fragrance line not looked up yet
//   node tools/fragrantica-notes.mjs --brand dior
// How: the brand's Fragrantica page (fragrantica.com/designers/<Brand>.html) lists all its perfumes; our line is matched
// to that list by name (EDP/EDT spelled out), then the perfume's own page gives the note pyramid. Note ids point at
// Fragrantica's ingredient photos (fimgs.net/mdimg/sastojci/o.<id>.jpg, 1200 px) used by tools/frag-cards.mjs.
// One page every few seconds; a 403/429 stops the run cleanly and it continues where it left off next time.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'data', 'fragrantica.json');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const wait = ms => new Promise(r => setTimeout(r, ms));
const data = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
for (const k of Object.keys(data)) if (data[k] === null) delete data[k];          // retry misses with the better matcher

// our brand → Fragrantica designer page name(s)
const DESIGNER = {
  lattafa: ['Lattafa-Perfumes'], 'calvin-klein': ['Calvin-Klein'], 'ysl-beauty': ['Yves-Saint-Laurent'], 'tom-ford-beauty': ['Tom-Ford'], boss: ['Hugo-Boss'],
  rabanne: ['Paco-Rabanne', 'Rabanne'], burberry: ['Burberry'], gucci: ['Gucci'], 'dolce-gabbana': ['Dolce-Gabbana'], 'giorgio-armani': ['Giorgio-Armani'],
  givenchy: ['Givenchy'], armaf: ['Armaf'], 'carolina-herrera': ['Carolina-Herrera'], versace: ['Versace'], prada: ['Prada'], dior: ['Christian-Dior', 'Dior'],
  'ralph-lauren': ['Ralph-Lauren'], bvlgari: ['Bvlgari'], 'jean-paul-gaultier': ['Jean-Paul-Gaultier'], coach: ['Coach'], 'louis-vuitton': ['Louis-Vuitton'],
  'narciso-rodriguez': ['Narciso-Rodriguez'], 'marc-jacobs': ['Marc-Jacobs'], azzaro: ['Azzaro'], 'jimmy-choo': ['Jimmy-Choo'], montblanc: ['Montblanc'],
  'salvatore-ferragamo': ['Salvatore-Ferragamo'], valentino: ['Valentino'], lacoste: ['Lacoste-Fragrances', 'Lacoste'], 'jo-malone': ['Jo-Malone-London', 'Jo-Malone'],
  kenzo: ['Kenzo'], 'michael-kors': ['Michael-Kors'], hermes: ['Hermes'], lancome: ['Lancome'], 'maison-margiela': ['Maison-Martin-Margiela', 'Maison-Margiela'],
  'issey-miyake': ['Issey-Miyake'], cartier: ['Cartier'], davidoff: ['Davidoff'], moschino: ['Moschino'], guerlain: ['Guerlain'], diesel: ['Diesel'],
  'parfums-de-marly': ['Parfums-de-Marly'], 'viktor-rolf': ['Viktor-Rolf'], mugler: ['Mugler', 'Thierry-Mugler'], chloe: ['Chloe'], tiffany: ['Tiffany'],
  kilian: ['By-Kilian', 'Kilian'], dsquared2: ['Dsquared2'], 'tommy-hilfiger': ['Tommy-Hilfiger'], 'van-cleef-arpels': ['Van-Cleef-Arpels'], loewe: ['Loewe'], 'miu-miu': ['Miu-Miu']
};
const EXP = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ')
  .replace(/\bedp\b/g, 'eau de parfum').replace(/\bedt\b/g, 'eau de toilette').replace(/\bedc\b/g, 'eau de cologne').replace(/\bpour homme\b/g, 'pour homme')
  .replace(/[^a-z0-9]+/g, ' ').trim();
const CONC = ['eau de parfum', 'eau de toilette', 'eau de cologne', 'parfum', 'extrait', 'intense', 'elixir', 'absolu'];
const words = s => EXP(s).split(' ').filter(Boolean);

async function get(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(30000) });
  if (r.status === 429 || r.status === 403) throw new Error('fragrantica ' + r.status);
  return r.ok ? r.text() : '';
}
// Fragrantica list entry: "/perfume/<Designer>/<Name-Words>-<id>.html"
async function catalogue(slug) {
  for (const d of DESIGNER[slug] || []) {
    const h = await get('https://www.fragrantica.com/designers/' + d + '.html'); await wait(3000);
    const list = [...new Set([...h.matchAll(new RegExp('/perfume/' + d.replace(/[-]/g, '\\-') + '/([A-Za-z0-9%_-]+)-(\\d+)\\.html', 'g'))].map(m => m[0]))]
      .map(p => { const m = p.match(/\/perfume\/[^/]+\/(.+)-(\d+)\.html$/); return { path: p, id: +m[2], name: decodeURIComponent(m[1]).replace(/-/g, ' ') }; });
    if (list.length) return list;
  }
  return [];
}
// best list entry for our line: all of our name words present, fewest extra words; concentration must not contradict
function match(line, list) {
  const w = words(line), core = w.filter(x => !CONC.join(' ').split(' ').includes(x)), conc = CONC.find(c => EXP(line).includes(c));
  let best = null, bestScore = -1e9;
  for (const e of list) {
    const ew = words(e.name), set = new Set(ew);
    if (!core.every(x => set.has(x))) continue;
    const econc = CONC.find(c => EXP(e.name).includes(c));
    let score = -(ew.length - core.length);                                        // fewer extra words = closer
    if (conc && econc === conc) score += 5; else if (conc && econc && econc !== conc) score -= 6; else if (!conc && econc) score -= 2;
    if (conc === 'eau de toilette' && !econc) score += 3;                         // Fragrantica's plain name is usually the EDT
    if (score > bestScore) { best = e; bestScore = score; }
  }
  return best;
}
function notes(h) {
  const sec = (title, next) => {
    const i = h.indexOf('>' + title); if (i < 0) return [];
    const j = next.map(t => h.indexOf(t, i + 10)).filter(x => x > 0).sort((a, b) => a - b)[0] || i + 20000;
    return [...h.slice(i, j).matchAll(/sastojci\/t\.(\d+)\.jpg"[\s\S]*?alt="([^"]+)"/g)].map(m => [+m[1], m[2].trim()]);
  };
  let top = sec('Top Notes', ['Middle Notes', 'Base Notes']), mid = sec('Middle Notes', ['Base Notes']), base = sec('Base Notes', ['Perfumer', 'Vote for', 'Pros']);
  if (!top.length && !mid.length && !base.length) mid = [...h.matchAll(/sastojci\/t\.(\d+)\.jpg"[\s\S]*?alt="([^"]+)"/g)].slice(0, 12).map(m => [+m[1], m[2].trim()]);
  return { top, mid, base };
}

const dbm = await import('../server/db.mjs'); await dbm.ready;
const brandArg = process.argv.includes('--brand') ? process.argv[process.argv.indexOf('--brand') + 1] : null;
const rows = await dbm.db.all("SELECT p.brand_slug, p.line FROM products p WHERE p.active=1 AND p.cat='fragrance'" + (brandArg ? ' AND p.brand_slug=?' : '') + ' GROUP BY p.brand_slug, p.line', brandArg ? [brandArg] : []);
const byBrand = {}; for (const r of rows) if (!((r.brand_slug + '|' + r.line) in data)) (byBrand[r.brand_slug] ||= []).push(r.line);
let pages = 0, ok = 0;
try {
  for (const [slug, lines] of Object.entries(byBrand)) {
    const list = await catalogue(slug);
    console.log(slug, list.length, 'on Fragrantica,', lines.length, 'to match');
    for (const line of lines) {
      const key = slug + '|' + line, e = list.length ? match(line, list) : null;
      if (!e) { data[key] = null; continue; }
      const n = notes(await get('https://www.fragrantica.com' + e.path)); pages++;
      data[key] = { url: 'https://www.fragrantica.com' + e.path, pid: e.id, name: e.name, ...n };
      if (n.top.length + n.mid.length + n.base.length) ok++;
      if (pages % 10 === 0) { writeFileSync(OUT, JSON.stringify(data)); console.log('  ' + pages + ' pages, notes for', ok); }
      await wait(3500);
    }
    writeFileSync(OUT, JSON.stringify(data));
  }
} catch (e) { console.log('stopped:', e.message, '— run again later to continue'); }
writeFileSync(OUT, JSON.stringify(data));
console.log('pages read', pages, '— notes for', ok, '— total with notes', Object.values(data).filter(v => v && (v.top.length + v.mid.length + v.base.length)).length);
process.exit(0);
