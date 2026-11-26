'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { Article, Locale } from '@/lib/types';
import { t } from '@/lib/i18n';
import { libraryFilters, readingTime, searchArticles, type LibraryFilters } from '@/lib/reading';

const guideVisuals: Record<string, { src: string; alt: Record<Locale, string> }> = {
  'check-fesco-bill-online': {
    src: '/blog/check-bill-online.png',
    alt: { en: 'Check bill online guide', ur: 'آن لائن بل چیک کرنے کی رہنمائی' },
  },
  'find-your-reference-number': {
    src: '/blog/reference-number.png',
    alt: { en: 'Find your reference number guide', ur: 'ریفرنس نمبر تلاش کرنے کی رہنمائی' },
  },
  'save-bill-as-pdf': {
    src: '/blog/save-bill-as-pdf.png',
    alt: { en: 'Save your bill as a PDF guide', ur: 'بل کو پی ڈی ایف میں محفوظ کرنے کی رہنمائی' },
  },
  'print-duplicate-electricity-bill': {
    src: '/blog/print-bill-copy.png',
    alt: { en: 'Print a copy of your electricity bill guide', ur: 'بجلی کے بل کی کاپی پرنٹ کرنے کی رہنمائی' },
  },
  'understand-your-fesco-bill': {
    src: '/blog/bill-main-fields.png',
    alt: { en: 'Understand the main fields on your bill guide', ur: 'بل کے اہم خانوں کو سمجھنے کی رہنمائی' },
  },
  'bill-not-showing-help': {
    src: '/blog/bill-not-showing.png',
    alt: { en: 'Help when your bill is not showing', ur: 'بل نظر نہ آنے پر مدد' },
  },
};

