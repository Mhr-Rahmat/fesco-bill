import { steps, t } from '@/lib/i18n';
import type { Locale } from '@/lib/types';
export function Steps({ locale }: { locale: Locale }) {
  const c = t(locale);
  return <section className="section steps-section"><div className="container"><div className="section-heading narrow"><h2>{c.stepTitle}</h2><p>{c.stepIntro}</p></div><ol className="steps-grid">{steps[locale].map(([title,body], i) => <li key={title}><span className="step-number">{i + 1}</span><h3>{title}</h3><p>{body}</p></li>)}</ol></div></section>;
}
