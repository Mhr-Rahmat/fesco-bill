import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const browser = await chromium.launch({headless:true,...(executablePath ? {executablePath} : {})});
const base = process.env.TEST_BASE_URL || 'http://localhost:3000';
try {
  const page = await browser.newPage(); const errors = [];
  page.on('pageerror',error => errors.push(error.message));
  for (const locale of ['en','ur']) for (const path of ['', '/faqs']) {
    await page.goto(`${base}/${locale}${path}`); await page.locator('h1').waitFor();
    assert.equal(await page.locator('.site-header a[href$="#bill-check"]').count(),0);
    for (const width of [320,390,768,1024,1100,1200,1440]) {
      await page.setViewportSize({width,height:900});
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),false,`${locale}${path} overflow at ${width}`);
      const logo = page.locator('.header-brand-logo'); await logo.evaluate(image => image.decode());
      assert.ok(await logo.evaluate(image => image.naturalWidth > 0),'Supplied logo loads');
      const brandBox = await page.locator('.site-header .brand').boundingBox();
      const actionsBox = await page.locator('.header-actions').boundingBox();
      assert.ok(brandBox.x < actionsBox.x,'The logo stays on the physical left in both languages');
      if (width > 1100) {
        assert.equal(await page.locator('.desktop-nav').isVisible(),true);
        const centers = await page.locator('.header-inner').evaluate(header => [...header.children].map(el => {const r = el.getBoundingClientRect();return r.y+r.height/2;}));
        assert.ok(Math.max(...centers)-Math.min(...centers)<3,'Brand, navigation and actions share one row');
      } else {
        const menu = page.locator('.mobile-toggle'); await menu.click();
        assert.equal(await page.locator('#mobile-nav a:visible').count(),8);
        await page.keyboard.press('Escape');
        assert.equal(await menu.getAttribute('aria-expanded'),'false');
      }
    }
    const summaries = page.locator('.faq-list summary');
    await summaries.nth(0).click();
    assert.equal(await page.locator('.faq-list details[open]').count(),1);
    await summaries.nth(1).click();
    assert.equal(await page.locator('.faq-list details[open]').count(),1);
    assert.equal(await page.locator('.faq-list details').nth(0).getAttribute('open'),null);
    await summaries.nth(1).click();
    assert.equal(await page.locator('.faq-list details[open]').count(),0);
    await summaries.nth(0).focus(); await page.keyboard.press('Enter');
    await summaries.nth(1).focus(); await page.keyboard.press('Space');
    assert.equal(await page.locator('.faq-list details[open]').count(),1);
    assert.equal(await page.locator('.faq-list details').nth(0).getAttribute('open'),null);
    if (path) {
      await page.getByRole('searchbox').fill(locale === 'en' ? 'payment' : 'بل');
      assert.equal(await page.getByRole('button',{name:'Expand all',exact:true}).count(),0);
      await page.locator('.faq-tool-actions button').click();
      assert.equal(await page.locator('.faq-list details[open]').count(),0);
    }
    for (const width of [1440,390]) {
      await page.setViewportSize({width,height:900});
      await page.locator('.site-header').screenshot({path:`.local-cache/screenshots/header-${locale}-${width}.png`});
    }
  }
  assert.deepEqual(errors,[]);
  console.log('Passed: single-row header, no header bill button, 8 mobile links, Escape, 7 responsive widths; exclusive FAQ mouse/keyboard toggles and search in English/Urdu on home and FAQ pages.');
} finally { await browser.close(); }
