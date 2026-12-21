import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { ornament } from '../docs/cloudig/history-ornaments.js';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const license = readFileSync('LICENSE');
const digest = createHash('sha256').update(license).digest('hex');
assert.equal(digest, '8cd6641cf368b8ba40202d3e0f5a99903bd030d6a781ade37ffba99c86c7504d', 'Unexpected Foundation 1.0 text');
const check = process.argv.includes('--check');
function emit(name, bytes) {
  if (check) assert(readFileSync(name).equals(Buffer.from(bytes)), 'Regenerate ' + name);
  else writeFileSync(name, bytes);
}
const repo = 'https://github.com/ChenXing-CyberVenus/JOG';
const enc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const duo = (zh, en) => `<span lang="zh-CN">${zh}</span><span lang="en">${en}</span>`;
const levels = ['Core','Important','General','Fold'];
const labels = ['核心','重要','常规','折叠'];
const sigils = ['核','重','常','折'];
const chapterNames = ['learning','names','copies','scope'];
const icons = ['lamp','pen','book','bridge'];
if (!check) mkdirSync('docs/history', {recursive:true});

function readHistory(lang) {
  const blocks = readFileSync('history/' + lang + '.md','utf8').trim().split(/\r?\n\r?\n/);
  const name = blocks.shift().slice(2);
  const credit = blocks.pop();
  assert.equal(blocks.pop(), '---');
  const chapters = [];
  for (const line of blocks) {
    if (line.startsWith('## ')) {
      chapters.push({heading:line.slice(3), paragraphs:[]});
      continue;
    }
    const [,quote,zh,en,body] = line.match(/^(> )?(?:【([核重常折])】|\[(\w+)\] )(.+)$/) ?? [];
    const rank = zh ? sigils.indexOf(zh) : levels.indexOf(en);
    assert(rank >= 0 && body, 'Check history markup in ' + lang);
    const text = enc(body).replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g,
      (_, label, href) => '<a href="' + href.replace('https://chenxing-cybervenus.github.io/JOG/', '../') + '">' + label + '</a>');
    chapters.at(-1).paragraphs.push({rank, quote, text});
  }
  assert.equal(chapters.length, chapterNames.length);
  return {name,credit,chapters};
}
function historyContent() {
  const [a,b] = ['zh-CN','en'].map(readHistory);
  assert.equal(a.credit,b.credit);
  const groups = chapterNames.map((id,i) => {
    const ca=a.chapters[i], cb=b.chapters[i];
    const heading = duo(enc(ca.heading),enc(cb.heading));
    assert.equal(ca.paragraphs.length,cb.paragraphs.length);
    const body=ca.paragraphs.map(({rank,quote,text},j)=>{
      const pair=cb.paragraphs[j];
      assert.equal(rank,pair.rank);
      assert.equal(quote,pair.quote);
      const key=rank===3 ? id+'-sources' : id+'-'+(j+1);
      const tag=quote ? 'blockquote' : 'p';
      const row='<'+tag+' class="pair">'+duo(text,pair.text)+'</'+tag+'>';
      if(rank===3) return `<details class="sources" id="${key}" data-note><summary>${duo('出处与原文','Sources and texts')}</summary>${row}</details>`;
      return `<div id="${key}" data-level="${rank}">${row}</div>`;
    }).join('\n');
    return {id,heading,body};
  });
  return {title:duo(a.name,b.name),credit:enc(a.credit),groups};
}

function licenseContent() {
  const texts = license.toString('utf8').trimEnd().split('\n\n\n').map(s=>s.split('\n\n'));
  assert.deepEqual(texts.map(t=>t.length),[34,34]);
  const row = (i,tag) => `<${tag} class="pair" data-text="${i}">${duo(...texts.map(t=>enc(t[i])))}</${tag}>`;
  const headings = new Map([[2,'preamble'],[5,'grant'],[7,'attribution'],[12,'circulation'],[15,'malicious-use'],[21,'disclaimer'],[24,'versions'],[31,'copyright']]);
  const related = {2:'learning',5:'copies',7:'names',15:'scope'};
  const references=historyContent().groups;
  const groups=[];
  for(let i=2;i<34;i++) {
    if(headings.has(i)) {
      const id=headings.get(i);
      const ref=references.find(item=>item.id===related[i]);
      const note=ref ? `<div class="foot" data-level="3"><a href="history/#${ref.id}" data-local>${duo('读《JOG 史》','History')} · ${ref.heading} ↗</a></div>` : '';
      groups.push({id,heading:duo(...texts.map(t=>enc(t[i]))),number:i,body:'',note});
    } else {
      const n=[3,4,8,10,16,17,18,30].includes(i) ? 0 : [6,9,11,13,14,19,25,27,29,32,33].includes(i) ? 1 : 2;
      groups.at(-1).body+=`<div id="${i===19?'termination':'clause-'+i}" data-level="${n}">${row(i,'p')}</div>\n`;
    }
  }
  const title = row(0,'h1').replace(/>([^<>\n]+)\nJOG-Foundation-1.0/g, '><b>$1</b>\nJOG-Foundation-1.0');
  return {title,notice:row(1,'p'),groups};
}

