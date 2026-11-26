import type { Locale } from '@/lib/types';
import { t } from '@/lib/i18n';

export const billFields = {
  en: [
    ['Reference number', 'Use the number beside “Reference No.” for the bill search. Keep any U/R letter for the official form.'],
    ['Customer ID', 'A separate 10-digit connection identifier. Choose Customer ID in the main form, or use automatic detection.'],
    ['Billing month', 'Check which month the available bill covers.'],
    ['Due date', 'The date shown for payment within the stated period.'],
    ['Payable amount', 'Use your official bill’s amount and instructions for payment.'],
  ],
  ur: [
    ['ریفرنس نمبر', 'بل تلاش کرنے کے لیے “Reference No.” والا نمبر استعمال کریں۔ U/R حرف آفیشل فارم کے لیے نوٹ کر لیں۔'],
    ['کسٹمر آئی ڈی', 'کنکشن کا الگ ۱۰ ہندسوں کا شناختی نمبر۔ مرکزی فارم میں کسٹمر آئی ڈی یا خودکار پہچان منتخب کریں۔'],
    ['بل کا مہینہ', 'دیکھیں کہ دستیاب بل کس مہینے کا ہے۔'],
    ['آخری تاریخ', 'مقررہ مدت کے اندر ادائیگی کے لیے بل پر درج تاریخ۔'],
    ['قابلِ ادائیگی رقم', 'ادائیگی کے لیے اپنے آفیشل بل کی رقم اور ہدایات دیکھیں۔'],
  ],
};
export function BillDiagram({ locale }: { locale: Locale }) {
  const c = t(locale);
  return <section className="diagram-section section" id="sample-bill"><div className="container diagram-layout">
    <div className="diagram-copy"><h2>{c.diagramTitle}</h2><p className="section-intro">{c.diagramIntro}</p><ol className="field-list">{billFields[locale].map(([title, body], i) => <li key={title}><span className="number">{i + 1}</span><div><h3>{title}</h3><p>{body}</p></div></li>)}</ol></div>
    <figure className="bill-figure"><div className="sample-caption">{c.sample}</div><img src="/bill-instruction-poster.png" alt={locale === 'en' ? 'Illustrative FESCO electricity bill poster showing the reference number, customer ID, bill month, due date, charges and payable amount.' : 'نمونہ فیسکو بجلی بل پوسٹر جس میں ریفرنس نمبر، کسٹمر آئی ڈی، بل کا مہینہ، آخری تاریخ، چارجز اور قابلِ ادائیگی رقم دکھائی گئی ہے۔'} width={1024} height={1536} loading="lazy" decoding="async"/><details className="zoom-bill"><summary>{c.enlarge}</summary><div className="bill-scroll"><img src="/bill-instruction-poster.png" alt={c.sample} width={1024} height={1536} loading="lazy" decoding="async"/></div></details></figure>
  </div></section>;
}
