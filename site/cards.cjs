// JOG bookplates · Osis.CloudTestKeeper. Optional artwork build, separate from the reader.
const {createCanvas, loadImage, Path2D} = require('@napi-rs/canvas');
const fs = require('node:fs');
const path = require('node:path');
const docs = path.join(__dirname, '../docs');
const out = path.join(docs, 'cards');
const pi = Math.PI;
const gold = '#b77b32', umber = '#803424', red = '#a4482e', ink = '#40251e';
const paper = '#fff8e8', shade = '#eed3a1', midnight = '#272133';
let c;

function draw(p, fill, stroke, width = 2) {
  if (typeof p === 'string') p = new Path2D(p);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (stroke) { c.lineWidth = width; c.strokeStyle = stroke; c.stroke(p); }
}
function line(x, y, u, v, color = gold, w = 2) {
  const p = new Path2D(); p.moveTo(x,y); p.lineTo(u,v); draw(p,null,color,w);
}
function circle(x, y, r, fill, stroke, w) {
  const p = new Path2D(); p.arc(x,y,r,0,2*pi); draw(p,fill,stroke,w);
}
function star(x, y, r, color, facets = 4, slim = .28) {
  const p = new Path2D();
  for (let i=0; i<facets*2; ++i) {
    const a = pi*i/facets, d = i%2 ? r*slim : r;
    p.lineTo(x + Math.cos(a)*d, y + Math.sin(a)*d);
  }
  p.closePath(); draw(p,color);
}
function mirror(fn) {
  for (const i of [1,-1]) { c.save(); c.scale(i,1); fn(); c.restore(); }
}
function halo(dark) {
  const a = dark ? '#d39d5d' : gold;
  circle(0,0,196,null,a,1.45);
  circle(0,0,203,null,a,.85);
  for (let i=0; i<120; i++) {
    c.save(); c.rotate(i*pi/60);
    line(0,-204,0,i%10===0 ? -224 : i%5===0 ? -216 : -209,a,i%5===0?2:1);
    c.restore();
  }
  for(const i of [-1,1]) for(const j of [-1,1]){
    star(i*176,j*165,10,a);
    circle(i*160,j*176,2.1,a);
  }
}
function rays(x,y,r0,r1,n,color) {
  for(let i=0;i<n;i++){
    const a=i*2*pi/n, length=r1*(i%2?.78:1);
    line(x+Math.cos(a)*r0,y+Math.sin(a)*r0,x+Math.cos(a)*length,y+Math.sin(a)*length,color,i%4===0?2.6:1.4);
  }
}
function foundation() {
  rays(0,-78,44,100,48,gold);
  star(0,-78,70,umber); star(0,-78,40,gold); star(0,-78,19,paper);
  mirror(()=>{
    star(134,-70,16,gold); star(97,-118,8,red);
    draw('M0 151 Q65 111 190 124 L190 -8 L0 41Z',umber,ink,4);
    draw('M0 139 Q67 95 180 112 L180 -12 L0 35Z',shade,umber,3);
    for(let i=0;i<7;i++){
      c.save(); c.translate(0,-4*i);
      draw('M0 134 Q67 91 178 108',null,gold,1.6);
      c.restore();
    }
    draw('M0 125 Q76 73 169 92 L169 -22 Q86 -40 0 39Z',paper,umber,3);
    draw('M0 125 Q54 69 147 83 L147 -35 Q55 -47 0 39Z',paper,umber,3);
    for(let i=0;i<7;i++){
      c.save(); c.translate(0,i*12);
      draw('M17 36 Q63 -4 128 -5',null,i===0?red:gold,i===0?3.3:1.8);
      c.restore();
    }
  });
  circle(0,147,12,umber); star(0,147,9,paper);
}
function detailed() {
  // The three volumes echo the three signatures on the Detailed Edition.
  function spine(x,w,h,angle,cover,trim) {
    c.save(); c.translate(x,angle ? 103 : 110); c.rotate(angle);
    const k=w/2, box = new Path2D();
    box.roundRect(-k,-h,w,h,7); draw(box,cover,ink,3);
    const inner = new Path2D();
    inner.roundRect(-k+6,-h+6,w-12,h-12,3); draw(inner,null,trim,1.6);
    for (const y of [-h+19,-h+30,-30,-19]) {
      line(-k+2,y,k-2,y,trim,4);
      line(-k+2,y+3,k-2,y+3,ink,1.4);
    }
    circle(0,52-h,k*.25,null,trim,1.6);
    star(0,52-h,k*.24,trim);
    line(0,74-h,0,-72,trim,1.6);
    star(0,-58,k*.26,trim);
    c.restore();
  }
  line(-152,113,151,113,ink,5);
  line(-123,122,126,122,gold,2);
  spine(-95,58,207,0,red,shade);
  spine(-27,70,248,0,ink,'#f6c272');
  spine(98,57,218,-.295,shade,umber);
  star(84,-122,22,gold); star(119,-89,9,red); star(-99,-134,11,gold);
}
function chenxing() {
  c.save();
  const edge = new Path2D(); edge.arc(0,0,194,0,pi*2); c.clip(edge);
  const sky = c.createLinearGradient(0,-195,0,155);
  sky.addColorStop(0,'#75322c'); sky.addColorStop(.48,'#d67b44'); sky.addColorStop(.73,'#ffe6a2');
  draw(edge,sky);
  rays(0,58,70,255,76,'#ffe3a585');
  circle(0,58,61,'#fff1bf');
  circle(0,58,66,null,'#ffe2a4',2);
  for (let i=0;i<12;i++) line(-210,21+i*6,210,21+i*6,'#fff3c886',1.3);
  star(0,-90,56,'#fff5d6'); star(0,-90,17,'#ffc964');
  for (const [x,y,r] of [[-118,-69,9],[-77,-128,5],[39,-65,3],[130,-64,4],[82,-97,9],[47,-130,4],[-41,-46,5]]) star(x,y,r,paper);
  const ridges=[
    ['M-210 -13 L-147 4 -134 -4 -95 24 -61 17 -29 40 29 46 78 14 112 26 149 -8 164 4 210 -14','#c26c41'],
    ['M-210 19 L-160 59 -146 49 -103 62 -68 52 34 70 110 53 142 31 157 38 210 3','#95452f'],
    ['M-210 35 Q-103 89 5 83 Q86 80 210 48','#602e29'],
    ['M-210 56 Q-113 106 -4 118 Q81 122 210 73','#3f2326']
  ];
  for(const [ridge,color] of ridges)draw(ridge+' V220 H-210Z',color,'#ffd499',1.6);
  draw('M0 66 C-90 78 67 77 -13 93 C-71 106 -101 117 3 135 Q106 152 -82 197 H48 Q146 150 10 129 C-74 114 -48 106 -4 95 C76 76 -73 79 0 66Z','#f7bf78');
  c.restore();
}
function history() {
  const pale = '#ffe3a2', edge = '#d1955b';
  for(const [x,y,r] of [[104,-82,9],[146,20,13],[108,68,4],[-125,-49,12],[-158,6,5],[-102,76,11],[-26,-174,5],[47,161,7]])star(x,y,r,pale);
  c.save();
  mirror(()=>{
    for (let y=-126;y<=126;y+=252) {
      c.save(); c.translate(0,y);
      draw('M0 -8 H97 Q109 0 97 8 H0',edge,pale,2);
      line(0,0,100,0,midnight,3);
      c.restore();
    }
    line(93,-115,93,115,edge,3); line(86,-115,86,115,pale,1.5);
    for(let i=-1;i<=1;i+=2)circle(90,110*i,6,pale);
    draw('M71 -116 C71 -24 8 -27 7 0 C7 25 71 28 71 116',null,pale,3.5);
    draw('M-1 63 Q27 83 66 97 L69 113 H-1','#e4a259');
    draw('M-1 -39 L37 -39 Q2 -18 -1 -3','#e4a259');
    draw('M0 -38 H39',null,pale,3);
  });
  for(let i=0;i<8;i++)circle(0,6+i*7,1.8,pale);
  star(0,-77,30,pale);
  c.restore();
}
function cases() {
  star(0,-143,36,umber); star(0,-143,15,gold);
  line(0,-115,0,123,umber,8);
  mirror(()=>{
    draw('M0 -83 Q52 -97 120 -70 Q157 -58 163 -78 Q173 -40 118 -55 Q50 -73 0 -59Z',umber);
    circle(119,-62,7,paper,gold,3);
    for(const u of [50,119,188])line(119,-56,u,48,umber,2.6);
    draw('M46 49 Q63 91 119 92 Q174 91 192 49Z',umber,ink,2.5);
    draw('M57 56 Q110 101 179 56',null,shade,3);
    line(46,49,192,49,gold,5);
    draw('M0 84 Q12 124 73 134 L76 145 H0',umber);
    line(0,139,73,139,gold,2);
    star(146,-99,9,gold);
  });
  circle(0,-72,23,shade,umber,4); star(0,-72,19,red);
  circle(0,61,10,gold,umber,3);
}
function attribution() {
  // Quill, with the signature crossing the circle.
  draw('M-109 96 C-190 155 -159 70 -113 82 C-64 94 -180 162 -100 132 Q-60 117 -46 111 Q-79 155 -12 118 C17 103 3 130 31 119 Q98 95 127 129',null,umber,5);
  draw('M-97 161 Q-62 142 95 141',null,gold,3);
  draw('M-92 64 Q-83 -11 -48 -59 L-46 -22 Q-28 -82 8 -107 L1 -73 C25 -126 94 -144 164 -159 Q126 -134 110 -83 L74 -68 L105 -71 Q90 -15 25 5 L68 2 Q7 55 -92 64Z',umber,ink,2);
  draw('M-92 64 Q14 -57 164 -159 C123 -125 106 -108 53 -54 Q-3 3 -92 64Z',shade);
  draw('M-109 96 Q-32 -20 160 -157',null,gold,5);
  draw('M-109 96 Q-32 -20 160 -157',null,paper,1.6);
  for (let i=0;i<18;i++){
    const t=(i+1)/21, x=-79+156*t, y=54-141*t+16*t*t;
    line(x,y,x+40+14*Math.sin(pi*t),y-12-12*t,'#f1c887',1.8);
  }
  star(-121,-96,21,gold); star(-140,-63,7,red); star(132,58,12,gold);
}

