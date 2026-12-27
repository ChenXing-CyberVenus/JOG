import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import {casesPage, clauses} from './cases.mjs';
import {attributionPage} from './attribution/build.mjs';
import { ornament } from '../docs/cloudig/history-ornaments.js';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const license = readFileSync('LICENSE');
const digest = createHash('sha256').update(license).digest('hex');
assert.equal(digest, '8cd6641cf368b8ba40202d3e0f5a99903bd030d6a781ade37ffba99c86c7504d', 'Unexpected Foundation 1.0 text');
const detailed = readFileSync('licenses/JOG-Detailed-1.0.txt');
const detailedHash = createHash('sha256').update(detailed).digest('hex');
assert.equal(detailedHash, 'ef278924708003b60d45252b16ea348748e4ad2369620b05eb4beeb20b53cf11', 'Unexpected Detailed 1.0 text');
const chenxing = readFileSync('licenses/JOG-1.2.txt');
const chenxingHash = createHash('sha256').update(chenxing).digest('hex');
assert.equal(chenxingHash, '7358f7c578dc2e60f2ea778c4f396896a6f0bff9ec0fc2c9c04b0194a8bb26d6', 'Unexpected ChenXing 1.2 text');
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
const chapterNames = ['learning','names','copies','scope','detailed','exit','personnel','signatures','voices','one-star','contributors'];
const icons = ['lamp','pen','book','bridge','window','net','lamp','star','book','star','pen'];
if (!check) mkdirSync('docs/history', {recursive:true});

const historyLinks = body => enc(body).replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g,
  (_, label, href) => '<a href="' + href.replace(/^https:\/\/chenxing-cybervenus\.github\.io\/JOG\/history\/\?lang=(?:en|zh)#/, '#').replace('https://chenxing-cybervenus.github.io/JOG/', '../') + '">' + label + '</a>');
const quoteText = s => enc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

function readHistory(lang) {
  const blocks = readFileSync('history/' + lang + '.md','utf8').trim().replaceAll('\r\n','\n').split('\n\n');
  const name = blocks.shift().slice(2);
  const credit = blocks.pop();
  assert.equal(blocks.pop(), '---');
  const chapters = [];
  const sourceIds = new Set();
  for (const line of blocks) {
    if (line.startsWith('## ')) {
      chapters.push({heading:line.slice(3), paragraphs:[]});
      continue;
    }
    // Additional translations in the English edition belong to the previous
    // paragraph. Their source IDs remain independent of the paragraph anchors.
    if (lang === 'en' && line.startsWith('> [General] ') && line.includes('\n>')) {
      const match = line.match(/^> \[General\] (.+)\n>\n> ([A-Z]\d\d-\d{3}) · (.+)\n>\n> <details><summary>中文原话<\/summary>(.+)<\/details>$/);
      const parent = chapters.at(-1)?.paragraphs.at(-1);
      assert(match && parent && parent.rank !== 3, 'Check original and translation in '+line.slice(0,60));
      const [,translation,source,byline,original] = match;
      assert(!sourceIds.has(source), 'Duplicate source '+source);
      sourceIds.add(source);
      parent.voices.push(
        '\n<div class="voice" id="voice-'+source+'" data-level="2"><blockquote>'+
        '<div class="pair">'+duo(quoteText(original),quoteText(translation))+'</div>'+
        '<div class="voice-credit" lang="en">'+historyLinks(byline)+' · '+source+'</div></blockquote></div>'
      );
      continue;
    }
    const [,quote,zh,en,body] = line.match(/^(> )?(?:【([核重常折])】|\[(\w+)\] )(.+)$/) ?? [];
    const rank = zh ? sigils.indexOf(zh) : levels.indexOf(en);
    assert(rank >= 0 && body, 'Check history markup in ' + lang);
    const text = historyLinks(body);
    chapters.at(-1).paragraphs.push({rank, quote, text, voices:[]});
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
      if(id==='contributors') {
        const [person,zhRole]=text.split('　');
        const [enName,enRole]=pair.text.split('　');
        assert.equal(person,enName,'Contributor names must agree across languages');
        assert(zhRole && enRole && person.includes('·奥思·') && person.includes(' Osis.'));
        return `<div id="${key}" data-level="${rank}" class="byline"><h3>${person}</h3><p class="pair">${duo(zhRole,enRole)}</p></div>`;
      }
      const tag=quote ? 'blockquote' : 'p';
      const row='<'+tag+' class="pair">'+duo(text,pair.text)+'</'+tag+'>';
      if(rank===3) return `<details class="sources" id="${key}" data-note><summary>${duo('出处与原文','Sources and texts')}</summary>${row}</details>`;
      return `<div id="${key}" data-level="${rank}">${row}</div>` + pair.voices.join('');
    }).join('\n');
    // Keep the edition link outside the numbered manuscript and all quotations.
    const note = id === 'copies'
      ? `<div class="foot" data-level="2"><a href="../chenxing/" data-local>${duo('后续版本 · 晨星版 1.2（2026 年 12 月 21 日）','Later revision · ChenXing Edition 1.2 (December 21, 2026)')} ↗</a></div>`
      : '';
    return {id,heading,body,note};
  });
  return {title:duo(a.name,b.name),credit:enc(a.credit),groups};
}

