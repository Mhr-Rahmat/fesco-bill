import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { siteName, siteUrl } from '@/lib/config';
import './globals.css';
import './navigation-content.css';
import './site-chrome.css';
import './home-share.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl), title: { default: `${siteName} — Check, Understand & Save Your Bill`, template: `%s | ${siteName}` },
  description: 'An independent English and Urdu guide to checking your FESCO bill on the official PITC portal, finding your reference number, and saving or printing your bill.',
  openGraph: { siteName, type: 'website' },
};
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = (await headers()).get('x-site-locale') === 'ur' ? 'ur' : 'en';
  return <html lang={locale} dir={locale === 'ur' ? 'rtl' : 'ltr'} data-scroll-behavior="smooth"><body>{children}</body></html>;
}
