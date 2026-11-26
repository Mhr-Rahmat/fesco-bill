import Link from 'next/link';
import Image from 'next/image';
import type { Locale } from '@/lib/types';
import { siteName } from '@/lib/config';

export function Brand({ locale, showLogo = false }: { locale: Locale; showLogo?: boolean }) {
  return <Link href={`/${locale}`} className="brand" aria-label={`${siteName} — ${locale === 'en' ? 'Home' : 'ہوم'}`}>
    {showLogo && <Image className="header-brand-logo" src="/fesco-logo.jpg" width={192} height={192} sizes="(max-width: 540px) 48px, 64px" alt={locale === 'en' ? 'FESCO logo' : 'فیسکو لوگو'} loading="eager"/>}
    <span className="brand-wordmark">FESCO<span className="brand-sub">{locale === 'en' ? 'BILL GUIDE' : 'بل گائیڈ'}</span></span>
  </Link>;
}
