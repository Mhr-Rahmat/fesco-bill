export type Locale = 'en' | 'ur';
export type Bilingual = Record<Locale, string>;
export type Article = {
  slug: string;
  kind: 'guide' | 'update';
  title: Bilingual;
  excerpt: Bilingual;
  body: Record<Locale, string>;
  status: 'draft' | 'published';
  source_url: string | null;
  published_at: string | null;
  updated_at?: string;
};
export type Source = { id: string; name: string; url: string; enabled: boolean; last_success_at: string | null; last_error: string | null };
export const locales: Locale[] = ['en', 'ur'];
export function isLocale(value: string): value is Locale { return value === 'en' || value === 'ur'; }