export function ArticleCards({ articles, locale }: { articles: Article[]; locale: Locale }) {
  const c = t(locale);
  return <div className="article-grid">{articles.map((article, index) => {
    const visual = guideVisuals[article.slug];
    return <article className="article-card" key={article.slug}>
      <Link className="article-card-link" href={`/${locale}/blog/${article.slug}`}>
        {visual && <span className="article-card-media"><Image className="article-card-image" src={visual.src} alt={visual.alt[locale]} width={1254} height={1254} sizes="(max-width: 540px) calc(100vw - 36px), (max-width: 800px) calc(50vw - 46px), 363px" loading={index === 0 ? 'eager' : 'lazy'}/></span>}
        <h3 dir="auto">{article.title[locale] || article.title.en}</h3>
        <div className="article-meta"><span>{article.kind === 'guide' ? c.guides : c.updates}</span><span>{readingTime(article.body[locale] || article.body.en, locale)}</span></div>
        <p>{article.excerpt[locale] || (locale === 'ur' ? c.unknownLanguage : article.excerpt.en)}</p>
        <span className="article-read">{locale === 'en' ? 'Read article' : 'مضمون پڑھیں'}</span>
      </Link>
      {article.published_at && <time className="article-card-date" dateTime={article.published_at}>{new Date(article.published_at).toLocaleDateString(locale === 'ur' ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi' })}</time>}
    </article>;
  })}</div>;
}

const initial: LibraryFilters = { query: '', kind: 'all', sort: 'newest', page: 1 };
export function ArticleSearch({ articles, locale, initialFilters = initial }: { articles: Article[]; locale: Locale; initialFilters?: LibraryFilters }) {
  const [filters, setFilters] = useState<LibraryFilters>(initialFilters); const c = t(locale); const ur = locale === 'ur';
  const searchParams = useSearchParams().toString();
  useEffect(() => {
    setFilters(libraryFilters(new URLSearchParams(searchParams)));
  }, [searchParams]);
  function update(changes: Partial<LibraryFilters>) {
    const next = { ...filters, page: 1, ...changes }; setFilters(next);
    const url = new URL(window.location.href);
    for (const [key,value] of Object.entries({ q: next.query, type: next.kind === 'all' ? '' : next.kind, sort: next.sort === 'newest' ? '' : next.sort, page: next.page === 1 ? '' : String(next.page) })) {
      if (value) url.searchParams.set(key,value); else url.searchParams.delete(key);
    }
    window.history.replaceState(null,'',`${url.pathname}${url.search}${url.hash}`);
  }
  const visible = searchArticles(articles,filters.query,filters.kind,filters.sort,locale);
  const pages = Math.max(1,Math.ceil(visible.length / 6)); const page = Math.min(filters.page,pages);
  const featured = filters.query.trim() === '' && filters.kind === 'all' && filters.sort === 'newest' && page === 1 ? articles.find(a => a.slug === 'check-fesco-bill-online' && a.kind === 'guide') : undefined;
  const active = !!filters.query || filters.kind !== 'all' || filters.sort !== 'newest';
  return <>
    {featured && <section className="featured-guide" aria-labelledby="featured-title"><div><h2 id="featured-title">{ur ? 'اپنا پہلا بل آن لائن چیک کریں' : 'Your first online bill check, step by step.'}</h2><p>{featured.excerpt[locale] || featured.excerpt.en}</p><Link className="button primary" href={`/${locale}/blog/${featured.slug}`}>{ur ? 'رہنمائی پڑھیں' : 'Start with this guide'}</Link></div><div className="featured-path"><h3>{ur ? 'شروع کرنے سے پہلے' : 'Before you begin'}</h3><p>{ur ? 'پچھلا بل ساتھ رکھیں اور یہ تین چیزیں یاد رکھیں۔' : 'Have a previous bill ready, then follow three simple steps.'}</p><ol><li>{ur ? 'ریفرنس نمبر تلاش کریں' : 'Find your reference number'}</li><li>{ur ? 'آفیشل پورٹل پر بل کھولیں' : 'Open your bill on the official portal'}</li><li>{ur ? 'کاپی محفوظ یا پرنٹ کریں' : 'Save or print a copy'}</li></ol></div></section>}
    <div className="library-heading"><h2>{ur ? 'رہنما مضامین کی لائبریری' : 'Explore the library'}</h2><p>{ur ? 'بل چیک کرنے سے لے کر محفوظ کرنے تک، اپنی ضرورت کا جواب تلاش کریں۔' : 'From finding your number to saving a copy. Find the answer you need.'}</p></div>
    <div className="article-controls"><div className="article-search-field"><label htmlFor="article-search">{c.search}</label><div className="search-input"><input id="article-search" type="search" placeholder={ur ? 'مثلاً ریفرنس نمبر یا پی ڈی ایف' : 'Try reference number or PDF'} value={filters.query} onChange={e => update({ query: e.target.value })}/>{filters.query && <button className="search-clear" onClick={() => update({ query: '' })}>{ur ? 'صاف کریں' : 'Clear'}</button>}</div></div>
      <div className="article-sort"><label htmlFor="article-sort">{ur ? 'ترتیب' : 'Sort by'}</label><select id="article-sort" value={filters.sort} onChange={e => update({ sort: e.target.value })}><option value="newest">{ur ? 'نئے پہلے' : 'Newest first'}</option><option value="oldest">{ur ? 'پرانے پہلے' : 'Oldest first'}</option><option value="title">{ur ? 'عنوان کے مطابق' : 'Title A–Z'}</option></select></div>
    </div>
    <div className="library-filters"><div className="filter-tabs" role="group" aria-label={ur ? 'مضمون کی قسم' : 'Article type'}>{[['all', c.all], ['guide', c.guides], ['update', c.updates]].map(([value,label]) => <button key={value} onClick={() => update({ kind: value })} aria-pressed={filters.kind === value}>{label}<span>{(value === 'all' ? articles : articles.filter(a => a.kind === value)).length.toLocaleString(ur ? 'ur-PK' : 'en-GB')}</span></button>)}</div>{active && <button className="reset-filters" onClick={() => update(initial)}>{ur ? 'فلٹر ختم کریں' : 'Reset filters'}</button>}</div>
    <p className="result-count" role="status">{ur ? `${visible.length.toLocaleString('ur-PK')} مضامین دستیاب ہیں` : `${visible.length} ${visible.length === 1 ? 'article' : 'articles'} found`}</p>
    {visible.length ? <ArticleCards articles={visible.slice((page-1)*6,page*6)} locale={locale}/> : <div className="empty-state"><h3>{ur ? 'کوئی مضمون نہیں ملا' : 'No matching articles'}</h3><p>{filters.kind === 'update' && !articles.some(a => a.kind === 'update') ? c.noUpdates : c.noResults}</p><button className="button secondary" onClick={() => update(initial)}>{ur ? 'تمام مضامین دیکھیں' : 'View all articles'}</button></div>}
    {pages > 1 && <nav className="pagination" aria-label={ur ? 'مضامین کے صفحات' : 'Article pages'}><button className="button secondary" disabled={page === 1} onClick={() => update({page:page-1})}>{ur ? 'پچھلا' : 'Previous'}</button><span>{ur ? `صفحہ ${page} از ${pages}` : `Page ${page} of ${pages}`}</span><button className="button secondary" disabled={page === pages} onClick={() => update({page:page+1})}>{ur ? 'اگلا' : 'Next'}</button></nav>}
  </>;
}
