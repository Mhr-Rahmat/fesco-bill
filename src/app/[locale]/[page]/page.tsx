import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import Link from 'next/link';
import { isLocale, type Locale } from '@/lib/types';
import { t } from '@/lib/i18n';
import { pageSlugs, contactEmail } from '@/lib/config';
import { localizedMetadata } from '@/lib/metadata';
import { pages } from '@/content/pages';
import { getPublicContent } from '@/lib/server/articles';
import { contactConfigured } from '@/lib/server/db';
import { Steps } from '@/components/steps';
import { BillDiagram } from '@/components/bill-diagram';
import { Faq } from '@/components/faq';
import { ContactForm } from '@/components/contact-form';
import { ArticleSearch } from '@/components/articles';
import { NextSteps } from '@/components/next-steps';
import { DownloadGuide } from '@/components/download-guide';
import { libraryFilters } from '@/lib/reading';

type SearchParams = Record<string, string | string[] | undefined>;

function heading(page: string, locale: Locale) {
  const c = t(locale);
  if (pages[page]) return { title: pages[page].title[locale], intro: pages[page].intro[locale] };
  return ({
    contact: { title: c.contactTitle, intro: c.contactIntro },
    'how-to-check': { title: c.guide, intro: c.stepIntro },
    'download-print': { title: locale === 'en' ? 'Download or print your FESCO bill' : 'اپنا فیسکو بل ڈاؤن لوڈ یا پرنٹ کریں', intro: c.saveText },
    faqs: { title: locale === 'en' ? 'Frequently asked questions' : 'اکثر پوچھے جانے والے سوالات', intro: c.questions },
    blog: { title: c.blog, intro: c.latestText },
  } as Record<string, { title: string; intro: string }>)[page];
}
export async function generateMetadata({ params }: { params: Promise<{locale: string; page: string}> }) {
  const { locale, page } = await params; if (!isLocale(locale) || !pageSlugs.includes(page)) return {};
  const h = heading(page, locale); return localizedMetadata(locale, page, h.title, h.intro);
}
export default async function ContentPage({ params, searchParams }: { params: Promise<{locale: string; page: string}>; searchParams: Promise<SearchParams> }) {
  const { locale, page } = await params; if (!isLocale(locale) || !pageSlugs.includes(page)) notFound();
  const c = t(locale); const h = heading(page,locale);
  return <main id="main"><section className="page-heading"><div className="container"><nav className="breadcrumbs" aria-label={locale === 'en' ? 'Breadcrumbs' : 'صفحے کا راستہ'}><Link href={`/${locale}`}>{c.home}</Link><span aria-hidden="true">/</span><span aria-current="page">{h.title}</span></nav><h1>{h.title}</h1><p>{h.intro}</p></div></section>
    {page === 'how-to-check' && <><Steps locale={locale}/><BillDiagram locale={locale}/><div className="container page-cta"><Link className="button primary" href={`/${locale}#bill-check`}>{c.check}</Link></div></>}
    {page === 'download-print' && <DownloadGuide locale={locale}/>}
    {page === 'faqs' && <section className="section"><div className="container reading-width"><Faq locale={locale} searchable/></div></section>}
    {page === 'contact' && <section className="section"><div className="container contact-layout"><ContactForm locale={locale} configured={contactConfigured()}/><aside className="contact-aside"><h2>{locale === 'en' ? 'For electricity account help' : 'بجلی کے اکاؤنٹ کی مدد'}</h2><p>{locale === 'en' ? 'This inbox is for the website. Your electricity provider handles bill corrections, connection details, and electricity complaints.' : 'یہ ان باکس ویب سائٹ کے لیے ہے۔ بل کی درستگی، کنکشن کی معلومات اور بجلی کی شکایات بجلی فراہم کرنے والا ادارہ سنبھالتا ہے۔'}</p>{contactEmail && <><h3>{c.email}</h3><a href={`mailto:${contactEmail}`} dir="ltr">{contactEmail}</a></>}<p><Link href={`/${locale}/privacy-policy`}>{c.privacy}</Link></p></aside></div></section>}
    {page === 'blog' && <BlogSection locale={locale} searchParams={searchParams}/>}
    {page === 'help' && <div className="container support-actions"><Link className="button primary" href={`/${locale}#bill-check`}>{c.check}</Link><Link className="text-link" href={`/${locale}/contact`}>{locale === 'en' ? 'Report a website issue' : 'ویب سائٹ کے مسئلے کی اطلاع دیں'}</Link></div>}
    {pages[page] && <section className="section"><div className="container prose-layout"><aside className="toc"><h2>{c.toc}</h2>{pages[page].sections.map((s,i) => <a key={i} href={`#section-${i}`}>{s.title[locale]}</a>)}</aside><div className="prose">{pages[page].sections.map((s,i) => <section id={`section-${i}`} key={i}><h2>{s.title[locale]}</h2><p>{s.body[locale]}</p></section>)}</div></div></section>}
    <NextSteps locale={locale} page={page}/>
  </main>;
}
async function BlogSection({ locale, searchParams }: {locale: Locale; searchParams: Promise<SearchParams>}) {
  const c = t(locale); const content = await getPublicContent();
  const query = await searchParams;
  const initialFilters = libraryFilters(new URLSearchParams(Object.entries(query).flatMap(([key,value]) => value === undefined ? [] : [[key,Array.isArray(value) ? value[0] : value]])));
  return <section className="section blog-section"><div className="container"><Suspense fallback={<p role="status">{locale === 'en' ? 'Loading articles…' : 'مضامین لوڈ ہو رہے ہیں…'}</p>}><ArticleSearch articles={content.articles} locale={locale} initialFilters={initialFilters}/></Suspense>{!content.articles.some(a => a.kind === 'update') && <p className="notice blog-source-notice">{content.state === 'unavailable' ? c.unavailable : c.noUpdates}</p>}{content.lastSync && <p className="sync-note">{c.syncLabel}: {new Date(content.lastSync).toLocaleString(locale === 'ur' ? 'ur-PK' : 'en-GB', { timeZone: 'Asia/Karachi' })} PKT</p>}</div></section>;
}
