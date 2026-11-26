import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { verifyBillForm } from './bill-checks.mjs';

const base = process.env.TEST_BASE_URL || 'http://localhost:3000';
const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
const artifacts = '.local-cache/screenshots'; mkdirSync(artifacts, { recursive: true });
const errors = []; const failedRequests = [];
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  page.setDefaultNavigationTimeout(60000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', response => { if (response.status() >= 400 && response.url().startsWith(base)) failedRequests.push(`${response.status()} ${response.url()}`); });
  assert.equal((await page.goto(`${base}/en`)).status(),200);
  await page.locator('h1').waitFor();
  assert.ok((await page.locator('h1').innerText()).includes('FESCO bill check.'));
  assert.equal(await page.locator('.site-header .header-brand-logo').count(),1,'The supplied FESCO logo is shown in the header');
  assert.equal(await page.locator('a[href*="bill.pitc.com.pk"], a[href*="fesco.com.pk"]').count(),0,'No official-site link is shown');
  await verifyBillForm({context,page,base});
  await page.screenshot({ path: `${artifacts}/home-desktop.png`, fullPage: true, caret: 'initial' });
  await page.goto(`${base}/en/blog`);
  await page.getByRole('heading', { name: 'Explore the library' }).waitFor();
  assert.equal(await page.locator('.article-card-image').count(),6,'Every starter guide has its matching topic image');
  assert.equal(await page.locator('.article-card-image[alt="Check bill online guide"]').count(),1);
  await page.getByRole('searchbox').fill('PDF');
  assert.ok(await page.locator('.article-card').count() >= 1);
  await page.getByRole('heading', { name: 'Save your bill as a PDF on your phone' }).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('q'),'PDF');
  await page.reload();
  assert.equal(await page.getByRole('searchbox').inputValue(),'PDF');
  await page.getByLabel('Sort by').selectOption('title');
  assert.equal(new URL(page.url()).searchParams.get('sort'),'title');
  await page.getByRole('searchbox').fill('no-such-guide-xyz');
  await page.getByText('No articles match your search. Try a different word.').waitFor();
  await page.getByRole('button', { name: 'View all articles', exact: true }).click();
  assert.equal(await page.locator('.article-card').count(),6);
  await page.getByRole('button', { name: 'Official updates 0', exact: true }).click();
  await page.getByRole('heading', { name: 'No matching articles' }).waitFor();
  await page.getByRole('button', { name: 'View all articles', exact: true }).click();
  await page.getByRole('searchbox').fill('not-a-real-guide');
  await page.locator('.desktop-nav a[href="/en/blog"]').click();
  await page.waitForURL(url => url.pathname === '/en/blog' && !url.search);
  await page.waitForFunction(() => document.querySelector('#article-search')?.value === '');
  assert.equal(await page.locator('.article-card').count(),6,'Blog navigation resets the library');
  await page.evaluate(() => { document.activeElement?.blur(); scrollTo({top:0,behavior:'instant'}); });
  await page.screenshot({ path: `${artifacts}/blog-desktop.png`, fullPage: true, caret: 'initial' });
  await page.goto(`${base}/en/download-print`);
  await page.getByRole('button', { name: 'Android', exact: true }).click();
  await page.getByText('With the official bill open, open your browser’s menu.').waitFor();
  await page.getByRole('button', { name: 'iPhone / iPad', exact: true }).click();
  await page.getByText('Open the official bill in Safari and select Share.').waitFor();
  await page.goto(`${base}/en/faqs`);
  await page.getByRole('searchbox').fill('payment');
  assert.ok(await page.locator('.faq-list details').count() < 12);
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await page.locator('.faq-list summary').nth(0).click();
  await page.locator('.faq-list summary').nth(1).click();
  assert.equal(await page.locator('.faq-list details[open]').count(),1);
  assert.equal(await page.locator('.faq-list details').nth(0).getAttribute('open'),null);
  await page.getByRole('button', { name: 'Collapse all', exact: true }).click();
  assert.equal(await page.locator('.faq-list details[open]').count(),0);
  await page.locator('.faq-list summary').first().click();
  assert.equal(await page.locator('.faq-list details').first().getAttribute('open'),'');
  await page.goto(`${base}/en/blog/save-bill-as-pdf`);
  const firstContents = page.locator('.article-toc nav a').first();
  const headingId = await firstContents.getAttribute('href');
  await firstContents.click();
  assert.equal(new URL(page.url()).hash,headingId);
  await page.getByRole('button', { name: 'Copy article link', exact: true }).click();
  assert.ok(await page.locator('.article-actions').innerText());
  await page.evaluate(() => { document.activeElement?.blur(); scrollTo({top:0,behavior:'instant'}); });
  await page.screenshot({ path: `${artifacts}/article-desktop.png`, fullPage: true, caret: 'initial' });
  await page.locator('.language-switch a[lang=ur]').click(); await page.waitForURL(url => url.pathname === '/ur/blog/save-bill-as-pdf');
  assert.equal(new URL(page.url()).hash,headingId,'Language switching preserves the article section');
  assert.equal(await page.locator('html').getAttribute('dir'),'rtl'); assert.equal(await page.locator('html').getAttribute('lang'),'ur');
  assert.ok((await page.locator('h1').innerText()).includes('پی ڈی ایف'));
  const routes = ['','about','contact','privacy-policy','terms','disclaimer','how-to-check','download-print','help','faqs','blog'];
  for (const locale of ['en','ur']) for (const path of routes) {
    const response = await context.request.get(`${base}/${locale}${path ? `/${path}` : ''}`);
    assert.equal(response.status(),200,`${locale}/${path}`);
    const text = await response.text(); assert.ok(text.includes(`lang="${locale}"`));
    assert.ok(!text.includes('Lorem ipsum'));
  }
  const admin = await context.request.get(`${base}/api/admin/content`); assert.equal(admin.status(),401);
  assert.equal((await context.request.post(`${base}/api/contact`, { data: {} })).status(),403);
  assert.ok([401,503].includes((await context.request.get(`${base}/api/cron/sync`)).status()));
  const sitemap = await context.request.get(`${base}/sitemap.xml`); assert.equal(sitemap.status(),200); assert.ok((await sitemap.text()).includes('/ur/blog/save-bill-as-pdf'));
  await page.goto(`${base}/admin`); await page.getByRole('heading', { name: 'Administrator sign in' }).waitFor();
  assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex, nofollow');
  await context.close();
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const phone = await mobile.newPage(); phone.on('pageerror',e => errors.push(e.message));
  phone.setDefaultNavigationTimeout(60000);
  for (const locale of ['en','ur']) {
    await verifyBillForm({context:mobile,page:phone,base,locale});
    await phone.locator('h1').waitFor();
    assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth > innerWidth),false,`No horizontal overflow in ${locale}`);
    await phone.locator('.bill-figure > img').scrollIntoViewIfNeeded();
    assert.equal(await phone.locator('.bill-figure > img').getAttribute('src'),'/bill-instruction-poster.png','The supplied bill poster is shown');
    await phone.locator('.bill-figure > img').evaluate(image => image.decode());
    await phone.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await phone.screenshot({ path: `${artifacts}/home-mobile-${locale}.png`, fullPage: true, caret: 'initial' });
    const menu = phone.locator('.mobile-toggle'); await menu.click();
    assert.equal(await menu.getAttribute('aria-expanded'),'true');
    assert.equal(await phone.locator('#mobile-nav a').first().getAttribute('href'),`/${locale}`);
    await phone.keyboard.press('Escape');
    assert.equal(await menu.getAttribute('aria-expanded'),'false');
    await menu.click();
    await phone.locator(`#mobile-nav a[href="/${locale}/how-to-check"]`).click(); await phone.waitForURL(`**/${locale}/how-to-check`);
    assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth > innerWidth),false);
    for (const path of ['blog','faqs','contact','download-print','about','help','privacy-policy','terms','disclaimer','blog/save-bill-as-pdf']) {
      await phone.goto(`${base}/${locale}/${path}`);
      assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth > innerWidth),false,`${locale}/${path} mobile overflow`);
      assert.equal(await phone.locator('main svg').count(),0,'Decorative icons removed');
      if (['blog','blog/save-bill-as-pdf','contact'].includes(path)) await phone.screenshot({ path: `${artifacts}/${path.replaceAll('/','-')}-mobile-${locale}.png`, fullPage: true, caret:'initial' });
    }
  }
  await mobile.close(); assert.deepEqual(errors,[]); assert.deepEqual(failedRequests,[]);
  console.log('Browser checks passed: bilingual routes, bill validation/privacy, search, FAQs, language switching, mobile menu/overflow, sitemap and protected APIs.');
  console.log(`Screenshots: ${artifacts}`);
} finally { await browser.close(); }