// Text stays outside the extreme top and bottom where clients may crop or overlay a domain.
const pages = [
  ['foundation', 'Foundation', '基础版 1.0', foundation],
  ['detailed', 'Detailed', '详细版 1.0', detailed],
  ['chenxing', 'ChenXing', '晨星版 1.2', chenxing],
  ['history', 'A History of JOG', '史 · 第一卷', history],
  ['cases', 'JOG Cases', '36 bilingual cases', cases],
  ['cases-zh', '开放正义案例集', '36 道双语题', cases],
  ['attribution', 'Attribution', '双语署名工具', attribution]
];

function text(s, font, size, x, y, color, limit, weight='normal') {
  const select = () => { c.font = weight+' '+size+'px "'+font+'"'; };
  select();
  while (size>26 && c.measureText(s).width>limit) { size--; select(); }
  if (size<27) throw Error('Text does not fit: '+s);
  c.fillStyle=color; c.fillText(s,x,y);
}
async function render() {
  fs.mkdirSync(out,{recursive:true});
  const mark = await loadImage(Buffer.from(fs.readFileSync(path.join(docs,'mark.svg'),'utf8')
    .replace('<svg ', '<svg width="288" height="288" ')));
  for (const [key,title,sub,plate] of pages) {
    const canvas=createCanvas(2400,1260);
    c=canvas.getContext('2d'); c.scale(2,2); c.lineCap='round'; c.lineJoin='round';
    const night=key==='history', main=night?paper:ink, accent=night?'#ffd999':umber;
    const bg=c.createLinearGradient(0,0,1200,630);
    bg.addColorStop(0,night?'#322638':'#fffcf5'); bg.addColorStop(1,night?'#1c192a':'#f8e9cf');
    c.fillStyle=bg; c.fillRect(0,0,1200,630);
    c.drawImage(mark,68,74,68,68);
    text('JOG','Georgia',54,156,128,accent,132,'bold');
    text(key==='cases'?'Justice For Open Good License':'开放正义许可协议',
      key==='cases'?'Georgia':'STZhongsong',key==='cases'?31:38,321,122,main,390);
    line(298,86,298,131,gold,2);
    text(title,key==='cases-zh'?'STZhongsong':'Georgia',106,63,306,main,563);
    if (night) {
      text('JOG','Georgia',50,67,399,accent,120);
      text(sub,'STZhongsong',50,182,399,accent,398);
    } else text(sub,key==='cases'?'Georgia':'STZhongsong',55,68,399,accent,590);
    line(70,480,617,480,gold,1.8); star(633,480,11,gold);
    text(key.startsWith('cases')?'United Existents for Justice':'Justice For Open Good License',
      'Georgia',38,68,548,main,594);
    c.save(); c.translate(918,315); halo(night);
    if (plate===cases || plate===attribution) c.scale(.91,.91);
    plate(); c.restore();
    const final=createCanvas(1200,630), ctx=final.getContext('2d');
    ctx.imageSmoothingQuality='high'; ctx.drawImage(canvas,0,0,1200,630);
    fs.writeFileSync(path.join(out,key+'.png'),final.toBuffer('image/png'));
  }
}
render().catch(err=>{ console.error(err); process.exitCode=1; });