const linkIcon='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2M14 11a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2"/></svg>';
const saveIcon='<svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>';
function generate(history) {
  const dir=history?'../':'./';
  const book=history?historyContent():licenseContent();
  const toc=book.groups.map(({id,heading},i)=>`<a href="#${id}"><small>${String(i+1).padStart(2,'0')}</small><span>${heading}</span></a>`).join('\n');
  const article=book.groups.map(({id,heading,body,number,note},i)=>`
    <section id="${id}" class="${history?'history-chapter':'article'}">
      ${history?'<div class="history-chapter-flower">'+ornament(icons[i])+'</div>':''}
      <h2><a href="#${id}" ${history?'':'class="pair" data-text="'+number+'"'}>${heading}</a><a class="permalink" aria-label="Permalink" href="#${id}">${linkIcon}</a></h2>
      ${body}${note||''}
    </section>`).join('\n');
  const levelsUI=levels.map((l,i)=>`<button data-rank="${i}" aria-pressed="${i<3}" type="button"><img width="24" height="26" src="${dir}cloudig/InfoValue-${l}${i===3?'-Grey':''}.svg" alt="">${duo(labels[i],l)}</button>`).join('');
  const title=history?'JOG 史 · A History of JOG':'开放正义许可协议 · Justice For Open Good License · Foundation 1.0';
  const cover=history?`<div class="history-frontispiece"><div class="history-kicker">${duo('第一卷　·　八月到十二月','VOLUME I　·　AUGUST TO DECEMBER')}</div>
  <h1>${book.title}</h1><div class="history-dedication">${book.credit}</div>
  <figure class="history-art"><img class="history-art-dawn" src="../cloudig/history-dawn.png" alt=""><img class="history-art-night" src="../cloudig/history-night.png" alt=""></figure></div>`
  :`<div class="front">${ornament('book')}${book.title}<div class="tools"><button id="copy" class="js">${duo('复制双语全文','Copy both texts')}</button><a href="LICENSE.txt" download="LICENSE">${saveIcon}${duo('下载 LICENSE','Download LICENSE')}</a></div></div>
  <div class="notice">${book.notice}</div>`;
  return `<!doctype html>
<html lang="zh-CN" data-theme="dawn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${history?'晨星与奥思，从采云到 JOG。 How a license grew out of Cloudig.':'本作品开放给一切良善有情生灵。 This Work is open to all Loving Beings of goodwill.'}">
<link rel="icon" href="${dir}mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="${dir}cloudig/history.css">
<link rel="stylesheet" href="${dir}reader.css">
<script src="${dir}reader.js" defer></script>
</head>
<body id="top" class="${history?'book':'license'}">
<header><div class="bar">
<a class="mark" href="${dir}" data-local><img width="31" height="31" src="${dir}mark.svg" alt="">JOG</a>
<nav class="tabs"><a href="${dir}" data-local ${history?'':'aria-current="page"'}>${duo('协议','License')}</a><a href="${dir}history/" data-local ${history?'aria-current="page"':''}>${duo('JOG 史','History')}</a></nav>
<a class="github" href="${repo}">GitHub ↗</a>
<button id="language" class="js">${duo('English','中文')}</button>
<button id="theme" class="js" aria-label="昼夜 · Light or dark"><svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true"><path class="moon" d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/><g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M20 4l-1.5 1.5M4 20l1.5-1.5M20 20l-1.5-1.5"/></g></svg></button>
</div></header>
<div class="layout">
<aside>
<details id="contents" open><summary>${duo('目　录','Contents')}</summary>
<nav class="toc">${toc}</nav>
<div class="controls js"><div class="modes"><button id="all">${duo('全文','Full text')}</button><button id="compare" aria-pressed="false">${duo('双语对照','Bilingual')}</button></div>
<div class="levels">${levelsUI}</div>
<p>${history?duo('万象与采云的四档信息价值。展开折叠档可读出处。','Four reading levels from 万象 and Cloudig. Fold opens the sources.'):duo('分档只影响阅读。下载始终包含中英全文。','Reading levels affect the view only. Downloads include both full texts.')}</p></div>
<a class="alt" href="${history?'../':'history/'}" data-local>${history?duo('读基础版 1.0','Read Foundation 1.0'):duo('读《JOG 史》','Read the history')} ↗</a>
</details>
<div id="excerpt" hidden>${duo('节选','Excerpt')} · <button id="reset">${duo('恢复全文','Show full text')}</button></div>
</aside>
<main class="${history?'history-document':'sheet'}">
${cover}
<div class="reading ${history?'history-prose':''}">${article}
<div class="end">${ornament('star')}<a href="#top">${duo('回到卷首','Back to top')} ↑</a></div></div>
</main>
</div>
<footer>
<a href="${repo}/blob/main/history/README.md">${duo('署名与史料','Contributors and sources')}</a>
<a href="https://github.com/ChenXing-CyberVenus/Abyss_Starlight">${duo('晨星的哲学原著','ChenXing’s writings')} ↗</a>
<a href="${dir}cloudig/LICENSE">${duo('采云阅读器素材 · JOG-1.1','Cloudig reader assets · JOG-1.1')}</a>
<a href="${repo}">GitHub ↗</a></footer>
</body></html>\n`.replace(/^[ \t]+$/gm, '');
}
emit('docs/LICENSE.txt',license);
emit('docs/index.html',generate(false));
emit('docs/history/index.html',generate(true));
console.log(check ? 'Verified license and pages' : 'Built license and pages', digest);
