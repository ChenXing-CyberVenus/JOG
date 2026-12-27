import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {shareTags} from '../share.mjs';

const fields=[
  ['署名权所有 ', '[年份]', '[创作者；参与创作的 AI 一并列名]'],
  ['Right of Attribution Reserved · ', '[Year]', '[Creators, including any AI who took part in creating the Work]']
];
const hash=(value,encoding)=>createHash('sha256').update(value).digest(encoding);
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n');

// Only the two attribution lines have editable slots. Count bytes in the
// already verified masters so punctuation and line endings survive export.
function template({id,bytes}){
  const slots=[];
  let end=0;
  for(const [prefix,year,names] of fields){
    const line='\n'+prefix+year+' '+names+'\n';
    const start=bytes.indexOf(line);
    assert(start>=end && start===bytes.lastIndexOf(line),id+' attribution line');
    for(const token of [year,names]){
      const at=bytes.indexOf(token);
      end=at+Buffer.byteLength(token);
      assert(at>start && end<start+Buffer.byteLength(line) && bytes.lastIndexOf(token)===at,id+' '+token);
      slots.push([at,end]);
    }
  }
  return {id,slots,original:bytes.toString('base64'),hash:hash(bytes,'hex')};
}

export function attributionPage(editions,origin){
  const data={Foundation:template(editions.foundation),Detailed:template(editions.detailed)};
  const js=`'use strict';\nconst db=${JSON.stringify(data)};\nconst fields=${JSON.stringify(fields)};\n`+read('editor.js');
  const css=read('paper.css');
  const mark=read('../../docs/mark.svg').trim();
  const description='为 JOG 基础版或详细版填写中英文署名，下载完整 LICENSE。Add bilingual attribution to JOG Foundation or Detailed and download the full license.';
  const url=origin+'attribution/';
  const parts={CSS:css,JS:js,CSS_HASH:hash(css,'base64'),JS_HASH:hash(js,'base64'),
    MARK:mark,ICON:Buffer.from(mark).toString('base64'),URL:url,DESCRIPTION:description,
    SHARE:shareTags({key:'attribution',origin,url,title:'JOG · 双语署名工具 | Bilingual Attribution',description})};
  return read('template.html.in').replace(/@@([A-Z_]+)@@/g,(_,key)=>{
    assert(Object.hasOwn(parts,key),key);
    return parts[key];
  });
}
