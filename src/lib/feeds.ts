import { XMLParser, XMLValidator } from 'fast-xml-parser';

export const officialHosts = new Set(['fesco.com.pk', 'www.fesco.com.pk', 'mis.fesco.com.pk', 'pitc.com.pk', 'www.pitc.com.pk', 'bill.pitc.com.pk', 'nepra.org.pk', 'www.nepra.org.pk']);
export function officialUrl(input: string): string {
  const url = new URL(input);
  if (url.protocol !== 'https:' || !officialHosts.has(url.hostname) || url.username || url.password || (url.port && url.port !== '443')) throw new Error('Use an HTTPS URL on an approved official FESCO, PITC, or NEPRA host.');
  url.hash = ''; return url.toString();
}
function plain(value: unknown): string {
  const text = typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  return text.replace(/<[^>]*>/g, ' ').replace(/&(?:amp|lt|gt|quot|apos|nbsp);/g, x => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&nbsp;': ' ' })[x] || x).replace(/\s+/g, ' ').trim();
}
const asArray = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value : value ? [value] : []).filter(x => x && typeof x === 'object') as Record<string, unknown>[];
export type FeedItem = { title: string; excerpt: string; url: string; publishedAt: string | null; needsReview: boolean; };
export function parseFeed(xml: string, feedUrl: string): FeedItem[] {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true) throw new Error('The source is not a valid supported XML feed.');
  const parsed = new XMLParser({ ignoreAttributes: false, processEntities: false, parseTagValue: false, trimValues: true }).parse(xml);
  const rss = parsed.rss?.channel;
  const atom = parsed.feed;
  if (!rss && !atom) throw new Error('Use an RSS or Atom feed, not a website homepage.');
  const items = asArray(rss?.item || atom?.entry);
  const result: FeedItem[] = [];
  for (const item of items.slice(0, 30)) {
    const textTitle = typeof item.title === 'object' ? (item.title as Record<string, unknown>)['#text'] : item.title;
    const title = plain(textTitle).slice(0, 250);
    const rawDescription = item.description || item.summary || item['content:encoded'] || item.content;
    const description = plain(typeof rawDescription === 'object' && rawDescription ? (rawDescription as Record<string, unknown>)['#text'] : rawDescription);
    const excerpt = description.split(/\s+/).filter(Boolean).slice(0, 25).join(' ').slice(0, 400);
    const atomLink = asArray(item.link).find(x => !x['@_rel'] || x['@_rel'] === 'alternate')?.['@_href'];
    const link = typeof item.link === 'string' ? item.link : atomLink;
    if (!title || typeof link !== 'string') continue;
    let url: string;
    try { url = officialUrl(new URL(link, feedUrl).toString()); } catch { continue; }
    const date = plain(item.pubDate || item.published || item.updated || item['dc:date']);
    const timestamp = date ? Date.parse(date) : NaN;
    const future = Number.isFinite(timestamp) && timestamp > Date.now() + 300000;
    const publishedAt = Number.isFinite(timestamp) && !future ? new Date(timestamp).toISOString() : null;
    result.push({ title, excerpt, url, publishedAt, needsReview: !excerpt || future || (!!date && !publishedAt) });
  }
  return result;
}