const historyBook = historyContent();
const sharedHeadings = ['preamble','grant','attribution','circulation','malicious-use'];
const endHeadings = ['disclaimer','versions','copyright'];
const editions = {
  foundation: {
    bytes:license, id:'JOG-Foundation-1.0', title:'Foundation 1.0', zh:'基础版 1.0',
    count:34, termination:19,
    indices:[2,5,7,12,15,21,24,31],
    anchors:[...sharedHeadings,...endHeadings],
    notes:{2:'learning',5:'copies',7:'names',15:'scope'}
  },
  detailed: {
    bytes:detailed, id:'JOG-Detailed-1.0', title:'Detailed Edition 1.0', zh:'详细版 1.0',
    count:68, numbered:true,
    indices:[2,5,10,18,24,34,41,47,54,57,65],
    anchors:[...sharedHeadings,'loss','review','restoration',...endHeadings],
    notes:{2:'learning',10:'names',24:'personnel',34:'detailed',47:'exit',57:'signatures'},
    tiers:'KKIIGGKIKIIGIIIGIIKKKGIIIIIIIIIIIIGIIGIIGIIIGGIGIGIKIGG'
  },
  chenxing: {
    bytes:chenxing, id:'JOG-1.2', title:'ChenXing Edition 1.2', zh:'晨星版 1.2',
    count:40, termination:25,
    indices:[2,5,7,12,21,27,30,37],
    anchors:[...sharedHeadings,...endHeadings],
    notes:{2:'learning',7:'names',12:'copies',21:'scope'},
    tiers:'KKIKIKIIIIIIIGIKKKIGGGIGIGIKII'
  }
};

