// LEVERA — add sneakers straight from StockX's 360° sets, so every one has the smooth 360° view and 5 photos.
//   node tools/stockx-import.mjs                 → every brand in PLAN, up to TARGET shoes with a 360° per brand
//   node tools/stockx-import.mjs nike adidas     → only these brands
// For each search (Bing images, "stockx <brand> <model>") the StockX product names in the image addresses are collected;
// a name becomes a product only when it starts with the brand, carries the model's words, is an adult size run and its
// 36 frames exist. Photos are frames 1, 5, 10, 19 and 28 of the set (side, three-quarter, front, other side, back), served
// by StockX's image server at 800×1000 on white, and the set itself is recorded in assets/spin.json.
// Price: the median cost of the same model already in the shop, else the brand's shoes, then the usual formula.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SPIN = join(ROOT, 'assets', 'spin.json');
const API = process.env.API || 'http://localhost:8787';
const TARGET = +process.env.TARGET || 50;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const wait = ms => new Promise(r => setTimeout(r, ms));
const tokF = join(ROOT, 'data', 'admin-token.txt');
const TOKEN = existsSync(tokF) ? readFileSync(tokF, 'utf8').trim() : readFileSync(join(ROOT, 'server', '.env'), 'utf8').match(/ADMIN_TOKEN=(.*)/)[1].trim();

