import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/types';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { SocialShare } from '@/components/social-share';
import { t } from '@/lib/i18n';
export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  return <><a className="skip-link" href="#main">{t(locale).skip}</a><Header locale={locale}/><SocialShare locale={locale}/>{children}<Footer locale={locale}/></>;
}
