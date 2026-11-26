'use client';
export default function ErrorPage({ reset }: { reset: () => void }) { return <main className="container error-page" id="main"><h1>This page could not be loaded.</h1><p>Please try again in a moment.</p><p lang="ur" dir="rtl">صفحہ نہیں کھل سکا۔ کچھ دیر بعد دوبارہ کوشش کریں۔</p><button className="button primary" onClick={reset}>Try again / دوبارہ کوشش کریں</button></main>; }
