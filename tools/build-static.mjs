// LEVERA — build the public site into dist/ for static hosting (Vercel, Netlify, any CDN).
//   npm run build:static          → dist/ (pages, css, js, assets, product photos; no server, tools or data)
//   npx vercel deploy dist --prod → publish it (once: npx vercel login)
// Run the exports first so the catalogue and galleries are current:
//   node tools/export-gallery.mjs && node tools/export-db.mjs && node tools/seo.mjs
import { cpSync, rmSync, mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'dist');
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT);
const top = readdirSync(ROOT).filter(f => /\.(html|xml|txt|webmanifest)$/.test(f));
for (const f of top) cpSync(join(ROOT, f), join(OUT, f));
for (const d of ['css', 'js', 'assets', 'uploads']) if (existsSync(join(ROOT, d))) cpSync(join(ROOT, d), join(OUT, d), { recursive: true, filter: s => !/[\\/]uploads[\\/]live([\\/]|$)/.test(s) });
// Vercel settings: plain static files, the usual cache headers
const vc = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));
writeFileSync(join(OUT, 'vercel.json'), JSON.stringify({ ...vc, framework: null, buildCommand: null, outputDirectory: '.' }, null, 1));
const size = p => { const s = statSync(p); return s.isDirectory() ? readdirSync(p).reduce((a, f) => a + size(join(p, f)), 0) : s.size; };
console.log('dist/ ready:', top.length, 'pages,', Math.round(size(OUT) / 1048576), 'MB');
