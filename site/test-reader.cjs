// Run after build with Playwright available. Use a fresh browser context and a
// test-only clipboard sink. All resources, even on the HTTPS origin, are local.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../docs');
const origin='https://reader.invalid/JOG/';
const entries=['','detailed/','chenxing/'];
const browserOpts={headless:true};
if(process.env.TEST_BROWSER) browserOpts.executablePath=process.env.TEST_BROWSER;
(async()=>{
 const browser=await chromium.launch(browserOpts);
 try {
  async function reader(js,width){
   const ctx=await browser.newContext({javaScriptEnabled:js,viewport:{width,height:768},acceptDownloads:true});
   await ctx.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(!url.href.startsWith(origin))return r.abort();
    let name=url.pathname.slice(5);
    if(name.endsWith('/')||!name)name+='index.html';
    const file=path.resolve(root,name);
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.abort();
    // Pages serves LICENSE.txt with explicit UTF-8.
    if(name.endsWith('LICENSE.txt'))return r.fulfill({path:file,contentType:'text/plain; charset=utf-8'});
    return r.fulfill({path:file});
   });
   const page=await ctx.newPage();
   page.setDefaultTimeout(4500);
   return page;
  }
  const page=await reader(true,1280);
  await page.addInitScript(()=>{
   Object.defineProperty(navigator,'clipboard',{value:{async writeText(text){
    if(window.deny)throw Error('unavailable');
    window.written=text;
   }}});
  });
  for(const dir of entries){
   await page.goto(origin+dir+'?lang=zh');
   const text=fs.readFileSync(path.join(root,dir,'LICENSE.txt'),'utf8');
   const fetched=async()=>{
    const req=page.waitForRequest(r=>r.resourceType()==='fetch');
    await page.locator('#copy').click();
    const u=(await req).url();
    assert.equal(u,origin+dir+'LICENSE.txt');
   };
   await fetched();
   await page.waitForFunction(()=>typeof window.written==='string');
   assert.equal(await page.evaluate(()=>window.written),text);
   await page.locator('#language').click();
   await page.locator('[data-rank]').last().click();
   await page.evaluate(()=>window.deny=true);
   await fetched();await page.waitForURL(origin+dir+'LICENSE.txt');
   assert.equal((await page.locator('body').textContent()).replace(/\r\n/g,'\n'),text.replace(/\r\n/g,'\n'));
   console.log(dir||'foundation/','copy and clipboard fallback OK');
  }
  await page.goto(origin+'detailed/?lang=en');
  const toc=page.locator('.toc a[href="#loss"]');
  await toc.focus();await page.keyboard.press('Enter');
  await page.waitForFunction(()=>document.activeElement.closest('#loss')!==null);
  await page.keyboard.press('Tab');assert(await page.locator('#loss :focus').count());
  for(const lang of ['en','zh']){
   await page.goto(origin+'detailed/?lang='+lang+'#D29');
   await page.locator('.by-case a:visible').click();
   assert.equal(await page.locator('article:visible').getAttribute('id'),'P01');
   assert.equal(await page.locator('article:visible .scenario').count(),2);
   await page.locator('#switch').click();
   assert.equal(await page.locator('article:visible').getAttribute('id'),'P01');
   await page.locator('input').fill('D39');
   assert.equal(await page.locator('article:visible').count(),3);
   await page.locator('#clear').click();
   assert.equal(await page.locator('.scenario:visible').count(),36);
  }
  for(const js of [false,true]){
   const p=await reader(js,390);
   await p.goto(origin+'detailed/?lang=en#D29');
   await p.waitForFunction(()=>{
    const e=document.querySelector('#D29'),r=e.getBoundingClientRect();
    return r.top>=50&&r.top<innerHeight-50&&e.contains(document.elementFromPoint(innerWidth/2,r.top+30));
   },null,{timeout:3000});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   console.log('Mobile deep link OK',js?'with JS':'without JS');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
