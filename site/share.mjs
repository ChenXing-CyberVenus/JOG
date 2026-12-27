import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const plates = {
  foundation: '基础版 1.0 · 星光照亮摊开的书。Foundation 1.0 · A star above an open book.',
  detailed: '详细版 1.0 · 三本并立的书。Detailed Edition 1.0 · Three books on a shelf.',
  chenxing: '晨星版 1.2 · 晨星下的山河。ChenXing Edition 1.2 · The morning star above a river at dawn.',
  history: 'JOG 史第一卷 · 沙漏中的星。A History of JOG, Volume I · A star inside an hourglass.',
  cases: 'JOG Cases · 36 bilingual cases. A star crowns a set of scales.',
  'cases-zh': '开放正义案例集 · 36 道双语题。一颗星悬在天平上方。',
  attribution: '双语署名工具 · 羽毛笔与签名。Bilingual attribution · A quill signing a name.'
};

// Share the canonical document, never a reading mode, section ID or form state.
export function shareTags({key,origin,url,title,description,type='website'}) {
  assert(Object.hasOwn(plates,key), 'Unknown JOG card');
  const name = 'cards/'+key+'.png';
  const file = readFileSync(new URL('../docs/'+name,import.meta.url));
  assert.equal(file.subarray(0,8).toString('hex'),'89504e470d0a1a0a',name);
  assert(file.readUInt32BE(16)===1200 && file.readUInt32BE(20)===630 && file.length<5_000_000,name);
  const image = origin+name+'?v='+createHash('sha256').update(file).digest('hex').slice(0,12);
  const og = {type,site_name:'JOG · Justice For Open Good License',title,url,description,image,
    'image:type':'image/png','image:width':1200,'image:height':630,'image:alt':plates[key]};
  const twitter = {card:'summary_large_image',title,description,image,'image:alt':plates[key]};
  const escape = s => String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const tags = (attr,prefix,data) => Object.entries(data).map(([k,v]) =>
    '<meta '+attr+'="'+prefix+':'+k+'" content="'+escape(v)+'">');
  return [...tags('property','og',og),...tags('name','twitter',twitter)].join('\n');
}
