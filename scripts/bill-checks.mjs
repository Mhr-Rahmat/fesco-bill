import assert from 'node:assert/strict';

// Intercept every PITC request. These tests use synthetic identifiers and never
// query a real electricity account or claim the fixture is an actual bill.
export async function verifyBillForm({ context, page, base, locale = 'en' }) {
  const ur = locale === 'ur'; const sent = []; const local = [];
  const check = () => page.getByRole('button',{name:ur ? 'بل چیک کریں' : 'Check bill',exact:true});
  const number = page.locator('#reference'); const mode = page.locator('#lookup-type');
  const onRequest = request => { if (new URL(request.url()).origin === new URL(base).origin) local.push(request.url() + (request.postData() || '')); };
  const mockPortal = async route => {
    const request = route.request();
    sent.push({url:request.url(),method:request.method(),body:request.postData() || ''});
    await route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html><head><title>Intercepted PITC request</title></head><body><h1>Local test response</h1><p>This is a browser-test fixture, not a bill.</p></body></html>'});
  };
  await context.route('https://bill.pitc.com.pk/**',mockPortal);
  page.on('request',onRequest);
  try {
    await page.goto(`${base}/${locale}`); await mode.waitFor();
    assert.equal(await mode.inputValue(),'auto');
    assert.equal(await mode.locator('option[value=refno]').count(),1);
    assert.equal(await mode.locator('option[value=appno]').count(),1);
    await check().click();
    await page.locator('#reference-error').waitFor();
    assert.equal(await number.getAttribute('aria-invalid'),'true');
    for (const value of ['123','00123456789','001234512345678','001234567X']) {
      await number.fill(value); await check().click();
      assert.equal(await number.getAttribute('aria-invalid'),'true');
    }
    assert.equal(sent.length,0,'Invalid identifiers must never leave the form');
    async function submit(value, key, normalized) {
      const before = sent.length;
      await number.fill(value);
      const opened = context.waitForEvent('page');
      await check().click();
      const bill = await opened;
      try {
        await bill.waitForLoadState('domcontentloaded');
        await bill.getByRole('heading',{name:'Local test response',exact:true}).waitFor();
        assert.equal(sent.length,before+1);
        assert.deepEqual(sent.at(-1),{url:`https://bill.pitc.com.pk/fescobill/general?${key}=${normalized}`,method:'POST',body:''});
        assert.equal(await number.inputValue(),normalized);
        assert.equal(new URL(page.url()).origin,new URL(base).origin,'The website stays open while PITC gets a new tab');
        await page.getByRole('heading',{name:ur ? 'آفیشل بل والے ٹیب میں جاری رکھیں' : 'Continue in the bill tab',exact:true}).waitFor();
        assert.ok((await page.locator('.bill-print-help').innerText()).includes('Save as PDF'));
        assert.equal(await page.locator('.handoff a').count(),0,'No separate official-site link is shown');
      } finally { await bill.close(); }
    }
    await submit(ur ? '۰۰ ۱۲۳۴۵ ۱۲۳۴۵۶۷' : '00 12345 1234567','refno','00123451234567');
    await submit(ur ? '٠٠١٢٣٤٥٦٧٨' : '00-1234-5678','appno','0012345678');
    await mode.selectOption('appno');
    assert.equal(await number.inputValue(),'','Changing the search method resets the old number');
    await number.fill('00123451234567'); await check().click();
    await page.locator('#reference-error').waitFor();
    assert.equal(sent.length,2,'Customer ID mode must not submit a reference number');
    await submit('0012345678','appno','0012345678');
    await mode.selectOption('refno');
    await number.fill('0012345678'); await check().click();
    await page.locator('#reference-error').waitFor();
    assert.equal(sent.length,3,'Reference mode must not submit a customer ID');
    await submit('00-12345-1234567','refno','00123451234567');
    assert.equal(local.some(request => request.includes('00123451234567') || request.includes('0012345678')),false,'Identifiers must not reach the application server');
    assert.equal(new URL(page.url()).search,'','Identifiers must not appear in the application URL');
    await mode.selectOption('auto');
    assert.equal(await page.locator('.handoff').count(),0);
    console.log(`Bill form ${locale}: both identifiers, auto/explicit modes, validation, exact new-tab POST and application-server privacy passed (PITC intercepted).`);
  } finally {
    page.off('request',onRequest);
    await context.unroute('https://bill.pitc.com.pk/**',mockPortal);
  }
}
