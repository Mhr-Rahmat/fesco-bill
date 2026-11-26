import type { Metadata } from 'next';
import type { Locale } from './types';
export function localizedMetadata(locale: Locale, path: string, title: string, description: string): Metadata {
  const suffix = path ? `/${path}` : '';
  return { title, description, alternates: { canonical: `/${locale}${suffix}`, languages: { en: `/en${suffix}`, ur: `/ur${suffix}`, 'x-default': `/en${suffix}` } }, openGraph: { title, description, locale: locale === 'ur' ? 'ur_PK' : 'en_PK', url: `/${locale}${suffix}` } };
}
