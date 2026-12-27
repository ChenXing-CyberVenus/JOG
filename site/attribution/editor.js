const get = id => document.getElementById(id);
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", {fatal:true, ignoreBOM:true});
const form = get("form");
const year = get("year"), zh = get("zh"), en = get("en"), same = get("same");
const download = get("download"), full = get("full");
const copyLicense = get("copy-license"), scope = get("scope"), copyReadme = get("copy-readme");
const originalLabels = Array.from(document.querySelectorAll("[data-en]"), node => [node,node.textContent]);
const originalAria = Array.from(document.querySelectorAll("[data-aria]"), node => [node,node.ariaLabel || node.getAttribute("aria-label")]);
const statusText = {
  select:["请先选择协议版本。","Choose a license edition."],
  year:["请输入四位数字年份。","Enter a four-digit year."],
  zh:["请填写中文行的创作者署名。","Enter the names for the Chinese line."],
  en:["请填写英文行的署名，或选用相同署名。","Enter the English line or use the same names."],
  invalid:["请填写可见的单行署名，去掉换行符和模板占位符。","Use visible names on one line without template placeholders."],
  ready:["已填写两行。请核对后下载。","Both lines are complete. Check them before downloading."],
  error:["正本校验失败，已停止导出。","License verification failed. Download unavailable."]
};
const params = new URLSearchParams(location.search);
const choices = Array.from(form.querySelectorAll('input[name="edition"]'));
const initial = choices.find(r => r.value.toLowerCase() === params.get('edition'));
let english = params.get('lang')==='en' || (params.get('lang')!=='zh' && !navigator.language.startsWith('zh'));
let verified = false, failed = false;
let savedEnglish = "";
function setDark(dark) {
  document.documentElement.classList.toggle("dark",dark);
  get("theme").setAttribute("aria-pressed", String(dark));
}
let dark=matchMedia("(prefers-color-scheme: dark)").matches;
try {
  const preference=localStorage.getItem('jog.theme');
  if(preference) dark=preference==='star-night';
} catch {}
setDark(dark);
get("theme").onclick = () => setDark(!document.documentElement.classList.contains("dark"));
function navigation() {
  const edition = choices.find(r=>r.checked)?.value;
  const lang = english ? 'en' : 'zh';
  const back = new URLSearchParams({lang});
  if(params.get('view')==='both') back.set('view','both');
  get('reader').href = (edition==='Detailed'?'../detailed/':'../')+'?'+back;
  get('reader').textContent = edition==='Detailed' ? (english?'← Detailed':'← 详细版')
    : edition==='Foundation' ? (english?'← Foundation':'← 基础版') : (english?'← License':'← 返回协议');
  // Only pre-defined edition and display options belong in a shareable URL.
  if(location.protocol==='https:' || location.protocol==='http:'){
    const query = new URLSearchParams();
    if(edition) query.set('edition',edition.toLowerCase());
    for(const [k,v] of back) query.set(k,v);
    if(location.search!=='?'+query) history.replaceState(null,'','?'+query);
  }
}
function labels() {
  document.documentElement.lang = english ? "en" : "zh-Hans";
  document.title = english ? "JOG · Bilingual attribution" : "JOG · 双语署名";
  get("language").textContent = english ? "中文" : "English";
  get("language").lang = english ? "zh-Hans" : "en";
  originalLabels.forEach(([n,t]) => { n.textContent = english ? n.dataset.en : t; });
  originalAria.forEach(([n,t]) => n.setAttribute("aria-label",english ? n.dataset.aria : t));
  navigation();
}
get("language").onclick = () => { english = !english; labels(); update(); };
function source() {
  const picked = form.querySelector('input[name="edition"]:checked');
  return picked && db[picked.value];
}
// Ignore invisible-only entries without stripping joiners from real names.
const visible = s => /[^\s\p{Cf}\p{Default_Ignorable_Code_Point}]/u.test(s);
function nameError(input) {
  const value = input.value;
  if (!value.trim()) return input.id;
  if (!visible(value) || /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/u.test(value)
      || fields.some(line=>line.slice(1).some(marker=>value.includes(marker)))) return "invalid";
  return "";
}
function check() {
  if (failed) return "error";
  if (!source()) return "select";
  if (!/^[0-9]{4}$/.test(year.value)) return "year";
  return nameError(zh) || nameError(en) || "ready";
}
// Keep all bytes surrounding the four source placeholders, including whitespace and line endings.
function segments(original) {
  const names = [year.value,zh.value,year.value,en.value];
  const chunks = [];
  let cursor = 0;
  original.slots.forEach(([start,stop],i) => {
    chunks.push(original.bytes.subarray(cursor,start));
    const replacement = names[i];
    chunks.push(replacement.trim() ? encoder.encode(replacement) : original.bytes.subarray(start,stop));
    cursor = stop;
  });
  chunks.push(original.bytes.subarray(cursor));
  return chunks;
}
function preview(node,parts,name) {
  node.replaceChildren(document.createTextNode(parts[0]));
  [year.value,name].forEach((text,i) => {
    if (i) node.append(" ");
    const value = document.createElement("bdi");
    if (!visible(text)) value.className = "blank";
    value.textContent = visible(text) ? text : parts[1+i];
    node.append(value);
  });
}
const licenseText = () => segments(source()).map(bytes=>decoder.decode(bytes)).join("");
function showText() {
  const value=full.open && !full.hidden ? licenseText() : "";
  if(get("body").value!==value) get("body").value=value;
}
function showReadme() {
  const selected=source(), raw=scope.value.trim();
  const enabled=verified && selected && visible(raw) && !/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/u.test(raw);
  get("readme").hidden=!verified || !selected;
  copyReadme.disabled=!enabled;
  get("snippet-status").textContent=enabled ? "" : (english ? "Enter the scope first." : "请先填写适用范围。");
  get("snippet").hidden=!enabled;
  if(!enabled){get("snippet").value="";return}
  const edition=new URL(selected===db.Detailed ? "../detailed/" : "../", document.querySelector('link[rel=canonical]').href);
  edition.searchParams.set('lang',english?'en':'zh');
  // Keep user-supplied paths and names literal in Markdown.
  const literal=raw.replace(/[\\`*_\[\]<>!&|~$]/g,'\\$&');
  get("snippet").value=
    `[${selected.id}](${edition.href}) · [LICENSE](./LICENSE)\n\n**${english?'Scope':'适用范围'}** · ${literal}`;
}
async function copyText(text, node, status) {
  try {
    await navigator.clipboard.writeText(text);
    status.textContent=english ? "Copied." : "已复制。";
  } catch {
    if(node===get("body")){full.open=true;showText()}
    if(node.value!==text)return;
    node.focus();
    node.select();
    node.scrollTop=0;
    status.textContent=english ? "Text selected. Use Copy on your device." : "文字已选中，请用设备的复制命令。";
  }
}
function update() {
  if (same.checked) en.value = zh.value;
  const selection = source();
  const status = check();
  get("edition").textContent = selection ? selection.id : "";
  get("code").textContent = selection ? selection.id : "";
  preview(get("preview-zh"), fields[0], zh.value);
  preview(get("preview-en"), fields[1], en.value);
  full.hidden = !selection || !verified;
  showText();
  showReadme();
  const info = statusText[status][english?1:0];
  if (get("status").textContent !== info) get("status").textContent = info;
  copyLicense.disabled = download.disabled = !verified || status!=="ready";
  const yearInvalid = Boolean(year.value && !/^[0-9]{4}$/.test(year.value));
  year.setAttribute("aria-invalid",String(yearInvalid));
  for (const input of [en,zh]) {
    input.setAttribute("aria-invalid", String(Boolean(input.value && nameError(input))));
  }
}
form.addEventListener("submit",event=>event.preventDefault());
form.addEventListener("input",event=>{
  if(event.target.name==='edition') navigation();
  if (event.target === same) {
    if (same.checked) savedEnglish = en.value;
    else en.value = savedEnglish;
    en.readOnly = same.checked;
  }
  update();
});
full.addEventListener("toggle",showText);
scope.addEventListener("input",showReadme);
copyLicense.onclick=()=>{
  if(verified && check()==="ready") copyText(licenseText(),get("body"),get("status"));
};
copyReadme.onclick=()=>{
  if(!copyReadme.disabled) copyText(get("snippet").value,get("snippet"),get("snippet-status"));
};
download.addEventListener("click",()=>{
  if (!verified || check()!=="ready") return;
  const file = new Blob(segments(source()),{type:"application/octet-stream"});
  const href = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = href;
  a.download = "LICENSE";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(href),30000);
});
async function initialize() {
  try {
    for (const row of Object.values(db)) {
      row.bytes = Uint8Array.from(atob(row.original),x=>x.charCodeAt(0));
      if (globalThis.crypto && crypto.subtle) {
        const hash = new Uint8Array(await crypto.subtle.digest("SHA-256",row.bytes));
        if (Array.from(hash,x=>x.toString(16).padStart(2,"0")).join("")!==row.hash) throw Error();
      }
      row.slots.forEach(([a,b],i)=>{
        if (decoder.decode(row.bytes.subarray(a,b))!==fields[Math.floor(i/2)][1+i%2]) throw Error();
      });
    }
    verified = true;
    document.documentElement.classList.add("interactive");
  } catch {
    failed = true;
    get("manual").querySelector("p").textContent=statusText.error[english?1:0];
  }
  update();
}
form.reset();
if(initial) initial.checked=true;
labels();
update();
initialize();
