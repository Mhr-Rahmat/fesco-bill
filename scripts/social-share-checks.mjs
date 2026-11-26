import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {verifyBillForm} from './bill-checks.mjs';

const base=process.env.TEST_BASE_URL || 'http://localhost:3000';
const executablePath=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{})});
try {
  const context=await browser.newContext({reducedMotion:'reduce',permissions:['clipboard-read','clipboard-write']});
  await context.addInitScript(()=>Object.defineProperty(navigator,'share',{value:undefined,configurable:true}));
  const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
  for(const locale of ['en','ur']) {
    await page.goto(`${base}/${locale}?refno=00123451234567#bill-check`);
    for(const width of [320,390,768,1024,1280,1320,1440]) {
      await page.setViewportSize({width,height:1000});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${locale} ${width} overflow`);
      const box=await page.locator('.hero .bill-card').boundingBox();
      assert.ok(Math.abs(box.x+box.width/2-width/2)<2,'Bill form is centred');
      const rail=await page.locator('.social-share-buttons').boundingBox();
      const header=await page.locator('.site-header').boundingBox();
      assert.ok(rail.y>=header.y+header.height,'Rail starts below the header');
      const direction=await page.locator('.social-share-buttons').evaluate(el=>getComputedStyle(el).flexDirection);
      assert.equal(direction,width>=900?'column':'row');
      if(width>=900) assert.ok(Math.abs(rail.y-box.y)<2,'Share icons align with the form top');
    }
    const links=await page.locator('.social-share-buttons a').evaluateAll(elements=>elements.map(el=>el.href));
    assert.equal(new URL(links[0]).searchParams.get('text'),`${base}/${locale}`);
    assert.equal(new URL(links[1]).searchParams.get('u'),`${base}/${locale}`);
    assert.equal(new URL(links[2]).searchParams.get('url'),`${base}/${locale}`);
    assert.ok(links.every(link=>!link.includes('00123451234567')),'Share links omit identifiers');
    await page.locator('.share-main').click();
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),`${base}/${locale}`);
    await page.locator('.share-feedback [role=status]').waitFor();
    // Clipboard denial exposes a selectable link; no false copied message.
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('denied'))},configurable:true}));
    await page.locator('.share-main').click();
    assert.equal(await page.locator('.share-feedback input').inputValue(),`${base}/${locale}`);
    await page.reload();
    await page.evaluate(()=>Object.defineProperty(navigator,'share',{value:async data=>{window.sharedPage=data;},configurable:true}));
    await page.locator('.share-main').click();
    assert.equal(await page.evaluate(()=>window.sharedPage.url),`${base}/${locale}`);
    for(const width of [1440,768,390]) {
      await page.setViewportSize({width,height:1000});await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
      await page.screenshot({path:`.local-cache/screenshots/centred-home-${locale}-${width}.png`});
    }
    await page.goto(`${base}/${locale}/blog/save-bill-as-pdf`);
    assert.equal(new URL(await page.locator('.social-share-buttons a').first().getAttribute('href')).searchParams.get('text'),`${base}/${locale}/blog/save-bill-as-pdf`);
    await page.setViewportSize({width:390,height:900});
    await verifyBillForm({context,page,base,locale});
  }
  assert.deepEqual(errors,[]);
  console.log('Passed: centred bill form, responsive share rail, public-page sharing, query/identifier stripping, native sharing and clipboard fallback, bilingual routes and both bill identifiers (PITC intercepted).');
} finally {await browser.close();}
