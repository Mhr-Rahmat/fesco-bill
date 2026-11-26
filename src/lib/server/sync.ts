import 'server-only';
import { createHash } from 'node:crypto';
import { officialUrl, parseFeed, type FeedItem } from '../feeds';
import type { Article, Source } from '../types';
import { db } from './db';
import { HttpError } from './security';

export async function fetchFeed(input: string): Promise<FeedItem[]> {
  let url = officialUrl(input);
  for (let i = 0; i < 4; i++) {
    const response = await fetch(url, { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(12000), headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml', 'User-Agent': 'FESCOBillGuide/1.0 (official-feed-reader)' } });
    if (response.status >= 300 && response.status < 400) { const to = response.headers.get('location'); if (!to) throw new Error('The feed redirected without a destination.'); url = officialUrl(new URL(to, url).toString()); continue; }
    if (!response.ok) throw new Error(`The feed returned HTTP ${response.status}.`);
    const reader = response.body?.getReader(); if (!reader) throw new Error('The feed returned no content.');
    let bytes = 0; const chunks: Uint8Array[] = [];
    while (true) { const { value, done } = await reader.read(); if (done) break; bytes += value.byteLength; if (bytes > 1048576) { await reader.cancel(); throw new Error('The feed exceeds the 1 MB import limit.'); } chunks.push(value); }
    return parseFeed(Buffer.concat(chunks).toString('utf8'), url);
  }
  throw new Error('The feed redirected too many times.');
}

export async function syncFeeds() {
  const runId = crypto.randomUUID();
  const lock = await db<boolean>('rpc/acquire_sync_lock', { method: 'POST', admin: true, body: { p_owner: runId } });
  if (!lock) throw new HttpError(409, 'An update check is already running.');
  let imported = 0; let changed = 0; let failed = 0; let checked = 0;
  try {
    await db('sync_runs', { method: 'POST', admin: true, prefer: 'return=minimal', body: { id: runId } });
    const sources = await db<Source[]>('sources?enabled=eq.true&select=*&limit=10', { admin: true });
    for (const source of sources) {
      try {
        const items = await fetchFeed(source.url);
        if (!items.length) throw new Error('No supported official article links were found.');
        for (const item of items) {
          const hash = createHash('sha256').update(JSON.stringify(item)).digest('hex');
          const existing = await db<{ slug: string; status: string; source_hash: string | null; managed_by_feed: boolean }[]>(`articles?source_url=eq.${encodeURIComponent(item.url)}&select=slug,status,source_hash,managed_by_feed`, { admin: true });
          if (existing[0]?.source_hash === hash || existing[0]?.managed_by_feed === false) continue;
          const isUrdu = /[\u0600-\u06FF]/.test(item.title);
          const article: Article & { source_hash: string; managed_by_feed: boolean } = {
            slug: existing[0]?.slug || `official-${createHash('sha256').update(item.url).digest('hex').slice(0, 16)}`,
            kind: 'update', title: { en: item.title, ur: isUrdu ? item.title : '' },
            excerpt: { en: item.excerpt || 'Read the original announcement on the official website.', ur: isUrdu ? item.excerpt : '' },
            body: { en: `# Official source excerpt\n${item.excerpt || 'Open the original source to read this announcement.'}\n\n# Read the original announcement\nThis is a short attributed extract, not an independently written report. Follow the original source link for the full text and any later changes.`, ur: isUrdu ? `# اصل آفیشل متن کا مختصر اقتباس\n${item.excerpt}\n\n# اصل اعلان پڑھیں\nیہ اصل ذریعے سے مختصر اقتباس ہے۔ مکمل متن اور بعد کی تبدیلیوں کے لیے اصل ذریعے کا لنک کھولیں۔` : '' },
            status: existing[0] ? (existing[0].status as Article['status']) : item.needsReview ? 'draft' : 'published',
            published_at: item.publishedAt, source_url: item.url, source_hash: hash, managed_by_feed: true,
          };
          // A changed item that no longer passes checks is held for review.
          if (item.needsReview) article.status = 'draft';
          await db('articles?on_conflict=source_url', { method: 'POST', admin: true, prefer: 'resolution=merge-duplicates,return=minimal', body: article });
          if (existing.length) changed++; else imported++;
        }
        await db(`sources?id=eq.${source.id}`, { method: 'PATCH', admin: true, prefer: 'return=minimal', body: { last_success_at: new Date().toISOString(), last_error: null } });
        checked++;
      } catch {
        failed++;
        await db(`sources?id=eq.${source.id}`, { method: 'PATCH', admin: true, prefer: 'return=minimal', body: { last_error: 'Source could not be checked. Verify feed availability and format; previously published items were preserved.' } });
      }
    }
    const status = !sources.length ? 'no_sources' : failed ? 'partial_failure' : 'success';
    await db(`sync_runs?id=eq.${runId}`, { method: 'PATCH', admin: true, prefer: 'return=minimal', body: { finished_at: new Date().toISOString(), status, imported, changed, failed, checked } });
    return { status, imported, changed, failed, checked };
  } catch (error) {
    try { await db(`sync_runs?id=eq.${runId}`, { method: 'PATCH', admin: true, prefer: 'return=minimal', body: { finished_at: new Date().toISOString(), status: 'failed' } }); } catch {}
    throw error;
  } finally { await db('rpc/release_sync_lock', { method: 'POST', admin: true, body: { p_owner: runId } }); }
}
