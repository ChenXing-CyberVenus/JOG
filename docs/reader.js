(() => {
  const root = document.documentElement;
  const one = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const contents = one('#contents');
  const ranks = all('[data-rank]');
  const menu = matchMedia('(max-width: 880px)');
  const current = new URL(location.href);
  const get = k => {try {return localStorage.getItem('jog.' + k)} catch {return null}};
  const set = (k,v) => {try {localStorage.setItem('jog.' + k,v)} catch {}};
  const requested = current.searchParams.get('lang');
  let language = ['en','zh'].includes(requested) ? requested : get('lang') || (navigator.language.startsWith('zh') ? 'zh' : 'en');
  const start = () => menu.matches ? one('aside').getBoundingClientRect().bottom + 6 : one('header').offsetHeight + 16;
  const blocks = all('main [data-level],main h2,main details,.notice');
  function stay(action) {
    const line = start();
    const mark = blocks.find(x => x.offsetHeight && x.getBoundingClientRect().bottom>line);
    const y = mark?.getBoundingClientRect().top;
    action();
    if(mark && mark.offsetHeight && y < innerHeight / 2 && scrollY > 0) scrollBy(0,mark.getBoundingClientRect().top-y);
  }
  function localLinks() {
    all('a[data-local]').forEach(a=>{
      const u=new URL(a.href);
      u.searchParams.set('lang', language);
      if(root.dataset.compare==='yes') u.searchParams.set('view','both');
      else u.searchParams.delete('view');
      a.href=u;
    });
  }
  function display() {
    root.lang=language==='zh'?'zh-CN':'en';
    root.dataset.lang=language;
    root.dataset.compare=current.searchParams.get('view')==='both'?'yes':'no';
    one('#compare').setAttribute('aria-pressed',String(root.dataset.compare==='yes'));
    localLinks();
  }
  function replace() {
    const u=new URL(location.href);
    u.search=current.search;
    history.replaceState(null,'',u);
    display();
  }
  one('#language').onclick=()=>stay(()=>{
    language=language==='zh'?'en':'zh';
    current.searchParams.set('lang',language);
    set('lang',language);
    current.searchParams.delete('view');
    replace();
  });
  one('#compare').onclick=()=>stay(()=>{
    if(root.dataset.compare==='yes') current.searchParams.delete('view');
    else current.searchParams.set('view','both');
    replace();
  });
  one('#theme').onclick=()=>{
    root.dataset.theme=root.dataset.theme==='star-night'?'dawn':'star-night';
    set('theme',root.dataset.theme);
  };
  root.dataset.theme=get('theme') || (matchMedia('(prefers-color-scheme: dark)').matches?'star-night':'dawn');
  function sync() {
    const state=ranks.map(x=>x.getAttribute('aria-pressed')==='true');
    ranks.forEach((x,i)=>{
      const icon=x.querySelector('img');
      const normal=icon.src.replace('-Grey.svg','.svg');
      const src=state[i]?normal:normal.replace('.svg','-Grey.svg');
      if(icon.src!==src)icon.src=src;
    });
    for(const b of all('[data-level]')) b.hidden=!state[+b.dataset.level];
    const full=state.slice(0,3).every(Boolean);
    one('#excerpt').hidden=full;
    one('#all').setAttribute('aria-pressed',String(full));
    all('main section').forEach(s=>{
      s.hidden=!s.querySelector('[data-level]:not([hidden]),details[data-note]');
    });
  }
  function toggle(i,on){
    ranks[i].setAttribute('aria-pressed',String(on));
    if(i===3) all('[data-note]').forEach(note=>note.open=on);
    sync();
  }
  ranks.forEach((r,i)=>r.onclick=()=>stay(()=>toggle(i,r.getAttribute('aria-pressed')!=='true')));
  one('#all').onclick=one('#reset').onclick=()=>stay(()=>{
    ranks.slice(0,3).forEach(r=>r.setAttribute('aria-pressed','true'));
    sync();
  });
  function markSection() {
    const y=start()+42;
    const seen=all('main section').filter(s=>!s.hidden && s.getBoundingClientRect().top<=y);
    for(const link of all('.toc a')) {
      const section=one(link.hash);
      link.classList.toggle('dim',section.hidden);
      if(seen.at(-1)===section) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  const caseList=one('.by-case[data-clauses]');
  function matchCases(hash){
    if(!caseList)return;
    const clause=hash.slice(1);
    const linked=caseList.dataset.clauses.split(' ').includes(clause);
    for(const a of caseList.querySelectorAll('a')){
      const url=new URL(a.href);
      if(linked)url.searchParams.set('clause',clause);
      else url.searchParams.delete('clause');
      a.href=url.href;
      a.dataset.paragraph=linked?' §'+Number(clause.slice(1)):'';
    }
  }
  function visit(hash, focus=false) {
    matchCases(hash);
    if(!hash) return;
    const target=document.getElementById(hash.slice(1));
    if(!target)return;
    if(target.matches('[data-note]')) target.open=true;
    if(target.hidden) {
      const first=target.matches('[data-level]')?target:target.querySelector('[data-level]');
      if(first)toggle(+first.dataset.level,true);
    }
    const parent=target.closest('section');
    if(parent?.hidden && target.hasAttribute('data-level')) toggle(+target.dataset.level,true);
    if(menu.matches) contents.open=false;
    if(focus){
      if(!target.hasAttribute('tabindex') && target.tabIndex<0) target.tabIndex=-1;
      target.focus({preventScroll:true});
    }
    target.scrollIntoView({block:'start'});
    markSection();
  }
  contents.open=!menu.matches;
  menu.addEventListener('change',()=>contents.open=!menu.matches);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.matches)contents.open=false});
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href^="#"]');
    if(link && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      if(link.hash!==location.hash) history.pushState(null,'',link.hash);
      visit(link.hash, e.detail===0);
    } else if(menu.matches&&!contents.contains(e.target))contents.open=false;
  });
  addEventListener('popstate',()=>{
    const u = new URL(location.href);
    current.search=u.search;
    language=u.searchParams.get('lang')||get('lang')||language;
    display();
    visit(u.hash);
  });
  addEventListener('hashchange',()=>visit(location.hash));
  addEventListener('scroll',markSection,{passive:true});
  const copy=one('#copy');
  const download=one('.tools a[download][data-edition]');
  let restore;
  if(copy && download) {
    const label=copy.innerHTML;
    copy.onclick=async()=>{
      try{
        const r=await fetch(download.href);
        if(!r.ok) throw Error();
        const value=await r.text();
        if(value.split('\n')[1]!==download.dataset.edition)throw Error();
        await navigator.clipboard.writeText(value);
        copy.textContent=language==='zh'?'已复制全文':'Copied';
        clearTimeout(restore);
        restore=setTimeout(()=>copy.innerHTML=label,1900);
      }catch{
        location.href=download.href;
      }
    };
  }
  root.classList.add('active');
  display();
  sync();
  visit(location.hash);
  markSection();
})();
