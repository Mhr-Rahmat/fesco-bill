'use client';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import type { Locale } from '@/lib/types';

export function SavedBill({ locale }: { locale: Locale }) {
  const ur = locale === 'ur';
  const [bill, setBill] = useState<{ url: string; name: string; pdf: boolean } | null>(null);
  const [error, setError] = useState(''); const [printing, setPrinting] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => () => { if (bill) URL.revokeObjectURL(bill.url); }, [bill]);
  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; setError(''); setBill(null);
    if (!file) return;
    if (!['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 20 * 1024 * 1024 || !file.size) {
      setError(ur ? '۲۰ ایم بی تک کی پی ڈی ایف، جے پی جی، پی این جی یا ویب پی فائل منتخب کریں۔' : 'Choose a PDF, JPG, PNG or WebP file up to 20 MB.'); event.target.value = ''; return;
    }
    setBill({ url: URL.createObjectURL(file), name: file.name, pdf: file.type === 'application/pdf' });
  }
  async function printImage() {
    if (!bill || bill.pdf || !frame.current?.contentDocument || !frame.current.contentWindow) return;
    setPrinting(true); setError('');
    try {
      const doc = frame.current.contentDocument; doc.body.replaceChildren();
      doc.title = ur ? 'بجلی کا بل' : 'Electricity bill';
      const style = doc.createElement('style');
      style.textContent = '@page{size:A4 portrait;margin:10mm}html,body{margin:0}img{display:block;width:100%;height:auto;max-height:277mm;object-fit:contain}';
      doc.head.replaceChildren(style);
      const image = doc.createElement('img'); image.alt = 'Electricity bill'; image.src = bill.url; doc.body.append(image);
      await image.decode(); frame.current.contentWindow.focus(); frame.current.contentWindow.print();
    } catch { setError(ur ? 'بل کی تصویر نہیں کھل سکی۔ فائل دوبارہ منتخب کریں یا ڈاؤن لوڈ کر کے اپنے آلے سے پرنٹ کریں۔' : 'The bill image could not be opened. Choose it again, or download it and print from your device.'); }
    finally { setPrinting(false); }
  }
  return <section className="saved-bill" aria-labelledby="saved-bill-title">
    <h2 id="saved-bill-title">{ur ? 'پہلے سے محفوظ بل استعمال کریں' : 'Use a bill already saved on your device'}</h2>
    <p>{ur ? 'اپنی اصل بل کی پی ڈی ایف یا تصویر منتخب کریں۔ فائل صرف آپ کے براؤزر میں کھلتی ہے اور اپ لوڈ نہیں ہوتی۔' : 'Choose your actual bill PDF or image. The file stays in your browser and is never uploaded.'}</p>
    <label htmlFor="saved-bill-file">{ur ? 'بل کی فائل منتخب کریں' : 'Choose bill file'}</label>
    <input id="saved-bill-file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={choose} aria-describedby="saved-bill-help"/>
    <p className="field-help" id="saved-bill-help">PDF, JPG, PNG, WebP · {ur ? 'زیادہ سے زیادہ ۲۰ ایم بی' : 'Up to 20 MB'}</p>
    {error && <p role="alert" className="form-error">{error}</p>}
    {bill && <div className="saved-bill-result">
      <p className="saved-bill-name" dir="auto">{bill.name}</p>
      {bill.pdf ? <p>{ur ? 'پی ڈی ایف نئے ٹیب میں کھولیں اور اسی ٹیب کا Print اختیار استعمال کریں۔' : 'Open the PDF in a new tab and use that tab’s Print control.'}</p> : <img className="saved-bill-preview" src={bill.url} alt={ur ? 'آپ کے منتخب کردہ بل کا پیش نظارہ' : 'Preview of your selected bill'}/>}
      <div className="saved-bill-actions"><a className="button primary" href={bill.url} download={bill.name}>{ur ? 'بل کی فائل ڈاؤن لوڈ کریں' : 'Download bill file'}</a>
        {bill.pdf ? <a className="button secondary" href={bill.url} target="_blank" rel="noopener noreferrer">{ur ? 'پرنٹ کے لیے پی ڈی ایف کھولیں' : 'Open PDF to print'}</a> : <button className="button secondary" onClick={printImage} disabled={printing}>{printing ? (ur ? 'تیاری ہو رہی ہے…' : 'Preparing…') : (ur ? 'صرف بل پرنٹ کریں' : 'Print bill only')}</button>}
      </div>
    </div>}
    <iframe ref={frame} className="bill-print-frame" title={ur ? 'صرف بل کا پرنٹ' : 'Bill-only print document'} aria-hidden="true" tabIndex={-1}/>
  </section>;
}