// brand → [StockX name prefix(es), searches (model names; running models marked with *)]
const PLAN = {
  nike: [['Nike-', 'Air-Jordan-', 'Jordan-'], ['Kobe 6 Protro', 'Kobe 5 Protro', 'Kobe 8 Protro', 'Kobe 4 Protro', 'Kobe 3 Protro', 'LeBron 22', 'LeBron 21', 'KD 18', 'Book 1', 'Book 2', 'Ja 2', 'Sabrina 2', 'GT Cut 3', 'Air Force 1 Low', 'Dunk Low', 'Air Max 1', 'Air Max 90', 'Air Max 95', 'Air Max Plus', 'Vomero 5', 'P-6000', 'Cortez', 'Air Jordan 1 Retro High OG', 'Air Jordan 1 Low', 'Air Jordan 3 Retro', 'Air Jordan 11 Retro', 'Air Jordan 5 Retro', 'Air Jordan 6 Retro', 'Alphafly 3*', 'Vaporfly 3*', 'Pegasus 41*', 'Invincible 3*', 'Zoom Fly 6*', 'LeBron 20', 'LeBron 23', 'KD 17', 'KD 16', 'Ja 3', 'Sabrina 3', 'Book 2', 'GT Hustle 3', 'Air Max Dn', 'Shox TL', 'Air Max TL 2.5', 'V2K Run', 'Air Jordan 12 Retro', 'Air Jordan 13 Retro', 'Air Jordan 1 Mid', 'Air Force 1 Mid', 'Dunk High', 'Zoom Vomero 5', 'Air Max 97', 'Pegasus Premium*', 'Vomero 18*', 'Alphafly 3 Proto*', 'ACG Torre Mid Waterproof', 'ACG Zoom Gaiadome GTX', 'ACG Air Mada', 'ACG Mountain Fly 2 Low', 'Air Max Goadome', 'ACG Ultrafly Trail']],
  adidas: [['adidas-'], ['Samba OG', 'Gazelle Indoor', 'Gazelle', 'Campus 00s', 'Handball Spezial', 'Superstar', 'SL 72', 'Taekwondo', 'Forum Low', 'Yeezy Boost 350 V2', 'Yeezy Slide', 'Yeezy 700', 'Ultraboost 1.0*', 'Adizero Adios Pro 4*', 'Adizero Evo SL*', 'Adizero Evo SL Shoes*', 'Adizero EVO SL Lucid*', 'Adizero Adios Pro Evo 1*', 'Adizero Boston 12*', 'AE 1', 'Anthony Edwards 1', 'Harden Vol 9', 'D.O.N. Issue 6', 'Samba XLG', 'Gazelle Bold', 'Superstar II', 'Adistar Cushion', 'Response CL', 'Spezial Handball', 'Country OG', 'Campus 80s', 'Adizero Takumi Sen 10*', 'Supernova Rise*']],
  'new-balance': [['New-Balance-'], ['9060', '2002R', '1906R', '990v6', '990v4', '530', '1000', '740', '327', '574', '204L', '1080v14*', 'FuelCell SC Elite v4*', 'FuelCell Rebel v4*', 'Fresh Foam X More v5*', 'Kawhi IV', 'TWO WXY v5', '480', '1906L', '9060 Ice', '1080v13*', '880v14*', '2010', '1000 Grey', '610', 'Made in USA 990v6', 'Made in UK 991v2']],
  asics: [['ASICS-', 'Asics-'], ['Gel-Kayano 14', 'Gel-1130', 'Gel-NYC', 'GT-2160', 'Gel-Quantum 360', 'Gel-Lyte III', 'Gel-NYC 2.0', 'Gel-Kahana 8', 'Novablast 5*', 'Superblast 2*', 'Metaspeed Sky Paris*', 'Gel-Nimbus 27*', 'Gel-Cumulus 27*', 'Gel-Venture 6', 'EX89', 'Gel-1130 RE', 'GT-2160 White', 'Gel-Kayano 12.1', 'Gel-Terrain', 'Gel-Sonoma 15-50', 'Gel-NYC Utility', 'Novablast 4*', 'Gel-Kayano 31*', 'Megablast*']],
  puma: [['Puma-', 'PUMA-'], ['Speedcat OG', 'Palermo', 'Suede Classic', 'LaMelo Ball MB.04', 'LaMelo Ball MB.03', 'Mostro', 'Avanti', 'Fenty Avanti', 'Deviate Nitro Elite 3*', 'Inverse', 'Clyde', 'Easy Rider', 'Speedcat Ballet', 'H-Street', 'Palermo Leather', 'All-Pro Nitro', 'Velocity Nitro 3*', 'MB.05']],
  converse: [['Converse-'], ['Chuck Taylor All Star 70 Hi', 'Chuck Taylor All Star 70 Ox', 'Run Star Hike', 'Run Star Motion', 'Weapon', 'SHAI 001', 'Chuck 70 Comme des Garcons', 'One Star', 'Chuck 70 Hi', 'Chuck 70 Low', 'Chuck Taylor All Star Lift', 'Run Star Legacy', 'Weapon CX', 'Chuck 70 Plus']],
  anta: [['Anta-', 'ANTA-'], ['Kai 1', 'Kai 2', 'Kai 3', 'KT 10', 'KT 9', 'Shock Wave 5', 'Kai 1 Speed', 'KT 8', 'KT 7', 'Kai Hat 2', 'Kai 2 Low', 'Shock Wave 4', 'Klay Thompson KT 10']],
  'way-of-wade': [['Li-Ning-'], ['Way of Wade 11', 'Way of Wade 10', 'Way of Wade 808', 'Wade All City 12', 'Wade Shadow 6', 'Yushuai 18', 'Way of Wade 9', 'Way of Wade 12', 'Way of Wade All City 11', 'Wade 808 3', 'Wade 808 4', 'Wade 808 Ultra', 'Way of Wade Shadow 5', 'Li-Ning Wade']],
  '361': [['361-', '361-Degrees-'], ['Joker 1', 'Joker 2', 'Big3 Future', 'AG3 Pro', 'Joker 1 Nikola Jokic', 'Joker 2 Nikola Jokic', 'Aaron Gordon AG3', 'Big3 5.0']],
  salomon: [['Salomon-'], ['XT-6', 'XT-Whisper', 'ACS Pro', 'XT-4 OG', 'Speedcross 3', 'XA Pro 3D', 'XT-Quest', 'XT-6 Expanse', 'XT-6 Gore-Tex', 'Speedcross 6', 'XT-Slate', 'ACS + OG', 'Odyssey ELMT', 'XT-Pu.Re']],
  'onitsuka-tiger': [['Onitsuka-Tiger-'], ['Mexico 66', 'Mexico 66 SD', 'Tokuten', 'Serrano', 'Mexico 66 Slip-On', 'Mexico 66 Paraty', 'California 78 EX', 'Tiger Corsair']],
  bape: [['A-Bathing-Ape-', 'Bape-'], ['Bape Sta', 'Bape Sta Low', 'SK8 Sta', 'Road Sta', 'Bape Sta Mid', 'Court Sta', 'Bape Sta 88', 'Sk8 Sta Mid']],
  timberland: [['Timberland-'], ['6 Inch Premium Boot', '3-Eye Lug Handsewn Boat Shoe', 'Euro Hiker', '6 Inch Boot', 'Premium 6 Inch Waterproof Boot', 'Field Boot', 'Timberland x Supreme', 'Timberland x Louis Vuitton']],
  ugg: [['UGG-'], ['Classic Mini II', 'Classic Ultra Mini', 'Tasman Slipper', 'Tazz Slipper', 'Classic Mini Platform', 'Lowmel']],
  'golden-goose': [['Golden-Goose-'], ['Super-Star', 'Ball Star', 'Mid Star', 'Hi Star', 'Superstar', 'Ballstar', 'Stardan', 'Running Sole', 'Purestar']],
  // niche (owner: more niche products)
  birkenstock: [['Birkenstock-'], ['Boston Suede', 'Boston Shearling', 'Arizona', 'London', 'Zermatt', 'Tokio']],
  clarks: [['Clarks-'], ['Wallabee', 'Wallabee Boot', 'Desert Boot', 'Desert Trek']],
  'rick-owens': [['Rick-Owens-'], ['Geobasket', 'Ramones', 'DRKSHDW Ramones', 'Jumbo Lace', 'Turbowpn', 'Geth Runner']],
  'maison-mihara-yasuhiro': [['Maison-Mihara-Yasuhiro-', 'Mihara-Yasuhiro-'], ['Blakey', 'Peterson', 'Hank', 'Wayne']],
  karhu: [['Karhu-'], ['Fusion 2.0', 'Synchron Classic', 'Mestari', 'Legacy 96', 'Aria 95']],
  diadora: [['Diadora-'], ['N9000', 'B.Elite', 'V7000', 'Mythos', 'Heritage']],
  merrell: [['Merrell-'], ['1TRL Hydro Moc', 'Moab 3', 'Agility Peak 5', 'Jungle Moc', 'Hydro Runner']],
  veja: [['Veja-'], ['V-10', 'Campo', 'Esplar', 'V-90', 'Rio Branco']],
  // niche runners and trail
  hoka: [['Hoka-One-One-', 'HOKA-', 'Hoka-'], ['Clifton 9*', 'Clifton 10*', 'Bondi 8*', 'Mafate Speed 4*', 'Speedgoat 6*', 'Tor Ultra Hi', 'Mach 6*', 'Rocket X 2*', 'Kaha 2 GTX', 'Ora Recovery Slide']],
  'on-running': [['On-', 'On-Running-'], ['Cloudmonster*', 'Cloudmonster 2*', 'Cloudtilt', 'Cloudsurfer*', 'Cloudnova', 'Cloud 6', 'Cloudboom Strike*', 'Cloudrunner 2*', 'Cloudaway']],
  saucony: [['Saucony-'], ['Shadow 6000', 'ProGrid Omni 9', 'Grid Azura 2000', 'Jazz Original', 'Endorphin Pro 4*', 'Endorphin Speed 4*', 'Shadow 5000', 'Matrix']],
  mizuno: [['Mizuno-'], ['Wave Prophecy', 'Wave Rider 10', 'Wave Rider 28*', 'Wave Rebellion Pro 2*', 'MXR', 'Wave Mujin TL']],
  // -40° boots (Mongolian winter)
  sorel: [['Sorel-'], ['Caribou', 'Caribou Boot', '1964 Pac Nylon', 'Joan of Arctic', 'Explorer Next Joan', 'Ona RMX Glacy', 'Buxton Lace']],
  'the-north-face': [['The-North-Face-'], ['Nuptse Bootie', 'Nuptse Mule', 'ThermoBall Bootie', 'Chilkat V Lace', 'Nuptse Apres Bootie', 'Glenclyffe']],
  'maison-margiela': [['Maison-Margiela-'], ['Replica GAT', 'Tabi', 'Replica Low', 'Replica', 'Tabi Boot', 'Future High', 'Fusion']]
};

