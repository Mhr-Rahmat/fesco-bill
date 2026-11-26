import { starterGuides } from '../src/content/guides.ts';

const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.'); process.exit(1); }
const published = new Date().toISOString();
// Ignore existing slugs: seeding never overwrites editorial changes or dates.
const response = await fetch(`${url}/rest/v1/articles?on_conflict=slug`, {
  method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' },
  body: JSON.stringify(starterGuides.map(article => ({ ...article, published_at: published, managed_by_feed: false }))),
  signal: AbortSignal.timeout(15000),
});
if (!response.ok) { console.error('Seeding failed. Check credentials and apply the SQL migration. No credentials have been logged.'); process.exit(1); }
console.log('Starter guides published. Existing articles and dates were preserved.');
