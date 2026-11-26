import Link from 'next/link';
import type { Locale } from '@/lib/types';
import { t } from '@/lib/i18n';
import { siteName } from '@/lib/config';
import { Brand } from './brand';

export function Footer({ locale }: { locale: Locale }) {
  const c = t(locale);
  return <footer className="site-footer"><div className="container footer-main">
    <div className="footer-brand"><Brand locale={locale}/><p>{c.footerText}</p><p className="footer-independent">{c.footerNotice}</p></div>
    <div><h3>{c.resources}</h3><Link href={`/${locale}`}>{c.home}</Link><Link href={`/${locale}/how-to-check`}>{c.guide}</Link><Link href={`/${locale}/download-print`}>{locale === 'en' ? 'Download & print' : 'ڈاؤن لوڈ اور پرنٹ'}</Link><Link href={`/${locale}/blog`}>{c.blog}</Link><Link href={`/${locale}/help`}>{c.help}</Link><Link href={`/${locale}/faqs`}>{locale === 'en' ? 'FAQs' : 'عام سوالات'}</Link></div>
    <div><h3>{c.information}</h3>{[['about', c.about], ['contact', c.contact], ['privacy-policy', c.privacy], ['terms', c.terms], ['disclaimer', c.disclaimer]].map(([slug,label]) => <Link key={slug} href={`/${locale}/${slug}`}>{label}</Link>)}</div>
  </div><div className="container footer-bottom"><span>© {new Date().getFullYear()} {siteName}</span><span>{locale === 'en' ? 'Built to make everyday things easier.' : 'روزمرہ کام آسان بنانے کی ایک کوشش۔'}</span></div></footer>;
}
