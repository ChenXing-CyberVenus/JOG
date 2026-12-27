(() => {
  const one = s => document.querySelector(s);
  const root=document.documentElement;
  const tone=one('#tone');
  let theme=matchMedia('(prefers-color-scheme:dark)').matches?'star-night':'dawn';
  try{theme=localStorage.getItem('jog.theme')||theme}catch{}
  root.dataset.theme=theme;
  tone.hidden=false;
  tone.onclick=()=>{
    theme=root.dataset.theme=theme==='dawn'?'star-night':'dawn';
    try{localStorage.setItem('jog.theme',theme)}catch{}
  };

  const input=one('.finder input'), output=one('output'), clear=one('#clear');
  const rows=Array.from(document.querySelectorAll('article'));
  const entries=rows.map(row=>[row,(row.dataset.refs+' '+row.textContent).toLowerCase()]);
  const other=new URL(one('#switch').href);
  function render(){
    const q=input.value.trim().toLowerCase().replace(/^§\s*0?(\d{1,2})$/,(_,n)=>'d'+n.padStart(2,'0'));
    let count=0;
    for(const [row,text] of entries){
      row.hidden=!text.includes(q);
      if(!row.hidden) count+=row.querySelectorAll('.scenario').length;
    }
    for(const id of ['reading','judgment']){
      const part=one('#'+id);
      part.hidden=!part.querySelector('article:not([hidden])');
      one('.jump a[href="#'+id+'"]').hidden=part.hidden;
    }
    clear.hidden=!q;
    output.textContent=count+' / 36';
  }
  function switchLink(){
    other.hash=location.hash;
    // Carry only known paragraph IDs, never search input.
    const value=new URL(location.href).searchParams.get('clause');
    if(value && /^D[0-9]{2}$/.test(value) && input.value===value) other.searchParams.set('clause',value);
    else other.searchParams.delete('clause');
    one('#switch').href=other.href;
  }
  function changed(){
    render();
    const url=new URL(location.href);
    if(url.searchParams.has('clause') && input.value!==url.searchParams.get('clause')){
      url.searchParams.delete('clause');
    }
    if(document.getElementById(url.hash.slice(1))?.closest('[hidden]'))url.hash='';
    if(url.href!==location.href)history.replaceState(null,'',url);
    switchLink();
  }
  function reveal(){
    const row=document.getElementById(location.hash.slice(1))?.closest('article');
    if(row?.hidden){input.value='';render()}
    switchLink();
  }
  const clause=new URL(location.href).searchParams.get('clause');
  if(clause && rows.some(r=>r.dataset.refs.split(' ').includes(clause))) input.value=clause;
  input.addEventListener('input',changed);
  clear.onclick=()=>{input.value='';changed();input.focus()};
  one('.finder').hidden=false;
  render();
  reveal();
  addEventListener('hashchange',reveal);
})();
