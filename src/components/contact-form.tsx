'use client';
import { useState, useEffect, useRef, type FormEvent } from 'react';
import type { Locale } from '@/lib/types';
import { t } from '@/lib/i18n';

type Fields = 'name' | 'email' | 'message';
export function ContactForm({ locale, configured }: { locale: Locale; configured: boolean }) {
  const c = t(locale); const ur = locale === 'ur';
  const [pending,setPending] = useState(false); const [notice,setNotice] = useState(''); const [success,setSuccess] = useState(false);
  const [started,setStarted] = useState(0); const [errors,setErrors] = useState<Partial<Record<Fields,string>>>({}); const [length,setLength] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => setStarted(Date.now()), []);
  function clearError(field: Fields) { setErrors(previous => ({ ...previous, [field]: '' })); }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (pending || success) return;
    setNotice(''); const form = e.currentTarget; const data = Object.fromEntries(new FormData(form));
    const invalid: Partial<Record<Fields,string>> = {};
    if (String(data.name || '').trim().length < 2) invalid.name = ur ? 'کم از کم ۲ حروف کا نام درج کریں۔' : 'Enter a name with at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email || '').trim())) invalid.email = ur ? 'درست ای میل درج کریں، مثلاً name@example.com۔' : 'Enter a valid email, such as name@example.com.';
    if (String(data.message || '').trim().length < 10) invalid.message = ur ? 'کم از کم ۱۰ حروف کا پیغام درج کریں۔' : 'Enter a message with at least 10 characters.';
    setErrors(invalid);
    if (Object.keys(invalid).length) {
      setNotice(ur ? 'نشان زدہ خانے درست کریں اور دوبارہ بھیجیں۔' : 'Check the highlighted fields and send again.');
      requestAnimationFrame(() => form.querySelector<HTMLElement>(`[name="${Object.keys(invalid)[0]}"]`)?.focus()); return;
    }
    setPending(true);
    try {
      const response = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, locale, started }), signal: AbortSignal.timeout(20000) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok !== true) throw new Error(ur && response.status === 429 ? 'کوششوں کی حد مکمل ہو گئی ہے۔ کچھ دیر بعد دوبارہ بھیجیں۔' : response.status >= 500 ? (ur ? 'پیغام نہیں بھیجا گیا۔ رابطہ ان باکس دستیاب نہیں ہے۔ آپ کا لکھا ہوا متن موجود ہے؛ بعد میں دوبارہ کوشش کریں۔' : 'Message not sent. The contact inbox is unavailable. Your text is still here; please try again later.') : result.error || (ur ? 'پیغام نہیں بھیجا جا سکا۔ دوبارہ کوشش کریں۔' : 'Your message could not be sent. Please try again.'));
      setSuccess(true); setNotice(c.sent); form.reset(); setLength(0);
    } catch (error) { setNotice(error instanceof DOMException && error.name === 'TimeoutError' ? (ur ? 'درخواست کا وقت ختم ہو گیا۔ کنکشن چیک کریں اور دوبارہ کوشش کریں۔' : 'The request timed out. Check your connection and try again.') : error instanceof Error && !(error instanceof TypeError) ? error.message : (ur ? 'کنکشن چیک کریں اور دوبارہ کوشش کریں۔' : 'Check your connection and try again.')); }
    finally { setPending(false); }
  }
  return <form ref={formRef} className="contact-form" onSubmit={submit} noValidate aria-busy={pending}>
    <div className="form-heading"><h2>{ur ? 'ویب سائٹ کے لیے پیغام' : 'Send a website enquiry'}</h2></div>
    {!configured && <p className="notice" role="status">{c.contactDisabled}</p>}
    <fieldset disabled={pending || success} className="contact-fields"><legend className="screenreader">{ur ? 'رابطے کی تفصیل اور پیغام' : 'Contact details and message'}</legend>
      <label htmlFor="contact-name">{c.name}</label><input id="contact-name" name="name" autoComplete="name" required minLength={2} maxLength={100} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-error' : undefined} onChange={() => clearError('name')}/>{errors.name && <p className="form-error" id="name-error">{errors.name}</p>}
      <label htmlFor="contact-email">{c.email}</label><input id="contact-email" name="email" type="email" autoComplete="email" dir="ltr" required maxLength={254} aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-error' : undefined} onChange={() => clearError('email')}/>{errors.email && <p className="form-error" id="email-error">{errors.email}</p>}
      <label htmlFor="contact-message">{c.message}</label><textarea id="contact-message" name="message" required minLength={10} maxLength={3000} rows={6} aria-invalid={!!errors.message} aria-describedby={`contact-hint${errors.message ? ' message-error' : ''}`} onChange={e => { setLength(e.target.value.length); clearError('message'); }}/>{errors.message && <p className="form-error" id="message-error">{errors.message}</p>}<p className="character-count">{length.toLocaleString(ur ? 'ur-PK' : 'en-GB')} / 3,000 {ur ? 'حروف' : 'characters'}</p>
      <div className="honeypot" aria-hidden="true"><label htmlFor="website">Website</label><input id="website" name="website" tabIndex={-1} autoComplete="off"/></div>
      <p id="contact-hint" className="field-help">{c.contactHint}</p>
    </fieldset>
    <button className="button primary" type="submit" disabled={pending || success}>{pending ? c.sending : c.send}</button>
    {notice && <p role={success ? 'status' : 'alert'} className={success ? 'form-success' : 'form-error'}>{notice}</p>}
    {success && <button type="button" className="button secondary" onClick={() => { setSuccess(false); setNotice(''); setStarted(Date.now()); requestAnimationFrame(() => formRef.current?.querySelector<HTMLInputElement>('#contact-name')?.focus()); }}>{ur ? 'نیا پیغام لکھیں' : 'Write another message'}</button>}
  </form>;
}
