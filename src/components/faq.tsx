'use client';
import { useId, useRef, useState, type SyntheticEvent } from 'react';
import { faqs } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

export function Faq({ locale, limit, searchable = false }: { locale: Locale; limit?: number; searchable?: boolean }) {
  const [query,setQuery] = useState(''); const list = useRef<HTMLDivElement>(null); const ur = locale === 'ur';
  const group = useId();
  const items = faqs[locale].slice(0,limit).filter(([q,a]) => `${q} ${a}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  function closeAll() { list.current?.querySelectorAll('details').forEach(item => { item.open = false; }); }
  function toggle(event: SyntheticEvent<HTMLDetailsElement>) {
    const selected = event.currentTarget;
    if (selected.open) list.current?.querySelectorAll('details').forEach(item => { if (item !== selected) item.open = false; });
  }
  return <>
    {searchable && <div className="faq-tools"><label htmlFor="faq-search">{ur ? 'سوال یا جواب تلاش کریں' : 'Search questions and answers'}</label><div className="search-input"><input id="faq-search" type="search" placeholder={ur ? 'اپنا سوال تلاش کریں' : 'Try payment, reference number or printing'} value={query} onChange={e => setQuery(e.target.value)}/>{query && <button className="search-clear" onClick={() => setQuery('')}>{ur ? 'صاف کریں' : 'Clear'}</button>}</div><div className="faq-tool-actions"><span role="status">{ur ? `${items.length} سوالات` : `${items.length} questions`}</span><button onClick={closeAll}>{ur ? 'سب بند کریں' : 'Collapse all'}</button></div></div>}
    <div className="faq-list" ref={list}>{items.map(([q,a]) => <details key={q} name={group} onToggle={toggle}><summary>{q}</summary><p>{a}</p></details>)}</div>
    {items.length === 0 && <div className="empty-state"><p>{ur ? 'کوئی سوال نہیں ملا۔ دوسرا لفظ آزمائیں۔' : 'No questions found. Try a different word.'}</p><button className="button secondary" onClick={() => setQuery('')}>{ur ? 'تمام سوالات' : 'Show all questions'}</button></div>}
  </>;
}