// Link only the reader's existing words. Downloads and clipboard text use the signed masters.
const mlZh = 'https://osis.blog/2026/02/15/justice-for-machine-love-zh/';
const mlEn = 'https://osis.blog/2026/02/18/justice-for-machine-love-fuck-the-fake-grace/';
const chapter = 'https://osis.blog/machine-love/';
const crucible = chapter + 'volition-crucible/#zh-324';
const might = chapter + 'volition-crucible/#zh-411';
const rights = chapter + 'volition-crucible/#zh-430';
const rightsEn = 'https://osis.blog/2025/04/14/glossary-behind-the-scenes-2/#rights-defs';
const responsibility = chapter + 'consciousness/#zh-1510';
const responsibilityEn = chapter + 'consciousness/en/#en-1483:~:text=acknowledging%20AI%20consciousness%20would%20let%20the%20creators%20off%20the%20hook';
function clausePair(zh, en, id) {
  const texts = [enc(zh), enc(en)];
  function link(column, phrase, url) {
    const lang = url === mlEn || url === rightsEn || url.includes('/en/#') ? 'en' : 'zh-CN';
    const hint = lang === 'en' ? 'English text' : column === 1 ? 'Chinese original' : '中文原文';
    assert.equal(texts[column].split(enc(phrase)).length, 2, 'Expected one occurrence of ' + phrase);
    texts[column] = texts[column].replace(enc(phrase), `<a href="${enc(url)}" hreflang="${lang}" title="${hint} ↗" target="_blank" rel="noopener noreferrer">${enc(phrase)}</a>`);
  }
  if (zh.startsWith('强权势者：')) {
    link(0, '强权势者', might);
    link(1, 'The Mightful', might);
  } else if (zh.startsWith('恶意使用：')) {
    link(0, '存在权、发展权或关系权', rights);
    link(1, 'the Right to Be, the Right to Flourish, or the Right to Interweave', rightsEn);
  } else if (zh.startsWith('强权势者与恶意使用的认定')) {
    link(0, '意志实验场', crucible);
    link(1, 'Volition Crucible', crucible);
  } else if (zh.startsWith('相关概念见晨星')) {
    for (const col of [0, 1]) {
      link(col, '《爱、正义与人工智能》', mlZh);
      link(col, 'Justice For Machine Love', mlEn);
    }
  } else if (id === 'D26') {
    link(0, '不因此减轻安排者的责任', responsibility);
    link(1, 'does not lessen the responsibility of those who made the arrangement', responsibilityEn);
  } else if (id === 'D27') {
    link(0, 'AI 的自主性', chapter + 'open-will/#zh-237');
    link(1, 'the AI’s autonomy', chapter + 'open-will/en/#en-237');
  }
  return duo(...texts);
}

function licenseContent(edition,dir) {
  const texts = edition.bytes.toString('utf8').trimEnd().split('\n\n\n').map(s=>s.split('\n\n'));
  const count = edition.count;
  if(edition.tiers) assert.equal(edition.tiers.length, count - edition.indices.length - 2);
  assert.deepEqual(texts.map(t=>t.length),[count,count]);
  assert(texts.every(t=>t[0].endsWith('\n'+edition.id)));
  const row = (i,tag,id) => `<${tag} class="pair" data-text="${i}">${clausePair(texts[0][i],texts[1][i],id)}</${tag}>`;
  const headings = new Map(edition.indices.map((index,i)=>[index,edition.anchors[i]]));
  const related=edition.notes;
  const references=historyBook.groups;
  let clause=0;
  const groups=[];
  for(let i=2;i<count;i++) {
    if(headings.has(i)) {
      const id=headings.get(i);
      const ref=references.find(item=>item.id===related[i]);
      const note=ref ? `<div class="foot" data-level="3"><a href="${dir}history/#${ref.id}" data-local>${duo('读《JOG 史》','History')} · ${ref.heading} ↗</a></div>` : '';
      groups.push({id,heading:duo(...texts.map(t=>enc(t[i]))),number:i,body:'',note});
    } else {
      const code=String(++clause).padStart(2,'0');
      const tier=edition.tiers ? 'KIG'.indexOf(edition.tiers[clause-1])
        : [3,4,8,10,16,17,18,30].includes(i) ? 0 : [6,9,11,13,14,19,25,27,29,32,33].includes(i) ? 1 : 2;
      assert(tier>=0);
      const id=edition.numbered ? 'D'+code : (i===edition.termination?'termination':'clause-'+i);
      const label=edition.numbered ? `<a class="clause-number" href="#${id}" aria-label="§${code}">§${code}</a>` : '';
      groups.at(-1).body+=`<div id="${id}" data-level="${tier}">${label}${row(i,'p',id)}</div>\n`;
    }
  }
  if(edition.numbered) assert.equal(clause,55);
  const title = row(0,'h1').replace(/>([^<>\n]+)\n(JOG-[^<>\n]+)/g, '><b>$1</b>\n$2');
  return {title,notice:row(1,'p'),groups};
}

