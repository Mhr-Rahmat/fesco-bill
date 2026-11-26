'use client';
import { useState } from 'react';
import Link from 'next/link';
import type { Locale } from '@/lib/types';

export function ArticleActions({ locale }: { locale: Locale }) {
  const ur = locale === 'ur'; const [message,setMessage] = useState(''); const [fallback,setFallback] = useState('');
  async function copyLink() {
    const url = new URL(window.location.href); url.hash = '';
    try { await navigator.clipboard.writeText(url.href); setFallback(''); setMessage(ur ? 'لنک کاپی ہو گیا۔' : 'Article link copied.'); }
    catch { setFallback(url.href); setMessage(ur ? 'یہ لنک منتخب کر کے کاپی کریں۔' : 'Select and copy this link.'); }
  }
  return <div className="article-actions"><div><button className="button secondary" onClick={copyLink}>{ur ? 'لنک کاپی کریں' : 'Copy article link'}</button><Link className="button secondary" href={`/${locale}/download-print`}>{ur ? 'بل پرنٹ یا ڈاؤن لوڈ کریں' : 'Print or download bill'}</Link></div><p role="status">{message}</p>{fallback && <input aria-label={ur ? 'مضمون کا لنک' : 'Article link'} readOnly value={fallback} onFocus={e => e.target.select()}/>}</div>;
}