const norm = s => String(s).toLowerCase().replace(/[’'"]/g, '').replace(/[^a-z0-9.]+/g, ' ').trim();
const STOP = new Set(['the', 'and', 'retro', 'og', 'low', 'high', 'mid', 'hi', 'ox']);
const spin = existsSync(SPIN) ? JSON.parse(readFileSync(SPIN, 'utf8')) : {};
const used = new Set(Object.values(spin).filter(Boolean));

let ddgOk = true;
async function ddg(q) {
  if (!ddgOk) return [];
  try {
    const h = await (await fetch('https://duckduckgo.com/?q=' + encodeURIComponent(q) + '&iax=images&ia=images', { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) })).text();
    const vqd = (h.match(/vqd=["']?([\d-]+)/) || [])[1]; if (!vqd) return [];
    const r = await fetch('https://duckduckgo.com/i.js?l=us-en&o=json&f=,,,,,&p=1&q=' + encodeURIComponent(q) + '&vqd=' + vqd, { headers: { 'User-Agent': UA, Referer: 'https://duckduckgo.com/' }, signal: AbortSignal.timeout(15000) });
    if (r.status !== 200) { ddgOk = false; console.log('  DuckDuckGo rate-limited; continue tomorrow'); return []; }
    return ((await r.json()).results || []).map(x => x.image).map(u => (u.match(/images\.stockx\.com\/(?:360\/([^/?"&]+)\/|images\/([^/?"&]+?)(?:-Product[^./?"&]*)?\.(?:jpg|png|webp))/i) || []).slice(1).find(Boolean)).filter(Boolean);
  } catch { return []; }
}

async function bing(q, first = 0) {
  const r = await fetch('https://www.bing.com/images/search?form=HDRSC2&first=' + first + '&q=' + encodeURIComponent(q), { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(20000) });
  const h = (await r.text()).replace(/&quot;/g, '"').replace(/\\\//g, '/');
  return [...h.matchAll(/https?:\/\/images\.stockx\.com\/(?:360\/([^/?"&]+)\/|images\/([^/?"&]+?)(?:-Product[^./?"&]*)?\.(?:jpg|png|webp))/gi)].map(m => m[1] || m[2]);
}
const has360 = async b => {
  for (const n of ['01', '36']) { const r = await fetch(`https://images.stockx.com/360/${b}/Images/${b}/Lv2/img${n}.jpg?w=40`, { headers: { 'User-Agent': UA } }).catch(() => null); if (!r || !r.ok) return false; }
  return true;
};
const frame = (b, n) => `https://images.stockx.com/360/${b}/Images/${b}/Lv2/img${String(n).padStart(2, '0')}.jpg?fit=fill&bg=FFFFFF&w=800&h=1000&fm=webp&trim=color&trim-tol=25&pad=40&q=80`;
const call = async (path, opt = {}) => { const r = await fetch(API + path, { ...opt, headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json', ...(opt.headers || {}) } }); return r.json(); };

const dbm = await import('../server/db.mjs'); await dbm.ready;
const median = a => { const s = a.filter(x => x > 0).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const only = process.argv.slice(2).filter(a => !a.startsWith('-'));
let added = 0;
for (const [brand, [prefixes, models]] of Object.entries(PLAN)) {
  if (only.length && !only.includes(brand)) continue;
  const have = (await dbm.db.all("SELECT id FROM products WHERE brand_slug=? AND active=1 AND cat='footwear'", [brand])).filter(r => spin[r.id]).length;
  let need = TARGET - have; if (need <= 0) { console.log(brand, 'already', have); continue; }
  const brandCny = median((await dbm.db.all("SELECT cny FROM products WHERE brand_slug=? AND cat='footwear'", [brand])).map(r => r.cny)) || 800;
  for (const m of models) {
    if (need <= 0) break;
    if (process.env.MODELS && !new RegExp(process.env.MODELS, 'i').test(m)) continue;   // MODELS=<regex>: only these searches
    const run = m.endsWith('*'), model = m.replace(/\*$/, '');
    const mw = norm(model).split(' ').filter(w => !STOP.has(w));
    let bases = [];
    try { bases = [...await bing('stockx ' + (brand === 'way-of-wade' ? 'Li-Ning' : brand.replace(/-/g, ' ')) + ' ' + model), ...await bing('stockx ' + model + ' sneaker', 35)]; if (!bases.length) bases = await ddg('stockx ' + (brand === 'way-of-wade' ? 'Li-Ning' : brand.replace(/-/g, ' ')) + ' ' + model); } catch (e) { console.log('search failed', e.message); await wait(5000); continue; }
    const lineCny = median((await dbm.db.all('SELECT cny FROM products WHERE brand_slug=? AND line LIKE ?', [brand, '%' + model + '%'])).map(r => r.cny)) || brandCny;
    for (const base of [...new Set(bases)]) {
      if (need <= 0) break;
      if (used.has(base) || !prefixes.some(p => base.startsWith(p)) || /(^|-)550(-|$)/.test(base)) continue;          // no NB 550 (the owner removed it)
      if (/(^|-)(GS|PS|TD|Kids|Infant|Toddler|Preschool|Little|Big-Kids|Baby|Crib)(-|$)/i.test(base)) continue;
      const words = norm(base.replace(/-/g, ' ')).split(' ');
      if (!mw.every(w => words.includes(w))) continue;
      if (!await has360(base)) { used.add(base); continue; }
      used.add(base);
      // colourway = the words of the StockX name after the model's last word
      const raw = base.split('-'), lastIdx = Math.max(...mw.map(w => raw.findIndex(x => norm(x) === w)));
      const colour = raw.slice(lastIdx + 1).join(' ').replace(/\b(W|Womens)\b/g, '').replace(/\s+/g, ' ').trim() || 'OG';
      const womens = /(^|-)(W|Womens)(-|$)/.test(base);
      const res = await call('/api/admin/products', { method: 'POST', body: JSON.stringify({ brand_slug: brand, type: run ? 'runner' : (/Boot|Slipper|Slide|Mini|Tasman|Boston|Arizona|Zermatt|Tokio|Clog|Moc|Wallabee Boot|Desert|Tazz|Caribou|Pac|Arctic|Glacy|Buxton|Bootie|Mule|Chilkat|Glenclyffe|Gaiadome|Torre|Goadome/i.test(model) ? 'boot' : 'sneaker'), model: (womens ? 'WMNS ' : '') + model, colour, cny: Math.round(lineCny), sizes: [] }) });
      if (!res.id) { console.log('  create failed', base, JSON.stringify(res).slice(0, 100)); continue; }
      const photos = [1, 5, 10, 19, 28].map(n => frame(base, n));
      await dbm.db.run('UPDATE products SET photo=?, photos=?, photo_src=? WHERE id=?', [photos[0], JSON.stringify(photos), 'https://stockx.com/' + base.toLowerCase(), res.id]);
      spin[res.id] = base; writeFileSync(SPIN, JSON.stringify(spin));
      added++; need--;
      console.log('  +', res.id, '←', base, res.price_mnt);
    }
    await wait(1500);
  }
  console.log(brand, 'now', TARGET - need, 'with 360°');
}
console.log('added', added);
process.exit(0);
