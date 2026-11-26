import type { Article, Locale } from './types';

export type LibraryFilters = { query: string; kind: string; sort: string; page: number };
export function libraryFilters(params: URLSearchParams): LibraryFilters {
  const page = Number.parseInt(params.get('page') || '1',10);
  return { query: params.get('q') || '', kind: ['guide','update'].includes(params.get('type') || '') ? params.get('type')! : 'all', sort: ['oldest','title'].includes(params.get('sort') || '') ? params.get('sort')! : 'newest', page: Number.isSafeInteger(page) && page > 0 ? page : 1 };
}

export function readingTime(body: string, locale: Locale) {
  const words = body.replace(/^# /gm, '').trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / (locale === 'ur' ? 160 : 220)));
  return locale === 'ur' ? `${minutes.toLocaleString('ur-PK')} منٹ کا مطالعہ` : `${minutes} min read`;
}

export function articleSections(body: string) {
  const sections: { id: string; title: string; paragraphs: string[] }[] = [];
  for (const line of body.split('\n').map(line => line.trim()).filter(Boolean)) {
    if (line.startsWith('# ')) sections.push({ id: `read-${sections.length + 1}`, title: line.slice(2), paragraphs: [] });
    else {
      if (!sections.length) sections.push({ id: 'read-1', title: '', paragraphs: [] });
      sections[sections.length - 1].paragraphs.push(line);
    }
  }
  return sections;
}

export function searchArticles(articles: Article[], query: string, kind: string, sort: string, locale: Locale) {
  const normalize = (value: string) => value.normalize('NFKD').replace(/\p{M}/gu, '').toLocaleLowerCase().trim();
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return articles.filter(article => {
    const text = normalize(`${article.title[locale]} ${article.excerpt[locale]} ${article.body[locale]} ${article.title.en} ${article.excerpt.en}`);
    return (kind === 'all' || article.kind === kind) && words.every(word => text.includes(word));
  }).sort((a,b) => {
    if (sort === 'title') return (a.title[locale] || a.title.en).localeCompare(b.title[locale] || b.title.en, locale);
    const aDate = a.published_at ? Date.parse(a.published_at) : null;
    const bDate = b.published_at ? Date.parse(b.published_at) : null;
    if (aDate === null) return bDate === null ? 0 : 1;
    if (bDate === null) return -1;
    return sort === 'oldest' ? aDate - bDate : bDate - aDate;
  });
}
