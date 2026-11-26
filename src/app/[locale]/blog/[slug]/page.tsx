import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/types';
import { t } from '@/lib/i18n';
import { getPublicContent } from '@/lib/server/articles';
import { localizedMetadata } from '@/lib/metadata';
import { siteUrl } from '@/lib/config';
import { articleSections, readingTime } from '@/lib/reading';
import { ArticleActions } from '@/components/article-actions';
import { ArticleCards } from '@/components/articles';
import { NextSteps } from '@/components/next-steps';

export async function generateMetadata({ params }: {params: Promise<{locale: string; slug: string}>}) {
  const { locale, slug } = await params; if (!isLocale(locale)) return {};
  const { articles } = await getPublicContent(); const article = articles.find(a => a.slug === slug); if (!article) return {};
  return localizedMetadata(locale, `blog/${slug}`, article.title[locale] || article.title.en, article.excerpt[locale] || article.excerpt.en);
}
export default async function ArticlePage({ params }: {params: Promise<{locale: string; slug: string}>}) {
  const { locale, slug } = await params; if (!isLocale(locale)) notFound();
  const { articles } = await getPublicContent(); const article = articles.find(a => a.slug === slug); if (!article) notFound();
  const c = t(locale); const body = article.body[locale]; const sections = articleSections(body); const ur = locale === 'ur';
  const related = articles.filter(a => a.slug !== slug && a.kind === 'guide').slice(0,3);
  const schema = { '@context': 'https://schema.org', '@type': article.kind === 'guide' ? 'Article' : 'NewsArticle', headline: article.title[locale] || article.title.en, description: article.excerpt[locale] || article.excerpt.en, inLanguage: body ? locale : 'en', mainEntityOfPage: `${siteUrl}/${locale}/blog/${slug}`, ...(article.published_at ? { datePublished: article.published_at } : {}), ...(article.updated_at ? { dateModified: article.updated_at } : {}), ...(article.source_url ? { citation: article.source_url } : {}) };
  return <main id="main"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}/>
    <div className="container article-page"><nav className="breadcrumbs" aria-label={ur ? 'صفحے کا راستہ' : 'Breadcrumbs'}><Link href={`/${locale}`}>{c.home}</Link><span aria-hidden="true">/</span><Link href={`/${locale}/blog`}>{ur ? 'بلاگ اور رہنمائی' : 'Blog & guides'}</Link><span aria-hidden="true">/</span><span aria-current="page">{article.kind === 'guide' ? c.guides : c.updates}</span></nav>
      <article><header className="article-title"><h1 dir="auto">{article.title[locale] || article.title.en}</h1><p>{article.excerpt[locale] || c.unknownLanguage}</p><div className="article-meta"><span>{article.kind === 'guide' ? c.guides : c.updates}</span>{body && <span>{readingTime(body,locale)}</span>}{article.published_at ? <time dateTime={article.published_at}>{c.published}: {new Date(article.published_at).toLocaleDateString(ur ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Karachi' })}</time> : article.kind === 'update' ? <span>{c.notProvided}</span> : null}</div><ArticleActions locale={locale}/></header>
      <div className={`article-body-layout ${!body ? 'without-toc' : ''}`}>{!!body && <aside className="toc article-toc"><h2>{c.toc}</h2><nav aria-label={c.toc}>{sections.filter(s => s.title).map(s => <a href={`#${s.id}`} key={s.id}>{s.title}</a>)}</nav><Link className="text-link" href={`/${locale}#bill-check`}>{c.check}</Link></aside>}
        <div><div className="prose">{!body ? <p className="notice">{c.unknownLanguage}</p> : sections.map(section => <section id={section.id} key={section.id}>{section.title && <h2>{section.title}</h2>}{section.paragraphs.map((text,i) => <p key={i}>{text}</p>)}</section>)}</div>
        {article.source_url && <div className="original-source"><h2>{c.source}</h2><a href={article.source_url} target="_blank" rel="noopener noreferrer" dir="ltr">{new URL(article.source_url).hostname}</a><p>{ur ? 'مکمل متن اور بعد کی تبدیلیوں کے لیے اصل آفیشل اعلان پڑھیں۔' : 'Read the official announcement for the complete text and any later revisions.'}</p></div>}
        <Link className="text-link article-back" href={`/${locale}/blog`}>{c.backBlog}</Link></div>
      </div></article>
      {related.length > 0 && <section className="article-related"><h2>{c.related}</h2><ArticleCards articles={related} locale={locale}/></section>}
    </div><NextSteps locale={locale} page="article"/>
  </main>;
}
