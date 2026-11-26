import { requireAdmin } from '@/lib/server/auth';
import { db } from '@/lib/server/db';
import { errorResponse, requireOrigin, readJson, HttpError } from '@/lib/server/security';
import { validateArticle } from '@/lib/article-validation';
import { fetchFeed, syncFeeds } from '@/lib/server/sync';
import { officialUrl } from '@/lib/feeds';
import type { Article } from '@/lib/types';
export const maxDuration = 300;

export async function GET() {
  try {
    await requireAdmin();
    const [articles, sources, messages, runs] = await Promise.all([
      db('articles?select=*&order=updated_at.desc&limit=300', { admin: true }),
      db('sources?select=*&order=created_at.desc', { admin: true }),
      db('contact_messages?select=*&order=created_at.desc&limit=100', { admin: true }),
      db('sync_runs?select=*&order=started_at.desc&limit=20', { admin: true }),
    ]);
    return Response.json({ articles, sources, messages, runs, cronConfigured: (process.env.CRON_SECRET?.length || 0) >= 32 }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return errorResponse(error); }
}
export async function POST(request: Request) {
  try {
    requireOrigin(request); await requireAdmin();
    const input = await readJson(request, 200000);
    switch(input.action) {
      case 'save-article': {
        let article: Article;
        try { article = validateArticle(input.article as Record<string, unknown>); } catch (error) { throw new HttpError(400, error instanceof Error ? error.message : 'Check the article fields.'); }
        const existing = await db<Article[]>(`articles?slug=eq.${article.slug}&select=published_at,kind`, { admin: true });
        // Only a guide gets its actual first website publication timestamp.
        // An official update keeps the source's date, including an unknown date.
        if (article.kind === 'guide' && !article.published_at && article.status === 'published') article.published_at = existing[0]?.published_at || new Date().toISOString();
        await db('articles?on_conflict=slug', { method: 'POST', admin: true, prefer: 'resolution=merge-duplicates,return=minimal', body: { ...article, managed_by_feed: false } });
        break;
      }
      case 'add-source': {
        if (typeof input.name !== 'string' || !input.name.trim() || input.name.length > 100 || typeof input.url !== 'string') throw new HttpError(400, 'Enter a source name and its RSS or Atom URL.');
        let url: string;
        try { url = officialUrl(input.url); } catch { throw new HttpError(400, 'Use an HTTPS feed on a listed official FESCO, PITC, or NEPRA domain.'); }
        const sources = await db<{ id: string; url: string }[]>('sources?select=id,url', { admin: true });
        if (sources.length >= 10) throw new HttpError(400, 'A maximum of ten sources can be configured.');
        if (sources.some(s => s.url === url)) throw new HttpError(400, 'This source has already been added.');
        try { const items = await fetchFeed(url); if (!items.length) throw new Error(); } catch { throw new HttpError(400, 'The source could not be verified as a usable official RSS or Atom feed. No source was added.'); }
        await db('sources', { method: 'POST', admin: true, prefer: 'return=minimal', body: { name: input.name.trim(), url, enabled: true } });
        break;
      }
      case 'toggle-source':
      case 'delete-source': {
        if (typeof input.id !== 'string' || !/^[a-f0-9-]{36}$/.test(input.id)) throw new HttpError(400, 'Choose a valid source.');
        if (input.action === 'toggle-source' && typeof input.enabled !== 'boolean') throw new HttpError(400, 'Choose a source state.');
        await db(`sources?id=eq.${input.id}`, { method: input.action === 'delete-source' ? 'DELETE' : 'PATCH', admin: true, prefer: 'return=minimal', ...(input.action === 'toggle-source' ? { body: { enabled: input.enabled } } : {}) });
        break;
      }
      case 'handle-message':
      case 'delete-message': {
        if (typeof input.id !== 'string' || !/^[a-f0-9-]{36}$/.test(input.id)) throw new HttpError(400, 'Choose a valid message.');
        await db(`contact_messages?id=eq.${input.id}`, { method: input.action === 'delete-message' ? 'DELETE' : 'PATCH', admin: true, prefer: 'return=minimal', ...(input.action === 'handle-message' ? { body: { status: 'handled' } } : {}) });
        break;
      }
      case 'sync': return Response.json({ ok: true, result: await syncFeeds() }, { headers: { 'Cache-Control': 'no-store' } });
      default: throw new HttpError(400, 'Choose a supported admin action.');
    }
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return errorResponse(error); }
}
