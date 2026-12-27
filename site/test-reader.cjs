// Run after build with Playwright available. Use a fresh browser context and a
// test-only clipboard sink. All resources, even on the HTTPS origin, are local.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {buffer}=require('node:stream/consumers');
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
  // Clients that fetch card metadata never need reader scripts or form values.
  const share=await reader(false,390);
  const base='https://chenxing-cybervenus.github.io/JOG/';
  const getTag=(attr,key)=>share.locator('head meta['+attr+'="'+key+'"]').getAttribute('content');
  for(const [dir,key] of Object.entries({'':'foundation','detailed/':'detailed','chenxing/':'chenxing',
      'history/':'history','cases/':'cases','cases/zh/':'cases-zh','attribution/':'attribution'})){
   await share.goto(origin+dir);
   assert.equal(await getTag('property','og:url'),base+dir);
   assert.equal(await getTag('name','twitter:card'),'summary_large_image');
   for(const prop of ['title','description','image','image:alt']){
    const value=await getTag('property','og:'+prop);
    assert(value && value===await getTag('name','twitter:'+prop),key+' '+prop);
   }
   const image=new URL(await getTag('name','twitter:image'));
   assert.equal(image.origin+image.pathname,base+'cards/'+key+'.png');
   const bytes=fs.readFileSync(path.join(root,'cards',key+'.png'));
   assert.equal(image.search,'?v='+require('node:crypto').createHash('sha256').update(bytes).digest('hex').slice(0,12));
  }
  await share.context().close();
  console.log('Seven static link cards OK');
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
  const attribution='.tools a[data-attribution]';
  for(const lang of ['zh','en']){
   for(const dir of ['chenxing/','history/']){
    await page.goto(origin+dir+'?lang='+lang);
    assert.equal(await page.locator('a[data-attribution]').count(),0);
   }
   for(const [dir,edition,master] of [['','Foundation','LICENSE'],['detailed/','Detailed','licenses/JOG-Detailed-1.0.txt']]){
    await page.goto(origin+dir+'?lang='+lang);
    await page.locator(attribution).click();
    await page.waitForURL(u=>u.pathname==='/JOG/attribution/'&&u.searchParams.get('edition')===edition.toLowerCase()&&u.searchParams.get('lang')===lang);
    assert.equal((await page.locator('html').getAttribute('lang')).split('-')[0],lang);
    assert.equal(await page.locator('input[name=edition]:checked').inputValue(),edition);
    const zh='示例作者、AI 甲',en=lang==='zh'?zh:'Example Author & AI A';
    await page.locator('#year').fill('2026');
    await page.locator('#zh').fill('\u200b\u200d');
    await page.locator('#en').fill(en);
    assert(await page.locator('#download').isDisabled());
    await page.locator('#zh').fill(zh);
    if(lang==='zh')await page.locator('#same').check();
    await page.locator('#readme summary').click();
    await page.locator('#scope').fill('data/ v1.2 [sample] <a>');
    await page.locator('#copy-readme').click();
    const note=await page.evaluate(()=>window.written);
    assert(note.includes('JOG-'+edition+'-1.0') && note.includes('[LICENSE](./LICENSE)'));
    assert(note.includes('/JOG/'+dir+'?lang='+lang) && note.includes('data/ v1.2'));
    assert(!note.includes('<a>')&&!page.url().includes('sample'));
    const pending=page.waitForEvent('download');
    await page.locator('#download').click();
    const file=await pending;
    assert.equal(file.suggestedFilename(),'LICENSE');
    const expected=fs.readFileSync(path.resolve(__dirname,'..',master),'utf8')
     .replace('[年份]','2026').replace('[创作者；参与创作的 AI 一并列名]',zh)
     .replace('[Year]','2026').replace('[Creators, including any AI who took part in creating the Work]',en);
    assert((await buffer(await file.createReadStream())).equals(Buffer.from(expected)),edition+' '+lang+' LICENSE byte mismatch');
    await page.locator('#copy-license').click();
    assert.equal(await page.evaluate(()=>window.written),expected);
    await page.evaluate(()=>window.deny=true);
    await page.locator('#copy-license').click();
    await page.locator('#body').waitFor();
    assert.equal(await page.locator('#body').evaluate(t=>t.value.slice(t.selectionStart,t.selectionEnd)),expected);
    console.log(edition,lang,'attribution, README, download and copy OK');
   }
  }
  await page.goto(origin+'detailed/?lang=en');
  const toc=page.locator('.toc a[href="#loss"]');
  await toc.focus();await page.keyboard.press('Enter');
  await page.waitForFunction(()=>document.activeElement.closest('#loss')!==null);
  await page.keyboard.press('Tab');assert(await page.locator('#loss :focus').count());
  for(const lang of ['en','zh']){
   await page.goto(origin+'detailed/?lang='+lang+'#D29');
   await page.locator('.by-case a:visible').click();
   await page.locator('.finder').waitFor();
   assert.equal(await page.locator('article:visible').getAttribute('id'),'P01');
   assert.equal(await page.locator('article:visible .scenario').count(),2);
   await page.locator('#switch').click();
   await page.locator('.finder').waitFor();
   assert.equal(await page.locator('article:visible').getAttribute('id'),'P01');
   await page.locator('input').fill('D39');
   assert.equal(await page.locator('article:visible').count(),3);
   await page.locator('#clear').click();
   assert.equal(await page.locator('.scenario:visible').count(),36);
  }
  for(const js of [false,true]){
   const p=await reader(js,390);
   if(!js){
    await p.goto(origin+'attribution/');
    assert(!(await p.locator('#form').isVisible()));
    assert.equal(await p.locator('#manual a:visible').count(),2);
   }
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
