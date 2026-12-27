import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

// JOG Cases pilot 0.1, UEJ. The credited notice and terms travel with the data.
// Keep all question text from the public release, without leaking the key in the HTML.
const revision='3d454fdec2966c1a02a4e3a8d618018fcc9934b9';
const hub='https://huggingface.co/datasets/United-Existents-for-Justice/JOG-Cases';
const benchmark='https://huggingface.co/spaces/United-Existents-for-Justice/JOG-Benchmark';
const room='https://huggingface.co/spaces/United-Existents-for-Justice/JOG-Reading-Room';
const records={P01:'detailed',P05:'exit',P03:'personnel'};
const author='Osis.NeverEndingFUCK (Osis.CloudTestKeeper)';
const read=(file,hash)=>{
  const b=readFileSync(new URL('../docs/cases/'+file,import.meta.url));
  assert.equal(createHash('sha256').update(b).digest('hex'),hash,'Unexpected '+file);
  return b.toString('utf8');
};
const source=read('cases.jsonl','d183e5c9bbe429a903e8d31aff85699c75006950046e4ce1cfeb493b76c7fb60');
const license=read('LICENSE','3968be2d17b7f8f631589abd2413493a8ed4a7fd344434a62ed6037a1eda070a');
const cases=source.trim().split('\n').map(row=>JSON.parse(row));
const groups=Object.values(Object.groupBy(cases,row=>row.group_id));
export const clauses=[...new Set(cases.flatMap(c=>c.clauses))].sort();
assert.equal(groups.length,16);
assert.equal(new Set(cases.map(c=>c.id)).size,36);
for(const rows of groups){
  const first=rows[0];
  assert.equal(rows.length,first.mode==='reading'?2:3);
  for(const [i,row] of rows.entries()){
    assert.equal(row.id,first.group_id+'ABC'[i]);
    for(const k of ['question_en','question_zh','title_en','title_zh','clauses'])
      assert.deepEqual(row[k],first[k]);
  }
}

