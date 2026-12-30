/* QR Code Model 2, version 5, ECC M, byte mode. No remote service. */
(function(root){
'use strict';
function matrix(value){
 const bytes=Array.from(new TextEncoder().encode(value)); if(bytes.length>84)throw Error('Lien trop long pour ce format de QR code.');
 const bits=[];const append=(n,len)=>{for(let i=len-1;i>=0;i--)bits.push(n>>>i&1)};
 append(4,4);append(bytes.length,8);bytes.forEach(b=>append(b,8));append(0,Math.min(4,688-bits.length));while(bits.length%8)bits.push(0);
 const words=[];for(let i=0;i<bits.length;i+=8)words.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));while(words.length<86)words.push(words.length===86?0:((words.length-(bits.length/8))%2===0?236:17));
 const mul=(x,y)=>{let z=0;while(y){if(y&1)z^=x;y>>>=1;x<<=1;if(x&256)x^=285;}return z};let gen=[1],a=1;
 for(let j=0;j<24;j++){const next=Array(gen.length+1).fill(0);gen.forEach((g,i)=>{next[i]^=g;next[i+1]^=mul(g,a)});gen=next;a=mul(a,2)}
 const blocks=[words.slice(0,43),words.slice(43)];const ecc=blocks.map(b=>{let r=b.concat(Array(24).fill(0));for(let i=0;i<43;i++){let f=r[i];for(let j=0;j<gen.length;j++)r[i+j]^=mul(gen[j],f)}return r.slice(43)});
 const data=[];for(let i=0;i<43;i++)blocks.forEach(b=>data.push(b[i]));for(let i=0;i<24;i++)ecc.forEach(b=>data.push(b[i]));
 const n=37;let m=Array.from({length:n},()=>Array(n).fill(null));const put=(r,c,v)=>{if(r>=0&&c>=0&&r<n&&c<n)m[r][c]=v?1:0};
 for(const [r,c] of [[0,0],[0,n-7],[n-7,0]])for(let y=-1;y<=7;y++)for(let x=-1;x<=7;x++)put(r+y,c+x,y>=0&&y<7&&x>=0&&x<7&&(y===0||y===6||x===0||x===6||(x>=2&&x<=4&&y>=2&&y<=4)));
 for(let i=8;i<n-8;i++){if(m[6][i]===null)put(6,i,i%2===0);if(m[i][6]===null)put(i,6,i%2===0)}
 for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)put(30+y,30+x,Math.max(Math.abs(x),Math.abs(y))!==1);
 // M, mask 0: BCH format bits 0x5412.
 const fmt=0x5412;for(let i=0;i<15;i++){const b=fmt>>i&1;put(i<6?i:i<8?i+1:n-15+i,8,b);put(8,i<8?n-i-1:i===8?7:14-i,b)}put(n-8,8,1);
 let row=n-1,up=true,k=0;for(let c=n-1;c>0;c-=2){if(c===6)c--;for(;;){for(let j=0;j<2;j++){const col=c-j;if(m[row][col]===null){const b=k<data.length*8?(data[k>>3]>>>(7-k%8))&1:0;k++;put(row,col,b^((row+col)%2===0?1:0))}}if(up?row===0:row===n-1){up=!up;break}row+=up?-1:1}}
 return m;
}
function path(value){return matrix(value).map((r,y)=>r.map((v,x)=>v?'M'+(x+4)+' '+(y+4)+'h1v1h-1z':'').join('')).join('')}
root.GBA_QR={matrix,path};
})(typeof window==='undefined'?globalThis:window);
/* Atelier d'impression Nintendo Retro Museum. Les dimensions sont en millimètres. */
(()=>{'use strict';
const q=new URLSearchParams(location.search),route=q.has('etiquettes');
const $=s=>document.querySelector(s), E=esc, C='#30234f',lineColor='#29242e';
const style=document.createElement('style');style.textContent=`.ql-layout{display:grid;grid-template-columns:minmax(245px,320px) minmax(0,1fr);gap:22px;align-items:start}.ql-controls{display:grid;gap:12px}.ql-controls [hidden]{display:none!important}.ql-controls h2{margin:0}.ql-controls label{display:grid;gap:4px}.ql-controls input,.ql-controls select{width:100%;min-width:0}.ql-controls .ql-check{display:flex;align-items:center;gap:8px}.ql-controls .ql-check input{width:auto}.ql-dim{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.ql-list{max-height:300px;overflow:auto;display:grid;gap:6px;border:1px solid #d5cdec;border-radius:8px;padding:8px}.ql-list label{display:flex;align-items:center;gap:8px;font-size:13px}.ql-list input{width:auto;flex:none}.ql-controls .actions{gap:7px;flex-wrap:wrap}.ql-print-area{background:#e8e4ef;border-radius:14px;padding:17px;display:grid;gap:20px;justify-items:center;min-width:0}.ql-sheet{background:white;box-shadow:0 6px 24px #251b3825;width:min(100%,194mm);aspect-ratio:194/281;box-sizing:border-box;overflow:hidden}.ql-sheet svg{display:block;width:100%;height:auto}.ql-header h1{margin-bottom:8px}.ql-header{margin-bottom:22px}.ql-mini{font-size:.84rem;color:var(--muted,#5d526a)}.ql-print-buttons{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.ql-tips-toggle{border-radius:999px!important}.ql-tips-toggle[aria-expanded=true]{background:#e8e0fa;color:#412d70;border-color:#a28bda}.ql-tips[hidden]{display:none!important}.ql-tips{margin:0 0 22px;padding:22px;border:1px solid #d5cdec;border-radius:16px;background:#fff}.ql-tips h2{margin-bottom:14px}.ql-tip-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin:12px 0 18px}.ql-tip-card{background:#f5f2fb;border-radius:10px;padding:13px;border:1px solid #e3dcf1}.ql-tip-card h3{margin:0 0 5px;color:#422e68;font-size:1rem}.ql-tip-card p{margin:0;line-height:1.55}.ql-tips ol{padding-left:22px;line-height:1.7}.ql-tips .ql-mini{margin-top:12px}.ql-error{color:#a12739}.ql-source a{word-break:break-word}@media(max-width:800px){.ql-layout{grid-template-columns:1fr}.ql-print-area{padding:10px}}@page{size:A4 portrait;margin:8mm}@media print{body:has(#ql-root)>*:not(#app){display:none!important}body:has(#ql-root){background:#fff!important;margin:0!important;padding:0!important}body:has(#ql-root) header,body:has(#ql-root) footer,body:has(#ql-root) #app>*:not(#ql-root),body:has(#ql-root) #ql-root>*:not(.ql-layout),body:has(#ql-root) .ql-layout>*:not(#ql-output),body:has(#ql-root) #ql-output>*:not(.ql-sheet),body:has(#ql-root) .ql-sheet-label{display:none!important}body:has(#ql-root) #app,body:has(#ql-root) #ql-root,body:has(#ql-root) .ql-layout,body:has(#ql-root) #ql-output{display:block!important;max-width:none!important;width:194mm!important;padding:0!important;margin:0!important;background:white!important;border:0!important}body:has(#ql-root) .ql-sheet{width:194mm!important;height:280.5mm!important;margin:0!important;padding:0!important;box-shadow:none!important;overflow:hidden!important;break-inside:avoid;break-after:page;page-break-after:always;print-color-adjust:exact;-webkit-print-color-adjust:exact}body:has(#ql-root) .ql-sheet:last-child{break-after:auto;page-break-after:auto}body:has(#ql-root) .ql-sheet svg{width:194mm!important;height:280.5mm!important}}`;
document.head.appendChild(style);
const nav=$('header .nav-link:last-child');if(nav&&!$('#ql-nav'))nav.insertAdjacentHTML('beforebegin','<a class="nav-link" id="ql-nav" href="?etiquettes=1" '+(route?'aria-current="page"':'')+'>Étiquettes</a>');
const entry=c=>'?etiquettes=1&selection='+encodeURIComponent(c.id);
if(!route){const detail=()=>{const p=new URLSearchParams(location.search),g=allGames.find(g=>g.id===p.get('jeu')),c=GBA_BY_ID.get(p.get('titre')||p.get('musee')||(g&&euMatches(g)));if(!c||$('#ql-entry'))return;const h=app.querySelector('h1');if(h)h.insertAdjacentHTML('afterend','<p id="ql-entry"><a class="button" href="'+entry(c)+'">Imprimer une étiquette / jaquette</a></p>')};detail();new MutationObserver(detail).observe(app,{childList:true});return}
if(typeof gbaGameplayCleanup==='function')gbaGameplayCleanup();
const catalogue=GBA_CATALOGUE.slice().sort((a,b)=>a.title.localeCompare(b.title,'fr'));
const initial=GBA_BY_ID.get(q.get('selection'));let selected=new Set(initial?[initial.id]:[]),mode='label',onlyOwned=!initial&&!window.GBA_GUEST,search='',W=60,H=35,D=10,withImage=true,withQR=true,region='auto',previewCount=0;
const owned=c=>!!euOwned(c),zone=c=>{if(region!=='auto')return c.regions.includes(region)?region:'';const z=[...new Set(euOwnedList(c).map(gbaPersonalZone).filter(Boolean))];return z.length===1&&c.regions.includes(z[0])?z[0]:''},zones=c=>zone(c)?GBA_ZONE_SHORT[zone(c)]:gbaZones(c).map(z=>GBA_ZONE_SHORT[z]).join(' / '),title=c=>c.localTitles?.[zone(c)]||c.title,link=c=>{const base=new URL('./?titre='+encodeURIComponent(c.id),location.href).href;const regional=base+(zone(c)?'&zone='+zone(c):'');return regional.length<=84?regional:base};
const r=(x,y,w,h,fill='none',stroke='none',sw=.22,rx=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const txt=(x,y,t,size=3,fill='#252135',weight=400,anchor='start')=>'<text x="'+x+'" y="'+y+'" fill="'+fill+'" font-family="Arial,sans-serif" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+anchor+'">'+E(t)+'</text>';
function lines(str,max,n){const out=[];let s='';for(const word of String(str||'').trim().split(/\s+/)){let w=word;while(w.length>max){if(s){out.push(s);s=''}out.push(w.slice(0,max));w=w.slice(max)}if(s&&s.length+w.length+1>max){out.push(s);s=w}else s+=(s?' ':'')+w}if(s)out.push(s);const v=out.slice(0,n);if(out.length>n)v[n-1]=v[n-1].slice(0,Math.max(1,max-1))+'…';return v}
const textLines=(s,x,y,w,font,n,fill='#252135',weight=400)=>lines(s,Math.max(4,Math.floor(w/(font*.62))),n).map((t,i)=>txt(x,y+i*font*1.22,t,font,fill,weight)).join('');
const svg=(body)=>'<div class="ql-sheet"><svg xmlns="http://www.w3.org/2000/svg" width="194mm" height="280.5mm" viewBox="0 0 194 280.5" role="img" aria-label="Planche imprimable à taille réelle">'+body+'</svg></div>';
const cut=(d)=>'<path d="'+d+'" fill="none" stroke="'+lineColor+'" stroke-width=".25" stroke-linejoin="round"/>';
const fold=(x1,y1,x2,y2)=>{const d='M'+x1+' '+y1+'L'+x2+' '+y2;return '<path d="'+d+'" fill="none" stroke="#fff" stroke-width=".38"/><path d="'+d+'" fill="none" stroke="#6e617a" stroke-width=".25" stroke-dasharray="1.3 1.1"/>'};
const shift=(x,y,body)=>'<g transform="translate('+x+' '+y+')">'+body+'</g>';
function qr(c,x,y,size){return '<g transform="translate('+x+' '+y+') scale('+(size/45)+')" shape-rendering="crispEdges"><rect width="45" height="45" fill="white"/><path fill="black" d="'+GBA_QR.path(link(c))+'"/></g>'}
// Illustrated protective-case labels. Only the artwork is cropped; the QR stays vector
// and keeps its four-module white quiet zone at the original physical scale.
const qlArt=new Map(),qlQueue=[],qlFraming=new Map(),qlTitleMode=new Map(),qlLogos=new Map();
let qlActive=0,qlRepaint=0;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function qlArtCandidates(c){
 const out=[],add=(url,kind)=>{if(typeof url==='string'&&url&&!out.some(x=>x.url===url))out.push({url,kind})};
 const cover=gbaExternalCover(c,true,zone(c));
 add(cover?.url,'cover');
 const rec=window.GBA_COVERS?.[c.id];
 if(rec?.provider==='Libretro'&&/^[a-f0-9]{40}$/.test(rec.commit||'')&&typeof rec.file==='string'&&/\.png$/i.test(rec.file)&&!/[\/\\\x00-\x1f]/.test(rec.file)){
  add('https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Game_Boy_Advance/'+rec.commit+'/Named_Snaps/'+encodeURIComponent(rec.file),'gameplay');
 }
 const data=euCached(c),fallback=euWikiPhoto(c,data,true);
 // The site sometimes prioritizes personal cartridge photographs. Use these only when
 // no reference cover or confirmed matching screenshot can be loaded.
 if(euValidImage(data?.image?.url))add(data.image.url,'illustration');
 add(fallback?.url,fallback?.caption?.includes('Photographie')?'photo':'illustration');
 return out;
}
function qlNotify(){
 clearTimeout(qlRepaint);qlRepaint=setTimeout(()=>{if(!$('#ql-calibrate')?.dataset.active)refresh()},100);
}
function qlLoadCandidate(item){
 return new Promise(resolve=>{
  const img=new Image();let done=false;const finish=v=>{if(done)return;done=true;clearTimeout(timer);img.onload=img.onerror=null;resolve(v)};
  const timer=setTimeout(()=>finish(null),9000);
  img.referrerPolicy='no-referrer';img.onload=()=>finish(img.naturalWidth&&img.naturalHeight?{...item,w:img.naturalWidth,h:img.naturalHeight}:null);
  img.onerror=()=>finish(null);img.src=item.url;
 });
}
function qlPump(){
 while(qlActive<6&&qlQueue.length){
  const task=qlQueue.shift();qlActive++;
  (async()=>{let result=null;for(const item of task.candidates){result=await qlLoadCandidate(item);if(result)break}
   qlArt.set(task.key,{state:'ready',image:result});
  })().finally(()=>{qlActive--;qlPump();qlNotify()});
 }
}
function qlArtwork(c){
 const candidates=qlArtCandidates(c),key=c.id+'|'+candidates.map(x=>x.url).join('|');
 if(!qlArt.has(key)){qlArt.set(key,candidates.length?{state:'loading'}:{state:'ready',image:null});if(candidates.length){qlQueue.push({key,candidates});qlPump()}}
 return qlArt.get(key);
}
// Crop a detail from the middle/lower artwork, not the top branding or bottom publisher strip.
// No aspect-ratio distortion; framing can be adjusted per game when a particular logo overlaps it.
function qlCrop(im,w,h,placement='auto',titleStrip=false){
 const ratio=w/h,iw=im.w,ih=im.h;
 let lo=titleStrip?0:(im.kind==='cover'?.25:.06),hi=titleStrip?1:(im.kind==='cover'?.86:.94),side=titleStrip?.035:.09;
 let bandW=iw*(1-2*side),bandH=ih*(hi-lo);
 if(titleStrip){bandH=ih*.38;lo=placement==='top'?.035:placement==='bottom'?.58:.31;hi=Math.min(1,lo+.38)}
 const cw=Math.min(bandW,bandH*ratio),ch=cw/ratio;
 const pos=placement==='top'?.12:placement==='bottom'?.88:placement==='middle'?.5:.62;
 const x=(iw-cw)/2,y=titleStrip?ih*lo+(bandH-ch)*.5:ih*lo+(bandH-ch)*pos;
 return [x,y,cw,ch].map(v=>Math.max(0,v).toFixed(3)).join(' ');
}
function qlPicture(im,x,y,w,h,placement,titleStrip=false){
 if(!im)return '';
 const view=qlCrop(im,w,h,placement,titleStrip);
 return '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="'+view+'" overflow="hidden" preserveAspectRatio="xMidYMid slice"><image x="0" y="0" width="'+im.w+'" height="'+im.h+'" href="'+E(im.url)+'" preserveAspectRatio="none"/></svg>';
}
function qlType(c){
 const g=[euGenre(c),euBase(c).genre].join(' ').toLowerCase();
 if(/rpg|rôle|fantas|tactique|stratég/.test(g))return {family:'Georgia, Palatino, serif',weight:700,italic:false};
 if(/course|sport|football|kart|racing|vélo/.test(g))return {family:'Avenir Next Condensed, Trebuchet MS, sans-serif',weight:800,italic:true};
 if(/plateforme|plate-forme|micro-jeu|rythme|puzzle|énigme/.test(g))return {family:'Arial Rounded MT Bold, Trebuchet MS, sans-serif',weight:800,italic:false};
 if(/tir|action|combat|beat|metroid/.test(g))return {family:'Arial Black, Impact, Arial, sans-serif',weight:900,italic:true};
 return {family:'Avenir Next, Trebuchet MS, Arial, sans-serif',weight:800,italic:false};
}
function qlTitleText(c,text,x,y,w,h,maxSize=Math.min(4.5,Math.max(2.5,H*.125)),center=false){
 const type=qlType(c),ctx=document.createElement('canvas').getContext('2d');
 let fs=Math.max(2.2,maxSize),rows=[];
 const chars=Array.from(text);
 function wrap(size){
  if(ctx)ctx.font=(type.italic?'italic ':'')+type.weight+' '+(size*10)+'px '+type.family;
  const measure=v=>ctx?ctx.measureText(v).width/10:Array.from(v).length*size*.62;
  let row='',out=[],lastSpace=-1;
  for(const char of chars){
   if(row&&measure(row+char)>w){
    lastSpace=row.lastIndexOf(' ');
    if(lastSpace>0){out.push(row.slice(0,lastSpace));row=row.slice(lastSpace+1)+char}
    else{out.push(row.trim());row=char===' '?'':char}
   }else row+=char;
  }
  if(row.trim())out.push(row.trim());return out;
 }
 for(;fs>2.25;fs-=.2){rows=wrap(fs);if(rows.length*fs*1.16<=h)break}
 fs=Math.max(2.2,fs);rows=wrap(fs);const count=Math.max(1,Math.floor(h/(fs*1.16)));
 if(rows.length>count){rows=rows.slice(0,count);let last=rows[count-1];while(last.length>2&&ctx&&ctx.measureText(last+'…').width/10>w)last=last.slice(0,-1);rows[count-1]=last+'…'}
 const start=y+(h-rows.length*fs*1.16)/2+fs;
 return rows.map((row,i)=>'<text text-anchor="'+(center?'middle':'start')+'" x="'+(center?x+w/2:x)+'" y="'+(start+i*fs*1.16)+'" fill="#fff" font-family="'+E(type.family)+'" font-size="'+fs+'" font-weight="'+type.weight+'" font-style="'+(type.italic?'italic':'normal')+'" letter-spacing=".02" stroke="#18142b" stroke-width=".19" stroke-linejoin="round" paint-order="stroke">'+E(row)+'</text>').join('');
}
// Hand-verified artwork crop: reuse the actual title artwork from the catalogue cover.
// Coordinates refer to the displayed 528×704 reference image, not a redrawn logo.
const QL_ORIGINAL_TITLES={
 'eu-554':{
  imageId:'co1zhr',w:528,h:704,view:'22 12 484 270',
  clip:'M25 79 L47 61 L76 49 L108 45 L133 49 L156 64 L162 47 L197 41 L215 48 L224 66 L246 43 L287 16 L311 43 L316 47 L376 43 L388 64 L410 52 L439 58 L448 72 L501 70 L471 193 L440 188 L412 170 L374 173 L355 164 L331 169 L311 155 L284 172 L258 166 L241 155 L219 160 L199 171 L184 164 L163 178 L146 166 L119 191 L78 196 Z M106 188 L134 179 L176 177 L212 172 L262 168 L311 169 L354 174 L404 182 L425 191 L444 205 L447 225 L437 240 L404 246 L397 260 L370 271 L321 275 L265 271 L220 272 L181 267 L165 255 L150 240 L122 249 Z'
 }
};
function qlDetectedTitle(c,im,x,y,w,h,uid){
 const cover=window.GBA_COVERS?.[c.id],rec=window.GBA_LABEL_LOGOS?.records?.[c.id];
 if(!rec||rec.status!=='matched'||!Array.isArray(rec.box)||rec.box.length!==4||!rec.box.every(Number.isFinite)||im?.kind!=='cover')return '';
 let key='';
 if(cover?.provider==='IGDB'&&im.url.endsWith('/'+cover.imageId+'.jpg'))key='IGDB:'+cover.imageId;
 else if(cover?.provider==='Libretro'&&im.url.includes('/'+cover.commit+'/Named_Boxarts/')){
  try{if(decodeURIComponent(im.url.split('/').pop())===cover.file)key='Libretro:'+cover.commit+':'+cover.file}catch{}
 }
 if(!key||rec.key!==key)return '';
 const [a,b,cw,ch]=rec.box;if(a<0||b<0||cw<=0||ch<=0||a+cw>1.001||b+ch>1.001)return '';
 const view=[a*im.w,b*im.h,cw*im.w,ch*im.h].map(n=>n.toFixed(3)).join(' ');
 // Crop the actual printed title, with its native artwork; never invent a font.
 return '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="'+view+'" preserveAspectRatio="xMidYMid meet" overflow="hidden"><image x="0" y="0" width="'+im.w+'" height="'+im.h+'" href="'+E(im.url)+'" preserveAspectRatio="none"/></svg>';
}
function qlOriginalTitle(c,im,x,y,w,h,uid){
 const rec=QL_ORIGINAL_TITLES[c.id];
 if(im?.kind!=='cover')return '';
 if(!rec||!im.url.includes('/'+rec.imageId+'.jpg'))return qlDetectedTitle(c,im,x,y,w,h,uid);
 const mask=uid+'-original-title';
 return '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="'+rec.view+'" preserveAspectRatio="xMidYMid meet" overflow="hidden"><defs><clipPath id="'+mask+'"><path d="'+rec.clip+'"/></clipPath></defs><image x="0" y="0" width="'+rec.w+'" height="'+rec.h+'" href="'+E(im.url)+'" preserveAspectRatio="none" clip-path="url(#'+mask+')"/></svg>';
}
function label(c){
 const size=Math.min(H-7,W*.46,24),tx=Math.min(3,W*.06),qx=W-size-2.2,qy=(H-size)/2,tw=qx-tx-1.6;
 const uid='ql-'+String(c.id).replace(/[^a-zA-Z0-9_-]/g,''),art=withImage?qlArtwork(c):null,im=art?.image,
       hue=String(c.id).split('').reduce((n,k)=>(n*31+k.charCodeAt(0))%360,254);
 const head=Math.min(6,H*.20),foot=Math.min(5.5,H*.17),titleH=H-head-foot-2,placement=qlFraming.get(c.id)||'auto';
 let out='<defs><clipPath id="'+uid+'-clip"><rect width="'+W+'" height="'+H+'" rx="1"/></clipPath><linearGradient id="'+uid+'-shade"><stop offset="0%" stop-color="#161328" stop-opacity=".72"/><stop offset="47%" stop-color="#1b1730" stop-opacity=".40"/><stop offset="100%" stop-color="#201733" stop-opacity=".08"/></linearGradient><linearGradient id="'+uid+'-base" x2="1" y2="1"><stop stop-color="#292044"/><stop offset="100%" stop-color="hsl('+hue+',42%,39%)"/></linearGradient></defs>';
 out+='<g clip-path="url(#'+uid+'-clip)">'+r(0,0,W,H,'url(#'+uid+'-base)');
 if(im)out+=qlPicture(im,0,0,W,H,placement);
 else out+='<path d="M'+(W*.46)+' 0H'+W+'V'+H+'H'+(W*.8)+'Z" fill="#fff" opacity=".09"/><path d="M'+(W*.57)+' 0H'+W+'V'+H+'H'+(W*.91)+'Z" fill="#fff" opacity=".07"/>';
 out+=r(0,0,W,H,'url(#'+uid+'-shade)')+r(0,H-foot,W,foot,'#161326')+r(tx,head-.7,Math.min(tw*.26,5),.55,'#c7abff');
 out+=txt(tx,head-1.5,platform(c).toUpperCase()+' MUSEUM',Math.min(2.45,tw/6.6),'#e9ddff',700);
 const treatment=qlTitleMode.get(c.id)||'auto',logo=qlLogos.get(c.id);
 const original=treatment==='auto'?qlOriginalTitle(c,im,tx,head+.3,tw,titleH,uid):'';
 if(original){out+=original}
 else if(treatment==='upload'&&logo){
  out+='<image x="'+tx+'" y="'+(head+.6)+'" width="'+tw+'" height="'+(titleH*.70)+'" href="'+E(logo)+'" preserveAspectRatio="xMidYMid meet"/>';
  out+=qlTitleText(c,title(c),tx,head+titleH*.72,tw,titleH*.30);
 }else if(['top','middle','bottom'].includes(treatment)&&im?.kind==='cover'){
  out+=qlPicture(im,tx,head+.5,tw,titleH*.66,treatment,true);
  out+=qlTitleText(c,title(c),tx,head+titleH*.69,tw,titleH*.33);
 }else out+=qlTitleText(c,title(c),tx,head+.7,tw,titleH);
 const meta=[(zone(c)&&c.years?.[zone(c)])||c.year||'',zones(c)].filter(Boolean).join(' · ');
 out+=txt(tx,H-foot*.31,meta,Math.min(2.3,tw/Math.max(5,Array.from(meta).length*.57)),'#eee8fb',700);
 // White QR ticket preserves contrast, with no background artwork inside the quiet zone.
 out+=r(qx-.6,qy-.6,size+1.2,size+1.2,'#fff','none',0,.8)+qr(c,qx,qy,size);
 return out+'</g>'+r(0,0,W,H,'none',lineColor,.22,1);
}
// All printable formats share the original artwork, title recognition and framing.
function qlPanelId(c,side){return 'ql-panel-'+String(c.id).replace(/[^a-zA-Z0-9_-]/g,'')+'-'+side}
function qlPanelBackground(c,w,h,uid,im,front,placement){
 const hue=String(c.id).split('').reduce((n,k)=>(n*31+k.charCodeAt(0))%360,254);
 const stops=front?'<stop offset="0%" stop-color="#161328" stop-opacity=".85"/><stop offset="30%" stop-color="#161328" stop-opacity=".22"/><stop offset="65%" stop-color="#161328" stop-opacity=".07"/><stop offset="100%" stop-color="#161328" stop-opacity=".76"/>':'<stop offset="0%" stop-color="#161328" stop-opacity=".88"/><stop offset="100%" stop-color="#161328" stop-opacity=".78"/>';
 return '<defs><linearGradient id="'+uid+'-base" x2="100%" y2="100%"><stop stop-color="#292044"/><stop offset="100%" stop-color="hsl('+hue+',42%,39%)"/></linearGradient><linearGradient id="'+uid+'-shade" x1="0%" y1="0%" x2="0%" y2="100%">'+stops+'</linearGradient><clipPath id="'+uid+'-clip"><rect width="'+w+'" height="'+h+'"/></clipPath></defs>'+r(0,0,w,h,'url(#'+uid+'-base)')+(im?qlPicture(im,0,0,w,h,placement):'')+r(0,0,w,h,'url(#'+uid+'-shade)');
}
function qlPanelTitle(c,im,x,y,w,h,uid,maxSize,center=false){
 const treatment=qlTitleMode.get(c.id)||'auto',logo=qlLogos.get(c.id);
 const original=treatment==='auto'?qlOriginalTitle(c,im,x,y,w,h,uid):'';
 if(original)return original;
 if(treatment==='upload'&&logo){
  return '<image x="'+x+'" y="'+y+'" width="'+w+'" height="'+h*.68+'" href="'+E(logo)+'" preserveAspectRatio="xMidYMid meet"/>'+qlTitleText(c,title(c),x,y+h*.70,w,h*.30,Math.min(maxSize,h*.23),center);
 }
 if(['top','middle','bottom'].includes(treatment)&&im?.kind==='cover'){
  return qlPicture(im,x,y,w,h*.65,treatment,true)+qlTitleText(c,title(c),x,y+h*.68,w,h*.32,Math.min(maxSize,h*.24),center);
 }
 return qlTitleText(c,title(c),x,y,w,h,maxSize,center);
}
function face(c,w,h,front){
 const small=h<65,pad=Math.min(small?2.5:5,w*.06,h*.08),head=Math.min(small?5.5:10,h*.16),foot=Math.min(small?4.5:8,h*.14),uid=qlPanelId(c,front?'front':'back');
 const im=withImage?qlArtwork(c).image:null,placement=qlFraming.get(c.id)||'auto';
 const area=h-head-foot-2*pad,fit=w-2*pad;
 let out=qlPanelBackground(c,w,h,uid,im,front,placement)+'<g clip-path="url(#'+uid+'-clip)">';
 out+=r(pad,head-.7,Math.min(7,w*.16),.55,'#c7abff')+txt(pad,head-1.35,platform(c).toUpperCase()+' MUSEUM',Math.min(small?2.35:4,w/7,head*.48),'#e9ddff',700);
 const meta=[(zone(c)&&c.years?.[zone(c)])||c.year||'',zones(c)].filter(Boolean).join(' · ');
 if(front){
  const titleH=Math.min(area*.72,small?area*.71:h*.34);
  out+=qlPanelTitle(c,im,pad,head+pad,fit,titleH,uid,Math.min(small?5:12,w*.11,h*.105),true);
  out+=txt(pad,h-foot-1.7,meta,Math.min(small?2.2:3.6,fit/Math.max(5,Array.from(meta).length*.62)),'#f1eafd',700);
 }else{
  const desired=withQR?Math.min(small?23:27,area,small?w*.41:w*.29):0,code=desired>=16?desired:0;
  if(withQR&&!code)throw Error('Dimensions trop petites pour un QR code de 16 mm au dos. Agrandis le format ou décoche le QR code.');
  const tw=small&&code?fit-code-pad:fit, titleH=small?Math.min(area*.67,14):Math.min(area*.31,27);
  const titleY=head+pad;
  out+=qlPanelTitle(c,im,pad,titleY,tw,titleH,uid,Math.min(small?3.7:8,tw*.105,h*.075));
  const metaY=titleY+titleH+Math.min(small?2.6:5,h*.07),metaFont=Math.min(small?2:3.4,tw*.052);
  const details=[meta,!small?c.publisher:''].filter(Boolean).join(' · ');
  const end=h-foot-pad;
  if(metaY<=end)out+=textLines(details,pad,metaY,tw,metaFont,small?1:2,'#e5d9fa',700);
  if(!small){
   const b=euBase(c),d=euCached(c),bodyFont=Math.min(3.65,fit*.049),y=metaY+metaFont*2.7+pad;
   const bodyEnd=end-(code?code+pad:0);
   const count=Math.floor((bodyEnd-y)/(bodyFont*1.22))+1;
   if(count>0)out+=textLines(b.synopsis||d.synopsis||d.intro||'Fiche du catalogue Nintendo Retro Museum.',pad,y,fit,bodyFont,count,'#fff');
  }
  if(code){const x=w-pad-code,y=small?head+pad+(area-code)/2:end-code;out+=r(x-.55,y-.55,code+1.1,code+1.1,'#fff','none',0,.6)+qr(c,x,y,code)}
 }
 out+=r(0,h-foot,w,foot,'#161326')+txt(pad,h-foot*.32,'REMPLACEMENT · NON OFFICIEL',Math.min(small?2.1:3.2,fit/22,foot*.48),'#eee8fb',700);
 return out+'</g>';
}
function spine(c,w,h,side='spine'){
 const uid=qlPanelId(c,side),im=withImage?qlArtwork(c).image:null,placement=qlFraming.get(c.id)||'auto';
 let out=qlPanelBackground(c,w,h,uid,im,false,placement)+'<g clip-path="url(#'+uid+'-clip)">';
 const pad=Math.min(2,w*.1);
 if(w>=9){const width=h-2*pad,height=w-2*pad;out+=shift(pad,h-pad,'<g transform="rotate(-90)">'+qlPanelTitle(c,im,0,0,width,height,uid,Math.min(5,w*.32),true)+'</g>')}
 else{const fs=Math.min(4,w*.42),max=Math.max(4,Math.floor((h-2*pad)/(fs*.62)));out+=shift(w/2,h/2,'<g transform="rotate(-90)">'+txt(0,fs*.32,lines(title(c),max,1)[0]||'',fs,'white',700,'middle')+'</g>')}
 return out+'</g>';
}
const note=(s,x=3,y=4)=>txt(x,y,s,2.7,'#58505d');
function boxPages(c){const w=W,h=H,d=D,t=12,margin=3,dust=Math.max(3,d-2),tuck=Math.min(12,Math.max(6,d*.48)),fw=w+2*d,fh=h+2*d,bw=w+2*t,bh=h+2*(d+tuck);
 if(fw>188||fh>265||bw>188||bh>265)throw Error('Patron trop grand pour deux feuilles A4. Réduis les dimensions.');
 // Face A: the two spine panels, with four dust flaps; face B: glue tabs and tuck closures.
 const x=d,y=d;
 let front=shift(x,y,face(c,w,h,true))+shift(0,y,spine(c,d,h,'spine-left'))+shift(x+w,y,spine(c,d,h,'spine-right'));
 front+=cut('M0 '+y+' L2 2 L'+(d-2)+' 2 L'+d+' '+y+' H'+(d+w)+' L'+(d+w+2)+' 2 H'+(fw-2)+' L'+fw+' '+y+' V'+(y+h)+' L'+(fw-2)+' '+(fh-2)+' H'+(w+d+2)+' L'+(w+d)+' '+(y+h)+' H'+d+' L'+(d-2)+' '+(fh-2)+' H2 L0 '+(y+h)+' Z');
 front+=fold(d,y,d,y+h)+fold(d+w,y,d+w,y+h)+fold(0,y,d,y)+fold(d+w,y,fw,y)+fold(0,y+h,d,y+h)+fold(d+w,y+h,fw,y+h);
 const by=d+tuck,bx=t;
 let back=shift(bx,by,face(c,w,h,false));
 back+=cut('M'+bx+' '+by+' V'+tuck+' L'+(bx+3)+' 0 H'+(bx+w-3)+' L'+(bx+w)+' '+tuck+' V'+by+' L'+bw+' '+(by+3)+' V'+(by+h-3)+' L'+(bx+w)+' '+(by+h)+' V'+(by+h+d)+' L'+(bx+w-3)+' '+bh+' H'+(bx+3)+' L'+bx+' '+(by+h+d)+' V'+(by+h)+' L0 '+(by+h-3)+' V'+(by+3)+' Z');
 back+=fold(bx,by,bx+w,by)+fold(bx,by+h,bx+w,by+h)+fold(bx,tuck,bx+w,tuck)+fold(bx,by+h+d,bx+w,by+h+d)+fold(bx,by,bx,by+h)+fold(bx+w,by,bx+w,by+h);
 back+=shift(bx/2,by+h/2,'<g transform="rotate(-90)">'+txt(0,1,'COLLER À L’INTÉRIEUR',2.6,'#665b6d',700,'middle')+'</g>')+shift(bx+w+t/2,by+h/2,'<g transform="rotate(90)">'+txt(0,1,'COLLER À L’INTÉRIEUR',2.6,'#665b6d',700,'middle')+'</g>');
 return [svg(note('1/2 · Face avant et tranches · '+w+' × '+h+' × '+d+' mm')+shift((194-fw)/2,10,front)),svg(note('2/2 · Face arrière, languettes et rabats')+shift((194-bw)/2,10,back))];
}
function insertPage(c){const w=W,h=H,d=D,total=2*w+d;const body=face(c,w,h,false)+shift(w,0,spine(c,d,h))+shift(w+d,0,face(c,w,h,true))+r(0,0,total,h,'none',lineColor,.25)+fold(w,0,w,h)+fold(w+d,0,w+d,h);if(total<=188&&h<=265)return svg(note('Insert · dos / tranche / face · '+w+' × '+h+' × '+d+' mm')+shift((194-total)/2,10,body));if(h<=188&&total<=265)return svg(note('Insert · impression tournée à 90° · '+w+' × '+h+' × '+d+' mm')+'<g transform="translate('+((194+h)/2)+' 10) rotate(90)">'+body+'</g>');if(h<=188&&total<=276)return svg('<g transform="translate('+((194+h)/2)+' 2) rotate(90)">'+body+'</g>');throw Error('Cet insert ne tient pas sur une feuille A4. Réduis les dimensions ou utilise le patron en deux feuilles.');}
const qlMatches=c=>!$('#ql-system').value||platform(c)===$('#ql-system').value;
function renderList(){const needle=search.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');const candidates=catalogue.filter(c=>qlMatches(c)&&(!onlyOwned||owned(c))&&(!needle||[c.title,c.original,...(c.aliases||[])].join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(needle)));const shown=candidates.slice(0,100);$('#ql-list').innerHTML=shown.map(c=>'<label><input type="checkbox" data-ql-id="'+E(c.id)+'" '+(selected.has(c.id)?'checked':'')+'> <span>'+E(c.title)+' <small>'+platform(c).toUpperCase()+' · ('+E(zones(c))+')</small></span></label>').join('')+(candidates.length>100?'<small>100 premiers résultats. Affine ta recherche.</small>':'')+(!shown.length?'<small>Aucun titre correspondant.</small>':'');$('#ql-count').textContent=selected.size+' jeu'+(selected.size!==1?'x':'')+' sélectionné'+(selected.size!==1?'s':'');document.querySelectorAll('[data-ql-id]').forEach(x=>x.onchange=()=>{if(x.checked)selected.add(x.dataset.qlId);else selected.delete(x.dataset.qlId);$('#ql-count').textContent=selected.size+' jeu(x) sélectionné(s)';refresh()})}
function refresh(){if($('#ql-calibrate')?.dataset.active){delete $('#ql-calibrate').dataset.active;$('#ql-calibrate').textContent='Test 50 mm'}const games=catalogue.filter(c=>selected.has(c.id)),pages=[];let error='';try{if(!games.length)throw Error('Sélectionne un jeu pour créer une planche.');if(!Number.isFinite(W)||!Number.isFinite(H)||!Number.isFinite(D)||W<25||W>150||H<20||H>150||D<3||D>50)throw Error('Dimensions invalides : largeur 25–150, hauteur 20–150, profondeur 3–50 mm.');if(games.length>100)throw Error('Sélectionne au maximum 100 jeux par impression.');if(mode==='label'){if(Math.min(H-7,W*.46,28)<16)throw Error('Étiquette trop petite : agrandis-la pour conserver un QR code d’au moins 16 mm.');const gap=3,cols=Math.floor((194+gap)/(W+gap)),rows=Math.floor((275+gap)/(H+gap));if(cols<1||rows<1)throw Error('Étiquette trop grande.');const per=cols*rows;for(let i=0;i<games.length;i+=per){let b='';games.slice(i,i+per).forEach((c,j)=>b+=shift((194-(cols*W+(cols-1)*gap))/2+(j%cols)*(W+gap),2+Math.floor(j/cols)*(H+gap),label(c)));pages.push(svg(b));}}else for(const c of games)pages.push(...(mode==='box'?boxPages(c):[insertPage(c)]));}catch(e){error=e.message;pages.length=0}previewCount=pages.length;$('#ql-output').innerHTML=error?'<p class="ql-error">'+E(error)+'</p>':pages.join('');const waiting=previewCount&&withImage?games.filter(c=>qlArtwork(c).state==='loading').length:0;$('#ql-print').disabled=!previewCount||waiting>0;$('#ql-pages').textContent=previewCount?previewCount+' feuille(s) A4 · impression à 100 %'+(waiting?' · '+waiting+' illustration(s) en chargement…':''):'';qlCustomList();}
function config(){const lab=mode==='label';$('#ql-depth-wrap').hidden=lab;$('#ql-art-wrap').hidden=false;$('#ql-label-custom').hidden=false;$('#ql-code-wrap').hidden=lab;$('#ql-width').value=W;$('#ql-height').value=H;$('#ql-depth').value=D;$('#ql-help').textContent=lab?'Fond recadré à partir de la jaquette, ou du gameplay si disponible. Le QR ouvre la fiche publique du jeu.':mode==='box'?'Deux feuilles par boîte : coupe sur le trait plein, plie sur les pointillés puis colle les languettes. Les dimensions sont celles de la boîte finie.':'Un seul bandeau : dos, tranche et face. Mesure ton boîtier et adapte les trois dimensions.';refresh()}
app.innerHTML='<section id="ql-root"><div class="hero ql-header"><div><h1>Atelier d’étiquettes</h1><p>Prépare tes protections et tes boîtes de remplacement.</p></div><div class="ql-print-buttons"><button id="ql-print" class="primary" disabled>Imprimer / Enregistrer en PDF</button><button id="ql-calibrate">Test 50 mm</button><button id="ql-tips-toggle" class="ql-tips-toggle" type="button" aria-expanded="false" aria-controls="ql-tips">Conseils d’impression</button></div></div><section id="ql-tips" class="ql-tips" hidden aria-labelledby="ql-tips-title"><h2 id="ql-tips-title">Conseils d’impression</h2><div class="ql-tip-grid"><div class="ql-tip-card"><h3>Étiquettes QR</h3><p>Papier autocollant A4 mat, compatible avec ton imprimante jet d’encre ou laser. Le QR doit rester noir sur fond blanc.</p></div><div class="ql-tip-card"><h3>Boîtes à découper et plier</h3><p>Papier cartonné de 250 à 300 g/m² si ton imprimante l’accepte. Marque les plis avant de monter la boîte et colle les languettes à l’intérieur.</p></div><div class="ql-tip-card"><h3>Inserts plastiques</h3><p>Papier de 160 à 200 g/m², mat ou satiné. Mesure la surface intérieure du boîtier avant de choisir les dimensions.</p></div></div><h3>Réglages et vérifications</h3><ol><li>Choisis le papier A4 et imprime à taille réelle (100 %), sans ajustement automatique ni recto-verso.</li><li>Désactive les en-têtes et pieds de page du navigateur. Sur Mac, utilise « Afficher les détails » dans la fenêtre d’impression si nécessaire.</li><li>Imprime le test 50 mm sur papier ordinaire et mesure le carré à la règle. Vérifie également que le QR est lisible avec ton téléphone.</li><li>Pour le patron, découpe les traits pleins, marque les pointillés sans les couper, puis plie et colle.</li></ol><p class="ql-mini">Vérifie le grammage maximal accepté par ton imprimante dans sa notice. Fais un essai à blanc avant d’utiliser du papier autocollant ou cartonné.</p></section><div class="ql-layout"><aside class="panel ql-controls"><h2>Format</h2><label>Modèle<select id="ql-mode"><option value="label">Étiquette QR · boîte de protection</option><option value="box">Patron de boîte · découper et plier</option><option value="insert">Insert · boîte plastique</option></select></label><div class="ql-dim"><label>Largeur (mm)<input type="number" min="25" max="150" step="0.5" id="ql-width"></label><label>Hauteur (mm)<input type="number" min="20" max="150" step="0.5" id="ql-height"></label><label id="ql-depth-wrap">Profondeur (mm)<input type="number" min="3" max="50" step="0.5" id="ql-depth"></label></div><p id="ql-help" class="ql-mini"></p><label class="ql-check" id="ql-art-wrap"><input type="checkbox" id="ql-art" checked> Illustration de référence (si disponible)</label><label class="ql-check" id="ql-code-wrap"><input type="checkbox" id="ql-code" checked> QR code au dos</label><label>Édition<select id="ql-region"><option value="auto">Automatique (ma collection)</option><option value="EU">Europe / PAL</option><option value="JP">Japon</option><option value="NA">USA</option></select></label><p class="ql-mini">Si l’édition choisie n’existe pas pour un jeu, son QR ouvre la fiche générale.</p><h2>Jeux</h2><label class="ql-check"><input type="checkbox" id="ql-owned" '+(onlyOwned?'checked':'')+'> Uniquement ma collection</label><label>Console<select id="ql-system"><option value="">Toutes</option><option value="gb">Game Boy</option><option value="gbc">Game Boy Color</option><option value="gba">Game Boy Advance</option><option value="nes">NES / Famicom</option><option value="snes">Super NES / Super Famicom</option><option value="fds">Famicom Disk System</option></select></label><input type="search" id="ql-search" placeholder="Rechercher un jeu…" aria-label="Rechercher un jeu"><div class="actions"><button id="ql-all">Sélectionner ma collection</button><button id="ql-clear">Tout désélectionner</button></div><div id="ql-count" aria-live="polite"></div><div class="ql-list" id="ql-list"></div><p class="ql-mini">Imprime à taille réelle (100 %), sans en-têtes ni pieds de page. Vérifie le carré de calibration avant de découper. Visuels de référence provenant du catalogue ; modèles de remplacement non officiels.</p><details id="ql-label-custom"><summary>Ajuster le visuel et le titre</summary><label>Jeu sélectionné<select id="ql-custom-game"></select></label><label>Cadrage du fond<select id="ql-framing"><option value="auto">Automatique</option><option value="top">Plus haut</option><option value="middle">Centré</option><option value="bottom">Plus bas</option></select></label><label>Titre<select id="ql-title-mode"><option value="auto">Automatique · logo original si identifié</option><option value="font">Typographie adaptée au genre</option><option value="top">Titre de la jaquette · haut</option><option value="middle">Titre de la jaquette · milieu</option><option value="bottom">Titre de la jaquette · bas</option><option value="upload">Logo-titre importé</option></select></label><label id="ql-logo-wrap" hidden>Logo-titre (PNG, JPEG ou WebP)<input type="file" id="ql-logo" accept="image/png,image/jpeg,image/webp"></label><p class="ql-mini" id="ql-custom-info">Choisis un jeu pour ajuster son cadrage.</p></details><p id="ql-pages" class="ql-mini"></p></aside><div id="ql-output" class="ql-print-area" aria-live="polite"></div></div></section>';

function qlCustomList(){
 const select=$('#ql-custom-game');if(!select)return;const previous=select.value;
 const games=catalogue.filter(c=>selected.has(c.id)),ids=games.map(c=>c.id).join('|');
 if(select.dataset.ids!==ids){select.dataset.ids=ids;select.innerHTML=games.map(c=>'<option value="'+E(c.id)+'">'+E(c.title)+'</option>').join('');if(games.some(c=>c.id===previous))select.value=previous}
 const enabled=!!select.value;select.disabled=!enabled;$('#ql-framing').disabled=!enabled;$('#ql-title-mode').disabled=!enabled;
 $('#ql-framing').value=qlFraming.get(select.value)||'auto';$('#ql-title-mode').value=qlTitleMode.get(select.value)||'auto';
 $('#ql-logo-wrap').hidden=$('#ql-title-mode').value!=='upload';
 const c=GBA_BY_ID.get(select.value),im=c&&withImage?qlArtwork(c).image:null;
 $('#ql-custom-info').textContent=!enabled?'Choisis un jeu pour ajuster son cadrage.':!withImage?'Réactive l’illustration pour utiliser le titre de la jaquette.':$('#ql-title-mode').value==='upload'?(qlLogos.has(select.value)?'Logo importé pour cette planche.':'Importe un logo-titre dont tu disposes ; PNG transparent conseillé.'):(im?.kind==='cover'?((QL_ORIGINAL_TITLES[c.id]&&im.url.includes('/'+QL_ORIGINAL_TITLES[c.id].imageId+'.jpg')||qlDetectedTitle(c,im,0,0,1,1,'test'))?'Logo original identifié · utilisé automatiquement.':'Logo non identifié : typographie blanche automatique. Tu peux aussi ajuster la zone du titre.'):im?.kind==='gameplay'?'Fond : capture de gameplay. Utilise la typographie ou un logo importé.':'Si aucune jaquette ne peut être chargée, la typographie reste lisible.');
}
$('#ql-custom-game').onchange=qlCustomList;
$('#ql-framing').onchange=e=>{const id=$('#ql-custom-game').value;if(id)qlFraming.set(id,e.target.value);refresh()};
$('#ql-title-mode').onchange=e=>{const id=$('#ql-custom-game').value;if(id)qlTitleMode.set(id,e.target.value);refresh()};
$('#ql-logo').onchange=async e=>{const id=$('#ql-custom-game').value,file=e.target.files?.[0];if(!id||!file)return;if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>2e6){$('#ql-custom-info').textContent='Choisis une image PNG, JPEG ou WebP de moins de 2 Mo.';return}
 const reader=new FileReader();reader.onload=()=>{if(typeof reader.result==='string'&&/^data:image\/(?:png|jpeg|webp);base64,/.test(reader.result)){qlLogos.set(id,reader.result);qlTitleMode.set(id,'upload');refresh()}};reader.readAsDataURL(file);
};
$('#ql-tips-toggle').onclick=()=>{const panel=$('#ql-tips'),button=$('#ql-tips-toggle');panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden))};$('#ql-mode').onchange=e=>{mode=e.target.value;if(mode==='box'){W=125;H=125;D=25}else if(mode==='insert'){W=60;H=35;D=10}else{W=60;H=35;D=10}config()};for(const [id,set]of [['width',v=>W=v],['height',v=>H=v],['depth',v=>D=v]])$('#ql-'+id).oninput=e=>{set(e.target.valueAsNumber);refresh()};$('#ql-art').onchange=e=>{withImage=e.target.checked;refresh()};$('#ql-code').onchange=e=>{withQR=e.target.checked;refresh()};$('#ql-region').onchange=e=>{region=e.target.value;refresh()};$('#ql-owned').onchange=e=>{onlyOwned=e.target.checked;renderList()};$('#ql-system').value=initial?platform(initial):'';
$('#ql-system').onchange=renderList;
$('#ql-search').oninput=e=>{search=e.target.value;renderList()};$('#ql-all').onclick=()=>{selected=new Set(catalogue.filter(c=>qlMatches(c)&&owned(c)).map(c=>c.id));renderList();refresh()};$('#ql-clear').onclick=()=>{selected.clear();renderList();refresh()};$('#ql-print').onclick=()=>window.print();$('#ql-calibrate').onclick=()=>{if($('#ql-calibrate').dataset.active){delete $('#ql-calibrate').dataset.active;$('#ql-calibrate').textContent='Test 50 mm';refresh();return}$('#ql-calibrate').dataset.active='1';$('#ql-calibrate').textContent='Retour aux modèles';$('#ql-output').innerHTML=svg(note('Calibration · mesure les côtés du carré après impression.')+r(10,15,50,50,'none','#000',.2)+txt(35,42,'50 × 50 mm',3,'#222',700,'middle'));$('#ql-print').disabled=false;$('#ql-pages').textContent='Planche de calibration : imprime puis mesure le carré.'};renderList();config();
})();
