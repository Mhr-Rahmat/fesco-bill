import Link from 'next/link';
import type { Locale } from '@/lib/types';
import { t } from '@/lib/i18n';

export function NextSteps({ locale, page }: { locale: Locale; page: string }) {
  const c = t(locale); const ur = locale === 'ur';
  const links = [
    { page: '', href: `/${locale}#bill-check`, title: c.check, description: ur ? 'ریفرنس نمبر یا کسٹمر آئی ڈی سے بل چیک کریں۔' : 'Check using your reference number or customer ID.' },
    { page: 'download-print', href: `/${locale}/download-print`, title: ur ? 'بل محفوظ یا پرنٹ کریں' : 'Save or print your bill', description: ur ? 'موبائل اور کمپیوٹر کے لیے ہدایات۔' : 'Instructions for your phone and computer.' },
    { page: 'help', href: `/${locale}/help`, title: ur ? 'بل کھولنے میں مسئلہ ہے؟' : 'Having trouble?', description: ur ? 'عام مسائل کا حل تلاش کریں۔' : 'Work through common bill-check problems.' },
    { page: 'faqs', href: `/${locale}/faqs`, title: ur ? 'عام سوالات کے جواب' : 'Find a quick answer', description: ur ? 'تلاش کے ساتھ سوالات اور جوابات۔' : 'Search the frequently asked questions.' },
  ].filter(item => item.page !== page).slice(0,3);
  const policy = ['privacy-policy','terms','disclaimer'].includes(page);
  return <section className="next-steps"><div className="container"><h2>{policy ? (ur ? 'ویب سائٹ کی مزید معلومات' : 'More about this website') : (ur ? 'اگلا قدم' : 'A useful next step')}</h2><div className="next-links">{policy ? [['about',c.about],['contact',c.contact],['privacy-policy',c.privacy],['terms',c.terms],['disclaimer',c.disclaimer]].filter(([slug]) => slug !== page).map(([slug,title]) => <Link key={slug} href={`/${locale}/${slug}`}>{title}</Link>) : links.map(link => <Link key={link.href} href={link.href}><h3>{link.title}</h3><p>{link.description}</p></Link>)}</div></div></section>;
}
