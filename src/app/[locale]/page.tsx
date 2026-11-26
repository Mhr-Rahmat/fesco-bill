import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/types';
import { t } from '@/lib/i18n';
import { localizedMetadata } from '@/lib/metadata';
import { getPublicContent } from '@/lib/server/articles';
import { BillForm } from '@/components/bill-form';
import { Steps } from '@/components/steps';
import { BillDiagram } from '@/components/bill-diagram';
import { ArticleCards } from '@/components/articles';
import { Faq } from '@/components/faq';
import { SocialShare } from '@/components/social-share';

export async function generateMetadata({ params }: { params: Promise<{locale: string}> }) {
  const { locale } = await params; if (!isLocale(locale)) return {};
  return localizedMetadata(locale, '', locale === 'en' ? 'FESCO Online Bill Check — View, Download & Print' : 'فیسکو بل آن لائن چیک، ڈاؤن لوڈ اور پرنٹ کریں', t(locale).intro);
}
export default async function Home({ params }: { params: Promise<{locale: string}> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const c = t(locale); const content = await getPublicContent();
  const updates = content.articles.filter(a => a.kind === 'update').slice(0, 3);
  const latest = [...updates, ...content.articles.filter(a => a.kind === 'guide')].slice(0,6);
  return <main id="main">
    <section className="hero"><div className="container hero-layout"><div className="hero-copy"><h1>{c.headline.split('\n').map((line,i) => <span key={line} className={i === 1 ? 'accent-text' : ''}>{i > 0 && ' '}{line}</span>)}</h1><p className="hero-intro">{c.intro}</p></div><div className="bill-check-stage"><SocialShare locale={locale} placement="bill"/><BillForm locale={locale}/></div><div className="hero-benefits">{[c.quick1,c.quick2,c.quick3].map(text => <span key={text}>{text}</span>)}</div></div></section>
    <div className="independent-note"><div className="container"><p>{c.footerNotice} <Link href={`/${locale}/disclaimer`}>{c.disclaimer}</Link></p></div></div>
    <section className="intro-section section"><div className="container intro-layout"><h2>{c.introTitle}</h2><p>{c.introText}</p></div></section>
    <Steps locale={locale}/><BillDiagram locale={locale}/>
    <section className="section"><div className="container everyday-grid">{[[c.readTitle,c.readText,'blog/understand-your-fesco-bill'],[c.saveTitle,c.saveText,'download-print'],[c.troubleTitle,c.troubleText,'help']].map(([title,body,path]) => <div className="everyday-item" key={path}><h2>{title}</h2><p>{body}</p><Link className="text-link" href={`/${locale}/${path}`}>{c.readGuide}</Link></div>)}</div></section>
    <section className="energy-strip"><div className="container"><div><h2>{c.energyTitle}</h2><p>{c.energyText}</p></div></div></section>
    <section className="section"><div className="container"><div className="section-heading heading-row"><div><h2>{c.latest}</h2><p>{c.latestText}</p></div><Link className="text-link" href={`/${locale}/blog`}>{c.allArticles}</Link></div>{!content.articles.some(a => a.kind === 'update') && <p className="subtle-notice">{content.state === 'unavailable' ? c.unavailable : c.noUpdates}</p>}<ArticleCards articles={latest} locale={locale}/>{content.lastSync && <p className="sync-note">{c.syncLabel}: <time dateTime={content.lastSync}>{new Date(content.lastSync).toLocaleString(locale === 'ur' ? 'ur-PK' : 'en-GB', { timeZone: 'Asia/Karachi' })} PKT</time></p>}</div></section>
    <section className="section faq-section"><div className="container faq-layout"><div><h2>{c.questions}</h2><p>{locale === 'en' ? 'Quick answers before you get started.' : 'شروع کرنے سے پہلے چند آسان جواب۔'}</p><Link className="text-link" href={`/${locale}/faqs`}>{c.allFaqs}</Link></div><Faq locale={locale} limit={6}/></div></section>
  </main>;
}
