/* Nintendo Retro Museum — discovery and exhibition */
(()=>{
'use strict';
const q=new URLSearchParams(location.search), isRec=q.has('recommandations'), isMuseum=q.has('musee');
const rules=[
 ['RPG tactique',/tactical (role.playing|rpg)|rpg tactique|strategy rpg/],
 ['RPG',/rpg|role.playing|jeu de r[oô]le/],
 ['Plateformes',/platform|plate.?forme/],
 ['Action-aventure',/action.adventure|action.aventure|metroidvania/],
 ['Beat ’em all',/beat.?em|beat.?them|brawler|hack.and.slash/],
 ['Combat',/fighting|combat/],
 ['Tir / Shoot ’em up',/shoot|tir |shmup/],
 ['Stratégie',/strateg|strat[ée]gi|tactiqu/],
 ['Course',/racing|course|kart/],
 ['Sport',/sport|football|basket|tennis|golf|baseball/],
 ['Réflexion',/puzzle|r[ée]flexion|casse.t[êe]te|board game|jeu de plateau|quiz/],
 ['Simulation',/simulat/],
 ['Arcade',/arcade/],
 ['Aventure',/adventure|aventure/],
 ['Musique / Rythme',/music|rhythm|rythme/],
 ['Horreur',/horror|horreur/],
 ['Fantasy',/fantasy|fantastique/],
 ['Science-fiction',/science.fiction|sci.fi/],
 ['Action',/action/]
];
const names=rules.map(r=>r[0]);
function normalizePrefs(d){return {likes:[...new Set((Array.isArray(d?.likes)?d.likes:[]).filter(x=>names.includes(x)))],hidden:[...new Set((Array.isArray(d?.hidden)?d.hidden:[]).filter(id=>GBA_BY_ID.has(id)))]}}
const prior=gbaSanitize;
gbaSanitize=function(d){return {...prior(d),discovery:normalizePrefs(d?.discovery)}};
gbaUser={...gbaUser,discovery:normalizePrefs(read(GBA_USER_KEY,{})?.discovery)};
const prefs=()=>normalizePrefs(gbaUser.discovery);
const put=p=>gbaSave({...gbaUser,discovery:normalizePrefs(p)});
const detail=c=>'?titre='+encodeURIComponent(c.id);
const exhibit=c=>'?musee='+encodeURIComponent(c.id);
const tags=c=>{
 const d=euCached(c),b=euBase(c),t=window.GBA_TECH?.[c.id]||{};
 const raw=[b.genre,...(b.owned?genreTypes(b.owned):[]),...(d.genres||[]),...(d.originalGenres||[]),...(t.genres||[]),...(t.themes||[])].join(' ').toLowerCase();
 return names.filter((n,i)=>rules[i][1].test(raw));
};
function critic(c){
 if(c.system){const d=euCached(c);return d.score?{value:d.score,label:'IGDB',url:d.source}:null}
 const r=gbaCritics(c);for(const [k,max,label] of [['mc',100,'Metacritic'],['gr',100,'GameRankings'],['ign',10,'IGN'],['famitsu',40,'Famitsu'],['chirimen',100,'Chirimen']]){if(gbaValidScore(r[k]?.v,max))return {value:r[k].v/max*100,label,url:r[k].url}}return null;
}
function profile(){
 const p=prefs(),weights={},examples={},counts={rated:0,owned:0,wished:0};
 for(const n of p.likes)weights[n]=8;
 for(const c of GBA_CATALOGUE){
  const n=gbaMyRating(c),owned=!!euOwned(c),wish=gbaWished(c.id),ts=tags(c);let w=0;
  if(owned)counts.owned++;if(wish)counts.wished++;
  if(n!=null){counts.rated++;w=n>=7?(n-6)*2:n<=5?(n-6)*1.5:0}else if(owned)w=.7;else if(wish)w=1.5;
  for(const t of ts){weights[t]=(weights[t]||0)+w;if(n>=7&&(!examples[t]||examples[t].note<n))examples[t]={title:c.title,note:n}}
 }
 return {p,weights,examples,counts};
}
function ranked(options={}){
 const pr=profile(),rows=[];
 for(const c of GBA_CATALOGUE){
  if(options.system&&platform(c)!==options.system)continue;
  if(euOwned(c)||pr.p.hidden.includes(c.id)||(!options.wish&&gbaWished(c.id))||(gbaMyRating(c)!=null&&gbaMyRating(c)<=5)|| (options.zone&&!c.regions.includes(options.zone)))continue;
  const ts=tags(c),matches=ts.filter(t=>(pr.weights[t]||0)>0).sort((a,b)=>pr.weights[b]-pr.weights[a]),cr=critic(c);
  if(options.genre&&!ts.includes(options.genre))continue;
  const positive=matches.slice(0,3).reduce((s,t)=>s+Math.log1p(pr.weights[t])*3,0);
  const negative=ts.reduce((s,t)=>s+Math.min(0,pr.weights[t]||0),0);
  let value=(options.explore?positive*.35:positive)+negative*.35+(cr?(cr.value-65)/9:0);
  if(options.explore)value+=matches.length?0:3;
  const relevant=matches.find(t=>pr.p.likes.includes(t)),sample=matches.find(t=>pr.examples[t]),reason=relevant?'Genre choisi : '+relevant:sample?'Comme '+pr.examples[sample].title+' ('+pr.examples[sample].note+'/10) · '+sample:matches.length?'Genre présent dans tes listes : '+matches[0]:cr?'Critique documentée · '+cr.label+' '+Math.round(cr.value)+'/100':'À découvrir dans le catalogue';
  rows.push({c,ts,cr,value,reason});
 }
 rows.sort((a,b)=>b.value-a.value||a.c.title.localeCompare(b.c.title,'fr'));
 // Diversity: interleave the leading genres without discarding any games.
 const result=[],used={};while(rows.length&&result.length<150){let best=0,bv=-Infinity;for(let i=0;i<Math.min(rows.length,80);i++){const r=rows[i],v=r.value-(used[r.ts[0]||'?']||0)*1.6;if(v>bv){bv=v;best=i}}const r=rows.splice(best,1)[0];result.push(r);const key=r.ts[0]||'?';used[key]=(used[key]||0)+1}
 return result.concat(rows);
}
const cover=(c,big=false)=>gbaExternalCover(c,big)||euWikiPhoto(c,euCached(c),big);
function image(c,big=false){const pic=cover(c,big);return pic?.url?'<img loading="'+(big?'eager':'lazy')+'" src="'+esc(pic.url)+'" alt="'+esc(c.title)+'" '+(big?'':'onerror="this.hidden=true"')+'>':'<div class="md-noimg">GAME BOY ADVANCE</div>'}
const chips=ts=>ts.map(t=>'<span class="score-chip">'+esc(t)+'</span>').join('');
const $=s=>document.querySelector(s);
const CSS='.md-nav{white-space:nowrap}.md-nav[aria-current=page]{background:#fff!important;color:#49329a!important;border-color:#fff!important}.md-hero{padding:30px 0 15px}.md-hero h1{font-size:clamp(2rem,4vw,3.8rem);margin:0 0 12px}.md-kicker{color:#947dff;font-weight:800;letter-spacing:.13em;text-transform:uppercase;font-size:.73rem}.md-filters{display:flex;flex-wrap:wrap;gap:12px;align-items:end;margin:18px 0}.md-filters label{min-width:125px}.md-chips{display:flex;flex-wrap:wrap;gap:8px}.md-chips button[aria-pressed=true]{background:#7654d9;color:white;border-color:#a391ff}.md-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:18px;margin:20px 0}.md-card{overflow:hidden;border:1px solid var(--border,#5e527e);border-radius:16px;background:var(--panel,#25223d);display:flex;flex-direction:column}.md-card-media{display:grid;place-items:center;aspect-ratio:1.55;background:#171426;padding:12px}.md-card-media img{width:100%;height:100%;object-fit:contain;min-height:0}.md-card-body{padding:15px;display:grid;gap:10px;flex:1}.md-card h3{margin:0}.md-reason{color:inherit;font-size:.9rem;opacity:.85}.md-noimg{color:#b4a1f0;font-weight:900;text-align:center;letter-spacing:.08em}.md-card-footer{display:flex;flex-wrap:wrap;gap:6px;align-self:end}.md-stat{font-size:.9rem;opacity:.8}.md-museum{background:radial-gradient(ellipse at 12% 0%,#3b2865 0,#171426 48%,#100e19 100%);color:#f5f2ff;border-radius:20px;padding:clamp(16px,3vw,40px);min-height:80vh}.md-museum h1{font-size:clamp(2rem,4.7vw,4.7rem);line-height:1.06;margin:12px 0}.md-museum a{color:#c4b5ff}.md-museum button,.md-museum select{background:#28213f;color:#fff;border:1px solid #665491;border-radius:10px;padding:10px}.md-museum-toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:20px}.md-museum-stage{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:clamp(20px,4vw,64px);align-items:center}.md-museum-media{background:#100e18;min-height:240px;padding:18px;border:1px solid #69548d;border-radius:16px;text-align:center;display:grid;place-items:center}.md-museum-media img{max-width:100%;max-height:62vh;object-fit:contain}.md-museum .gba-gameplay-host{width:100%}.md-museum .gba-gameplay-links{font-size:.85rem;margin:10px 0}.md-museum-footer{margin:24px 0;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px}.md-museum-sections{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:14px}.md-museum-section{border:1px solid #57476f;border-radius:14px;padding:20px;background:#1f1930}.md-museum-section h2{margin-top:0;font-size:1.3rem}.md-museum-section p{line-height:1.65}.md-museum.md-full{position:fixed;inset:0;z-index:99999;overflow:auto;border-radius:0}.md-museum:fullscreen{overflow:auto;border-radius:0}.md-gallery{display:flex;flex-wrap:wrap;gap:10px}.md-gallery img{width:130px;height:110px;object-fit:contain;border-radius:8px;background:#110d1b}.md-prevnext{display:flex;gap:8px}.md-museum .score-chip{color:#e0d6ff;background:#34294b}.md-museum details summary{cursor:pointer}.md-museum .md-stat{color:#ddd2fa}@media(max-width:720px){.md-museum-stage{grid-template-columns:1fr}.md-museum-media img{max-height:48vh}.md-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.md-card-body{padding:10px}.md-card-footer button{font-size:.8rem}.md-museum h1{font-size:2.4rem}}@media(max-width:380px){.md-grid{grid-template-columns:1fr}}';
const style=document.createElement('style');style.textContent=CSS;document.head.appendChild(style);

let opts={system:'',zone:'',genre:'',wish:false,explore:false},limit=18;
function renderRec(){
 const p=profile(),rows=ranked(opts);
 app.innerHTML='<section class="md-hero"><div class="md-kicker">Nintendo Retro Museum · Découverte</div><h1>Pour moi</h1><p>Des jeux que tu pourrais aimer, parmi les titres que tu ne possèdes pas encore.</p><div class="md-stat">'+p.counts.rated+' jeux notés · '+p.counts.owned+' titres possédés · '+p.counts.wished+' envies</div></section><section class="panel"><h2>Mes goûts</h2><p>Choisis les genres que tu apprécies. Tes notes et ta collection affinent aussi les suggestions.</p><div class="md-chips">'+names.map(n=>'<button data-md-like="'+esc(n)+'" aria-pressed="'+p.p.likes.includes(n)+'">'+esc(n)+'</button>').join('')+'</div><p class="md-stat">Les jeux sans genre documenté restent accessibles mais ne peuvent pas être rapprochés de tes goûts. '+(p.p.hidden.length?'<button id="md-reset">Réafficher les '+p.p.hidden.length+' titres masqués</button>':'')+'</p></section><div class="md-filters"><label>Console<select id="md-system"><option value="">Toutes</option>'+['gb','gbc','gba','nes','snes','fds'].map(id=>'<option value="'+id+'" '+(opts.system===id?'selected':'')+'>'+platforms[id]+'</option>').join('')+'</select></label><label>Région<select id="md-zone"><option value="">Toutes</option>'+GBA_ZONES.map(z=>'<option value="'+z+'" '+(opts.zone===z?'selected':'')+'>'+esc(GBA_ZONE_LABEL[z])+'</option>').join('')+'</select></label><label>Genre<select id="md-genre"><option value="">Tous</option>'+names.map(n=>'<option '+(opts.genre===n?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label><label><input id="md-wish" type="checkbox" '+(opts.wish?'checked':'')+'> Inclure ma liste d’achat</label><label><input id="md-explore" type="checkbox" '+(opts.explore?'checked':'')+'> Hors de mes habitudes</label></div><div class="md-stat">'+rows.length+' titres éligibles · classement personnalisé</div><div class="md-grid">'+rows.slice(0,limit).map(r=>'<article class="md-card"><a class="md-card-media" href="'+detail(r.c)+'">'+image(r.c)+'</a><div class="md-card-body"><h3><a href="'+detail(r.c)+'">'+esc(r.c.title)+'</a></h3><div class="md-stat">'+platforms[platform(r.c)]+' · '+esc(r.c.year||'Année inconnue')+' · '+gbaZones(r.c).map(z=>GBA_ZONE_SHORT[z]).join(' / ')+'</div><div class="md-chips">'+chips(r.ts.slice(0,3))+'</div><div class="md-reason">'+esc(r.reason)+'</div><div class="md-card-footer">'+gbaWishButton(r.c.id)+' <button data-md-hide="'+esc(r.c.id)+'" title="Masquer cette recommandation">Masquer</button><a href="'+exhibit(r.c)+'">Musée</a></div></div></article>').join('')+'</div>'+(rows.length===0?'<p>Aucun titre pour ces filtres. Essaie une autre région ou un autre genre.</p>':'')+(rows.length>limit?'<button id="md-more">Afficher 18 autres jeux</button>':'');
 document.querySelectorAll('[data-md-like]').forEach(b=>b.onclick=()=>{const p=prefs(),n=b.dataset.mdLike;p.likes=p.likes.includes(n)?p.likes.filter(x=>x!==n):[...p.likes,n];if(put(p)){limit=18;renderRec()}});
 document.querySelectorAll('[data-md-hide]').forEach(b=>b.onclick=()=>{const p=prefs();p.hidden.push(b.dataset.mdHide);if(put(p))renderRec()});
 if($('#md-reset'))$('#md-reset').onclick=()=>{if(put({...prefs(),hidden:[]}))renderRec()};
 for(const [id,k] of [['system','system'],['zone','zone'],['genre','genre'],['wish','wish'],['explore','explore']])$('#md-'+id).onchange=e=>{opts[k]=e.target.type==='checkbox'?e.target.checked:e.target.value;limit=18;renderRec()};
 if($('#md-more'))$('#md-more').onclick=()=>{limit+=18;renderRec()};
 gbaBindWishlist(renderRec);
}
let tour='all',current=q.get('musee'),full=false;
function tourGames(){
 let list=GBA_CATALOGUE.slice();
 if(tour==='collection')list=list.filter(c=>euOwned(c));
 else if(tour==='wish')list=list.filter(c=>gbaWished(c.id));
 else if(tour==='rec')return ranked().map(r=>r.c);
 else if(tour.startsWith('genre:'))list=list.filter(c=>tags(c).includes(tour.slice(6)));
 return list.sort((a,b)=>(a.year||9999)-(b.year||9999)||a.title.localeCompare(b.title,'fr'));
}
function archive(c,kind){return 'https://archive.org/search?query='+encodeURIComponent('"'+c.title+'" "'+platforms[platform(c)]+'" '+kind)}
function renderMuseum(){
 if(gbaGameplayCleanup)gbaGameplayCleanup();
 const list=tourGames(),idx=Math.max(0,list.findIndex(c=>c.id===current)),c=list[idx];
 const options=[['all','Catalogue chronologique'],['collection','Ma collection'],['wish','À acheter'],['rec','Mes recommandations'],...names.map(n=>['genre:'+n,n])];
 const toolbar='<div class="md-museum-toolbar"><a href="?catalogue=world">← Catalogue</a><label>Parcours <select id="md-tour">'+options.map(([k,v])=>'<option value="'+esc(k)+'" '+(tour===k?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label><button id="md-full">'+(full?'Quitter le plein écran':'Plein écran')+'</button></div>';
 const el=$('#md-museum');if(!el){app.innerHTML='<section id="md-museum" class="md-museum"></section>'}
 const root=$('#md-museum');root.innerHTML=toolbar;
 if(c){
  current=c.id;history.replaceState(null,'',exhibit(c));
  const d=euCached(c),b=euBase(c),pic=cover(c,true),r=critic(c),note=gbaMyRating(c),g=euOwned(c),ts=tags(c),tech=window.GBA_TECH?.[c.id]||{};
  const display=pic?.url?'<img src="'+esc(pic.url)+'" alt="'+esc(c.title)+'">':image(c,true);
  const gallery=euOwnedList(c).flatMap(x=>[x.image,...(x.extraImages||[])]).filter(x=>typeof x==='string'&&(/^(images\/|https:\/\/|data:image\/)/.test(x)));
  const link=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+'</a>';
  const syn=b.synopsis||d.synopsis||d.intro,game=b.gameplay||d.gameplay;
  root.innerHTML+= '<div class="md-museum-stage"><div><div class="md-museum-media">'+gbaGameplayMarkup(c,c.title,display)+'</div>'+(pic?.caption?'<p class="md-stat">'+esc(pic.caption)+(pic.source?' · '+link(pic.source,pic.sourceLabel||'Source'):'')+'</p>':'')+'</div><div><div class="md-kicker">Mode Musée · '+esc(c.year||'Date non renseignée')+'</div><h1>'+esc(c.title)+'</h1>'+(c.original&&c.original!==c.title?'<p>'+esc(c.original)+'</p>':'')+'<div class="md-chips">'+chips([...gbaZones(c).map(z=>GBA_ZONE_LABEL[z]),...ts])+'</div><p>'+[c.developer&&'Développement : '+c.developer,c.publisher&&'Édition : '+c.publisher].filter(Boolean).map(esc).join(' · ')+'</p>'+(r?'<p>'+esc(r.label)+' <b>'+Math.round(r.value)+'/100</b> (normalisé)</p>':'')+(note!=null?'<p>Ma note : <b>'+note+'/10</b></p>':'')+(g?'<p>✓ Dans ma collection</p>':'')+'<p><a href="'+detail(c)+'">Voir la fiche complète →</a></p>'+gbaWishButton(c.id)+'</div></div><div class="md-museum-footer"><div class="md-prevnext"><button id="md-prev" '+(list.length<2?'disabled':'')+'>← Précédent</button><button id="md-next" '+(list.length<2?'disabled':'')+'>Suivant →</button><button id="md-random">Random</button></div><div class="md-stat">'+(idx+1)+' / '+list.length+' · flèches du clavier pour naviguer</div></div><div class="md-museum-sections"><article class="md-museum-section"><h2>Synopsis</h2>'+(b.synopsis?'<p>'+esc(b.synopsis)+'</p>':syn?tvSystems[c.system]?frenchParagraphs(syn)+(d.notice?'<small>'+noticeCredit(d.notice)+'</small>':d.french&&!d.adapted&&!d.reviewed?'<small>Traduction automatique · IGDB</small>':''):euExcerpt(syn,d.synopsisSource||d.article):'<p>Synopsis non documenté.</p>')+'</article><article class="md-museum-section"><h2>Gameplay</h2>'+(b.gameplay?'<p>'+esc(b.gameplay)+'</p>':game?euExcerpt(game,d.gameplaySource||d.article):'<p>Description non documentée.</p>')+'</article><article class="md-museum-section"><h2>Archives à explorer</h2><p>Rechercher des documents d’époque (résultats non vérifiés).</p><ul><li>'+link(archive(c,'manual'),'Notices et manuels')+'</li><li>'+link(archive(c,'magazine'),'Magazines et tests d’époque')+'</li><li>'+link(archive(c,'advertisement'),'Publicités et affiches')+'</li><li>'+link(euWikiSearch(c),'Documentation Wikipédia')+'</li></ul></article>'+(gallery.length?'<article class="md-museum-section"><h2>Mes exemplaires</h2><div class="md-gallery">'+[...new Set(gallery)].map(u=>'<img src="'+esc(u)+'" alt="Photo de ma cartouche" loading="lazy">').join('')+'</div></article>':'')+'</div><details class="md-museum-section" style="margin-top:16px"><summary>Critiques et réception</summary>'+gbaDeepCritiques(c,d)+'</details>';
  $('#md-prev').onclick=()=>step(-1);$('#md-next').onclick=()=>step(1);
  $('#md-random').onclick=()=>{current=list[(idx+1+Math.floor(Math.random()*Math.max(1,list.length-1)))%list.length].id;renderMuseum()};
  gbaBindWishlist(()=>renderMuseum());gbaBindGameplay(c);
 }else root.innerHTML+='<h1>Ce parcours est vide</h1><p>Sélectionne un autre parcours pour continuer la visite.</p>';
 $('#md-tour').onchange=e=>{tour=e.target.value;current='';renderMuseum()};
 $('#md-full').onclick=async()=>{if(full){full=false;root.classList.remove('md-full');if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{});$('#md-full').textContent='Plein écran'}else{full=true;try{if(root.requestFullscreen)await root.requestFullscreen();else root.classList.add('md-full')}catch{root.classList.add('md-full')}$('#md-full').textContent='Quitter le plein écran'}};
 root.classList.toggle('md-full',full&&!document.fullscreenElement);
}
function step(n){const l=tourGames();if(!l.length)return;const i=Math.max(0,l.findIndex(c=>c.id===current));current=l[(i+n+l.length)%l.length].id;renderMuseum()}
function nav(){
 const n=document.querySelector('header .nav-link:last-child');
 if(n&&!document.querySelector('#md-nav'))n.insertAdjacentHTML('beforebegin','<a class="nav-link md-nav" id="md-nav" href="?recommandations=1" '+(isRec?'aria-current="page"':'')+'>Pour moi</a><a class="nav-link md-nav" href="?musee=1" '+(isMuseum?'aria-current="page"':'')+'>Mode Musée</a>');
}
nav();
if(isRec)renderRec();else if(isMuseum){renderMuseum();
 document.addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA|BUTTON|A/.test(e.target?.tagName||''))return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}else if(e.key==='Escape'&&full){full=false;$('#md-museum')?.classList.remove('md-full');if($('#md-full'))$('#md-full').textContent='Plein écran'}});
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&full){full=false;if($('#md-full'))$('#md-full').textContent='Plein écran'}});
}else{
 function inject(){const c=GBA_BY_ID.get(q.get('titre'));if(!c||$('#md-entry'))return;const h=app.querySelector('h1');if(h)h.insertAdjacentHTML('afterend','<p id="md-entry"><a class="button" href="'+exhibit(c)+'">Mode Musée</a></p>')}
 inject();new MutationObserver(inject).observe(app,{childList:true});
}
window.addEventListener?.('storage',e=>{if(e.key===GBA_USER_KEY){gbaUser=gbaSanitize(read(GBA_USER_KEY,{}));if(isRec)renderRec();else if(isMuseum)renderMuseum()}});
})();
