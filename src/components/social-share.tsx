'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { siteUrl } from '@/lib/config';
import type { Locale } from '@/lib/types';

export function SocialShare({ locale, placement = 'page' }: { locale: Locale; placement?: 'page' | 'bill' }) {
  const ur = locale === 'ur'; const path = usePathname();
  const [origin,setOrigin] = useState(''); const [message,setMessage] = useState(''); const [fallback,setFallback] = useState('');
  useEffect(() => { setOrigin(window.location.origin); }, []);
  useEffect(() => { setMessage(''); setFallback(''); }, [path]);
  // Share the public page only; omit query strings, fragments and bill identifiers.
  const url = `${origin || siteUrl}${path}`; const encoded = encodeURIComponent(url);
  async function share() {
    setMessage(''); setFallback('');
    if (navigator.share) {
      try { await navigator.share({title:document.title,url}); return; }
      catch (error) { if (error instanceof DOMException && error.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); setMessage(ur ? 'صفحے کا لنک کاپی ہو گیا۔' : 'Page link copied.'); }
    catch { setFallback(url); setMessage(ur ? 'یہ لنک منتخب کر کے کاپی کریں۔' : 'Select and copy this link.'); }
  }
  if (placement === 'page' && path === `/${locale}`) return null;
  return <div className="social-share-anchor"><div className="social-share">
    <nav className="social-share-buttons" aria-label={ur ? 'یہ صفحہ شیئر کریں' : 'Share this page'}>
      <a className="social-whatsapp" href={`https://wa.me/?text=${encoded}`} target="_blank" rel="noopener noreferrer" aria-label={ur ? 'واٹس ایپ پر شیئر کریں' : 'Share on WhatsApp'} title="WhatsApp">
        <img src="/social/whatsapp.svg" width={24} height={24} alt="" aria-hidden="true"/>
      </a>
      <a className="social-facebook" href={`https://www.facebook.com/sharer/sharer.php?u=${encoded}`} target="_blank" rel="noopener noreferrer" aria-label={ur ? 'فیس بک پر شیئر کریں' : 'Share on Facebook'} title="Facebook">
        <img src="/social/facebook.svg" width={24} height={24} alt="" aria-hidden="true"/>
      </a>
      <a className="social-x" href={`https://twitter.com/intent/tweet?url=${encoded}`} target="_blank" rel="noopener noreferrer" aria-label={ur ? 'ایکس پر شیئر کریں' : 'Share on X'} title="X">
        <img src="/social/x.svg" width={24} height={24} alt="" aria-hidden="true"/>
      </a>
      <button type="button" className="share-main" onClick={share} aria-label={ur ? 'صفحہ شیئر کریں یا لنک کاپی کریں' : 'Share page or copy link'}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3m-4 4 4-4 4 4M6 11H4v10h16V11h-2"/></svg><span>{ur ? 'شیئر' : 'Share'}</span>
      </button>
    </nav>
    {(message || fallback) && <div className="share-feedback"><p role="status">{message}</p>{fallback && <input aria-label={ur ? 'صفحے کا لنک' : 'Page link'} value={fallback} readOnly onFocus={event => event.target.select()}/>}</div>}
  </div></div>;
}
