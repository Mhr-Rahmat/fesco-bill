'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { Locale } from '@/lib/types';
import { t } from '@/lib/i18n';
import { Brand } from './brand';

export function Header({ locale }: { locale: Locale }) {
  const c = t(locale); const path = usePathname(); const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null); const header = useRef<HTMLElement>(null);
  const ur = locale === 'ur';
  const links = [
    [`/${locale}`, c.home], [`/${locale}/how-to-check`, c.guide],
    [`/${locale}/download-print`, ur ? 'ڈاؤن لوڈ اور پرنٹ' : 'Download & print'],
    [`/${locale}/blog`, ur ? 'بلاگ اور رہنمائی' : 'Blog & guides'],
    [`/${locale}/help`, c.help], [`/${locale}/faqs`, ur ? 'عام سوالات' : 'FAQs'],
    [`/${locale}/about`, c.about], [`/${locale}/contact`, c.contact],
  ];
  const current = (href: string) => path === href || (href.endsWith('/blog') && path.startsWith(`${href}/`));
  const switchPath = (lang: Locale) => path.replace(/^\/(en|ur)(?=\/|$)/, `/${lang}`);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
    const onPointer = (e: PointerEvent) => { if (!header.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('keydown', onKey); document.addEventListener('pointerdown', onPointer);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onPointer); };
  }, [open]);
  return <>
    <header className="site-header" ref={header}>
      <div className="container header-inner"><Brand locale={locale} showLogo/>
        <nav id="mobile-nav" aria-label={ur ? 'مرکزی مینو' : 'Main navigation'} className={`desktop-nav${open ? ' is-open' : ''}`}>{links.map(([href, label]) => <Link key={href} href={href} aria-current={current(href) ? 'page' : undefined} onClick={() => setOpen(false)}>{label}</Link>)}</nav>
        <div className="header-actions">
        <div className="language-switch" aria-label={ur ? 'زبان' : 'Language'}>{(['en', 'ur'] as Locale[]).map(lang => <a key={lang} href={switchPath(lang)} onClick={e => { e.currentTarget.href = `${switchPath(lang)}${window.location.search}${window.location.hash}`; }} lang={lang} aria-current={locale === lang ? 'true' : undefined}>{lang === 'en' ? 'EN' : 'اردو'}</a>)}</div>
        <button ref={toggle} className="mobile-toggle" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav">{open ? c.close : c.menu}</button>
      </div></div>
    </header>
  </>;
}
