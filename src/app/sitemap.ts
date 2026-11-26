import type { MetadataRoute } from 'next';
import { siteUrl, pageSlugs } from '@/lib/config';
import { getPublicContent } from '@/lib/server/articles';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { articles } = await getPublicContent();
  return ['', ...pageSlugs, ...articles.map(a => `blog/${a.slug}`)].flatMap(path => ['en','ur'].map(locale => ({ url: `${siteUrl}/${locale}${path ? `/${path}` : ''}`, alternates: { languages: { en: `${siteUrl}/en${path ? `/${path}` : ''}`, ur: `${siteUrl}/ur${path ? `/${path}` : ''}` } } })));
}