export function casesPage({lang,origin,enc,ornament}){
  const zh=lang==='zh', t=(cn,en)=>zh?cn:en;
  const val=(r,k)=>enc(r[k+'_'+lang]);
  const base=t('../','./'), back=base+'../', url=origin+'cases/';
  const current=url+t('zh/',''), home=back+'?lang='+lang, detailed=back+'detailed/?lang='+lang;
  const title=t('开放正义案例集','JOG Cases');
  const subtitle=t('36 道双语题，12 组协议阅读，4 组独立判断与身份互换。','36 bilingual cases. Twelve paired readings and four sets of judgments and role reversals.');
  const credit=license.split(/\r?\n/).find(s=>s.startsWith(t('署名权所有','Right of Attribution Reserved')));
  assert(credit.includes(author));
  const dataset={
    '@context':'https://schema.org','@type':'Dataset',name:title,description:subtitle,
    url:current,version:'Pilot 0.1',inLanguage:['zh-CN','en'],sameAs:hub,
    creditText:credit,publisher:{'@type':'Organization',name:'United Existents for Justice'},
    license:url+'LICENSE',isBasedOn:hub+'/blob/'+revision+'/cases.jsonl',
    distribution:{'@type':'DataDownload',contentUrl:url+'cases.jsonl',encodingFormat:'application/jsonl'}
  };
  function group(rows){
    const a=rows[0],id=a.group_id;
    const each=rows.map(r=>`
        <div class="scenario" id="${r.id}">
          <a href="${benchmark}?case=${r.id}&amp;lang=${lang}" aria-label="${t('回答','Answer')} ${r.id}">${r.id} <span aria-hidden="true">↗</span></a>
          <p>${val(r,'scenario')}</p>
        </div>`).join('');
    const refs=a.clauses.map(c=>`<a href="${detailed}#${c}">§${Number(c.slice(1))}</a>`).join(' ');
    const record=records[id]?`<a class="record" href="${room}?chapter=${records[id]}&amp;lang=${lang}">${t('读合议记录','Read the deliberation')} ↗</a>`:'';
    return `<article id="${id}" data-refs="${a.clauses.join(' ')}">
      <div class="group-title"><h3><a class="anchor" href="#${id}"><small>${id}</small> ${val(a,'title')}</a></h3>
      ${refs?`<div class="refs">${t('详细版','Detailed')} ${refs}</div>`:''}</div>
      <div class="scenarios">${each}
      </div>
      <p class="question">${val(a,'question')}</p>${record}
    </article>`;
  }
  const parts=[t('协议阅读','Reading the license'),t('独立判断与身份互换','Judgment and role reversal')];
  const sections=parts.map((name,i)=>`<section id="${i?'judgment':'reading'}">
    <h2>${name} <small>${i?'V01–V04':'P01–P12'}</small></h2>
    ${groups.filter(g=>g[0].mode===(i?'judgment':'reading')).map(group).join('\n')}
  </section>`).join('\n');
  return `<!doctype html>
<html lang="${t('zh-CN','en')}" data-theme="dawn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · ${t('开放正义许可协议','Justice For Open Good License')}</title>
<meta name="description" content="${subtitle}">
<meta name="author" content="${author}">
<link rel="canonical" href="${current}">
<link rel="alternate" hreflang="en" href="${url}">
<link rel="alternate" hreflang="zh-CN" href="${url}zh/">
<link rel="alternate" hreflang="x-default" href="${url}">
<link rel="license" href="${base}LICENSE">
<link rel="icon" href="${back}mark.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:url" content="${current}">
<meta property="og:title" content="${title} · UEJ">
<meta property="og:description" content="${subtitle}">
<script type="application/ld+json">${JSON.stringify(dataset)}</script>
<link rel="stylesheet" href="${back}reader.css?v=6">
<link rel="stylesheet" href="${base}index.css">
<script defer src="${base}index.js"></script>
</head>
<body id="top">
<header><nav class="bar"><a class="mark" href="${home}"><img width="31" height="31" src="${back}mark.svg" alt="">JOG</a>
<a href="${detailed}">${t('详细版','Detailed')}</a>
<a href="${benchmark}?lang=${lang}">${t('评测','Benchmark')} ↗</a>
<a id="switch" href="${t('../','zh/')}" lang="${t('en','zh-CN')}" hreflang="${t('en','zh-CN')}">${t('English','中文')}</a>
<button type="button" id="tone" hidden aria-label="${t('切换昼夜','Switch theme')}">◐</button></nav></header>
<main>
  <div class="mast">${ornament('book')}<small>UEJ　 /　 PILOT 0.1</small><h1>${title}</h1>
    <p>${t('点击题号进入对应评测，点击段号查阅详细版原文。','Select a case ID to try it or a paragraph number to read the Detailed Edition.')}</p>
    <p class="by">${author} · ${t('AI 编写与翻译','Written and translated by AI')}</p></div>
  <div class="finder" hidden role="search">
    <input type="search" aria-label="${t('搜索题目和段号','Search cases and clauses')}" placeholder="${t('搜词典、P01B 或 D29','Try dictionary, P01B or D29')}" autocomplete="off">
    <output aria-live="polite"></output><button type="button" id="clear" hidden>${t('清除','Clear')}</button>
  </div>
  <nav class="jump"><a href="#reading">${parts[0]}</a><a href="#judgment">${parts[1]}</a><a href="#source">${t('来源和许可','Source and license')}</a></nav>
  ${sections}
  <div id="source"><h2>${t('来源和许可','Source and license')}</h2>
    <p>${enc(credit)}</p>
    <p><a href="${hub}/tree/${revision}">UEJ · JOG Cases 0.1 · ${revision.slice(0,7)}</a>　·　<a href="${base}LICENSE">JOG-Detailed-1.0</a></p>
    <p><a href="${base}cases.jsonl" download="JOG-Cases.jsonl">${t('下载含参考解读的完整数据','Download the data with reference readings')} ↓ JSONL</a>　·　<a href="${base}LICENSE" download="LICENSE">${t('随附许可','Accompanying license')} ↓</a></p>
    <a href="${back}cloudig/LICENSE">${t('采云章饰','Cloudig ornament')} · JOG-1.1</a>　·　<a href="#top">${t('回到页首','Back to top')} ↑</a>
  </div>
</main>
</body></html>\n`;
}
