// LEVERA on Vercel: the whole store server (server/index.mjs) as one serverless function.
// vercel.json sends /api/*, /sitemap.xml and /uploads/live/* here; pages, styles, scripts and product photos are
// served straight from Vercel's CDN (the dist/ folder built by tools/build-static.mjs).
// Needs, in Vercel → Project → Settings → Environment Variables:
//   DATABASE_URL   mysql://user:pass@host:4000/levera?ssl=true   (a hosted MySQL: TiDB Cloud, Aiven, Railway…)
//   ADMIN_TOKEN    any long secret (the password for admin.html)
//   GEMINI_API_KEY (optional, the AI assistant) · TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID (optional, order alerts)
let handle;
export default async function (req, res) {
  if (!handle) handle = (await import('../server/index.mjs')).handle;   // connects to the database on first use
  return handle(req, res);
}
export const config = { maxDuration: 60 };