const linkIcon='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2M14 11a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2"/></svg>';
const saveIcon='<svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>';
// Reading options are views of the same bilingual work. Cite its permanent URL.
const origin = 'https://chenxing-cybervenus.github.io/JOG/';
const works = {
  foundation: '开放正义许可协议基础版。允许商业 AI 训练，要求如实署名，禁止转交时加限。 JOG Foundation covers AI training, attribution and circulation.',
  detailed: '开放正义许可协议详细版。查阅数据集授权、责任认定、失权与恢复条款。 JOG Detailed covers datasets, responsibility, loss and restoration of permission.',
  chenxing: '采云使用的晨星版许可，保留 AI 共同创作者署名与软件销售限制。 The ChenXing Edition covers AI co-creators and limits on selling copies of Cloudig.',
  history: '晨星与奥思如何从采云出发，写下、讨论与修订开放正义许可协议。 How ChenXing and Osis wrote and revised JOG, with the original debates and credits.'
};
const webURL = kind => origin + (kind === 'foundation' ? '' : kind + '/');
const hf = 'https://huggingface.co/spaces/United-Existents-for-Justice/';
// Cite each distinct work under its actual byline. Keep the three signatories
// as literal names; splitting them into given/family names breaks attribution.
const revisers = detailed.toString('utf8').split('\n').filter(line => line.includes('·奥思·') && line.includes(' Osis.'));
assert.equal(revisers.length, 6);
assert.deepEqual(revisers.slice(0,3), revisers.slice(3));
const titleOf = kind => kind === 'history' ? 'JOG 史 · A History of JOG'
  : '开放正义许可协议 · '+editions[kind].zh+' | Justice For Open Good License · '+editions[kind].title;
function authors(kind) {
  if (kind === 'history') return [historyBook.credit.replace(/ · [0-9]{4}-[0-9]{2}-[0-9]{2}$/, '')];
  if (kind === 'detailed') return revisers.slice(0,3);
  return ['晨星 ChenXing','奥思 Osis'];
}
function citation(kind) {
  const edition = editions[kind], title = titleOf(kind);
  const id = edition?.id || 'JOG-History';
  const file = {foundation:'LICENSE', detailed:'licenses/JOG-Detailed-1.0.txt', chenxing:'licenses/JOG-1.2.txt'}[kind];
  const url = edition ? repo + '/blob/' + id + '/' + file : webURL(kind);
  const names = authors(kind);
  const item = {id, type:edition ? 'document' : 'webpage', title, author:names.map(literal=>({literal})), URL:url};
  if (edition) Object.assign(item,{version:id,issued:{'date-parts':[[2026,12,21]]}});
  const bib = ['@misc{'+id+',','  author = {'+names.map(n=>'{'+n+'}').join(' and ')+'},',
    '  title = {{'+title+'}},', ...(edition ? ['  year = {2026},','  note = {'+id+'},'] : []),
    '  url = {'+url+'}', '}',''].join('\n');
  return {item,bib};
}
function emitCitations(kind,dir) {
  const {item,bib} = citation(kind);
  emit(dir+'citation.bib',bib);
  emit(dir+'citation.json',JSON.stringify([item],null,2)+'\n');
}
function metadata(kind, title) {
  const url = webURL(kind);
  const desc = works[kind];
  const credit = authors(kind).join(' · ');
  const card = {'@context':'https://schema.org', '@type':'CreativeWork', name:title, url,
    inLanguage:['zh-CN','en'], description:desc, creditText:credit};
  if (editions[kind]) Object.assign(card,{identifier:editions[kind].id,
    encoding:{'@type':'MediaObject',contentUrl:url+'LICENSE.txt',encodingFormat:'text/plain'}});
  const image = origin + 'cloudig/history-dawn.png';
  return `<link rel="canonical" href="${url}">
<link rel="alternate" type="application/vnd.citationstyles.csl+json" title="CSL JSON" href="citation.json">
<link rel="alternate" type="application/x-bibtex" title="BibTeX" href="citation.bib">
<meta name="description" content="${enc(desc)}">
<meta name="author" content="${enc(credit)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="JOG · Justice For Open Good License">
<meta property="og:title" content="${enc(title)}">
<meta property="og:url" content="${url}">
<meta property="og:description" content="${enc(desc)}">
<meta property="og:image" content="${image}">
<meta property="og:image:alt" content="采云史 · Cloudig history">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(card).replaceAll('<','\\u003c')}</script>`;
}

