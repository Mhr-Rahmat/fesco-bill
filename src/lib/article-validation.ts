import type { Article } from './types.ts';
import { officialUrl } from './feeds.ts';

export function validateArticle(input: Record<string, unknown>): Article {
  if (typeof input.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug) || input.slug.length > 100) throw new Error('Use a URL slug with lowercase letters, numbers, and single hyphens.');
  if (input.kind !== 'guide' && input.kind !== 'update') throw new Error('Choose Guide or Official update.');
  if (input.status !== 'draft' && input.status !== 'published') throw new Error('Choose Draft or Published.');
  const readPair = (key: string, max: number) => {
    const value = input[key];
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`Complete the ${key} fields.`);
    const obj = value as Record<string, unknown>;
    if (typeof obj.en !== 'string' || typeof obj.ur !== 'string' || obj.en.length > max || obj.ur.length > max) throw new Error(`Check the ${key} lengths.`);
    return { en: obj.en.trim(), ur: obj.ur.trim() };
  };
  const title = readPair('title',250); const excerpt = readPair('excerpt',700); const body = readPair('body',30000);
  const published = input.status === 'published';
  if (published && (!title.en || !excerpt.en || !body.en)) throw new Error('Published articles need an English title, introduction, and body.');
  if (published && input.kind === 'guide' && (!title.ur || !excerpt.ur || !body.ur)) throw new Error('Published guides need complete English and Urdu content.');
  let source_url = null;
  if (typeof input.source_url === 'string' && input.source_url.trim()) source_url = officialUrl(input.source_url.trim());
  if (input.kind === 'update' && !source_url) throw new Error('Official updates require an approved official source link.');
  let published_at = null;
  if (input.published_at) {
    if (typeof input.published_at !== 'string' || !Number.isFinite(Date.parse(input.published_at))) throw new Error('Use a valid publication date, or leave it blank.');
    const value = Date.parse(input.published_at);
    if (value > Date.now()) throw new Error('The publication date cannot be in the future.');
    published_at = new Date(value).toISOString();
  }
  return { slug: input.slug, kind: input.kind, status: input.status, title, excerpt, body, source_url, published_at };
}
