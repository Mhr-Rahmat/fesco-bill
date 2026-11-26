import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const base = process.env.TEST_BASE_URL || 'http://localhost:3000';
const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const browser = await chromium.launch({headless:true,...(executablePath ? {executablePath} : {})});
try {
  const context = await browser.newContext({viewport:{width:1440,height:1000}});
  const page = await context.newPage(); page.setDefaultNavigationTimeout(60000);
  const errors = []; page.on('pageerror',error => errors.push(error.message));
  const destinations = new Set();
  const routes = ['', 'how-to-check', 'download-print', 'blog', 'help', 'faqs', 'about', 'contact', 'privacy-policy', 'terms', 'disclaimer', 'blog/save-bill-as-pdf'];
  for (const locale of process.argv.includes('--tools-only') ? [] : ['en','ur']) {
    for (const route of routes) {
      await page.goto(`${base}/${locale}${route ? `/${route}` : ''}`);
      await page.locator('h1').waitFor();
      assert.equal(await page.locator('.service-strip').count(),0,'Top header text is removed');
      for (const width of [320,390,768,1024,1440]) {
        await page.setViewportSize({width,height:900});
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),false,`${locale}/${route} overflow at ${width}`);
      }
      const links = await page.locator('a[href]').evaluateAll(anchors => anchors.map(a => a.href));
      for (const link of links) if (link.startsWith(`${base}/`)) destinations.add(link);
    }
  }
  // Check internal destinations once, including fragment targets on their destination pages.
  const responses = new Map();
  for (const destination of destinations) {
    const url = new URL(destination); const hash = url.hash; url.hash = '';
    if (!responses.has(url.href)) {
      const response = await context.request.get(url.href);
      assert.equal(response.status(),200,`Broken internal link: ${url.href}`);
      responses.set(url.href,await response.text());
    }
    if (hash) assert.ok(responses.get(url.href).includes(`id="${decodeURIComponent(hash.slice(1))}"`),`Missing anchor: ${destination}`);
  }
  if (destinations.size) console.log(`Passed: 24 bilingual pages at 5 widths and ${destinations.size} internal links/anchors.`);
  await page.goto(`${base}/en/download-print`);
  await context.route('https://bill.pitc.com.pk/**', async route => {
    assert.equal(route.request().method(),'POST');
    await route.fulfill({status:200,contentType:'text/html',body:'<h1>Mock bill</h1>'});
  });
  for (const [action,label,number,key] of [['Save as PDF','Open bill to save as PDF','0012345678','appno'],['Print bill','Open bill to print','00123451234567','refno']]) {
    await page.getByRole('button',{name:action,exact:true}).click();
    await page.locator('#reference').fill(number);
    const opened = context.waitForEvent('page');
    await page.getByRole('button',{name:label,exact:true}).click();
    const billTab = await opened; await billTab.waitForLoadState();
    assert.equal(new URL(billTab.url()).searchParams.get(key),number); await billTab.close();
  }
  await page.locator('#saved-bill-file').setInputFiles({name:'wrong.txt',mimeType:'text/plain',buffer:Buffer.from('not a bill')});
  await page.locator('.saved-bill [role=alert]').waitFor();
  const buffer = readFileSync('public/blog/check-bill-online.png');
  await page.locator('#saved-bill-file').setInputFiles({name:'synthetic-test-bill.png',mimeType:'image/png',buffer});
  await page.locator('.saved-bill-preview').evaluate(img => img.decode());
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('link',{name:'Download bill file',exact:true}).click();
  const download = await downloadEvent;
  assert.equal(download.suggestedFilename(),'synthetic-test-bill.png');
  assert.deepEqual(readFileSync(await download.path()),buffer,'Download must contain the selected bill bytes');
  await page.evaluate(() => {
    window.print = () => { throw new Error('Website content must never print'); };
    document.querySelector('.bill-print-frame').contentWindow.print = () => { window.billPrintCalled = true; };
  });
  await page.getByRole('button',{name:'Print bill only',exact:true}).click();
  await page.waitForFunction(() => window.billPrintCalled === true);
  assert.equal(await page.locator('.bill-print-frame').evaluate(frame => frame.contentDocument.body.children.length),1);
  assert.equal(await page.locator('.bill-print-frame').evaluate(frame => frame.contentDocument.body.firstElementChild.tagName),'IMG');
  await page.locator('#saved-bill-file').setInputFiles({name:'test-bill.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n%%EOF')});
  assert.equal(await page.getByRole('link',{name:'Open PDF to print',exact:true}).getAttribute('target'),'_blank');
  await page.goto(`${base}/en/blog/save-bill-as-pdf`);
  assert.equal(await page.getByRole('button',{name:'Print guide',exact:true}).count(),0);
  await page.getByRole('link',{name:'Print or download bill',exact:true}).click();
  await page.waitForURL('**/en/download-print');
  for (const [width,name] of [[1440,'desktop'],[768,'tablet'],[390,'mobile']]) {
    await page.setViewportSize({width,height:1000});
    await page.screenshot({path:`.local-cache/screenshots/bill-tools-${name}.png`,fullPage:true});
  }
  assert.deepEqual(errors,[]);
  console.log('Passed: print/PDF bill handoff, file validation, exact bill download and isolated bill-only printing.');
} finally { await browser.close(); }
