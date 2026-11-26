'use client';
import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { t } from '@/lib/i18n';
import type { Locale } from '@/lib/types';
import { createBillLookup, officialBillEndpoint, type BillLookupMode } from '@/lib/bill';

export function BillForm({ locale, purpose = 'check' }: { locale: Locale; purpose?: 'check' | 'print' | 'pdf' }) {
  const c = t(locale); const ur = locale === 'ur';
  const [value,setValue] = useState(''); const [error,setError] = useState('');
  const [mode,setMode] = useState<BillLookupMode>('auto');
  const [submitted,setSubmitted] = useState(false); const [copied,setCopied] = useState('');
  const input = useRef<HTMLInputElement>(null); const lookup = createBillLookup(value,mode);
  const label = mode === 'refno' ? c.reference : mode === 'appno' ? (ur ? 'کسٹمر آئی ڈی' : 'Customer ID') : c.inputLabel;
  const help = mode === 'refno' ? (ur ? 'پچھلے بل سے ریفرنس نمبر کے پورے ۱۴ ہندسے درج کریں۔' : 'Enter the 14 digits of the reference number on a previous bill.') : mode === 'appno' ? (ur ? 'پچھلے بل سے کسٹمر آئی ڈی کے پورے ۱۰ ہندسے درج کریں۔' : 'Enter the 10 digits of the customer ID on a previous bill.') : c.inputHelp;
  function submit(event: FormEvent<HTMLFormElement>) {
    const request = createBillLookup(value,mode);
    if (!request) {
      event.preventDefault(); setSubmitted(false);
      setError(mode === 'refno' ? (ur ? 'ریفرنس نمبر کے پورے ۱۴ ہندسے درج کریں۔ ساتھ کا حرف شامل نہ کریں۔' : 'Enter all 14 digits of your reference number, without the letter beside it.') : mode === 'appno' ? (ur ? 'کسٹمر آئی ڈی کے پورے ۱۰ ہندسے درج کریں۔' : 'Enter all 10 digits of your customer ID.') : (ur ? 'ریفرنس نمبر کے پورے ۱۴ ہندسے یا کسٹمر آئی ڈی کے پورے ۱۰ ہندسے درج کریں۔ ساتھ کا حرف شامل نہ کریں۔' : 'Enter all 14 digits of your reference number or all 10 digits of your customer ID. Do not include the letter beside the number.'));
      input.current?.focus(); return;
    }
    // Allow the native new-tab POST, using the exact endpoint and query keys
    // from the supplied HTML. No request is sent through this site's server.
    event.currentTarget.action = request.url;
    setValue(request.number); setError(''); setCopied(''); setSubmitted(true);
  }
  async function copy() {
    if (!lookup) return;
    try { await navigator.clipboard.writeText(lookup.number); setCopied(ur ? 'نمبر کاپی ہو گیا۔ اسے آفیشل پورٹل پر استعمال کریں۔' : 'Number copied. Use it on the official portal.'); }
    catch { input.current?.focus(); input.current?.select(); setCopied(ur ? 'نمبر منتخب کر دیا گیا ہے۔ اسے خود کاپی کریں۔' : 'The number is selected. Copy it manually.'); }
  }
  return <div className="bill-card" id="bill-check">
    <div className="bill-card-heading"><div><h2>{c.checkTitle}</h2><p>{ur ? 'ریفرنس نمبر یا کسٹمر آئی ڈی استعمال کریں' : 'Use your reference number or customer ID'}</p></div></div>
    <form action={lookup?.url || officialBillEndpoint} method="post" target="_blank" rel="noopener noreferrer" onSubmit={submit} noValidate>
      <label htmlFor="lookup-type">{ur ? 'تلاش کا طریقہ' : 'Search using'}</label>
      <select id="lookup-type" className="lookup-type" value={mode} onChange={e => { setMode(e.target.value as BillLookupMode); setValue(''); setError(''); setSubmitted(false); setCopied(''); }}>
        <option value="auto">{ur ? 'نمبر خود پہچانیں' : 'Detect number automatically'}</option>
        <option value="refno">{ur ? 'ریفرنس نمبر (۱۴ ہندسے)' : 'Reference number (14 digits)'}</option>
        <option value="appno">{ur ? 'کسٹمر آئی ڈی (۱۰ ہندسے)' : 'Customer ID (10 digits)'}</option>
      </select>
      <label htmlFor="reference">{label}</label>
      <div className={`reference-input ${error ? 'invalid' : ''}`}>
        {/* The HTML's endpoint takes a query parameter; keep the POST body empty. */}
        <input ref={input} id="reference" type="text" inputMode="numeric" autoComplete="off" spellCheck={false} maxLength={40} dir="ltr" placeholder={mode === 'refno' ? (ur ? '14 ہندسے' : 'Enter 14 digits') : mode === 'appno' ? (ur ? '10 ہندسے' : 'Enter 10 digits') : (ur ? '14 یا 10 ہندسے' : 'Enter 14 or 10 digits')} value={value} onChange={e => { setValue(e.target.value); setError(''); setSubmitted(false); setCopied(''); }} aria-describedby={`reference-help reference-type${error ? ' reference-error' : ''}`} aria-invalid={!!error} required/>
      </div>
      <p className="field-help" id="reference-help">{help} {mode !== 'auto' && (ur ? 'خالی جگہیں اور ڈیش خود ختم ہو جاتے ہیں۔' : 'Spaces and dashes are removed automatically.')}</p>
      <p className="identifier-type" id="reference-type" role="status">{lookup ? lookup.type === 'refno' ? (ur ? '۱۴ ہندسوں کا ریفرنس نمبر پہچان لیا گیا۔' : '14-digit reference number detected.') : (ur ? '۱۰ ہندسوں کی کسٹمر آئی ڈی پہچان لی گئی۔' : '10-digit customer ID detected.') : ''}</p>
      {value && <button type="button" className="reset-reference" onClick={() => { setValue(''); setError(''); setSubmitted(false); setCopied(''); input.current?.focus(); }}>{ur ? 'نمبر صاف کریں' : 'Clear number'}</button>}
      {error && <p id="reference-error" className="form-error" role="alert">{error}</p>}
      <button className="button primary full" type="submit">{purpose === 'print' ? (ur ? 'پرنٹ کرنے کے لیے بل کھولیں' : 'Open bill to print') : purpose === 'pdf' ? (ur ? 'پی ڈی ایف محفوظ کرنے کے لیے بل کھولیں' : 'Open bill to save as PDF') : c.check}</button>
    </form>
    {submitted && <div className="handoff" role="status">
      <h3>{ur ? 'آفیشل بل والے ٹیب میں جاری رکھیں' : 'Continue in the bill tab'}</h3>
      <p>{ur ? 'درخواست PITC کے لیے نئے ٹیب میں کھلتی ہے۔ بل نظر نہ آئے تو نمبر دوبارہ چیک کریں اور مطلوبہ تصدیق مکمل کریں۔' : 'The request opens on PITC in a new tab. If your bill does not appear, recheck the number and complete any required verification.'}</p>
      {purpose !== 'check' && <p>{purpose === 'pdf' ? (ur ? 'بل والے ٹیب میں Print کھولیں، Save as PDF منتخب کریں اور محفوظ کریں۔' : 'In the bill tab, choose Print, select Save as PDF, then save the file.') : (ur ? 'بل والے ٹیب میں Print منتخب کریں، پیش نظارہ چیک کریں اور اپنا پرنٹر منتخب کریں۔' : 'In the bill tab, choose Print, check the preview and select your printer.')}</p>}
      <div className="handoff-buttons"><button type="button" onClick={copy} className="button secondary">{ur ? 'نمبر کاپی کریں' : 'Copy number'}</button></div>
      {copied && <p className="field-help">{copied}</p>}
    </div>}
    <div className="bill-print-help"><h3>{ur ? 'بل پرنٹ یا پی ڈی ایف محفوظ کریں' : 'Print or save your bill'}</h3><p>{ur ? 'نئے ٹیب میں بل کھلنے پر اس کا Print بٹن استعمال کریں یا Ctrl+P دبائیں (میک پر Command+P)۔ پی ڈی ایف کے لیے Save as PDF منتخب کریں۔' : 'Once your bill appears in the new tab, use its Print button or press Ctrl+P (Command+P on Mac). Choose Save as PDF for a digital copy.'}</p><Link className="text-link" href={`/${locale}/download-print#device-instructions`}>{ur ? 'موبائل اور کمپیوٹر کی ہدایات' : 'Phone & computer instructions'}</Link></div>
    <div className="form-privacy"><p>{c.portalNote}</p></div>
    <div className="form-bottom"><span>{c.noBill}</span><Link href={`/${locale}#sample-bill`}>{c.seeSample}</Link></div>
    <noscript><p className="field-help">{ur ? 'بل چیک کرنے کے لیے جاوا اسکرپٹ فعال کریں۔' : 'Enable JavaScript to check your bill.'}</p></noscript>
  </div>;
}