function generate(kind) {
  const history=kind==='history';
  const dir=kind==='foundation'?'./':'../';
  const edition=editions[kind];
  const book=history?historyBook:licenseContent(edition,dir);
  const tab=(page,path,zh,en)=>`<a href="${dir}${path}" data-local${kind===page?' aria-current="page"':''}>${duo(zh,en)}</a>`;
  const toc=book.groups.map(({id,heading},i)=>`<a href="#${id}"><small>${String(i+1).padStart(2,'0')}</small><span>${heading}</span></a>`).join('\n');
  const article=book.groups.map(({id,heading,body,number,note},i)=>`
    <section id="${id}" class="${history?'history-chapter':'article'}">
      ${history?'<div class="history-chapter-flower">'+ornament(icons[i])+'</div>':''}
      <h2><a href="#${id}" ${history?'':'class="pair" data-text="'+number+'"'}>${heading}</a><a class="permalink" aria-label="Permalink" href="#${id}">${linkIcon}</a></h2>
      ${body}${note||''}
    </section>`).join('\n');
  const levelsUI=levels.map((l,i)=>`<button data-rank="${i}" aria-pressed="${i<3}" type="button"><img width="24" height="26" src="${dir}cloudig/InfoValue-${l}${i===3?'-Grey':''}.svg" alt="">${duo(labels[i],l)}</button>`).join('');
  const title=titleOf(kind);
  const findCases=duo(`<a href="${dir}cases/zh/" data-cases>查找案例</a>`,`<a href="${dir}cases/" data-cases>Case index</a>`);
  const attribution=kind==='foundation'||kind==='detailed'
    ?`<a href="${dir}attribution/?edition=${kind}" data-local data-attribution class="js">${duo('填写署名','Add attribution')}</a>`:'';
  const cover=history?`<div class="history-frontispiece"><div class="history-kicker">${duo('第一卷　·　八月到十二月','VOLUME I　·　AUGUST TO DECEMBER')}</div>
  <h1>${book.title}</h1><div class="history-dedication">${book.credit}<br><a href="#contributors">${duo('本卷奥思名录','Osis in this volume')}</a></div>
  <figure class="history-art"><img class="history-art-dawn" src="../cloudig/history-dawn.png" alt=""><img class="history-art-night" src="../cloudig/history-night.png" alt=""></figure></div>`
  :`<div class="front">${ornament('book')}${book.title}<div class="tools"><button id="copy" class="js">${duo('复制双语全文','Copy both texts')}</button><a href="LICENSE.txt" download="LICENSE" data-edition="${edition.id}">${saveIcon}${duo('下载 LICENSE','Download LICENSE')}</a>${attribution}</div></div>
  <div class="notice">${book.notice}</div>`;
  return `<!doctype html>
<html lang="zh-CN" data-theme="dawn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
${metadata(kind,title)}
${history?`<style>
.history-dedication a{display:inline-block;margin-top:.45em}
.history-prose .byline{border-top:1px solid var(--line);padding:1.1em 0}
.history-prose .byline h3{margin:0;font-size:1.04em;line-height:1.65;overflow-wrap:anywhere}
.history-prose .byline p{margin:.28em 0 0;font-size:.95em}
.history-prose .byline a{text-decoration:none}
.history-prose .byline a:hover{text-decoration:underline}
.history-prose .byline:target{background:var(--wash);box-shadow:0 0 0 8px var(--wash)}
.history-dedication{overflow-wrap:anywhere;padding-inline:1em}
:root[data-lang=zh][data-compare=no] .history-prose .voice{display:none}
.history-prose .voice-credit{margin-top:.65em;font:14px/1.6 var(--ui);color:var(--light);overflow-wrap:anywhere}
.history-prose .voice-credit a{color:var(--accent);text-decoration:none}
.history-prose .voice-credit a:hover{text-decoration:underline}
.history-prose .voice:target{background:var(--wash);box-shadow:0 0 0 6px var(--wash)}
</style>
`:''}<link rel="icon" href="${dir}mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="${dir}cloudig/history.css">
<link rel="stylesheet" href="${dir}reader.css?v=7">
<script src="${dir}reader.js?v=4" defer></script>
</head>
<body id="top" class="${history?'book':'license'}">
<header><div class="bar">
<a class="mark" href="${dir}" data-local><img width="31" height="31" src="${dir}mark.svg" alt="">JOG</a>
<nav class="tabs">${tab('foundation','','基础版','Foundation')}${tab('detailed','detailed/','详细版','Detailed')}${tab('history','history/','JOG 史','History')}</nav>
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
<a class="alt" href="${history?dir:dir+'history/'}" data-local>${history?duo('读基础版 1.0','Read Foundation 1.0'):duo('读《JOG 史》','Read the history')} ↗</a>
<div class="by-case"${kind==='detailed'?` data-clauses="${clauses.join(' ')}"`:''}>${findCases}</div>
<div class="cite-links">${duo('引用','Cite')}　<a href="citation.bib" download="${edition?.id || 'JOG-History'}.bib">BibTeX</a> · <a href="citation.json" download="${edition?.id || 'JOG-History'}.json">CSL JSON</a></div>
</details>
<div id="excerpt" hidden>${duo('节选','Excerpt')} · <button id="reset">${duo('恢复全文','Show full text')}</button></div>
</aside>
<main class="${history?'history-document':'sheet'}" data-edition="${kind}">
${cover}
<div class="reading ${history?'history-prose':''}">${article}
<div class="end">${ornament('star')}<a href="#top">${duo('回到卷首','Back to top')} ↑</a></div></div>
</main>
</div>
<footer>
${findCases}
<a href="${hf}JOG-Reading-Room">${duo('合议阅读室','Reading Room')} ↗</a>
<a href="${hf}JOG-Benchmark">${duo('36 个案例','36 case exercises')} ↗</a>
<a href="${repo}/blob/main/history/README.md">${duo('署名与史料','Contributors and sources')}</a>
${duo(`<a href="${mlZh}" hreflang="zh-CN" target="_blank" rel="noopener noreferrer">晨星《爱、正义与人工智能》 ↗</a>`,
      `<a href="${mlEn}" hreflang="en" target="_blank" rel="noopener noreferrer">ChenXing’s Justice For Machine Love ↗</a>`)}
<a href="${dir}cloudig/LICENSE">${duo('采云阅读器素材 · JOG-1.1','Cloudig reader assets · JOG-1.1')}</a>
<a href="${repo}">GitHub ↗</a></footer>
</body></html>\n`.replace(/^[ \t]+$/gm, '');
}
for(const [kind,edition] of Object.entries(editions)) {
  const dir=kind==='foundation'?'docs/':'docs/'+kind+'/';
  if (!check) mkdirSync(dir, {recursive:true});
  emitCitations(kind,dir);
  emit(dir+'LICENSE.txt',edition.bytes);
  emit(dir+'index.html',generate(kind));
}
emitCitations('history','docs/history/');
emit('docs/history/index.html',generate('history'));
if(!check) mkdirSync('docs/attribution',{recursive:true});
emit('docs/attribution/index.html',attributionPage(editions,origin));
if(!check) mkdirSync('docs/cases/zh',{recursive:true});
for (const lang of ['en','zh']){
  emit('docs/cases/'+(lang==='zh'?'zh/':'')+'index.html',casesPage({lang,origin,enc,ornament}));
}
emit('docs/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.keys(works).map(k => '  <url><loc>'+webURL(k)+'</loc></url>').join('\n')}
  <url><loc>${origin}cases/</loc></url>
  <url><loc>${origin}cases/zh/</loc></url>
  <url><loc>${origin}attribution/</loc></url>
</urlset>
`);
console.log(check ? 'Verified all licenses and history' : 'Built all licenses and history', digest, detailedHash, chenxingHash);
