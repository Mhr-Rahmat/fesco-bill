// Exercises the actual Next.js API handlers against a local simulated Supabase
// service. No production accounts, secrets, or customer data are accessed.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';

const messages = []; const articles = []; const runs = []; const counts = new Map();
const adminId = '00000000-0000-4000-8000-000000000001';
let lockOwner = null; let simulatedFailure = false; let writes = 0;
const mock = createServer(async (req,res) => {
  try {
    const u = new URL(req.url,'http://localhost'); let input = '';
    for await (const chunk of req) input += chunk;
    const body = input ? JSON.parse(input) : null;
    const reply = (value, status=200) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(value)); };
    if (u.pathname.startsWith('/auth/v1/')) {
      if (u.pathname.endsWith('/token')) return body.email === 'admin@example.test' && body.password === 'test-password' ? reply({ access_token: 'integration-admin', expires_in:3600, user:{ id:adminId } }) : reply({ error:'invalid' },400);
      if (req.headers.authorization !== 'Bearer integration-admin') return reply({ error:'invalid' },401);
      if (u.pathname.endsWith('/user')) return reply({ id:adminId, email:'admin@example.test' });
      return reply({ ok:true });
    }
    const isAdmin = req.headers.authorization === 'Bearer integration-service-role';
    if (simulatedFailure) return reply({ error: 'simulated unavailable' },503);
    if (!isAdmin && !['/rest/v1/articles','/rest/v1/public_sync_status'].includes(u.pathname)) return reply({ error:'denied' },403);
    if (req.method !== 'GET') writes++;
    switch (u.pathname) {
      case '/rest/v1/admins': return reply(u.searchParams.get('user_id') === `eq.${adminId}` ? [{user_id:adminId}] : []);
      case '/rest/v1/rpc/consume_rate_limit': { const count=(counts.get(body.p_key)||0)+1; counts.set(body.p_key,count); return reply(count <= body.p_limit); }
      case '/rest/v1/rpc/acquire_sync_lock': if(lockOwner) return reply(false); lockOwner=body.p_owner; return reply(true);
      case '/rest/v1/rpc/release_sync_lock': if (lockOwner===body.p_owner) lockOwner=null; return reply(null);
      case '/rest/v1/sources': return reply([]);
      case '/rest/v1/public_sync_status': return reply([{last_success_at:null}]);
      case '/rest/v1/sync_runs':
        if(req.method==='POST') {runs.push(body); return reply(null,201);}
        if(req.method==='PATCH') {Object.assign(runs.find(x=>`eq.${x.id}`===u.searchParams.get('id')),body); return reply(null);}
        return reply(runs);
      case '/rest/v1/contact_messages':
        if(req.method==='POST') {messages.push({...body,id:crypto.randomUUID()}); return reply(null,201);}
        if(req.method==='PATCH') {const m=messages.find(x=>`eq.${x.id}`===u.searchParams.get('id')); if(m) Object.assign(m,body); return reply(null);}
        if(req.method==='DELETE') {const i=messages.findIndex(x=>`eq.${x.id}`===u.searchParams.get('id')); if(i>=0) messages.splice(i,1); return reply(null);}
        return reply(messages);
      case '/rest/v1/articles':
        if(req.method==='POST') {const i=articles.findIndex(x=>x.slug===body.slug); if(i<0) articles.push(body); else articles[i]=body; return reply(null,201);}
        return reply(articles.filter(a=>(!u.searchParams.get('slug') || u.searchParams.get('slug')===`eq.${a.slug}`)&&(!u.searchParams.get('status') || u.searchParams.get('status')===`eq.${a.status}`)));
      default: return reply({error:'Unexpected test route'},404);
    }
  } catch(e) {res.writeHead(500);res.end(JSON.stringify({error:String(e)}));}
});
await new Promise(resolve=>mock.listen(0,'127.0.0.1',resolve));
const mockUrl=`http://127.0.0.1:${mock.address().port}`;
const port=Number(process.env.INTEGRATION_PORT||3217); const base=`http://localhost:${port}`;
const child=spawn(process.execPath,['node_modules/next/dist/bin/next','dev','--webpack','--port',String(port)],{cwd:process.cwd(),env:{...process.env,NEXT_DIST_DIR:'.next-integration',NEXT_PUBLIC_SITE_URL:base,SUPABASE_URL:mockUrl,SUPABASE_ANON_KEY:'integration-anon',SUPABASE_SERVICE_ROLE_KEY:'integration-service-role',RATE_LIMIT_SECRET:'integration-rate-limit-secret-at-least-32-characters',CRON_SECRET:'integration-cron-secret-at-least-32-characters',NEXT_TELEMETRY_DISABLED:'1'},stdio:['ignore','pipe','pipe']});
let output=''; child.stdout.on('data',d=>{output+=d;});child.stderr.on('data',d=>{output+=d;});
async function call(path,{body,cookie,origin=true,method,authorization}={}) {
  const response=await fetch(`${base}${path}`,{method:method||(body?'POST':'GET'),headers:{...(body?{'Content-Type':'application/json'}:{}),...(origin?{Origin:base}:{}),...(cookie?{Cookie:cookie}:{}),...(authorization?{Authorization:authorization}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(60000)});
  let data; try{data=await response.json();}catch{data=null;} return {response,data};
}
try {
  for(let attempt=0;attempt<90;attempt++){if(output.includes('Ready in'))break;if(child.exitCode!==null)throw new Error('Test server exited.');await delay(1000);}
  let result=await call('/api/admin/content'); assert.equal(result.response.status,401);
  result=await call('/api/admin/content',{body:{action:'save-article',article:{}},origin:false});assert.equal(result.response.status,403);assert.equal(writes,0);
  const contact={name:'Test Visitor',email:'visitor@example.test',message:'This is a website integration test.',website:'',started:Date.now()-5000,locale:'en'};
  result=await call('/api/contact',{body:{...contact,email:'bad'}});assert.equal(result.response.status,400);
  result=await call('/api/contact',{body:{...contact,website:'bot.test'}});assert.equal(result.response.status,400);
  result=await call('/api/contact',{body:contact});assert.equal(result.response.status,200);assert.equal(messages.length,1);assert.equal(messages[0].email,contact.email);assert.deepEqual(Object.keys(messages[0]).sort(),['email','id','locale','message','name']);
  for(let i=0;i<4;i++)assert.equal((await call('/api/contact',{body:contact})).response.status,200);
  assert.equal((await call('/api/contact',{body:contact})).response.status,429);
  result=await call('/api/admin/session',{body:{email:'admin@example.test',password:'wrong'}});assert.equal(result.response.status,401);
  result=await call('/api/admin/session',{body:{email:'admin@example.test',password:'test-password'}});assert.equal(result.response.status,200);
  const rawCookie=result.response.headers.get('set-cookie');assert.ok(rawCookie.includes('HttpOnly'));assert.ok(rawCookie.toLowerCase().includes('samesite=strict'));const cookie=rawCookie.split(';')[0];
  result=await call('/api/admin/content',{cookie});assert.equal(result.response.status,200);assert.equal(result.data.messages.length,5);
  const article={slug:'integration-guide',kind:'guide',status:'published',title:{en:'Test guide',ur:'آزمائشی رہنما'},excerpt:{en:'An integration test guide.',ur:'آزمائشی تعارف۔'},body:{en:'# Test\nA complete test paragraph.',ur:'# آزمائش\nایک مکمل آزمائشی پیراگراف۔'},source_url:null,published_at:null};
  result=await call('/api/admin/content',{cookie,body:{action:'save-article',article}});assert.equal(result.response.status,200);assert.ok(articles[0].published_at);const published=articles[0].published_at;
  result=await call('/api/admin/content',{cookie,body:{action:'save-article',article:{...article,title:{...article.title,en:'Updated guide'}}}});assert.equal(result.response.status,200);assert.equal(articles[0].published_at,published);
  result=await call('/api/admin/content',{cookie,body:{action:'add-source',name:'Unsafe',url:'https://127.0.0.1/private'}});assert.equal(result.response.status,400);
  result=await call('/api/cron/sync',{authorization:'Bearer wrong'});assert.equal(result.response.status,401);
  result=await call('/api/cron/sync',{authorization:'Bearer integration-cron-secret-at-least-32-characters'});assert.equal(result.response.status,200);assert.equal(result.data.status,'no_sources');assert.equal(lockOwner,null);
  lockOwner='some-other-process';result=await call('/api/cron/sync',{authorization:'Bearer integration-cron-secret-at-least-32-characters'});assert.equal(result.response.status,409);lockOwner=null;
  const id=messages[0].id;result=await call('/api/admin/content',{cookie,body:{action:'handle-message',id}});assert.equal(result.response.status,200);assert.equal(messages[0].status,'handled');
  result=await call('/api/admin/content',{cookie,body:{action:'delete-message',id}});assert.equal(result.response.status,200);assert.equal(messages.length,4);
  simulatedFailure=true;result=await call('/api/admin/content',{cookie});assert.equal(result.response.status,503);assert.ok(!JSON.stringify(result.data).includes('integration-service-role'));simulatedFailure=false;
  result=await call('/api/admin/session',{cookie,method:'DELETE'});assert.equal(result.response.status,200);const cleared=result.response.headers.get('set-cookie');assert.ok(cleared.startsWith('fesco_admin_session=;'));assert.ok(/Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(cleared));
  // Exercise the real browser form and API together against the simulated inbox.
  counts.clear();
  const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
  const browser = await chromium.launch({headless:true,...(executablePath ? {executablePath} : {})});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    for (const locale of ['en','ur']) {
      await page.goto(`${base}/${locale}/contact`);
      const form = page.locator('.contact-form'); const submit = form.locator('button[type=submit]');
      assert.equal(await form.locator('#contact-name').isEnabled(),true);
      await submit.click();
      assert.equal(await form.locator('#contact-name').getAttribute('aria-invalid'),'true');
      await form.locator('#contact-name').fill('Browser Test Visitor');
      await form.locator('#contact-email').fill('browser@example.test');
      await form.locator('#contact-message').fill('This is a synthetic contact form browser test.');
      await delay(2100);
      simulatedFailure = true;
      const failed = page.waitForResponse(response => response.url().endsWith('/api/contact') && response.request().method() === 'POST');
      await submit.click(); assert.equal((await failed).status(),503);
      await form.locator('.form-error[role=alert]').waitFor();
      assert.equal(await form.locator('#contact-message').inputValue(),'This is a synthetic contact form browser test.');
      assert.equal(await submit.isEnabled(),true);
      simulatedFailure = false;
      const before = messages.length;
      const sent = page.waitForResponse(response => response.url().endsWith('/api/contact') && response.request().method() === 'POST');
      await submit.click(); assert.equal((await sent).status(),200);
      await form.locator('.form-success').waitFor();
      assert.equal(messages.length,before+1,'Success must correspond to an actual inbox write');
      assert.equal(messages.at(-1).email,'browser@example.test');
      assert.equal(messages.at(-1).locale,locale);
      assert.equal(await form.locator('#contact-message').inputValue(),'');
      await form.getByRole('button',{name:locale === 'en' ? 'Write another message' : 'نیا پیغام لکھیں',exact:true}).click();
      assert.equal(await form.locator('#contact-name').isEnabled(),true);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),false);
    }
  } finally { await browser.close(); }
  console.log('API integration and bilingual contact browser checks passed: typing, validation, failure/retry, confirmed inbox persistence, reset, rate limits, origin checks, authentication, admin authorization and sync locking (simulated Supabase only).');
} catch(error) {console.error('Integration test failed:',error);console.error(output.slice(-4500));process.exitCode=1;}
finally {child.kill();mock.closeAllConnections();await new Promise(resolve=>mock.close(resolve));}
