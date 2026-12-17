"use strict";
const app=document.querySelector('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const usd=n=>n==null?'—':Number(n).toLocaleString('fr-FR',{style:'currency',currency:'USD',currencyDisplay:'code',maximumFractionDigits:2});
const money=n=>n==null?'—':Number(n).toLocaleString('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:2});
const fmtDate=s=>{const d=new Date(s+'T12:00:00');return isNaN(d)?s:d.toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'})};
const today=()=>{const t=new Date();return [t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-')};
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const save=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v));return true}catch{return false}};
let overrides=read('gbaMuseum.games.v2',{});
let localPrices=read('gbaMuseum.prices.v2',{});
const remote=window.GBA_PRICE_DATA||{series:{},status:{}};
const pcRemote=window.GBA_PC_DATA||{series:{},references:{},status:{}};
let localPC=read('gbaMuseum.pc.v3',{});
let allGames=[];

// Typologie éditoriale v3.1 : genre principal puis genres/éléments secondaires.
const GBA_GAME_TYPES = {
  "001": [
    "RPG / JRPG",
    "RPG au tour par tour",
    "Capture de créatures"
  ],
  "002": [
    "RPG / JRPG",
    "RPG au tour par tour",
    "Capture de créatures"
  ],
  "003": [
    "RPG / JRPG",
    "RPG au tour par tour",
    "Capture de créatures"
  ],
  "004": [
    "RPG / JRPG",
    "RPG au tour par tour",
    "Capture de créatures"
  ],
  "005": [
    "Action-plateformes 2D",
    "Beat ’em all",
    "Combat en duel"
  ],
  "006": [
    "Action-aventure",
    "Énigmes",
    "Exploration en vue de dessus"
  ],
  "007": [
    "FPS",
    "Tir à la première personne"
  ],
  "008": [
    "FPS",
    "Tir à la première personne"
  ],
  "009": [
    "Metroidvania",
    "Action-plateformes 2D",
    "Exploration"
  ],
  "010": [
    "Combat 2D",
    "Combat en duel"
  ],
  "011": [
    "Plateformes 2D",
    "Énigmes"
  ],
  "012": [
    "Plateformes 2D",
    "Action-plateformes 2D"
  ],
  "013": [
    "Plateformes 2D"
  ],
  "014": [
    "Plateformes 2D",
    "Énigmes"
  ],
  "015": [
    "Plateformes 2D"
  ],
  "016": [
    "Course de karts",
    "Course arcade"
  ],
  "017": [
    "Action-RPG",
    "Exploration en vue de dessus"
  ],
  "018": [
    "Action-plateformes 2D",
    "Combat"
  ],
  "019": [
    "Action-plateformes 2D",
    "Combat"
  ],
  "020": [
    "Beat ’em all",
    "Combat 2D"
  ],
  "021": [
    "Beat ’em all",
    "Vue isométrique"
  ],
  "022": [
    "Action-aventure",
    "Action-plateformes 2D",
    "Conduite / pilotage",
    "Énigmes"
  ],
  "023": [
    "Action-aventure",
    "Missions de Zords"
  ],
  "024": [
    "Action-RPG",
    "Vue isométrique"
  ],
  "025": [
    "Stratégie au tour par tour",
    "Tactique"
  ],
  "026": [
    "Stratégie en temps réel (RTS)",
    "Gestion de troupes"
  ],
  "027": [
    "Beat ’em all",
    "Musou",
    "Tactique"
  ],
  "028": [
    "Aventure",
    "Énigmes",
    "Exploration en vue de dessus"
  ],
  "029": [
    "Shoot ’em up",
    "Tir à écran fixe",
    "Arcade"
  ],
  "030": [
    "Arcade",
    "Labyrinthe"
  ],
  "031": [
    "Compilation",
    "Action-aventure",
    "Plateformes 2D"
  ],
  "032": [
    "Sport",
    "Football"
  ],
  "033": [
    "Jeu de plateau",
    "Stratégie légère",
    "Éléments de RPG"
  ],
  "034": [
    "RPG / JRPG",
    "Aventure",
    "Exploration"
  ],
  "035": [
    "Jeu de plateau",
    "RPG / JRPG"
  ],
  "036": [
    "Action-plateformes 2D",
    "Combat"
  ],
  "037": [
    "Action-plateformes 2D",
    "Combat"
  ],
  "038": [
    "RPG tactique",
    "Stratégie au tour par tour"
  ],
  "039": [
    "Micro-jeux",
    "Arcade",
    "Contrôle par mouvement"
  ],
  "040": [
    "Action-plateformes 2D",
    "Infiltration",
    "Énigmes",
    "Beat ’em all"
  ],
  "041": [
    "Beat ’em all",
    "Action-plateformes 2D",
    "Énigmes"
  ]
};
function genreTypes(g){
 const custom=Array.isArray(g.types)?g.types.map(v=>String(v).trim()).filter(Boolean):[];
 return [...new Set(custom.length?custom:(GBA_GAME_TYPES[g.id]||[g.genre||'À renseigner']))];
}
function genreBadges(g){
 const ts=genreTypes(g);
 return '<div class="score-chips" style="margin:8px 0 16px" aria-label="Type de jeu">'+ts.map((t,i)=>'<span class="score-chip">'+(i===0?'<b>'+esc(t)+'</b>':esc(t))+'</span>').join('')+'</div>';
}
function genreOptions(g){
 const ts=genreTypes(g), result=[g.genre,...ts];
 // Keep broad filters useful across hybrid genres.
 if(ts.some(t=>t.includes('RPG')))result.push('RPG');
 if(ts.some(t=>t.toLowerCase().includes('plateformes')))result.push('Plateformes');
 if(ts.some(t=>t.toLowerCase().includes('stratégie')))result.push('Stratégie');
 if(ts.some(t=>t.toLowerCase().includes('plateau')))result.push('Jeu de plateau');
 return [...new Set(result.filter(Boolean))];
}

function mergeGames(){allGames=games.map(g=>({...g,...(overrides[g.id]||{})}));for(const g of Object.values(overrides))if(!games.some(x=>x.id===g.id))allGames.push(g)}
mergeGames();
const clean=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const url=g=>location.href.split('?')[0].split('#')[0]+'?jeu='+encodeURIComponent(g.id);
const edition=g=>({'Japon':'JAP JP','USA':'USA NTSC','France':'FR français','Europe':'PAL EUR'})[g.region]||'';
const query=g=>[g.ebayQuery||g.title,'GBA',g.region==='Japon'?'JAP':g.region==='USA'?'USA':g.region==='France'?'FR':g.region==='Europe'?'PAL':''].filter(Boolean).join(' ');
const ebay=g=>'https://www.ebay.fr/sch/i.html?_nkw='+encodeURIComponent(query(g))+'&_sacat=139973&LH_BIN=1&LH_ItemCondition=3000&_sop=12';
const sold=g=>ebay(g)+'&LH_Sold=1&LH_Complete=1';
const wiki=g=>'https://fr.wikipedia.org/w/index.php?search='+encodeURIComponent(g.title+' jeu vidéo');
const pricechart=g=>g.pcUrl||'https://www.pricecharting.com/search-products?q='+encodeURIComponent((g.pcTitle||g.title)+' '+(g.region==='Japon'?'JP GameBoy Advance':g.region==='USA'?'GameBoy Advance':'PAL GameBoy Advance'))+'&type=prices';
function points(g){
 const byDate={};
 for(const p of [...(remote.series?.[g.id]||[]),...(localPrices[g.id]||[])])if(p&&/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&Number.isFinite(p.avg)&&p.avg>0&&p.count>=1&&p.count<=10)byDate[p.date]=p;
 return Object.values(byDate).sort((a,b)=>a.date.localeCompare(b.date))
}
const latest=g=>points(g).at(-1);
function pcPoints(g){const byDate={};for(const p of [...(pcRemote.series?.[g.id]||[]),...(localPC[g.id]||[])])if(p&&/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&Number.isFinite(p.avg)&&p.avg>0)byDate[p.date]=p;return Object.values(byDate).sort((a,b)=>a.date.localeCompare(b.date))}
const pcLatest=g=>pcPoints(g).at(-1);
const pcReference=g=>pcLatest(g)||pcRemote.references?.[g.id];
const pcLabel=p=>!p?'Cote non relevée':p.source==='archive'?'Index ancien · '+p.age:p.source==='api'?'API PriceCharting · '+fmtDate(p.date):p.source==='manual'?'Relevé manuel · '+fmtDate(p.date):'Index public · '+fmtDate(p.date);
const grURL='https://gr.blade.sk/';
const score=(x,suffix)=>x==null?'—':Number(x).toLocaleString('fr-FR',{maximumFractionDigits:2})+suffix;
function scoreBadges(g){const cr=gbaCriticsFor(g);return '<div class="score-chips"><span class="score-chip" title="Metascore GBA">MC <b>'+score(g.metacritic??cr.mc?.v,'')+'</b></span><span class="score-chip" title="GameRankings, archive 2019">GR <b>'+score(cr.gr?.v??g.grScore,'%')+'</b></span>'+gbaRatingChip(g)+'</div>'}
function ratings(g){const cr=gbaCriticsFor(g);return '<section class="panel ratings"><h2>Accueil critique</h2><div class="ratings-grid"><div><small>Metacritic · critiques</small><strong>'+score(cr.mc?.v??g.metacritic,'/100')+'</strong><p class="tiny muted">'+esc(cr.mc?.label||g.metacriticNote||(g.metacritic==null?'Aucune note GBA vérifiée':'Metascore GBA'))+'</p>'+((cr.mc?.url||g.metacriticUrl)?'<a class="button" href="'+esc(cr.mc?.url||g.metacriticUrl)+'" target="_blank" rel="noopener">Source</a>':'')+'</div><div><small>GameRankings · archive 2019</small><strong>'+score(cr.gr?.v??g.grScore,'%')+'</strong><p class="tiny muted">'+esc(cr.gr?.label||(g.grReviews?g.grReviews+' critiques agrégées':g.grScore!=null?'Score archivé':'Aucune note GBA vérifiée'))+'</p><a class="button" href="'+esc(cr.gr?.url||grURL)+'" target="_blank" rel="noopener">Source / archive</a></div></div>'+(g.ratingsNote?'<p class="notice">'+esc(g.ratingsNote)+'</p>':'')+(g.id==='031'?'<p class="muted">Les deux jeux de cette compilation sont évalués séparément ; aucune moyenne artificielle n’a été créée.</p>':'')+'</section>'}
function pcMarket(g){let p=pcReference(g),hist=pcPoints(g).slice(-12).reverse();return '<section class="market panel"><h2>PriceCharting · cote de référence</h2><div class="market-top"><div><div class="market-value">'+usd(p?.avg)+'</div><p class="'+trendClass(g,'pc')+'">'+esc(trendText(g,'pc'))+'</p><small>'+esc(pcLabel(p))+'</small>'+(p?.source==='archive'?'<p class="notice">Cotation d’un index antérieur ; date exacte inconnue. Non incluse dans la courbe ni le total.</p>':'')+'</div><div>'+chart(g,false,'pc')+'</div></div><p class="muted">Cartouche seule (loose), région '+esc(g.pcConsole||'à confirmer')+'. Prix PriceCharting calculé à partir de ventes conclues ; montant en dollars US. La cote suppose un exemplaire standard, sans correction pour l’état particulier de ta cartouche.</p><div class="actions"><a class="button primary" href="'+esc(pricechart(g))+'" target="_blank" rel="noopener">Voir PriceCharting et son historique</a>'+(p?.url?'<a class="button" href="'+esc(p.url)+'" target="_blank" rel="noopener">Source du relevé</a>':'')+'</div><details><summary>Enregistrer une cote PriceCharting</summary><p class="muted">Sur PriceCharting, sélectionne la région correcte et la valeur Loose en USD ; entre le montant affiché et la date de consultation. Aucun abonnement nécessaire pour un relevé manuel.</p><form id="pc-form"><div class="price-inputs"><label>Date<input id="pc-date" type="date" max="'+today()+'" value="'+today()+'" required></label><label>Prix en USD<input id="pc-price" inputmode="decimal" placeholder="USD" required></label></div><button class="primary" type="submit">Enregistrer la cote</button> <button type="button" id="export-pc-detail">Exporter pricecharting.js</button><p class="message" id="pc-message"></p></form></details><details><summary>Historique PriceCharting ('+hist.length+(pcPoints(g).length>12?' derniers':'')+')</summary>'+(hist.length?'<table class="history"><thead><tr><th>Date</th><th>Cote</th><th>Source</th></tr></thead><tbody>'+hist.map(x=>'<tr><td>'+esc(fmtDate(x.date))+'</td><td>'+usd(x.avg)+'</td><td>'+esc(pcLabel(x))+'</td></tr>').join('')+'</tbody></table>':'<p class="muted">Aucune observation datée.</p>')+'</details></section>'}

const value=g=>latest(g)?.avg??g.value??null;
const age=p=>Math.max(0,Math.floor((new Date(today())-new Date(p.date))/86400000));
function recent(g,kind='ebay'){let until=new Date(today());let start=new Date(until-55*86400000);return (kind==='pc'?pcPoints(g):points(g)).filter(p=>new Date(p.date)>=start&&new Date(p.date)<=until)}
function trend(g,kind='ebay'){let p=recent(g,kind);if(p.length<2)return null;return (p.at(-1).avg/p[0].avg-1)*100}
function trendText(g,kind='ebay'){let t=trend(g,kind);return t===null?'Historique à constituer':(t>0?'+':'')+t.toLocaleString('fr-FR',{maximumFractionDigits:1})+' % sur la période'}
function trendClass(g,kind='ebay'){const t=trend(g,kind);return t===null||t===0?'muted':t>0?'up':'down'}
function source(p){return p.source==='ebay'?'eBay automatique':'Relevé manuel eBay'}
function status(g){let p=latest(g);return p?(p.count<10?'Partiel · ':'')+p.count+'/10 annonces'+(age(p)>7?' · ancien':''):g.value!=null?'Estimation initiale':'Pas de cote'}
function chart(g,small=false,kind='ebay'){
 const p=recent(g,kind);const n=p.length;
 if(!n)return small?'<span class="flat">—</span>':'<div class="chart-empty">Aucune observation datée enregistrée.<br>La courbe se construira après les premiers relevés.</div>';
 const W=small?100:440,H=small?44:180,L=small?3:47,R=small?3:18,T=small?5:12,B=small?5:30;
 const values=p.map(q=>q.avg);let min=Math.min(...values),max=Math.max(...values);if(min===max){min=Math.max(0,min-1);max+=1}else{const pad=(max-min)*.12;min=Math.max(0,min-pad);max+=pad}
 const start=Date.parse(p[0].date),end=Date.parse(p.at(-1).date);
 const x=q=>n===1?W/2:L+(Date.parse(q.date)-start)/(end-start)*(W-L-R);
 const y=q=>T+(max-q.avg)/(max-min)*(H-T-B);
 const color=trend(g,kind)<0?'#ffacb3':'#80dac0';
 const line=p.map(q=>x(q).toFixed(2)+','+y(q).toFixed(2)).join(' ');
 let marks=small?'':[0,.5,1].map(f=>{let v=min+(max-min)*f,yy=T+(1-f)*(H-T-B);return '<line x1="'+L+'" y1="'+yy+'" x2="'+(W-R)+'" y2="'+yy+'" stroke="#424c65" stroke-dasharray="3 4"/><text x="'+(L-6)+'" y="'+(yy+4)+'" text-anchor="end" fill="#a9b0c9" font-size="12">'+esc(Math.round(v))+(kind==='pc'?' $':' €')+'</text>'}).join('');
 if(!small){marks+='<text x="'+L+'" y="'+(H-5)+'" fill="#a9b0c9" font-size="12">'+esc(fmtDate(p[0].date))+'</text>';if(n>1)marks+='<text x="'+(W-R)+'" y="'+(H-5)+'" text-anchor="end" fill="#a9b0c9" font-size="12">'+esc(fmtDate(p.at(-1).date))+'</text>'}
 return '<svg class="'+(small?'spark':'chart')+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(trendText(g,kind))+'">'+marks+(n>1?'<polyline points="'+line+'" fill="none" stroke="'+color+'" stroke-width="'+(small?2.8:3)+'" stroke-linecap="round" stroke-linejoin="round"/>':'')+p.map(q=>'<circle cx="'+x(q)+'" cy="'+y(q)+'" r="'+(small?2.5:3.5)+'" fill="'+color+'"><title>'+esc(fmtDate(q.date)+' : '+(kind==='pc'?usd(q.avg):money(q.avg)+' ('+q.count+'/10)'))+'</title></circle>').join('')+'</svg>'
}
function imageMarkup(g){return g.image?'<img loading="lazy" src="'+esc(g.image)+'" alt="'+esc('Photo de '+g.title)+'">':'<div class="placeholder">Photo à ajouter</div>'}
function download(name,content){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/javascript;charset=utf-8'}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function exportGames(){download('games.js','const games = '+JSON.stringify(allGames,null,2)+';\n')}
function exportPrices(){const series={...remote.series};for(const g of allGames){let p=points(g);if(p.length)series[g.id]=p}download('prices.js','window.GBA_PRICE_DATA = '+JSON.stringify({...remote,schema:1,series},null,2)+';\n')}
function exportPC(){const series={...pcRemote.series};for(const g of allGames){let p=pcPoints(g);if(p.length)series[g.id]=p}download('pricecharting.js','window.GBA_PC_DATA = '+JSON.stringify({...pcRemote,schema:1,series},null,2)+';\n')}
function renderHome(){
 let observed=allGames.filter(g=>latest(g)).length,pcObserved=allGames.filter(g=>pcLatest(g)).length,pcTotal=allGames.reduce((a,g)=>a+(pcLatest(g)?.avg||0),0);let total=allGames.reduce((s,g)=>s+(value(g)||0),0),missing=allGames.filter(g=>value(g)==null).length;
 app.innerHTML='<section class="hero"><div><h1>Ma collection</h1><p class="muted">Les cartouches, leur histoire et leur valeur.</p></div><div class="actions"><a href="?catalogue=world" class="button">Catalogue mondial</a><button id="add" class="primary">+ Ajouter un jeu</button></div></section><section class="stats"><div class="stat"><small>Références</small><strong>'+allGames.length+'</strong><small>Game Boy Advance</small></div><div class="stat"><small>Total indicatif € (eBay / anciennes estimations)</small><strong>'+money(total)+'</strong><small>'+missing+' sans estimation</small></div><div class="stat"><small>PriceCharting · relevés datés</small><strong>'+usd(pcTotal)+'</strong><small>'+pcObserved+' / '+allGames.length+' références</small></div><div class="stat"><small>Suivi eBay</small><strong>'+observed+' / '+allGames.length+'</strong><small>Avec relevés de prix</small></div></section><p class="notice">PriceCharting (USD) et eBay (EUR) sont deux cotations indépendantes. Les anciens index non datés ne comptent pas dans le total PriceCharting. Les courbes affichent uniquement des observations réelles.</p><div class="controls"><input id="q" placeholder="Rechercher un jeu…" aria-label="Rechercher un jeu"><select id="r" aria-label="Région"><option value="">Toutes régions</option>'+[...new Set(allGames.map(g=>g.region))].map(r=>'<option>'+esc(r)+'</option>').join('')+'</select><select id="genre" aria-label="Genre"><option value="">Tous les genres</option>'+[...new Set(allGames.flatMap(genreOptions))].sort((a,b)=>a.localeCompare(b,'fr')).map(r=>'<option>'+esc(r)+'</option>').join('')+'</select><select id="sort" aria-label="Trier"><option value="title">Titre A–Z</option><option value="pc">Cote PriceCharting décroissante</option><option value="value">Valeur eBay / estimée décroissante</option><option value="mc">Metacritic décroissant</option><option value="gr">GameRankings décroissant</option><option value="mine">Ma note décroissante</option><option value="year">Année</option></select></div><p class="count" id="count"></p><div class="grid" id="list"></div><details class="panel form-section"><summary>Sauvegarde et partage de mes modifications</summary><p class="muted">Tes ajouts manuels sont enregistrés sur cet appareil. Pour les partager avec ton iPhone, télécharge les fichiers modifiés et remplace-les sur ton hébergement GitHub Pages.</p><div class="actions" style="margin-top:12px"><button id="export-games">Exporter games.js</button><button id="export-prices">Exporter prices.js</button><button id="export-pc">Exporter pricecharting.js</button></div></details>'+gbaBackupUI()+'<div id="editor"></div>';
 gbaBindBackup();
 const filters=()=>{let q=clean(document.querySelector('#q').value),r=document.querySelector('#r').value,ge=document.querySelector('#genre').value,s=document.querySelector('#sort').value;let shown=allGames.filter(g=>clean(g.title+' '+(g.ebayQuery||'')+' '+genreOptions(g).join(' ')).includes(q)&&(!r||g.region===r)&&(!ge||genreOptions(g).includes(ge))).sort((a,b)=>s==='pc'?(pcReference(b)?.avg??-1)-(pcReference(a)?.avg??-1):s==='mc'?(b.metacritic??gbaCriticsFor(b).mc?.v??-1)-(a.metacritic??gbaCriticsFor(a).mc?.v??-1):s==='gr'?(b.grScore??gbaCriticsFor(b).gr?.v??-1)-(a.grScore??gbaCriticsFor(a).gr?.v??-1):s==='mine'?(gbaMyRating(b)??-1)-(gbaMyRating(a)??-1):s==='value'?(value(b)??-1)-(value(a)??-1):s==='year'?a.year-b.year:a.title.localeCompare(b.title,'fr'));document.querySelector('#count').textContent=shown.length+' jeu'+(shown.length!==1?'x':'');document.querySelector('#list').innerHTML=shown.length?shown.map(g=>'<a class="game" href="?jeu='+encodeURIComponent(g.id)+'"><div class="game-media">'+imageMarkup(g)+'</div><div class="game-content"><span class="meta">'+esc(g.region)+' · '+esc(g.year)+' · '+esc(genreTypes(g)[0])+'</span><h2>'+esc(g.title)+'</h2><div class="game-price"><div><strong>'+usd(pcReference(g)?.avg)+'</strong><small>PriceCharting · '+esc(pcLabel(pcReference(g)))+'</small></div>'+chart(g,true,'pc')+'</div><div class="game-price secondary-price"><div><strong>'+money(value(g))+'</strong><small>eBay · '+esc(status(g))+'</small></div>'+chart(g,true)+'</div>'+scoreBadges(g)+'</div></a>').join(''):'<p class="no-results">Aucun jeu ne correspond.</p>'};
 document.querySelectorAll('.controls input,.controls select').forEach(e=>e.addEventListener('input',filters));filters();
 document.querySelector('#add').onclick=()=>editor(null);document.querySelector('#export-games').onclick=exportGames;document.querySelector('#export-prices').onclick=exportPrices;document.querySelector('#export-pc').onclick=exportPC
}
function renderDetail(g){
 const p=latest(g),ps=points(g),hist=ps.slice(-12).reverse();
 app.innerHTML='<a class="back" href="index.html">‹ Retour à la collection</a><section class="detail-head"><div class="panel photo-panel">'+imageMarkup(g)+(g.extraImages||[]).map(x=>'<img loading="lazy" src="'+esc(x)+'" alt="Autre photo de '+esc(g.title)+'">').join('')+'<small>Photographie de la collection'+(g.note?' · '+esc(g.note):'')+'</small></div><div class="info"><span class="meta">GAME BOY ADVANCE · '+esc(g.region)+'</span><h1>'+esc(g.title)+'</h1><div class="synopsis"><h2>Type de jeu</h2>'+genreBadges(g)+'<h2>Synopsis</h2><p>'+esc(g.synopsis||'Synopsis à compléter.')+'</p></div><dl class="fields"><div><dt>Année</dt><dd>'+esc(g.year||'—')+'</dd></div><div><dt>Langue</dt><dd>'+esc(g.language||'À vérifier')+'</dd></div><div><dt>État</dt><dd>'+esc(g.condition)+'</dd></div><div><dt>Référence cartouche</dt><dd>'+esc(g.code||'À renseigner')+'</dd></div><div><dt>Prix d’achat</dt><dd>'+money(g.purchase)+'</dd></div></dl><div class="actions"><button class="primary" id="copy">Copier le lien QR</button><button id="edit">Modifier la fiche</button>'+(GBA_BY_ID.has(gbaGameKey(g))?gbaWishButton(gbaGameKey(g)):'')+'</div><p class="muted tiny" id="copy-status"></p><div class="actions"><a class="button" href="'+esc(wiki(g))+'" target="_blank" rel="noopener">Wikipédia</a><a class="button" href="'+esc(pricechart(g))+'" target="_blank" rel="noopener">PriceCharting</a></div></div></section>'+ratings(g)+gbaMyRatingPanel(g)+pcMarket(g)+'<section class="market panel"><h2>Cote eBay · cartouche seule</h2><div class="market-top"><div><div class="market-value">'+money(value(g))+'</div><p class="'+trendClass(g)+'">'+esc(trendText(g))+'</p><small>'+ (p?esc(source(p)+' · '+fmtDate(p.date)+' · '+p.count+'/10'):'Ancienne estimation, non vérifiée sur eBay')+'</small>'+(p&&age(p)>7?'<p class="notice">Dernier relevé datant de plus de 7 jours.</p>':'')+'</div><div>'+chart(g)+'</div></div><p class="muted">Moyenne arithmétique des 10 premières annonces comparables, classées par pertinence. Prix affichés hors port, en euros, non prix de vente conclus. Si moins de 10 annonces correspondent, le relevé est partiel.</p><p class="notice">'+(remote.status?.[g.id]?.state==='insufficient'?'Dernière recherche automatique : aucun résultat comparable. Le dernier relevé valide est conservé.':p?'Courbe : jusqu’aux 8 dernières semaines, selon les relevés réellement disponibles.':'Aucun historique eBay n’a encore été relevé. La courbe apparaîtra au fil des relevés.')+'</p><div class="actions"><a class="button primary" href="'+esc(ebay(g))+'" target="_blank" rel="noopener">Voir les annonces eBay</a><a class="button" href="'+esc(sold(g))+'" target="_blank" rel="noopener">Ventes terminées</a></div><details><summary>Enregistrer un relevé manuel</summary><p class="muted">Ouvre eBay, élimine les lots, reproductions, boîtes seules, jeux complets et éditions différentes. Saisis les prix hors port des 10 premières annonces restantes. Tu peux en saisir moins si nécessaire.</p><form id="price-form"><label>Date du relevé<input type="date" id="obs-date" max="'+today()+'" value="'+today()+'" required></label><div class="price-inputs">'+Array.from({length:10},(_,i)=>'<label>Annonce '+(i+1)+'<input type="text" inputmode="decimal" placeholder="€" class="obs-price" aria-label="Prix annonce '+(i+1)+'"></label>').join('')+'</div><button class="primary" type="submit">Calculer et enregistrer</button> <button type="button" id="export-price-detail">Exporter prices.js</button><p class="message" id="obs-message"></p></form></details><details><summary>Historique des relevés ('+ps.length+')</summary>'+(hist.length?'<table class="history"><thead><tr><th>Date</th><th>Moyenne</th><th>Échantillon</th><th>Source</th></tr></thead><tbody>'+hist.map(x=>'<tr><td>'+esc(fmtDate(x.date))+'</td><td>'+money(x.avg)+'</td><td>'+x.count+'/10</td><td>'+esc(source(x))+'</td></tr>').join('')+'</tbody></table>':'<p class="muted">Aucune observation.</p>')+'</details></section><div id="editor"></div>';
 gbaBindWishlist();gbaBindRating(g);
 document.querySelector('#copy').onclick=async()=>{let link=url(g);let st=document.querySelector('#copy-status');if(location.protocol==='file:'){st.textContent='Ce lien est local. Publie d’abord le site pour créer un QR code accessible sur iPhone.';return}try{await navigator.clipboard.writeText(link);st.textContent='Lien copié.'}catch{st.textContent=link}};
 document.querySelector('#export-pc-detail').onclick=exportPC;
 document.querySelector('#pc-form').onsubmit=e=>{e.preventDefault();let avg=Number(document.querySelector('#pc-price').value.trim().replace(',','.')),date=document.querySelector('#pc-date').value,msg=document.querySelector('#pc-message');if(!Number.isFinite(avg)||avg<=0||!date||date>today()){msg.textContent='Saisis un prix strictement positif et une date valide.';return}avg=Math.round(avg*100)/100;localPC={...localPC,[g.id]:[...(localPC[g.id]||[]).filter(p=>p.date!==date),{date,avg,source:'manual',url:pricechart(g)}]};if(!save('gbaMuseum.pc.v3',localPC)){msg.textContent='Stockage local indisponible : exporte le fichier pour conserver le relevé.';return}renderDetail(g);document.querySelector('#pc-form').closest('details').open=true;document.querySelector('#pc-message').textContent='Cote enregistrée : '+usd(avg)};
 document.querySelector('#edit').onclick=()=>editor(g);document.querySelector('#export-price-detail').onclick=exportPrices;
 document.querySelector('#price-form').onsubmit=e=>{e.preventDefault();let fields=[...document.querySelectorAll('.obs-price')].map(e=>e.value.trim()).filter(Boolean),v=fields.map(x=>Number(x.replace(',','.'))),date=document.querySelector('#obs-date').value,msg=document.querySelector('#obs-message');if(!v.length||v.some(x=>!Number.isFinite(x)||x<=0)||!date||date>today()){msg.textContent='Saisis des prix strictement positifs et une date valide.';msg.classList.add('error');return}const avg=Math.round(v.reduce((a,b)=>a+b,0)/v.length*100)/100;let old=localPrices[g.id]||[];localPrices={...localPrices,[g.id]:[...old.filter(x=>x.date!==date),{date,avg,count:v.length,source:'manual'}]};if(!save('gbaMuseum.prices.v2',localPrices)){msg.textContent='Stockage local indisponible : exporte immédiatement prices.js pour conserver ce relevé.';msg.classList.add('error');return}renderDetail(g);document.querySelector('#price-form').closest('details').open=true;document.querySelector('#obs-message').textContent='Relevé enregistré : '+money(avg)+' ('+v.length+'/10).'}
}
function editor(g,isNew=false){
 let host=document.querySelector('#editor'),original=g||{},photo=original.image||'';
 host.innerHTML='<section class="panel form-section"><h2>'+(g&&!isNew?'Modifier la fiche':'Ajouter un jeu')+'</h2><form id="game-form" class="form-grid"><label class="full">Titre<input name="title" value="'+esc(original.title)+'" required></label><label>Année<input name="year" type="number" min="1980" max="2100" value="'+esc(original.year)+'" required></label><label>Genre général<input name="genre" value="'+esc(original.genre)+'" required></label><label class="full">Type de jeu (genre principal puis types secondaires, séparés par des virgules)<input name="types" value="'+esc(g?genreTypes(original).join(', '):'')+'" placeholder="Ex. RPG tactique, Stratégie au tour par tour"></label><label>Région<select name="region">'+['Europe','France','Japon','USA','À vérifier'].map(r=>'<option'+(r===original.region?' selected':'')+'>'+r+'</option>').join('')+'</select></label><label>Langue<input name="language" value="'+esc(original.language)+'"></label><label>État<input name="condition" value="'+esc(original.condition||'Cartouche seule')+'"></label><label>Référence cartouche<input name="code" value="'+esc(original.code)+'"></label><label>Prix d’achat (€)<input name="purchase" type="number" step=".01" min="0" value="'+esc(original.purchase)+'"></label><label>Estimation initiale (€)<input name="value" type="number" step=".01" min="0" value="'+esc(original.value)+'"></label><label class="full">Synopsis<textarea rows="4" name="synopsis">'+esc(original.synopsis) +'</textarea></label><label class="full">Photo de la cartouche<input id="photo" type="file" accept="image/*"><small>Une photo JPEG, PNG ou WebP est intégrée à la fiche et à sa miniature.</small></label><div id="photo-preview" class="full"></div><label>Metacritic /100<input type="number" name="metacritic" min="0" max="100" value="'+esc(original.metacritic)+'"></label><label>GameRankings %<input type="number" name="grScore" step="0.01" min="0" max="100" value="'+esc(original.grScore)+'"></label><label class="full">Lien PriceCharting (URL exacte du jeu)<input type="url" name="pcUrl" value="'+esc(original.pcUrl)+'"></label><label class="full">Nom exact dans PriceCharting (optionnel, pour l’API)<input name="pcTitle" value="'+esc(original.pcTitle)+'"></label><label class="full">Mots-clés eBay (titre précis)<input name="ebayQuery" value="'+esc(original.ebayQuery||original.title)+'"></label><div class="actions full"><button type="submit" class="primary">Enregistrer la fiche</button><button type="button" id="cancel-edit">Annuler</button></div><p class="message full" id="edit-message"></p></form></section>';
 document.querySelector('#cancel-edit').onclick=()=>host.replaceChildren();
 const preview=()=>document.querySelector('#photo-preview').innerHTML=photo?'<img style="max-width:240px;border-radius:8px" src="'+esc(photo)+'" alt="Aperçu de la photo">':'';
 preview();host.scrollIntoView({behavior:'smooth'});
 document.querySelector('#photo').onchange=e=>{const f=e.target.files[0];if(!f)return;const im=new Image();let u=URL.createObjectURL(f);im.onload=()=>{const c=document.createElement('canvas'),s=Math.min(1,800/Math.max(im.width,im.height));c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);photo=c.toDataURL('image/jpeg',.78);URL.revokeObjectURL(u);preview()};im.onerror=()=>{URL.revokeObjectURL(u);document.querySelector('#edit-message').textContent='Image illisible. Essaie un JPEG ou PNG.'};im.src=u};
 document.querySelector('#game-form').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target),get=n=>String(f.get(n)||'').trim(),num=n=>get(n)===''?null:Number(get(n));let id=g?.id||String(Math.max(0,...allGames.map(g=>Number(g.id)||0))+1).padStart(3,'0');let updated={...original,id,title:get('title'),year:num('year'),genre:get('genre'),region:get('region'),language:get('language'),condition:get('condition'),code:get('code'),purchase:num('purchase'),value:num('value'),desc:original.desc||'',types:get('types').split(',').map(t=>t.trim()).filter(Boolean),synopsis:get('synopsis'),metacritic:num('metacritic'),grScore:num('grScore'),pcUrl:get('pcUrl'),pcTitle:get('pcTitle'),pcConsole:({'Japon':'JP GameBoy Advance','USA':'GameBoy Advance','France':'PAL GameBoy Advance','Europe':'PAL GameBoy Advance'})[get('region')]||null,image:photo,ebayQuery:get('ebayQuery')||get('title')};if(g&&!isNew&&updated.metacritic!==original.metacritic){updated.metacriticNote='Note modifiée manuellement';updated.metacriticUrl=null}if(g&&!isNew&&updated.grScore!==original.grScore){updated.grReviews=null;updated.ratingsNote='Note GameRankings modifiée manuellement.'}if(updated.pcTitle!==original.pcTitle||updated.pcConsole!==original.pcConsole)delete updated.pcId;if(!g||isNew||updated.ebayQuery!==original.ebayQuery||updated.title!==original.title){updated.ebayRequired='';updated.ebayExclude=''}let next={...overrides,[id]:updated};if(!save('gbaMuseum.games.v2',next)){document.querySelector('#edit-message').textContent='Impossible d’enregistrer sur cet appareil (espace insuffisant). Essaie une photo plus légère.';return}overrides=next;mergeGames();location.href='?jeu='+encodeURIComponent(id)}
}


const GBA_CATALOGUE = [
["eu-001","Majesco's Sport Pack","3-in-1 Sports Pack: Paintball Splat! / Dodgeball Dodge This! / Big Alley Bowling",["3-in-1 Sports Pack: Paintball Splat! / Dodgeball Dodge This! / Big Alley Bowling"],2005,2006,"Skyworks Technologies","Majesco",["NA","EU"],{"NA":2005,"EU":2006},{"EU":"Majesco's Sport Pack","NA":"3-in-1 Sports Pack: Paintball Splat! / Dodgeball Dodge This! / Big Alley Bowling"}],
["eu-002","007: Everything or Nothing","",["James Bond? 007: Everything or Nothing","007: Quitte ou Double","007: Alles oder Nichts"],2003,2003,"Griptonite Games","Electronic Arts",["JP","NA","EU"],{"NA":2003,"EU":2003,"JP":2004},{"EU":"007: Everything or Nothing","NA":"007: Everything or Nothing","JP":"James Bond? 007: Everything or Nothing"}],
["eu-003","007: Nightfire","",[],2003,2003,"JV Games Inc.","Electronic Arts",["NA","EU"],{"NA":2003,"EU":2003},{"EU":"007: Nightfire","NA":"007: Nightfire"}],
["eu-004","A Sound of Thunder","",[],2004,2004,"Möbius Entertainment","BAM! Entertainment",["NA","EU"],{"EU":2004,"NA":2005},{"EU":"A Sound of Thunder","NA":"A Sound of Thunder"}],
["eu-005","Ace Combat Advance","",[],2005,2006,"HumanSoft","Namco, Atari Europe",["NA","EU"],{"NA":2005,"EU":2006},{"EU":"Ace Combat Advance","NA":"Ace Combat Advance"}],
["eu-006","Ace Lightning","",[],2002,2002,"Tiertex Design Studios","BBC Multimedia",["EU"],{"EU":2002},{"EU":"Ace Lightning"}],
["eu-007","Action Man: Robot Atak","",[],2004,2004,"Magic Pockets","Atari Europe",["EU"],{"EU":2004},{"EU":"Action Man: Robot Atak"}],
["world-001","Activision Anthology","",[],2003,null,"Aspyr","Aspyr",["NA"],{"NA":2003},{"NA":"Activision Anthology"}],
["eu-008","Advance Guardian Heroes","",[],2004,2005,"Treasure Co. Ltd","Ubisoft",["JP","NA","EU","AU"],{"NA":2004,"JP":2004,"AU":2005,"EU":2005},{"EU":"Advance Guardian Heroes","NA":"Advance Guardian Heroes","JP":"Advance Guardian Heroes"}],
["eu-009","Advance Wars","",["Game Boy Wars Advance & Game Boy Wars Advance 2"],2001,2002,"Intelligent Systems","Nintendo",["JP","NA","EU","AU"],{"NA":2001,"EU":2002,"JP":2004},{"EU":"Advance Wars","NA":"Advance Wars","JP":"Game Boy Wars Advance & Game Boy Wars Advance 2"}],
["eu-010","Advance Wars 2: Black Hole Rising","",["Game Boy Wars Advance & Game Boy Wars Advance 2"],2003,2003,"Intelligent Systems","Nintendo",["JP","NA","EU","AU"],{"NA":2003,"EU":2003,"JP":2004},{"EU":"Advance Wars 2: Black Hole Rising","NA":"Advance Wars 2: Black Hole Rising","JP":"Game Boy Wars Advance & Game Boy Wars Advance 2"}],
["world-002","Adventure of Tokyo Disney Sea","",[],2001,null,"Konami","Konami",["JP"],{"JP":2001},{"JP":"Adventure of Tokyo Disney Sea"}],
["eu-011","The Adventures of Jimmy Neutron vs. Jimmy Negatron","",[],2002,null,"HumanSoft","THQ",["NA","EU"],{"NA":2002},{"EU":"The Adventures of Jimmy Neutron vs. Jimmy Negatron","NA":"The Adventures of Jimmy Neutron vs. Jimmy Negatron"}],
["eu-012","The Adventures of Jimmy Neutron Boy Genius: Attack of the Twonkies","",["Jimmy Neutron un Garçon Génial: L'Attaque des Twonkies"],2004,null,"Tantalus","THQ",["NA","EU","AU"],{"NA":2004},{"EU":"The Adventures of Jimmy Neutron Boy Genius: Attack of the Twonkies","NA":"The Adventures of Jimmy Neutron Boy Genius: Attack of the Twonkies"}],
["eu-013","The Adventures of Jimmy Neutron Boy Genius: Jet Fusion","",[],2003,null,"Helixe","THQ",["NA","EU","AU"],{"NA":2003},{"EU":"The Adventures of Jimmy Neutron Boy Genius: Jet Fusion","NA":"The Adventures of Jimmy Neutron Boy Genius: Jet Fusion"}],
["eu-014","Aero the Acro-Bat: Rascal Rival Revenge","",["Acrobat Kid"],2002,null,"Atomic Planet","Metro3D",["JP","NA","EU"],{"NA":2002},{"EU":"Aero the Acro-Bat: Rascal Rival Revenge","NA":"Aero the Acro-Bat: Rascal Rival Revenge","JP":"Acrobat Kid"}],
["eu-015","Agassi Tennis Generation","",[],2003,null,"Aqua Pacific","DreamCatcher Interactive",["NA","EU"],{"NA":2003},{"EU":"Agassi Tennis Generation","NA":"Agassi Tennis Generation"}],
["eu-016","Agent Hugo: Roborumble","",[],2007,2007,"Program-Ace","ITE Media",["EU"],{"EU":2007},{"EU":"Agent Hugo: Roborumble"}],
["world-003","Aggravation","",[],2005,null,"Gravity-I","DSI Games",["NA"],{"NA":2005},{"NA":"Aggravation"}],
["world-004","Sorry","",[],2005,null,"Gravity-I","DSI Games",["NA"],{"NA":2005},{"NA":"Sorry"}],
["world-005","Scrabble Junior","",[],2005,null,"Gravity-I","DSI Games",["NA"],{"NA":2005},{"NA":"Scrabble Junior"}],
["eu-017","Aggressive Inline","",[],2002,null,"Full Fat","Acclaim Entertainment",["NA","EU"],{"NA":2002},{"EU":"Aggressive Inline","NA":"Aggressive Inline"}],
["eu-018","Deadly Skies","AirForce Delta Storm",["AirForce Delta Storm","Airforce Delta II"],2002,2002,"Mobile21","Konami",["JP","NA","EU"],{"NA":2002,"JP":2002,"EU":2002},{"EU":"Deadly Skies","NA":"AirForce Delta Storm","JP":"Airforce Delta II"}],
["world-006","Aka-chan Dōbutsuen","",[],2004,null,"","TDK Core",["JP"],{"JP":2004},{"JP":"Aka-chan Dōbutsuen"}],
["world-007","Akagi: Yami ni Maiorita Tensai","",[],2006,null,"Culture Brain","Culture Brain",["JP"],{"JP":2006},{"JP":"Akagi: Yami ni Maiorita Tensai"}],
["world-008","Aleck Bordon Adventure: Tower and Shaft Advance","",[],2004,null,"Aruze","Aruze",["JP"],{"JP":2004},{"JP":"Aleck Bordon Adventure: Tower and Shaft Advance"}],
["eu-019","Total Soccer Manager","Alex Ferguson's Player Manager 2002",["Alex Ferguson's Player Manager 2002","Guy Roux Manager 2002"],2002,2002,"Exient Entertainment","Ubi Soft",["EU"],{"EU":2002},{"EU":"Total Soccer Manager"}],
["eu-020","Alex Rider: Stormbreaker","",[],2006,2006,"Razorback Developments","THQ",["NA","EU"],{"EU":2006,"NA":2006},{"EU":"Alex Rider: Stormbreaker","NA":"Alex Rider: Stormbreaker"}],
["eu-021","Alienators: Evolution Continues","",[],2001,null,"Digital Eclipse","Activision",["NA","EU"],{"NA":2001},{"EU":"Alienators: Evolution Continues","NA":"Alienators: Evolution Continues"}],
["eu-022","Alien Hominid","",[],2006,2006,"Tuna","Zoo Digital Publishing",["EU","AU"],{"EU":2006},{"EU":"Alien Hominid"}],
["eu-023","All Grown Up!: Express Yourself","",["Razbitume! — Restez Branches!"],2004,null,"Altron","THQ",["NA","EU"],{"NA":2004},{"EU":"Razbitume! — Restez Branches!","NA":"All Grown Up!: Express Yourself"}],
["world-009","All-Star Baseball 2003","",[],2002,null,"Software Creations","Acclaim Entertainment",["NA"],{"NA":2002},{"NA":"All-Star Baseball 2003"}],
["world-010","All-Star Baseball 2004","",[],2003,null,"Acclaim Studios Manchester","Acclaim Entertainment",["NA"],{"NA":2003},{"NA":"All-Star Baseball 2004"}],
["eu-024","Altered Beast: Guardian of the Realms","",[],2002,null,"3d6 Games","Sega / THQ",["NA","EU"],{"NA":2002},{"EU":"Altered Beast: Guardian of the Realms","NA":"Altered Beast: Guardian of the Realms"}],
["world-011","The Amazing Virtual Sea-Monkeys","",[],2002,null,"Elo Interactive","Conspiracy Entertainment",["NA"],{"NA":2002},{"NA":"The Amazing Virtual Sea-Monkeys"}],
["eu-025","Super Black Bass Advance","American Bass Challenge",["American Bass Challenge"],2001,null,"Starfish","Ubi Soft",["JP","NA","EU"],{"NA":2001},{"EU":"Super Black Bass Advance","NA":"American Bass Challenge","JP":"Super Black Bass Advance"}],
["eu-026","Pop Idol","American Idol",["American Idol","Deutschland sucht den Superstar"],2003,null,"Rockstar Leeds","Codemasters",["NA","EU"],{"NA":2003},{"EU":"Pop Idol","NA":"American Idol"}],
["eu-027","An American Tail: Fievel's Gold Rush","",["Fievel et le Trésor Perdu","Feivel der Mauswanderer und der Verborgene Schatz"],2002,null,"Hokus-Pokus","Conspiracy Entertainment",["NA","EU"],{"NA":2002},{"EU":"An American Tail: Fievel's Gold Rush","NA":"An American Tail: Fievel's Gold Rush"}],
["world-012","Angel Collection - Mezase! Gakuen no Fashion Leader","",[],2004,null,"Gakken","MTO",["JP"],{"JP":2004},{"JP":"Angel Collection - Mezase! Gakuen no Fashion Leader"}],
["world-013","Angel Collection 2: Pichimo Ni Narou","",[],2004,null,"Gakken","MTO",["JP"],{"JP":2004},{"JP":"Angel Collection 2: Pichimo Ni Narou"}],
["world-014","Angelique","",[],2002,null,"Ruby Party","Koei",["JP"],{"JP":2002},{"JP":"Angelique"}],
["world-015","Animal Mania: Dokidoki Aishou Check","",[],2002,null,"Jupiter","Konami",["JP"],{"JP":2002},{"JP":"Animal Mania: Dokidoki Aishou Check"}],
["eu-028","Animal Snap: Rescue Them 2 by 2","",[],2003,null,"Awesome Developments","Ignition Entertainment",["NA","EU"],{"NA":2003},{"EU":"Animal Snap: Rescue Them 2 by 2","NA":"Animal Snap: Rescue Them 2 by 2"}],
["world-016","Animal Yokochou: Doki*Doki Kyushutsu Daisakusen! no Maki","",[],2005,null,"","Konami",["JP"],{"JP":2005},{"JP":"Animal Yokochou: Doki*Doki Kyushutsu Daisakusen! no Maki"}],
["world-017","Animal Yokochou: Doki Doki Shinkyuu Shiken! no Kan","",[],2006,null,"Konami","Konami",["JP"],{"JP":2006},{"JP":"Animal Yokochou: Doki Doki Shinkyuu Shiken! no Kan"}],
["eu-029","Animaniacs: Lights, Camera, Action!","",[],2005,2005,"Warthog","Ignition Entertainment",["EU"],{"EU":2005},{"EU":"Animaniacs: Lights, Camera, Action!"}],
["eu-030","The Ant Bully","",["Lucas Fourmi Malgré Lui"],2006,null,"Artificial Mind and Movement","Midway Games",["NA","EU"],{"NA":2006},{"EU":"The Ant Bully","NA":"The Ant Bully"}],
["eu-031","Antz Extreme Racing","",["Fourmiz Extreme Racing"],2002,null,"Magic Pockets","Light & Shadow Production",["NA","EU"],{"NA":2002},{"EU":"Antz Extreme Racing","NA":"Antz Extreme Racing"}],
["world-018","Ao Zora to Nakama Tachi: Yume no Bouken","",[],2002,null,"MTO","MTO",["JP"],{"JP":2002},{"JP":"Ao Zora to Nakama Tachi: Yume no Bouken"}],
["world-019","Archer Maclean's 3D Pool","",[],2004,null,"Awesome Productions","Ignition Entertainment",["NA"],{"NA":2004},{"NA":"Archer Maclean's 3D Pool"}],
["world-020","Arctic Tale","",[],2007,null,"Atomic Planet","DSI Games",["NA"],{"NA":2007},{"NA":"Arctic Tale"}],
["eu-032","Army Men Advance","",[],2001,null,"DC Studios","The 3DO Company",["NA","EU"],{"NA":2001},{"EU":"Army Men Advance","NA":"Army Men Advance"}],
["eu-033","Army Men: Operation Green","",[],2001,null,"Pocket Studios","The 3DO Company",["NA","EU"],{"NA":2001},{"EU":"Army Men: Operation Green","NA":"Army Men: Operation Green"}],
["world-021","Army Men: Turf Wars","",[],2002,null,"Möbius Entertainment","The 3DO Company",["NA"],{"NA":2002},{"NA":"Army Men: Turf Wars"}],
["eu-034","Around the World in 80 Days","",["Le Tour du Monde en 80 Jours"],2004,null,"Saffire","Hip Games",["NA","EU"],{"NA":2004},{"EU":"Around the World in 80 Days","NA":"Around the World in 80 Days"}],
["eu-035","Arthur and The Minimoys","Arthur and the Invisibles",["Arthur and the Invisibles","Arthur et Les Minimoys","Arthur e il Popolo dei Minimei"],2007,null,"Mistic Software","Atari Europe",["NA","EU","AU"],{"NA":2007},{"EU":"Arthur and The Minimoys","NA":"Arthur and the Invisibles"}],
["world-022","Ashita no Joe Makkani Moeagare!","",[],2003,null,"Konami","Konami",["JP"],{"JP":2003},{"JP":"Ashita no Joe Makkani Moeagare!"}],
["eu-036","Asterix & Obelix: Bash Them All!","",["Asterix & Obelix: Paf! Par Toutatis!","Asterix & Obelix: Jetzt Geht's Rund!"],2002,2002,"Bit Managers","Infogrames Europe",["EU"],{"EU":2002},{"EU":"Asterix & Obelix: Bash Them All!"}],
["eu-037","Asterix & Obelix XXL","",[],2004,2004,"V3D Production","Atari Europe",["EU"],{"EU":2004},{"EU":"Asterix & Obelix XXL"}],
["eu-038","Asteroids / Pong / Yars' Revenge","",[],2005,null,"ECI Interactive","DSI Games",["NA","EU"],{"NA":2005},{"EU":"Asteroids / Pong / Yars' Revenge","NA":"Asteroids / Pong / Yars' Revenge"}],
["eu-039","Astro Boy: Omega Factor","",["Astro Boy: Tetsuwan Atom"],2003,null,"Hitmaker","Sega",["JP","NA","EU"],{"JP":2003},{"EU":"Astro Boy: Omega Factor","NA":"Astro Boy: Omega Factor","JP":"Astro Boy: Tetsuwan Atom"}],
["eu-040","Atari Anniversary Advance","",[],2002,2003,"Digital Eclipse","Infogrames",["NA","EU","AU"],{"NA":2002,"AU":2002,"EU":2003},{"EU":"Atari Anniversary Advance","NA":"Atari Anniversary Advance"}],
["eu-041","Atomic Betty","",[],2005,null,"Big Blue Bubble","Namco Atari Europe",["NA","EU"],{"NA":2005},{"EU":"Atomic Betty","NA":"Atomic Betty"}],
["eu-042","ATV: Quad Power Racing","",[],2002,null,"Climax","Acclaim Entertainment",["NA","EU"],{"NA":2002},{"EU":"ATV: Quad Power Racing","NA":"ATV: Quad Power Racing"}],
["eu-043","ATV: Thunder Ridge Riders","",[],2006,null,"SkyRiver Studios","DSI Games",["NA","EU"],{"NA":2006},{"EU":"ATV: Thunder Ridge Riders","NA":"ATV: Thunder Ridge Riders"}],
["eu-044","Avatar: The Legend of Aang","Avatar: The Last Airbender",["Avatar: The Last Airbender","Avatar: Le Dernier Maître de l'Air","Avatar: Der Herr der Elemente"],2006,null,"Halfbrick","THQ",["NA","EU"],{"NA":2006},{"EU":"Avatar: The Legend of Aang","NA":"Avatar: The Last Airbender"}],
["eu-045","Avatar: The Legend of Aang - The Burning Earth","Avatar: The Last Airbender – The Burning Earth",["Avatar: The Last Airbender – The Burning Earth","Avatar: Der Herr der Elemente - Die Erde Brennt"],2007,null,"Halfbrick","THQ",["NA","EU"],{"NA":2007},{"EU":"Avatar: The Legend of Aang - The Burning Earth","NA":"Avatar: The Last Airbender – The Burning Earth"}],
["world-023","Azumanga Daioh Advance","",[],2003,null,"TOSE","King Records",["JP"],{"JP":2003},{"JP":"Azumanga Daioh Advance"}],
["eu-046","Babar: To the Rescue","",["Babar à la rescousse"],2006,null,"Sirius Software","The Game Factory",["NA","EU"],{"NA":2006},{"EU":"Babar: To the Rescue","NA":"Babar: To the Rescue"}],
["eu-047","Back to Stone","",[],2006,null,"Hidden Floor","Q3 Entertainment ^{NA} / Neko Entertainment ^{PAL}",["NA","EU"],{},{"EU":"Back to Stone","NA":"Back to Stone"}],
["eu-048","Back Track","",[],2001,2001,"JV Games","Telegames",["NA","EU"],{"NA":2001,"EU":2001},{"EU":"Back Track","NA":"Back Track"}],
["world-024","Backyard Baseball","",[],2003,null,"Game Brains","Infogrames",["NA"],{"NA":2003},{"NA":"Backyard Baseball"}],
["world-025","Backyard Baseball 2006","",[],2005,null,"Game Brains","Atari",["NA"],{"NA":2005},{"NA":"Backyard Baseball 2006"}],
["world-026","Backyard Basketball","",[],2004,null,"Mistic Software","Atari",["NA"],{"NA":2004},{"NA":"Backyard Basketball"}],
["world-027","Backyard Football","",[],2002,null,"Torus Games","Infogrames",["NA"],{"NA":2002},{"NA":"Backyard Football"}],
["world-028","Backyard Football 2006","",[],2005,null,"Torus Games","Atari",["NA"],{"NA":2005},{"NA":"Backyard Football 2006"}],
["world-029","Backyard Hockey","",[],2003,null,"Mistic Software","Atari",["NA"],{"NA":2003},{"NA":"Backyard Hockey"}],
["world-030","Backyard Skateboarding","",[],2005,null,"Full Fat","Atari",["NA"],{"NA":2005},{"NA":"Backyard Skateboarding"}],
["world-031","Backyard Sports: Baseball 2007","",[],2006,null,"Game Brains","Atari",["NA"],{"NA":2006},{"NA":"Backyard Sports: Baseball 2007"}],
["world-032","Backyard Sports: Basketball 2007","",[],2006,null,"Mistic Software","Atari",["NA"],{"NA":2006},{"NA":"Backyard Sports: Basketball 2007"}],
["world-033","Backyard Sports: Football 2007","",[],2006,null,"Torus Games","Atari",["NA"],{"NA":2006},{"NA":"Backyard Sports: Football 2007"}],
["world-034","Bakuten Shoot Beyblade: Gekitou! Saikyou Blade","",[],2001,null,"A.I","Broccoli",["JP"],{"JP":2001},{"JP":"Bakuten Shoot Beyblade: Gekitou! Saikyou Blade"}],
["world-035","Bakuten Shoot Beyblade 2002: Ikuze! Gekitou! Chou Jiryoku Battle!!","",[],2002,null,"Hudson Soft","Broccoli",["JP"],{"JP":2002},{"JP":"Bakuten Shoot Beyblade 2002: Ikuze! Gekitou! Chou Jiryoku Battle!!"}],
["world-036","Bakuten Shoot Beyblade 2002: Gekisen! Team Battle!! Kouryuu no Shou - Daichi Version","",[],2002,null,"Hudson Soft","Broccoli",["JP"],{"JP":2002},{"JP":"Bakuten Shoot Beyblade 2002: Gekisen! Team Battle!! Kouryuu no Shou - Daichi Version"}],
["world-037","Bakuten Shoot Beyblade 2002: Gekisen! Team Battle!! Seiryuu no Shou - Takao Version","",[],2002,null,"Hudson Soft","Broccoli",["JP"],{"JP":2002},{"JP":"Bakuten Shoot Beyblade 2002: Gekisen! Team Battle!! Seiryuu no Shou - Takao Version"}],
["eu-049","Baldur's Gate: Dark Alliance","",[],2004,null,"Magic Pockets","Destination Software",["NA","EU"],{"NA":2004},{"EU":"Baldur's Gate: Dark Alliance","NA":"Baldur's Gate: Dark Alliance"}],
["eu-050","Ecks vs. Sever II: Ballistic","Ballistic: Ecks vs. Sever",["Ballistic: Ecks vs. Sever"],2002,null,"Crawfish Int.","BAM! Entertainment",["NA","EU"],{"NA":2002},{"EU":"Ecks vs. Sever II: Ballistic","NA":"Ballistic: Ecks vs. Sever"}],
["eu-051","Banjo-Kazooie: Grunty's Revenge","",["Banjo-Kazooie: La Revanche de Grunty","Banjo-Kazooie: Grunty's Rache","Banjo-Kazooie: La Venganza de Grunty","La vendetta di Grunty"],2003,2003,"Rare","THQ",["NA","EU"],{"NA":2003,"EU":2003},{"EU":"Banjo-Kazooie: Grunty's Revenge","NA":"Banjo-Kazooie: Grunty's Revenge"}],
["eu-052","Banjo-Pilot","",[],2005,2005,"Rare","THQ",["NA","EU"],{"NA":2005,"EU":2005},{"EU":"Banjo-Pilot","NA":"Banjo-Pilot"}],
["eu-053","Barbie and the Magic of Pegasus","",[],2005,null,"WayForward","Vivendi Universal Games",["NA","EU"],{"NA":2005},{"EU":"Barbie and the Magic of Pegasus","NA":"Barbie and the Magic of Pegasus"}],
["world-038","Barbie as the Island Princess","",[],2007,null,"HumanSoft","Activision",["NA"],{"NA":2007},{"NA":"Barbie as the Island Princess"}],
["eu-054","Barbie as the Princess and the Pauper","",[],2004,null,"WayForward","Vivendi Universal Games",["NA","EU"],{"NA":2004},{"EU":"Barbie as the Princess and the Pauper","NA":"Barbie as the Princess and the Pauper"}],
["eu-055","The Barbie Diaries: High School Mystery","",[],2006,null,"Gorilla Systems","Activision",["NA","EU"],{"NA":2006},{"EU":"The Barbie Diaries: High School Mystery","NA":"The Barbie Diaries: High School Mystery"}],
["eu-056","Barbie in the 12 Dancing Princesses","",["Barbie au Bal des 12 Dancing Princesses","Barbie in die 12 Tanzenden Prinzessinnen"],2007,null,"WayForward","Activision",["NA","EU"],{"NA":2007},{"EU":"Barbie in the 12 Dancing Princesses","NA":"Barbie in the 12 Dancing Princesses"}],
["eu-057","Barbie Horse Adventures: The Big Race","Barbie Software - Horse Adventures: Blue Ribbon Race",["Barbie Software - Horse Adventures: Blue Ribbon Race","Barbie Pferdeabenteuer: Das große Reitturnier"],2003,null,"Möbius Entertainment","Vivendi Universal Games",["NA","EU"],{"NA":2003},{"EU":"Barbie Horse Adventures: The Big Race","NA":"Barbie Software - Horse Adventures: Blue Ribbon Race"}],
["eu-058","Barbie Software: Groovy Games","",[],2002,null,"Digital Illusions","Vivendi Universal Games",["NA","EU"],{"NA":2002},{"EU":"Barbie Software: Groovy Games","NA":"Barbie Software: Groovy Games"}],
["eu-059","Nickelodeon Barnyard","Barnyard",["Barnyard","La Ferme en Folie","El Corral","Barnyard Il Cortile"],2006,null,"Halfbrick Studios","THQ",["NA","EU","AU"],{"NA":2006},{"EU":"Nickelodeon Barnyard","NA":"Barnyard"}],
["world-039","Baseball Advance","",["Greatest Nine"],2002,null,"Smilebit","THQ ^{NA} Sega ^{PAL}",["JP","NA"],{"NA":2002,"JP":2002},{"NA":"Baseball Advance","JP":"Greatest Nine"}],
["world-040","Bass Tsuri Shiyouze!: Tournament wa Senryaku da!","",[],2002,null,"Konami","Konami",["JP"],{"JP":2002},{"JP":"Bass Tsuri Shiyouze!: Tournament wa Senryaku da!"}],
["eu-060","Batman Begins","",[],2005,null,"Vicarious Visions","EA Games",["NA","EU"],{"NA":2005},{"EU":"Batman Begins","NA":"Batman Begins"}],
["world-041","Batman: Rise of Sin Tzu","",[],2003,null,"Ubi Soft Montreal","Ubi Soft",["NA"],{"NA":2003},{"NA":"Batman: Rise of Sin Tzu"}],
["eu-061","Batman: Vengeance","",[],2001,null,"Ubi Soft Montreal","Ubi Soft",["NA","EU"],{"NA":2001},{"EU":"Batman: Vengeance","NA":"Batman: Vengeance"}],
["world-042","Battle B-Daman","",["B-Densetsu! Battle B-Daman Moero! B-Kon"],2004,null,"Atlus","Atlus",["JP","NA"],{"JP":2004,"NA":2006},{"NA":"Battle B-Daman","JP":"B-Densetsu! Battle B-Daman Moero! B-Kon"}],
["world-043","Battle B-Daman: Fire Spirits!","",["B-Densetsu! Battle B-Daman Honoo Tamashii"],2005,null,"Atlus","Atlus",["JP","NA"],{"JP":2005,"NA":2006},{"NA":"Battle B-Daman: Fire Spirits!","JP":"B-Densetsu! Battle B-Daman Honoo Tamashii"}],
["world-044","Battle x Battle: Kyoudai Uo Densetsu","",[],2003,null,"Starfish","Starfish",["JP"],{"JP":2003},{"JP":"Battle x Battle: Kyoudai Uo Densetsu"}],
["eu-062","BattleBots: Beyond the BattleBox","",[],2002,2003,"Cave Barn","Majesco ^{NA} Vivendi Universal Games ^{PAL}",["NA","EU"],{"NA":2002,"EU":2003},{"EU":"BattleBots: Beyond the BattleBox","NA":"BattleBots: Beyond the BattleBox"}],
["world-045","BattleBots: Design & Destroy","",[],2003,null,"Cave Barn","Majesco",["NA"],{"NA":2003},{"NA":"BattleBots: Design & Destroy"}],
["world-046","BB Ball","",[],2004,null,"Micott & Basara","Micott & Basara",["JP"],{"JP":2004},{"JP":"BB Ball"}],
["world-047","Beast Shooter: Mezase Beast King","",[],2002,null,"Hudson Soft","Konami",["JP"],{"JP":2002},{"JP":"Beast Shooter: Mezase Beast King"}],
["eu-063","The Bee Game","",["Die Biene Maja: Klatschmohnwiese in Gefahr"],2007,null,"Independent Arts","Midway",["NA","EU"],{"NA":2007},{"EU":"The Bee Game","NA":"The Bee Game"}],
["world-048","The Berenstain Bears and the Spooky Old Tree","",[],2005,null,"Program-Ace","Namco",["NA"],{"NA":2005},{"NA":"The Berenstain Bears and the Spooky Old Tree"}],
["world-049","Best Play Pro Yakyuu (Best Play Pro Baseball)","",[],2002,null,"ParityBit","Enterbrain",["JP"],{"JP":2002},{"JP":"Best Play Pro Yakyuu (Best Play Pro Baseball)"}],
["eu-064","Beyblade: G-Revolution","",[],2004,null,"Full Fat","Atari",["NA","EU"],{"NA":2004},{"EU":"Beyblade: G-Revolution","NA":"Beyblade: G-Revolution"}],
["eu-065","Beyblade VForce: Ultimate Blader Jam","",[],2003,null,"Full Fat","Atari",["NA","EU"],{"NA":2003},{"EU":"Beyblade VForce: Ultimate Blader Jam","NA":"Beyblade VForce: Ultimate Blader Jam"}],
["eu-066","Bibi Blocksberg: Der Magische Hexenkreis","",[],2005,2005,"Morgen Studios","Kiddinx",["EU"],{"EU":2005},{"EU":"Bibi Blocksberg: Der Magische Hexenkreis"}],
["eu-067","Bibi und Tina: Ferien auf dem Martinshof","",[],2006,2006,"Morgen Studios","Kiddinx",["EU"],{"EU":2006},{"EU":"Bibi und Tina: Ferien auf dem Martinshof"}],
["world-050","The Bible Game","",[],2005,null,"Alpine Studios","Crave Entertainment",["NA"],{"NA":2005},{"NA":"The Bible Game"}],
["eu-068","Big Mutha Truckers","",[],2005,null,"Raylight Studios","Destination Software ^{NA} Zoo Digital Publishing ^{PAL}",["NA","EU"],{"NA":2005},{"EU":"Big Mutha Truckers","NA":"Big Mutha Truckers"}],
["eu-069","Bionicle","",[],2003,2003,"Möbius Entertainment","THQ",["NA","EU"],{"NA":2003,"EU":2003},{"EU":"Bionicle","NA":"Bionicle"}],
["eu-070","Bionicle Heroes","",[],2006,2006,"Amaze Entertainment","Eidos Interactive",["NA","EU"],{"NA":2006,"EU":2006},{"EU":"Bionicle Heroes","NA":"Bionicle Heroes"}],
["eu-071","Bionicle: Matoran Adventures","",[],2002,2002,"Argonaut Games","Electronic Arts Lego Interactive",["NA","EU"],{"NA":2002,"EU":2002},{"EU":"Bionicle: Matoran Adventures","NA":"Bionicle: Matoran Adventures"}],
["eu-072","Bionicle: Maze of Shadows","",[],2005,null,"Razorback Developments","THQ",["NA","EU"],{"NA":2005},{"EU":"Bionicle: Maze of Shadows","NA":"Bionicle: Maze of Shadows"}],
["world-051","bit Generations: Boundish","",[],2006,null,"Skip","Nintendo",["JP"],{"JP":2006},{"JP":"bit Generations: Boundish"}],
["world-052","bit Generations: Coloris","",[],2006,null,"Skip","Nintendo",["JP"],{"JP":2006},{"JP":"bit Generations: Coloris"}],
["world-053","bit Generations: Dialhex","",[],2006,null,"Skip","Nintendo",["JP"],{"JP":2006},{"JP":"bit Generations: Dialhex"}],
["world-054","bit Generations: Digidrive","",[],2006,null,"Q-Games","Nintendo",["JP"],{"JP":2006},{"JP":"bit Generations: Digidrive"}],
["world-055","bit Generations: Dotstream","",[],2006,null,"Skip","Nintendo",["JP"],{"JP":2006},{"JP":"bit Generations: Dotstream"}],
["world-056","bit Generations: Orbital","",[],2006,null,"Skip","Nintendo",["JP"],{"JP":2006},{"JP":"bit Generations: Orbital"}],
["world-057","bit Generations: Soundvoyager","",[],2006,null,"Skip","Nintendo",["JP"],{"JP":2006},{"JP":"bit Generations: Soundvoyager"}],
["eu-073","Black Belt Challenge","",[],2002,2002,"Lost Boys","Xicat Interactive",["EU"],{"EU":2002},{"EU":"Black Belt Challenge"}],
["world-058","Black Black","",[],2002,null,"Capcom","Capcom",["JP"],{"JP":2002},{"JP":"Black Black"}],
["world-059","Black Matrix Zero","",[],2002,null,"Flight-Plan","NEC Interchannel",["JP"],{"JP":2002},{"JP":"Black Matrix Zero"}],
["eu-074","Blackthorne","",[],2003,null,"Mass Media Inc.","Blizzard Entertainment",["NA","EU"],{"NA":2003},{"EU":"Blackthorne","NA":"Blackthorne"}],
["world-060","Blades of Thunder","",[],2005,null,"InterActive Vision Games","Summitsoft Entertainment",["NA"],{"NA":2005},{"NA":"Blades of Thunder"}],
["world-061","Bleach Advance: Kurenai ni Somaru Soul Society","",[],2005,null,"Alpha Unit","Sega",["JP"],{"JP":2005},{"JP":"Bleach Advance: Kurenai ni Somaru Soul Society"}],
["world-062","Blender Bros.","",[],2002,null,"A.I","Infogrames",["NA"],{"NA":2002},{"NA":"Blender Bros."}],
["world-063","BMX Trick Racer","",[],2003,null,"Hypnotix","Simon & Schuster Interactive",["NA"],{"NA":2003},{"NA":"BMX Trick Racer"}],
["eu-075","Board Game Classics: Chess & Draughts & Backgammon","Board Game Classics",["Board Game Classics"],2005,null,"Black Lantern Studios","DSI Games ^{NA} Zoo Digital Publishing ^{PAL}",["NA","EU"],{},{"EU":"Board Game Classics: Chess & Draughts & Backgammon","NA":"Board Game Classics"}],
["world-064","Bobobo-bo Bo-bobo: 9 Kiwame Senshi Gyagu Yuugou","",[],2004,null,"","Hudson Soft",["JP"],{"JP":2004},{"JP":"Bobobo-bo Bo-bobo: 9 Kiwame Senshi Gyagu Yuugou"}],
["world-065","Bobobo-bo Bo-bobo: Backutou Hajike Taisen","",[],2004,null,"","Hudson Soft",["JP"],{"JP":2004},{"JP":"Bobobo-bo Bo-bobo: Backutou Hajike Taisen"}],
["world-066","Bobobo-bo Bo-bobo: Majide!!? Shinken Shoubu","",[],2003,null,"Rokumendo","Hudson Soft",["JP"],{"JP":2003},{"JP":"Bobobo-bo Bo-bobo: Majide!!? Shinken Shoubu"}],
["world-067","Bobobo-bo Bo-bobo: Ougi 87.5 Bakuretsu Hanage Shinken","",[],2002,null,"","Hudson Soft",["JP"],{"JP":2002},{"JP":"Bobobo-bo Bo-bobo: Ougi 87.5 Bakuretsu Hanage Shinken"}],
["eu-076","Boktai: The Sun is in Your Hand","",["Bokura no Taiyō"],2003,2004,"Hideo Kojima Production","Konami",["JP","NA","EU","AU"],{"JP":2003,"NA":2003,"EU":2004},{"EU":"Boktai: The Sun is in Your Hand","NA":"Boktai: The Sun is in Your Hand","JP":"Bokura no Taiyō"}],
["eu-077","Boktai 2: Solar Boy Django","",["Zoku Bokura no Taiyō Taiyō Shōnen Jango"],2004,2005,"Hideo Kojima Production","Konami",["JP","NA","EU"],{"JP":2004,"NA":2004,"EU":2005},{"EU":"Boktai 2: Solar Boy Django","NA":"Boktai 2: Solar Boy Django","JP":"Zoku Bokura no Taiyō Taiyō Shōnen Jango"}],
["world-068","Boku no Kabuto Kuwagata","",[],2003,null,"","MTO",["JP"],{"JP":2003},{"JP":"Boku no Kabuto Kuwagata"}],
["world-069","Boku no Kabuto Mushi","",[],2001,null,"","MTO",["JP"],{"JP":2001},{"JP":"Boku no Kabuto Mushi"}],
["world-070","Boku no Kuwagata","",[],2001,null,"","MTO",["JP"],{"JP":2001},{"JP":"Boku no Kuwagata"}],
["world-071","Boku wa Koukuu Kanseikan (I am an Air Traffic Controller)","",[],2001,null,"Graphic Research","Tamsoft",["JP"],{"JP":2001},{"JP":"Boku wa Koukuu Kanseikan (I am an Air Traffic Controller)"}],
["world-072","Bomberman Jetters: Densetsu no Bomberman","",[],2002,null,"A.I","Hudson Soft",["JP"],{"JP":2002},{"JP":"Bomberman Jetters: Densetsu no Bomberman"}],
["world-073","Bomberman Jetters: Game Collection","",[],2003,null,"Hudson Soft","Hudson Soft",["JP"],{"JP":2003},{"JP":"Bomberman Jetters: Game Collection"}],
["eu-078","Bomberman Max 2: Blue Advance","",["Bomberman Max 2: Bomberman Version"],2002,2003,"Hudson Soft","Hudson Soft ^{JP} Majesco ^{NA} Vivendi Universal Games ^{PAL}",["JP","NA","EU"],{"JP":2002,"NA":2002,"EU":2003},{"EU":"Bomberman Max 2: Blue Advance","NA":"Bomberman Max 2: Blue Advance","JP":"Bomberman Max 2: Bomberman Version"}],
["eu-079","Bomberman Max 2: Red Advance","",["Bomberman Max 2: Max Version"],2002,2003,"Hudson Soft","Hudson Soft ^{JP} Majesco ^{NA} Vivendi Universal Games ^{PAL}",["JP","NA","EU"],{"JP":2002,"NA":2002,"EU":2003},{"EU":"Bomberman Max 2: Red Advance","NA":"Bomberman Max 2: Red Advance","JP":"Bomberman Max 2: Max Version"}],
["eu-080","Bomberman Tournament","",["Bomberman Story"],2001,2001,"Hudson Soft","Hudson Soft ^{JP} Activision ^{NA, PAL}",["JP","NA","EU"],{"JP":2001,"NA":2001,"EU":2001},{"EU":"Bomberman Tournament","NA":"Bomberman Tournament","JP":"Bomberman Story"}],
["world-074","Bookworm","",[],2003,null,"PopCap","Majesco",["NA"],{"NA":2003},{"NA":"Bookworm"}],
["world-075","Bouken Yuuki Pluster World: Densetsu no Plust Gate","",[],2003,null,"Will","Takara",["JP"],{"JP":2003},{"JP":"Bouken Yuuki Pluster World: Densetsu no Plust Gate"}],
["world-076","Bouken Yuuki Pluster World: Densetsu no Plust Gate EX","",[],2003,null,"Will","Takara",["JP"],{"JP":2003},{"JP":"Bouken Yuuki Pluster World: Densetsu no Plust Gate EX"}],
["world-077","Bouken Yuuki Pluster World: Pluston GP","",[],2003,null,"Will","Takara",["JP"],{"JP":2003},{"JP":"Bouken Yuuki Pluster World: Pluston GP"}],
["world-078","Bouken-Ou Beet: Busters Road","",[],2005,null,"","Bandai",["JP"],{"JP":2005},{"JP":"Bouken-Ou Beet: Busters Road"}],
["world-079","Boukyaku no Senritsu: The Melody of Oblivion","",[],2004,null,"Alpha Unit","Bandai",["JP"],{"JP":2004},{"JP":"Boukyaku no Senritsu: The Melody of Oblivion"}],
["eu-081","Boulder Dash EX","",[],2002,2003,"Vision Works","Kemco",["JP","NA","EU"],{"EU":2003},{"EU":"Boulder Dash EX","NA":"Boulder Dash EX","JP":"Boulder Dash EX"}],
["eu-082","Boxing Fever","",[],2001,2002,"Digital Fiction","Majesco",["NA","EU"],{"NA":2001,"EU":2002},{"EU":"Boxing Fever","NA":"Boxing Fever"}],
["eu-083","Bratz","",[],2003,null,"DC Studios","Ubi Soft",["NA","EU"],{"NA":2003},{"EU":"Bratz","NA":"Bratz"}],
["eu-084","Bratz Babyz","",[],2006,null,"Barking Lizards","THQ",["NA","EU"],{"NA":2006},{"EU":"Bratz Babyz","NA":"Bratz Babyz"}],
["eu-085","Bratz: Forever Diamondz","",[],2006,null,"Barking Lizards","THQ",["NA","EU"],{"NA":2006},{"EU":"Bratz: Forever Diamondz","NA":"Bratz: Forever Diamondz"}],
["eu-086","Bratz: Rock Angelz","",[],2005,null,"Altron","THQ",["NA","EU"],{"NA":2005},{"EU":"Bratz: Rock Angelz","NA":"Bratz: Rock Angelz"}],
["eu-087","Bratz: The Movie","",[],2007,2007,"Barking Lizards","THQ",["NA","EU"],{"NA":2007,"EU":2007},{"EU":"Bratz: The Movie","NA":"Bratz: The Movie"}],
["eu-088","Breath of Fire","",["Breath of Fire: Ryuu no Senshi"],2001,2001,"Capcom","Capcom^{JP, NA} Ubi Soft ^{PAL}",["JP","NA","EU"],{"JP":2001,"NA":2001,"EU":2001},{"EU":"Breath of Fire","NA":"Breath of Fire","JP":"Breath of Fire: Ryuu no Senshi"}],
["eu-089","Breath of Fire II","",["Breath of Fire II: Shimei no Ko"],2001,2002,"Capcom","Capcom^{JP, NA} Ubi Soft ^{PAL}",["JP","NA","EU"],{"JP":2001,"NA":2002,"EU":2002},{"EU":"Breath of Fire II","NA":"Breath of Fire II","JP":"Breath of Fire II: Shimei no Ko"}],
["eu-090","Britney's Dance Beat","",[],2002,2002,"Art","THQ",["NA","EU"],{"NA":2002,"EU":2002},{"EU":"Britney's Dance Beat","NA":"Britney's Dance Beat"}],
["eu-091","Broken Sword: The Shadow of the Templars","",["Broken Sword: Les Chevaliers de Baphomet"],2002,null,"Revolution Software","BAM! Entertainment",["NA","EU"],{"NA":2002},{"EU":"Broken Sword: The Shadow of the Templars","NA":"Broken Sword: The Shadow of the Templars"}],
["eu-092","Bruce Lee: Return of the Legend","",[],2003,null,"Vicarious Visions","Universal Interactive",["NA","EU"],{"NA":2003},{"EU":"Bruce Lee: Return of the Legend","NA":"Bruce Lee: Return of the Legend"}],
["eu-093","Bubble Bobble Old & New","",[],2002,null,"Taito Corporation","Media Kite ^{JP} Empire Interactive ^{NA, PAL}",["JP","NA","EU"],{"JP":2002},{"EU":"Bubble Bobble Old & New","NA":"Bubble Bobble Old & New","JP":"Bubble Bobble Old & New"}],
["eu-094","Buffy the Vampire Slayer: Wrath of the Darkhul King","",["Buffy Contre les Vampires: La Colère de Darkhul","Buffy im Bann der Daemonen: Koenig Darkhuls Zorn"],2003,null,"Natsume Co., Ltd.","THQ",["NA","EU"],{"NA":2003},{"EU":"Buffy the Vampire Slayer: Wrath of the Darkhul King","NA":"Buffy the Vampire Slayer: Wrath of the Darkhul King"}],
["eu-095","Butt-Ugly Martians: B.K.M. Battles","",[],2002,null,"Runecraft","Vivendi Universal Games",["NA","EU"],{"NA":2002},{"EU":"Butt-Ugly Martians: B.K.M. Battles","NA":"Butt-Ugly Martians: B.K.M. Battles"}],
["eu-096","Cabbage Patch Kids: The Patch Puppy Rescue","",[],2006,null,"1st Playable Productions","D3Publisher",["NA","EU"],{"NA":2006},{"EU":"Cabbage Patch Kids: The Patch Puppy Rescue","NA":"Cabbage Patch Kids: The Patch Puppy Rescue"}],
["world-080","Cabela's Big Game Hunter","",[],2002,null,"ImageBuilder Software","Activision",["NA"],{"NA":2002},{"NA":"Cabela's Big Game Hunter"}],
["eu-097","Cabela's Big Game Hunter 2005 Adventures","",[],2004,null,"Torus Games","Activision Value",["NA","EU"],{"NA":2004},{"EU":"Cabela's Big Game Hunter 2005 Adventures","NA":"Cabela's Big Game Hunter 2005 Adventures"}],
["eu-098","Caesars Palace Advance: Millennium Gold Edition","",[],2001,2002,"","Majesco",["NA","EU"],{"NA":2001,"EU":2002},{"EU":"Caesars Palace Advance: Millennium Gold Edition","NA":"Caesars Palace Advance: Millennium Gold Edition"}],
["world-081","Calcio Bit","",[],2006,null,"ParityBit","Nintendo",["JP"],{"JP":2006},{"JP":"Calcio Bit"}],
["eu-099","Camp Lazlo: Leaky Lake Games","",[],2006,null,"Collision Studios","Crave Entertainment",["NA","EU"],{"NA":2006},{"EU":"Camp Lazlo: Leaky Lake Games","NA":"Camp Lazlo: Leaky Lake Games"}],
["eu-100","Candy Land / Chutes and Ladders / Original Memory Game","",[],2005,2006,"Black Lantern Studios","Destination Software",["NA","EU"],{"NA":2005,"EU":2006},{"EU":"Candy Land / Chutes and Ladders / Original Memory Game","NA":"Candy Land / Chutes and Ladders / Original Memory Game"}],
["world-082","Capcom Classics Mini-Mix","",[],2006,null,"Digital Eclipse","Capcom",["NA"],{"NA":2006},{"NA":"Capcom Classics Mini-Mix"}],
["world-083","Captain Tsubasa: Eikou no Kiseki (Captain Tsubasa: Road to Glory)","",[],2002,null,"","Konami",["JP"],{"JP":2002},{"JP":"Captain Tsubasa: Eikou no Kiseki (Captain Tsubasa: Road to Glory)"}],
["world-084","Car Battler Joe","",["Gekitou! Car Battler Go!!"],2001,null,"Ancient","Victor Interactive Software ^{JP} Natsume Inc. ^{NA}",["JP","NA"],{"JP":2001,"NA":2002},{"NA":"Car Battler Joe","JP":"Gekitou! Car Battler Go!!"}],
["world-085","Cardcaptor Sakura: Sakura Card de Mini-Game","",[],2003,null,"Affect","TDK Core",["JP"],{"JP":2003},{"JP":"Cardcaptor Sakura: Sakura Card de Mini-Game"}],
["world-086","Cardcaptor Sakura: Sakura Card-hen - Sakura Card to Tomodachi","",[],2004,null,"","MTO",["JP"],{"JP":2004},{"JP":"Cardcaptor Sakura: Sakura Card-hen - Sakura Card to Tomodachi"}],
["world-087","Card Party","",[],2002,null,"NDcube","Media Kite",["JP"],{"JP":2002},{"JP":"Card Party"}],
["eu-101","Care Bears: Care Quest","",["Les Bisounours: Mission Câlins"],2005,null,"Sirius Games","The Game Factory",["NA","EU"],{"NA":2005},{"EU":"Care Bears: Care Quest","NA":"Care Bears: Care Quest"}],
["eu-102","Carrera Power Slide","",[],2003,2003,"Tiertex Design Studios","Stadlbauer",["EU"],{"EU":2003},{"EU":"Carrera Power Slide"}],
["eu-103","Cars","",["Cars: Motori Ruggenti"],2006,null,"Helixe","THQ",["JP","NA","EU","AU"],{"NA":2006},{"EU":"Cars","NA":"Cars"}],
["eu-104","Cars Mater-National Championship","",["Cars: La Coupe Internationale de Martin"],2007,null,"Tantalus","THQ",["NA","EU","AU"],{"NA":2007},{"EU":"Cars Mater-National Championship","NA":"Cars Mater-National Championship"}],
["world-088","Cartoon Network: Block Party","",[],2004,null,"Majesco","Majesco",["NA"],{"NA":2004},{"NA":"Cartoon Network: Block Party"}],
["world-089","Cartoon Network Speedway","",[],2003,null,"DC Studios","Majesco",["NA"],{"NA":2003},{"NA":"Cartoon Network Speedway"}],
["eu-105","Casper","",[],2002,null,"Planet Interactive","Microïds",["NA","EU"],{"NA":2002},{"EU":"Casper","NA":"Casper"}],
["eu-106","Castlevania: Aria of Sorrow","",["Castlevania: Akatsuki no Minuet"],2003,2003,"KCEK","Konami",["JP","NA","EU"],{"NA":2003,"JP":2003,"EU":2003},{"EU":"Castlevania: Aria of Sorrow","NA":"Castlevania: Aria of Sorrow","JP":"Castlevania: Akatsuki no Minuet"}],
["eu-107","Castlevania","Castlevania: Circle of the Moon",["Castlevania: Circle of the Moon","Akumajou Dracula: Circle of the Moon"],2001,2001,"KCEK","Konami",["JP","NA","EU"],{"JP":2001,"NA":2001,"EU":2001},{"EU":"Castlevania","NA":"Castlevania: Circle of the Moon","JP":"Akumajou Dracula: Circle of the Moon"}],
["eu-108","Castlevania: Harmony of Dissonance","",["Castlevania: Byakuya no Conserto"],2002,2002,"KCEK","Konami",["JP","NA","EU"],{"JP":2002,"NA":2002,"EU":2002},{"EU":"Castlevania: Harmony of Dissonance","NA":"Castlevania: Harmony of Dissonance","JP":"Castlevania: Byakuya no Conserto"}],
["eu-109","Catwoman","",[],2004,2004,"Magic Pockets","EA Games",["NA","EU"],{"NA":2004,"EU":2004},{"EU":"Catwoman","NA":"Catwoman"}],
["eu-110","Catz","",["Nakayoshi Pet Advance Series 3: Kawaii Koneko"],2002,null,"MTO / Powerhead Games ^{NA, PAL}","Ubisoft ^{NA, PAL}, MTO ^{JP}",["JP","NA","EU"],{"JP":2002},{"EU":"Catz","NA":"Catz","JP":"Nakayoshi Pet Advance Series 3: Kawaii Koneko"}],
["eu-111","Centipede / Breakout / Warlords","",[],2005,null,"Epicenter Interactive","DSI Games",["NA","EU"],{"NA":2005},{"EU":"Centipede / Breakout / Warlords","NA":"Centipede / Breakout / Warlords"}],
["world-090","Cesti to Meigurumi-tachi no Mahou no Bouken: Kisekko Gurumii","",[],2003,null,"","MTO",["JP"],{"JP":2003},{"JP":"Cesti to Meigurumi-tachi no Mahou no Bouken: Kisekko Gurumii"}],
["eu-112","Charlie and the Chocolate Factory","",["Charlie et la Chocolaterie"],2005,null,"High Voltage Software","Global Star Software",["NA","EU"],{"NA":2005},{"EU":"Charlie and the Chocolate Factory","NA":"Charlie and the Chocolate Factory"}],
["eu-113","Charlotte's Web","",["Le Petit Monde de Charlotte","Schweinchen Wilbur und seine Freunde","La Telaraña de Carlota","Le Tela di Carlotta"],2006,null,"Backbone Entertainment","Sega",["NA","EU","AU"],{"NA":2006},{"EU":"Charlotte's Web","NA":"Charlotte's Web"}],
["world-091","The Cheetah Girls","",[],2006,null,"Gorilla Systems","Buena Vista Games",["NA"],{"NA":2006},{"NA":"The Cheetah Girls"}],
["eu-114","Chessmaster","",[],2002,2002,"Ubisoft","Ubisoft",["NA","EU"],{"EU":2002,"NA":2002},{"EU":"Chessmaster","NA":"Chessmaster"}],
["eu-115","Chicken Shoot","",[],2005,null,"FrontLine Studios","Destination Software",["NA","EU"],{"NA":2005},{"EU":"Chicken Shoot","NA":"Chicken Shoot"}],
["eu-116","Chicken Shoot 2","",[],2006,null,"FrontLine Studios","Destination Software",["NA","EU"],{"NA":2006},{"EU":"Chicken Shoot 2","NA":"Chicken Shoot 2"}],
["world-092","Chobits: Atashi Dake no Hito","",[],2002,null,"","Marvelous Entertainment",["JP"],{"JP":2002},{"JP":"Chobits: Atashi Dake no Hito"}],
["world-093","Chocobo Land: A Game of Dice","",[],2002,null,"Square","Square",["JP"],{"JP":2002},{"JP":"Chocobo Land: A Game of Dice"}],
["eu-117","The Chronicles of Narnia: The Lion, the Witch and the Wardrobe","",["Le Monde de Narnia Chapitre 1: Le Lion, la Sorcière Blanche et l'Armoire Magique","Die Chroniken von Narnia: Der König von Narnia","Las Crónicas de Narnia: El León, la Bruja y El Ropero","Le Cronache Di Narnia: Il Leone, La Strega e L'armadio","De Kronieken van Narnia: De leeuw, de heks en de kleerkast"],2005,null,"Amaze Entertainment","Buena Vista Games",["NA","EU"],{"NA":2005},{"EU":"The Chronicles of Narnia: The Lion, the Witch and the Wardrobe","NA":"The Chronicles of Narnia: The Lion, the Witch and the Wardrobe"}],
["eu-118","ChuChu Rocket!","",[],2001,2001,"Sonic Team","Sega",["JP","NA","EU"],{"JP":2001,"NA":2001,"EU":2001},{"EU":"ChuChu Rocket!","NA":"ChuChu Rocket!","JP":"ChuChu Rocket!"}],
["world-094","CIMA: The Enemy","",["Frontier Stories"],2003,null,"Neverland","Natsume Inc. ^{NA} Marvelous Entertainment ^{JP}",["JP","NA"],{"NA":2003,"JP":2005},{"NA":"CIMA: The Enemy","JP":"Frontier Stories"}],
["world-095","Cinnamon: Yume no Daibouken","",[],2004,null,"","Imagineer",["JP"],{"JP":2004},{"JP":"Cinnamon: Yume no Daibouken"}],
["world-096","Cinnamoroll FuwaFuwa Daibouken","",[],2005,null,"","Rocket Company",["JP"],{"JP":2005},{"JP":"Cinnamoroll FuwaFuwa Daibouken"}],
["world-097","Cinnamoroll Koko ni Ruyo","",[],2003,null,"A.I","Imagineer",["JP"],{"JP":2003},{"JP":"Cinnamoroll Koko ni Ruyo"}],
["eu-119","NES Classics: Bomberman","Classic NES Series: Bomberman",["Classic NES Series: Bomberman","Famicom Mini: Bomberman"],2004,2004,"Hudson Soft","Nintendo",["JP","NA","EU"],{"JP":2004,"NA":2004,"EU":2004},{"EU":"NES Classics: Bomberman","NA":"Classic NES Series: Bomberman","JP":"Famicom Mini: Bomberman"}],
["eu-120","NES Classics: Castlevania","Classic NES Series: Castlevania",["Classic NES Series: Castlevania","Famicom Mini: Akumajou Dracula"],2004,2005,"Konami","Nintendo",["JP","NA","EU","AU"],{"JP":2004,"NA":2004,"EU":2005},{"EU":"NES Classics: Castlevania","NA":"Classic NES Series: Castlevania","JP":"Famicom Mini: Akumajou Dracula"}],
["eu-121","NES Classics: Donkey Kong","Classic NES Series: Donkey Kong",["Classic NES Series: Donkey Kong","Famicom Mini: Donkey Kong"],2004,2004,"Nintendo","Nintendo",["JP","NA","EU"],{"JP":2004,"NA":2004,"EU":2004},{"EU":"NES Classics: Donkey Kong","NA":"Classic NES Series: Donkey Kong","JP":"Famicom Mini: Donkey Kong"}],
["eu-122","NES Classics: Dr. Mario","Classic NES Series: Dr. Mario",["Classic NES Series: Dr. Mario","Famicom Mini: Dr. Mario"],2004,2005,"Nintendo","Nintendo",["JP","NA","EU"],{"JP":2004,"NA":2004,"EU":2005},{"EU":"NES Classics: Dr. Mario","NA":"Classic NES Series: Dr. Mario","JP":"Famicom Mini: Dr. Mario"}],
["eu-123","NES Classics: Excitebike","Classic NES Series: Excitebike",["Classic NES Series: Excitebike","Famicom Mini: Excitebike"],2004,2004,"Nintendo","Nintendo",["JP","NA","EU"],{"JP":2004,"NA":2004,"EU":2004},{"EU":"NES Classics: Excitebike","NA":"Classic NES Series: Excitebike","JP":"Famicom Mini: Excitebike"}],
["eu-124","NES Classics: Ice Climber","Classic NES Series: Ice Climber",["Classic NES Series: Ice Climber","Famicom Mini: Ice Climber"],2004,2004,"Nintendo","Nintendo",["JP","NA","EU"],{"JP":2004,"NA":2004,"EU":2004},{"EU":"NES Classics: Ice Climber","NA":"Classic NES Series: Ice Climber","JP":"Famicom Mini: Ice Climber"}],
["eu-125","NES Classics: The Legend of Zelda","Classic NES Series: The Legend of Zelda",["Classic NES Series: The Legend of Zelda","Famicom Mini: Zelda no Densetsu"],2004,2004,"Nintendo","Nintendo",["JP","NA","EU"],{"JP":2004,"NA":2004,"EU":2004},{"EU":"NES Classics: The Legend of Zelda","NA":"Classic NES Series: The Legend of Zelda","JP":"Famicom Mini: Zelda no Densetsu"}],
["eu-126","NES Classics: Metroid","Classic NES Series: Metroid",["Classic NES Series: Metroid","Famicom Mini: Metroid"],2004,2005,"Nintendo","Nintendo",["JP","NA","EU"],{"JP":2004,"NA":2004,"EU":2005},{"EU":"NES Classics: Metroid","NA":"Classic NES Series: Metroid","JP":"Famicom Mini: Metroid"}],
["eu-127","NES Classics: Pac-Man","Classic NES Series: Pac-Man",["Classic NES Series: Pac-Man","Famicom Mini: Pac-Man"],2004,2004,"Namco","Nintendo",["JP","NA","EU"],{"JP":2004,"NA":2004,"EU":2004},{"EU":"NES Classics: Pac-Man","NA":"Classic NES Series: Pac-Man","JP":"Famicom Mini: Pac-Man"}],
["eu-128","NES Classics: Super Mario Bros.","Classic NES Series: Super Mario Bros.",["Classic NES Series: Super Mario Bros.","Famicom Mini: Super Mario Bros."],2004,2004,"Nintendo","Nintendo",["JP","NA","EU"],{"JP":2004,"NA":2004,"EU":2004},{"EU":"NES Classics: Super Mario Bros.","NA":"Classic NES Series: Super Mario Bros.","JP":"Famicom Mini: Super Mario Bros."}],
["eu-129","NES Classics: Xevious","Classic NES Series: Xevious",["Classic NES Series: Xevious","Famicom Mini: Xevious"],2004,2004,"Namco","Nintendo",["JP","NA","EU"],{"JP":2004,"NA":2004,"EU":2004},{"EU":"NES Classics: Xevious","NA":"Classic NES Series: Xevious","JP":"Famicom Mini: Xevious"}],
["eu-130","NES Classics: Zelda II: The Adventure of Link","Classic NES Series: Zelda II: The Adventure of Link",["Classic NES Series: Zelda II: The Adventure of Link","Famicom Mini: The Legend of Zelda 2: Link no Bouken"],2004,2005,"Nintendo","Nintendo",["JP","NA","EU"],{"JP":2004,"NA":2004,"EU":2005},{"EU":"NES Classics: Zelda II: The Adventure of Link","NA":"Classic NES Series: Zelda II: The Adventure of Link","JP":"Famicom Mini: The Legend of Zelda 2: Link no Bouken"}],
["eu-131","Cocoto Kart Racer","",[],2005,2005,"Neko Entertainment","Bigben Interactive",["EU"],{"EU":2005},{"EU":"Cocoto Kart Racer"}],
["eu-132","Cocoto Platform Jumper","",[],2007,2007,"Neko Entertainment","Bigben Interactive",["EU"],{"EU":2007},{"EU":"Cocoto Platform Jumper"}],
["world-098","Codename: Kids Next Door – Operation: S.O.D.A.","",[],2004,null,"Vicarious Visions","Global Star Software",["NA"],{"NA":2004},{"NA":"Codename: Kids Next Door – Operation: S.O.D.A."}],
["eu-133","Colin McRae Rally 2.0","",[],2002,null,"Spellbound","Ubi Soft",["NA","EU"],{"NA":2002},{"EU":"Colin McRae Rally 2.0","NA":"Colin McRae Rally 2.0"}],
["eu-134","Columns Crown","",[],2001,2001,"Wow Entertainment","Sega, THQ",["JP","NA","EU"],{"EU":2001,"JP":2001,"NA":2002},{"EU":"Columns Crown","NA":"Columns Crown","JP":"Columns Crown"}],
["world-099","Combat Choro Q: Advance Daisakusen","",[],2002,null,"Access","Takara",["JP"],{"JP":2002},{"JP":"Combat Choro Q: Advance Daisakusen"}],
["eu-135","Comix Zone","",[],2002,2002,"Virtucraft","Sega",["EU"],{"EU":2002},{"EU":"Comix Zone"}],
["world-100","Connect Four / Perfection / Trouble","",[],2005,null,"Gravity-I","Destination Software",["NA"],{"NA":2005},{"NA":"Connect Four / Perfection / Trouble"}],
["eu-136","Contra Advance: The Alien Wars EX","",["Contra: Hard Spirits"],2002,null,"TOSE","Konami",["JP","NA","EU"],{"NA":2002},{"EU":"Contra Advance: The Alien Wars EX","NA":"Contra Advance: The Alien Wars EX","JP":"Contra: Hard Spirits"}],
["world-101","Corvette","",[],2003,null,"Visual Impact","TDK Mediactive",["NA"],{"NA":2003},{"NA":"Corvette"}],
["eu-137","Crash Bandicoot XS","Crash Bandicoot: The Huge Adventure",["Crash Bandicoot: The Huge Adventure","Crash Bandicoot Advance"],2002,2002,"Vicarious Visions","Universal Interactive * JP: Konami",["JP","NA","EU"],{"NA":2002,"EU":2002,"JP":2002},{"EU":"Crash Bandicoot XS","NA":"Crash Bandicoot: The Huge Adventure","JP":"Crash Bandicoot Advance"}],
["eu-138","Crash Bandicoot 2: N-Tranced","",["Crash Bandicoot Advance 2: Guru Guru Sai Min Dai Panic!"],2003,2003,"Vicarious Visions","Universal Interactive * JP: Konami",["JP","NA","EU"],{"NA":2003,"EU":2003,"JP":2003},{"EU":"Crash Bandicoot 2: N-Tranced","NA":"Crash Bandicoot 2: N-Tranced","JP":"Crash Bandicoot Advance 2: Guru Guru Sai Min Dai Panic!"}],
["eu-139","Crash Bandicoot: Fusion","Crash Bandicoot Purple: Ripto's Rampage",["Crash Bandicoot Purple: Ripto's Rampage","Crash Bandicoot Advance: Wakuwaku Tomodachi Daisakusen!"],2004,2004,"Vicarious Visions","Vivendi Universal Games",["JP","NA","EU","AU"],{"NA":2004,"EU":2004,"JP":2004},{"EU":"Crash Bandicoot: Fusion","NA":"Crash Bandicoot Purple: Ripto's Rampage","JP":"Crash Bandicoot Advance: Wakuwaku Tomodachi Daisakusen!"}],
["eu-140","Crash Nitro Kart","",["Crash Bandicoot: Bakusou! Nitro Kart"],2003,2003,"Vicarious Visions","Universal Interactive * JP: Konami",["JP","NA","EU","AU"],{"NA":2003,"EU":2003,"JP":2004},{"EU":"Crash Nitro Kart","NA":"Crash Nitro Kart","JP":"Crash Bandicoot: Bakusou! Nitro Kart"}],
["eu-141","Crash of the Titans","",[],2007,null,"Amaze Entertainment","Vivendi Games",["NA","EU"],{"NA":2007},{"EU":"Crash of the Titans","NA":"Crash of the Titans"}],
["eu-142","Crayon Shin-Chan: Arashi no Yobu Cinema-Land no Daibouken!","",["Shinchan: Aventuras en Cineland"],2004,2005,"Inti Creates","Banpresto, Atari Europe",["JP","EU"],{"JP":2004,"EU":2005},{"EU":"Shinchan: Aventuras en Cineland","JP":"Crayon Shin-Chan: Arashi no Yobu Cinema-Land no Daibouken!"}],
["eu-143","Crayon Shin-Chan: Densetsu o Yobu Omake no To Shukkugaan!","",["Shinchan contra los muñecos de Shock Gahn"],2006,null,"Inti Creates","Banpresto, Atari Europe",["JP","EU"],{},{"EU":"Shinchan contra los muñecos de Shock Gahn","JP":"Crayon Shin-Chan: Densetsu o Yobu Omake no To Shukkugaan!"}],
["eu-144","Crazy Frog Racer","",[],2005,2005,"Neko Entertainment","Digital Jesters",["EU"],{"EU":2005},{"EU":"Crazy Frog Racer"}],
["eu-145","Crazy Chase","",[],2002,null,"Kemco","Kemco",["NA","EU"],{"NA":2002},{"EU":"Crazy Chase","NA":"Crazy Chase"}],
["eu-146","Crazy Taxi: Catch a Ride","",[],2003,null,"Graphic State","Sega, THQ",["NA","EU","AU"],{"NA":2003},{"EU":"Crazy Taxi: Catch a Ride","NA":"Crazy Taxi: Catch a Ride"}],
["eu-147","Creatures","",[],2002,2002,"Elo Interactive","Swing! Deutschland",["EU"],{"EU":2002},{"EU":"Creatures"}],
["world-102","Croket! Great Jikuu no Boukensha","",[],2004,null,"Jupiter","Konami",["JP"],{"JP":2004},{"JP":"Croket! Great Jikuu no Boukensha"}],
["world-103","Croket! Yume no Banker Survival!","",[],2002,null,"","Konami",["JP"],{"JP":2002},{"JP":"Croket! Yume no Banker Survival!"}],
["world-104","Croket! 2: Yami no Bank to Ban Joou","",[],2003,null,"","Konami",["JP"],{"JP":2003},{"JP":"Croket! 2: Yami no Bank to Ban Joou"}],
["world-105","Croket! 3: Granyuu Oukoku no Nazo","",[],2003,null,"","Konami",["JP"],{"JP":2003},{"JP":"Croket! 3: Granyuu Oukoku no Nazo"}],
["world-106","Croket! 4: Bank no Mori no Mamorigami","",[],2004,null,"","Konami",["JP"],{"JP":2004},{"JP":"Croket! 4: Bank no Mori no Mamorigami"}],
["eu-148","Crouching Tiger, Hidden Dragon","",[],2003,null,"Ubisoft Shanghai","Ubisoft",["NA","EU"],{"NA":2003},{"EU":"Crouching Tiger, Hidden Dragon","NA":"Crouching Tiger, Hidden Dragon"}],
["eu-149","Cruis'n Velocity","",[],2001,null,"Graphic State","Midway Games",["NA","EU"],{"NA":2001},{"EU":"Cruis'n Velocity","NA":"Cruis'n Velocity"}],
["world-107","Crushed Baseball","",[],2004,null,"Griptonite Games","Summitsoft Entertainment",["NA"],{"NA":2004},{"NA":"Crushed Baseball"}],
["eu-150","CT Special Forces","",[],2002,null,"Light & Shadow Production","Light & Shadow Production",["NA","EU"],{"NA":2002},{"EU":"CT Special Forces","NA":"CT Special Forces"}],
["eu-151","CT Special Forces 2: Back to Hell","CT Special Forces 2: Back in the Trenches",["CT Special Forces 2: Back in the Trenches"],2003,null,"Light and Shadow Productions","Hip Interactive",["NA","EU"],{"NA":2003},{"EU":"CT Special Forces 2: Back to Hell","NA":"CT Special Forces 2: Back in the Trenches"}],
["eu-152","CT Special Forces 3: Bioterror","",[],2004,2004,"Light & Shadow Production","Light & Shadow Production",["EU"],{"EU":2004},{"EU":"CT Special Forces 3: Bioterror"}],
["world-108","Cubix: Robots for Everyone: Clash 'n Bash","",[],2001,null,"Blitz Games / HumanSoft","The 3DO Company",["NA"],{"NA":2001},{"NA":"Cubix: Robots for Everyone: Clash 'n Bash"}],
["eu-153","Curious George","",["Georges le Petit Curieux"],2006,null,"Torus Games","Namco, Electronic Arts",["NA","EU","AU"],{"NA":2006},{"EU":"Curious George","NA":"Curious George"}],
["world-109","Custom Robo GX","",[],2002,null,"Noise","Nintendo",["JP"],{"JP":2002},{"JP":"Custom Robo GX"}],
["world-110","Cyber Drive Zoids: Hatakedamono no Senshi Hugh","",[],2003,null,"Amedio","Tomy Corporation",["JP"],{"JP":2003},{"JP":"Cyber Drive Zoids: Hatakedamono no Senshi Hugh"}],
["world-111","Dai-Mahjong","",[],2001,null,"","Hori",["JP"],{"JP":2001},{"JP":"Dai-Mahjong"}],
["world-112","Daisenryaku","",[],2001,null,"","Media Kite",["JP"],{"JP":2001},{"JP":"Daisenryaku"}],
["world-113","Daisuki Teddy","",[],2002,null,"","MTO",["JP"],{"JP":2002},{"JP":"Daisuki Teddy"}],
["world-114","Dan Doh!! Tobase Shouri no Smile Shot","",[],2004,null,"","Takara",["JP"],{"JP":2004},{"JP":"Dan Doh!! Tobase Shouri no Smile Shot"}],
["world-115","Dan Doh!! Xi","",[],2002,null,"","GameVillage",["JP"],{"JP":2002},{"JP":"Dan Doh!! Xi"}],
["world-116","Dancing Sword: Senkou (Dancing Sword: Flash)","",[],2003,null,"","MTO",["JP"],{"JP":2003},{"JP":"Dancing Sword: Senkou (Dancing Sword: Flash)"}],
["eu-154","Danny Phantom: The Ultimate Enemy","",["Danny Fantome: L'Ultime Ennemi"],2005,null,"Altron","THQ",["NA","EU","AU"],{"NA":2005},{"EU":"Danny Phantom: The Ultimate Enemy","NA":"Danny Phantom: The Ultimate Enemy"}],
["eu-155","Danny Phantom: Urban Jungle","",["Danny Phantom: Dschungelstadt"],2006,null,"Altron","THQ",["NA","EU"],{"NA":2006},{"EU":"Danny Phantom: Urban Jungle","NA":"Danny Phantom: Urban Jungle"}],
["eu-156","Daredevil","",[],2003,null,"Griptonite Games","BAM! Entertainment",["NA","EU"],{"NA":2003},{"EU":"Daredevil","NA":"Daredevil"}],
["world-117","Darius R","",[],2002,null,"RideonJapan, Inc.","Pacific Century",["JP"],{"JP":2002},{"JP":"Darius R"}],
["eu-157","Dark Arena","",[],2002,null,"Graphic State","Majesco",["NA","EU"],{"NA":2002},{"EU":"Dark Arena","NA":"Dark Arena"}],
["eu-158","Dave Mirra Freestyle BMX 2","",[],2003,null,"Full Fat","Acclaim Entertainment",["NA","EU"],{"NA":2003},{"EU":"Dave Mirra Freestyle BMX 2","NA":"Dave Mirra Freestyle BMX 2"}],
["eu-159","Dave Mirra Freestyle BMX 3","",[],2004,null,"Full Fat","Acclaim Entertainment",["NA","EU"],{"NA":2004},{"EU":"Dave Mirra Freestyle BMX 3","NA":"Dave Mirra Freestyle BMX 3"}],
["eu-160","David Beckham Soccer","",[],2002,null,"Yoyo Entertainment","Rage Software",["NA","EU"],{"NA":2002},{"EU":"David Beckham Soccer","NA":"David Beckham Soccer"}],
["eu-161","Davis Cup Tennis","",[],2002,2002,"Hokus Pokus Games","Ubi Soft",["NA","EU"],{"EU":2002,"NA":2002},{"EU":"Davis Cup Tennis","NA":"Davis Cup Tennis"}],
["eu-162","Dead to Rights","",[],2004,null,"Torus Games","Namco, Zoo Digital Publishing",["NA","EU"],{"NA":2004},{"EU":"Dead to Rights","NA":"Dead to Rights"}],
["world-118","Deal or No Deal","",[],2007,null,"Gravity-I","Destination Software",["NA"],{"NA":2007},{"NA":"Deal or No Deal"}],
["eu-163","Defender: For All Mankind","Defender",["Defender"],2002,2003,"Outlook Entertainment","Midway Games",["NA","EU"],{"NA":2002,"EU":2003},{"EU":"Defender: For All Mankind","NA":"Defender"}],
["eu-164","Defender of the Crown","",[],2002,2004,"Crawfish Interactive","Metro3D",["NA","EU"],{"NA":2002,"EU":2004},{"EU":"Defender of the Crown","NA":"Defender of the Crown"}],
["world-119","DemiKids: Dark Version","",["Shin Megami Tensei: Devil Children Yami no Sho"],2002,null,"Multimedia Intelligence Transfer","Atlus",["JP","NA"],{"NA":2002},{"NA":"DemiKids: Dark Version","JP":"Shin Megami Tensei: Devil Children Yami no Sho"}],
["world-120","DemiKids: Light Version","",["Shin Megami Tensei: Devil Children Hikari no Sho"],2002,null,"Multimedia Intelligence Transfer","Atlus",["JP","NA"],{"NA":2002},{"NA":"DemiKids: Light Version","JP":"Shin Megami Tensei: Devil Children Hikari no Sho"}],
["eu-165","Demon Driver: Time to Burn Rubber","",[],2003,2003,"AIA USA","Majesco",["NA","EU"],{"EU":2003,"NA":2004},{"EU":"Demon Driver: Time to Burn Rubber","NA":"Demon Driver: Time to Burn Rubber"}],
["eu-166","Denki Blocks!","",[],2001,null,"Rage Software","Rage Software / Majesco / Global A",["JP","NA","EU"],{"NA":2001},{"EU":"Denki Blocks!","NA":"Denki Blocks!","JP":"Denki Blocks!"}],
["world-121","Densetsu no Starfy (Legendary Starfy)","",[],2002,null,"TOSE","Nintendo",["JP"],{"JP":2002},{"JP":"Densetsu no Starfy (Legendary Starfy)"}],
["world-122","Densetsu no Starfy 2 (Legendary Starfy 2)","",[],2003,null,"TOSE","Nintendo",["JP"],{"JP":2003},{"JP":"Densetsu no Starfy 2 (Legendary Starfy 2)"}],
["world-123","Densetsu no Starfy 3 (Legendary Starfy 3)","",[],2004,null,"TOSE","Nintendo",["JP"],{"JP":2004},{"JP":"Densetsu no Starfy 3 (Legendary Starfy 3)"}],
["world-124","Derby Stallion Advance","",[],2002,null,"ParityBit","Enterbrain",["JP"],{"JP":2002},{"JP":"Derby Stallion Advance"}],
["world-125","Desert Strike Advance","",[],2002,null,"Budcat Creations","EA Games",["NA"],{"NA":2002},{"NA":"Desert Strike Advance"}],
["eu-167","Dexter's Laboratory: Chess Challenge","",[],2002,null,"Virtucraft","Bam Entertainment",["NA","EU"],{"NA":2002},{"EU":"Dexter's Laboratory: Chess Challenge","NA":"Dexter's Laboratory: Chess Challenge"}],
["eu-168","Dexter's Laboratory: Deesaster Strikes!","",[],2001,null,"Virtucraft","BAM! Entertainment",["NA","EU"],{"NA":2001},{"EU":"Dexter's Laboratory: Deesaster Strikes!","NA":"Dexter's Laboratory: Deesaster Strikes!"}],
["world-126","DiaDroids World: Evil Teikoku no Yabou","",[],2001,null,"","Epoch",["JP"],{"JP":2001},{"JP":"DiaDroids World: Evil Teikoku no Yabou"}],
["world-127","Di Gi Charat: Di Gi Communication","",[],2002,null,"M2","Broccoli",["JP"],{"JP":2002},{"JP":"Di Gi Charat: Di Gi Communication"}],
["world-128","Di Gi Communication 2: Datou! Black GemaGema Dan!","",[],2004,null,"M2","Broccoli",["JP"],{"JP":2004},{"JP":"Di Gi Communication 2: Datou! Black GemaGema Dan!"}],
["eu-169","Digimon Battle Spirit","",[],2003,null,"Dimps","Bandai",["NA","EU"],{"NA":2003},{"EU":"Digimon Battle Spirit","NA":"Digimon Battle Spirit"}],
["eu-170","Digimon Battle Spirit 2","",[],2003,2004,"Dimps","Bandai",["NA","EU"],{"NA":2003,"EU":2004},{"EU":"Digimon Battle Spirit 2","NA":"Digimon Battle Spirit 2"}],
["eu-171","Digimon Racing","",[],2004,null,"Griptonite Games","Bandai",["JP","NA","EU"],{"NA":2004},{"EU":"Digimon Racing","NA":"Digimon Racing","JP":"Digimon Racing"}],
["eu-172","Dinotopia: The Timestone Pirates","",[],2002,null,"RFX Interactive","TDK Mediactive",["NA","EU"],{"NA":2002},{"EU":"Dinotopia: The Timestone Pirates","NA":"Dinotopia: The Timestone Pirates"}],
["eu-173","Disney Princess","",["Disney Princesse","Disney Prinzessinnen","Disney Princesas","Disney Principesse"],2003,null,"Art","Disney Interactive, THQ",["NA","EU"],{"NA":2003},{"EU":"Disney Princess","NA":"Disney Princess"}],
["eu-174","Disney's Princess Royal Adventure","",["Disney Princesses: Aventures Enchantées","Disney Prinzessinnen: Königliches Abenteuer"],2006,null,"HumanSoft","Buena Vista Games",["NA","EU"],{"NA":2006},{"EU":"Disney's Princess Royal Adventure","NA":"Disney's Princess Royal Adventure"}],
["eu-175","Disney Sports Basketball","",[],2002,null,"Konami","Konami",["JP","NA","EU"],{"NA":2002},{"EU":"Disney Sports Basketball","NA":"Disney Sports Basketball","JP":"Disney Sports Basketball"}],
["world-129","Disney Sports Football — football américain","Disney Sports Football",["Disney Sports: American Football"],2002,null,"Konami","Konami",["JP","NA"],{"NA":2002},{"NA":"Disney Sports Football","JP":"Disney Sports: American Football"}],
["eu-176","Disney Sports Motocross","",[],2002,null,"Konami","Konami",["JP","NA","EU"],{"NA":2002},{"EU":"Disney Sports Motocross","NA":"Disney Sports Motocross","JP":"Disney Sports Motocross"}],
["eu-177","Disney Sports Skateboarding","",[],2002,null,"Konami","Konami",["JP","NA","EU"],{"NA":2002},{"EU":"Disney Sports Skateboarding","NA":"Disney Sports Skateboarding","JP":"Disney Sports Skateboarding"}],
["eu-178","Disney Sports Snowboarding","",[],2002,null,"Konami","Konami",["JP","NA","EU"],{"NA":2002},{"EU":"Disney Sports Snowboarding","NA":"Disney Sports Snowboarding","JP":"Disney Sports Snowboarding"}],
["eu-179","Disney Sports Football — football (Soccer)","Disney Sports Soccer",["Disney Sports Soccer","Disney Sports Football"],2002,null,"Konami","Konami",["JP","NA","EU"],{"NA":2002},{"EU":"Disney Sports Football","NA":"Disney Sports Soccer"}],
["eu-180","Disney's Aladdin","",[],2004,null,"Capcom","Capcom",["JP","NA","EU"],{"NA":2004},{"EU":"Disney's Aladdin","NA":"Disney's Aladdin","JP":"Disney's Aladdin"}],
["eu-181","Disney's American Dragon: Jake Long - Rise of the Huntsclan","",[],2006,null,"WayForward","Buena Vista Games",["NA","EU"],{"NA":2006},{"EU":"Disney's American Dragon: Jake Long - Rise of the Huntsclan","NA":"Disney's American Dragon: Jake Long - Rise of the Huntsclan"}],
["eu-182","Disney's Atlantis: The Lost Empire","",["Atlantide: L'Empire Perdu","Atlantis: Das Geheimnis der verlorenen Stadt"],2001,null,"3d6 Games","THQ",["NA","EU"],{"NA":2001},{"EU":"Disney's Atlantis: The Lost Empire","NA":"Disney's Atlantis: The Lost Empire"}],
["eu-183","Disney's Brother Bear","",["Disney's Frère des Ours","Disney's Bären Brüder","Disney Hermano Oso","Disney Koda Fratello Orso"],2003,null,"Vicarious Visions","Disney Interactive, THQ",["NA","EU"],{"NA":2003},{"EU":"Disney's Brother Bear","NA":"Disney's Brother Bear"}],
["eu-184","Disney's Chicken Little","",["Disneys Himmel und Huhn"],2005,null,"Artificial Mind and Movement","Buena Vista Games",["JP","NA","EU"],{"NA":2005},{"EU":"Disney's Chicken Little","NA":"Disney's Chicken Little"}],
["eu-185","Disney's Cinderella: Magical Dreams","",["Disney Cendrillon: Le Bal Enchanté","Disneys Cinderella: Zauberhafte Träume","Disney La Cenicienta: Sueños Mágicos","Disney Cenerentola: Il Sogno si Avvera!"],2005,null,"DC Studios","Buena Vista Games",["NA","EU"],{"NA":2005},{"EU":"Disney's Cinderella: Magical Dreams","NA":"Disney's Cinderella: Magical Dreams"}],
["eu-186","Disney's Extreme Skate Adventure","",[],2003,null,"Vicarious Visions","Activision",["NA","EU"],{"NA":2003},{"EU":"Disney's Extreme Skate Adventure","NA":"Disney's Extreme Skate Adventure"}],
["eu-187","Disney's Herbie: Fully Loaded","",[],2005,null,"Climax","Buena Vista Games",["NA","EU"],{"NA":2005},{"EU":"Disney's Herbie: Fully Loaded","NA":"Disney's Herbie: Fully Loaded"}],
["eu-188","Disney's Home on the Range","Disney Presents Home on the Range",["Disney's Home on the Range","Disney La Ferme se Rebelle","Disney Zafarrancho en el Rancho"],2004,null,"Artificial Mind and Movement","Disney Interactive, Buena Vista Games",["NA","EU"],{"NA":2004},{"EU":"Disney's Home on the Range","NA":"Disney's Home on the Range"}],
["eu-189","Disney's Kim Possible","Disney's Kim Possible: Revenge of Monkey Fist",["Disney's Kim Possible: Revenge of Monkey Fist","Disney's Kim Possible: Monkey Fist's Rache"],2002,2003,"Digital Eclipse","Disney Interactive, THQ",["NA","EU"],{"NA":2002,"EU":2003},{"EU":"Disney's Kim Possible","NA":"Disney's Kim Possible: Revenge of Monkey Fist"}],
["eu-190","Disney's Kim Possible 2: Drakken's Demise","",["Disney's Kim Possible","Disneys Kim Possible: Dr. Drakkens Untergang","Disney Kim Possible: Contra el Doctor Drakken"],2004,2006,"Artificial Mind and Movement","Buena Vista Games ^{NA, PAL} / D3 Publisher ^{JP}",["JP","NA","EU"],{"NA":2004,"JP":2005,"EU":2006},{"EU":"Disney's Kim Possible 2: Drakken's Demise","NA":"Disney's Kim Possible 2: Drakken's Demise","JP":"Disney's Kim Possible"}],
["world-130","Disney's Kim Possible 3: Team Possible","",[],2005,null,"Artificial Mind and Movement","Buena Vista Games",["NA"],{"NA":2005},{"NA":"Disney's Kim Possible 3: Team Possible"}],
["eu-191","Disney's Lilo & Stitch","",[],2002,null,"Digital Eclipse","Disney Interactive, Ubi Soft",["NA","EU"],{"NA":2002},{"EU":"Disney's Lilo & Stitch","NA":"Disney's Lilo & Stitch"}],
["eu-192","Disney's Lilo & Stitch 2","Disney's Lilo & Stitch 2: Hämsterviel Havoc",["Disney's Lilo & Stitch 2: Hämsterviel Havoc","Disney's Lilo and Stitch"],2004,null,"Firemint","Disney Interactive, Buena Vista Games",["JP","NA","EU"],{"NA":2004},{"EU":"Disney's Lilo & Stitch 2","NA":"Disney's Lilo & Stitch 2: Hämsterviel Havoc","JP":"Disney's Lilo and Stitch"}],
["eu-193","Disney's Little Einsteins","",[],2006,null,"InLight Entertainment","Buena Vista Games",["NA","EU"],{"NA":2006},{"EU":"Disney's Little Einsteins","NA":"Disney's Little Einsteins"}],
["eu-194","Disney's The Lion King","Disney's The Lion King 1 1⁄2",["Disney's The Lion King 1 1⁄2","Disney Le Roi Lion","Disneys Der König der Löwen","Disney El Rey Leon","Disney Il Re Leone"],2003,null,"Vicarious Visions","Disney Interactive, THQ",["NA","EU"],{"NA":2003},{"EU":"Disney's The Lion King","NA":"Disney's The Lion King 1 1⁄2"}],
["eu-195","Disney's The Jungle Book 2","Disney's The Jungle Book",["Disney's The Jungle Book","Le Livre de la Jungle 2","Disneys Das Dschungelbuch 2","Disney el Libro de la Selva 2","Disney Il Libro Della Giungla 2"],2003,null,"Visual Impact","Ubi Soft",["NA","EU"],{"NA":2003},{"EU":"Disney's The Jungle Book 2","NA":"Disney's The Jungle Book"}],
["eu-196","Disney's Magical Quest Starring Mickey & Minnie","",["Disney's Mickey to Minnie no Magical Quest"],2002,null,"Capcom, Nintendo","Nintendo",["JP","NA","EU"],{"NA":2002},{"EU":"Disney's Magical Quest Starring Mickey & Minnie","NA":"Disney's Magical Quest Starring Mickey & Minnie","JP":"Disney's Mickey to Minnie no Magical Quest"}],
["eu-197","Disney's Magical Quest 2 Starring Mickey and Minnie","",["Disney's Mickey to Minnie no Magical Quest 2"],2003,null,"Capcom","Capcom",["JP","NA","EU"],{"NA":2003},{"EU":"Disney's Magical Quest 2 Starring Mickey and Minnie","NA":"Disney's Magical Quest 2 Starring Mickey and Minnie","JP":"Disney's Mickey to Minnie no Magical Quest 2"}],
["eu-198","Disney's Magical Quest 3 Starring Mickey & Donald","",["Disney's Mickey to Donald no Magical Quest 3"],2005,null,"Klein Computer Entertainment","Capcom",["JP","NA","EU"],{"NA":2005},{"EU":"Disney's Magical Quest 3 Starring Mickey & Donald","NA":"Disney's Magical Quest 3 Starring Mickey & Donald","JP":"Disney's Mickey to Donald no Magical Quest 3"}],
["eu-199","Disney's Party","",["Mickey no Pocket Resort"],2003,null,"Jupiter","Tomy, Electronic Arts",["JP","NA","EU"],{"JP":2004},{"EU":"Disney's Party","NA":"Disney's Party","JP":"Mickey no Pocket Resort"}],
["eu-200","Disney's Peter Pan: Return to Never Land","",["Peter Pan: Retour au Pays Imaginaire","Disneys Peter Pan: Neue Abenteuer in Nimmerland","Disney Peter Pan: Regreso al País de Nunca Jamás","Disney Peter Pan: Ritorno all Isola che Non c'è","Peter Pan: Terug naar Nooitgedachtland"],2002,null,"Crawfish Interactive","Disney Interactive, Ubi Soft",["NA","EU"],{"NA":2002},{"EU":"Disney's Peter Pan: Return to Never Land","NA":"Disney's Peter Pan: Return to Never Land"}],
["eu-201","Disney's Tarzan: Return to the Jungle","",["Tarzan: L'Appel de la Jungle","Tarzan: Rüeckkehr in den Dschungel"],2002,null,"Digital Eclipse","Activision",["NA","EU"],{"NA":2002},{"EU":"Disney's Tarzan: Return to the Jungle","NA":"Disney's Tarzan: Return to the Jungle"}],
["eu-202","Disney's The Little Mermaid: Magic in Two Kingdoms","",["La Petite Sirene: Aventure Magique entre Terre et Mer","Arielle die Meerjungfrau: Ein Meer voller Abenteuer","Disney La Sirenita: Dos Reinos Mágicos","La Sirenetta: Due Mondi di Magia","Disney's De Kleine Zeemeermin: Magie in Twee Werelden"],2006,null,"Gorilla Systems","Buena Vista Games",["NA","EU"],{"NA":2006},{"EU":"Disney's The Little Mermaid: Magic in Two Kingdoms","NA":"Disney's The Little Mermaid: Magic in Two Kingdoms"}],
["eu-203","Disney's Treasure Planet","",["Disney La Planète au trésor","Disneys Der Schatzplanet","Disney El Planeta del tesoro","Disney Il Pianeta del Tesoro","Disney's Piratenplaneet: De Schat van Kapitein Flint"],2002,null,"Bizarre Creations","Disney Interactive. Ubi Soft",["NA","EU"],{"NA":2002},{"EU":"Disney La Planète au trésor","NA":"Disney's Treasure Planet"}],
["eu-204","DK: King of Swing","",["Bura Bura Donkey"],2005,2005,"Paon","Nintendo",["JP","NA","EU","AU"],{"EU":2005,"JP":2005,"NA":2005},{"EU":"DK: King of Swing","NA":"DK: King of Swing","JP":"Bura Bura Donkey"}],
["eu-205","Dogz","",["Kawaii Koinu: Wonderful"],2004,2005,"MTO","Ubisoft ^{NA, PAL}, MTO ^{JP}",["JP","NA","EU"],{"EU":2005},{"EU":"Dogz","NA":"Dogz","JP":"Kawaii Koinu: Wonderful"}],
["eu-206","Dogz 2","",[],2007,null,"MTO","Ubisoft",["NA","EU"],{"NA":2007},{"EU":"Dogz 2","NA":"Dogz 2"}],
["eu-207","Dogz Fashion","",["Oshare Wanko"],2005,null,"MTO","Ubisoft",["JP","NA","EU"],{"NA":2005},{"EU":"Dogz Fashion","NA":"Dogz Fashion","JP":"Oshare Wanko"}],
["eu-208","Dokapon: Monster Hunter!","Dokapon: Monster Hunter",["Dokapon: Monster Hunter","Dokapon-Q: Monster Hunter!"],2001,2002,"Asmik Ace Entertainment, Inc","AIA",["JP","NA","EU"],{"JP":2001,"NA":2001,"EU":2002},{"EU":"Dokapon: Monster Hunter!","NA":"Dokapon: Monster Hunter","JP":"Dokapon-Q: Monster Hunter!"}],
["world-131","DokiDoki Cooking Series 1: Komugi-Chan no Happy Cake","",[],2002,null,"MTO","MTO",["JP"],{"JP":2002},{"JP":"DokiDoki Cooking Series 1: Komugi-Chan no Happy Cake"}],
["world-132","DokiDoki Cooking Series 2: Gourmet Kitchen: Suteki na Obentou","",[],2003,null,"MTO","MTO",["JP"],{"JP":2003},{"JP":"DokiDoki Cooking Series 2: Gourmet Kitchen: Suteki na Obentou"}],
["world-133","Dokodemo Taikyoku: Yakuman Advance (Play Anywhere Versus Advance)","",[],2001,null,"NDcube","Nintendo",["JP"],{"JP":2001},{"JP":"Dokodemo Taikyoku: Yakuman Advance (Play Anywhere Versus Advance)"}],
["world-134","Domo-kun no Fushigi Terebi","",[],2002,null,"Suzak","Nintendo",["JP"],{"JP":2002},{"JP":"Domo-kun no Fushigi Terebi"}],
["world-135","Don-Chan Puzzle: Hanabi de Don!","",[],2004,null,"Takumi Corporation","Aruze Corp",["JP"],{"JP":2004},{"JP":"Don-Chan Puzzle: Hanabi de Don!"}],
["eu-209","Donald Duck Advance","",["Paperino Advance","Pato Donald Advance"],2001,null,"Ubi Soft Shanghai","Ubi Soft",["JP","NA","EU"],{"NA":2001},{"EU":"Donald Duck Advance","NA":"Donald Duck Advance"}],
["eu-210","Donkey Kong Country","",["Super Donkey Kong"],2003,2003,"Rare","Nintendo",["JP","NA","EU","AU"],{"EU":2003,"NA":2003,"JP":2003},{"EU":"Donkey Kong Country","NA":"Donkey Kong Country","JP":"Super Donkey Kong"}],
["eu-211","Donkey Kong Country 2","",["Super Donkey Kong 2"],2004,2004,"Rare","Nintendo",["JP","NA","EU","AU"],{"EU":2004,"JP":2004,"NA":2004},{"EU":"Donkey Kong Country 2","NA":"Donkey Kong Country 2","JP":"Super Donkey Kong 2"}],
["eu-212","Donkey Kong Country 3","",["Super Donkey Kong 3"],2005,2005,"Rare","Nintendo",["JP","NA","EU"],{"EU":2005,"NA":2005,"JP":2005},{"EU":"Donkey Kong Country 3","NA":"Donkey Kong Country 3","JP":"Super Donkey Kong 3"}],
["eu-213","Doom","",[],2001,null,"David A. Palmer Productions","Activision",["NA","EU"],{"NA":2001},{"EU":"Doom","NA":"Doom"}],
["eu-214","Doom II: Hell on Earth","",[],2002,null,"Torus Games","Activision",["NA","EU","AU"],{"NA":2002},{"EU":"Doom II: Hell on Earth","NA":"Doom II: Hell on Earth"}],
["world-136","Dora the Explorer: The Search for Pirate Pig's Treasure","",[],2002,null,"CinéGroupe","NewKidCo",["NA"],{"NA":2002},{"NA":"Dora the Explorer: The Search for Pirate Pig's Treasure"}],
["world-137","Dora the Explorer: Super Spies","",[],2003,null,"CinéGroupe","Gotham Games",["NA"],{"NA":2003},{"NA":"Dora the Explorer: Super Spies"}],
["eu-215","Dora the Explorer: Super Star Adventures","",["Dora L'exploratrice - Les aventures des super étoiles","Dora the Explorer: Superster Avonturen"],2004,null,"ImaginEngine","Global Star Software ^{NA} The Game Factory ^{PAL}",["NA","EU"],{"NA":2004},{"EU":"Dora the Explorer: Super Star Adventures","NA":"Dora the Explorer: Super Star Adventures"}],
["world-138","Dora's World Adventure","",[],2006,null,"Black Lantern Studios","Global Star Software",["NA"],{"NA":2006},{"NA":"Dora's World Adventure"}],
["world-139","Doraemon Dokodemo Walker (Doraemon Anywhere Walker)","",[],2002,null,"","Epoch",["JP"],{"JP":2002},{"JP":"Doraemon Dokodemo Walker (Doraemon Anywhere Walker)"}],
["world-140","Doraemon Midori No Wakusei (Doraemon's Green Planet)","",[],2001,null,"","Epoch",["JP"],{"JP":2001},{"JP":"Doraemon Midori No Wakusei (Doraemon's Green Planet)"}],
["world-141","Double Dragon Advance","",[],2003,null,"Million","Atlus",["JP","NA"],{"NA":2003,"JP":2004},{"NA":"Double Dragon Advance","JP":"Double Dragon Advance"}],
["world-142","Doubutsujima no Chobi Gurumi","",[],2003,null,"A.I","Rocket Company",["JP"],{"JP":2003},{"JP":"Doubutsujima no Chobi Gurumi"}],
["world-143","Doubutsujima no Chobi Gurumi 2: Tama-chan Monogatari","",[],2004,null,"A.I","Rocket Company",["JP"],{"JP":2004},{"JP":"Doubutsujima no Chobi Gurumi 2: Tama-chan Monogatari"}],
["eu-216","Downforce","",[],2002,2002,"Karma Studios","Titus Interactive",["EU"],{"EU":2002},{"EU":"Downforce"}],
["eu-217","Dr. Mario & Puzzle League","",["Dr. Mario & Panel de Pon"],2005,2005,"Intelligent Systems Nintendo","Nintendo",["JP","NA","EU"],{"JP":2005,"EU":2005,"NA":2005},{"EU":"Dr. Mario & Puzzle League","NA":"Dr. Mario & Puzzle League","JP":"Dr. Mario & Panel de Pon"}],
["eu-218","Dr. Muto","",[],2002,2002,"Digital Eclipse","Midway",["EU"],{"EU":2002},{"EU":"Dr. Muto"}],
["world-144","Dr. Seuss: Green Eggs and Ham","",[],2003,null,"Handheld Games","NewKidCo",["NA"],{"NA":2003},{"NA":"Dr. Seuss: Green Eggs and Ham"}],
["world-145","Dr. Seuss: The Cat in the Hat","",[],2005,null,"Jack of All Games","NewKidCo",["NA"],{"NA":2005},{"NA":"Dr. Seuss: The Cat in the Hat"}],
["eu-219","The Cat in the Hat","Dr. Seuss' The Cat in the Hat",["Dr. Seuss' The Cat in the Hat"],2003,2004,"Digital Eclipse","Vivendi Universal Games",["NA","EU"],{"NA":2003,"EU":2004},{"EU":"The Cat in the Hat","NA":"Dr. Seuss' The Cat in the Hat"}],
["eu-220","Dr. Sudoku","",["Minna no Soft Series: Numpla Advance"],2006,null,"Success","Success, Mastiff, 505 GameStreet",["JP","NA","EU"],{"NA":2006},{"EU":"Dr. Sudoku","NA":"Dr. Sudoku","JP":"Minna no Soft Series: Numpla Advance"}],
["eu-221","Dragon Ball: Advanced Adventure","",[],2004,null,"Dimps","Atari, Bandai, Banpresto",["JP","NA","EU"],{"JP":2004,"NA":2006},{"EU":"Dragon Ball: Advanced Adventure","NA":"Dragon Ball: Advanced Adventure","JP":"Dragon Ball: Advanced Adventure"}],
["world-146","Dragon Ball Z: Buu's Fury","",[],2004,null,"Webfoot","Atari",["NA"],{"NA":2004},{"NA":"Dragon Ball Z: Buu's Fury"}],
["world-147","Dragon Ball Z: Collectible Card Game","",[],2002,null,"ImaginEngine","Infogrames",["NA"],{"NA":2002},{"NA":"Dragon Ball Z: Collectible Card Game"}],
["eu-222","Dragon Ball Z: The Legacy of Goku","",["Dragon Ball Z: L'Héritage de Goku","Dragon Ball Z: Das Erbe von Goku","Dragon Ball Z: El Legado del Goku","Dragon Ball Z: Il Destino di Goku"],2002,null,"Webfoot","Infogrames",["NA","EU"],{"NA":2002},{"EU":"Dragon Ball Z: The Legacy of Goku","NA":"Dragon Ball Z: The Legacy of Goku"}],
["eu-223","Dragon Ball Z: The Legacy of Goku II","",["Dragon Ball Z: L'Héritage de Goku II","Dragon Ball Z: Das Erbe von Goku II","Dragon Ball Z: El Legado del Goku II","Dragon Ball Z: Il Destino di Goku II"],2003,null,"Webfoot","Atari, Infogrames",["JP","NA","EU"],{"NA":2003},{"EU":"Dragon Ball Z: The Legacy of Goku II","NA":"Dragon Ball Z: The Legacy of Goku II"}],
["eu-224","Dragon Ball Z: Supersonic Warriors","",["Dragon Ball Z: Bukuu Tougeki","Dragon Ball Z: Moogongtoogeuk"],2004,null,"Arc System Works","Atari, Bandai, Banpresto",["JP","NA","EU","KR"],{"NA":2004},{"EU":"Dragon Ball Z: Supersonic Warriors","NA":"Dragon Ball Z: Supersonic Warriors","JP":"Dragon Ball Z: Bukuu Tougeki"}],
["eu-225","Dragon Ball Z: Taiketsu","",[],2004,null,"Webfoot","Atari, Bandai",["NA","EU"],{"NA":2004},{"EU":"Dragon Ball Z: Taiketsu","NA":"Dragon Ball Z: Taiketsu"}],
["world-148","Dragon Ball GT: Transformation","",[],2005,null,"Webfoot","Atari",["NA"],{"NA":2005},{"NA":"Dragon Ball GT: Transformation"}],
["world-149","Dragon Drive: World D Break","",[],2003,null,"Zero One","Banpresto",["JP"],{"JP":2003},{"JP":"Dragon Drive: World D Break"}],
["world-150","Dragon Quest Characters: Toruneko no Daibouken 2 Advance","",[],2001,null,"Chunsoft","Square",["JP"],{"JP":2001},{"JP":"Dragon Quest Characters: Toruneko no Daibouken 2 Advance"}],
["world-151","Dragon Quest Characters: Torneko no Daibōken 3 Advance - Fushigi no Dungeon","",[],2004,null,"Rakish","Square Enix",["JP"],{"JP":2004},{"JP":"Dragon Quest Characters: Torneko no Daibōken 3 Advance - Fushigi no Dungeon"}],
["world-152","Dragon Quest Monsters: Caravan Heart","",[],2003,null,"TOSE","Square Enix",["JP"],{"JP":2003},{"JP":"Dragon Quest Monsters: Caravan Heart"}],
["world-153","Dragon Tales: Dragon Adventures","",[],2001,null,"Handheld Games","NewKidCo",["NA"],{"NA":2001},{"NA":"Dragon Tales: Dragon Adventures"}],
["eu-226","Dragon's Rock","",["Dragon's Rock: Drachenfels"],2006,2006,"Independent Arts","East Entertainment Media",["EU"],{"EU":2006},{"EU":"Dragon's Rock"}],
["world-154","Drake & Josh","",[],2007,null,"Artificial Mind and Movement","THQ",["NA"],{"NA":2007},{"NA":"Drake & Josh"}],
["world-155","Drill Dozer","",["Screw Breaker: Goushin Dorirurero"],2005,null,"Game Freak","Nintendo",["JP","NA"],{"JP":2005,"NA":2006},{"NA":"Drill Dozer","JP":"Screw Breaker: Goushin Dorirurero"}],
["eu-227","Driv3r","",[],2005,null,"V3D Production","Atari",["NA","EU"],{"NA":2005},{"EU":"Driv3r","NA":"Driv3r"}],
["eu-228","Driven","",[],2001,2001,"Crawfish Interactive","BAM! Entertainment",["NA","EU"],{"NA":2001,"EU":2001},{"EU":"Driven","NA":"Driven"}],
["eu-229","Driver 2 Advance","",[],2002,null,"Sennari Interactive","Infogrames",["NA","EU","AU"],{"NA":2002},{"EU":"Driver 2 Advance","NA":"Driver 2 Advance"}],
["eu-230","Drome Racers","",[],2003,2003,"Möbius Entertainment","THQ",["NA","EU"],{"EU":2003,"NA":2003},{"EU":"Drome Racers","NA":"Drome Racers"}],
["eu-231","Droopy's Tennis Open","",[],2002,2002,"Bit Managers","Light & Shadow production",["EU"],{"EU":2002},{"EU":"Droopy's Tennis Open"}],
["world-156","Dual Blades","",[],2002,null,"Vivid Image","Metro3D",["JP","NA"],{"NA":2002,"JP":2002},{"NA":"Dual Blades","JP":"Dual Blades"}],
["world-157","Duel Masters","",[],2003,null,"Amble","Takara",["JP"],{"JP":2003},{"JP":"Duel Masters"}],
["eu-232","Duel Masters: Kaijudo Showdown","",[],2004,null,"Mistic Software","Atari",["NA","EU"],{"NA":2004},{"EU":"Duel Masters: Kaijudo Showdown","NA":"Duel Masters: Kaijudo Showdown"}],
["eu-233","Duel Masters: Sempai Legends","",[],2004,null,"Mistic Software","Atari",["NA","EU"],{"NA":2004},{"EU":"Duel Masters: Sempai Legends","NA":"Duel Masters: Sempai Legends"}],
["eu-234","Duel Masters: Shadow of the Code","",[],2004,2004,"Mistic Software","Atari",["NA","EU"],{"EU":2004,"NA":2005},{"EU":"Duel Masters: Shadow of the Code","NA":"Duel Masters: Shadow of the Code"}],
["world-158","Duel Masters 2: Invincible Advance","",[],2004,null,"Amble","Atlus",["JP"],{"JP":2004},{"JP":"Duel Masters 2: Invincible Advance"}],
["world-159","Duel Masters 2: Kirifuda Shoubu Version","",[],2004,null,"Amble","Atlus",["JP"],{"JP":2004},{"JP":"Duel Masters 2: Kirifuda Shoubu Version"}],
["world-160","Duel Masters 3","",[],2004,null,"Amble","Atlus",["JP"],{"JP":2004},{"JP":"Duel Masters 3"}],
["eu-235","Duke Nukem Advance","",[],2002,null,"Torus Games","Take-Two Interactive",["NA","EU"],{"NA":2002},{"EU":"Duke Nukem Advance","NA":"Duke Nukem Advance"}],
["eu-236","Dungeons & Dragons: Eye of the Beholder","",[],2002,null,"Pronto Games","Infogrames",["NA","EU"],{"NA":2002},{"EU":"Dungeons & Dragons: Eye of the Beholder","NA":"Dungeons & Dragons: Eye of the Beholder"}],
["eu-237","Dynasty Warriors Advance","",["Shin Sangoku Musou Advance"],2005,null,"TOSE","Koei",["JP","NA","EU"],{"NA":2005},{"EU":"Dynasty Warriors Advance","NA":"Dynasty Warriors Advance","JP":"Shin Sangoku Musou Advance"}],
["eu-238","Earthworm Jim","",[],2001,null,"Game Titan","Majesco",["NA","EU"],{"NA":2001},{"EU":"Earthworm Jim","NA":"Earthworm Jim"}],
["eu-239","Earthworm Jim 2","",[],2002,null,"Super Empire","Majesco",["NA","EU"],{"NA":2002},{"EU":"Earthworm Jim 2","NA":"Earthworm Jim 2"}],
["eu-240","Ecks vs. Sever","",[],2001,null,"Crawfish Interactive","Bam Entertainment",["NA","EU"],{"NA":2001},{"EU":"Ecks vs. Sever","NA":"Ecks vs. Sever"}],
["eu-241","Ed, Edd n Eddy: Jawbreakers!","",[],2003,null,"Crawfish Interactive","BAM! Entertainment",["NA","EU","AU"],{"NA":2003},{"EU":"Ed, Edd n Eddy: Jawbreakers!","NA":"Ed, Edd n Eddy: Jawbreakers!"}],
["eu-242","Ed, Edd n Eddy: The Mis-Edventures","",[],2005,null,"Artificial Mind and Movement","Midway Games",["NA","EU"],{"NA":2005},{"EU":"Ed, Edd n Eddy: The Mis-Edventures","NA":"Ed, Edd n Eddy: The Mis-Edventures"}],
["eu-243","Eggo Mania","Egg Mania: Eggstreme Madness",["Egg Mania: Eggstreme Madness","Tsukande! Mawashite! Dossun Pazuru Eggo Mania"],2002,null,"HotGen","Kemco",["JP","NA","EU"],{"NA":2002},{"EU":"Eggo Mania","NA":"Egg Mania: Eggstreme Madness","JP":"Tsukande! Mawashite! Dossun Pazuru Eggo Mania"}],
["world-161","Elemix!","",[],2003,null,"SIMS","SIMS Co., Ltd.",["JP"],{"JP":2003},{"JP":"Elemix!"}],
["world-162","Elevator Action Old & New","",[],2002,null,"Taito Corporation","Media Kite",["JP"],{"JP":2002},{"JP":"Elevator Action Old & New"}],
["eu-244","Elf: The Movie","",[],2004,2005,"HumanSoft","Crave Entertainment, Play It! Ltd.",["NA","EU"],{"NA":2004,"EU":2005},{"EU":"Elf: The Movie","NA":"Elf: The Movie"}],
["world-163","Elf Bowling 1 & 2","",[],2005,null,"Black Lantern Studios","Ignition Entertainment",["NA"],{"NA":2005},{"NA":"Elf Bowling 1 & 2"}],
["world-164","Enchanted: Once Upon Andalasia","",[],2007,null,"Artificial Mind and Movement","Disney Interactive Studios",["NA"],{"NA":2007},{"NA":"Enchanted: Once Upon Andalasia"}],
["eu-245","Eragon","",[],2006,null,"Amaze Entertainment","Vivendi Games",["NA","EU"],{"NA":2006},{"EU":"Eragon","NA":"Eragon"}],
["world-165","Erementar Gerad: Huuin Sarashi Kyou (Elemental Gelade: Tozasareshi Uta)","",[],2005,null,"Jupiter","Tomy",["JP"],{"JP":2005},{"JP":"Erementar Gerad: Huuin Sarashi Kyou (Elemental Gelade: Tozasareshi Uta)"}],
["eu-246","ESPN Final Round Golf","ESPN Final Round Golf 2002",["ESPN Final Round Golf 2002","JGTO Golf Master: Japan Tour Golf Game"],2001,null,"Konami Computer Entertainment Nagoya","Konami",["JP","NA","EU"],{"NA":2001},{"EU":"ESPN Final Round Golf","NA":"ESPN Final Round Golf 2002","JP":"JGTO Golf Master: Japan Tour Golf Game"}],
["eu-247","ESPN Great Outdoor Games: Bass Tournament","ESPN Great Outdoor Games: Bass 2002",["ESPN Great Outdoor Games: Bass 2002","Exciting Bass"],2002,null,"Konami","Konami",["JP","NA","EU"],{"NA":2002},{"EU":"ESPN Great Outdoor Games: Bass Tournament","NA":"ESPN Great Outdoor Games: Bass 2002","JP":"Exciting Bass"}],
["eu-248","ESPN International Winter Sports","ESPN International Winter Sports 2002",["ESPN International Winter Sports 2002","Hyper Sports 2002 Winter"],2002,null,"Konami","Konami",["JP","NA","EU"],{"NA":2002},{"EU":"ESPN International Winter Sports","NA":"ESPN International Winter Sports 2002","JP":"Hyper Sports 2002 Winter"}],
["eu-249","ESPN Winter X-Games Snowboarding 2","ESPN Winter X-Games Snowboarding 2002",["ESPN Winter X-Games Snowboarding 2002"],2002,null,"KCEO","Konami",["JP","NA","EU"],{"NA":2002},{"EU":"ESPN Winter X-Games Snowboarding 2","NA":"ESPN Winter X-Games Snowboarding 2002","JP":"ESPN Winter X-Games Snowboarding 2002"}],
["eu-250","ESPN X Games Skateboarding","",[],2001,null,"Konami Honolulu Studio","Konami",["JP","NA","EU"],{"NA":2001},{"EU":"ESPN X Games Skateboarding","NA":"ESPN X Games Skateboarding","JP":"ESPN X Games Skateboarding"}],
["eu-251","E.T. The Extra Terrestrial","",["E.T. el extraterrestre"],2001,null,"Fluid Studios","NewKidCo, Ubi Soft",["NA","EU"],{"NA":2001},{"EU":"E.T. The Extra Terrestrial","NA":"E.T. The Extra Terrestrial"}],
["eu-252","European Super League","",[],2001,2001,"Aqua Pacific","Virgin Interactive",["EU"],{"EU":2001},{"EU":"European Super League"}],
["world-166","everGirl","",[],2005,null,"Artificial Mind and Movement","THQ",["NA"],{"NA":2005},{"NA":"everGirl"}],
["world-167","EX Monopoly","",[],2001,null,"Mobile21","Takara",["JP"],{"JP":2001},{"JP":"EX Monopoly"}],
["eu-253","Extreme Ghostbusters: Code Ecto-1","",[],2002,null,"Magic Pockets","Light &N Shadow Production, DreamCatcher Interactive",["NA","EU"],{"NA":2002},{"EU":"Extreme Ghostbusters: Code Ecto-1","NA":"Extreme Ghostbusters: Code Ecto-1"}],
["world-168","Extreme Mahjong Deluxe: Terminator 21 (Goku Mahjong Deluxe: Mirai Senshi 21)","",[],2001,null,"","Athenag",["JP"],{"JP":2001},{"JP":"Extreme Mahjong Deluxe: Terminator 21 (Goku Mahjong Deluxe: Mirai Senshi 21)"}],
["world-169","Eyeshield 21: Devilbats Devildays","",[],2006,null,"Eighting","Nintendo",["JP"],{"JP":2006},{"JP":"Eyeshield 21: Devilbats Devildays"}],
["world-170","EZ-Talk Shokyuuhen 1","",[],2001,null,"NDcube","KeyNet",["JP"],{"JP":2001},{"JP":"EZ-Talk Shokyuuhen 1"}],
["world-171","EZ-Talk Shokyuuhen 2","",[],2001,null,"NDcube","KeyNet",["JP"],{"JP":2001},{"JP":"EZ-Talk Shokyuuhen 2"}],
["world-172","EZ-Talk Shokyuuhen 3","",[],2001,null,"NDcube","KeyNet",["JP"],{"JP":2001},{"JP":"EZ-Talk Shokyuuhen 3"}],
["world-173","EZ-Talk Shokyuuhen 4","",[],2001,null,"NDcube","KeyNet",["JP"],{"JP":2001},{"JP":"EZ-Talk Shokyuuhen 4"}],
["world-174","EZ-Talk Shokyuuhen 5d","",[],2001,null,"NDcube","KeyNet",["JP"],{"JP":2001},{"JP":"EZ-Talk Shokyuuhen 5d"}],
["world-175","EZ-Talk Shokyuuhen 6","",[],2001,null,"NDcube","KeyNet",["JP"],{"JP":2001},{"JP":"EZ-Talk Shokyuuhen 6"}],
["eu-254","F1 2002","",[],2002,null,"Visual Science","EA Sports",["NA","EU"],{"NA":2002},{"EU":"F1 2002","NA":"F1 2002"}],
["eu-255","F-14 Tomcat","",[],2001,null,"Virtucraft","Majesco",["NA","EU"],{"NA":2001},{"EU":"F-14 Tomcat","NA":"F-14 Tomcat"}],
["world-176","F24: Stealth Fighter","",[],2006,null,"Skyworks Technologies","Majesco",["NA"],{"NA":2006},{"NA":"F24: Stealth Fighter"}],
["world-177","The Fairly OddParents: Breakin' Da Rules","",[],2003,null,"Helixe","THQ",["NA"],{"NA":2003},{"NA":"The Fairly OddParents: Breakin' Da Rules"}],
["eu-256","The Fairly OddParents: Clash with Anti-World","",["Cosmo & Wanda - Wenn Elfen Helfen!: Die Anti-Welt","Los Padrinos Magicos: Contra el Anti-Mundo"],2005,null,"Razorback Developments","THQ",["NA","EU"],{"NA":2005},{"EU":"The Fairly OddParents: Clash with Anti-World","NA":"The Fairly OddParents: Clash with Anti-World"}],
["world-178","The Fairly OddParents: Enter the Cleft","",[],2002,null,"Altron","THQ",["NA"],{"NA":2002},{"NA":"The Fairly OddParents: Enter the Cleft"}],
["eu-257","The Fairly OddParents: Shadow Showdown","",["Cosmo & Wanda: Wenn Elfen Helfen! Das Schattenduell"],2004,null,"Helixe","THQ",["NA","EU","AU"],{"NA":2004},{"EU":"The Fairly OddParents: Shadow Showdown","NA":"The Fairly OddParents: Shadow Showdown"}],
["world-179","F-Zero Climax","",[],2004,null,"Suzak","Nintendo",["JP"],{"JP":2004},{"JP":"F-Zero Climax"}],
["eu-258","F-Zero: GP Legend","",["F-Zero: Falcon Densetsu"],2003,2004,"Suzak","Nintendo",["JP","NA","EU"],{"JP":2003,"EU":2004,"NA":2004},{"EU":"F-Zero: GP Legend","NA":"F-Zero: GP Legend","JP":"F-Zero: Falcon Densetsu"}],
["eu-259","F-Zero: Maximum Velocity","",["F-Zero"],2001,2001,"NDcube","Nintendo",["JP","NA","EU"],{"JP":2001,"NA":2001,"EU":2001},{"EU":"F-Zero: Maximum Velocity","NA":"F-Zero: Maximum Velocity","JP":"F-Zero"}],
["world-180","Famicom Mini: Balloon Fight","",[],2004,null,"Nintendo","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Balloon Fight"}],
["world-181","Famicom Mini: Clu Clu Land","",[],2004,null,"Nintendo","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Clu Clu Land"}],
["world-182","Famicom Mini: Dai-2-ji Super Robot Taisen","",[],2004,null,"Banpresto","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Dai-2-ji Super Robot Taisen"}],
["world-183","Famicom Mini: Dig Dug","",[],2004,null,"Namco","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Dig Dug"}],
["world-184","Famicom Mini: Hikari Shinwa: Palthena no Kagami (Kid Icarus)","",[],2004,null,"Nintendo","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Hikari Shinwa: Palthena no Kagami (Kid Icarus)"}],
["world-185","Famicom Mini: Famicom Mukashi Banashi - Shin Onigashima Zenkouhen","",[],2004,null,"Nintendo","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Famicom Mukashi Banashi - Shin Onigashima Zenkouhen"}],
["world-186","Famicom Mini: Famicom Tantei Club - Kieta Koukeisha Zenkouhen","",[],2004,null,"Nintendo","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Famicom Tantei Club - Kieta Koukeisha Zenkouhen"}],
["world-187","Famicom Mini: Famicom Tantei Club Part II - Ushiro ni Tatsu Shoujo Zenkouhen","",[],2004,null,"Nintendo","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Famicom Tantei Club Part II - Ushiro ni Tatsu Shoujo Zenkouhen"}],
["world-188","Famicom Mini: Mappy","",[],2004,null,"Namco","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Mappy"}],
["world-189","Famicom Mini: Makaimura (Ghosts 'n Goblins)","",[],2004,null,"Capcom","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Makaimura (Ghosts 'n Goblins)"}],
["world-190","Famicom Mini: Mario Bros.","",[],2004,null,"Nintendo","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Mario Bros."}],
["world-191","Famicom Mini: Ganbare Goemon! Karakuri Douchuu","",[],2004,null,"Konami","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Ganbare Goemon! Karakuri Douchuu"}],
["world-192","Famicom Mini: Kidou Senshi Z Gundam - Hot Scramble","",[],2004,null,"Bandai","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Kidou Senshi Z Gundam - Hot Scramble"}],
["world-193","Famicom Mini: Nazo no Murasame-Jou (The Mysterious Murasame Castle)","",[],2004,null,"Nintendo","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Nazo no Murasame-Jou (The Mysterious Murasame Castle)"}],
["world-194","Famicom Mini: SD Gundam World Gachapon Senshi - Scramble Wars","",[],2004,null,"Bandai","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: SD Gundam World Gachapon Senshi - Scramble Wars"}],
["world-195","Famicom Mini: Star Soldier","",[],2004,null,"Hudson Soft","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Star Soldier"}],
["world-196","Famicom Mini: Super Mario Bros. 2","",[],2004,null,"Nintendo","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Super Mario Bros. 2"}],
["world-197","Famicom Mini: Takahashi Meijin no Bouken-jima (Adventure Island)","",[],2004,null,"Hudson Soft","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Takahashi Meijin no Bouken-jima (Adventure Island)"}],
["world-198","Famicom Mini: Twinbee","",[],2004,null,"Konami","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Twinbee"}],
["world-199","Famicom Mini: Wrecking Crew","",[],2004,null,"Nintendo","Nintendo",["JP"],{"JP":2004},{"JP":"Famicom Mini: Wrecking Crew"}],
["world-200","Family Feud","",[],2006,null,"Atomic Planet","Global Star Software",["NA"],{"NA":2006},{"NA":"Family Feud"}],
["world-201","Family Tennis Advance","",[],2002,null,"Natsume Co., Ltd.","Namco",["JP"],{"JP":2002},{"JP":"Family Tennis Advance"}],
["world-202","Famista Advance","",[],2002,null,"","Namco",["JP"],{"JP":2002},{"JP":"Famista Advance"}],
["world-203","Fancy Pocket","",[],2002,null,"","Jorudan",["JP"],{"JP":2002},{"JP":"Fancy Pocket"}],
["eu-260","Fantastic 4","",["Les Fantastiques 4","I Fantastici 4","Los 4 Fantásticos"],2005,null,"Torus Games","Activision",["NA","EU"],{"NA":2005},{"EU":"Fantastic 4","NA":"Fantastic 4"}],
["eu-261","Fantastic Four: Flame On","",["Les Fantastiques 4: Flame On","Los 4 Fantásticos: ¡Llamas a mí!","I Fantastici 4: Flame On"],2005,null,"Torus Games","Activision",["NA","EU"],{"NA":2005},{"EU":"Fantastic Four: Flame On","NA":"Fantastic Four: Flame On"}],
["world-204","Fantastic Children","",[],2005,null,"Inti Creates","Bandai",["JP"],{"JP":2005},{"JP":"Fantastic Children"}],
["world-205","Fantastic Marchen: Keaki Okusan Monogatari","",[],2002,null,"Culture Brain","Culture Brain",["JP"],{"JP":2002},{"JP":"Fantastic Marchen: Keaki Okusan Monogatari"}],
["world-206","Fear Factor: Unleashed","",[],2004,null,"DC Studios","Hip Games",["NA"],{"NA":2004},{"NA":"Fear Factor: Unleashed"}],
["world-207","Field of Nine: Digital Edition 2001","",[],2001,null,"Konami","Konami",["JP"],{"JP":2001},{"JP":"Field of Nine: Digital Edition 2001"}],
["eu-262","FIFA Football 2003","",[],2002,null,"Exient Entertainment","EA Sports",["NA","EU"],{"NA":2002},{"EU":"FIFA Football 2003","NA":"FIFA Football 2003"}],
["eu-263","FIFA Football 2004","",[],2003,null,"Exient Entertainment","EA Sports",["NA","EU"],{"NA":2003},{"EU":"FIFA Football 2004","NA":"FIFA Football 2004"}],
["eu-264","FIFA Football 2005","",[],2004,null,"Exient Entertainment","EA Sports",["NA","EU","AU"],{"NA":2004},{"EU":"FIFA Football 2005","NA":"FIFA Football 2005"}],
["eu-265","FIFA 06","",[],2005,null,"Exient Entertainment","EA Sports",["NA","EU"],{"NA":2005},{"EU":"FIFA 06","NA":"FIFA 06"}],
["eu-266","FIFA 07","",[],2006,null,"Exient Entertainment","EA Sports",["NA","EU"],{"NA":2006},{"EU":"FIFA 07","NA":"FIFA 07"}],
["eu-267","FIFA World Cup: Germany 2006","",[],2006,null,"Exient Entertainment","EA Sports",["NA","EU"],{"NA":2006},{"EU":"FIFA World Cup: Germany 2006","NA":"FIFA World Cup: Germany 2006"}],
["eu-268","FightBox","",[],2004,2004,"Gamezlab","BBC Multimedia",["EU"],{"EU":2004},{"EU":"FightBox"}],
["eu-269","FILA Decathlon","",[],2002,2002,"Athletic Design AB","THQ",["EU"],{"EU":2002},{"EU":"FILA Decathlon"}],
["eu-270","Final Fantasy I & II: Dawn of Souls","",["Final Fantasy I & II Advance"],2004,2004,"TOSE","Square Enix (Japan), Nintendo (overseas)",["JP","NA","EU"],{"JP":2004,"NA":2004,"EU":2004},{"EU":"Final Fantasy I & II: Dawn of Souls","NA":"Final Fantasy I & II: Dawn of Souls","JP":"Final Fantasy I & II Advance"}],
["eu-271","Final Fantasy IV Advance","",[],2005,2006,"TOSE","Square Enix (Japan), Nintendo (overseas)",["JP","NA","EU"],{"NA":2005,"JP":2005,"EU":2006},{"EU":"Final Fantasy IV Advance","NA":"Final Fantasy IV Advance","JP":"Final Fantasy IV Advance"}],
["eu-272","Final Fantasy V Advance","",[],2006,2007,"TOSE","Square Enix (Japan), Nintendo (overseas)",["JP","NA","EU"],{"JP":2006,"NA":2006,"EU":2007},{"EU":"Final Fantasy V Advance","NA":"Final Fantasy V Advance","JP":"Final Fantasy V Advance"}],
["eu-273","Final Fantasy VI Advance","",[],2006,2007,"TOSE","Square Enix (Japan), Nintendo (overseas)",["JP","NA","EU"],{"JP":2006,"NA":2007,"EU":2007},{"EU":"Final Fantasy VI Advance","NA":"Final Fantasy VI Advance","JP":"Final Fantasy VI Advance"}],
["eu-274","Final Fantasy Tactics Advance","",[],2003,2003,"Square","Square Enix (Japan), Nintendo (overseas)",["JP","NA","EU","AU"],{"JP":2003,"NA":2003,"EU":2003},{"EU":"Final Fantasy Tactics Advance","NA":"Final Fantasy Tactics Advance","JP":"Final Fantasy Tactics Advance"}],
["eu-275","Final Fight One","",[],2001,2001,"Capcom","Capcom",["JP","NA","EU"],{"JP":2001,"NA":2001,"EU":2001},{"EU":"Final Fight One","NA":"Final Fight One","JP":"Final Fight One"}],
["eu-276","Finding Nemo","",["Le Monde de Nemo","Findet Nemo","Buscando a Nemo","Alla Ricerca Di Nemo"],2003,2003,"Vicarious Visions","THQ",["JP","NA","EU"],{"NA":2003,"EU":2003},{"EU":"Finding Nemo","NA":"Finding Nemo"}],
["eu-277","Finding Nemo: The Continuing Adventures","",["Finding Nemo: Arata na Bouken","Le Monde de Nemo: L'Aventure Continue","Findet Nemo: Das Abenteuer Geht Weiter","Buscando a Nemo: La Aventura Continúa","Alla Ricerca Di Nemo: L'Avventura Continua!"],2004,2004,"Altron","THQ",["JP","NA","EU"],{"NA":2004,"EU":2004,"JP":2004},{"EU":"Finding Nemo: The Continuing Adventures","NA":"Finding Nemo: The Continuing Adventures","JP":"Finding Nemo: Arata na Bouken"}],
["world-208","Fire Emblem: Fuuin no Tsurugi (Fire Emblem: The Binding Blade)","",[],2002,null,"Intelligent Systems","Nintendo",["JP"],{"JP":2002},{"JP":"Fire Emblem: Fuuin no Tsurugi (Fire Emblem: The Binding Blade)"}],
["eu-278","Fire Emblem","",["Fire Emblem: Rekka no Ken"],2003,2004,"Intelligent Systems","Nintendo",["JP","NA","EU","AU"],{"JP":2003,"NA":2003,"EU":2004},{"EU":"Fire Emblem","NA":"Fire Emblem","JP":"Fire Emblem: Rekka no Ken"}],
["eu-279","Fire Emblem: The Sacred Stones","",["Fire Emblem: Seima no Kousek"],2004,2005,"Intelligent Systems","Nintendo",["JP","NA","EU","AU"],{"JP":2004,"NA":2005,"EU":2005},{"EU":"Fire Emblem: The Sacred Stones","NA":"Fire Emblem: The Sacred Stones","JP":"Fire Emblem: Seima no Kousek"}],
["eu-280","Fire Pro Wrestling","",["Fire Pro Wrestling A"],2001,null,"Vaill","BAM! Entertainment",["JP","NA","EU"],{"NA":2001},{"EU":"Fire Pro Wrestling","NA":"Fire Pro Wrestling","JP":"Fire Pro Wrestling A"}],
["world-209","Fire Pro Wrestling 2","",["Final Fire ProWrestling: Yume no Dantai Unei!"],2002,null,"Spike","BAM! Entertainment",["JP","NA"],{"NA":2002},{"NA":"Fire Pro Wrestling 2","JP":"Final Fire ProWrestling: Yume no Dantai Unei!"}],
["eu-281","The Flintstones: Big Trouble in Bedrock","",[],2001,null,"H2O Entertainment","Crave Entertainment",["NA","EU"],{"NA":2001},{"EU":"The Flintstones: Big Trouble in Bedrock","NA":"The Flintstones: Big Trouble in Bedrock"}],
["eu-282","Flushed Away","",["Souris City","Flutsch und Weg","Ratónpolis","Giù per il Tubo"],2006,null,"Altron","D3 Publisher",["NA","EU"],{"NA":2006},{"EU":"Flushed Away","NA":"Flushed Away"}],
["eu-283","Football Mania","",["Soccer Mania"],2002,null,"Tiertex Design Studios","Electronic Arts, Lego Interactive",["NA","EU"],{"NA":2002},{"EU":"Football Mania","NA":"Soccer Mania"}],
["eu-284","Ford Racing 3","",[],2005,null,"Visual Impact","Empire Interactive",["NA","EU"],{"NA":2005},{"EU":"Ford Racing 3","NA":"Ford Racing 3"}],
["world-210","Formation Soccer 2002","",[],2002,null,"","Spike",["JP"],{"JP":2002},{"JP":"Formation Soccer 2002"}],
["eu-285","Fortress","",[],2001,null,"Pipe Dream Interactive","Majesco",["NA","EU"],{"NA":2001},{"EU":"Fortress","NA":"Fortress"}],
["eu-286","Foster's Home for Imaginary Friends","",[],2006,null,"Collision Studios","Crave Entertainment",["NA","EU"],{"NA":2006},{"EU":"Foster's Home for Imaginary Friends","NA":"Foster's Home for Imaginary Friends"}],
["eu-287","Franklin the Turtle","",[],2005,null,"InterActive Vision Games","The Game Factory",["NA","EU"],{"NA":2005},{"EU":"Franklin the Turtle","NA":"Franklin the Turtle"}],
["eu-288","Franklin's Great Adventures","",["Les Grandes Aventures de Franklin"],2006,null,"Neko Entertainment","The Game Factory",["NA","EU"],{"NA":2006},{"EU":"Franklin's Great Adventures","NA":"Franklin's Great Adventures"}],
["eu-289","Freekstyle","",[],2003,null,"Full Fat","Destination Software",["NA","EU"],{"NA":2003},{"EU":"Freekstyle","NA":"Freekstyle"}],
["eu-290","Frogger Advance: The Great Quest","",[],2002,null,"KCEA","Konami",["NA","EU"],{"NA":2002},{"EU":"Frogger Advance: The Great Quest","NA":"Frogger Advance: The Great Quest"}],
["eu-291","Frogger's Adventures: Temple of the Frog","",[],2001,null,"Konami Software Shanghai","Konami",["NA","EU"],{"NA":2001},{"EU":"Frogger's Adventures: Temple of the Frog","NA":"Frogger's Adventures: Temple of the Frog"}],
["eu-292","Frogger's Adventures 2: The Lost Wand","",["Frogger: Mahou no Kuni no Daibouken"],2002,null,"Konami","Konami",["JP","NA","EU"],{"NA":2002},{"EU":"Frogger's Adventures 2: The Lost Wand","NA":"Frogger's Adventures 2: The Lost Wand","JP":"Frogger: Mahou no Kuni no Daibouken"}],
["world-211","Frogger's Journey: The Forgotten Relic","",["Frogger: Kodaibunmei no Nazo"],2003,null,"Konami","Konami",["JP","NA"],{"NA":2003,"JP":2004},{"NA":"Frogger's Journey: The Forgotten Relic","JP":"Frogger: Kodaibunmei no Nazo"}],
["world-212","From TV animation - One Piece: Mezase! King of Berry","",[],2003,null,"","Banpresto",["JP"],{"JP":2003},{"JP":"From TV animation - One Piece: Mezase! King of Berry"}],
["world-213","From TV animation - One Piece: Nanatsu-jima no Dai-hihō","",["One Piece: Big Secret Treasure of the Seven Phantom Islands","One Piece: Nanatsu Shima no Daihihō","One Piece: Ilgop Seomui Debomool"],2002,null,"","Banpresto",["JP","KR"],{},{"JP":"From TV animation - One Piece: Nanatsu-jima no Dai-hihō"}],
["world-214","Fruits Mura no Doubutsu Tachi","",[],2004,null,"","TDK Core",["JP"],{"JP":2004},{"JP":"Fruits Mura no Doubutsu Tachi"}],
["world-215","Fushigi no Kuni no Alice (Alice's Adventures in Wonderland)","",[],2003,null,"","Global A",["JP"],{"JP":2003},{"JP":"Fushigi no Kuni no Alice (Alice's Adventures in Wonderland)"}],
["world-216","Fushigi no Kuni no Angelique (Angelique's Adventures in Wonderland)","",[],2002,null,"","Koei",["JP"],{"JP":2002},{"JP":"Fushigi no Kuni no Angelique (Angelique's Adventures in Wonderland)"}],
["world-217","Futari wa Pretty Cure: Ariena~i! Yume no Sono wa Daimeikyuu","",[],2004,null,"","Bandai",["JP"],{"JP":2004},{"JP":"Futari wa Pretty Cure: Ariena~i! Yume no Sono wa Daimeikyuu"}],
["world-218","Futari Wa Pretty Cure Max Heart: Maji? Maji!? Fight de IN Janai","",[],2005,null,"","Bandai",["JP"],{"JP":2005},{"JP":"Futari Wa Pretty Cure Max Heart: Maji? Maji!? Fight de IN Janai"}],
["world-219","Gachasute! Dino Device Blue","",[],2002,null,"A.I","Smilesoft",["JP"],{"JP":2002},{"JP":"Gachasute! Dino Device Blue"}],
["world-220","Gachasute! Dino Device Red","",[],2002,null,"A.I","Smilesoft",["JP"],{"JP":2002},{"JP":"Gachasute! Dino Device Red"}],
["world-221","Gachasute! Dino Device 2: Dragon","",[],2003,null,"A.I","Rocket Company",["JP"],{"JP":2003},{"JP":"Gachasute! Dino Device 2: Dragon"}],
["world-222","Gachasute! Dino Device 2: Phoenix","",[],2003,null,"A.I","Rocket Company",["JP"],{"JP":2003},{"JP":"Gachasute! Dino Device 2: Phoenix"}],
["world-223","Gachinko Pro Yakyuu","",[],2002,null,"","Now Production",["JP"],{"JP":2002},{"JP":"Gachinko Pro Yakyuu"}],
["eu-293","Penny Racers","Gadget Racers",["Gadget Racers","Choro Q Advance"],2001,null,"Electronics Application","Konami",["JP","NA","EU"],{},{"EU":"Penny Racers","NA":"Gadget Racers","JP":"Choro Q Advance"}],
["world-224","Gakkou no Kaidan: Hyakuyoubako no Fuuin","",[],2004,null,"","TDK Core",["JP"],{"JP":2004},{"JP":"Gakkou no Kaidan: Hyakuyoubako no Fuuin"}],
["world-225","Gakkou O Tsukurou!! Advance","",[],2001,null,"","Victor",["JP"],{"JP":2001},{"JP":"Gakkou O Tsukurou!! Advance"}],
["world-226","Gakuen Alice: DokiDoki Fushigi Taiken","",[],2004,null,"Rokumendo","Kids Station",["JP"],{"JP":2004},{"JP":"Gakuen Alice: DokiDoki Fushigi Taiken"}],
["world-227","Gakuen Senki Muryou","",[],2003,null,"","MTO",["JP"],{"JP":2003},{"JP":"Gakuen Senki Muryou"}],
["world-228","Galaxy Angel","",[],2002,null,"","Marvelous Entertainment",["JP"],{"JP":2002},{"JP":"Galaxy Angel"}],
["world-229","Galidor: Defenders of the Outer Dimension","",[],2002,null,"Tiertex Design Studios","Electronic Arts, Lego Interactive",["NA"],{"NA":2002},{"NA":"Galidor: Defenders of the Outer Dimension"}],
["eu-294","Game & Watch Gallery Advance","Game & Watch Gallery 4",["Game & Watch Gallery 4"],2002,2002,"TOSE","Nintendo",["NA","EU"],{"EU":2002,"NA":2002},{"EU":"Game & Watch Gallery Advance","NA":"Game & Watch Gallery 4"}],
["eu-295","The Game of Life / Yahtzee / Payday","",[],2005,null,"Black Lantern Studios","Destination Software",["NA","EU"],{"NA":2005},{"EU":"The Game of Life / Yahtzee / Payday","NA":"The Game of Life / Yahtzee / Payday"}],
["world-230","Games Explosion","",[],2006,null,"FrontLine Studios","THQ",["NA"],{"NA":2006},{"NA":"Games Explosion"}],
["world-231","Ganbare! Dodge Fighters","",[],2005,null,"Kamui","Bandai",["JP"],{"JP":2005},{"JP":"Ganbare! Dodge Fighters"}],
["eu-296","Garfield: The Search for Pooky","",["Garfield a la Recherche de Pooky"],2005,null,"InterActive Vision Games","The Game Factory",["NA","EU"],{"NA":2005},{"EU":"Garfield: The Search for Pooky","NA":"Garfield: The Search for Pooky"}],
["eu-297","Garfield and His Nine Lives","",["Garfield et ses Neuf Vies","Garfield und seine Neun Leben"],2006,null,"Lucky Jump","The Game Factory",["NA","EU"],{"NA":2006},{"EU":"Garfield and His Nine Lives","NA":"Garfield and His Nine Lives"}],
["eu-298","Gauntlet / Rampart","",[],2005,null,"EC Interactive Games","DSI Games",["NA","EU"],{},{"EU":"Gauntlet / Rampart","NA":"Gauntlet / Rampart"}],
["world-232","Gauntlet Dark Legacy","",[],2002,null,"Pocket Studios","Midway",["NA"],{"NA":2002},{"NA":"Gauntlet Dark Legacy"}],
["world-233","Gegege no Kitarou: Kiki Ippatsu! Youkai Rettou","",[],2003,null,"","Konami",["JP"],{"JP":2003},{"JP":"Gegege no Kitarou: Kiki Ippatsu! Youkai Rettou"}],
["eu-299","Gekido Advance: Kintaro's Revenge","",[],2002,2002,"Naps Team","Destination Software",["NA","EU"],{"EU":2002,"NA":2003},{"EU":"Gekido Advance: Kintaro's Revenge","NA":"Gekido Advance: Kintaro's Revenge"}],
["world-234","Gekitou Densetsu Noah: Dream Management (Dream Management)","",[],2003,null,"","Game Village",["JP"],{"JP":2003},{"JP":"Gekitou Densetsu Noah: Dream Management (Dream Management)"}],
["world-235","Gem Smashers","",["Pazunin: Uminin no Puzzle de Nimu"],2003,null,"Frame Studios Interactive","Metro3D",["JP","NA"],{"NA":2003,"JP":2003},{"NA":"Gem Smashers","JP":"Pazunin: Uminin no Puzzle de Nimu"}],
["world-236","Genseishin Justirisers: Souchaku! Chikyuu no Senshitachi","",[],2004,null,"WinkySoft","Konami",["JP"],{"JP":2004},{"JP":"Genseishin Justirisers: Souchaku! Chikyuu no Senshitachi"}],
["world-237","Gensou Maden Saiyuki: Hangyaku no Toshin Taishi","",[],2003,null,"","Digital Kids",["JP"],{"JP":2003},{"JP":"Gensou Maden Saiyuki: Hangyaku no Toshin Taishi"}],
["world-238","Gensō Suikoden Card Stories","",[],2001,null,"Will","Konami",["JP"],{"JP":2001},{"JP":"Gensō Suikoden Card Stories"}],
["world-239","Get Ride! AMDriver: Senkou no Hero Tanjou","",[],2004,null,"WinkySoft","Konami",["JP"],{"JP":2004},{"JP":"Get Ride! AMDriver: Senkou no Hero Tanjou"}],
["world-240","Get Ride! AMDriver: Shutsugeki! Battle Party","",[],2004,null,"KCEJ","Konami",["JP"],{"JP":2004},{"JP":"Get Ride! AMDriver: Shutsugeki! Battle Party"}],
["world-241","GET! Boku no Mushi Tsukamaete","",[],2003,null,"Wizard","Kemco",["JP"],{"JP":2003},{"JP":"GET! Boku no Mushi Tsukamaete"}],
["world-242","GetBackers Dakkanya: Jagan Fuuin!","",[],2003,null,"","Konami",["JP"],{"JP":2003},{"JP":"GetBackers Dakkanya: Jagan Fuuin!"}],
["world-243","GetBackers Dakkanya: Jigoku no Scaramouche","",[],2001,null,"Konami","Konami",["JP"],{"JP":2001},{"JP":"GetBackers Dakkanya: Jigoku no Scaramouche"}],
["world-244","GetBackers Dakkanya: Metropolis Dakkan Sakusen!","",[],2003,null,"","Konami",["JP"],{"JP":2003},{"JP":"GetBackers Dakkanya: Metropolis Dakkan Sakusen!"}],
["eu-300","Ghost Rider","",[],2006,null,"Magic Pockets","2K Games",["NA","EU"],{"NA":2006},{"EU":"Ghost Rider","NA":"Ghost Rider"}],
["world-245","Ghost Trap","",[],2002,null,"Artoon","Eidos Interactive",["JP"],{"JP":2002},{"JP":"Ghost Trap"}],
["eu-301","Go! Go! Beckham! Adventure on Soccer Island","",[],2002,2002,"Denki","Rage Software",["EU"],{"EU":2002},{"EU":"Go! Go! Beckham! Adventure on Soccer Island"}],
["eu-302","Godzilla: Domination!","",["Gojira: Kaijuu Dairantou Advance"],2002,null,"WayForward","Infogrames",["JP","NA","EU"],{"NA":2002},{"EU":"Godzilla: Domination!","NA":"Godzilla: Domination!","JP":"Gojira: Kaijuu Dairantou Advance"}],
["world-246","Goemon: New Age Shutsudou!","",[],2002,null,"Konami","Konami",["JP"],{"JP":2002},{"JP":"Goemon: New Age Shutsudou!"}],
["eu-303","Golden Nugget Casino","",[],2004,2005,"Pipe Dream Interactive","Majesco",["NA","EU"],{"NA":2004,"EU":2005},{"EU":"Golden Nugget Casino","NA":"Golden Nugget Casino"}],
["eu-304","Golden Sun","",["Ougon no Taiyou: Hirakareshi Fuuin"],2001,2002,"Camelot Software Planning","Nintendo",["JP","NA","EU"],{"JP":2001,"NA":2001,"EU":2002},{"EU":"Golden Sun","NA":"Golden Sun","JP":"Ougon no Taiyou: Hirakareshi Fuuin"}],
["eu-305","Golden Sun: The Lost Age","",["Ougon no Taiyou: Ushinawareshi Toki","Golden Sun: L'Âge Perdu","Golden Sun: Die Vergessene Epoche","Golden Sun: La Edad Perdida","Golden Sun: L'Era Perduta"],2002,2003,"Camelot Software Planning","Nintendo",["JP","NA","EU","AU"],{"JP":2002,"NA":2003,"EU":2003},{"EU":"Golden Sun: The Lost Age","NA":"Golden Sun: The Lost Age","JP":"Ougon no Taiyou: Ushinawareshi Toki"}],
["eu-306","Gradius Advance","Gradius Galaxies",["Gradius Galaxies","Gradius Generation"],2001,2001,"Konami","Konami",["JP","NA","EU"],{"EU":2001,"NA":2001,"JP":2002},{"EU":"Gradius Advance","NA":"Gradius Galaxies","JP":"Gradius Generation"}],
["world-247","Granbo","",[],2001,null,"","Capcom",["JP"],{"JP":2001},{"JP":"Granbo"}],
["eu-307","Grand Theft Auto Advance","",[],2004,null,"Digital Eclipse","Rockstar Games",["NA","EU"],{"NA":2004},{"EU":"Grand Theft Auto Advance","NA":"Grand Theft Auto Advance"}],
["world-248","Greg Hastings' Tournament Paintball MAX'D","",[],2006,null,"WXP","Activision Value",["NA"],{"NA":2006},{"NA":"Greg Hastings' Tournament Paintball MAX'D"}],
["eu-308","Gremlins: Stripe vs Gizmo","",[],2002,null,"Magic Pockets","DreamCatcher Interactive",["NA","EU"],{"NA":2002},{"EU":"Gremlins: Stripe vs Gizmo","NA":"Gremlins: Stripe vs Gizmo"}],
["world-249","The Grim Adventures of Billy & Mandy","",[],2006,null,"Full Fat","Midway Games",["NA"],{"NA":2006},{"NA":"The Grim Adventures of Billy & Mandy"}],
["world-250","Groove Adventure Rave: Hikari to Yami no Daikessen","",[],2002,null,"KCEJ","Konami",["JP"],{"JP":2002},{"JP":"Groove Adventure Rave: Hikari to Yami no Daikessen"}],
["eu-309","GT Advance Championship Racing","",["Advance GTA"],2001,2001,"MTO","THQ",["JP","NA","EU"],{"JP":2001,"NA":2001,"EU":2001},{"EU":"GT Advance Championship Racing","NA":"GT Advance Championship Racing","JP":"Advance GTA"}],
["eu-310","GT Advance 2: Rally Racing","",["Advance Rally"],2001,2002,"MTO","THQ",["JP","NA","EU"],{"JP":2001,"NA":2002,"EU":2002},{"EU":"GT Advance 2: Rally Racing","NA":"GT Advance 2: Rally Racing","JP":"Advance Rally"}],
["eu-311","GT Advance 3: Pro Concept Racing","",["Advance GT2"],2002,2003,"MTO","THQ",["JP","NA","EU"],{"JP":2002,"NA":2003,"EU":2003},{"EU":"GT Advance 3: Pro Concept Racing","NA":"GT Advance 3: Pro Concept Racing","JP":"Advance GT2"}],
["eu-312","GT Racers","",[],2006,2006,"Aqua Pacific","Liquid Games",["EU"],{"EU":2006},{"EU":"GT Racers"}],
["eu-313","Guilty Gear X: Advance Edition","",[],2002,null,"Arc System Works","Sammy Studios",["JP","NA","EU"],{"NA":2002},{"EU":"Guilty Gear X: Advance Edition","NA":"Guilty Gear X: Advance Edition","JP":"Guilty Gear X: Advance Edition"}],
["world-251","Gumby vs. the Astrobots","",[],2005,null,"Torus Games","Namco",["NA"],{"NA":2005},{"NA":"Gumby vs. the Astrobots"}],
["eu-314","Gunstar Future Heroes","Gunstar Super Heroes",["Gunstar Super Heroes"],2005,2005,"Treasure Co. Ltd","Sega",["JP","NA","EU"],{"JP":2005,"NA":2005,"EU":2005},{"EU":"Gunstar Future Heroes","NA":"Gunstar Super Heroes","JP":"Gunstar Super Heroes"}],
["world-252","Guru Logi Champ","",[],2001,null,"Compile","Compile",["JP"],{"JP":2001},{"JP":"Guru Logi Champ"}],
["world-253","Gyakuten Saiban","",[],2001,null,"Capcom","Capcom",["JP"],{"JP":2001},{"JP":"Gyakuten Saiban"}],
["world-254","Gyakuten Saiban 2","",[],2002,null,"Capcom","Capcom",["JP"],{"JP":2002},{"JP":"Gyakuten Saiban 2"}],
["world-255","Gyakuten Saiban 3","",[],2004,null,"Capcom","Capcom",["JP"],{"JP":2004},{"JP":"Gyakuten Saiban 3"}],
["world-256","Hachiemon","",[],2003,null,"Natsume Co., Ltd.","Namco",["JP"],{"JP":2003},{"JP":"Hachiemon"}],
["world-257","Hagane no Renkinjutsushi: Meisou no Rinbukyoku","",[],2004,null,"Tom Create","Bandai",["JP"],{"JP":2004},{"JP":"Hagane no Renkinjutsushi: Meisou no Rinbukyoku"}],
["world-258","Hagane no Renkinjutsushi: Omoide no Soumeikyoku (Fullmetal Alchemist: Omoide no Sonata)","",[],2004,null,"Tom Create","Bandai",["JP"],{"JP":2004},{"JP":"Hagane no Renkinjutsushi: Omoide no Soumeikyoku (Fullmetal Alchemist: Omoide no Sonata)"}],
["world-259","Hajime no Ippo: The Fighting","",[],2002,null,"Treasure Co. Ltd","ESP Software",["JP"],{"JP":2002},{"JP":"Hajime no Ippo: The Fighting"}],
["world-260","Hamepane Tokyo Mew Mew","",[],2002,null,"WinkySoft","Takara",["JP"],{"JP":2002},{"JP":"Hamepane Tokyo Mew Mew"}],
["world-261","Hamster Club 4: Shigessa Daidassou","",[],2003,null,"Nekogumi","Jorudan",["JP"],{"JP":2003},{"JP":"Hamster Club 4: Shigessa Daidassou"}],
["world-262","Hamster Monogatari 2 GBA","",[],2001,null,"Culture Brain","Culture Brain",["JP"],{"JP":2001},{"JP":"Hamster Monogatari 2 GBA"}],
["world-263","Hamster Monogatari 3 GBA","",[],2002,null,"Culture Brain","Culture Brain",["JP"],{"JP":2002},{"JP":"Hamster Monogatari 3 GBA"}],
["world-264","Hamster Monogatari 3EX, 4, Special","",[],2003,null,"Culture Brain","Culture Brain",["JP"],{"JP":2003},{"JP":"Hamster Monogatari 3EX, 4, Special"}],
["world-265","Hamster Monogatari Collection","",[],2003,null,"Culture Brain","Culture Brain",["JP"],{"JP":2003},{"JP":"Hamster Monogatari Collection"}],
["world-266","Hamster Paradise: Pure Heart","",[],2003,null,"Digital Kids","Atlus",["JP"],{"JP":2003},{"JP":"Hamster Paradise: Pure Heart"}],
["world-267","Hamster Paradise Advanchu","",[],2002,null,"Digital Kids","Atlus",["JP"],{"JP":2002},{"JP":"Hamster Paradise Advanchu"}],
["eu-315","Hamtaro: Ham-Ham Games","",["Tottoko Hamutarou: Hamu-Hamu Sports"],2004,null,"AlphaDream","Nintendo",["JP","NA","EU"],{},{"EU":"Hamtaro: Ham-Ham Games","NA":"Hamtaro: Ham-Ham Games","JP":"Tottoko Hamutarou: Hamu-Hamu Sports"}],
["eu-316","Hamtaro: Ham-Ham Heartbreak","",["Tottoko Hamutaro 3: Love Love Daibōken Dechu"],2002,null,"Pax Softnica","Nintendo",["JP","NA","EU","AU"],{"JP":2002},{"EU":"Hamtaro: Ham-Ham Heartbreak","NA":"Hamtaro: Ham-Ham Heartbreak","JP":"Tottoko Hamutaro 3: Love Love Daibōken Dechu"}],
["eu-317","Hamtaro: Rainbow Rescue","",["Tottoko Hamtaro 4: Nijiiro Daikoushin Dechu"],2003,2004,"AlphaDream","Nintendo",["JP","EU"],{"JP":2003,"EU":2004},{"EU":"Hamtaro: Rainbow Rescue","JP":"Tottoko Hamtaro 4: Nijiiro Daikoushin Dechu"}],
["world-268","Hanabi Hyakkei Advance","",[],2004,null,"","Aruze",["JP"],{"JP":2004},{"JP":"Hanabi Hyakkei Advance"}],
["world-269","Hanafuda Trump Mahjong: Depachika Wayounaka","",[],2002,null,"","Global A",["JP"],{"JP":2002},{"JP":"Hanafuda Trump Mahjong: Depachika Wayounaka"}],
["eu-318","Happy Feet","",[],2006,null,"Artificial Mind and Movement","Midway Games",["NA","EU"],{"NA":2006},{"EU":"Happy Feet","NA":"Happy Feet"}],
["eu-319","Hardcore Pinball","",[],2002,null,"Paragon 5","Telegames",["NA","EU"],{"NA":2002},{"EU":"Hardcore Pinball","NA":"Hardcore Pinball"}],
["eu-320","Hardcore Pool","",[],2004,2004,"FrontLine Studios","Neko Entertainment",["EU"],{"EU":2004},{"EU":"Hardcore Pool"}],
["eu-321","Harlem Globetrotters: World Tour","",[],2006,null,"DSI Games","DSI Games",["NA","EU"],{"NA":2006},{"EU":"Harlem Globetrotters: World Tour","NA":"Harlem Globetrotters: World Tour"}],
["world-270","Harobots: Robo Hero Battling!!","",[],2002,null,"","Sunrise Interactive",["JP"],{"JP":2002},{"JP":"Harobots: Robo Hero Battling!!"}],
["eu-322","Harry Potter: Quidditch World Cup","",["Harry Potter: Coupe du Monde de Quidditch","Harry Potter: Quidditch Weltmeisterschaft","Harry Potter: Quidditch Copa del Mundo","Harry Potter: La Coppa del Mondo di Quidditch","Harry Potter: WK Zwerkbal"],2003,2003,"Magic Pockets","EA Games",["JP","NA","EU"],{"NA":2003,"EU":2003},{"EU":"Harry Potter: Quidditch World Cup","NA":"Harry Potter: Quidditch World Cup","JP":"Harry Potter: Quidditch World Cup"}],
["eu-323","Harry Potter and the Chamber of Secrets","",["Harry Potter to Himitsu no Heya","Harry Potter et la Chambre des Secrets","Harry Potter und die Kammer des Schreckens","Harry Potter y la Cámara Secreta","Harry Potter e la Camera dei Segreti","Harry Potter en de Geheime Kamer"],2002,null,"Eurocom","EA Games",["JP","NA","EU"],{},{"EU":"Harry Potter and the Chamber of Secrets","NA":"Harry Potter and the Chamber of Secrets","JP":"Harry Potter to Himitsu no Heya"}],
["eu-324","Harry Potter and the Goblet of Fire","",["Harry Potter et la Coupe de Feu","Harry Potter und der Feuerkelch","Harry Potter y el Caliz de Fuego","Harry Potter e il Calice Di Fuoco","Harry Potter en de Vuurbeker"],2005,2005,"Magic Pockets","Electronic Arts",["NA","EU"],{"NA":2005,"EU":2005},{"EU":"Harry Potter and the Goblet of Fire","NA":"Harry Potter and the Goblet of Fire"}],
["eu-325","Harry Potter and the Order of the Phoenix","",["Harry Potter et l'Ordre du Phénix","Harry Potter und der Orden des Phönix","Harry Potter y la Orden del Fénix","Harry Potter e l'Ordine della Fenice","Harry Potter en de Orde van de Feniks"],2007,2007,"Visual Impact","Electronic Arts",["NA","EU"],{"NA":2007,"EU":2007},{"EU":"Harry Potter and the Order of the Phoenix","NA":"Harry Potter and the Order of the Phoenix"}],
["eu-326","Harry Potter and the Prisoner of Azkaban","",["Harry Potter to Azkaban no Shuujin","Harry Potter et le Prisonnier d'Azkaban","Harry Potter und der Gefangene von Askaban","Harry Potter y el Prisionero de Azkaban","Harry Potter E Il Prigioniero Di Azkaban","Harry Potter en de Gevangene van Azkaban"],2004,2004,"Griptonite Games","EA Games",["JP","NA","EU"],{"NA":2004,"EU":2004},{"EU":"Harry Potter and the Prisoner of Azkaban","NA":"Harry Potter and the Prisoner of Azkaban","JP":"Harry Potter to Azkaban no Shuujin"}],
["eu-327","Harry Potter and the Philosopher's Stone","Harry Potter and the Sorcerer's Stone",["Harry Potter and the Sorcerer's Stone","Harry Potter to Kenja no Ishi","Harry Potter a L'Ecole des Sorciers","Harry Potter und des Stein der Weisen","Harry Potter y la Piedra Filosofal","Harry Potter e la Pietra Filosofale","Harry Potter en de Steen der Wijzen"],2001,2001,"Griptonite Games","EA Games",["JP","NA","EU"],{"NA":2001,"EU":2001},{"EU":"Harry Potter and the Philosopher's Stone","NA":"Harry Potter and the Sorcerer's Stone","JP":"Harry Potter to Kenja no Ishi"}],
["world-271","Harukanaru Toki no Naka de (Haruka: Beyond the Stream of Time)","",[],2002,null,"Inis","Koei",["JP"],{"JP":2002},{"JP":"Harukanaru Toki no Naka de (Haruka: Beyond the Stream of Time)"}],
["eu-328","Harvest Moon: Friends of Mineral Town","",["Bokujou Monogatari: Mineral Town no Nakama-tachi"],2003,2004,"TOSE","Marvelous Interactive ^{JP}, Natsume Inc. ^{NA}, Nintendo ^{AU}",["JP","NA","EU"],{"JP":2003,"NA":2003,"EU":2004},{"EU":"Harvest Moon: Friends of Mineral Town","NA":"Harvest Moon: Friends of Mineral Town","JP":"Bokujou Monogatari: Mineral Town no Nakama-tachi"}],
["world-272","Harvest Moon: More Friends of Mineral Town","",["Bokujou Monogatari: Mineral Town no Nakama-tachi for Girl"],2003,null,"TOSE","Marvelous Interactive ^{JP}, Natsume Inc. ^{NA}",["JP","NA"],{"JP":2003,"NA":2005},{"NA":"Harvest Moon: More Friends of Mineral Town","JP":"Bokujou Monogatari: Mineral Town no Nakama-tachi for Girl"}],
["world-273","Hatena Satena","",[],2001,null,"Hudson Soft","Hudson Soft",["JP"],{"JP":2001},{"JP":"Hatena Satena"}],
["eu-329","Heidi: The Game","",[],2005,2005,"Independent Arts","East Entertainment Media",["EU"],{"EU":2005},{"EU":"Heidi: The Game"}],
["world-274","Hello! Idol Debut","",[],2004,null,"","TDK Core",["JP"],{"JP":2004},{"JP":"Hello! Idol Debut"}],
["world-275","Hello Kitty Collection: Miracle Fashion Maker","",[],2001,null,"Access","Imagineer",["JP"],{"JP":2001},{"JP":"Hello Kitty Collection: Miracle Fashion Maker"}],
["eu-330","Hello Kitty: Happy Party Pals","",["Hello Kitty: C'est la Fête!","Hello Kitty: Der Große Party-Spaß","Hello Kitty: Feliz Fiesta de Amigos","Hello Kitty: Happy Party"],2005,null,"Webfoot Technologies","THQ",["NA","EU"],{"NA":2005},{"EU":"Hello Kitty: Happy Party Pals","NA":"Hello Kitty: Happy Party Pals"}],
["eu-331","Hey Arnold!: The Movie","",[],2002,null,"Altron","THQ",["NA","EU"],{"NA":2002},{"EU":"Hey Arnold!: The Movie","NA":"Hey Arnold!: The Movie"}],
["eu-332","Hi Hi Puffy AmiYumi: Kaznapped!","",[],2005,null,"Altron","D3Publisher",["JP","NA","EU"],{"NA":2005},{"EU":"Hi Hi Puffy AmiYumi: Kaznapped!","NA":"Hi Hi Puffy AmiYumi: Kaznapped!","JP":"Hi Hi Puffy AmiYumi: Kaznapped!"}],
["world-276","Higanbana","",[],2002,null,"TOSE","Athena",["JP"],{"JP":2002},{"JP":"Higanbana"}],
["eu-333","High Heat Major League Baseball 2002","",[],2001,2001,"Möbius Entertainment","The 3DO Company",["NA","EU"],{"NA":2001,"EU":2001},{"EU":"High Heat Major League Baseball 2002","NA":"High Heat Major League Baseball 2002"}],
["world-277","High Heat Major League Baseball 2003","",[],2002,null,"Möbius Entertainment","The 3DO Company",["JP","NA"],{"NA":2002},{"NA":"High Heat Major League Baseball 2003","JP":"High Heat Major League Baseball 2003"}],
["world-278","High School Musical: Livin' the Dream","",[],2007,null,"Artificial Mind and Movement","Disney Interactive Studios",["NA"],{"NA":2007},{"NA":"High School Musical: Livin' the Dream"}],
["world-279","Hikaru no Go","",[],2002,null,"KCEJ","Konami",["JP"],{"JP":2002},{"JP":"Hikaru no Go"}],
["world-280","Hikaru no Go 2","",[],2001,null,"KCEJ","Konami",["JP"],{"JP":2001},{"JP":"Hikaru no Go 2"}],
["world-281","Princess Blue: Hime Kishi Monogatari","",[],2002,null,"","Tonkin House",["JP"],{"JP":2002},{"JP":"Princess Blue: Hime Kishi Monogatari"}],
["eu-334","The Hobbit: The Prelude to the Lord of the Rings","",["Hobbit no Bouken: Lord of the Rings Hajimari no Monogatari"],2003,null,"Saffire","Vivendi Universal Games",["JP","NA","EU"],{"NA":2003},{"EU":"The Hobbit: The Prelude to the Lord of the Rings","NA":"The Hobbit: The Prelude to the Lord of the Rings","JP":"Hobbit no Bouken: Lord of the Rings Hajimari no Monogatari"}],
["eu-335","Horse & Pony: My Stud Farm","Horsez",["Horsez","Alexandra Ledermann: Aventures au Galop","Pferd & Pony: Mein Gestüt"],2006,null,"Independent Arts","Ubisoft",["NA","EU"],{"NA":2006},{"EU":"Horse & Pony: My Stud Farm","NA":"Horsez"}],
["eu-336","Hot Potato!","",[],2001,2001,"Pukka Games","BAM! Entertainment",["NA","EU"],{"NA":2001,"EU":2001},{"EU":"Hot Potato!","NA":"Hot Potato!"}],
["eu-337","Hot Wheels: All Out","",[],2006,2006,"TwoFiveSix","DSI Games",["NA","EU"],{"NA":2006,"EU":2006},{"EU":"Hot Wheels: All Out","NA":"Hot Wheels: All Out"}],
["eu-338","Hot Wheels: Burnin' Rubber","",["Hot Wheels Advance"],2001,2002,"Altron","THQ",["JP","NA","EU"],{"NA":2001,"EU":2002,"JP":2002},{"EU":"Hot Wheels: Burnin' Rubber","NA":"Hot Wheels: Burnin' Rubber","JP":"Hot Wheels Advance"}],
["eu-339","Hot Wheels: Stunt Track Challenge","",[],2004,2004,"Razorback Developments","THQ",["NA","EU"],{"NA":2004,"EU":2004},{"EU":"Hot Wheels: Stunt Track Challenge","NA":"Hot Wheels: Stunt Track Challenge"}],
["eu-340","Hot Wheels: Velocity X","",[],2002,2002,"Saffire","THQ",["NA","EU"],{"NA":2002,"EU":2002},{"EU":"Hot Wheels: Velocity X","NA":"Hot Wheels: Velocity X"}],
["eu-341","Hot Wheels World Race","",[],2003,2003,"Climax","THQ",["NA","EU"],{"NA":2003,"EU":2003},{"EU":"Hot Wheels World Race","NA":"Hot Wheels World Race"}],
["world-282","Hudson Best Collection Vol. 1: Bomberman Collection (Bomberman / Bomberman II)","",[],2005,null,"Hudson Soft","Hudson Soft",["JP"],{"JP":2005},{"JP":"Hudson Best Collection Vol. 1: Bomberman Collection (Bomberman / Bomberman II)"}],
["world-283","Hudson Best Collection Vol. 2: Lode Runner Collection (Lode Runner / Championship Lode Runner)","",[],2005,null,"Hudson Soft","Hudson Soft",["JP"],{"JP":2005},{"JP":"Hudson Best Collection Vol. 2: Lode Runner Collection (Lode Runner / Championship Lode Runner)"}],
["world-284","Hudson Best Collection Vol. 3: Action Collection (Challenger / Milon's Secret Castle)","",[],2005,null,"Hudson Soft","Hudson Soft",["JP"],{"JP":2005},{"JP":"Hudson Best Collection Vol. 3: Action Collection (Challenger / Milon's Secret Castle)"}],
["world-285","Hudson Best Collection Vol. 4: Nazotoki Collection (Nuts & Milk / Binary Land / Princess Tomato in the Salad Kingdom)","",[],2005,null,"Hudson Soft","Hudson Soft",["JP"],{"JP":2005},{"JP":"Hudson Best Collection Vol. 4: Nazotoki Collection (Nuts & Milk / Binary Land / Princess Tomato in the Salad Kingdom)"}],
["world-286","Hudson Best Collection Vol. 5: Shooting Collection (Star Force / Star Soldier / Starship Hector)","",[],2006,null,"Hudson Soft","Hudson Soft",["JP"],{"JP":2006},{"JP":"Hudson Best Collection Vol. 5: Shooting Collection (Star Force / Star Soldier / Starship Hector)"}],
["world-287","Hudson Best Collection Vol. 6: Bōkenjima Collection (Adventure Island / Adventure Island II / Adventure Island III / Adventure Island IV)","",[],2006,null,"Hudson Soft","Hudson Soft",["JP"],{"JP":2006},{"JP":"Hudson Best Collection Vol. 6: Bōkenjima Collection (Adventure Island / Adventure Island II / Adventure Island III / Adventure Island IV)"}],
["eu-342","Hugo: Bukkazoom!","",[],2003,2003,"ITE Media","Namco",["EU"],{"EU":2003},{"EU":"Hugo: Bukkazoom!"}],
["eu-343","Hugo: The Evil Mirror","",[],2002,2002,"ITE Media","Namco",["NA","EU"],{"EU":2002,"NA":2005},{"EU":"Hugo: The Evil Mirror","NA":"Hugo: The Evil Mirror"}],
["world-288","Hunter X Hunter: Minna Tomodachi Daisakusen!!","",[],2003,null,"","Konami",["JP"],{"JP":2003},{"JP":"Hunter X Hunter: Minna Tomodachi Daisakusen!!"}],
["world-289","I Spy Challenger!","",[],2002,null,"Black Hammer Game","Scholastic, Inc.",["NA"],{"NA":2002},{"NA":"I Spy Challenger!"}],
["eu-344","Ice Age","",[],2002,null,"Artificial Mind and Movement","Ubi Soft",["JP","NA","EU"],{"NA":2002},{"EU":"Ice Age","NA":"Ice Age","JP":"Ice Age"}],
["eu-345","Ice Age 2: The Meltdown","",[],2006,null,"Amaze Entertainment","Vivendi Universal Games",["NA","EU"],{"NA":2006},{"EU":"Ice Age 2: The Meltdown","NA":"Ice Age 2: The Meltdown"}],
["eu-346","Ice Nine","",[],2005,null,"Torus Games","BAM! Entertainment",["NA","EU"],{"NA":2005},{"EU":"Ice Nine","NA":"Ice Nine"}],
["eu-347","The Incredible Hulk","",[],2003,null,"Pocket Studios","Universal Interactive",["NA","EU"],{"NA":2003},{"EU":"The Incredible Hulk","NA":"The Incredible Hulk"}],
["eu-348","The Incredibles","",["Mr. Incredible","Les Indestructibles","Die Unglaublichen","Los Increíbles","Gli Incredibili: Una \"Normale\" Famiglia di Supereroi"],2004,2004,"Helixe","THQ",["JP","NA","EU"],{"NA":2004,"EU":2004},{"EU":"The Incredibles","NA":"The Incredibles","JP":"Mr. Incredible"}],
["eu-349","The Incredibles: Rise of the Underminer","",["Mr. Incredible: Kyouteki Underminer Toujou","Les Indestructibles: La Terrible Attaque du Démolisseur","Die Unglaublichen: Der Angriff des Tunnelgräbers","Los Increíbles: La Amenza del Socavador","Gli Incredibili: L'ascesa del Minatore"],2005,2005,"Helixe","THQ * JP: Sega",["JP","NA","EU"],{"NA":2005,"EU":2005,"JP":2006},{"EU":"The Incredibles: Rise of the Underminer","NA":"The Incredibles: Rise of the Underminer","JP":"Mr. Incredible: Kyouteki Underminer Toujou"}],
["world-290","Initial D: Another Stage","",[],2002,null,"Sammy Studios","Sammy Studios",["JP"],{"JP":2002},{"JP":"Initial D: Another Stage"}],
["eu-350","Inspector Gadget: Advance Mission","",[],2001,null,"Magic Pockets","Light & Shadow Production DreamCatcher Interactive",["NA","EU"],{"NA":2001},{"EU":"Inspector Gadget: Advance Mission","NA":"Inspector Gadget: Advance Mission"}],
["eu-351","Inspector Gadget Racing","",[],2003,2003,"Bit Managers","Light & Shadow Production",["EU"],{"EU":2003},{"EU":"Inspector Gadget Racing"}],
["eu-352","International Karate Advanced","",[],2001,2001,"","Studio 3",["EU"],{"EU":2001},{"EU":"International Karate Advanced"}],
["eu-353","IK+ (International Karate Plus)","",[],2003,null,"Ignition Entertainment","AIA",["NA","EU"],{"NA":2003},{"EU":"IK+ (International Karate Plus)","NA":"IK+ (International Karate Plus)"}],
["eu-354","International Superstar Soccer","",["Jikkyou World Soccer Pocket"],2001,null,"Konami","Konami",["JP","EU"],{},{"EU":"International Superstar Soccer","JP":"Jikkyou World Soccer Pocket"}],
["eu-355","International Superstar Soccer Advance","",["Jikkyou World Soccer Pocket 2"],2003,null,"Konami","Konami",["JP","EU"],{},{"EU":"International Superstar Soccer Advance","JP":"Jikkyou World Soccer Pocket 2"}],
["world-291","Inukko Club: Fukumaru no Daibouken","",[],2002,null,"","Jorudan",["JP"],{"JP":2002},{"JP":"Inukko Club: Fukumaru no Daibouken"}],
["world-292","Inuyasha: Naraku no Wana! Mayoi no Mori no Shoutaijou","",[],2003,null,"WinkySoft","Takara",["JP"],{"JP":2003},{"JP":"Inuyasha: Naraku no Wana! Mayoi no Mori no Shoutaijou"}],
["eu-356","Invader","",[],2002,2002,"Formula","Xicat Interactive",["EU"],{"EU":2002},{"EU":"Invader"}],
["eu-357","The Invincible Iron Man","",[],2002,2003,"Torus Games","Activision",["NA","EU"],{"NA":2002,"EU":2003},{"EU":"The Invincible Iron Man","NA":"The Invincible Iron Man"}],
["eu-358","Iridion 3D","",[],2001,2001,"Shin'en","Majesco",["NA","EU"],{"NA":2001,"EU":2001},{"EU":"Iridion 3D","NA":"Iridion 3D"}],
["eu-359","Iridion II","",[],2003,2003,"Shin'en","Majesco Vivendi Universal Games",["NA","EU"],{"NA":2003,"EU":2003},{"EU":"Iridion II","NA":"Iridion II"}],
["world-293","Isseki Hacchou: Kore 1-pon de 8 Shurui!","",[],2002,null,"","Konami",["JP"],{"JP":2002},{"JP":"Isseki Hacchou: Kore 1-pon de 8 Shurui!"}],
["eu-360","Island Xtreme Stunts","",[],2002,null,"Silicon Dreams Studio","Electronic Arts Lego Interactive",["NA","EU"],{"NA":2002},{"EU":"Island Xtreme Stunts","NA":"Island Xtreme Stunts"}],
["eu-361","It's Mr. Pants","",[],2005,null,"Rare","THQ",["NA","EU"],{"NA":2005},{"EU":"It's Mr. Pants","NA":"It's Mr. Pants"}],
["world-294","J.League Pocket","",[],2001,null,"KCEO","Konami",["JP"],{"JP":2001},{"JP":"J.League Pocket"}],
["world-295","J-League Pocket 2","",[],2002,null,"Konami","Konami",["JP"],{"JP":2002},{"JP":"J-League Pocket 2"}],
["world-296","J-League Winning Eleven Advance 2002","",[],2002,null,"Konami","Konami",["JP"],{"JP":2002},{"JP":"J-League Winning Eleven Advance 2002"}],
["world-297","J.League Pro Soccer Club o Tsukurou! Advance","",[],2002,null,"Smilebit","Sega",["JP"],{"JP":2002},{"JP":"J.League Pro Soccer Club o Tsukurou! Advance"}],
["eu-362","Jackie Chan Adventures: Legend of the Dark Hand","",["Les Aventures de Jackie Chan: La Legende de la Main Noire"],2001,null,"Torus Games","Activision",["NA","EU"],{"NA":2001},{"EU":"Jackie Chan Adventures: Legend of the Dark Hand","NA":"Jackie Chan Adventures: Legend of the Dark Hand"}],
["world-298","Jaja-Kun Jr. Denshouki","",[],2004,null,"","Jaleco Entertainment",["JP"],{"JP":2004},{"JP":"Jaja-Kun Jr. Denshouki"}],
["eu-363","James Pond: Codename Robocod","",[],2005,null,"Creature Labs","Valcon Games",["NA","EU"],{"NA":2005},{"EU":"James Pond: Codename Robocod","NA":"James Pond: Codename Robocod"}],
["world-299","Japan Pro Mahjong Renmei Kounin: Tetsuman Advance","",[],2002,null,"","Kaga Tech",["JP"],{"JP":2002},{"JP":"Japan Pro Mahjong Renmei Kounin: Tetsuman Advance"}],
["eu-364","Jazz Jackrabbit","",[],2002,2003,"Game Titan","Jaleco Entertainment",["NA","EU"],{"NA":2002,"EU":2003},{"EU":"Jazz Jackrabbit","NA":"Jazz Jackrabbit"}],
["eu-365","Jet Set Radio","Jet Grind Radio",["Jet Grind Radio"],2003,2004,"Vicarious Visions","Sega, THQ",["NA","EU"],{"NA":2003,"EU":2004},{"EU":"Jet Set Radio","NA":"Jet Grind Radio"}],
["eu-366","Jimmy Neutron: Boy Genius","",["Jimmy Neutron un Garçon Génial","Jimmy Neutron der Mutige Erfinder","Jimmy Neutron: El Niño Inventor"],2001,null,"HumanSoft","THQ",["NA","EU"],{"NA":2001},{"EU":"Jimmy Neutron: Boy Genius","NA":"Jimmy Neutron: Boy Genius"}],
["world-300","Jinsei Game Advance","",[],2002,null,"","Takara",["JP"],{"JP":2002},{"JP":"Jinsei Game Advance"}],
["world-301","Jissen Pachi-Slot Hisshouhou! Juuou Advance","",[],2002,null,"","Sammy Studios",["JP"],{"JP":2002},{"JP":"Jissen Pachi-Slot Hisshouhou! Juuou Advance"}],
["eu-367","Jonny Moseley Mad Trix","",[],2002,null,"GFX Construction","3DO",["NA","EU"],{"NA":2002},{"EU":"Jonny Moseley Mad Trix","NA":"Jonny Moseley Mad Trix"}],
["world-302","JGTO Golf Master Mobile","",[],2001,null,"Konami","Konami",["JP"],{"JP":2001},{"JP":"JGTO Golf Master Mobile"}],
["eu-368","Juka and the Monophonic Menace","",[],2005,2005,"Orbital Media","SouthPeak Games",["NA","EU"],{"EU":2005,"NA":2006},{"EU":"Juka and the Monophonic Menace","NA":"Juka and the Monophonic Menace"}],
["world-303","Jurassic Park Institute Tour: Dinosaur Rescue","",[],2003,null,"","Rocket Company",["JP"],{"JP":2003},{"JP":"Jurassic Park Institute Tour: Dinosaur Rescue"}],
["eu-369","Jurassic Park III: Dino Attack","Jurassic Park III: Island Attack",["Jurassic Park III: Island Attack","Jurassic Park III: Advanced Action"],2001,null,"Mobile21","Konami",["JP","NA","EU","AU"],{"NA":2001},{"EU":"Jurassic Park III: Dino Attack","NA":"Jurassic Park III: Island Attack","JP":"Jurassic Park III: Advanced Action"}],
["eu-370","Jurassic Park III: Park Builder","",["Jurassic Park III: Kyouryuu ni ai ni Ikou!"],2001,null,"Konami","Konami",["JP","NA","EU"],{"NA":2001},{"EU":"Jurassic Park III: Park Builder","NA":"Jurassic Park III: Park Builder","JP":"Jurassic Park III: Kyouryuu ni ai ni Ikou!"}],
["eu-371","Jurassic Park III: The DNA Factor","",["Jurassic Park III: Ushinawareta Idenshi"],2001,null,"Konami","Konami",["JP","NA","EU"],{"NA":2001},{"EU":"Jurassic Park III: The DNA Factor","NA":"Jurassic Park III: The DNA Factor","JP":"Jurassic Park III: Ushinawareta Idenshi"}],
["eu-372","Justice League: Injustice for All","",[],2002,null,"Saffire","Midway",["NA","EU"],{"NA":2002},{"EU":"Justice League: Injustice for All","NA":"Justice League: Injustice for All"}],
["world-304","Justice League: Chronicles","",[],2003,null,"Full Fat","Midway",["NA"],{"NA":2003},{"NA":"Justice League: Chronicles"}],
["eu-373","Justice League Heroes: The Flash","",["Heros de la Ligue des Justiciers: Flash"],2006,null,"WayForward","Warner Bros. Interactive Entertainment",["NA","EU","AU"],{"NA":2006},{"EU":"Justice League Heroes: The Flash","NA":"Justice League Heroes: The Flash"}],
["world-305","K-1 Pocket Grand Prix","",[],2002,null,"Daft","Konami",["JP"],{"JP":2002},{"JP":"K-1 Pocket Grand Prix"}],
["world-306","K-1 Pocket Grand Prix 2","",[],2002,null,"Daft","Konami",["JP"],{"JP":2002},{"JP":"K-1 Pocket Grand Prix 2"}],
["world-307","Kaeru B Back","",[],2002,null,"","Kadokawa Shoten",["JP"],{"JP":2002},{"JP":"Kaeru B Back"}],
["world-308","Kaiketsu Zorori to Mahou no Yuuenchi","",[],2004,null,"Suzak","Bandai",["JP"],{"JP":2004},{"JP":"Kaiketsu Zorori to Mahou no Yuuenchi"}],
["world-309","Kamaitachi no Yoru Advance (Banshee's Last Cry)","",[],2002,null,"","ChunSoft",["JP"],{"JP":2002},{"JP":"Kamaitachi no Yoru Advance (Banshee's Last Cry)"}],
["world-310","Kami no Kijutsu: Illusion of the Evil Eyes","",[],2002,null,"KCEJ","Konami",["JP"],{"JP":2002},{"JP":"Kami no Kijutsu: Illusion of the Evil Eyes"}],
["eu-374","Kao the Kangaroo","",[],2001,null,"Titus Interactive Studio","Titus Interactive",["NA","EU"],{"NA":2001},{"EU":"Kao the Kangaroo","NA":"Kao the Kangaroo"}],
["world-311","Kappa no Kai-Kata: Katan Daibouken","",[],2005,null,"KCEJ","Konami",["JP"],{"JP":2005},{"JP":"Kappa no Kai-Kata: Katan Daibouken"}],
["eu-375","Karnaaj Rally","",[],2002,null,"Paragon 5","Jaleco Entertainment",["NA","EU"],{"NA":2002},{"EU":"Karnaaj Rally","NA":"Karnaaj Rally"}],
["world-312","Kawa no Nushi Tsuri 3 & 4","",[],2006,null,"TOSE","Marvelous Entertainment",["JP"],{"JP":2006},{"JP":"Kawa no Nushi Tsuri 3 & 4"}],
["world-313","Kawa no Nushi Tsuri 5","",[],2002,null,"TOSE","Victor Interactive Software",["JP"],{"JP":2002},{"JP":"Kawa no Nushi Tsuri 5"}],
["world-314","Kawaii Pet Game Gallery","",[],2003,null,"Culture Brain","Culture Brain",["JP"],{"JP":2003},{"JP":"Kawaii Pet Game Gallery"}],
["world-315","Kawaii Pet Game Gallery 2","",[],2004,null,"Culture Brain","Culture Brain",["JP"],{"JP":2004},{"JP":"Kawaii Pet Game Gallery 2"}],
["world-316","Kawaii Pet Shop Monogatari 3","",[],2002,null,"","Pacific Century Cyber Works",["JP"],{"JP":2002},{"JP":"Kawaii Pet Shop Monogatari 3"}],
["world-317","Keitai Denjū Telefang 2: Power Version","",[],2002,null,"Natsume Co., Ltd.","Smilesoft",["JP"],{"JP":2002},{"JP":"Keitai Denjū Telefang 2: Power Version"}],
["world-318","Keitai Denjū Telefang 2: Speed Version","",[],2002,null,"Natsume Co., Ltd.","Smilesoft",["JP"],{"JP":2002},{"JP":"Keitai Denjū Telefang 2: Speed Version"}],
["eu-376","Kelly Slater's Pro Surfer","",[],2002,null,"HotGen","Activision",["NA","EU","AU"],{"NA":2002},{"EU":"Kelly Slater's Pro Surfer","NA":"Kelly Slater's Pro Surfer"}],
["world-319","Keroro Gunsō Taiketsu! Gekisō Keronprix Daisakusen de Arimasu!!","",[],2004,null,"","Sunrise Interactive",["JP"],{"JP":2004},{"JP":"Keroro Gunsō Taiketsu! Gekisō Keronprix Daisakusen de Arimasu!!"}],
["world-320","Kerplunk! / Toss Across / Tip It","",[],2006,null,"Gravity-I","Destination Software",["NA"],{"NA":2006},{"NA":"Kerplunk! / Toss Across / Tip It"}],
["world-321","Kessakusen! Ganbare Goemon 1 & 2","",[],2005,null,"","Konami",["JP"],{"JP":2005},{"JP":"Kessakusen! Ganbare Goemon 1 & 2"}],
["eu-377","Kid Paddle","",[],2005,2005,"Mistic Software","Atari Europe",["EU"],{"EU":2005},{"EU":"Kid Paddle"}],
["world-322","Kidou Gekidan Haro Ichiza: Haro no Puyo Puyo","",[],2005,null,"","Bandai",["JP"],{"JP":2005},{"JP":"Kidou Gekidan Haro Ichiza: Haro no Puyo Puyo"}],
["world-323","Kidou Senshi Gundam Seed Destiny","",[],2004,null,"Natsume Co., Ltd.","Bandai",["JP"],{"JP":2004},{"JP":"Kidou Senshi Gundam Seed Destiny"}],
["world-324","Kidou Tenshi Angelic Layer","",[],2001,null,"","Epoch",["JP"],{"JP":2001},{"JP":"Kidou Tenshi Angelic Layer"}],
["world-325","Kid's Cards","",[],2006,null,"SkyRiver Studios","Majesco",["NA"],{"NA":2006},{"NA":"Kid's Cards"}],
["eu-378","Kill Switch","",[],2004,null,"Visual Impact","Destination Software",["NA","EU"],{"NA":2004},{"EU":"Kill Switch","NA":"Kill Switch"}],
["eu-379","Killer 3D Pool","",[],2005,null,"Gravity-I","Destination Software",["NA","EU"],{},{"EU":"Killer 3D Pool","NA":"Killer 3D Pool"}],
["eu-380","The King of Fighters EX: Neo Blood","",[],2002,2002,"Artoon","Marvelous Entertainment ^{JP} / Sammy Studios ^{NA, PAL}",["JP","NA","EU"],{"JP":2002,"EU":2002,"NA":2002},{"EU":"The King of Fighters EX: Neo Blood","NA":"The King of Fighters EX: Neo Blood","JP":"The King of Fighters EX: Neo Blood"}],
["eu-381","The King of Fighters EX2: Howling Blood","",[],2003,2003,"Marvelous Entertainment / Sun-Tec","Marvelous Entertainment ^{JP} / Atlus ^{NA}",["JP","NA","EU"],{"JP":2003,"EU":2003,"NA":2003},{"EU":"The King of Fighters EX2: Howling Blood","NA":"The King of Fighters EX2: Howling Blood","JP":"The King of Fighters EX2: Howling Blood"}],
["eu-382","Kingdom Hearts: Chain of Memories","",[],2004,2005,"Jupiter","Square Enix",["JP","NA","EU","AU"],{"JP":2004,"NA":2004,"EU":2005},{"EU":"Kingdom Hearts: Chain of Memories","NA":"Kingdom Hearts: Chain of Memories","JP":"Kingdom Hearts: Chain of Memories"}],
["world-326","Kinniku Banzuke: Kimeru! Kiseki no Kanzen Seiha","",[],2001,null,"KCE Studios","Konami",["JP"],{"JP":2001},{"JP":"Kinniku Banzuke: Kimeru! Kiseki no Kanzen Seiha"}],
["world-327","Kinniku Banzuke: Kongou-Kun no Daibouken!","",[],2001,null,"Jupiter Multimedia","Konami",["JP"],{"JP":2001},{"JP":"Kinniku Banzuke: Kongou-Kun no Daibouken!"}],
["eu-383","Kirby: Nightmare in Dream Land","",["Hoshi no Kirby: Yume no Izumi Deluxe"],2002,2003,"HAL Laboratory","Nintendo",["JP","NA","EU","AU"],{"JP":2002,"NA":2002,"EU":2003},{"EU":"Kirby: Nightmare in Dream Land","NA":"Kirby: Nightmare in Dream Land","JP":"Hoshi no Kirby: Yume no Izumi Deluxe"}],
["eu-384","Kirby & the Amazing Mirror","",["Hoshi no Kirby: Kagami no Daimeikyuu"],2004,2004,"Flagship / Dimps / HAL Laboratory / Arika","Nintendo",["JP","NA","EU","AU"],{"JP":2004,"EU":2004,"NA":2004},{"EU":"Kirby & the Amazing Mirror","NA":"Kirby & the Amazing Mirror","JP":"Hoshi no Kirby: Kagami no Daimeikyuu"}],
["world-328","Kiss x Kiss: Seirei Gakuen","",[],2004,null,"Kamui","Bandai",["JP"],{"JP":2004},{"JP":"Kiss x Kiss: Seirei Gakuen"}],
["eu-385","Klax / Marble Madness","",[],2005,null,"Frame Studios Interactive","Destination Software",["NA","EU"],{"NA":2005},{"EU":"Klax / Marble Madness","NA":"Klax / Marble Madness"}],
["world-329","Klonoa Heroes: Densetsu no Star Medal","",[],2002,null,"Namco","Namco",["JP"],{"JP":2002},{"JP":"Klonoa Heroes: Densetsu no Star Medal"}],
["eu-386","Klonoa: Empire of Dreams","",["Kaze no Klonoa: Yumemiru Teikoku"],2001,2002,"Namco / Now Production","Namco",["JP","NA","EU","AU"],{"JP":2001,"NA":2001,"EU":2002},{"EU":"Klonoa: Empire of Dreams","NA":"Klonoa: Empire of Dreams","JP":"Kaze no Klonoa: Yumemiru Teikoku"}],
["world-330","Klonoa 2: Dream Champ Tournament","",["Kaze no Klonoa G2: Dream Champ Tournament"],2002,null,"Namco / Now Production","Namco",["JP","NA"],{"JP":2002,"NA":2005},{"NA":"Klonoa 2: Dream Champ Tournament","JP":"Kaze no Klonoa G2: Dream Champ Tournament"}],
["eu-387","The Koala Brothers: Outback Adventures","",["Les Freres Koalas: Aventures en Australie"],2006,null,"Sirius Games","The Game Factory",["NA","EU"],{"NA":2006},{"EU":"The Koala Brothers: Outback Adventures","NA":"The Koala Brothers: Outback Adventures"}],
["world-331","Koinu to Issho! Aijou Monogatari","",[],2003,null,"Culture Brain","Culture Brain",["JP"],{"JP":2003},{"JP":"Koinu to Issho! Aijou Monogatari"}],
["world-332","Koinu to Issho! 2","",[],2004,null,"Culture Brain","Culture Brain",["JP"],{"JP":2004},{"JP":"Koinu to Issho! 2"}],
["world-333","Koinu-Chan no Hajimete no Osanpo: Koino no Kokoro Ikusei Game","",[],2003,null,"TDK Mediactive","TDK Mediactive",["JP"],{"JP":2003},{"JP":"Koinu-Chan no Hajimete no Osanpo: Koino no Kokoro Ikusei Game"}],
["eu-388","Konami Collector's Series: Arcade Classics","Konami Collector's Series: Arcade Advanced",["Konami Collector's Series: Arcade Advanced","Konami Arcade Game Collection"],2002,2002,"Konami","Konami",["JP","NA","EU"],{"NA":2002,"JP":2002,"EU":2002},{"EU":"Konami Collector's Series: Arcade Classics","NA":"Konami Collector's Series: Arcade Advanced","JP":"Konami Arcade Game Collection"}],
["world-334","Konchuu Monster: Battle Master","",[],2005,null,"Culture Brain","Culture Brain",["JP"],{"JP":2005},{"JP":"Konchuu Monster: Battle Master"}],
["world-335","Konchuu Monster: Battle Stadium","",[],2005,null,"Culture Brain","Culture Brain",["JP"],{"JP":2005},{"JP":"Konchuu Monster: Battle Stadium"}],
["world-336","Kouchuu Ouja Mushiking: Greatest Champion e no Michi (Kouchuu Ouja: Mushi King)","",[],2005,null,"Mushiking Team","Sega",["JP"],{"JP":2005},{"JP":"Kouchuu Ouja Mushiking: Greatest Champion e no Michi (Kouchuu Ouja: Mushi King)"}],
["world-337","Konchuu no Mori no Daibouken","",[],2005,null,"Culture Brain","Culture Brain",["JP"],{"JP":2005},{"JP":"Konchuu no Mori no Daibouken"}],
["eu-389","Konami Krazy Racers","",["Konami Wai Wai Racing Advance"],2001,2001,"KCEK","Konami",["JP","NA","EU"],{"JP":2001,"NA":2001,"EU":2001},{"EU":"Konami Krazy Racers","NA":"Konami Krazy Racers","JP":"Konami Wai Wai Racing Advance"}],
["eu-390","Kong: The Animated Series","",[],2002,2003,"Planet Interactive","BAM! Entertainment",["NA","EU"],{"NA":2002,"EU":2003},{"EU":"Kong: The Animated Series","NA":"Kong: The Animated Series"}],
["eu-391","Kong: King of Atlantis","",[],2005,null,"SkyRiver Studios","Majesco",["NA","EU"],{"NA":2005},{"EU":"Kong: King of Atlantis","NA":"Kong: King of Atlantis"}],
["eu-392","King Kong: The Official Game of the Movie","Kong: The 8th Wonder of the World",["Kong: The 8th Wonder of the World"],2005,null,"Ubisoft","Ubisoft",["NA","EU"],{"NA":2005},{"EU":"King Kong: The Official Game of the Movie","NA":"Kong: The 8th Wonder of the World"}],
["world-338","Konjiki no Gash Bell!!: Card Battle","",[],2005,null,"Banpresto","Banpresto",["JP"],{"JP":2005},{"JP":"Konjiki no Gash Bell!!: Card Battle"}],
["world-339","Konjiki no Gash Bell!!: Makai no Bookmark","",[],2004,null,"Banpresto","Banpresto",["JP"],{"JP":2004},{"JP":"Konjiki no Gash Bell!!: Makai no Bookmark"}],
["world-340","Zatch Bell!: Electric Arena","Konjiki no Gash Bell!!: Yuujou no Zakeru",["Konjiki no Gash Bell!!: Yuujou no Zakeru"],2003,null,"Eighting","Banpresto",["JP","NA"],{"NA":2003},{"NA":"Zatch Bell!: Electric Arena","JP":"Konjiki no Gash Bell!!: Yuujou no Zakeru"}],
["world-341","Konjiki no Gash Bell!!: Yuujou no Zakeru 2","",[],2004,null,"Dimps","Banpresto",["JP"],{"JP":2004},{"JP":"Konjiki no Gash Bell!!: Yuujou no Zakeru 2"}],
["world-342","Konjiki no Gash Bell: Yuujou no Zakeru Dream Tag Tournament","",[],2005,null,"Dimps","Banpresto",["JP"],{"JP":2005},{"JP":"Konjiki no Gash Bell: Yuujou no Zakeru Dream Tag Tournament"}],
["world-343","Koro Koro Puzzle Happy Panechu!","",[],2002,null,"Mobile21, Nintendo R&D2","Nintendo",["JP"],{"JP":2002},{"JP":"Koro Koro Puzzle Happy Panechu!"}],
["world-344","Kotoba no Puzzle: Mojipittan Advance","",[],2003,null,"","Namco",["JP"],{"JP":2003},{"JP":"Kotoba no Puzzle: Mojipittan Advance"}],
["world-345","Koukou Juken Advance Series: Eigo Koubunhen 26 Units Shuuroku","",[],2001,null,"NDcube","Keynet",["JP"],{"JP":2001},{"JP":"Koukou Juken Advance Series: Eigo Koubunhen 26 Units Shuuroku"}],
["world-346","Koukou Juken Advance Series: Eijukugohen 650 Phrases Shuuroku","",[],2001,null,"NDcube","Keynet",["JP"],{"JP":2001},{"JP":"Koukou Juken Advance Series: Eijukugohen 650 Phrases Shuuroku"}],
["world-347","Koukou Juken Advance Series: Eitangohen 2000 Words Shuuroku","",[],2001,null,"NDcube","Keynet",["JP"],{"JP":2001},{"JP":"Koukou Juken Advance Series: Eitangohen 2000 Words Shuuroku"}],
["world-348","Kunio-kun Nekketsu Collection 1","",[],2005,null,"Million Co., Ltd.","Atlus",["JP"],{"JP":2005},{"JP":"Kunio-kun Nekketsu Collection 1"}],
["world-349","Kunio-kun Nekketsu Collection 2","",[],2005,null,"Million Co., Ltd.","Atlus",["JP"],{"JP":2005},{"JP":"Kunio-kun Nekketsu Collection 2"}],
["world-350","Kunio-kun Nekketsu Collection 3","",[],2006,null,"Million Co., Ltd.","Atlus",["JP"],{"JP":2006},{"JP":"Kunio-kun Nekketsu Collection 3"}],
["world-351","Kurohige no Golf Shiyouyo","",[],2002,null,"Inti Creates","Tomy Corporation",["JP"],{"JP":2002},{"JP":"Kurohige no Golf Shiyouyo"}],
["world-352","Kurohige no Kurutto Jintori","",[],2002,null,"Happy-Smile","Tomy Corporation",["JP"],{"JP":2002},{"JP":"Kurohige no Kurutto Jintori"}],
["eu-393","Kuru Kuru Kururin","",[],2001,2001,"Eighting","Nintendo",["JP","EU"],{"JP":2001,"EU":2001},{"EU":"Kuru Kuru Kururin","JP":"Kuru Kuru Kururin"}],
["world-353","Kururin Paradise","",[],2002,null,"Eighting","Nintendo",["JP"],{"JP":2002},{"JP":"Kururin Paradise"}],
["eu-394","Lady Sia","",[],2001,2001,"RFX Interactive","TDK Mediactive",["NA","EU"],{"NA":2001,"EU":2001},{"EU":"Lady Sia","NA":"Lady Sia"}],
["eu-395","The Land Before Time","",["Le Petit Dinosaure","In Einem Land Vor Unserer Zeit","Alla Ricerca della Valle Incantata"],2002,null,"Full Fat","Conspiracy Entertainment",["NA","EU"],{"NA":2002},{"EU":"The Land Before Time","NA":"The Land Before Time"}],
["eu-396","The Land Before Time: Into the Mysterious Beyond","",["La Vallée du Petit Dinosaure: Aventures vers l'inconnu"],2006,null,"Sirius Games","The Game Factory",["NA","EU"],{"NA":2006},{"EU":"The Land Before Time: Into the Mysterious Beyond","NA":"The Land Before Time: Into the Mysterious Beyond"}],
["world-354","Legend of Dynamic Goushouden: Houkai no Rondo","",[],2003,null,"Will","Banpresto",["JP"],{"JP":2003},{"JP":"Legend of Dynamic Goushouden: Houkai no Rondo"}],
["eu-397","The Legend of Spyro: A New Beginning","",[],2006,null,"Krome Studios","Vivendi Universal Games",["NA","EU"],{"NA":2006},{"EU":"The Legend of Spyro: A New Beginning","NA":"The Legend of Spyro: A New Beginning"}],
["eu-398","The Legend of Spyro: The Eternal Night","",[],2007,null,"Amaze Entertainment","Vivendi Games",["NA","EU"],{"NA":2007},{"EU":"The Legend of Spyro: The Eternal Night","NA":"The Legend of Spyro: The Eternal Night"}],
["eu-399","The Legend of Zelda: A Link to the Past and Four Swords","",["Zelda no Densetsu: Kamigami no Triforce & Yotsu no Tsurugi"],2002,2003,"Nintendo","Nintendo",["JP","NA","EU"],{"NA":2002,"JP":2003,"EU":2003},{"EU":"The Legend of Zelda: A Link to the Past and Four Swords","NA":"The Legend of Zelda: A Link to the Past and Four Swords","JP":"Zelda no Densetsu: Kamigami no Triforce & Yotsu no Tsurugi"}],
["eu-400","The Legend of Zelda: The Minish Cap","",["Zeruda no Densetsu Fushigi no Bōshi"],2004,2004,"Capcom","Nintendo",["JP","NA","EU","AU"],{"JP":2004,"EU":2004,"NA":2005},{"EU":"The Legend of Zelda: The Minish Cap","NA":"The Legend of Zelda: The Minish Cap","JP":"Zeruda no Densetsu Fushigi no Bōshi"}],
["eu-401","Legends of Wrestling II","",[],2002,2002,"Powerhead Games","Acclaim Entertainment",["NA","EU"],{"NA":2002,"EU":2002},{"EU":"Legends of Wrestling II","NA":"Legends of Wrestling II"}],
["world-355","Legendz: Yomigaeru Shiren no Shima","",["Legendz: Buhwarhaneun Siryeonui Seom"],2004,null,"Bec","Bandai",["JP","KR"],{},{}],
["world-356","Legendz: Sign of Nekuromu (Legendz: Sign of Necrom)","",[],2005,null,"","Bandai",["JP"],{"JP":2005},{"JP":"Legendz: Sign of Nekuromu (Legendz: Sign of Necrom)"}],
["eu-402","Lego Bionicle","",[],2001,null,"Saffire","Lego Software",["NA","EU"],{"NA":2001},{"EU":"Lego Bionicle","NA":"Lego Bionicle"}],
["eu-403","Lego Island 2: The Brickster's Revenge","",[],2001,null,"Silicon Dreams","Lego Software",["NA","EU"],{"NA":2001},{"EU":"Lego Island 2: The Brickster's Revenge","NA":"Lego Island 2: The Brickster's Revenge"}],
["eu-404","Lego Knights' Kingdom","",[],2004,null,"Razorback Developments","THQ",["NA","EU"],{"NA":2004},{"EU":"Lego Knights' Kingdom","NA":"Lego Knights' Kingdom"}],
["eu-405","Lego Racers 2","",[],2001,null,"Pocket Studios","Lego Software",["NA","EU"],{"NA":2001},{"EU":"Lego Racers 2","NA":"Lego Racers 2"}],
["eu-406","Lego Star Wars: The Video Game","",["Lego Star Wars: Das Videospiel"],2005,null,"Griptonite Games","Eidos Interactive, Giant Interactive Entertainment",["JP","NA","EU"],{"NA":2005},{"EU":"Lego Star Wars: The Video Game","JP":"Lego Star Wars: The Video Game"}],
["eu-407","Lego Star Wars II: The Original Trilogy","",["LEGO Star Wars II: La Trilogie Originale","Lego Star Wars II: Die Klassische Trilogie","Lego Star Wars II: La Trilogía Original","Lego Star Wars II: La Trilogia Classica"],2006,null,"Amaze Entertainment","LucasArts",["NA","EU"],{"NA":2006},{"EU":"Lego Star Wars II: The Original Trilogy","NA":"Lego Star Wars II: The Original Trilogy"}],
["eu-408","Lemony Snicket's A Series of Unfortunate Events","",["Les Désastreuses aventures des orphelins Baudelaire d'après Lemony Snicket","Lemony Snicket: Räetselhafte Ereignisse","Una Serie De Catastróficas Desdichas de Lemony Snicket","Lemony Snicket: Una Serie di Sfortunati Eventi"],2004,null,"Griptonite Games","Activision",["NA","EU"],{"NA":2004},{"EU":"Lemony Snicket's A Series of Unfortunate Events","NA":"Lemony Snicket's A Series of Unfortunate Events"}],
["eu-409","Horse & Pony: Let's Ride 2","Let's Ride! Dreamer",["Let's Ride! Dreamer","Pippa Funnell 2","Pferd & Pony: Lass Uns Reiten 2","Paard & Pony: Paard in Galop"],2005,2005,"Kritzelkratz","THQ",["NA","EU"],{"EU":2005,"NA":2006},{"EU":"Horse & Pony: Let's Ride 2","NA":"Let's Ride! Dreamer"}],
["eu-410","Horse & Pony: Best Friends - My Horse","Let's Ride! Friends Forever",["Let's Ride! Friends Forever","Pferd & Pony: Best Friends - Mein Pferd"],2007,null,"dtp Young Entertainment AG","THQ",["NA","EU"],{"NA":2007},{"EU":"Horse & Pony: Best Friends - My Horse","NA":"Let's Ride! Friends Forever"}],
["eu-411","Pippa Funnell: Stable Adventure","Let's Ride! Sunshine Stables",["Let's Ride! Sunshine Stables","Alexandra Ledermann","Pferd & Pony: Mein Pferdehof","Paard & Pony: Mijn Manege"],2005,null,"Independent Arts","THQ",["NA","EU"],{"NA":2005},{"EU":"Pippa Funnell: Stable Adventure","NA":"Let's Ride! Sunshine Stables"}],
["world-357","Licca-chan no Oshare Nikki","",[],2004,null,"","Marvelous Entertainment",["JP"],{"JP":2004},{"JP":"Licca-chan no Oshare Nikki"}],
["world-358","Lilliput Oukoku: Lillimoni to Issho-puni!","",[],2004,null,"Alpha Unit","Sega",["JP"],{"JP":2004},{"JP":"Lilliput Oukoku: Lillimoni to Issho-puni!"}],
["world-359","Little Buster Q","",[],2002,null,"Amedio","Tomy Corporation",["JP"],{"JP":2002},{"JP":"Little Buster Q"}],
["world-360","Little League Baseball 2002","",[],2002,null,"Handheld Games","NewKidCo",["NA"],{"NA":2002},{"NA":"Little League Baseball 2002"}],
["world-361","Little Patissier: Cake no Oshiro","",[],2004,null,"","MTO",["JP"],{"JP":2004},{"JP":"Little Patissier: Cake no Oshiro"}],
["eu-412","Lizzie McGuire","Lizzie McGuire: On the Go",["Lizzie McGuire: On the Go"],2003,null,"Digital Eclipse","Disney Interactive, THQ",["NA","EU"],{"NA":2003},{"EU":"Lizzie McGuire","NA":"Lizzie McGuire: On the Go"}],
["world-362","Lizzie McGuire 2: Lizzie Diaries","",[],2004,null,"Climax","Disney Interactive, THQ",["NA"],{"NA":2004},{"NA":"Lizzie McGuire 2: Lizzie Diaries"}],
["world-363","Lizzie McGuire 3: Homecoming Havoc","",[],2005,null,"Climax","Buena Vista Interactive, THQ",["NA"],{"NA":2005},{"NA":"Lizzie McGuire 3: Homecoming Havoc"}],
["world-364","Lode Runner","",[],2003,null,"","Success",["JP"],{"JP":2003},{"JP":"Lode Runner"}],
["eu-413","Looney Tunes Double Pack (Dizzy Driving / Acme Antics)","",["Looney Tunes Double Pack","(Dizzy Driving / Acme Antics)"],2005,2006,"WayForward","Majesco",["NA","EU"],{"NA":2005,"EU":2006},{"EU":"Looney Tunes Double Pack (Dizzy Driving / Acme Antics)","NA":"Looney Tunes Double Pack (Dizzy Driving / Acme Antics)"}],
["eu-414","Looney Tunes: Back in Action","",["Les Looney Tunes: Passent a L'Action"],2003,null,"Warthog","Electronic Arts",["NA","EU"],{"NA":2003},{"EU":"Looney Tunes: Back in Action","NA":"Looney Tunes: Back in Action"}],
["eu-415","The Lord of the Rings: The Fellowship of the Ring","",["Le Seigneur Des Anneaux: La Communaute De L'anneau","Der Herr der Ringe: Die Gefährten","El Señor de los Anillos: La Comunidad del Anillo","Il Signore degli Anelli: La Compagnia Dell'Anello"],2002,null,"Pocket Studios","Black Label Games",["NA","EU","AU"],{"NA":2002},{"EU":"The Lord of the Rings: The Fellowship of the Ring","NA":"The Lord of the Rings: The Fellowship of the Ring"}],
["eu-416","The Lord of the Rings: The Two Towers","",["The Lord of the Rings: Futatsu no Tou","Le Seigneur des Anneaux: Les Deux Tours","Der Herr der Ringe: Die Zwei Türme","El Señor de los Anillos: Las Dos Torres","Il Signore degli Anelli: Le Due Torri"],2002,null,"Griptonite Games","Electronic Arts",["JP","NA","EU"],{"NA":2002},{"EU":"The Lord of the Rings: The Two Towers","NA":"The Lord of the Rings: The Two Towers","JP":"The Lord of the Rings: Futatsu no Tou"}],
["eu-417","The Lord of the Rings: The Return of the King","",["The Lord of the Rings: Ou no Kikan","Le Seigneur des Anneaux: Le Retour du Roi","Der Herr der Ringe: Die Rückkehr des Königs","El Señor de los Anillos: El Retorno Del Ray","Il Signore degli Anelli: Il Ritorno del Re"],2003,null,"Griptonite Games","EA Games",["JP","NA","EU"],{"NA":2003},{"EU":"The Lord of the Rings: The Return of the King","NA":"The Lord of the Rings: The Return of the King","JP":"The Lord of the Rings: Ou no Kikan"}],
["eu-418","The Lord of the Rings: The Third Age","",["The Lord of the Rings: Nakatsukuni Daisanki","Le Seigneur des Anneaux: Le Tiers Age","Der Herr der Ringe: Das Dritte Zeitalter","El Señor de los Anillos: La Tercera Edad","Il Signore degli Anelli: La Terza Era"],2004,null,"Griptonite Games","EA Games",["JP","NA","EU"],{"NA":2004},{"EU":"The Lord of the Rings: The Third Age","NA":"The Lord of the Rings: The Third Age","JP":"The Lord of the Rings: Nakatsukuni Daisanki"}],
["eu-419","The Lost Vikings","",[],2003,null,"Mass Media","Blizzard Entertainment",["NA","EU"],{"NA":2003},{"EU":"The Lost Vikings","NA":"The Lost Vikings"}],
["world-365","Love Hina Advance: Shukufuku no Kane wa Harukana","",[],2001,null,"Marvelous Entertainment","Marvelous Entertainment",["JP"],{"JP":2001},{"JP":"Love Hina Advance: Shukufuku no Kane wa Harukana"}],
["eu-420","Lucky Luke: Wanted!","",[],2001,2001,"WizardSoft","Infogrames",["EU"],{"EU":2001},{"EU":"Lucky Luke: Wanted!"}],
["world-366","Lufia: The Ruins of Lore","",["Estopolis Densetsu: Chinmoku no Iseki"],2002,null,"Atelier Double","Taito ^{JP} Atlus ^{NA}",["JP","NA"],{"JP":2002,"NA":2003},{"NA":"Lufia: The Ruins of Lore","JP":"Estopolis Densetsu: Chinmoku no Iseki"}],
["world-367","Lunar Legend","",[],2002,null,"Japan Art Media","Media Rings ^{JP} Ubisoft ^{NA}",["JP","NA"],{"JP":2002,"NA":2002},{"NA":"Lunar Legend","JP":"Lunar Legend"}],
["world-368","M&M's Blast!","",[],2001,null,"Pipe Dream Interactive","Majesco",["NA"],{"NA":2001},{"NA":"M&M's Blast!"}],
["world-369","M&M's Break' Em","",[],2007,null,"Frame Studios Interactive","DSI Games",["NA"],{"NA":2007},{"NA":"M&M's Break' Em"}],
["eu-421","Madagascar","",[],2005,null,"Vicarious Visions","Activision",["JP","NA","EU"],{"NA":2005},{"EU":"Madagascar","NA":"Madagascar","JP":"Madagascar"}],
["eu-422","Madagascar: Operation Penguin","",["Madagascar: Operation Pingouins","Madagascar: Operation Pinguin","Madagascar: Operación Pingüino","Madagascar: Operazione Pinguino"],2005,null,"Vicarious Visions","Activision",["NA","EU"],{"NA":2005},{"EU":"Madagascar: Operation Penguin","NA":"Madagascar: Operation Penguin"}],
["world-370","Madden NFL 2002","",[],2001,null,"EA Tiburon / Budcat Creations","EA Sports",["NA"],{"NA":2001},{"NA":"Madden NFL 2002"}],
["world-371","Madden NFL 2003","",[],2002,null,"EA Tiburon / Budcat Creations","EA Sports",["NA"],{"NA":2002},{"NA":"Madden NFL 2003"}],
["world-372","Madden NFL 2004","",[],2003,null,"EA Tiburon / Budcat Creations","EA Sports",["NA"],{"NA":2003},{"NA":"Madden NFL 2004"}],
["world-373","Madden NFL 2005","",[],2004,null,"Exient Entertainment","EA Sports",["NA"],{"NA":2004},{"NA":"Madden NFL 2005"}],
["world-374","Madden NFL 06","",[],2005,null,"Exient Entertainment","EA Sports",["NA"],{"NA":2005},{"NA":"Madden NFL 06"}],
["world-375","Madden NFL 07","",[],2006,null,"Exient Entertainment","EA Sports",["NA"],{"NA":2006},{"NA":"Madden NFL 07"}],
["world-376","Magi Nation","",[],2002,null,"Interactive Imagination","Epoch",["JP"],{"JP":2002},{"JP":"Magi Nation"}],
["world-377","Magical Houshin","",[],2002,null,"Koei","Koei",["JP"],{"JP":2002},{"JP":"Magical Houshin"}],
["world-378","Magical Vacation","",[],2001,null,"Brownie Brown","Nintendo",["JP"],{"JP":2001},{"JP":"Magical Vacation"}],
["world-379","Mahjong Keiji (Mahjong Detective)","",[],2001,null,"","Hudson Soft",["JP"],{"JP":2001},{"JP":"Mahjong Keiji (Mahjong Detective)"}],
["world-380","Mahou Sensei Negima! Private Lesson: Dame Desu Toshokan","",[],2005,null,"","Marvelous Entertainment",["JP"],{"JP":2005},{"JP":"Mahou Sensei Negima! Private Lesson: Dame Desu Toshokan"}],
["world-381","Mahou Sensei Negima! Private Lesson 2: Ojama Shimasu Parasite de Chu","",[],2006,null,"","Marvelous Entertainment",["JP"],{"JP":2006},{"JP":"Mahou Sensei Negima! Private Lesson 2: Ojama Shimasu Parasite de Chu"}],
["world-382","Mail de Cute","",[],2002,null,"Konami","Konami",["JP"],{"JP":2002},{"JP":"Mail de Cute"}],
["world-383","Majokko Cream-Chan Gokko Series 1: Wan Nyon Idol Gakuen","",[],2003,null,"Culture Brain","Culture Brain",["JP"],{"JP":2003},{"JP":"Majokko Cream-Chan Gokko Series 1: Wan Nyon Idol Gakuen"}],
["world-384","Majjokko Cream-Chan no Gokko Series 2: Kisekae Angel (Kisekae Angel)","",[],2004,null,"Culture Brain","Culture Brain",["JP"],{"JP":2004},{"JP":"Majjokko Cream-Chan no Gokko Series 2: Kisekae Angel (Kisekae Angel)"}],
["world-385","Major League Baseball 2K7","",[],2007,null,"Skyworks Technologies","2K Sports",["NA"],{"NA":2007},{"NA":"Major League Baseball 2K7"}],
["eu-423","Manic Miner","",[],2002,2002,"Jester Interactive","Jester Interactive",["EU"],{"EU":2002},{"EU":"Manic Miner"}],
["world-386","Manga-ka Debut Monogatari: Akogare! Manga Ka Ikusei Game!","",[],2002,null,"","TDK Core",["JP"],{"JP":2002},{"JP":"Manga-ka Debut Monogatari: Akogare! Manga Ka Ikusei Game!"}],
["eu-424","March of the Penguins","",["Die Reise der Pinguine"],2006,null,"SkyRiver Studios","DSI Games",["NA","EU"],{"NA":2006},{"EU":"March of the Penguins","NA":"March of the Penguins"}],
["world-387","Mar Heaven: Knockin' on Heaven's Door","",[],2005,null,"Alpha Unit","Konami",["JP"],{"JP":2005},{"JP":"Mar Heaven: Knockin' on Heaven's Door"}],
["world-388","Marie, Elie & Anis no Atelier: Soyokaze kara no Dengon","",[],2003,null,"","Banpresto",["JP"],{"JP":2003},{"JP":"Marie, Elie & Anis no Atelier: Soyokaze kara no Dengon"}],
["eu-425","Mario & Luigi: Superstar Saga","",["Mario & Luigi RPG"],2003,null,"AlphaDream","Nintendo",["JP","NA","EU","AU"],{"NA":2003},{"EU":"Mario & Luigi: Superstar Saga","NA":"Mario & Luigi: Superstar Saga","JP":"Mario & Luigi RPG"}],
["eu-426","Mario Golf: Advance Tour","",["Mario Golf: GBA Tour"],2004,2004,"Camelot Software Planning","Nintendo",["JP","NA","EU","AU"],{"JP":2004,"NA":2004,"EU":2004},{"EU":"Mario Golf: Advance Tour","NA":"Mario Golf: Advance Tour","JP":"Mario Golf: GBA Tour"}],
["eu-427","Mario Kart: Super Circuit","",["Mario Kart Advance"],2001,2001,"Intelligent Systems","Nintendo",["JP","NA","EU","AU"],{"JP":2001,"NA":2001,"EU":2001},{"EU":"Mario Kart: Super Circuit","NA":"Mario Kart: Super Circuit","JP":"Mario Kart Advance"}],
["eu-428","Mario Party Advance","",[],2005,2005,"Hudson Soft / A.I","Nintendo",["JP","NA","EU","AU"],{"JP":2005,"NA":2005,"EU":2005},{"EU":"Mario Party Advance","NA":"Mario Party Advance","JP":"Mario Party Advance"}],
["eu-429","Super Mario Ball","Mario Pinball Land",["Mario Pinball Land"],2004,2004,"Fuse Games","Nintendo",["JP","NA","EU","AU"],{"JP":2004,"NA":2004,"EU":2004},{"EU":"Super Mario Ball","NA":"Mario Pinball Land","JP":"Super Mario Ball"}],
["eu-430","Mario Power Tennis","Mario Tennis: Power Tour",["Mario Tennis: Power Tour","Mario Tennis Advance"],2005,2005,"Camelot Software Planning","Nintendo",["JP","NA","EU","AU"],{"JP":2005,"EU":2005,"NA":2005},{"EU":"Mario Power Tennis","NA":"Mario Tennis: Power Tour","JP":"Mario Tennis Advance"}],
["eu-431","Mario vs. Donkey Kong","",[],2004,2004,"Nintendo Software Technology","Nintendo",["JP","NA","EU","AU"],{"NA":2004,"JP":2004,"EU":2004},{"EU":"Mario vs. Donkey Kong","NA":"Mario vs. Donkey Kong","JP":"Mario vs. Donkey Kong"}],
["eu-432","Marvel: Ultimate Alliance","",["Marvel: La Grande Alleanza"],2006,null,"Barking Lizards","Activision",["NA","EU","AU"],{"NA":2006},{"EU":"Marvel: Ultimate Alliance","NA":"Marvel: Ultimate Alliance"}],
["eu-433","Mary-Kate and Ashley: Girls Night Out","",[],2002,null,"Powerhead Games","Acclaim",["NA","EU"],{"NA":2002},{"EU":"Mary-Kate and Ashley: Girls Night Out","NA":"Mary-Kate and Ashley: Girls Night Out"}],
["eu-434","Mary-Kate and Ashley: Sweet 16 – Licensed to Drive","",[],2002,null,"Powerhead Games","Acclaim Entertainment",["NA","EU"],{"NA":2002},{"EU":"Mary-Kate and Ashley: Sweet 16 – Licensed to Drive","NA":"Mary-Kate and Ashley: Sweet 16 – Licensed to Drive"}],
["world-389","Masters of the Universe - He-man Power of Grayskull","",[],2002,null,"Taniko","TDK Mediactive",["NA"],{"NA":2002},{"NA":"Masters of the Universe - He-man Power of Grayskull"}],
["eu-435","Mat Hoffman's Pro BMX","",[],2001,null,"HotGen","Activision",["NA","EU"],{"NA":2001},{"EU":"Mat Hoffman's Pro BMX","NA":"Mat Hoffman's Pro BMX"}],
["eu-436","Mat Hoffman's Pro BMX 2","",[],2002,null,"HotGen","Activision",["NA","EU"],{"NA":2002},{"EU":"Mat Hoffman's Pro BMX 2","NA":"Mat Hoffman's Pro BMX 2"}],
["world-390","Matantei Loki Ragnarok: Gensou no Labyrinth","",[],2003,null,"","J-Wing",["JP"],{"JP":2003},{"JP":"Matantei Loki Ragnarok: Gensou no Labyrinth"}],
["eu-437","Matchbox Cross Town Heroes","",[],2002,null,"Magellan Interactive","THQ",["NA","EU"],{"NA":2002},{"EU":"Matchbox Cross Town Heroes","NA":"Matchbox Cross Town Heroes"}],
["eu-438","Matchbox Missions: Air, Land and Sea Rescue / Emergency Response","",[],2006,null,"Gravity-I","DSI Games",["NA","EU"],{"NA":2006},{"EU":"Matchbox Missions: Air, Land and Sea Rescue / Emergency Response","NA":"Matchbox Missions: Air, Land and Sea Rescue / Emergency Response"}],
["world-391","Math Patrol: The Kleptoid Threat","",[],2007,null,"GXB Interactive","Tomy Corporation",["NA"],{"NA":2007},{"NA":"Math Patrol: The Kleptoid Threat"}],
["eu-439","Max Payne Advance","Max Payne",["Max Payne"],2003,null,"Möbius Entertainment","Rockstar Games",["NA","EU"],{"NA":2003},{"EU":"Max Payne Advance","NA":"Max Payne"}],
["eu-440","Maya the Bee: Sweet Gold","",["Die Biene Maja: Süßes Gold"],2005,2005,"Shin'en","Midway",["EU"],{"EU":2005},{"EU":"Die Biene Maja: Süßes Gold"}],
["eu-441","Maya the Bee: The Great Adventure","",["Maya L'Abeille: La Grande Aventure","Die Biene Maja: Das Grosse Abenteuer","La Abeja Maya: Nuevas Aventuras","L'Ape Maia: La Grande Avventura"],2002,2002,"Shin'en","Acclaim Entertainment",["EU"],{"EU":2002},{"EU":"Maya the Bee: The Great Adventure"}],
["world-392","Mazes of Fate","",[],2006,null,"Sabarasa Entertainment","O3 Entertainment",["NA"],{"NA":2006},{"NA":"Mazes of Fate"}],
["eu-442","Mech Platoon","",["Kikaika Gunta: Mech Platoon"],2001,2001,"Will","Kemco",["JP","NA","EU"],{"EU":2001,"JP":2001,"NA":2001},{"EU":"Mech Platoon","NA":"Mech Platoon","JP":"Kikaika Gunta: Mech Platoon"}],
["eu-443","Medabots AX: Metabee Version","",["Medarot G: Kabuto Version"],2002,null,"Natsume Co., Ltd.","Natsume Inc.",["JP","NA","EU"],{"NA":2003},{"EU":"Medabots AX: Metabee Version","NA":"Medabots AX: Metabee Version","JP":"Medarot G: Kabuto Version"}],
["eu-444","Medabots AX: Rokusho Version","",["Medarot G: Kuwagata Version"],2002,null,"Natsume Co., Ltd.","Natsume Inc.",["JP","NA","EU"],{"NA":2003},{"EU":"Medabots AX: Rokusho Version","NA":"Medabots AX: Rokusho Version","JP":"Medarot G: Kuwagata Version"}],
["eu-445","Medal of Honor: Infiltrator","",["Medal of Honor Advance","Medal of Honor: Espionnage"],2003,null,"Netherock Ltd.","EA Games",["JP","NA","EU"],{"NA":2003},{"EU":"Medal of Honor: Infiltrator","NA":"Medal of Honor: Infiltrator","JP":"Medal of Honor Advance"}],
["eu-446","Medal of Honor: Underground","",[],2002,2003,"Rebellion Developments","Destination Software",["NA","EU"],{"NA":2002,"EU":2003},{"EU":"Medal of Honor: Underground","NA":"Medal of Honor: Underground"}],
["world-393","Medarot Navi Kabuto Version","",[],2001,null,"Natsume Co., Ltd.","Imagineer",["JP"],{"JP":2001},{"JP":"Medarot Navi Kabuto Version"}],
["world-394","Medarot Navi Kuwagata Version","",[],2001,null,"Natsume Co., Ltd.","Imagineer",["JP"],{"JP":2001},{"JP":"Medarot Navi Kuwagata Version"}],
["eu-447","Medabots: Metabee Version","",["Medarot 2 Core: Kabuto Version"],2002,null,"Natsume Co., Ltd.","Natsume Inc.",["JP","NA","EU"],{"NA":2003},{"EU":"Medabots: Metabee Version","NA":"Medabots: Metabee Version","JP":"Medarot 2 Core: Kabuto Version"}],
["eu-448","Medabots: Rokusho Version","",["Medarot 2 Core: Kuwagata Version"],2002,null,"Natsume Co., Ltd.","Natsume Inc.",["JP","NA","EU"],{"NA":2003},{"EU":"Medabots: Rokusho Version","NA":"Medabots: Rokusho Version","JP":"Medarot 2 Core: Kuwagata Version"}],
["eu-449","Meet the Robinsons","",["Bienvenue chez les Robinson","Triff Die Robinsons","Descubriendo a los Robinsons","I Robinson: Una Famiglia Spaziale"],2007,null,"Climax","Disney Interactive Studios",["NA","EU"],{"NA":2007},{"EU":"Meet the Robinsons","NA":"Meet the Robinsons"}],
["eu-450","Mega Man & Bass","",["Rockman & Forte"],2002,2003,"Capcom","Capcom",["JP","NA","EU"],{"JP":2002,"NA":2003,"EU":2003},{"EU":"Mega Man & Bass","NA":"Mega Man & Bass","JP":"Rockman & Forte"}],
["eu-451","Mega Man Battle Chip Challenge","",["Rockman EXE Battle Chip GP"],2003,2004,"Capcom","Capcom",["JP","NA","EU"],{"JP":2003,"NA":2004,"EU":2004},{"EU":"Mega Man Battle Chip Challenge","NA":"Mega Man Battle Chip Challenge","JP":"Rockman EXE Battle Chip GP"}],
["eu-452","Mega Man Battle Network","",["Battle Network Rockman EX"],2001,2001,"Capcom","Capcom",["JP","NA","EU"],{"JP":2001,"NA":2001,"EU":2001},{"EU":"Mega Man Battle Network","NA":"Mega Man Battle Network","JP":"Battle Network Rockman EX"}],
["eu-453","Mega Man Battle Network 2","",["Battle Network Rockman EXE 2"],2001,2002,"Capcom","Capcom",["JP","NA","EU"],{"JP":2001,"NA":2002,"EU":2002},{"EU":"Mega Man Battle Network 2","NA":"Mega Man Battle Network 2","JP":"Battle Network Rockman EXE 2"}],
["eu-454","Mega Man Battle Network 3: Blue","",["Battle Network Rockman EXE 3 Black"],2003,2003,"Capcom","Capcom",["JP","NA","EU"],{"JP":2003,"NA":2003,"EU":2003},{"EU":"Mega Man Battle Network 3: Blue","NA":"Mega Man Battle Network 3: Blue","JP":"Battle Network Rockman EXE 3 Black"}],
["eu-455","Mega Man Battle Network 3: White","",["Battle Network Rockman EXE 3"],2002,2003,"Capcom","Capcom",["JP","NA","EU"],{"JP":2002,"NA":2003,"EU":2003},{"EU":"Mega Man Battle Network 3: White","NA":"Mega Man Battle Network 3: White","JP":"Battle Network Rockman EXE 3"}],
["eu-456","Mega Man Battle Network 4: Blue Moon","",["Rockman EXE 4 Tournament Blue Moon"],2003,2004,"Capcom","Capcom",["JP","NA","EU"],{"JP":2003,"NA":2004,"EU":2004},{"EU":"Mega Man Battle Network 4: Blue Moon","NA":"Mega Man Battle Network 4: Blue Moon","JP":"Rockman EXE 4 Tournament Blue Moon"}],
["eu-457","Mega Man Battle Network 4: Red Sun","",["Rockman EXE 4 Tournament Red Sun"],2003,2004,"Capcom","Capcom",["JP","NA","EU"],{"JP":2003,"NA":2004,"EU":2004},{"EU":"Mega Man Battle Network 4: Red Sun","NA":"Mega Man Battle Network 4: Red Sun","JP":"Rockman EXE 4 Tournament Red Sun"}],
["eu-458","Mega Man Battle Network 5: Team Protoman","",["Rockman EXE 5 Team of Blues"],2004,2005,"Capcom","Capcom",["JP","NA","EU"],{"JP":2004,"EU":2005,"NA":2005},{"EU":"Mega Man Battle Network 5: Team Protoman","NA":"Mega Man Battle Network 5: Team Protoman","JP":"Rockman EXE 5 Team of Blues"}],
["eu-459","Mega Man Battle Network 5: Team Colonel","",["Rockman EXE 5 Team of Colonel"],2004,2005,"Capcom","Capcom",["JP","NA","EU"],{"JP":2004,"EU":2005,"NA":2005},{"EU":"Mega Man Battle Network 5: Team Colonel","NA":"Mega Man Battle Network 5: Team Colonel","JP":"Rockman EXE 5 Team of Colonel"}],
["eu-460","Mega Man Battle Network 6: Cybeast Falzar","",["Rockman EXE 6 Dennōjū Falzer"],2005,2006,"Capcom","Capcom",["JP","NA","EU"],{"JP":2005,"NA":2006,"EU":2006},{"EU":"Mega Man Battle Network 6: Cybeast Falzar","NA":"Mega Man Battle Network 6: Cybeast Falzar","JP":"Rockman EXE 6 Dennōjū Falzer"}],
["eu-461","Mega Man Battle Network 6: Cybeast Gregar","",["Rockman EXE 6 Dennōjū Glaga"],2005,2006,"Capcom","Capcom",["JP","NA","EU"],{"JP":2005,"NA":2006,"EU":2006},{"EU":"Mega Man Battle Network 6: Cybeast Gregar","NA":"Mega Man Battle Network 6: Cybeast Gregar","JP":"Rockman EXE 6 Dennōjū Glaga"}],
["eu-462","Mega Man Zero","",["Rockman Zero"],2002,2002,"Inti Creates","Capcom",["JP","NA","EU"],{"JP":2002,"NA":2002,"EU":2002},{"EU":"Mega Man Zero","NA":"Mega Man Zero","JP":"Rockman Zero"}],
["eu-463","Mega Man Zero 2","",["Rockman Zero 2"],2003,2004,"Inti Creates","Capcom",["JP","NA","EU"],{"JP":2003,"NA":2003,"EU":2004},{"EU":"Mega Man Zero 2","NA":"Mega Man Zero 2","JP":"Rockman Zero 2"}],
["eu-464","Mega Man Zero 3","",["Rockman Zero 3"],2004,2004,"Inti Creates","Capcom",["JP","NA","EU","AU"],{"JP":2004,"EU":2004,"NA":2004},{"EU":"Mega Man Zero 3","NA":"Mega Man Zero 3","JP":"Rockman Zero 3"}],
["eu-465","Mega Man Zero 4","",["Rockman Zero 4"],2005,2005,"Inti Creates","Capcom",["JP","NA","EU","AU"],{"JP":2005,"EU":2005,"NA":2005},{"EU":"Mega Man Zero 4","NA":"Mega Man Zero 4","JP":"Rockman Zero 4"}],
["world-395","Meitantei Conan: Akatsuki no Monument","",[],2005,null,"","Banpresto",["JP"],{"JP":2005},{"JP":"Meitantei Conan: Akatsuki no Monument"}],
["world-396","Meitantei Conan: Nerawareta Tantei","",[],2003,null,"Fortyfive","Banpresto",["JP"],{"JP":2003},{"JP":"Meitantei Conan: Nerawareta Tantei"}],
["eu-466","Men in Black: The Series","",[],2001,null,"David A. Palmer Productions","Crave",["NA","EU"],{"NA":2001},{"EU":"Men in Black: The Series","NA":"Men in Black: The Series"}],
["world-397","Mermaid Melody: Pichi Pichi Pitch","",[],2003,null,"Konami","Konami",["JP"],{"JP":2003},{"JP":"Mermaid Melody: Pichi Pichi Pitch"}],
["world-398","Mermaid Melody: Pichi Pichi Pitch - Pichi Pichi Party","",[],2003,null,"Konami","Konami",["JP"],{"JP":2003},{"JP":"Mermaid Melody: Pichi Pichi Pitch - Pichi Pichi Party"}],
["world-399","Mermaid Melody: Pichi Pichi Pitch - Pichi Pichitto Live Start","",[],2004,null,"Konami","Konami",["JP"],{"JP":2004},{"JP":"Mermaid Melody: Pichi Pichi Pitch - Pichi Pichitto Live Start"}],
["world-400","Metal Max 2 Kai","",[],2003,null,"","Now Production",["JP"],{"JP":2003},{"JP":"Metal Max 2 Kai"}],
["eu-467","Metal Slug Advance","",[],2004,2004,"Noise Factory","SNK Playmore",["JP","NA","EU"],{"EU":2004,"JP":2004,"NA":2004},{"EU":"Metal Slug Advance","NA":"Metal Slug Advance","JP":"Metal Slug Advance"}],
["world-401","Metalgun Slinger","",[],2002,null,"Open Sesame","Atmark",["JP"],{"JP":2002},{"JP":"Metalgun Slinger"}],
["eu-468","Metroid Fusion","",[],2002,2002,"Nintendo","Nintendo",["JP","NA","EU","AU"],{"NA":2002,"EU":2002,"JP":2003},{"EU":"Metroid Fusion","NA":"Metroid Fusion","JP":"Metroid Fusion"}],
["eu-469","Metroid: Zero Mission","",[],2004,2004,"Nintendo","Nintendo",["JP","NA","EU","AU"],{"NA":2004,"EU":2004,"JP":2004},{"EU":"Metroid: Zero Mission","NA":"Metroid: Zero Mission","JP":"Metroid: Zero Mission"}],
["world-402","Mezase! Koushien","",[],2005,null,"","Tasuke",["JP"],{"JP":2005},{"JP":"Mezase! Koushien"}],
["eu-470","Micro Machines","",[],2003,2003,"Paragon 5","Infogrames",["EU"],{"EU":2003},{"EU":"Micro Machines"}],
["eu-471","Midnight Club: Street Racing","",[],2001,2002,"Rebellion Developments","Destination Software",["NA","EU"],{"NA":2001,"EU":2002},{"EU":"Midnight Club: Street Racing","NA":"Midnight Club: Street Racing"}],
["eu-472","Midway's Greatest Arcade Hits","",[],2001,2001,"Midway","Midway",["NA","EU"],{"NA":2001,"EU":2001},{"EU":"Midway's Greatest Arcade Hits","NA":"Midway's Greatest Arcade Hits"}],
["world-403","Mighty Beanz Pocket Puzzles","",[],2004,null,"Radius9","Majesco",["NA"],{"NA":2004},{"NA":"Mighty Beanz Pocket Puzzles"}],
["eu-473","Mike Tyson Boxing","",[],2002,null,"Virtucraft","Ubisoft",["NA","EU"],{"NA":2002},{"EU":"Mike Tyson Boxing","NA":"Mike Tyson Boxing"}],
["eu-474","Millipede / Super Breakout / Lunar Lander","",[],2005,null,"Gravity-I","DSI Games",["NA","EU"],{"NA":2005},{"EU":"Millipede / Super Breakout / Lunar Lander","NA":"Millipede / Super Breakout / Lunar Lander"}],
["world-404","Minami no Umi no Odyssey","",[],2002,null,"","Global A",["JP"],{"JP":2002},{"JP":"Minami no Umi no Odyssey"}],
["world-405","Mini Moni: Mika no Happy Morning Chatty","",[],2002,null,"","Shogakukan",["JP"],{"JP":2002},{"JP":"Mini Moni: Mika no Happy Morning Chatty"}],
["world-406","Mini Moni: Onegai Ohoshi-sama!","",[],2002,null,"","Konami",["JP"],{"JP":2002},{"JP":"Mini Moni: Onegai Ohoshi-sama!"}],
["world-407","Minna no Ouji-Sama","",[],2003,null,"Konami","Konami",["JP"],{"JP":2003},{"JP":"Minna no Ouji-Sama"}],
["world-408","Minna no Soft Series: Hyokkori Hyoutan Shima","",[],2003,null,"MTO","MTO",["JP"],{"JP":2003},{"JP":"Minna no Soft Series: Hyokkori Hyoutan Shima"}],
["world-409","Minna no Soft Series: Happy Trump 20","",[],2005,null,"Kouyousha","Success",["JP"],{"JP":2005},{"JP":"Minna no Soft Series: Happy Trump 20"}],
["world-410","Minna no Soft Series: Minna no Mahjong","",[],2003,null,"MTO","MTO",["JP"],{"JP":2003},{"JP":"Minna no Soft Series: Minna no Mahjong"}],
["world-411","Minna no Soft Series: Minna no Shogi","",[],2004,null,"Arioka","Success",["JP"],{"JP":2004},{"JP":"Minna no Soft Series: Minna no Shogi"}],
["world-412","Minna no Soft Series: Shanghai","",[],2003,null,"Access","Success",["JP"],{"JP":2003},{"JP":"Minna no Soft Series: Shanghai"}],
["world-413","Minna no Soft Series: Tetris Advance","",[],2003,null,"Access","Success, THQ",["JP"],{"JP":2003},{"JP":"Minna no Soft Series: Tetris Advance"}],
["eu-475","Minority Report: Everybody Runs","",[],2002,null,"Torus Games","Activision",["NA","EU"],{"NA":2002},{"EU":"Minority Report: Everybody Runs","NA":"Minority Report: Everybody Runs"}],
["world-414","Miracle! Panzou: 7-tsu no Hoshi no Uchuu Kaizoku","",[],2005,null,"","Atlus",["JP"],{"JP":2005},{"JP":"Miracle! Panzou: 7-tsu no Hoshi no Uchuu Kaizoku"}],
["eu-476","Mission: Impossible – Operation Surma","",[],2003,null,"M4 Limited","Atari",["NA","EU"],{"NA":2003},{"EU":"Mission: Impossible – Operation Surma","NA":"Mission: Impossible – Operation Surma"}],
["world-415","MLB Slugfest 2004","",[],2003,null,"Handheld Games","Midway",["NA"],{"NA":2003},{"NA":"MLB Slugfest 2004"}],
["world-416","Mobile Pro Yakyuu: Kantoku no Saihai","",[],2001,null,"Mobile21","Konami",["JP"],{"JP":2001},{"JP":"Mobile Pro Yakyuu: Kantoku no Saihai"}],
["world-417","Kidou Senshi Gundam Seed: Tomo to Kimi to Koko de","Mobile Suit Gundam Seed: Tomo to Kimi to Koko de",["Mobile Suit Gundam Seed: Tomo to Kimi to Koko de"],2004,null,"Natsume Co., Ltd.","Bandai",["JP"],{"JP":2004},{"JP":"Kidou Senshi Gundam Seed: Tomo to Kimi to Koko de"}],
["world-418","Mobile Suit Gundam Seed: Battle Assault","",[],2004,null,"Natsume Co., Ltd.","Bandai",["NA"],{"NA":2004},{"NA":"Mobile Suit Gundam Seed: Battle Assault"}],
["world-419","Momotarou Matsuri (Momotaro Festival)","",[],2001,null,"Hudson","Hudson",["JP"],{"JP":2001},{"JP":"Momotarou Matsuri (Momotaro Festival)"}],
["world-420","Momotarou Dentetsu G: Gold Deck o Tsukure!","",[],2005,null,"","Hudson",["JP"],{"JP":2005},{"JP":"Momotarou Dentetsu G: Gold Deck o Tsukure!"}],
["eu-477","Monopoly","",[],2004,null,"Destination Software","DSI Games",["NA","EU"],{"NA":2004},{"EU":"Monopoly","NA":"Monopoly"}],
["eu-478","Monster! Bass Fishing","",[],2004,null,"Ignition Entertainment","AIA USA",["NA","EU"],{"NA":2004},{"EU":"Monster! Bass Fishing","NA":"Monster! Bass Fishing"}],
["eu-479","Monster Force","",[],2002,null,"Digital Eclipse","Universal Interactive",["NA","EU"],{"NA":2002},{"EU":"Monster Force","NA":"Monster Force"}],
["world-421","Monster Gate","",[],2002,null,"KCE Studios","Konami",["JP"],{"JP":2002},{"JP":"Monster Gate"}],
["world-422","Monster Gate 2: Dai Inaru Dungeon (Monster Gate: Ooinaru Dungeon - Fuuin no Orb)","",[],2003,null,"KCE Studios","Konami",["JP"],{"JP":2003},{"JP":"Monster Gate 2: Dai Inaru Dungeon (Monster Gate: Ooinaru Dungeon - Fuuin no Orb)"}],
["world-423","Monster Guardians","",[],2001,null,"Konami","Konami",["JP"],{"JP":2001},{"JP":"Monster Guardians"}],
["eu-480","Monster House","",[],2006,null,"Artificial Mind and Movement","THQ",["NA","EU"],{"NA":2006},{"EU":"Monster House","NA":"Monster House"}],
["eu-481","Monster Jam: Maximum Destruction","",[],2002,null,"Unique Development Studios","Ubisoft",["NA","EU"],{"NA":2002},{"EU":"Monster Jam: Maximum Destruction","NA":"Monster Jam: Maximum Destruction"}],
["world-424","Monster Maker 4: Flash Card","",[],2002,null,"","Success",["JP"],{"JP":2002},{"JP":"Monster Maker 4: Flash Card"}],
["world-425","Monster Maker 4: Killer Dice","",[],2002,null,"","Success",["JP"],{"JP":2002},{"JP":"Monster Maker 4: Killer Dice"}],
["world-426","Monster Rancher Advance","",["Monster Farm Advance"],2001,null,"Tecmo","Tecmo",["JP","NA"],{"NA":2001,"JP":2001},{"NA":"Monster Rancher Advance","JP":"Monster Farm Advance"}],
["world-427","Monster Rancher Advance 2","",["Monster Farm Advance 2"],2002,null,"Tecmo","Tecmo",["JP","NA"],{"JP":2002,"NA":2002},{"NA":"Monster Rancher Advance 2","JP":"Monster Farm Advance 2"}],
["world-428","Monster Summoner","",[],2004,null,"","Ertain",["JP"],{"JP":2004},{"JP":"Monster Summoner"}],
["eu-482","Monster Truck Madness","",[],2003,null,"Tantalus","THQ",["NA","EU"],{"NA":2003},{"EU":"Monster Truck Madness","NA":"Monster Truck Madness"}],
["eu-483","Monster Trucks","",[],2004,null,"Skyworks Technologies","Majesco",["NA","EU"],{"NA":2004},{"EU":"Monster Trucks","NA":"Monster Trucks"}],
["eu-484","Monster Trucks Mayhem","",[],2006,null,"Apex Designs","DSI Games",["NA","EU"],{"NA":2006},{"EU":"Monster Trucks Mayhem","NA":"Monster Trucks Mayhem"}],
["eu-485","Monsters, Inc.","",["Monstres & Cie","Die Monster AG","Monstruos, S.A.","Monsters & Co."],2001,2002,"Natsume Co., Ltd.","THQ",["JP","NA","EU"],{"NA":2001,"EU":2002},{"EU":"Monsters, Inc.","NA":"Monsters, Inc.","JP":"Monsters, Inc."}],
["eu-486","Crazy Chicken 3: The Chicken Chase","Moorhuhn 3: ...Es Gibt Huhn!",["Moorhuhn 3: ...Es Gibt Huhn!"],2002,2002,"Sproing","Ubisoft",["EU"],{"EU":2002},{"EU":"Crazy Chicken 3: The Chicken Chase"}],
["world-429","Moero!! Jaleco Collection","",[],2004,null,"Jaleco Entertainment","Jaleco Entertainment",["JP"],{"JP":2004},{"JP":"Moero!! Jaleco Collection"}],
["world-430","Morita Shogi Advance","",[],2001,null,"Hudson","Hudson",["JP"],{"JP":2001},{"JP":"Morita Shogi Advance"}],
["eu-487","The Morning Adventure","",[],2003,2003,"Bit Managers","Virtual Toys",["EU"],{"EU":2003},{"EU":"The Morning Adventure"}],
["eu-488","Mortal Kombat Advance","",[],2002,null,"Virtucraft","Midway",["NA","EU"],{"NA":2002},{"EU":"Mortal Kombat Advance","NA":"Mortal Kombat Advance"}],
["eu-489","Mortal Kombat: Deadly Alliance","",[],2002,null,"Midway","Midway",["NA","EU"],{"NA":2002},{"EU":"Mortal Kombat: Deadly Alliance","NA":"Mortal Kombat: Deadly Alliance"}],
["world-431","Mortal Kombat: Tournament Edition","",[],2003,null,"Midway","Midway",["NA"],{"NA":2003},{"NA":"Mortal Kombat: Tournament Edition"}],
["world-432","Mother 1 + 2","",[],2003,null,"Brownie Brown / HAL Laboratory","Nintendo",["JP"],{"JP":2003},{"JP":"Mother 1 + 2"}],
["world-433","Mother 3","",[],2006,null,"Brownie Brown / HAL Laboratory / Nintendo","Nintendo",["JP"],{"JP":2006},{"JP":"Mother 3"}],
["eu-490","MotoGP: Ultimate Racing Technology","",[],2002,null,"Visual Impact","THQ",["JP","NA","EU"],{"NA":2002},{"EU":"MotoGP: Ultimate Racing Technology","NA":"MotoGP: Ultimate Racing Technology","JP":"MotoGP: Ultimate Racing Technology"}],
["eu-491","Moto Racer Advance","",[],2002,2002,"Adeline Software International","Ubisoft",["NA","EU"],{"EU":2002,"NA":2002},{"EU":"Moto Racer Advance","NA":"Moto Racer Advance"}],
["eu-492","Maniac Racers Advance","Motocross Maniacs Advance",["Motocross Maniacs Advance"],2002,2002,"Konami","Konami",["JP","NA","EU"],{"NA":2002,"JP":2002,"EU":2002},{"EU":"Maniac Racers Advance","NA":"Motocross Maniacs Advance"}],
["world-434","Mouse Trap / Operation / Simon","",[],2005,null,"Gravity-I","Destination Software",["NA"],{"NA":2005},{"NA":"Mouse Trap / Operation / Simon"}],
["eu-493","Mr. Driller 2","",[],2001,2004,"Namco","Namco",["JP","NA","EU"],{"JP":2001,"EU":2004,"NA":2005},{"EU":"Mr. Driller 2","NA":"Mr. Driller 2","JP":"Mr. Driller 2"}],
["world-435","Mr. Driller Ace: Fushigi na Pacteria","",[],2002,null,"","Namco",["JP"],{"JP":2002},{"JP":"Mr. Driller Ace: Fushigi na Pacteria"}],
["eu-494","Mr. Nutz","",[],2001,2001,"Dream On","Infogrames",["EU"],{"EU":2001},{"EU":"Mr. Nutz"}],
["eu-495","Ms. Pac-Man Maze Madness","",[],2004,2004,"Full Fat","Namco ^{NA} / Zoo Digital Publishing ^{PAL}",["NA","EU"],{"NA":2004,"EU":2004},{"EU":"Ms. Pac-Man Maze Madness","NA":"Ms. Pac-Man Maze Madness"}],
["world-436","Mucha Lucha! Mascaritas of the Lost Code","",[],2003,null,"Digital Eclipse","Ubisoft",["NA"],{"NA":2003},{"NA":"Mucha Lucha! Mascaritas of the Lost Code"}],
["world-437","Mugen Kinogyou Zero Tours","",[],2001,null,"Amedio","Media Rings",["JP"],{"JP":2001},{"JP":"Mugen Kinogyou Zero Tours"}],
["world-438","Mugenborg","",[],2003,null,"KCET","Konami",["JP"],{"JP":2003},{"JP":"Mugenborg"}],
["eu-496","The Mummy","",[],2002,null,"Ubisoft Milan","Ubisoft",["NA","EU"],{"NA":2002},{"EU":"The Mummy","NA":"The Mummy"}],
["eu-497","Muppet Pinball Mayhem","",[],2002,2002,"Digital Eclipse","NewKidCo",["NA","EU"],{"NA":2002,"EU":2002},{"EU":"Muppet Pinball Mayhem","NA":"Muppet Pinball Mayhem"}],
["eu-498","The Muppets: On With the Show!","",[],2003,null,"Vicarious Visions","TDK Mediactive",["NA","EU"],{"NA":2003},{"EU":"The Muppets: On With the Show!","NA":"The Muppets: On With the Show!"}],
["world-439","Mutsu: Water Looper Mutsu","",[],2001,null,"Alpha Unit","Tomy Corporation",["JP"],{"JP":2001},{"JP":"Mutsu: Water Looper Mutsu"}],
["eu-499","MX 2002 featuring Ricky Carmichael","",[],2001,null,"Tiertex Design Studios","THQ",["NA","EU"],{"NA":2001},{"EU":"MX 2002 featuring Ricky Carmichael","NA":"MX 2002 featuring Ricky Carmichael"}],
["eu-500","My Animal Centre in Africa","",["SOS Animaux: Mission en Afrique","Meine Tierklinik in Africa"],2006,2006,"Braingame","Koch Media",["EU"],{"EU":2006},{"EU":"My Animal Centre in Africa"}],
["world-440","My Little Pony Crystal Princess: The Runaway Rainbow","",[],2006,null,"Webfoot Technologies","THQ",["NA"],{"NA":2006},{"NA":"My Little Pony Crystal Princess: The Runaway Rainbow"}],
["world-441","Nakayoshi Mahjan Kaburiichi","",[],2001,null,"","Konami",["JP"],{"JP":2001},{"JP":"Nakayoshi Mahjan Kaburiichi"}],
["world-442","Nakayoshi Pet Advance Series 1: Kawaii Hamusutaa","",[],2001,null,"MTO","MTO",["JP"],{"JP":2001},{"JP":"Nakayoshi Pet Advance Series 1: Kawaii Hamusutaa"}],
["world-443","Nakayoshi Pet Advance Series 2: Kawaii Koinu","",[],2002,null,"MTO","MTO",["JP"],{"JP":2002},{"JP":"Nakayoshi Pet Advance Series 2: Kawaii Koinu"}],
["world-444","Nakayoshi Pet Advance Series 4: Kawaii Koinu Mini - Wanko to Asobou!! Kogatainu","",[],2003,null,"MTO","MTO",["JP"],{"JP":2003},{"JP":"Nakayoshi Pet Advance Series 4: Kawaii Koinu Mini - Wanko to Asobou!! Kogatainu"}],
["eu-501","Namco Museum","",[],2001,null,"Mass Media","Namco",["JP","NA","EU"],{"NA":2001},{"EU":"Namco Museum","NA":"Namco Museum","JP":"Namco Museum"}],
["eu-502","Namco Museum 50th Anniversary","",[],2005,2006,"Backbone Vancouver","Namco",["NA","EU","AU"],{"NA":2005,"EU":2006},{"EU":"Namco Museum 50th Anniversary","NA":"Namco Museum 50th Anniversary"}],
["world-445","Nancy Drew: Message in a Haunted Mansion","",[],2001,null,"Handheld Games","DreamCatcher Interactive",["NA"],{"NA":2001},{"NA":"Nancy Drew: Message in a Haunted Mansion"}],
["eu-503","Napoleon","",["Napoleon: L'Aigle de Guerrre"],2001,2001,"Genki","Nintendo",["JP","EU"],{"JP":2001,"EU":2001},{"EU":"Napoleon: L'Aigle de Guerrre","JP":"Napoleon"}],
["world-446","Nakayoshi Youchien","",[],2002,null,"","TDK Core",["JP"],{"JP":2002},{"JP":"Nakayoshi Youchien"}],
["world-447","Naruto: Konoha Senki","",[],2003,null,"Amedio","Tomy Corporation",["JP"],{"JP":2003},{"JP":"Naruto: Konoha Senki"}],
["world-448","Naruto: Ninja Council","",["Naruto: Ninjutsu Zenkai! Saikyō Ninja Daikesshū"],2003,null,"Arc System Works","Tomy Corporation",["JP","NA"],{"JP":2003,"NA":2006},{"NA":"Naruto: Ninja Council","JP":"Naruto: Ninjutsu Zenkai! Saikyō Ninja Daikesshū"}],
["world-449","Naruto: Ninja Council 2","",["Naruto: Saikyō Ninja Daikesshu 2"],2004,null,"Aspect Co.","Tomy Corporation",["JP","NA"],{"JP":2004,"NA":2006},{"NA":"Naruto: Ninja Council 2","JP":"Naruto: Saikyō Ninja Daikesshu 2"}],
["world-450","Naruto RPG: Uketsugareshi Hi no Ishi","",[],2004,null,"TOSE","Tomy Corporation",["JP"],{"JP":2004},{"JP":"Naruto RPG: Uketsugareshi Hi no Ishi"}],
["world-451","NASCAR Heat 2002","",[],2002,null,"Crawfish Interactive","Infogrames",["NA"],{"NA":2002},{"NA":"NASCAR Heat 2002"}],
["world-452","Natural 2: Duo","",[],2002,null,"","Omega Micott",["JP"],{"JP":2002},{"JP":"Natural 2: Duo"}],
["eu-504","NBA Jam 2002","",[],2002,null,"DC Studios","Acclaim Entertainment",["NA","EU"],{"NA":2002},{"EU":"NBA Jam 2002","NA":"NBA Jam 2002"}],
["eu-505","Need for Speed: Carbon – Own the City","",[],2006,null,"EA Canada","EA Games",["NA","EU"],{"NA":2006},{"EU":"Need for Speed: Carbon – Own the City","NA":"Need for Speed: Carbon – Own the City"}],
["eu-506","Need for Speed: Most Wanted","",[],2005,null,"EA Canada","Electronic Arts",["NA","EU"],{"NA":2005},{"EU":"Need for Speed: Most Wanted","NA":"Need for Speed: Most Wanted"}],
["eu-507","Need for Speed: Underground","",[],2003,null,"Pocketeers","Electronic Arts",["NA","EU","AU"],{"NA":2003},{"EU":"Need for Speed: Underground","NA":"Need for Speed: Underground"}],
["eu-508","Need for Speed: Underground 2","",[],2004,null,"Pocketeers","Electronic Arts",["NA","EU"],{"NA":2004},{"EU":"Need for Speed: Underground 2","NA":"Need for Speed: Underground 2"}],
["eu-509","Need for Speed: Porsche Unleashed","",[],2005,null,"Pocketeers","Destination Software",["NA","EU"],{"NA":2005},{"EU":"Need for Speed: Porsche Unleashed","NA":"Need for Speed: Porsche Unleashed"}],
["eu-510","NGT Next Generation Tennis","",["Roland Garros: French Open 2002"],2002,2002,"Carapace","Wanadoo Edition, Strategy First",["EU"],{"EU":2002},{"EU":"NGT Next Generation Tennis"}],
["world-453","NFL Blitz 2002","",[],2001,null,"OutLook Entertainment","Midway",["NA"],{"NA":2001},{"NA":"NFL Blitz 2002"}],
["world-454","NFL Blitz 2003","",[],2002,null,"OutLook Entertainment","Midway",["NA"],{"NA":2002},{"NA":"NFL Blitz 2003"}],
["world-455","NHL 2002","",[],2001,null,"Budcat Creations","EA Sports",["NA"],{"NA":2001},{"NA":"NHL 2002"}],
["world-456","NHL Hitz 2003","",[],2002,null,"Exient Entertainment","Midway",["NA"],{"NA":2002},{"NA":"NHL Hitz 2003"}],
["eu-511","Nicktoons Racing","",[],2002,null,"Crawfish Interactive","Infogrames",["NA","EU"],{"NA":2002},{"EU":"Nicktoons Racing","NA":"Nicktoons Racing"}],
["eu-512","SpongeBob SquarePants and Friends Unite!","Nicktoons Unite!",["Nicktoons Unite!","Bob l'éponge et ses Amis: Un pour Tous, Tous pour Un!","SpongeBob Schwammkopf und Seine Freunde: Durch Dick und Dünn!","Bob Esponja y Amigos: ¡Unidos!","SpongeBob SquarePants en Zijn Vrienden: Samen Staan Ze Sterk!"],2005,null,"Climax","THQ",["NA","EU"],{"NA":2005},{"EU":"SpongeBob SquarePants and Friends Unite!","NA":"Nicktoons Unite!"}],
["eu-513","Nicktoons: Attack of the Toybots","",["Bob l'éponge et Ses Amis: Contre les Robots-Jouets","SpongeBob und siene Freunde: Angriff der Spielzeugroboter"],2007,null,"Firemint","THQ",["NA","EU","AU"],{"NA":2007},{"EU":"Bob l'éponge et Ses Amis: Contre les Robots-Jouets","NA":"Nicktoons: Attack of the Toybots"}],
["eu-514","SpongeBob SquarePants and Friends: Battle for Volcano Island","Nicktoons: Battle for Volcano Island",["Nicktoons: Battle for Volcano Island","Bob l'éponge et Ses Amis: Attaque sur l'île du Volcan","SpongeBob und Seine Freunde: Schlacht um die Vulkaninsel","Bob Esponja y Amigos: Batalla por la Isla del Volcán","SpongeBob e i suoi Amici: Battaglia sull'Isola del Vulcano"],2006,null,"Halfbrick Studios","THQ",["NA","EU","AU"],{"NA":2006},{"EU":"SpongeBob SquarePants and Friends: Battle for Volcano Island","NA":"Nicktoons: Battle for Volcano Island"}],
["eu-515","SpongeBob SquarePants and Friends: Freeze Frame Frenzy","Nicktoons: Freeze Frame Frenzy",["Nicktoons: Freeze Frame Frenzy","Bob l'éponge et ses Amis: La Photo en Délire (France)","SpongeBob Schwammkopf und seine Freunde im Fotofieber","Bob Esponja y sus Amigos: La Cámara Loca","SpongeBob SquarePants en Zijn Vrienden: De gekke camera"],2004,null,"Altron","THQ",["NA","EU"],{"NA":2004},{"EU":"SpongeBob SquarePants and Friends: Freeze Frame Frenzy","NA":"Nicktoons: Freeze Frame Frenzy"}],
["eu-516","Ninja Cop","Ninja Five-O",["Ninja Five-O"],2003,null,"Hudson Soft","Konami",["NA","EU"],{"NA":2003},{"EU":"Ninja Cop","NA":"Ninja Five-O"}],
["world-457","No no no Puzzle Chailien","",[],2005,null,"Creatures Inc.","Nintendo",["JP"],{"JP":2005},{"JP":"No no no Puzzle Chailien"}],
["eu-517","No Rules: Get Phat","",[],2001,null,"Flying Tiger Development","TDK Mediactive",["NA","EU"],{"NA":2001},{"EU":"No Rules: Get Phat","NA":"No Rules: Get Phat"}],
["world-458","Nobunaga Ibun","",[],2002,null,"","Global A",["JP"],{"JP":2002},{"JP":"Nobunaga Ibun"}],
["world-459","Nobunaga No Yabou","",[],2001,null,"Koei/iNiS","Koei",["JP"],{"JP":2001},{"JP":"Nobunaga No Yabou"}],
["eu-518","Noddy: A Day at Toyland","",["Oui-Oui: Une Journée Au Pays des Jouets"],2006,null,"Lucky Jump","The Game Factory",["NA","EU"],{"NA":2006},{"EU":"Noddy: A Day at Toyland","NA":"Noddy: A Day at Toyland"}],
["world-460","Nyan Nyan Nyanko no Nyan Collection","",[],2005,null,"MTO","MTO",["JP"],{"JP":2005},{"JP":"Nyan Nyan Nyanko no Nyan Collection"}],
["world-461","Ochaken no Bouken Jima: Honwaka Yume no Island","",[],2005,null,"","MTO",["JP"],{"JP":2005},{"JP":"Ochaken no Bouken Jima: Honwaka Yume no Island"}],
["world-462","Ochaken Kururin: Honwaka Puzzle de Hotto Shiyo?","",[],2004,null,"","MTO",["JP"],{"JP":2004},{"JP":"Ochaken Kururin: Honwaka Puzzle de Hotto Shiyo?"}],
["world-463","Ochaken no Heya","",[],2003,null,"","MTO",["JP"],{"JP":2003},{"JP":"Ochaken no Heya"}],
["world-464","Ochaken no Yume Bouken","",[],2005,null,"","MTO",["JP"],{"JP":2005},{"JP":"Ochaken no Yume Bouken"}],
["eu-519","Oddworld: Munch's Oddysee","",[],2003,null,"Art","THQ",["NA","EU"],{"NA":2003},{"EU":"Oddworld: Munch's Oddysee","NA":"Oddworld: Munch's Oddysee"}],
["world-465","Ohanaya-san Monogatari","",[],2002,null,"","TDK Core",["JP"],{"JP":2002},{"JP":"Ohanaya-san Monogatari"}],
["world-466","Ojarumaru: Gekkou Machi Sanpo de Ojaru","",[],2003,null,"","MTO",["JP"],{"JP":2003},{"JP":"Ojarumaru: Gekkou Machi Sanpo de Ojaru"}],
["world-467","Okaitoku Series 5: Puzzle & Tantei Collection (Puzzle & Tantei Collection)","",[],2003,null,"Culture Brain","Culture Brain",["JP"],{"JP":2003},{"JP":"Okaitoku Series 5: Puzzle & Tantei Collection (Puzzle & Tantei Collection)"}],
["world-468","Okuman Chouja Game: Nottori Daisakusen!","",[],2001,null,"Mobile21","Bandai",["JP"],{"JP":2001},{"JP":"Okuman Chouja Game: Nottori Daisakusen!"}],
["eu-520","Onimusha Tactics","",[],2003,2003,"Capcom","Capcom",["JP","NA","EU"],{"JP":2003,"NA":2003,"EU":2003},{"EU":"Onimusha Tactics","NA":"Onimusha Tactics","JP":"Onimusha Tactics"}],
["world-469","One Piece: Going Baseball - Kaizoku Yakyuu","",["One Piece: Going Baseball: Haejeok Yagu"],2004,null,"Now Production","Bandai",["JP","KR"],{},{"JP":"One Piece: Going Baseball - Kaizoku Yakyuu"}],
["world-470","One Piece: Dragon Dream!","",[],2005,null,"M2","Bandai",["JP"],{"JP":2005},{"JP":"One Piece: Dragon Dream!"}],
["world-471","Onmyou Taisenki: Zeroshiki","",[],2004,null,"Kamui","Bandai",["JP"],{"JP":2004},{"JP":"Onmyou Taisenki: Zeroshiki"}],
["eu-521","Open Season","",["Les Rebelles de la Forêt","Colegas en el Bosque","Boog & Elliot: A Caccia di Amici"],2006,null,"Ubisoft Montreal","Ubisoft",["NA","EU"],{"NA":2006},{"EU":"Open Season","NA":"Open Season"}],
["eu-522","Operation: Armored Liberty","",[],2003,null,"Majesco","Majesco",["NA","EU"],{"NA":2003},{"EU":"Operation: Armored Liberty","NA":"Operation: Armored Liberty"}],
["world-472","Oriental Blue: Ao no Tengai","",[],2003,null,"Hudson","Nintendo",["JP"],{"JP":2003},{"JP":"Oriental Blue: Ao no Tengai"}],
["world-473","Oshaberi Inko Club","",[],2002,null,"","Alpha Unit",["JP"],{"JP":2002},{"JP":"Oshaberi Inko Club"}],
["world-474","Oshare Princess","",[],2002,null,"Culture Brain","Culture Brain",["JP"],{"JP":2002},{"JP":"Oshare Princess"}],
["world-475","Oshare Princess 2 + Doubutsu Kyaranabi Uranai","",[],2002,null,"Culture Brain","Culture Brain",["JP"],{"JP":2002},{"JP":"Oshare Princess 2 + Doubutsu Kyaranabi Uranai"}],
["world-476","Oshare Princess 3","",[],2003,null,"Culture Brain","Culture Brain",["JP"],{"JP":2003},{"JP":"Oshare Princess 3"}],
["world-477","Oshare Princess 5","",[],2005,null,"Culture Brain","Culture Brain",["JP"],{"JP":2005},{"JP":"Oshare Princess 5"}],
["eu-523","Ottifanten Pinball","",[],2005,2005,"Independent Arts","Trend Verlag",["EU"],{"EU":2005},{"EU":"Ottifanten Pinball"}],
["eu-524","Over the Hedge","",["Nos Voisins, les Hommes","Ab durch die Hecke","Vecinos Invasores","La Gang del Bosco"],2006,null,"Vicarious Visions","Activision",["NA","EU"],{"NA":2006},{"EU":"Over the Hedge","NA":"Over the Hedge"}],
["eu-525","Over the Hedge: Hammy Goes Nuts!","",["Nos Voisins, les Hommes: Zamy Pète Les Plombs!","Ab durch die Hecke: Hammy Dreht Durch","Vecinos Invasores: ¡Hammy Enloquece!","La Gang del Bosco: Hammy si Scatena"],2006,null,"Vicarious Visions","Activision",["NA","EU"],{"NA":2006},{"EU":"Over the Hedge: Hammy Goes Nuts!","NA":"Over the Hedge: Hammy Goes Nuts!"}],
["world-478","Ozzy & Drix","",[],2003,null,"Raylight Studios","Midway",["NA"],{"NA":2003},{"NA":"Ozzy & Drix"}],
["eu-526","Pac-Man Collection","",[],2001,2001,"Mass Media","Namco",["JP","NA","EU","AU"],{"NA":2001,"EU":2001,"JP":2002},{"EU":"Pac-Man Collection","NA":"Pac-Man Collection","JP":"Pac-Man Collection"}],
["eu-527","Pac-Man Pinball Advance","",[],2002,2002,"HumanSoft","Namco, Zoo Digital Publishing",["NA","EU"],{"NA":2005,"EU":2002},{"EU":"Pac-Man Pinball Advance","NA":"Pac-Man Pinball Advance"}],
["eu-528","Pac-Man World","",[],2004,2004,"Full Fat","Namco, Zoo Digital Publishing",["NA","EU"],{"NA":2004,"EU":2004},{"EU":"Pac-Man World","NA":"Pac-Man World"}],
["eu-529","Pac-Man World 2","",[],2005,2005,"Full Fat","Namco, Zoo Digital Publishing",["NA","EU"],{"EU":2005,"NA":2005},{"EU":"Pac-Man World 2","NA":"Pac-Man World 2"}],
["eu-530","Paperboy / Rampage","",[],2005,null,"DSI Games","DSI Games",["NA","EU"],{"NA":2005},{"EU":"Paperboy / Rampage","NA":"Paperboy / Rampage"}],
["world-479","Pawa Poke Dash","",[],2006,null,"","Konami",["JP"],{"JP":2006},{"JP":"Pawa Poke Dash"}],
["eu-531","Paws & Claws: Best Friends - Dogs & Cats","",["Best Friends: Hunde & Katzen"],2007,null,"Sproing","THQ",["NA","EU"],{"NA":2007},{"EU":"Best Friends: Hunde & Katzen","NA":"Paws & Claws: Best Friends - Dogs & Cats"}],
["eu-532","My Pet Hotel","Paws & Claws: Pet Resort",["Paws & Claws: Pet Resort","Meine Tierpension","Léa Passion Vétérinaire","Mijn Dierenpension: Huisdieren logeren graag bij jou!"],2006,null,"Independent Arts","THQ",["NA","EU"],{"NA":2006},{"EU":"My Pet Hotel","NA":"Paws & Claws: Pet Resort"}],
["eu-533","Paws & Claws: Pet Vet","",["Meine Tierarztpraxis","Mijn Dierenpraktijk"],2006,null,"Independent Arts","DTP Entertainment",["NA","EU"],{"NA":2006},{"EU":"Meine Tierarztpraxis","NA":"Paws & Claws: Pet Vet"}],
["eu-534","Payback","",[],2004,2004,"Apex Designs","Zoo Digital Publishing",["EU"],{"EU":2004},{"EU":"Payback"}],
["eu-535","Peter Pan: The Motion Picture Event","",[],2003,null,"Saffire","Atari",["NA","EU"],{"NA":2003},{"EU":"Peter Pan: The Motion Picture Event","NA":"Peter Pan: The Motion Picture Event"}],
["world-480","Petz: Hamsterz 2","",["Hamster Gurakubu 3"],2007,null,"Jorudan","Ubisoft",["JP","NA"],{"NA":2007},{"NA":"Petz: Hamsterz 2","JP":"Hamster Gurakubu 3"}],
["world-481","Petz Vet","",["Himawari Doubutsu Byouin Pet no Oishasan"],2007,null,"Sensory Sweep","Ubisoft",["JP","NA"],{"NA":2007},{"NA":"Petz Vet","JP":"Himawari Doubutsu Byouin Pet no Oishasan"}],
["eu-536","Phalanx","",[],2001,2001,"Kemco","Kemco",["JP","NA","EU"],{"JP":2001,"EU":2001,"NA":2001},{"EU":"Phalanx","NA":"Phalanx","JP":"Phalanx"}],
["eu-537","Phantasy Star Collection","",[],2002,2003,"Digital Eclipse","THQ",["NA","EU"],{"NA":2002,"EU":2003},{"EU":"Phantasy Star Collection","NA":"Phantasy Star Collection"}],
["world-482","Phil of the Future","",[],2006,null,"Handheld Games","Buena Vista Games",["NA"],{"NA":2006},{"NA":"Phil of the Future"}],
["world-483","Pia Carrot e Youkoso!! 3.3 (Welcome to Pia Carrot 3.3)","",[],2004,null,"F&C","NEC Interchannel",["JP"],{"JP":2004},{"JP":"Pia Carrot e Youkoso!! 3.3 (Welcome to Pia Carrot 3.3)"}],
["eu-538","Piglet's Big Game","",["Les Aventures de Porcinet","Ferkels Grosses Abenteuer-Spiel"],2003,2003,"Doki Denki","Disney Interactive Studios",["NA","EU"],{"NA":2003,"EU":2003},{"EU":"Piglet's Big Game","NA":"Piglet's Big Game"}],
["world-484","Pika Pika Nurse Monogatari: Hatsuratsu Nurse Ikusei Game","",[],2003,null,"","TDK Core",["JP"],{"JP":2003},{"JP":"Pika Pika Nurse Monogatari: Hatsuratsu Nurse Ikusei Game"}],
["eu-539","Pinball Advance","",[],2002,2002,"Rebellion Developments","Digital Worldwide",["EU"],{"EU":2002},{"EU":"Pinball Advance"}],
["eu-540","Pinball Challenge Deluxe (Pinball Dreams / Pinball Fantasies)","",[],2002,2002,"Binary 9 Studios","Ubisoft",["EU"],{"EU":2002},{"EU":"Pinball Challenge Deluxe (Pinball Dreams / Pinball Fantasies)"}],
["eu-541","The Pinball of the Dead","",[],2002,null,"Sega","THQ",["JP","NA","EU"],{"NA":2002},{"EU":"The Pinball of the Dead","NA":"The Pinball of the Dead","JP":"The Pinball of the Dead"}],
["eu-542","Pinball Tycoon","",[],2003,null,"Ignition Entertainment","AIA",["NA","EU"],{"NA":2003},{"EU":"Pinball Tycoon","NA":"Pinball Tycoon"}],
["eu-543","Pink Panther: Pinkadelic Pursuit","",[],2002,null,"Super Empire","DreamCatcher Interactive",["NA","EU"],{"NA":2002},{"EU":"Pink Panther: Pinkadelic Pursuit","NA":"Pink Panther: Pinkadelic Pursuit"}],
["eu-544","Pinky and the Brain: The Masterplan","",["Mignolo e il Professore: Alla Conquista del Mondo"],2002,2002,"Warthog","Swing! Deutschland",["EU"],{"EU":2002},{"EU":"Pinky and the Brain: The Masterplan"}],
["world-485","Pinky Monkey Town","",[],2001,null,"Starfish","Starfish",["JP"],{"JP":2001},{"JP":"Pinky Monkey Town"}],
["world-486","Pinobee & Phoebee","",[],2002,null,"Artoon","Hudson",["JP"],{"JP":2002},{"JP":"Pinobee & Phoebee"}],
["eu-545","Pinobee: Wings of Adventure","",["Pinobee no Daibouken","Pinobee: Les Ailes de L'Aventure"],2001,2001,"Artoon","Activision",["JP","NA","EU"],{"JP":2001,"NA":2001,"EU":2001},{"EU":"Pinobee: Wings of Adventure","NA":"Pinobee: Wings of Adventure","JP":"Pinobee no Daibouken"}],
["eu-546","Pirates of the Caribbean: The Curse of the Black Pearl","",[],2003,2003,"Pocket Studios","TDK Mediactive",["JP","NA","EU"],{"NA":2003,"EU":2003},{"EU":"Pirates of the Caribbean: The Curse of the Black Pearl","NA":"Pirates of the Caribbean: The Curse of the Black Pearl","JP":"Pirates of the Caribbean: The Curse of the Black Pearl"}],
["eu-547","Pirates of the Caribbean: Dead Man's Chest","",["Pirates Des Caraïbes: Le Secret du Coffre Maudit","Pirates of the Caribbean: Fluch der Karibik 2","Piratas del Caribe: El Cofre del Hombre Muerto"],2006,2006,"Amaze Entertainment","Buena Vista Games",["NA","EU"],{"NA":2006,"EU":2006},{"EU":"Pirates of the Caribbean: Dead Man's Chest","NA":"Pirates of the Caribbean: Dead Man's Chest"}],
["eu-548","Pitfall: The Lost Expedition","",["Pitfall: L'Expedition Perdue","Pitfall: Die Verlorene Expedition"],2004,null,"Torus Games","Activision",["NA","EU"],{"NA":2004},{"EU":"Pitfall: The Lost Expedition","NA":"Pitfall: The Lost Expedition"}],
["eu-549","Pitfall: The Mayan Adventure","",[],2001,null,"Pipe Dream Interactive","Majesco",["NA","EU"],{"NA":2001},{"EU":"Pitfall: The Mayan Adventure","NA":"Pitfall: The Mayan Adventure"}],
["eu-550","Pixeline i Pixieland","",[],2007,2007,"","Krea Medie A/S",["EU"],{"EU":2007},{"EU":"Pixeline i Pixieland"}],
["eu-551","Planet Monsters","",[],2001,2002,"Planet Interactive","Titus Interactive",["NA","EU"],{"NA":2001,"EU":2002},{"EU":"Planet Monsters","NA":"Planet Monsters"}],
["eu-552","Planet of the Apes","",["Planète des Singes","Planet der Affen","El Planeta de los Simios","Il Pianeta delle Scimmie"],2001,null,"Torus Games","Ubisoft",["NA","EU"],{"NA":2001},{"EU":"Planet of the Apes","NA":"Planet of the Apes"}],
["world-487","Play Novel Silent Hill","",[],2001,null,"","Konami",["JP"],{"JP":2001},{"JP":"Play Novel Silent Hill"}],
["world-488","Pocket Dogs","",["Poke Inu: Poket Dog"],2005,null,"Agatsuma Entertainment","O3 Entertainment",["JP","NA"],{"NA":2005},{"NA":"Pocket Dogs","JP":"Poke Inu: Poket Dog"}],
["eu-553","Pocket Music","",["GameBoy Music"],2002,null,"Jester Interactive","Rage Software",["JP","EU"],{},{"EU":"Pocket Music","JP":"GameBoy Music"}],
["world-489","Pocket Professor: KwikNotes Volume One","",[],2006,null,"","Pocket Direct, L.L.C.",["NA"],{"NA":2006},{"NA":"Pocket Professor: KwikNotes Volume One"}],
["world-490","Pocky & Rocky with Becky","",["Kiki KaiKai Advance"],2001,null,"Altron","Natsume Inc.",["JP","NA"],{"JP":2001,"NA":2002},{"NA":"Pocky & Rocky with Becky","JP":"Kiki KaiKai Advance"}],
["eu-554","Pokémon Emerald","",["Pocket Monsters Emerald","Pokémon: Version Emeraude","Pokémon: Smaragd-Edition","Pokémon: Edición Esmeralda","Pokémon: Versione Smeraldo"],2004,2005,"Game Freak / Creatures Inc.","Nintendo",["JP","NA","EU","AU"],{"JP":2004,"NA":2005,"EU":2005},{"EU":"Pokémon Emerald","NA":"Pokémon Emerald","JP":"Pocket Monsters Emerald"}],
["eu-555","Pokémon FireRed","",["Pocket Monsters FireRed","Pokémon: Version Rouge Feu","Pokémon: Feuerrote Edition","Pokémon: Edición Rojo Fuego","Pokémon: Versione Rosso Fuoco"],2004,2004,"Game Freak","Nintendo",["JP","NA","EU","AU"],{"JP":2004,"NA":2004,"EU":2004},{"EU":"Pokémon FireRed","NA":"Pokémon FireRed","JP":"Pocket Monsters FireRed"}],
["eu-556","Pokémon LeafGreen","",["Pocket Monsters LeafGreen","Pokémon: Version Vert Feuille","Pokémon: Blattgrüne Edition","Pokémon: Edición Verde Hoja","Pokémon: Versione Verde Foglia"],2004,2004,"Game Freak","Nintendo",["JP","NA","EU","AU"],{"JP":2004,"NA":2004,"EU":2004},{"EU":"Pokémon LeafGreen","NA":"Pokémon LeafGreen","JP":"Pocket Monsters LeafGreen"}],
["eu-557","Pokémon Mystery Dungeon: Red Rescue Team","",["Pokémon Fushigi no Danjon Aka no Kyūjotai","Pokémon Donjon Mystère: Equipe de Secours Rouge","Pokémon Mystery Dungeon: Team Rot","Pokémon Mundo Misterioso: Equipo de rescate Rojo","Pokémon Mystery Dungeon: Squadra Rossa"],2005,2006,"Chunsoft","Nintendo",["JP","NA","EU","AU"],{"JP":2005,"NA":2006,"EU":2006},{"EU":"Pokémon Mystery Dungeon: Red Rescue Team","NA":"Pokémon Mystery Dungeon: Red Rescue Team","JP":"Pokémon Fushigi no Danjon Aka no Kyūjotai"}],
["eu-558","Pokémon Pinball: Ruby & Sapphire","",["Pokémon Pinball: Rubis & Saphir","Pokémon Pinball: Rubin & Saphir","Pokémon Pinball: Rubí y Zafiro","Pokémon Pinball: Rubino e Zaffiro"],2003,2003,"Jupiter","Nintendo",["JP","NA","EU","AU"],{"JP":2003,"NA":2003,"EU":2003},{"EU":"Pokémon Pinball: Ruby & Sapphire","NA":"Pokémon Pinball: Ruby & Sapphire","JP":"Pokémon Pinball: Ruby & Sapphire"}],
["eu-559","Pokémon Ruby","",["Pocket Monsters Ruby","Pokémon: Version Rubis","Pokémon: Rubin-Edition","Pokémon: Edición Rubí","Pokémon: Versione Rubino"],2002,2003,"Game Freak","Nintendo",["JP","NA","EU","AU"],{"JP":2002,"NA":2003,"EU":2003},{"EU":"Pokémon Ruby","NA":"Pokémon Ruby","JP":"Pocket Monsters Ruby"}],
["eu-560","Pokémon Sapphire","",["Pocket Monsters Sapphire","Pokémon: Version Saphir","Pokémon: Saphir-Edition","Pokémon: Edición Zafiro","Pokémon: Versione Zaffiro"],2002,2003,"Game Freak","Nintendo",["JP","NA","EU","AU"],{"JP":2002,"NA":2003,"EU":2003},{"EU":"Pokémon Sapphire","NA":"Pokémon Sapphire","JP":"Pocket Monsters Sapphire"}],
["eu-561","The Polar Express","",["Le Pôle Express","Der Polarexpress","Polar Express"],2004,null,"Tantalus","THQ",["NA","EU"],{"NA":2004},{"EU":"The Polar Express","NA":"The Polar Express"}],
["eu-562","Polarium Advance","",["Tsuukin Hitofude"],2005,2006,"Mitchell","Nintendo",["JP","NA","EU"],{"JP":2005,"EU":2006,"NA":2006},{"EU":"Polarium Advance","NA":"Polarium Advance","JP":"Tsuukin Hitofude"}],
["eu-563","Polly Pocket: Super Splash Island","",[],2003,2006,"Digital Illusions","VU Games",["NA","EU"],{"NA":2003,"EU":2006},{"EU":"Polly Pocket: Super Splash Island","NA":"Polly Pocket: Super Splash Island"}],
["eu-564","Popeye: Rush for Spinach","",[],2005,2006,"Magic Pockets","Namco, Atari Europe",["NA","EU"],{"NA":2005,"EU":2006},{"EU":"Popeye: Rush for Spinach","NA":"Popeye: Rush for Spinach"}],
["eu-565","Postman Pat and the Greendale Rocket","",[],2007,2007,"Otaboo","The Game Factory",["EU"],{"EU":2007},{"EU":"Postman Pat and the Greendale Rocket"}],
["world-491","Power Pro Kun Pocket 1+2 (Powerful Pro Baseball 1+2)","",[],2004,null,"Diamond Head","Konami",["JP"],{"JP":2004},{"JP":"Power Pro Kun Pocket 1+2 (Powerful Pro Baseball 1+2)"}],
["world-492","Power Pro Kun Pocket 3 (Powerful Pro Baseball 3)","",[],2001,null,"Diamond Head","Konami",["JP"],{"JP":2001},{"JP":"Power Pro Kun Pocket 3 (Powerful Pro Baseball 3)"}],
["world-493","Power Pro Kun Pocket 4 (Powerful Pro Baseball 4)","",[],2002,null,"Diamond Head","Konami",["JP"],{"JP":2002},{"JP":"Power Pro Kun Pocket 4 (Powerful Pro Baseball 4)"}],
["world-494","Power Pro Kun Pocket 5 (Powerful Pro Baseball 5)","",[],2003,null,"Diamond Head","Konami",["JP"],{"JP":2003},{"JP":"Power Pro Kun Pocket 5 (Powerful Pro Baseball 5)"}],
["world-495","Power Pro Kun Pocket 6 (Powerful Pro Baseball 6)","",[],2003,null,"Diamond Head","Konami",["JP"],{"JP":2003},{"JP":"Power Pro Kun Pocket 6 (Powerful Pro Baseball 6)"}],
["world-496","Power Pro Kun Pocket 7 (Powerful Pro Baseball 7)","",[],2004,null,"Diamond Head","Konami",["JP"],{"JP":2004},{"JP":"Power Pro Kun Pocket 7 (Powerful Pro Baseball 7)"}],
["eu-566","Power Rangers: Dino Thunder","",["Power Rangers: Dino Tonnerre"],2004,null,"Natsume Co., Ltd.","THQ",["NA","EU"],{"NA":2004},{"EU":"Power Rangers: Dino Thunder","NA":"Power Rangers: Dino Thunder"}],
["eu-567","Power Rangers: Ninja Storm","",[],2003,null,"Natsume Co., Ltd.","THQ",["NA","EU"],{"NA":2003},{"EU":"Power Rangers: Ninja Storm","NA":"Power Rangers: Ninja Storm"}],
["eu-568","Power Rangers: S.P.D.","",[],2005,null,"Natsume Co., Ltd.","THQ",["NA","EU"],{"NA":2005},{"EU":"Power Rangers: S.P.D.","NA":"Power Rangers: S.P.D."}],
["eu-569","Power Rangers: Time Force","",["Power Rangers: La Force du Temps"],2001,null,"Vicarious Visions","THQ",["NA","EU"],{"NA":2001},{"EU":"Power Rangers: Time Force","NA":"Power Rangers: Time Force"}],
["eu-570","Power Rangers: Wild Force","",[],2002,2002,"Natsume Co., Ltd.","THQ",["NA","EU"],{"NA":2002,"EU":2002},{"EU":"Power Rangers: Wild Force","NA":"Power Rangers: Wild Force"}],
["eu-571","The Powerpuff Girls: Him and Seek","",[],2002,null,"Vicarious Visions","Bam Entertainment",["NA","EU"],{"NA":2002},{"EU":"The Powerpuff Girls: Him and Seek","NA":"The Powerpuff Girls: Him and Seek"}],
["eu-572","The Powerpuff Girls: Mojo Jojo A-Go-Go","",[],2001,null,"Sennari Interactive","Bam Entertainment",["NA","EU"],{"NA":2001},{"EU":"The Powerpuff Girls: Mojo Jojo A-Go-Go","NA":"The Powerpuff Girls: Mojo Jojo A-Go-Go"}],
["eu-573","Prehistorik Man","",[],2001,null,"Titus Interactive","Titus Interactive",["NA","EU"],{"NA":2001},{"EU":"Prehistorik Man","NA":"Prehistorik Man"}],
["eu-574","Premier Action Soccer","",["Anstoss Action"],2006,2006,"Independent Arts","East Entertainment Media",["EU"],{"EU":2006},{"EU":"Premier Action Soccer"}],
["eu-575","Premier Manager 2003–04","",[],2003,2003,"Zoo Digital Publishing","Zoo Digital Publishing",["EU"],{"EU":2003},{"EU":"Premier Manager 2003–04"}],
["eu-576","Premier Manager 2004–2005","",[],2004,2004,"Zoo Digital Publishing","Zoo Digital Publishing",["EU"],{"EU":2004},{"EU":"Premier Manager 2004–2005"}],
["eu-577","Premier Manager 2005–2006","",[],2005,2005,"Zoo Digital Publishing","Zoo Digital Publishing",["EU"],{"EU":2005},{"EU":"Premier Manager 2005–2006"}],
["eu-578","Prince of Persia: The Sands of Time","",[],2003,null,"Ubisoft Montreal","Ubisoft",["NA","EU"],{"NA":2003},{"EU":"Prince of Persia: The Sands of Time","NA":"Prince of Persia: The Sands of Time"}],
["eu-579","Princess Natasha: Student · Secret Agent · Princess","",[],2006,null,"Frame Studios Interactive","DSI Games",["NA","EU"],{"NA":2006},{"EU":"Princess Natasha: Student · Secret Agent · Princess","NA":"Princess Natasha: Student · Secret Agent · Princess"}],
["world-497","Pro Mahjong Tsuwamono GBA","",[],2005,null,"Culture Brain","Culture Brain",["JP"],{"JP":2005},{"JP":"Pro Mahjong Tsuwamono GBA"}],
["world-498","The Proud Family","",[],2005,null,"Gorilla Systems","Buena Vista Interactive",["NA"],{"NA":2005},{"NA":"The Proud Family"}],
["world-499","PukuPuku Tennen Kairanban","",[],2002,null,"","Victor Interactive Software",["JP"],{"JP":2002},{"JP":"PukuPuku Tennen Kairanban"}],
["world-500","PukuPuku Tennen Kairanban: Koi no Cupid Daisakusen","",[],2004,null,"","Marvelous Entertainment",["JP"],{"JP":2004},{"JP":"PukuPuku Tennen Kairanban: Koi no Cupid Daisakusen"}],
["world-501","PukuPuku Tennen Kairanban: Youkoso! Illusion Land e","",[],2004,null,"","Marvelous Entertainment",["JP"],{"JP":2004},{"JP":"PukuPuku Tennen Kairanban: Youkoso! Illusion Land e"}],
["eu-580","Punch King","",[],2002,null,"Full Fat","Acclaim",["NA","EU"],{"NA":2002},{"EU":"Punch King","NA":"Punch King"}],
["world-502","Puppy Luv: Spa and Resort","",[],2007,null,"Humagade","Activision",["NA"],{"NA":2007},{"NA":"Puppy Luv: Spa and Resort"}],
["eu-581","Puyo Pop","",[],2001,2002,"Sonic Team","Sega",["JP","NA","EU"],{"JP":2001,"NA":2002,"EU":2002},{"EU":"Puyo Pop","NA":"Puyo Pop","JP":"Puyo Pop"}],
["eu-582","Puyo Pop Fever","",["Puyo Puyo Fever"],2004,2005,"Sonic Team","Sega",["JP","EU"],{"JP":2004,"EU":2005},{"EU":"Puyo Pop Fever","JP":"Puyo Puyo Fever"}],
["world-503","Pyuu to Fuku! Jaguar: Byuu to Deru! Megane-Kun","",[],2004,null,"Intense","Konami",["JP"],{"JP":2004},{"JP":"Pyuu to Fuku! Jaguar: Byuu to Deru! Megane-Kun"}],
["eu-583","Quad Desert Fury","",[],2003,null,"Skyworks Technologies","Majesco",["NA","EU"],{"NA":2003},{"EU":"Quad Desert Fury","NA":"Quad Desert Fury"}],
["eu-584","R-Type III: The Third Lightning","",[],2004,2004,"Raylight Studios","Destination Software",["NA","EU"],{"NA":2004,"EU":2004},{"EU":"R-Type III: The Third Lightning","NA":"R-Type III: The Third Lightning"}],
["eu-585","Racing Fever","",[],2005,2005,"Naps Team","Neko Entertainment",["EU"],{"EU":2005},{"EU":"Racing Fever"}],
["eu-586","Racing Gears Advance","",[],2004,2004,"Orbital Media","Orbital Media",["NA","EU"],{"EU":2004,"NA":2005},{"EU":"Racing Gears Advance","NA":"Racing Gears Advance"}],
["eu-587","Rampage Puzzle Attack","",[],2001,null,"Ninai Games","Midway",["NA","EU"],{"NA":2001},{"EU":"Rampage Puzzle Attack","NA":"Rampage Puzzle Attack"}],
["eu-588","Rapala Pro Fishing","",[],2004,2005,"Torus Games","Activision Value",["NA","EU"],{"NA":2004,"EU":2005},{"EU":"Rapala Pro Fishing","NA":"Rapala Pro Fishing"}],
["eu-589","Ratatouille","",[],2007,null,"Helixe","THQ",["NA","EU"],{"NA":2007},{"EU":"Ratatouille","NA":"Ratatouille"}],
["world-504","Rave Master: Special Attack Force","",["Groove Adventure Rave: Hikari to Yami no Daikessen 2"],2002,null,"KCEJ","Konami",["JP","NA"],{"JP":2002,"NA":2005},{"NA":"Rave Master: Special Attack Force","JP":"Groove Adventure Rave: Hikari to Yami no Daikessen 2"}],
["eu-590","Rayman 3","",[],2003,2003,"Ubisoft","Ubisoft",["NA","EU"],{"EU":2003,"NA":2003},{"EU":"Rayman 3","NA":"Rayman 3"}],
["eu-591","Rayman Advance","",[],2001,2001,"Digital Eclipse","Ubisoft",["NA","EU"],{"NA":2001,"EU":2001},{"EU":"Rayman Advance","NA":"Rayman Advance"}],
["eu-592","Rayman: Hoodlums' Revenge","Rayman: Hoodlum's Revenge",["Rayman: Hoodlum's Revenge","Rayman: La Revanche Des Hoodlums","Rayman: Die Rache Der Hoodlums"],2005,2005,"Backbone Entertainment","Ubisoft",["NA","EU"],{"NA":2005,"EU":2005},{"EU":"Rayman: Hoodlums' Revenge","NA":"Rayman: Hoodlum's Revenge"}],
["eu-593","Rayman Raving Rabbids","",["Rayman Contre Les Lapins Crétins"],2006,2006,"Visual Impact","Ubisoft",["NA","EU","AU"],{"NA":2006,"EU":2006},{"EU":"Rayman Raving Rabbids","NA":"Rayman Raving Rabbids"}],
["eu-594","Freestyle Scooter","Razor Freestyle Scooter",["Razor Freestyle Scooter"],2001,null,"Crave","Crave",["NA","EU"],{"NA":2001},{"EU":"Freestyle Scooter","NA":"Razor Freestyle Scooter"}],
["eu-595","Ready 2 Rumble Boxing: Round 2","",[],2001,null,"Crawfish Interactive","Midway",["NA","EU"],{"NA":2001},{"EU":"Ready 2 Rumble Boxing: Round 2","NA":"Ready 2 Rumble Boxing: Round 2"}],
["eu-596","Rebelstar: Tactical Command","",[],2005,2006,"Codo Technologies","Namco",["NA","EU","AU"],{"NA":2005,"EU":2006},{"EU":"Rebelstar: Tactical Command","NA":"Rebelstar: Tactical Command"}],
["eu-597","Rec Room Challenge: Darts / Roll-a-Ball / Shuffle Bowl","",[],2005,null,"Skyworks Technologies","Majesco",["NA","EU"],{"NA":2005},{"EU":"Rec Room Challenge: Darts / Roll-a-Ball / Shuffle Bowl","NA":"Rec Room Challenge: Darts / Roll-a-Ball / Shuffle Bowl"}],
["world-505","Recca no Honō: Flame of Recca","",[],2001,null,"","Konami",["JP"],{"JP":2001},{"JP":"Recca no Honō: Flame of Recca"}],
["eu-598","Reign of Fire","",[],2002,null,"Crawfish Interactive","BAM! Entertainment",["NA","EU"],{"NA":2002},{"EU":"Reign of Fire","NA":"Reign of Fire"}],
["world-506","Relaxuma na Mainichi","",[],2005,null,"","Imagineer",["JP"],{"JP":2005},{"JP":"Relaxuma na Mainichi"}],
["world-507","Rescue Heroes: Billy Blazes","",[],2003,null,"WayForward","Vivendi Universal Games",["NA"],{"NA":2003},{"NA":"Rescue Heroes: Billy Blazes"}],
["eu-599","The Revenge of Shinobi","",[],2002,2003,"3d6 Games","THQ",["NA","EU"],{"NA":2002,"EU":2003},{"EU":"The Revenge of Shinobi","NA":"The Revenge of Shinobi"}],
["eu-600","The Revenge of the Smurfs","",["La Revanche des Schtroumpfs / De Wraak van de Smurfen","Die Schlümpfe schlagen zurück","Las Vengaza de los Pitufos","La Rivincita dei Puffi"],2002,2002,"Bit Managers","Infogrames",["EU"],{"EU":2002},{"EU":"The Revenge of the Smurfs"}],
["world-508","Rhythm Tengoku","",[],2006,null,"Nintendo SPD","Nintendo",["JP"],{"JP":2006},{"JP":"Rhythm Tengoku"}],
["eu-601","The Ripping Friends: The World's Most Manly Men!","",[],2002,null,"Creations","THQ",["NA","EU"],{"NA":2002},{"EU":"The Ripping Friends: The World's Most Manly Men!","NA":"The Ripping Friends: The World's Most Manly Men!"}],
["world-509","Risk / Battleship / Clue","",[],2005,null,"Gravity-I","DSI Games",["NA"],{"NA":2005},{"NA":"Risk / Battleship / Clue"}],
["world-510","River City Ransom EX","",["Downtown Nekketsu Monogatari EX"],2004,null,"Million Co., Ltd.","Atlus",["JP","NA"],{"JP":2004,"NA":2004},{"NA":"River City Ransom EX","JP":"Downtown Nekketsu Monogatari EX"}],
["world-511","Riviera: The Promised Land","",["Riviera: Yakusoku no Chi Riviera"],2004,null,"Sting","Atlus",["JP","NA"],{"JP":2004,"NA":2005},{"NA":"Riviera: The Promised Land","JP":"Riviera: Yakusoku no Chi Riviera"}],
["eu-602","Road Rash: Jailbreak","",[],2003,null,"Magic Pockets","Electronic Arts",["NA","EU"],{"NA":2003},{"EU":"Road Rash: Jailbreak","NA":"Road Rash: Jailbreak"}],
["eu-603","Gadget Racers","Road Trip: Shifting Gears",["Road Trip: Shifting Gears","Choro Q Advance 2"],2002,2003,"Electronics Application","Conspiracy Entertainment",["JP","NA","EU"],{"JP":2002,"EU":2003,"NA":2004},{"EU":"Gadget Racers","NA":"Road Trip: Shifting Gears","JP":"Choro Q Advance 2"}],
["world-512","Robopon 2: Cross Version","",["Robot Ponkottsu 2: Cross Version"],2001,null,"RED Entertainment","Atlus",["JP","NA"],{"JP":2001,"NA":2002},{"NA":"Robopon 2: Cross Version","JP":"Robot Ponkottsu 2: Cross Version"}],
["world-513","Robopon 2: Ring Version","",["Robot Ponkottsu 2: Ring Version"],2001,null,"RED Entertainment","Atlus",["JP","NA"],{"JP":2001,"NA":2002},{"NA":"Robopon 2: Ring Version","JP":"Robot Ponkottsu 2: Ring Version"}],
["eu-604","Robot Wars: Advanced Destruction","",[],2001,2001,"Crawfish Interactive","BBC Multimedia, Vivendi Universal Games",["NA","EU"],{"EU":2001,"NA":2002},{"EU":"Robot Wars: Advanced Destruction","NA":"Robot Wars: Advanced Destruction"}],
["eu-605","Robot Wars: Extreme Destruction","",[],2002,2002,"Gamezlab","BBC Multimedia",["EU"],{"EU":2002},{"EU":"Robot Wars: Extreme Destruction"}],
["eu-606","Robotech: The Macross Saga","",[],2002,null,"Lucky Chicken","TDK Mediactive",["NA","EU"],{"NA":2002},{"EU":"Robotech: The Macross Saga","NA":"Robotech: The Macross Saga"}],
["eu-607","Robots","",[],2005,null,"Amaze Entertainment","Vivendi Universal Games",["JP","NA","EU"],{"NA":2005},{"EU":"Robots","NA":"Robots","JP":"Robots"}],
["eu-608","Rock 'Em Sock 'Em Robots","",[],2006,2006,"Full Fat","DSI Games",["NA","EU"],{"NA":2006,"EU":2006},{"EU":"Rock 'Em Sock 'Em Robots","NA":"Rock 'Em Sock 'Em Robots"}],
["eu-609","Rock n' Roll Racing","",[],2003,2003,"Mass Media","Blizzard Entertainment",["NA","EU"],{"NA":2003,"EU":2003},{"EU":"Rock n' Roll Racing","NA":"Rock n' Roll Racing"}],
["eu-610","Rocket Power: Beach Bandits","",[],2002,null,"Helixe","THQ",["NA","EU"],{"NA":2002},{"EU":"Rocket Power: Beach Bandits","NA":"Rocket Power: Beach Bandits"}],
["eu-611","Rocket Power: Dream Scheme","",["Rocket Power: Le Cauchemar d'Otto"],2001,null,"Helixe","THQ",["NA","EU"],{"NA":2001},{"EU":"Rocket Power: Dream Scheme","NA":"Rocket Power: Dream Scheme"}],
["world-514","Rocket Power: Zero Gravity Zone","",[],2003,null,"Altron","THQ",["NA"],{"NA":2003},{"NA":"Rocket Power: Zero Gravity Zone"}],
["world-515","Rockman EXE 4.5: Real Operation","",[],2004,null,"Capcom","Capcom",["JP"],{"JP":2004},{"JP":"Rockman EXE 4.5: Real Operation"}],
["eu-612","Rocky","",[],2002,2005,"Virtucraft","Ubisoft",["NA","EU"],{"NA":2002,"EU":2005},{"EU":"Rocky","NA":"Rocky"}],
["world-516","RPG Tsukuru Advance","",[],2003,null,"Enterbrain","Enterbrain",["JP"],{"JP":2003},{"JP":"RPG Tsukuru Advance"}],
["eu-613","Rugrats Go Wild","",["Les Razmoket Rencontrent les Delajungle"],2003,null,"Magellan Interactive","THQ",["NA","EU"],{"NA":2003},{"EU":"Rugrats Go Wild","NA":"Rugrats Go Wild"}],
["eu-614","Rugrats: Castle Capers","",["Les Razmoket: Voler n'est pas Jouer","Rugrats: Travesuras en el Castillo"],2001,null,"Software Creations","THQ",["NA","EU"],{"NA":2001},{"EU":"Rugrats: Castle Capers","NA":"Rugrats: Castle Capers"}],
["eu-615","Rugrats: I Gotta Go Party","",["Les Razmoket: A Moi la Fiesta"],2002,null,"Eurocom","THQ",["NA","EU"],{"NA":2002},{"EU":"Rugrats: I Gotta Go Party","NA":"Rugrats: I Gotta Go Party"}],
["eu-616","Sabre Wulf","",[],2004,null,"Rare","THQ",["NA","EU"],{"NA":2004},{"EU":"Sabre Wulf","NA":"Sabre Wulf"}],
["eu-617","Sabrina The Teenage Witch: Potion Commotion","",[],2002,null,"Ubisoft","Ubisoft",["NA","EU"],{"NA":2002},{"EU":"Sabrina The Teenage Witch: Potion Commotion","NA":"Sabrina The Teenage Witch: Potion Commotion"}],
["world-517","Saibara Rieko no Dendou Mahjong","",[],2001,null,"Warashi","Media Rings",["JP"],{"JP":2001},{"JP":"Saibara Rieko no Dendou Mahjong"}],
["world-518","Sakura Momoko no Ukiuki Carnival","",[],2002,null,"Indies Zero","Nintendo",["JP"],{"JP":2002},{"JP":"Sakura Momoko no Ukiuki Carnival"}],
["eu-618","Salt Lake 2002","",[],2002,null,"DC Studios","Ubisoft",["NA","EU"],{"NA":2002},{"EU":"Salt Lake 2002","NA":"Salt Lake 2002"}],
["world-519","Samurai Deeper Kyo","",[],2002,null,"Marvelous Entertainment","Bold Games",["JP","NA"],{"JP":2002,"NA":2008},{"NA":"Samurai Deeper Kyo","JP":"Samurai Deeper Kyo"}],
["world-520","Samurai Evolution: Oukoku Geist","",[],2002,null,"TeaSet","Enix",["JP"],{"JP":2002},{"JP":"Samurai Evolution: Oukoku Geist"}],
["eu-619","Samurai Jack: The Amulet of Time","",[],2003,null,"Virtucraft","BAM! Entertainment",["NA","EU"],{"NA":2003},{"EU":"Samurai Jack: The Amulet of Time","NA":"Samurai Jack: The Amulet of Time"}],
["world-521","San Goku Shi (Romance of the Three Kingdoms)","",[],2005,null,"Koei","Koei",["JP"],{"JP":2005},{"JP":"San Goku Shi (Romance of the Three Kingdoms)"}],
["world-522","San Goku Shi: Eiketsuden","",[],2005,null,"Koei","Koei",["JP"],{"JP":2005},{"JP":"San Goku Shi: Eiketsuden"}],
["world-523","San Goku Shi: Koumeiden","",[],2005,null,"Koei","Koei",["JP"],{"JP":2005},{"JP":"San Goku Shi: Koumeiden"}],
["world-524","Sanrio Puro Land All-Characters","",[],2003,null,"","Tomy Corporation",["JP"],{"JP":2003},{"JP":"Sanrio Puro Land All-Characters"}],
["world-525","Sansara Naga 1x2","",[],2001,null,"Groove Box Japan","Victor Interactive Software",["JP"],{"JP":2001},{"JP":"Sansara Naga 1x2"}],
["eu-620","Santa Claus Jr. Advance","",["Père Noël Advance"],2002,2002,"Neon Studios","JoWooD Productions",["EU"],{"EU":2002},{"EU":"Santa Claus Jr. Advance"}],
["eu-621","Santa Claus Saves the Earth","",[],2002,2002,"Ivolgamus","Telegames",["EU"],{"EU":2002},{"EU":"Santa Claus Saves the Earth"}],
["world-526","The Santa Clause 3: The Escape Clause","",[],2006,null,"1st Playable Productions","Buena Vista Games",["NA"],{"NA":2006},{"NA":"The Santa Clause 3: The Escape Clause"}],
["world-527","Scan Hunter","",[],2002,null,"","Pacific Century Cyber Works",["JP"],{"JP":2002},{"JP":"Scan Hunter"}],
["eu-622","Scooby-Doo!","",[],2002,null,"Helixe","THQ",["NA","EU"],{"NA":2002},{"EU":"Scooby-Doo!","NA":"Scooby-Doo!"}],
["eu-623","Scooby-Doo 2: Monsters Unleashed","",["Scooby-Doo 2: Les Monstres se Dechainent","Scooby-Doo 2: Die Monster Sind Los"],2004,null,"Altron","THQ",["NA","EU"],{"NA":2004},{"EU":"Scooby-Doo 2: Monsters Unleashed","NA":"Scooby-Doo 2: Monsters Unleashed"}],
["eu-624","Scooby-Doo and the Cyber Chase","",["Scooby-Doo et la Cybertraque","Scooby-Doo und die Cyber-Jagd"],2001,null,"Software Creations","THQ",["NA","EU"],{"NA":2001},{"EU":"Scooby-Doo and the Cyber Chase","NA":"Scooby-Doo and the Cyber Chase"}],
["eu-625","Scooby-Doo! Mystery Mayhem","",["Scooby-Doo! Le Livre des Ténèbres","Scooby-Doo! Fluch der Folianten"],2003,null,"Artificial Mind and Movement","THQ",["NA","EU"],{"NA":2003},{"EU":"Scooby-Doo! Mystery Mayhem","NA":"Scooby-Doo! Mystery Mayhem"}],
["eu-626","Scooby-Doo! Unmasked","",["Scooby-Doo! Démasqué"],2005,null,"Artificial Mind and Movement","THQ",["NA","EU"],{"NA":2005},{"EU":"Scooby-Doo! Unmasked","NA":"Scooby-Doo! Unmasked"}],
["eu-627","The Scorpion King: Sword of Osiris","",[],2002,null,"WayForward","Universal Interactive",["NA","EU"],{"NA":2002},{"EU":"The Scorpion King: Sword of Osiris","NA":"The Scorpion King: Sword of Osiris"}],
["eu-628","Scrabble","",[],2002,2002,"Runecraft","Ubisoft",["EU"],{"EU":2002},{"EU":"Scrabble"}],
["eu-629","Scrabble Scramble","Scrabble Blast!",["Scrabble Blast!"],2005,null,"Visual Impact","Destination Software",["NA","EU"],{"NA":2005},{"EU":"Scrabble Scramble","NA":"Scrabble Blast!"}],
["eu-630","Scurge: Hive","",[],2006,null,"Orbital Media","SouthPeak Games",["NA","EU"],{"NA":2006},{"EU":"Scurge: Hive","NA":"Scurge: Hive"}],
["world-528","SD Gundam G Generation Advance","",[],2003,null,"Vanguard","Bandai",["JP"],{"JP":2003},{"JP":"SD Gundam G Generation Advance"}],
["world-529","SD Gundam Force","",[],2004,null,"Tom Create","Bandai",["JP","NA"],{"NA":2004},{"NA":"SD Gundam Force","JP":"SD Gundam Force"}],
["world-530","Sea Trader: Rise of Taipan","",[],2002,null,"Jaleco Entertainment","Jaleco Entertainment",["NA"],{"NA":2002},{"NA":"Sea Trader: Rise of Taipan"}],
["eu-631","Barbie Software - Secret Agent Barbie","Secret Agent Barbie: Royal Jewels Mission",["Secret Agent Barbie: Royal Jewels Mission"],2002,2002,"Digital Illusions","Vivendi Universal Games",["NA","EU"],{"NA":2002,"EU":2002},{"EU":"Barbie Software - Secret Agent Barbie","NA":"Secret Agent Barbie: Royal Jewels Mission"}],
["eu-632","Sega Arcade Gallery","",[],2003,2003,"Sega","THQ",["NA","EU"],{"NA":2003,"EU":2003},{"EU":"Sega Arcade Gallery","NA":"Sega Arcade Gallery"}],
["eu-633","Sega Rally Championship","",[],2002,2003,"Dice","Sega",["JP","NA","EU"],{"JP":2002,"NA":2003,"EU":2003},{"EU":"Sega Rally Championship","NA":"Sega Rally Championship","JP":"Sega Rally Championship"}],
["eu-634","Sega Smash Pack","",[],2002,2003,"CodeFire","THQ",["NA","EU"],{"NA":2002,"EU":2003},{"EU":"Sega Smash Pack","NA":"Sega Smash Pack"}],
["world-531","Sengoku Kakumei Gaiden","",[],2003,null,"KCE Studios","Konami",["JP"],{"JP":2003},{"JP":"Sengoku Kakumei Gaiden"}],
["world-532","Sennen Kazoku","",[],2005,null,"Indies Zero","Nintendo",["JP"],{"JP":2005},{"JP":"Sennen Kazoku"}],
["world-533","Sentouin: Yamada Hajime","",[],2004,null,"Rokumendo","Kids Station",["JP"],{"JP":2004},{"JP":"Sentouin: Yamada Hajime"}],
["eu-635","Serious Sam Advance","",[],2004,null,"Climax","Global Star Software",["NA","EU"],{"NA":2004},{"EU":"Serious Sam Advance","NA":"Serious Sam Advance"}],
["world-534","Shaman King Chou Senjiryakketsu 2","",[],2002,null,"Studio Saizensen","Konami",["JP"],{"JP":2002},{"JP":"Shaman King Chou Senjiryakketsu 2"}],
["world-535","Shaman King Chou Senjiryakketsu 3","",[],2002,null,"Studio Saizensen","Konami",["JP"],{"JP":2002},{"JP":"Shaman King Chou Senjiryakketsu 3"}],
["world-536","Shaman King: Legacy of the Spirits, Soaring Hawk","",[],2005,null,"Konami","Konami",["NA"],{"NA":2005},{"NA":"Shaman King: Legacy of the Spirits, Soaring Hawk"}],
["world-537","Shaman King: Legacy of the Spirits, Sprinting Wolf","",[],2005,null,"Konami","Konami",["NA"],{"NA":2005},{"NA":"Shaman King: Legacy of the Spirits, Sprinting Wolf"}],
["eu-636","Shaman King: Master of Spirits","",[],2004,2005,"Konami","Konami",["NA","EU"],{"NA":2004,"EU":2005},{"EU":"Shaman King: Master of Spirits","NA":"Shaman King: Master of Spirits"}],
["eu-637","Shaman King: Master of Spirits 2","",[],2005,2006,"Konami","Konami",["NA","EU"],{"NA":2005,"EU":2006},{"EU":"Shaman King: Master of Spirits 2","NA":"Shaman King: Master of Spirits 2"}],
["eu-638","Shamu's Deep Sea Adventures","",[],2005,null,"Humagade","Activision",["NA","EU","AU"],{"NA":2005},{"EU":"Shamu's Deep Sea Adventures","NA":"Shamu's Deep Sea Adventures"}],
["world-538","Shanghai Advance","",[],2001,null,"SunSoft","SunSoft",["JP"],{"JP":2001},{"JP":"Shanghai Advance"}],
["eu-639","Shark Tale","",["Gang De Requins","Große Haie-Kleine Fische","El Espantatiburones"],2004,2004,"Vicarious Visions","Activision",["JP","NA","EU"],{"NA":2004,"EU":2004},{"EU":"Shark Tale","NA":"Shark Tale","JP":"Shark Tale"}],
["eu-640","Shaun Palmer's Pro Snowboarder","",[],2001,null,"Natsume Co., Ltd.","Activision",["NA","EU"],{"NA":2001},{"EU":"Shaun Palmer's Pro Snowboarder","NA":"Shaun Palmer's Pro Snowboarder"}],
["eu-641","Sheep","",["Hitsuji no Kimochi"],2002,2002,"Capcom","Empire Interactive",["JP","EU"],{"EU":2002},{"EU":"Sheep","JP":"Hitsuji no Kimochi"}],
["world-539","Shikakui Atama o Maru Kusuru Advance: Kanji Keisanhen","",[],2004,null,"","Rocket Company",["JP"],{"JP":2004},{"JP":"Shikakui Atama o Maru Kusuru Advance: Kanji Keisanhen"}],
["world-540","Shikakui Atama o Maru Kusuru Advance: Kokugo Sansuu Shakai Rikahen","",[],2004,null,"","Rocket Company",["JP"],{"JP":2004},{"JP":"Shikakui Atama o Maru Kusuru Advance: Kokugo Sansuu Shakai Rikahen"}],
["world-541","Shimura Ken no Bakatono-sama: Bakushou Tenka Touitsu Game","",[],2002,null,"Kamui","TDK Core",["JP"],{"JP":2002},{"JP":"Shimura Ken no Bakatono-sama: Bakushou Tenka Touitsu Game"}],
["world-542","Shin Bokura no Taiyō: Gyakushū no Sabata (Boktai 3: Sabata's Counterattack)","",[],2005,null,"Hideo Kojima Production","Konami",["JP"],{"JP":2005},{"JP":"Shin Bokura no Taiyō: Gyakushū no Sabata (Boktai 3: Sabata's Counterattack)"}],
["world-543","Shin Kisekae Monogatari","",[],2003,null,"","Marvelous Entertainment",["JP"],{"JP":2003},{"JP":"Shin Kisekae Monogatari"}],
["world-544","Shin Megami Tensei","",[],2003,null,"","Atlus",["JP"],{"JP":2003},{"JP":"Shin Megami Tensei"}],
["world-545","Shin Megami Tensei II","",[],2003,null,"","Atlus",["JP"],{"JP":2003},{"JP":"Shin Megami Tensei II"}],
["world-546","Shin Megami Tensei: Devil Children - Messiah Riser","",[],2004,null,"Rocket Company","Atlus",["JP"],{"JP":2004},{"JP":"Shin Megami Tensei: Devil Children - Messiah Riser"}],
["world-547","Shin Megami Tensei: Devil Children - Puzzle de Call!","",[],2003,null,"","Atlus",["JP"],{"JP":2003},{"JP":"Shin Megami Tensei: Devil Children - Puzzle de Call!"}],
["world-548","Shin Megami Tensei: Devil Children 2 - Honoo no Sho","",[],2003,null,"","Atlus",["JP"],{"JP":2003},{"JP":"Shin Megami Tensei: Devil Children 2 - Honoo no Sho"}],
["world-549","Shin Megami Tensei: Devil Children 2 - Koori no Sho","",[],2003,null,"","Atlus",["JP"],{"JP":2003},{"JP":"Shin Megami Tensei: Devil Children 2 - Koori no Sho"}],
["world-550","Shin Nippon Pro Wrestling: Toukon Retsuden Advance","",[],2002,null,"","Tomy Corporation",["JP"],{"JP":2002},{"JP":"Shin Nippon Pro Wrestling: Toukon Retsuden Advance"}],
["world-551","Shingata Medarot: Kabuto Version","",[],2004,null,"Natsume Co., Ltd.","Imagineer",["JP"],{"JP":2004},{"JP":"Shingata Medarot: Kabuto Version"}],
["world-552","Shingata Medarot: Kuwagata Version","",[],2004,null,"Natsume Co., Ltd.","Imagineer",["JP"],{"JP":2004},{"JP":"Shingata Medarot: Kuwagata Version"}],
["eu-642","Shining Force: Resurrection of the Dark Dragon","",["Shining Force: Kuroki Ryuu no Fukkatsu"],2004,2004,"Amusement Vision","Atlus",["JP","NA","EU"],{"EU":2004,"NA":2004,"JP":2004},{"EU":"Shining Force: Resurrection of the Dark Dragon","NA":"Shining Force: Resurrection of the Dark Dragon","JP":"Shining Force: Kuroki Ryuu no Fukkatsu"}],
["eu-643","Shining Soul","",[],2002,2003,"Nex Entertainment","Atlus",["JP","NA","EU"],{"JP":2002,"EU":2003,"NA":2003},{"EU":"Shining Soul","NA":"Shining Soul","JP":"Shining Soul"}],
["eu-644","Shining Soul II","",[],2003,2004,"Nex Entertainment","Atlus",["JP","NA","EU"],{"JP":2003,"EU":2004,"NA":2004},{"EU":"Shining Soul II","NA":"Shining Soul II","JP":"Shining Soul II"}],
["world-553","Shiren Monsters: Netsal","",[],2004,null,"","ChunSoft",["JP"],{"JP":2004},{"JP":"Shiren Monsters: Netsal"}],
["world-554","Shonen Jump's One Piece","",[],2005,null,"Dimps","Bandai",["NA"],{"NA":2005},{"NA":"Shonen Jump's One Piece"}],
["world-555","Shoubushi Densetsu Tetsuya: Yomigaeru Densetsu (Gambler Densetsu Tetsuya: Yomigaeru Densetsu)","",[],2002,null,"","Athena",["JP"],{"JP":2002},{"JP":"Shoubushi Densetsu Tetsuya: Yomigaeru Densetsu (Gambler Densetsu Tetsuya: Yomigaeru Densetsu)"}],
["eu-645","Shrek: Hassle at the Castle","",[],2002,null,"TOSE","TDK Mediactive",["NA","EU"],{"NA":2002},{"EU":"Shrek: Hassle at the Castle","NA":"Shrek: Hassle at the Castle"}],
["eu-646","Shrek: Reekin' Havoc","",[],2003,null,"TOSE","TDK Mediactive",["NA","EU"],{"NA":2003},{"EU":"Shrek: Reekin' Havoc","NA":"Shrek: Reekin' Havoc"}],
["eu-647","Shrek Smash n' Crash Racing","",[],2006,2007,"Torus Games","Activision",["NA","EU","AU"],{"NA":2006,"EU":2007,"AU":2007},{"EU":"Shrek Smash n' Crash Racing","NA":"Shrek Smash n' Crash Racing"}],
["eu-648","Shrek SuperSlam","",[],2005,null,"Shaba Games","Activision",["NA","EU"],{"NA":2005},{"EU":"Shrek SuperSlam","NA":"Shrek SuperSlam"}],
["eu-649","Shrek Swamp Kart Speedway","",[],2002,null,"Prolific","TDK Mediactive",["NA","EU"],{"NA":2002},{"EU":"Shrek Swamp Kart Speedway","NA":"Shrek Swamp Kart Speedway"}],
["eu-650","Shrek 2","",[],2004,null,"Vicarious Visions","Activision",["NA","EU"],{"NA":2004},{"EU":"Shrek 2","NA":"Shrek 2"}],
["eu-651","Shrek 2: Beg for Mercy!","",["Shrek 2: La Charge Zéroïque","Shrek 2: Flehe um Gnade!","Shrek 2: Suplicad Piedad","Shrek 2: Gatto all'Attacco!"],2004,null,"Vicarious Visions","Activision",["NA","EU"],{},{"EU":"Shrek 2: Beg for Mercy!","NA":"Shrek 2: Beg for Mercy!"}],
["eu-652","Shrek the Third","",["Shrek Le Troisieme","Shrek der Dritte","Shrek Tercero","Shrek Terzo","Shrek de Derde"],2007,null,"Vicarious Visions","Activision",["NA","EU","AU"],{"NA":2007},{"EU":"Shrek the Third","NA":"Shrek the Third"}],
["eu-653","Sigma Star Saga","",[],2005,2006,"WayForward","Namco",["NA","EU"],{"NA":2005,"EU":2006},{"EU":"Sigma Star Saga","NA":"Sigma Star Saga"}],
["eu-654","Silent Scope","",[],2002,null,"Konami","Konami",["JP","NA","EU"],{"NA":2002},{"EU":"Silent Scope","NA":"Silent Scope","JP":"Silent Scope"}],
["world-556","Silk to Cotton","",[],2002,null,"Kiki Co., Ltd.","Mig Entertainment",["JP"],{"JP":2002},{"JP":"Silk to Cotton"}],
["eu-655","SimCity 2000","",[],2003,null,"Full Fat","Destination Software",["NA","EU"],{"NA":2003},{"EU":"SimCity 2000","NA":"SimCity 2000"}],
["world-557","Simple 2960 Tomodachi Series Vol. 1: The Table Game Collection","",[],2003,null,"Access","D3 Publisher",["JP"],{"JP":2003},{"JP":"Simple 2960 Tomodachi Series Vol. 1: The Table Game Collection"}],
["world-558","Simple 2960 Tomodachi Series Vol. 2: The Block Kuzushi","",[],2003,null,"Access","D3 Publisher",["JP"],{"JP":2003},{"JP":"Simple 2960 Tomodachi Series Vol. 2: The Block Kuzushi"}],
["world-559","Simple 2960 Tomodachi Series Vol. 3: The Itsudemo Puzzle","",[],2003,null,"BeeWorks","D3 Publisher",["JP"],{"JP":2003},{"JP":"Simple 2960 Tomodachi Series Vol. 3: The Itsudemo Puzzle"}],
["world-560","Simple 2960 Tomodachi Series Vol. 4: The Trump","",[],2003,null,"Access","D3 Publisher",["JP"],{"JP":2003},{"JP":"Simple 2960 Tomodachi Series Vol. 4: The Trump"}],
["eu-656","The Simpsons: Road Rage","",[],2003,2003,"Altron","THQ",["NA","EU"],{"EU":2003,"NA":2003},{"EU":"The Simpsons: Road Rage","NA":"The Simpsons: Road Rage"}],
["eu-657","The Sims 2","",["Le Sims 2","Die Sims 2","Los Sims 2","De Sims 2"],2005,null,"Maxis","Electronic Arts",["NA","EU"],{"NA":2005},{"EU":"The Sims 2","NA":"The Sims 2"}],
["eu-658","The Sims Bustin' Out","",["Les Sims: Permis de Sortir","Die Sims: Brechen Aus","Los Sims: Toman la Calle","The Sims: Fuori Tutti!","The Sims: Erop Uit!"],2003,null,"Maxis","Electronic Arts",["JP","NA","EU","AU"],{"NA":2003},{"EU":"The Sims Bustin' Out","NA":"The Sims Bustin' Out"}],
["eu-659","The Sims 2: Pets","",["Les Sims 2: Animaux & Cie","Die Sims 2: Haustiere","Los Sims 2: Mascotas","De Sims 2: Huisdieren"],2006,null,"Maxis","Electronic Arts",["NA","EU","AU"],{"NA":2006},{"EU":"The Sims 2: Pets","NA":"The Sims 2: Pets"}],
["world-561","Sister Princess: Re Pure","",[],2003,null,"","Marvelous Entertainment",["JP"],{"JP":2003},{"JP":"Sister Princess: Re Pure"}],
["eu-660","Sitting Ducks","",["Croque Canards"],2004,null,"LSP","Hip Games",["NA","EU"],{"NA":2004},{"EU":"Sitting Ducks","NA":"Sitting Ducks"}],
["eu-661","Sky Dancers","",[],2005,null,"David A. Palmer Productions","Crave",["NA","EU"],{},{"EU":"Sky Dancers","NA":"Sky Dancers"}],
["world-562","Slime MoriMori Dragon Quest: Shougeki No Shippo Dan","",[],2003,null,"TOSE","Square Enix",["JP"],{"JP":2003},{"JP":"Slime MoriMori Dragon Quest: Shougeki No Shippo Dan"}],
["world-563","Slot! Pro Advance: Takarabune & Ooedo Sakura Fubuki 2","",[],2001,null,"Nippon Telenet","Nippon Telenet",["JP"],{"JP":2001},{"JP":"Slot! Pro Advance: Takarabune & Ooedo Sakura Fubuki 2"}],
["world-564","Slot! Pro 2 Advance: Go Go Juggler & New Tairyou","",[],2002,null,"","Nippon Telenet",["JP"],{"JP":2002},{"JP":"Slot! Pro 2 Advance: Go Go Juggler & New Tairyou"}],
["eu-662","Smashing Drive","",[],2004,null,"Raylight Studios","DSI Games",["NA","EU"],{"NA":2004},{"EU":"Smashing Drive","NA":"Smashing Drive"}],
["eu-663","Smuggler's Run","",[],2002,null,"Rebellion","Destination Software",["NA","EU"],{"NA":2002},{"EU":"Smuggler's Run","NA":"Smuggler's Run"}],
["world-565","Snap Kids","",[],2002,null,"","Square Enix",["JP"],{"JP":2002},{"JP":"Snap Kids"}],
["eu-664","Snood","",[],2001,null,"Rebellion Developments","Destination Software",["NA","EU"],{"NA":2001},{"EU":"Snood","NA":"Snood"}],
["eu-665","Snood 2: On Vacation","",[],2005,null,"Rebellion Developments","Destination Software",["NA","EU"],{"NA":2005},{"EU":"Snood 2: On Vacation","NA":"Snood 2: On Vacation"}],
["eu-666","Soccer Kid","",[],2002,null,"Krisalis Software Ltd.","Telegames",["NA","EU"],{"NA":2002},{"EU":"Soccer Kid","NA":"Soccer Kid"}],
["eu-667","Sonic Advance","",[],2001,2002,"Sonic Team","Sega / THQ",["JP","NA","EU"],{"JP":2001,"NA":2002,"EU":2002},{"EU":"Sonic Advance","NA":"Sonic Advance","JP":"Sonic Advance"}],
["eu-668","Sonic Advance 2","",[],2002,2003,"Sonic Team / Dimps","Sega / THQ",["JP","NA","EU"],{"JP":2002,"NA":2003,"EU":2003},{"EU":"Sonic Advance 2","NA":"Sonic Advance 2","JP":"Sonic Advance 2"}],
["eu-669","Sonic Advance 3","",[],2004,2004,"Sonic Team / Dimps","Sega / THQ",["JP","NA","EU","AU"],{"NA":2004,"JP":2004,"EU":2004},{"EU":"Sonic Advance 3","NA":"Sonic Advance 3","JP":"Sonic Advance 3"}],
["eu-670","Sonic Battle","",[],2003,2004,"Sonic Team","Sega / THQ",["JP","NA","EU"],{"JP":2003,"NA":2004,"EU":2004},{"EU":"Sonic Battle","NA":"Sonic Battle","JP":"Sonic Battle"}],
["eu-671","Sonic Pinball Party","",[],2003,2003,"Sonic Team","Sega / THQ",["JP","NA","EU"],{"NA":2003,"JP":2003,"EU":2003},{"EU":"Sonic Pinball Party","NA":"Sonic Pinball Party","JP":"Sonic Pinball Party"}],
["world-566","Sonic the Hedgehog Genesis","",[],2006,null,"Sonic Team","Sega",["NA"],{"NA":2006},{"NA":"Sonic the Hedgehog Genesis"}],
["eu-672","Space Channel 5: Ulala's Cosmic Attack","",[],2003,2003,"Art","THQ",["NA","EU"],{"NA":2003,"EU":2003},{"EU":"Space Channel 5: Ulala's Cosmic Attack","NA":"Space Channel 5: Ulala's Cosmic Attack"}],
["world-567","Space Hexcite: Maetel Legend EX","",[],2001,null,"Jorudan","Jorudan",["JP"],{"JP":2001},{"JP":"Space Hexcite: Maetel Legend EX"}],
["eu-673","Space Invaders","",["Space Invaders EX"],2002,2002,"Torus Games","Activision",["JP","NA","EU"],{"NA":2002,"EU":2002,"JP":2002},{"EU":"Space Invaders","NA":"Space Invaders","JP":"Space Invaders EX"}],
["eu-674","Speedball 2","",[],2002,2002,"Crawfish Interactive","Wanadoo",["EU"],{"EU":2002},{"EU":"Speedball 2"}],
["eu-675","Spider‑Man: Battle for New York","",["Spider-Man: Bataille pour New York"],2006,null,"Torus Games","Activision",["NA","EU"],{"NA":2006},{"EU":"Spider‑Man: Battle for New York","NA":"Spider‑Man: Battle for New York"}],
["eu-676","Spider‑Man: Mysterio's Menace","",["Spider-Man: Mysterio no Kyoui"],2001,2001,"Vicarious Visions","Activision",["JP","NA","EU"],{"NA":2001,"EU":2001},{"EU":"Spider‑Man: Mysterio's Menace","NA":"Spider‑Man: Mysterio's Menace","JP":"Spider-Man: Mysterio no Kyoui"}],
["eu-677","Spider-Man: The Movie","",[],2002,null,"Digital Eclipse","Activision",["NA","EU"],{"NA":2002},{"EU":"Spider-Man: The Movie","NA":"Spider-Man: The Movie"}],
["eu-678","Spider-Man 2","",[],2004,null,"Digital Eclipse","Activision",["NA","EU","AU"],{"NA":2004},{"EU":"Spider-Man 2","NA":"Spider-Man 2"}],
["eu-679","Spider-Man 3","",[],2007,null,"Vicarious Visions","Activision",["NA","EU"],{"NA":2007},{"EU":"Spider-Man 3","NA":"Spider-Man 3"}],
["eu-680","Spirit: Stallion of the Cimarron - Search For Homeland","",["Spirit: L'Etalon des Plaines - A la Recherche de la Terre Natale","Spirit: Der Wilde Mustang - Auf der Suche nach Homeland"],2002,null,"Hyperspace Cowgirls","THQ",["NA","EU"],{"NA":2002},{"EU":"Spirit: Stallion of the Cimarron - Search For Homeland","NA":"Spirit: Stallion of the Cimarron - Search For Homeland"}],
["eu-681","Castleween","Spirits & Spells",["Spirits & Spells","Mahou no Pumpkin"],2003,null,"Magic Pockets","DreamCatcher Interactive",["JP","NA","EU"],{"NA":2003},{"EU":"Castleween","NA":"Spirits & Spells","JP":"Mahou no Pumpkin"}],
["eu-682","SpongeBob SquarePants: Battle for Bikini Bottom","",["Bob l'éponge: Bataille Pour Bikini Bottom"],2003,null,"Vicarious Visions","THQ",["NA","EU"],{"NA":2003},{"EU":"SpongeBob SquarePants: Battle for Bikini Bottom","NA":"SpongeBob SquarePants: Battle for Bikini Bottom"}],
["eu-683","SpongeBob SquarePants: Creature from the Krusty Krab","",["Bob l'éponge: La Creature du Crabe Croustillant","SpongeBob Schwammkopf: Die Kreatur aus der Krossen Krabbe","Bob Esponja: La Criatura del Krustáceo Krujiente"],2006,null,"WayForward","THQ",["NA","EU","AU"],{"NA":2006},{"EU":"SpongeBob SquarePants: Creature from the Krusty Krab","NA":"SpongeBob SquarePants: Creature from the Krusty Krab"}],
["eu-684","SpongeBob SquarePants: Lights, Camera, Pants!","",["Bob l'éponge: Silence On Tourne!","SpongeBob Schwammkopf: Film Ab!","Bob Esponja: ¡Luces, Cámara, Esponja!"],2005,null,"WayForward","THQ",["NA","EU"],{"NA":2005},{"EU":"SpongeBob SquarePants: Lights, Camera, Pants!","NA":"SpongeBob SquarePants: Lights, Camera, Pants!"}],
["eu-685","SpongeBob SquarePants: Revenge of the Flying Dutchman","",[],2002,null,"Vicarious Visions","THQ",["NA","EU"],{"NA":2002},{"EU":"SpongeBob SquarePants: Revenge of the Flying Dutchman","NA":"SpongeBob SquarePants: Revenge of the Flying Dutchman"}],
["eu-686","SpongeBob SquarePants: SuperSponge","",[],2001,2001,"Climax","THQ",["NA","EU"],{"NA":2001,"EU":2001},{"EU":"SpongeBob SquarePants: SuperSponge","NA":"SpongeBob SquarePants: SuperSponge"}],
["eu-687","The SpongeBob SquarePants Movie","",["Bob L'éponge Le Film","Der SpongeBob Schwammkopf Film","SpongeBob il Film"],2004,null,"WayForward","THQ",["NA","EU","AU"],{"NA":2004},{"EU":"The SpongeBob SquarePants Movie","NA":"The SpongeBob SquarePants Movie"}],
["world-568","SpongeBob's Atlantis SquarePantis","",[],2007,null,"Altron","THQ",["NA"],{"NA":2007},{"NA":"SpongeBob's Atlantis SquarePantis"}],
["world-569","Sports Illustrated for Kids Baseball","",[],2001,null,"Sennari Interactive","BAM! Entertainment",["NA"],{"NA":2001},{"NA":"Sports Illustrated for Kids Baseball"}],
["world-570","Sports Illustrated for Kids Football","",[],2003,null,"Sennari Interactive","BAM! Entertainment",["NA"],{"NA":2003},{"NA":"Sports Illustrated for Kids Football"}],
["eu-688","SpyHunter","",[],2002,2002,"Midway","Midway",["NA","EU"],{"NA":2002,"EU":2002},{"EU":"SpyHunter","NA":"SpyHunter"}],
["eu-689","Spy Hunter / Super Sprint","",[],2005,null,"DSI Games","DSI Games",["NA","EU"],{"NA":2005},{"EU":"Spy Hunter / Super Sprint","NA":"Spy Hunter / Super Sprint"}],
["eu-690","Spy Kids 3-D: Game Over","",[],2003,null,"Digital Eclipse","Disney Interactive",["NA","EU"],{"NA":2003},{"EU":"Spy Kids 3-D: Game Over","NA":"Spy Kids 3-D: Game Over"}],
["world-571","Spy Kids Challenger","",[],2002,null,"Game Titan","Disney Interactive",["NA"],{"NA":2002},{"NA":"Spy Kids Challenger"}],
["world-572","Spy Muppets: License to Croak","",[],2003,null,"Vicarious Visions","TDK Mediactive",["NA"],{"NA":2003},{"NA":"Spy Muppets: License to Croak"}],
["eu-691","Spyro Adventure","Spyro: Attack of the Rhynocs",["Spyro: Attack of the Rhynocs"],2003,2003,"Digital Eclipse","Universal Interactive",["NA","EU"],{"NA":2003,"EU":2003},{"EU":"Spyro Adventure","NA":"Spyro: Attack of the Rhynocs"}],
["eu-692","Spyro: Season of Ice","",["Spyro Advance"],2001,2001,"Digital Eclipse","Universal Interactive Studios",["JP","NA","EU"],{"NA":2001,"EU":2001},{"EU":"Spyro: Season of Ice","NA":"Spyro: Season of Ice","JP":"Spyro Advance"}],
["eu-693","Spyro 2: Season of Flame","",[],2002,2002,"Digital Eclipse","Universal Interactive",["NA","EU","AU"],{"NA":2002,"EU":2002,"AU":2002},{"EU":"Spyro 2: Season of Flame","NA":"Spyro 2: Season of Flame"}],
["eu-694","Spyro Fusion","Spyro Orange: The Cortex Conspiracy",["Spyro Orange: The Cortex Conspiracy","Spyro Advance: Wakuwaku Tomodachi Daisakusen"],2004,null,"Vicarious Visions","Vivendi Universal Games",["JP","NA","EU"],{"NA":2004},{"EU":"Spyro Fusion","NA":"Spyro Orange: The Cortex Conspiracy","JP":"Spyro Advance: Wakuwaku Tomodachi Daisakusen"}],
["eu-695","SSX 3","",[],2003,2003,"Visual Impact","EA Sports BIG",["NA","EU"],{"NA":2003,"EU":2003},{"EU":"SSX 3","NA":"SSX 3"}],
["eu-696","SSX Tricky","",[],2002,2002,"Visual Impact","EA Sports BIG",["NA","EU"],{"NA":2002,"EU":2002},{"EU":"SSX Tricky","NA":"SSX Tricky"}],
["world-573","Starcom: Star Communicator","",[],2001,null,"Konami","Konami",["JP"],{"JP":2001},{"JP":"Starcom: Star Communicator"}],
["eu-697","Stadium Games","",[],2004,null,"Ignition Entertainment","Crave",["NA","EU"],{"NA":2004},{"EU":"Stadium Games","NA":"Stadium Games"}],
["eu-698","Star Wars: The New Droid Army","",[],2002,2002,"Helixe","THQ",["NA","EU"],{"NA":2002,"EU":2002},{"EU":"Star Wars: The New Droid Army","NA":"Star Wars: The New Droid Army"}],
["eu-699","Star Wars Episode I: Jedi Power Battles","",[],2001,2002,"Helixe","THQ",["NA","EU"],{"NA":2001,"EU":2002},{"EU":"Star Wars Episode I: Jedi Power Battles","NA":"Star Wars Episode I: Jedi Power Battles"}],
["eu-700","Star Wars: Episode II – Attack of the Clones","",["Star Wars: Episode II - Angriff der Klonkrieger","Star Wars: Episodio II - El Ataque de los Clones"],2002,2002,"David A. Palmer Productions","THQ",["NA","EU"],{"NA":2002,"EU":2002},{"EU":"Star Wars: Episode II – Attack of the Clones","NA":"Star Wars: Episode II – Attack of the Clones"}],
["eu-701","Star Wars: Episode III – Revenge of the Sith","",[],2005,null,"Ubisoft","Ubisoft",["NA","EU"],{},{"EU":"Star Wars: Episode III – Revenge of the Sith","NA":"Star Wars: Episode III – Revenge of the Sith"}],
["eu-702","Star Wars: Flight of the Falcon","",[],2003,2003,"Pocket Studios","THQ",["NA","EU"],{"NA":2003,"EU":2003},{"EU":"Star Wars: Flight of the Falcon","NA":"Star Wars: Flight of the Falcon"}],
["eu-703","Star Wars Trilogy: Apprentice of the Force","",[],2004,2004,"Ubisoft","Ubisoft",["NA","EU","AU"],{"NA":2004,"AU":2004,"EU":2004},{"EU":"Star Wars Trilogy: Apprentice of the Force","NA":"Star Wars Trilogy: Apprentice of the Force"}],
["eu-704","Star X","",[],2002,2002,"Graphic State","BAM! Entertainment",["NA","EU"],{"NA":2002,"EU":2002},{"EU":"Star X","NA":"Star X"}],
["eu-705","Starsky & Hutch","",[],2003,null,"Spellbound","Empire Interactive",["NA","EU"],{"NA":2003},{"EU":"Starsky & Hutch","NA":"Starsky & Hutch"}],
["eu-706","Steel Empire","",["Koutetsu Teikoku from Hot-B"],2005,null,"Starfish","Zoo Digital Publishing",["JP","EU"],{},{"EU":"Steel Empire","JP":"Koutetsu Teikoku from Hot-B"}],
["eu-707","Steven Gerrard's Total Soccer 2002","",["Alexander Zickler Total Soccer 2002","Total Soccer Advance"],2001,2001,"Exient Entertainment","Ubisoft",["JP","EU"],{"EU":2001,"JP":2002},{"EU":"Steven Gerrard's Total Soccer 2002","JP":"Total Soccer Advance"}],
["eu-708","Strawberry Shortcake: Ice Cream Island Riding Camp","",["Charlotte aux Fraises: Le Centre d'équitation du Pays de la Crème Glacée"],2006,2006,"Gorilla Systems","The Game Factory",["EU"],{"EU":2006},{"EU":"Strawberry Shortcake: Ice Cream Island Riding Camp"}],
["world-574","Strawberry Shortcake: Summertime Adventure","",[],2004,null,"Gorilla Systems","Majesco",["NA"],{"NA":2004},{"NA":"Strawberry Shortcake: Summertime Adventure"}],
["world-575","Strawberry Shortcake: Sweet Dreams","",[],2006,null,"Gorilla Systems","Majesco",["NA"],{"NA":2006},{"NA":"Strawberry Shortcake: Sweet Dreams"}],
["eu-709","Street Fighter Alpha 3","",["Street Fighter Zero 3 Upper"],2002,2002,"Crawfish Interactive","Capcom",["JP","NA","EU","AU"],{"JP":2002,"EU":2002,"NA":2002},{"EU":"Street Fighter Alpha 3","NA":"Street Fighter Alpha 3","JP":"Street Fighter Zero 3 Upper"}],
["eu-710","Street Jam Basketball","",[],2004,null,"Prograph","Destination Software",["NA","EU"],{"NA":2004},{"EU":"Street Jam Basketball","NA":"Street Jam Basketball"}],
["eu-711","Street Racing Syndicate","",[],2005,null,"Raylight Studios","Namco",["NA","EU"],{"NA":2005},{"EU":"Street Racing Syndicate","NA":"Street Racing Syndicate"}],
["eu-712","Strike Force Hydra","",[],2003,null,"Awesome Developments","Ignition Entertainment",["NA","EU"],{"NA":2003},{"EU":"Strike Force Hydra","NA":"Strike Force Hydra"}],
["eu-713","Stuart Little 2","",[],2002,null,"Creations","Activision",["NA","EU"],{"NA":2002},{"EU":"Stuart Little 2","NA":"Stuart Little 2"}],
["eu-714","Stuntman","",[],2003,2003,"Velez & Dubail","Infogrames",["NA","EU","AU"],{"NA":2003,"AU":2003,"EU":2003},{"EU":"Stuntman","NA":"Stuntman"}],
["eu-715","Sudoku Fever","",[],2006,null,"Global Star Software","Take-Two Interactive",["NA","EU"],{"NA":2006},{"EU":"Sudoku Fever","NA":"Sudoku Fever"}],
["world-576","Sugar Sugar Rune: Heart Ga Ippai! Moegi Gakuen","",[],2005,null,"Open Sesame","Bandai",["JP"],{"JP":2005},{"JP":"Sugar Sugar Rune: Heart Ga Ippai! Moegi Gakuen"}],
["world-577","The Suite Life of Zack & Cody: Tipton Caper","",[],2006,null,"Artificial Mind and Movement","Buena Vista Games",["NA"],{"NA":2006},{"NA":"The Suite Life of Zack & Cody: Tipton Caper"}],
["eu-716","The Sum of All Fears","",["La Somme de Toutes les Peurs","Der Anschlag","The Sum of All Fears (Pánico Nuclear)","Al Vertice della Tensione"],2002,null,"Red Storm Entertainment","Ubisoft",["NA","EU"],{"NA":2002},{"EU":"The Sum of All Fears","NA":"The Sum of All Fears"}],
["world-578","Summon Night: Swordcraft Story","",["Summon Night: Craft Sword Monogatari"],2004,null,"Flight-Plan","Atlus",["JP","NA"],{"JP":2004,"NA":2006},{"NA":"Summon Night: Swordcraft Story","JP":"Summon Night: Craft Sword Monogatari"}],
["world-579","Summon Night: Swordcraft Story 2","",["Summon Night: Craft Sword Monogatari 2"],2006,null,"Flight-Plan","Atlus",["JP","NA"],{"NA":2006},{"NA":"Summon Night: Swordcraft Story 2","JP":"Summon Night: Craft Sword Monogatari 2"}],
["world-580","Summon Night Craft Sword Monogatari: Hajimari no Ishi","",[],2005,null,"Flight-Plan","Banpresto",["JP"],{"JP":2005},{"JP":"Summon Night Craft Sword Monogatari: Hajimari no Ishi"}],
["eu-717","Glory Days: The Essence of War","Super Army War",["Super Army War"],2005,null,"Capcom","Capcom",["NA","EU"],{"NA":2005},{"EU":"Glory Days: The Essence of War","NA":"Super Army War"}],
["eu-718","Super Bubble Pop","",[],2002,null,"Runecraft","Jaleco Entertainment",["NA","EU"],{"NA":2002},{"EU":"Super Bubble Pop","NA":"Super Bubble Pop"}],
["eu-719","Super Bust-A-Move","",["Super Puzzle Bobble Advance"],2001,null,"Taito Corporation","Taito Corporation ^{JP} Ubisoft^{NA, PAL}",["JP","NA","EU"],{"NA":2001},{"EU":"Super Bust-A-Move","NA":"Super Bust-A-Move","JP":"Super Puzzle Bobble Advance"}],
["world-581","Super Chinese 1+2 Advance","",[],2004,null,"Culture Brain","Culture Brain",["JP"],{"JP":2004},{"JP":"Super Chinese 1+2 Advance"}],
["world-582","Super Collapse! II","",[],2002,null,"GameHouse","Majesco",["NA"],{"NA":2002},{"NA":"Super Collapse! II"}],
["eu-720","Super Dodge Ball Advance","",["Bakunetsu Dodgeball Fighters"],2001,null,"Million Co., Ltd.","Atlus",["JP","NA","EU"],{"NA":2001},{"EU":"Super Dodge Ball Advance","NA":"Super Dodge Ball Advance","JP":"Bakunetsu Dodgeball Fighters"}],
["eu-721","Super Dropzone: Intergalactic Rescue Mission","",[],2003,2003,"Pocket Studios","Ignition Entertainment",["NA","EU"],{"EU":2003,"NA":2004},{"EU":"Super Dropzone: Intergalactic Rescue Mission","NA":"Super Dropzone: Intergalactic Rescue Mission"}],
["world-583","Super Duper Sumos","",[],2003,null,"Handheld Games","Midway",["NA"],{"NA":2003},{"NA":"Super Duper Sumos"}],
["eu-722","Super Ghouls 'n Ghosts","",["Chou Makai-Mura R"],2002,2002,"Affect","Capcom",["JP","NA","EU"],{"JP":2002,"NA":2002,"EU":2002},{"EU":"Super Ghouls 'n Ghosts","NA":"Super Ghouls 'n Ghosts","JP":"Chou Makai-Mura R"}],
["eu-723","Super Hornet F/A-18F","",[],2004,null,"UK Magic","Majesco",["NA","EU"],{"NA":2004},{"EU":"Super Hornet F/A-18F","NA":"Super Hornet F/A-18F"}],
["eu-724","Super Mario Advance","",[],2001,2001,"Nintendo","Nintendo",["JP","NA","EU","AU"],{"JP":2001,"NA":2001,"EU":2001},{"EU":"Super Mario Advance","NA":"Super Mario Advance","JP":"Super Mario Advance"}],
["eu-725","Super Mario Advance 4: Super Mario Bros. 3","",[],2003,2003,"Nintendo","Nintendo",["JP","NA","EU","AU"],{"JP":2003,"EU":2003,"NA":2003},{"EU":"Super Mario Advance 4: Super Mario Bros. 3","NA":"Super Mario Advance 4: Super Mario Bros. 3","JP":"Super Mario Advance 4: Super Mario Bros. 3"}],
["eu-726","Super Mario World: Super Mario Advance 2","",[],2001,2002,"Nintendo","Nintendo",["JP","NA","EU","AU"],{"JP":2001,"NA":2002,"EU":2002},{"EU":"Super Mario World: Super Mario Advance 2","NA":"Super Mario World: Super Mario Advance 2","JP":"Super Mario World: Super Mario Advance 2"}],
["eu-727","Super Monkey Ball Jr.","",[],2002,null,"Realism","THQ",["NA","EU"],{"NA":2002},{"EU":"Super Monkey Ball Jr.","NA":"Super Monkey Ball Jr."}],
["eu-728","Super Puzzle Fighter II","",["Super Puzzle Fighter II X"],2003,2003,"Atomic Planet","Capcom",["NA","EU"],{"EU":2003,"NA":2003},{"EU":"Super Puzzle Fighter II","NA":"Super Puzzle Fighter II"}],
["world-584","Super Real Mahjong Dousoukai","",[],2004,null,"A.I","Rocket Company",["JP"],{"JP":2004},{"JP":"Super Real Mahjong Dousoukai"}],
["eu-729","Super Robot Taisen: Original Generation","",[],2002,2007,"Banpresto","Banpresto / Atlus",["JP","NA","EU"],{"JP":2002,"NA":2006,"EU":2007},{"EU":"Super Robot Taisen: Original Generation","NA":"Super Robot Taisen: Original Generation","JP":"Super Robot Taisen: Original Generation"}],
["world-585","Super Robot Wars OG 2","",[],2005,2007,"Banpresto","Banpresto / Atlus",["JP","NA"],{"JP":2005,"NA":2006},{"NA":"Super Robot Wars OG 2","JP":"Super Robot Wars OG 2"}],
["world-586","Super Robot Wars A","",[],2001,null,"A.I","Banpresto",["JP"],{"JP":2001},{"JP":"Super Robot Wars A"}],
["world-587","Super Robot Wars D","",[],2003,null,"A.I","Banpresto",["JP"],{"JP":2003},{"JP":"Super Robot Wars D"}],
["world-588","Super Robot Wars J","",[],2005,null,"A.I","Banpresto",["JP"],{"JP":2005},{"JP":"Super Robot Wars J"}],
["world-589","Super Robot Wars R","",[],2002,null,"A.I","Banpresto",["JP"],{"JP":2002},{"JP":"Super Robot Wars R"}],
["eu-730","Super Street Fighter II Turbo Revival","",["Super Street Fighter II X: Revival"],2001,2001,"Capcom","Capcom",["JP","NA","EU"],{"JP":2001,"NA":2001,"EU":2001},{"EU":"Super Street Fighter II Turbo Revival","NA":"Super Street Fighter II Turbo Revival","JP":"Super Street Fighter II X: Revival"}],
["eu-731","Superman: Countdown to Apokolips","",[],2003,null,"Mistic Software","Infogrames",["NA","EU"],{"NA":2003},{"EU":"Superman: Countdown to Apokolips","NA":"Superman: Countdown to Apokolips"}],
["eu-732","Superman Returns: Fortress of Solitude","",["Superman Returns: La Forteresse de Solitude","Superman Returns: Festung der Einsamkeit","Superman Returns: La Fortaleza de la Soledad","Superman Returns: La Fortezza della Solitudine"],2006,null,"EA Tiburon","EA Games",["NA","EU"],{"NA":2006},{"EU":"Superman Returns: Fortress of Solitude","NA":"Superman Returns: Fortress of Solitude"}],
["eu-733","Surf's Up","",["Les Rois de la Glisse","Könige Der Wellen","Locos por el Surf","Surf's Up: I Re Delle Onde"],2007,null,"Ubisoft Quebec","Ubisoft",["NA","EU"],{"NA":2007},{"EU":"Surf's Up","NA":"Surf's Up"}],
["world-590","Sweet Cookie Pie","",[],2001,null,"Culture Brain","Culture Brain",["JP"],{"JP":2001},{"JP":"Sweet Cookie Pie"}],
["eu-734","Sword of Mana","",["Shinyaku Seiken Densetsu"],2003,2004,"Brownie Brown","Square Enix (Japan), Nintendo (overseas)",["JP","NA","EU"],{"JP":2003,"NA":2003,"EU":2004},{"EU":"Sword of Mana","NA":"Sword of Mana","JP":"Shinyaku Seiken Densetsu"}],
["world-591","Sylvanian Families: Fashion Designer ni Naritai! Kurumi Risu no Onna no Ko","",[],2004,null,"","Epoch",["JP"],{"JP":2004},{"JP":"Sylvanian Families: Fashion Designer ni Naritai! Kurumi Risu no Onna no Ko"}],
["world-592","Sylvanian Families 4: Meguru Kisetsu no Tapestry","",[],2002,null,"","Epoch",["JP"],{"JP":2002},{"JP":"Sylvanian Families 4: Meguru Kisetsu no Tapestry"}],
["world-593","Sylvanian Families: Yosei no Stick to Fushigi no Ki - Maron Inu no Onna no Ko","",[],2003,null,"","Epoch",["JP"],{"JP":2003},{"JP":"Sylvanian Families: Yosei no Stick to Fushigi no Ki - Maron Inu no Onna no Ko"}],
["world-594","Tactics Ogre: The Knight of Lodis","",["Tactics Ogre Gaiden: The Knight of Lodis"],2001,null,"Quest","Atlus",["JP","NA"],{"NA":2001},{"NA":"Tactics Ogre: The Knight of Lodis","JP":"Tactics Ogre Gaiden: The Knight of Lodis"}],
["world-595","Taiketsu! Ultra Hero","",[],2004,null,"","Jorudan",["JP"],{"JP":2004},{"JP":"Taiketsu! Ultra Hero"}],
["eu-735","Tak and the Power of Juju","",["Tak & Le Pouvoir de Juju","Tak und die Macht des Juju","Tak y el Poder Juju","Tak e la Magia Juju"],2003,null,"Avalanche Software","THQ",["NA","EU"],{"NA":2003},{"EU":"Tak and the Power of Juju","NA":"Tak and the Power of Juju"}],
["eu-736","Tak 2: The Staff of Dreams","",["Tak 2: Le Sceptre des Rêves","Tak 2: Der Stab der Träume","Tak 2: Lo Scettro dei Sogni"],2004,null,"Avalanche Software","THQ",["NA","EU"],{"NA":2004},{"EU":"Tak 2: The Staff of Dreams","NA":"Tak 2: The Staff of Dreams"}],
["eu-737","Tak: The Great Juju Challenge","",["Tak: Die Große Juju-Jagd","Tak: La Grande Sfida"],2005,null,"WayForward","THQ",["NA","EU"],{"NA":2005},{"EU":"Tak: The Great Juju Challenge","NA":"Tak: The Great Juju Challenge"}],
["eu-738","Tales of Phantasia","",[],2003,null,"Wolf Team","Namco ^{JP} Nintendo ^{NA, PAL, AU}",["JP","NA","EU","AU"],{"JP":2003},{"EU":"Tales of Phantasia","NA":"Tales of Phantasia","JP":"Tales of Phantasia"}],
["world-596","Tales of the World: Narikiri Dungeon 2","",[],2002,null,"Alfa System","Namco",["JP"],{"JP":2002},{"JP":"Tales of the World: Narikiri Dungeon 2"}],
["world-597","Tales of the World: Narikiri Dungeon 3","",[],2005,null,"Alfa System","Namco",["JP"],{"JP":2005},{"JP":"Tales of the World: Narikiri Dungeon 3"}],
["world-598","Tales of the World: Summoner's Lineage","",[],2003,null,"Magical Company","Namco",["JP"],{"JP":2003},{"JP":"Tales of the World: Summoner's Lineage"}],
["world-599","Tanbi Musō: Meine Liebe","",[],2001,null,"Mobile21","Konami",["JP"],{"JP":2001},{"JP":"Tanbi Musō: Meine Liebe"}],
["eu-739","Tang Tang","",[],2001,2001,"GameVision Corporation","Take-Two Interactive",["NA","EU"],{"NA":2001,"EU":2001},{"EU":"Tang Tang","NA":"Tang Tang"}],
["world-600","Tantei Gakuen Q: Kyuukyoku no Trick ni Idome!","",[],2004,null,"","Konami",["JP"],{"JP":2004},{"JP":"Tantei Gakuen Q: Kyuukyoku no Trick ni Idome!"}],
["world-601","Tantei Gakuen Q: Meitantei Hakimida!","",[],2003,null,"","Konami",["JP"],{"JP":2003},{"JP":"Tantei Gakuen Q: Meitantei Hakimida!"}],
["world-602","Tantei Jingūji Saburō: Shiroi Kage no Shōjo","",[],2005,null,"WorkJam","Marvelous Entertainment",["JP"],{"JP":2005},{"JP":"Tantei Jingūji Saburō: Shiroi Kage no Shōjo"}],
["eu-740","Taxi 3","",[],2003,2003,"Visual Impact","Ubisoft",["EU"],{"EU":2003},{"EU":"Taxi 3"}],
["world-603","Teen Titans","",[],2005,null,"Artificial Mind and Movement","Majesco",["NA"],{"NA":2005},{"NA":"Teen Titans"}],
["world-604","Teen Titans 2: The Brotherhood's Revenge","",[],2006,null,"Artificial Mind and Movement","Majesco",["NA"],{"NA":2006},{"NA":"Teen Titans 2: The Brotherhood's Revenge"}],
["eu-741","Teenage Mutant Ninja Turtles","",[],2003,null,"Konami","Konami",["NA","EU"],{"NA":2003},{"EU":"Teenage Mutant Ninja Turtles","NA":"Teenage Mutant Ninja Turtles"}],
["eu-742","Teenage Mutant Ninja Turtles 2: Battle Nexus","",[],2004,null,"Konami","Konami",["NA","EU"],{"NA":2004},{"EU":"Teenage Mutant Ninja Turtles 2: Battle Nexus","NA":"Teenage Mutant Ninja Turtles 2: Battle Nexus"}],
["eu-743","Tekken Advance","",[],2001,2002,"Namco","Namco",["JP","NA","EU"],{"JP":2001,"NA":2002,"EU":2002},{"EU":"Tekken Advance","NA":"Tekken Advance","JP":"Tekken Advance"}],
["world-605","Ten Pin Alley 2","",[],2004,null,"Pronto Games","XS Games",["NA"],{"NA":2004},{"NA":"Ten Pin Alley 2"}],
["eu-744","Tennis Masters Series 2003","",[],2002,2002,"Kaolink","Microïds",["EU"],{"EU":2002},{"EU":"Tennis Masters Series 2003"}],
["world-606","Tennis no Oji-Sama: Aim at the Victory!","",[],2002,null,"KCEJ","Konami",["JP"],{"JP":2002},{"JP":"Tennis no Oji-Sama: Aim at the Victory!"}],
["world-607","Tennis no Oji-Sama: Genius Boys Academy","",[],2002,null,"KCEJ","Konami",["JP"],{"JP":2002},{"JP":"Tennis no Oji-Sama: Genius Boys Academy"}],
["world-608","Tennis no Oji-Sama 2003: Cool Blue","",[],2003,null,"KCEJ","Konami",["JP"],{"JP":2003},{"JP":"Tennis no Oji-Sama 2003: Cool Blue"}],
["world-609","Tennis no Oji-Sama 2003: Passion Red","",[],2003,null,"KCEJ","Konami",["JP"],{"JP":2003},{"JP":"Tennis no Oji-Sama 2003: Passion Red"}],
["world-610","Tennis no Oji-Sama 2004: Glorious Gold","",[],2004,null,"KCEJ","Konami",["JP"],{"JP":2004},{"JP":"Tennis no Oji-Sama 2004: Glorious Gold"}],
["world-611","Tennis no Oji-Sama 2004: Stylish Silver","",[],2004,null,"KCEJ","Konami",["JP"],{"JP":2004},{"JP":"Tennis no Oji-Sama 2004: Stylish Silver"}],
["eu-745","Terminator 3: Rise of the Machines","",[],2003,null,"Taniko","Atari",["NA","EU"],{"NA":2003},{"EU":"Terminator 3: Rise of the Machines","NA":"Terminator 3: Rise of the Machines"}],
["eu-746","Tetris Worlds","",[],2001,2001,"Radical Entertainment","THQ",["JP","NA","EU"],{"NA":2001,"EU":2001},{"EU":"Tetris Worlds","NA":"Tetris Worlds","JP":"Tetris Worlds"}],
["eu-747","Texas Hold 'Em Poker","",[],2004,2005,"Skyworks Technologies","Majesco",["NA","EU"],{"NA":2004,"EU":2005},{"EU":"Texas Hold 'Em Poker","NA":"Texas Hold 'Em Poker"}],
["world-612","That's So Raven","",[],2004,null,"Vicarious Visions","Buena Vista Games",["NA"],{"NA":2004},{"NA":"That's So Raven"}],
["world-613","That's So Raven 2: Supernatural Style","",[],2005,null,"Artificial Mind and Movement","Buena Vista Games",["NA"],{"NA":2005},{"NA":"That's So Raven 2: Supernatural Style"}],
["world-614","The Three Stooges","",[],2002,null,"Cinemaware","Metro3D",["NA"],{"NA":2002},{"NA":"The Three Stooges"}],
["world-615","Thunder Alley","",[],2004,null,"Pronto Games","XS Games",["NA"],{"NA":2004},{"NA":"Thunder Alley"}],
["eu-748","Thunderbirds","",[],2004,null,"Saffire","Vivendi Universal Games",["NA","EU"],{"NA":2004},{"EU":"Thunderbirds","NA":"Thunderbirds"}],
["eu-749","Thunderbirds: International Rescue","",[],2001,2001,"Pukka Games","SCi",["EU"],{"EU":2001},{"EU":"Thunderbirds: International Rescue"}],
["eu-750","Tiger Woods PGA Tour 2004","",[],2003,null,"Electronic Arts","Electronic Arts",["NA","EU"],{"NA":2003},{"EU":"Tiger Woods PGA Tour 2004","NA":"Tiger Woods PGA Tour 2004"}],
["eu-751","Tiger Woods PGA Tour Golf","",[],2002,null,"Rebellion Developments","Destination Software",["NA","EU"],{"NA":2002},{"EU":"Tiger Woods PGA Tour Golf","NA":"Tiger Woods PGA Tour Golf"}],
["eu-752","Tim Burton's The Nightmare Before Christmas: The Pumpkin King","",["L'Etrange Noël de Monsieur Jack: Le Roi des Citrouilles","Pesadilla antes de Navidad de Tim Burton: El Rey Calabaza"],2005,null,"TOSE","Buena Vista Interactive",["JP","NA","EU"],{"NA":2005},{"EU":"Tim Burton's The Nightmare Before Christmas: The Pumpkin King","NA":"Tim Burton's The Nightmare Before Christmas: The Pumpkin King","JP":"Tim Burton's The Nightmare Before Christmas: The Pumpkin King"}],
["eu-753","Tiny Toon Adventures: Buster's Bad Dream","Tiny Toon Adventures: Scary Dreams",["Tiny Toon Adventures: Scary Dreams"],2002,null,"Treasure Co. Ltd","Swing! Entertainment",["NA","EU"],{"NA":2002},{"EU":"Tiny Toon Adventures: Buster's Bad Dream","NA":"Tiny Toon Adventures: Scary Dreams"}],
["eu-754","Tiny Toon Adventures: Wacky Stackers","",[],2001,null,"Warthog","Conspiracy Games",["NA","EU"],{"NA":2001},{"EU":"Tiny Toon Adventures: Wacky Stackers","NA":"Tiny Toon Adventures: Wacky Stackers"}],
["eu-755","Tir et But: Edition Champions du Monde","",[],2002,2002,"","Titus Interactive",["EU"],{"EU":2002},{"EU":"Tir et But: Edition Champions du Monde"}],
["eu-756","Titeuf: Ze Gag Machine","",[],2002,2002,"3D Lights","Infogrames",["EU"],{"EU":2002},{"EU":"Titeuf: Ze Gag Machine"}],
["eu-757","Titeuf: Méga Compet","",[],2004,2004,"DREAM ON STUDIO","Atari Europe",["EU"],{"EU":2004},{"EU":"Titeuf: Méga Compet"}],
["eu-758","TMNT","",["TMNT: Les Tortues Ninja","TMNT: Tortugas Ninja Jóvenes Mutantes","TMNT: Tartarughe Ninja"],2007,null,"Ubisoft Montreal","Ubisoft",["NA","EU","AU"],{"NA":2007},{"EU":"TMNT","NA":"TMNT"}],
["eu-759","TOCA World Touring Cars","",[],2003,2003,"Codemasters","Ubisoft",["EU"],{"EU":2003},{"EU":"TOCA World Touring Cars"}],
["world-616","Tokimeki Dream Series 1: Ohanaya-san ni Narou!","",[],2002,null,"","MTO",["JP"],{"JP":2002},{"JP":"Tokimeki Dream Series 1: Ohanaya-san ni Narou!"}],
["world-617","Tokyo Majin Gakuen: Fuju Houroku","",[],2004,null,"","Marvelous Entertainment",["JP"],{"JP":2004},{"JP":"Tokyo Majin Gakuen: Fuju Houroku"}],
["eu-760","Tokyo Xtreme Racer Advance","",[],2005,2006,"David A. Palmer Productions","Crave",["NA","EU"],{"NA":2005,"EU":2006},{"EU":"Tokyo Xtreme Racer Advance","NA":"Tokyo Xtreme Racer Advance"}],
["eu-761","Tom and Jerry Tales","",[],2006,null,"Sensory Sweep","Warner Bros. Interactive Entertainment",["NA","EU"],{"NA":2006},{"EU":"Tom and Jerry Tales","NA":"Tom and Jerry Tales"}],
["eu-762","Tom and Jerry in Infurnal Escape","",[],2003,null,"CinéGroupe","NewKidCo",["NA","EU"],{"NA":2003},{"EU":"Tom and Jerry in Infurnal Escape","NA":"Tom and Jerry in Infurnal Escape"}],
["eu-763","Tom and Jerry: The Magic Ring","",["Tom und Jerry: Der Magische Ring","Tom e Jerry: l'Anello Incantato"],2001,null,"Cave Barn Studios","NewKidCo",["NA","EU"],{"NA":2001},{"EU":"Tom and Jerry: The Magic Ring","NA":"Tom and Jerry: The Magic Ring"}],
["eu-764","Tom Clancy's Rainbow Six: Rogue Spear","",[],2002,null,"Ubisoft Milan","Ubisoft",["NA","EU"],{"NA":2002},{"EU":"Tom Clancy's Rainbow Six: Rogue Spear","NA":"Tom Clancy's Rainbow Six: Rogue Spear"}],
["eu-765","Tom Clancy's Splinter Cell","",[],2003,null,"Ubisoft Montreal","Ubisoft",["NA","EU"],{"NA":2003},{"EU":"Tom Clancy's Splinter Cell","NA":"Tom Clancy's Splinter Cell"}],
["eu-766","Tom Clancy's Splinter Cell: Pandora Tomorrow","",[],2004,null,"Ubisoft","Ubisoft",["NA","EU"],{"NA":2004},{"EU":"Tom Clancy's Splinter Cell: Pandora Tomorrow","NA":"Tom Clancy's Splinter Cell: Pandora Tomorrow"}],
["world-618","Tomato Adventure","",[],2002,null,"Graphic Research","Nintendo",["JP"],{"JP":2002},{"JP":"Tomato Adventure"}],
["eu-767","Tomb Raider: Legend","",[],2006,null,"HumanSoft","Eidos Interactive",["NA","EU","AU"],{"NA":2006},{"EU":"Tomb Raider: Legend","NA":"Tomb Raider: Legend"}],
["eu-768","Tomb Raider: The Prophecy","",[],2002,null,"Ubisoft Milan","Ubisoft",["JP","NA","EU"],{"NA":2002},{"EU":"Tomb Raider: The Prophecy","NA":"Tomb Raider: The Prophecy","JP":"Tomb Raider: The Prophecy"}],
["world-619","Tonka: On The Job","",[],2006,null,"Webfoot Technologies","THQ",["NA"],{"NA":2006},{"NA":"Tonka: On The Job"}],
["eu-769","Tony Hawk's American Sk8land","",[],2005,null,"Vicarious Visions","Activision",["NA","EU"],{"NA":2005},{"EU":"Tony Hawk's American Sk8land","NA":"Tony Hawk's American Sk8land"}],
["eu-770","Tony Hawk's Downhill Jam","",[],2006,null,"Vicarious Visions","Activision",["NA","EU","AU"],{"NA":2006},{"EU":"Tony Hawk's Downhill Jam","NA":"Tony Hawk's Downhill Jam"}],
["eu-771","Tony Hawk's Pro Skater 2","",["SK8: Tony Hawk no Pro Skater 2"],2001,2001,"Vicarious Visions","Activision",["JP","NA","EU"],{"NA":2001,"EU":2001},{"EU":"Tony Hawk's Pro Skater 2","NA":"Tony Hawk's Pro Skater 2","JP":"SK8: Tony Hawk no Pro Skater 2"}],
["eu-772","Tony Hawk's Pro Skater 3","",[],2002,null,"Vicarious Visions","Activision",["NA","EU"],{"NA":2002},{"EU":"Tony Hawk's Pro Skater 3","NA":"Tony Hawk's Pro Skater 3"}],
["eu-773","Tony Hawk's Pro Skater 4","",[],2002,null,"Vicarious Visions","Activision",["NA","EU"],{"NA":2002},{"EU":"Tony Hawk's Pro Skater 4","NA":"Tony Hawk's Pro Skater 4"}],
["eu-774","Tony Hawk's Underground","",[],2003,null,"Vicarious Visions","Activision",["NA","EU"],{"NA":2003},{"EU":"Tony Hawk's Underground","NA":"Tony Hawk's Underground"}],
["eu-775","Tony Hawk's Underground 2","",[],2004,null,"Vicarious Visions","Activision",["NA","EU","AU"],{"NA":2004},{"EU":"Tony Hawk's Underground 2","NA":"Tony Hawk's Underground 2"}],
["eu-776","Top Gear GT Championship","",["Zen Nihon GT Senshuken"],2001,2001,"Vision Works","Kemco",["JP","NA","EU"],{"JP":2001,"EU":2001,"NA":2001},{"EU":"Top Gear GT Championship","NA":"Top Gear GT Championship","JP":"Zen Nihon GT Senshuken"}],
["eu-777","Top Gear Rally","",["Top Gear Rally SP"],2003,2003,"Tantalus","Nintendo",["JP","NA","EU","AU"],{"JP":2005,"NA":2003,"EU":2003,"AU":2003},{"EU":"Top Gear Rally","NA":"Top Gear Rally","JP":"Top Gear Rally SP"}],
["world-620","Top Gun: Combat Zones","",[],2004,null,"Titus Interactive","Titus Interactive",["NA"],{"NA":2004},{"NA":"Top Gun: Combat Zones"}],
["eu-778","Top Gun Firestorm Advance","",[],2002,null,"Titus Interactive","Titus Interactive",["NA","EU"],{"NA":2002},{"EU":"Top Gun Firestorm Advance","NA":"Top Gun Firestorm Advance"}],
["eu-779","Top Spin 2","",[],2006,null,"Magic Pockets","2K Sports",["NA","EU"],{"NA":2006},{"EU":"Top Spin 2","NA":"Top Spin 2"}],
["eu-780","Totally Spies!","",[],2005,null,"Mistic Software","Atari",["NA","EU"],{"NA":2005},{"EU":"Totally Spies!","NA":"Totally Spies!"}],
["eu-781","Totally Spies! 2: Undercover","",[],2006,null,"Mistic Software","Atari",["NA","EU"],{"NA":2006},{"EU":"Totally Spies! 2: Undercover","NA":"Totally Spies! 2: Undercover"}],
["world-621","Toukon Heat","",[],2002,null,"","Pacific Century Cyber Works",["JP"],{"JP":2002},{"JP":"Toukon Heat"}],
["world-622","The Tower SP","",[],2005,null,"Vivarium","Nintendo",["JP","NA"],{"NA":2005},{"NA":"The Tower SP","JP":"The Tower SP"}],
["world-623","Toy Robo Force","",[],2001,null,"Global A","Global A",["JP"],{"JP":2001},{"JP":"Toy Robo Force"}],
["eu-782","Trick Star","",[],2006,2006,"Tantalus","Liquid Games",["EU"],{"EU":2006},{"EU":"Trick Star"}],
["eu-783","Tringo","",[],2006,null,"Crave","Crave",["NA","EU"],{"NA":2006},{"EU":"Tringo","NA":"Tringo"}],
["eu-784","Trollz: Hair Affair!","",[],2005,null,"Powerhead Games","Ubisoft",["NA","EU"],{"NA":2005},{"EU":"Trollz: Hair Affair!","NA":"Trollz: Hair Affair!"}],
["eu-785","Tron 2.0: Killer App","",[],2004,null,"Digital Eclipse","Buena Vista Games",["NA","EU"],{"NA":2004},{"EU":"Tron 2.0: Killer App","NA":"Tron 2.0: Killer App"}],
["world-624","Turbo Turtle Adventure","",[],2002,null,"Iridon Interactive AB","Majesco",["NA"],{"NA":2002},{"NA":"Turbo Turtle Adventure"}],
["eu-786","Turok: Evolution","",[],2002,null,"RFX Interactive","Acclaim Entertainment",["NA","EU"],{"NA":2002},{"EU":"Turok: Evolution","NA":"Turok: Evolution"}],
["eu-787","Tweety & the Magic Gems","",["Tweety no Hearty Party","Titi et les Bijoux Magiques"],2001,null,"Kemco","Kemco",["JP","NA","EU"],{"NA":2001},{"EU":"Tweety & the Magic Gems","NA":"Tweety & the Magic Gems","JP":"Tweety no Hearty Party"}],
["world-625","Twin Series Vol. 1: Mezase Debut! Fashion Designer Monogatari + Kawaii Pet Game Gallery 2","",[],2004,null,"Culture Brain","Culture Brain",["JP"],{"JP":2004},{"JP":"Twin Series Vol. 1: Mezase Debut! Fashion Designer Monogatari + Kawaii Pet Game Gallery 2"}],
["world-626","Twin Series Vol. 2: Oshare Princess 4 + Renai Uranai Daisakusen","",[],2004,null,"Culture Brain","Culture Brain",["JP"],{"JP":2004},{"JP":"Twin Series Vol. 2: Oshare Princess 4 + Renai Uranai Daisakusen"}],
["world-627","Twin Series Vol. 3: Konchuu Monster: Ouja Ketteisen + Super Chinese Labyrinth","",[],2004,null,"Culture Brain","Culture Brain",["JP"],{"JP":2004},{"JP":"Twin Series Vol. 3: Konchuu Monster: Ouja Ketteisen + Super Chinese Labyrinth"}],
["world-628","Twin Series Vol. 4: Ham Ham Monster EX/Fantasy Puzzle Hamster Monogatari","",[],2004,null,"Culture Brain","Culture Brain",["JP"],{"JP":2004},{"JP":"Twin Series Vol. 4: Ham Ham Monster EX/Fantasy Puzzle Hamster Monogatari"}],
["world-629","Twin Series Vol. 5: Wan Wan Meitantei EX/Mahou no Kuni no Keaki-Okusan Monogatari","",[],2004,null,"Culture Brain","Culture Brain",["JP"],{"JP":2004},{"JP":"Twin Series Vol. 5: Wan Wan Meitantei EX/Mahou no Kuni no Keaki-Okusan Monogatari"}],
["world-630","Twin Series Vol. 6: Wan Nyon Idol Gakuen/Koinu Toissho Special","",[],2004,null,"Culture Brain","Culture Brain",["JP"],{"JP":2004},{"JP":"Twin Series Vol. 6: Wan Nyon Idol Gakuen/Koinu Toissho Special"}],
["world-631","Twin Series Vol. 7: Twin Puzzle: Kisekae Wanko EX + Nyaa to Chuu no Rainbow Magic 2","",[],2004,null,"Culture Brain","Culture Brain",["JP"],{"JP":2004},{"JP":"Twin Series Vol. 7: Twin Puzzle: Kisekae Wanko EX + Nyaa to Chuu no Rainbow Magic 2"}],
["eu-788","Ty the Tasmanian Tiger 2: Bush Rescue","",["Ty le Tigre de Tasmanie 2: Opération Sauvetage"],2004,null,"Krome Studios","Electronic Arts",["NA","EU"],{"NA":2004},{"EU":"Ty the Tasmanian Tiger 2: Bush Rescue","NA":"Ty the Tasmanian Tiger 2: Bush Rescue"}],
["world-632","Ty the Tasmanian Tiger 3: Night of the Quinkan","",[],2005,null,"Krome Studios","Activision Value",["NA"],{"NA":2005},{"NA":"Ty the Tasmanian Tiger 3: Night of the Quinkan"}],
["world-633","Uchuu no Stellvia","",[],2004,null,"King Records","King Records",["JP"],{"JP":2004},{"JP":"Uchuu no Stellvia"}],
["world-634","Uchuu Daisakusen Chocovader: Uchuu kara no Shinryakusha","",[],2002,null,"Namco","Namco",["JP"],{"JP":2002},{"JP":"Uchuu Daisakusen Chocovader: Uchuu kara no Shinryakusha"}],
["world-635","Ueki no Hōsoku: Jingi Sakuretsu! Nōryokusha Battle","",[],2006,null,"Banpresto","Banpresto",["JP"],{"JP":2006},{"JP":"Ueki no Hōsoku: Jingi Sakuretsu! Nōryokusha Battle"}],
["world-636","Ultimate Arcade Games","",[],2005,null,"Nocturnal Entertainment","Telegames, Inc.",["NA"],{"NA":2005},{"NA":"Ultimate Arcade Games"}],
["eu-789","Pro Beach Soccer","Ultimate Beach Soccer",["Ultimate Beach Soccer"],2003,2003,"Magic Pockets","DreamCatcher Interactive ^{NA} / Wanadoo ^{PAL}",["NA","EU"],{"EU":2003,"NA":2003},{"EU":"Pro Beach Soccer","NA":"Ultimate Beach Soccer"}],
["eu-790","Ultimate Brain Games","",[],2003,2003,"Cosmigo","Telegames, Inc.",["NA","EU"],{"NA":2003,"EU":2003},{"EU":"Ultimate Brain Games","NA":"Ultimate Brain Games"}],
["eu-791","Ultimate Card Games","",[],2004,null,"Cosmigo","Telegames, Inc.",["NA","EU"],{},{"EU":"Ultimate Card Games","NA":"Ultimate Card Games"}],
["world-637","Ultimate Muscle: The Path of the Superhero","",["Kinnikuman II Sei: Seigi Choujin e no Michi"],2002,null,"Banpresto","Bandai ^{NA} / Banpresto ^{JP}",["JP","NA"],{"JP":2002,"NA":2003},{"NA":"Ultimate Muscle: The Path of the Superhero","JP":"Kinnikuman II Sei: Seigi Choujin e no Michi"}],
["world-638","Ultimate Puzzle Games","",[],2005,null,"Telegames, Inc.","Telegames, Inc.",["NA"],{"NA":2005},{"NA":"Ultimate Puzzle Games"}],
["eu-792","Ultimate Spider-Man","",[],2005,null,"Vicarious Visions","Activision",["NA","EU"],{"NA":2005},{"EU":"Ultimate Spider-Man","NA":"Ultimate Spider-Man"}],
["world-639","Ultimate Winter Games","",[],2003,null,"Sproing","Telegames, Inc.",["NA"],{"NA":2003},{"NA":"Ultimate Winter Games"}],
["world-640","Ultra Keibitai: Monster Attack","",[],2004,null,"Rocket Company","Rocket Company",["JP"],{"JP":2004},{"JP":"Ultra Keibitai: Monster Attack"}],
["world-641","Unfabulous","",[],2006,null,"WayForward","THQ",["NA"],{"NA":2006},{"NA":"Unfabulous"}],
["eu-793","Uno & Skip-Bo","Uno / Skip-Bo",["Uno / Skip-Bo"],2006,null,"Black Lantern Studios","DSI Games ^{NA} / Jack of All Games ^{PAL}",["NA","EU"],{"NA":2006},{"EU":"Uno & Skip-Bo","NA":"Uno / Skip-Bo"}],
["eu-794","Uno 52","",[],2006,2007,"Black Lantern Studios","DSI Games ^{NA} / Zoo Digital Publishing ^{PAL}",["NA","EU"],{"NA":2006,"EU":2007},{"EU":"Uno 52","NA":"Uno 52"}],
["eu-795","Uno Free Fall","",[],2007,2007,"Black Lantern Studios","DSI Games ^{NA} / Zoo Digital Publishing ^{PAL}",["NA","EU"],{"EU":2007,"NA":2007},{"EU":"Uno Free Fall","NA":"Uno Free Fall"}],
["eu-796","Urban Yeti!","",[],2002,null,"Cave Barn","Telegames, Inc.",["NA","EU"],{"NA":2002},{"EU":"Urban Yeti!","NA":"Urban Yeti!"}],
["eu-797","The Urbz: Sims in the City","",["Les Urbz: Les Sims in the City","Die Urbz: Sims in the City","Los Urbz: Sims en la Ciudad","De Urbz: Sims in the City"],2004,null,"Griptonite Games","EA Games",["JP","NA","EU"],{"NA":2004},{"EU":"The Urbz: Sims in the City","NA":"The Urbz: Sims in the City"}],
["eu-798","V.I.P.","",[],2002,2002,"Planet Interactive","Ubisoft",["EU"],{"EU":2002},{"EU":"V.I.P."}],
["eu-799","Van Helsing","",[],2004,2004,"Saffire","Vivendi Universal Games",["NA","EU"],{"NA":2004,"EU":2004},{"EU":"Van Helsing","NA":"Van Helsing"}],
["world-642","Vattroller X","",[],2004,null,"Ganbarion","Bandai",["JP"],{"JP":2004},{"JP":"Vattroller X"}],
["world-643","VeggieTales: LarryBoy and the Bad Apple","",[],2006,null,"Crave","Crave",["NA"],{"NA":2006},{"NA":"VeggieTales: LarryBoy and the Bad Apple"}],
["world-644","V Master Cross","",[],2002,null,"Success","Success",["JP"],{"JP":2002},{"JP":"V Master Cross"}],
["eu-800","V-Rally 3","",[],2002,2002,"Velez & Dubail","Infogrames",["JP","NA","EU"],{"EU":2002,"NA":2002},{"EU":"V-Rally 3","NA":"V-Rally 3","JP":"V-Rally 3"}],
["eu-801","Virtua Tennis","",[],2002,2003,"Altron","THQ ^{NA} / Sega ^{PAL}",["NA","EU"],{"NA":2002,"EU":2003},{"EU":"Virtua Tennis","NA":"Virtua Tennis"}],
["eu-802","Virtual Kasparov","",[],2002,null,"Titus Interactive","Titus Interactive",["NA","EU"],{"NA":2002},{"EU":"Virtual Kasparov","NA":"Virtual Kasparov"}],
["eu-803","W.I.T.C.H.","",[],2005,2005,"Climax","Buena Vista Games",["EU"],{"EU":2005},{"EU":"W.I.T.C.H."}],
["eu-804","Wade Hixton's Counter Punch","",[],2004,null,"Inferno Games","Destination Software ^{NA} / Zoo Digital Publishing ^{PAL}",["NA","EU"],{"NA":2004},{"EU":"Wade Hixton's Counter Punch","NA":"Wade Hixton's Counter Punch"}],
["world-645","Wagamama * Fairy: Mirumo de Pon! DokiDoki Memorial Panic","",[],2005,null,"","Konami",["JP"],{"JP":2005},{"JP":"Wagamama * Fairy: Mirumo de Pon! DokiDoki Memorial Panic"}],
["world-646","Wagamama * Fairy: Mirumo de Pon! Hachinin no Toki no Yousei","",[],2003,null,"Jupiter Multimedia","Konami",["JP"],{"JP":2003},{"JP":"Wagamama * Fairy: Mirumo de Pon! Hachinin no Toki no Yousei"}],
["world-647","Wagamama * Fairy: Mirumo de Pon! Nazo no Kagi to Shinjitsu no Tobira","",[],2004,null,"Jupiter Multimedia","Konami",["JP"],{"JP":2004},{"JP":"Wagamama * Fairy: Mirumo de Pon! Nazo no Kagi to Shinjitsu no Tobira"}],
["world-648","Wagamama * Fairy: Mirumo de Pon! Ougon Maracas no Densetsu","",[],2002,null,"Jupiter Multimedia","Konami",["JP"],{"JP":2002},{"JP":"Wagamama * Fairy: Mirumo de Pon! Ougon Maracas no Densetsu"}],
["world-649","Wagamama * Fairy: Mirumo de Pon! Taisen Mahoudama","",[],2003,null,"","Konami",["JP"],{"JP":2003},{"JP":"Wagamama * Fairy: Mirumo de Pon! Taisen Mahoudama"}],
["world-650","Wagamama * Fairy: Mirumo de Pon! Yume no Kakera","",[],2004,null,"","Konami",["JP"],{"JP":2004},{"JP":"Wagamama * Fairy: Mirumo de Pon! Yume no Kakera"}],
["eu-805","Wakeboarding Unleashed Featuring Shaun Murray","",[],2003,null,"Small Rockets","Aspyr",["NA","EU"],{"NA":2003},{"EU":"Wakeboarding Unleashed Featuring Shaun Murray","NA":"Wakeboarding Unleashed Featuring Shaun Murray"}],
["world-651","Wan Wan Meitantei","",[],2003,null,"Culture Brain","Culture Brain",["JP"],{"JP":2003},{"JP":"Wan Wan Meitantei"}],
["world-652","Wanko de Kururin! Wankuru","",[],2004,null,"","MTO",["JP"],{"JP":2004},{"JP":"Wanko de Kururin! Wankuru"}],
["world-653","Wanko Mix: Chiwanko World","",[],2004,null,"","TDK Core",["JP"],{"JP":2004},{"JP":"Wanko Mix: Chiwanko World"}],
["world-654","Wan Nyan Doubutsu Byouin","",[],2003,null,"","TDK Core",["JP"],{"JP":2003},{"JP":"Wan Nyan Doubutsu Byouin"}],
["eu-806","Wario Land 4","",["Wario Land Advance"],2001,2001,"Nintendo R&D1","Nintendo",["JP","NA","EU","AU"],{"JP":2001,"EU":2001,"NA":2001},{"EU":"Wario Land 4","NA":"Wario Land 4","JP":"Wario Land Advance"}],
["eu-807","Wario Ware, Inc: Minigame Mania","WarioWare, Inc.: Mega Microgames!",["WarioWare, Inc.: Mega Microgames!","Made in Wario","Wario Ware, Inc.: Minigame Mania - Mega Mini-Jeux"],2003,2003,"Nintendo R&D1","Nintendo",["JP","NA","EU","AU"],{"JP":2003,"EU":2003,"NA":2003},{"EU":"Wario Ware, Inc: Minigame Mania","NA":"WarioWare, Inc.: Mega Microgames!","JP":"Made in Wario"}],
["world-655","WarioWare: Twisted!","",["Mawaru Made in Wario"],2004,null,"Intelligent Systems / Nintendo SPD","Nintendo",["JP","NA","AU"],{"JP":2004,"NA":2005},{"NA":"WarioWare: Twisted!","JP":"Mawaru Made in Wario"}],
["world-656","Watashi no MakeSalon","",[],2002,null,"","Ludic",["JP"],{"JP":2002},{"JP":"Watashi no MakeSalon"}],
["eu-808","Whac-A-Mole","",[],2005,null,"DC Studios","Activision Value",["NA","EU"],{"NA":2005},{"EU":"Whac-A-Mole","NA":"Whac-A-Mole"}],
["world-657","Whistle! Dai 37-kai Tokyo-to Chuugakkou Sougou Taiiku Soccer Taikai","",[],2003,null,"Intense","Konami",["JP"],{"JP":2003},{"JP":"Whistle! Dai 37-kai Tokyo-to Chuugakkou Sougou Taiiku Soccer Taikai"}],
["eu-809","Who Wants to Be a Millionaire?","",["Qui Veut Gagner des Millions","Wer Wird Millionar","Quien Quiere Ser Millonario","¿Quiere ser millonario? 50 por 15","Chi Vuol Essere Milionario","Weekend Miljonairs"],2002,2002,"Hothouse Creations","Zoo Digital Publishing",["EU","AU"],{"EU":2002},{"EU":"Who Wants to Be a Millionaire?"}],
["eu-810","Who Wants to Be a Millionaire? 2nd Edition","",[],2004,2004,"Hothouse Creations","Zoo Digital Publishing",["EU"],{"EU":2004},{"EU":"Who Wants to Be a Millionaire? 2nd Edition"}],
["eu-811","Who Wants to Be a Millionaire Junior Edition","",[],2005,2005,"Hothouse Creations","Zoo Digital Publishing",["EU"],{"EU":2005},{"EU":"Who Wants to Be a Millionaire Junior Edition"}],
["eu-812","The Wild Thornberrys: Chimp Chase","",["La Famille Delajungle: A la Poursuite de Darwin","Expedition der Stachelbeeren: Zoff im Zoo!"],2001,null,"Helixe","THQ",["NA","EU"],{"NA":2001},{"EU":"The Wild Thornberrys: Chimp Chase","NA":"The Wild Thornberrys: Chimp Chase"}],
["eu-813","The Wild Thornberrys Movie","",["La Famille Delajungle: Le Film"],2002,null,"HumanSoft","THQ",["NA","EU"],{"NA":2002},{"EU":"The Wild Thornberrys Movie","NA":"The Wild Thornberrys Movie"}],
["eu-814","The Wild","",["Tierisch Wild","Salvaje (The Wild)"],2006,null,"Climax","Buena Vista Games",["NA","EU"],{"NA":2006},{"EU":"The Wild","NA":"The Wild"}],
["eu-815","Die Wilden Fussball Kerle: Entscheidung im Teufelstopf","",[],2006,2006,"Morgen Studios","Kiddinx",["EU"],{"EU":2006},{"EU":"Die Wilden Fussball Kerle: Entscheidung im Teufelstopf"}],
["eu-816","Die Wilden Fussball Kerle: Gefahr im Wilde Kerle Land","",[],2007,2007,"","Kiddinx",["EU"],{"EU":2007},{"EU":"Die Wilden Fussball Kerle: Gefahr im Wilde Kerle Land"}],
["eu-817","Wing Commander: Prophecy","",[],2003,2003,"Raylight Studios","Destination Software",["NA","EU"],{"NA":2003,"EU":2003},{"EU":"Wing Commander: Prophecy","NA":"Wing Commander: Prophecy"}],
["eu-818","Wings","",[],2002,null,"Raylight Games","Cinemaware",["NA","EU"],{"NA":2002},{"EU":"Wings","NA":"Wings"}],
["eu-819","Winnie the Pooh's Rumbly Tumbly Adventure","",[],2005,2005,"Phoenix Studio","Ubisoft",["NA","EU"],{"NA":2005,"EU":2005},{"EU":"Winnie the Pooh's Rumbly Tumbly Adventure","NA":"Winnie the Pooh's Rumbly Tumbly Adventure"}],
["world-658","Winning Post for Game Boy Advance","",[],2001,null,"Koei","Koei",["JP"],{"JP":2001},{"JP":"Winning Post for Game Boy Advance"}],
["eu-820","Winter Sports","",["Winter Spiele"],2006,2006,"Independent Arts","East Entertainment Media",["EU"],{"EU":2006},{"EU":"Winter Sports"}],
["eu-821","WinX Club","",[],2005,null,"Rainbow Studios","Konami",["NA","EU"],{"NA":2005},{"EU":"WinX Club","NA":"WinX Club"}],
["eu-822","WinX Club: Quest for the Codex","",[],2006,null,"Powerhead Games","Konami",["NA","EU"],{"NA":2006},{"EU":"WinX Club: Quest for the Codex","NA":"WinX Club: Quest for the Codex"}],
["world-659","Wizardry Summoner","",[],2001,null,"Fupac","Media Rings",["JP"],{"JP":2001},{"JP":"Wizardry Summoner"}],
["eu-823","Wolfenstein 3D","",[],2002,null,"id Software","BAM! Entertainment",["NA","EU"],{"NA":2002},{"EU":"Wolfenstein 3D","NA":"Wolfenstein 3D"}],
["eu-824","Woody Woodpecker: Crazy Castle 5","Woody Woodpecker in Crazy Castle 5",["Woody Woodpecker in Crazy Castle 5"],2002,null,"Tantalus","Kemco",["JP","NA","EU"],{"NA":2003},{"EU":"Woody Woodpecker: Crazy Castle 5","NA":"Woody Woodpecker in Crazy Castle 5"}],
["world-660","Word Safari: The Friendship Totems","",[],2007,null,"GXB Interactive","Tomy Corporation",["NA"],{"NA":2007},{"NA":"Word Safari: The Friendship Totems"}],
["world-661","World Advance Soccer: Road to Win","",[],2001,null,"TOSE","Hands-On Entertainment",["JP"],{"JP":2001},{"JP":"World Advance Soccer: Road to Win"}],
["eu-825","World Championship Poker","",[],2004,2005,"Sensory Sweep","Crave",["NA","EU"],{"NA":2004,"EU":2005},{"EU":"World Championship Poker","NA":"World Championship Poker"}],
["eu-826","World Poker Tour","",[],2005,2006,"Backbone Emeryville","2K Sports",["NA","EU"],{"NA":2005,"EU":2006},{"EU":"World Poker Tour","NA":"World Poker Tour"}],
["world-662","Wi-El: World Soccer Winning Eleven","",[],2002,null,"KCET","Konami",["JP"],{"JP":2002},{"JP":"Wi-El: World Soccer Winning Eleven"}],
["eu-827","World Tennis Stars","",[],2004,null,"Awesome Developments","Ignition Entertainment",["NA","EU"],{},{"EU":"World Tennis Stars","NA":"World Tennis Stars"}],
["eu-828","Worms Blast","",[],2002,2002,"Fluid Studios","Ubisoft",["EU"],{"EU":2002},{"EU":"Worms Blast"}],
["eu-829","Worms World Party","",[],2002,null,"Fluid Studios","Ubisoft",["NA","EU"],{"NA":2002},{"EU":"Worms World Party","NA":"Worms World Party"}],
["eu-830","Pro Tennis WTA Tour","WTA Tour Tennis",["WTA Tour Tennis","WTA Tour Tennis Pocket"],2002,null,"Now Production","Konami",["JP","NA","EU"],{"NA":2002},{"EU":"Pro Tennis WTA Tour","NA":"WTA Tour Tennis","JP":"WTA Tour Tennis Pocket"}],
["eu-831","WWE Road to WrestleMania X8","",[],2002,null,"Natsume Co., Ltd.","THQ",["NA","EU"],{"NA":2002},{"EU":"WWE Road to WrestleMania X8","NA":"WWE Road to WrestleMania X8"}],
["eu-832","WWE Survivor Series","",[],2004,null,"Natsume Co., Ltd.","THQ",["NA","EU"],{"NA":2004},{"EU":"WWE Survivor Series","NA":"WWE Survivor Series"}],
["eu-833","WWF Road to WrestleMania","",[],2001,null,"Natsume Co., Ltd.","THQ",["NA","EU"],{"NA":2001},{"EU":"WWF Road to WrestleMania","NA":"WWF Road to WrestleMania"}],
["eu-834","X-Men 2: Wolverine's Revenge","X2: Wolverine's Revenge",["X2: Wolverine's Revenge","X-Men 2: La Vengeance de Wolverine"],2003,2003,"Vicarious Visions","Activision",["NA","EU"],{"NA":2003,"EU":2003},{"EU":"X-Men 2: Wolverine's Revenge","NA":"X2: Wolverine's Revenge"}],
["eu-835","X-Bladez: Inline Skater","",[],2002,2002,"The Code Monkeys","Crave",["NA","EU"],{"NA":2002,"EU":2002},{"EU":"X-Bladez: Inline Skater","NA":"X-Bladez: Inline Skater"}],
["eu-836","X-Men: Reign of Apocalypse","",[],2001,null,"Digital Eclipse","Activision",["NA","EU"],{"NA":2001},{"EU":"X-Men: Reign of Apocalypse","NA":"X-Men: Reign of Apocalypse"}],
["eu-837","X-Men: The Official Game","",["X-Men: Le Jeu Officiel","X-Men: El Videojuego Oficial","X-Men: Il Gioco Ufficiale"],2006,null,"WayForward","Activision",["NA","EU"],{"NA":2006},{"EU":"X-Men: The Official Game","NA":"X-Men: The Official Game"}],
["world-663","XS Moto","",[],2004,null,"DC Studios","XS Games",["NA"],{"NA":2004},{"NA":"XS Moto"}],
["eu-838","XXX","",[],2002,null,"Digital Eclipse","Activision",["NA","EU"],{"NA":2002},{"EU":"XXX","NA":"XXX"}],
["world-664","Yakyutuku Advance (Pro Yakyuu Team o Tsukurou! Advance)","",[],2002,null,"Smilebit","SEGA",["JP"],{"JP":2002},{"JP":"Yakyutuku Advance (Pro Yakyuu Team o Tsukurou! Advance)"}],
["eu-839","Yggdra Union","",[],2006,2007,"Sting Entertainment","Atlus",["JP","NA","EU"],{"JP":2006,"NA":2006,"EU":2007},{"EU":"Yggdra Union","NA":"Yggdra Union","JP":"Yggdra Union"}],
["eu-840","Yoshi's Universal Gravitation","Yoshi Topsy-Turvy",["Yoshi Topsy-Turvy","Yoshi no Banyuu Inryoku"],2004,2005,"Artoon","Nintendo",["JP","NA","EU"],{"JP":2004,"EU":2005,"NA":2005},{"EU":"Yoshi's Universal Gravitation","NA":"Yoshi Topsy-Turvy","JP":"Yoshi no Banyuu Inryoku"}],
["eu-841","Yoshi's Island: Super Mario Advance 3","",[],2002,2002,"Nintendo","Nintendo",["JP","NA","EU","AU"],{"JP":2002,"NA":2002,"EU":2002},{"EU":"Yoshi's Island: Super Mario Advance 3","NA":"Yoshi's Island: Super Mario Advance 3","JP":"Yoshi's Island: Super Mario Advance 3"}],
["world-665","Youkaidou","",[],2002,null,"Fuuki Co., Ltd.","Fuuki Co., Ltd.",["JP"],{"JP":2002},{"JP":"Youkaidou"}],
["eu-842","Yu Yu Hakusho: Spirit Detective","",[],2003,null,"Sensory Sweep","Atari",["NA","EU"],{"NA":2003},{"EU":"Yu Yu Hakusho: Spirit Detective","NA":"Yu Yu Hakusho: Spirit Detective"}],
["eu-843","Yu Yu Hakusho: Tournament Tactics","",[],2005,null,"Sensory Sweep","Atari",["NA","EU"],{"NA":2005},{"EU":"Yu Yu Hakusho: Tournament Tactics","NA":"Yu Yu Hakusho: Tournament Tactics"}],
["eu-844","Yu-Gi-Oh! Day of the Duelist: World Championship Tournament 2005","Yu-Gi-Oh! 7 Trials to Glory: World Championship Tournament 2005",["Yu-Gi-Oh! 7 Trials to Glory: World Championship Tournament 2005","Yu-Gi-Oh! Duel Monsters International 2","Yu-Gi-Oh! Le Jour du Duelliste: World Championship Tournament 2005","Yu-Gi-Oh! Der Tag des Duellanten: World Championship Tournament 2005","Yu-Gi-Oh! El Día del Duelo: World Championship Tournament 2005","Yu-Gi-Oh! Il Giorno del Duello: World Championship Tournament 2005"],2004,null,"Konami","Konami",["JP","NA","EU"],{"JP":2004},{"EU":"Yu-Gi-Oh! Day of the Duelist: World Championship Tournament 2005","NA":"Yu-Gi-Oh! 7 Trials to Glory: World Championship Tournament 2005","JP":"Yu-Gi-Oh! Duel Monsters International 2"}],
["eu-845","Yu-Gi-Oh! Destiny Board Traveler","",["Yu-Gi-Oh! Sugoroku no Sugoroku"],2004,null,"Konami Computer Entertainment Japan","Konami",["JP","NA","EU"],{"NA":2004},{"EU":"Yu-Gi-Oh! Destiny Board Traveler","NA":"Yu-Gi-Oh! Destiny Board Traveler","JP":"Yu-Gi-Oh! Sugoroku no Sugoroku"}],
["world-666","Yu-Gi-Oh! Duel Monsters 6: Expert 2","",[],2001,null,"Konami","Konami",["JP"],{"JP":2001},{"JP":"Yu-Gi-Oh! Duel Monsters 6: Expert 2"}],
["eu-846","Yu-Gi-Oh! Dungeon Dice Monsters","",[],2001,null,"Konami","Konami",["JP","NA","EU"],{"JP":2001},{"EU":"Yu-Gi-Oh! Dungeon Dice Monsters","NA":"Yu-Gi-Oh! Dungeon Dice Monsters","JP":"Yu-Gi-Oh! Dungeon Dice Monsters"}],
["eu-847","Yu-Gi-Oh! GX: Duel Academy","",["Yu-Gi-Oh! Duel Monsters GX: Mezase Duel King!"],2006,null,"Konami","Konami",["JP","NA","EU"],{"NA":2006},{"EU":"Yu-Gi-Oh! GX: Duel Academy","NA":"Yu-Gi-Oh! GX: Duel Academy","JP":"Yu-Gi-Oh! Duel Monsters GX: Mezase Duel King!"}],
["eu-848","Yu-Gi-Oh! Reshef of Destruction","",["Yu-Gi-Oh! Duel Monsters 8: Hametsu no Dai Jashin","Yu-Gi-Oh! Reshef le Destructeur","Yu-Gi-Oh! Reshef der Zerstörer","Yu-Gi-Oh! Reshef el Destructor","Yu-Gi-Oh! Reshef el Distruttore"],2003,null,"Konami","Konami",["JP","NA","EU"],{"NA":2003},{"EU":"Yu-Gi-Oh! Reshef of Destruction","NA":"Yu-Gi-Oh! Reshef of Destruction","JP":"Yu-Gi-Oh! Duel Monsters 8: Hametsu no Dai Jashin"}],
["world-667","Yu-Gi-Oh! The Eternal Duelist Soul","",["Yu-Gi-Oh! Duel Monsters 5: Expert 1"],2001,null,"Konami Computer Entertainment Japan","Konami",["JP","NA"],{"JP":2001,"NA":2002},{"NA":"Yu-Gi-Oh! The Eternal Duelist Soul","JP":"Yu-Gi-Oh! Duel Monsters 5: Expert 1"}],
["eu-849","Yu-Gi-Oh! The Sacred Cards","",["Yu-Gi-Oh! Duel Monsters 7: Kettou Toshi Densetsu","Yu-Gi-Oh! Dungeon Les Cartes Sacrées","Yu-Gi-Oh! Die Heiligen Karten","Yu-Gi-Oh! Las Cartas Sagradas","Yu-Gi-Oh! Le Carte Leggendarie"],2002,null,"Konami","Konami",["JP","NA","EU"],{"NA":2002},{"EU":"Yu-Gi-Oh! The Sacred Cards","NA":"Yu-Gi-Oh! The Sacred Cards","JP":"Yu-Gi-Oh! Duel Monsters 7: Kettou Toshi Densetsu"}],
["eu-850","Yu-Gi-Oh! Ultimate Masters Edition - World Championship Tournament 2006","Yu-Gi-Oh! Ultimate Masters: World Championship Tournament 2006",["Yu-Gi-Oh! Ultimate Masters: World Championship Tournament 2006","Yu-Gi-Oh! Duel Monsters Expert 2006"],2006,null,"Konami","Konami",["JP","NA","EU"],{"NA":2006},{"EU":"Yu-Gi-Oh! Ultimate Masters Edition - World Championship Tournament 2006","NA":"Yu-Gi-Oh! Ultimate Masters: World Championship Tournament 2006","JP":"Yu-Gi-Oh! Duel Monsters Expert 2006"}],
["eu-851","Yu-Gi-Oh! World Championship Tournament 2004","",["Yu-Gi-Oh! Duel Monsters Expert 3"],2004,null,"Konami","Konami",["JP","NA","EU"],{"NA":2004},{"EU":"Yu-Gi-Oh! World Championship Tournament 2004","NA":"Yu-Gi-Oh! World Championship Tournament 2004","JP":"Yu-Gi-Oh! Duel Monsters Expert 3"}],
["eu-852","Yu-Gi-Oh! Worldwide Edition: Stairway to the Destined Duel","",[],2003,null,"KCEJ","Konami",["JP","NA","EU"],{"NA":2003},{"EU":"Yu-Gi-Oh! Worldwide Edition: Stairway to the Destined Duel","NA":"Yu-Gi-Oh! Worldwide Edition: Stairway to the Destined Duel","JP":"Yu-Gi-Oh! Worldwide Edition: Stairway to the Destined Duel"}],
["world-668","Yuushun Rhapsody","",[],2001,null,"TOSE","Capcom",["JP"],{"JP":2001},{"JP":"Yuushun Rhapsody"}],
["world-669","Yuujou no Victory Goal 4v4 Arashi: Get the Goal!","",[],2001,null,"Konami","Konami",["JP"],{"JP":2001},{"JP":"Yuujou no Victory Goal 4v4 Arashi: Get the Goal!"}],
["world-670","Yuurei Yashiki No Nijuuyon Jikan","",[],2002,null,"Global A","Global A",["JP"],{"JP":2002},{"JP":"Yuurei Yashiki No Nijuuyon Jikan"}],
["eu-853","Zapper: One Wicked Cricket","",[],2002,2003,"Atomic Planet","Infogrames",["NA","EU"],{"NA":2002,"EU":2003},{"EU":"Zapper: One Wicked Cricket","NA":"Zapper: One Wicked Cricket"}],
["world-671","Zen-Nippon Shounen Soccer Taikai 2: Mezase Nippon Ichi!","",[],2002,null,"Boom","Success",["JP"],{"JP":2002},{"JP":"Zen-Nippon Shounen Soccer Taikai 2: Mezase Nippon Ichi!"}],
["world-672","Zero One","",[],2003,null,"Fuuki Co., Ltd.","Fuuki Co., Ltd.",["JP"],{"JP":2003},{"JP":"Zero One"}],
["world-673","Zero One SP","",[],2004,null,"Fuuki Co., Ltd.","Fuuki Co., Ltd.",["JP"],{"JP":2004},{"JP":"Zero One SP"}],
["world-674","Zettai Zetsumei Dangerous Jiisan: Shijou Saikyou no Dogeza","",[],2003,null,"Rokumendo","Kids Station",["JP"],{"JP":2003},{"JP":"Zettai Zetsumei Dangerous Jiisan: Shijou Saikyou no Dogeza"}],
["world-675","Zettai Zetsumei Dangerous Jiisan 2: Naki no Ikkai","",[],2004,null,"Rokumendo","Kids Station",["JP"],{"JP":2004},{"JP":"Zettai Zetsumei Dangerous Jiisan 2: Naki no Ikkai"}],
["world-676","Zettai Zetsumei Dangerous Jiisan 3: Hateshinaki Mamonogatari","",[],2004,null,"Rokumendo","Kids Station",["JP"],{"JP":2004},{"JP":"Zettai Zetsumei Dangerous Jiisan 3: Hateshinaki Mamonogatari"}],
["world-677","Zettai Zetsumei Dangerous Jiisan Tsuu: Ikari no Oshioki Blues","",[],2004,null,"Rokumendo","Kids Station",["JP"],{"JP":2004},{"JP":"Zettai Zetsumei Dangerous Jiisan Tsuu: Ikari no Oshioki Blues"}],
["eu-854","Zidane: Football Generation 2002","",[],2002,2002,"Aqua Pacific","Cryo Interactive",["EU"],{"EU":2002},{"EU":"Zidane: Football Generation 2002"}],
["eu-855","Zoey 101","",[],2007,null,"Barking Lizards","THQ",["NA","EU"],{"NA":2007},{"EU":"Zoey 101","NA":"Zoey 101"}],
["world-678","Zoids Legacy","",["Zoids Saga II"],2004,null,"Amedio","Atari SA",["JP","NA"],{"NA":2004},{"NA":"Zoids Legacy","JP":"Zoids Saga II"}],
["world-679","Zoids Saga","",[],2001,null,"Amedio","Tomy Corporation",["JP"],{"JP":2001},{"JP":"Zoids Saga"}],
["world-680","Zoids Saga: Fuzors","",[],2004,null,"Amedio","Tomy Corporation",["JP"],{"JP":2004},{"JP":"Zoids Saga: Fuzors"}],
["eu-856","Zone of the Enders: The Fist of Mars","",["Zone of the Enders: 2173 Testament"],2001,null,"Sunrise Interactive","Konami",["JP","NA","EU"],{"NA":2001},{"EU":"Zone of the Enders: The Fist of Mars","NA":"Zone of the Enders: The Fist of Mars","JP":"Zone of the Enders: 2173 Testament"}],
["eu-857","ZooCube","",[],2002,null,"PuzzleKings, Graphic State","Acclaim Entertainment",["JP","NA","EU"],{"JP":2002},{"EU":"ZooCube","NA":"ZooCube","JP":"ZooCube"}],
["eu-858","Zooo: Action Puzzle Game","",["Minna no Soft Series: Zooo"],2003,2005,"Buddiez, Inc.","Success ^{JP} Ignition Entertainment ^{PAL}",["JP","EU"],{"JP":2003,"EU":2005},{"EU":"Zooo: Action Puzzle Game","JP":"Minna no Soft Series: Zooo"}]
].map(([id,title,original,aliases,year,euYear,developer,publisher,regions,years,localTitles])=>({id,title,original:original||title,aliases,year,euYear,developer,publisher,regions,years,localTitles}));

// Initial editorial enrichment. Original descriptions for selected titles.
const EU_OWNED_GAMEPLAY={
 "eu-554":"RPG au tour par tour : le joueur compose une équipe de six Pokémon, alterne attaques et changements de créature selon leurs types, et explore Hoenn par routes, grottes et zones maritimes. Capture, entraînement, évolution et échanges structurent la progression ; la Zone de Combat prolonge le jeu avec des défis aux règles différentes.",
 "eu-555":"Exploration de Kanto en vue de dessus, capture de Pokémon et formation d'une équipe de six. Les combats opposent des créatures aux types et attaques différents, au tour par tour. Les badges débloquent la progression et les Îles Sevii offrent des zones supplémentaires après l'aventure principale.",
 "eu-556":"Remake de Pokémon Vert/Bleu avec progression à travers les arènes de Kanto. Les affrontements au tour par tour reposent sur les types, les statistiques et les quatre attaques de chaque Pokémon ; certaines espèces sont propres à cette version et peuvent s'obtenir dans l'autre par échange.",
 "eu-560":"Le joueur parcourt Hoenn, remplit le Pokédex et affronte les champions d'arène. Les combats introduisent notamment les duels à deux contre deux ; l'entraînement, les talents, les natures, les baies et les concours Pokémon enrichissent la gestion de l'équipe.",
 "eu-221":"Action en 2D : Goku franchit des niveaux à défilement horizontal en sautant, en frappant et en utilisant ses techniques d'énergie. Les combats contre des adversaires importants adoptent une présentation de duel distincte ; des modes annexes et personnages déblocables prolongent l'aventure.",
 "eu-400":"Exploration par zones vues de dessus, donjons remplis d'énigmes et combats en temps réel à l'épée. Link utilise son bonnet magique pour rapetisser, accéder à des passages cachés et observer le décor sous un autre angle. Les nouveaux objets permettent de revenir dans des zones déjà traversées.",
 "eu-214":"Jeu de tir à la première personne : le joueur explore des cartes en cherchant clés, munitions, protections et sorties, tout en combattant des monstres. L'anticipation des embuscades, les déplacements latéraux et la gestion des armes sont essentiels.",
 "eu-213":"Le joueur traverse des niveaux labyrinthiques en vue subjective, collecte armes, munitions et clés d'accès, et combat les créatures en temps réel. Les secrets, la gestion de la santé et le choix de l'arme adaptée à chaque situation déterminent la réussite.",
 "eu-468":"Exploration interconnectée d'une station orbitale, combats en vue latérale et acquisition progressive d'améliorations pour l'armure de Samus. Les nouvelles capacités débloquent des passages, tandis que certaines rencontres avec le SA-X encouragent la fuite et l'évitement.",
 "eu-730":"Combat en duel en deux dimensions : coups normaux, attaques spéciales, projections, garde et enchaînements varient avec chaque combattant. L'apprentissage des distances, des commandes et des ouvertures est central ; le jeu adapte les commandes au nombre de boutons de la GBA.",
 "eu-806":"Wario traverse des niveaux d'action-plateformes remplis de trésors et d'énigmes. Certaines attaques ennemies provoquent des transformations utiles pour surmonter les obstacles. Après avoir activé un mécanisme, le joueur doit revenir à l'entrée avant la fin d'un compte à rebours.",
 "eu-724":"Adaptation de Super Mario Bros. 2 : Mario, Luigi, Peach et Toad ont des aptitudes différentes au saut et au maniement d'objets. Au lieu d'éliminer la plupart des ennemis en leur sautant dessus, le joueur peut les soulever et les lancer. Exploration et secrets complètent la progression par niveaux.",
 "eu-726":"Adaptation de Super Mario World. Le joueur parcourt une carte de niveaux, trouve des sorties secrètes, utilise les transformations de Mario et monte Yoshi. Certains itinéraires et mondes bonus ne se débloquent qu'en découvrant des passages cachés.",
 "eu-841":"Yoshi transporte Bébé Mario et protège celui-ci lors des parcours. Il avale les ennemis, fabrique des œufs et les lance pour actionner des mécanismes ou atteindre des cibles. Les pièces rouges, fleurs et étoiles encouragent une exploration minutieuse de chaque niveau.",
 "eu-725":"Adaptation de Super Mario Bros. 3 : succession de mondes, niveaux à défilement horizontal et transformations telles que la queue de raton laveur. Une réserve d'objets utilisables sur la carte, les passages secrets et les niveaux spéciaux enrichissent les possibilités.",
 "eu-427":"Courses pseudo-3D avec dérapages, accélérations, objets offensifs et défensifs. La maîtrise des trajectoires et de la vitesse en virage compte autant que l'usage des bonus. Les coupes, contre-la-montre et circuits supplémentaires prolongent le jeu.",
 "eu-222":"Action-RPG en vue du dessus : Goku progresse à travers des zones inspirées du manga, affronte les ennemis en temps réel et développe ses statistiques. Des quêtes et dialogues relient les combats, et les techniques de ki complètent les attaques physiques.",
 "eu-676":"Action-plateformes à défilement latéral : Spider-Man évolue dans des décors urbains, escalade des murs, utilise sa toile pour se déplacer et immobiliser ses adversaires. Il cherche des améliorations et affronte des boss issus de l'univers Marvel.",
 "eu-836":"Beat ’em all en vue latérale : le joueur choisit un X-Man et traverse des séries de combats contre les sbires d'Apocalypse. Les héros ont des attaques et pouvoirs propres ; les affrontements de fin de niveau imposent d'adapter les techniques au boss.",
 "eu-127":"Adaptation du jeu d'arcade : Pac-Man parcourt des labyrinthes en avalant les pac-gommes tout en évitant les fantômes. Les super pac-gommes inversent temporairement la poursuite ; la mémorisation des trajectoires et l'anticipation deviennent déterminantes.",
};
const EU_EDITORIAL = {
 "world-433":["RPG / JRPG","Lucas grandit sur les îles de Nulle Part, dans une communauté qui vit loin des bouleversements du monde moderne. Une série de drames et l'arrivée d'une force étrangère transforment sa vie et celle de sa famille. L'aventure suit plusieurs protagonistes avant de revenir à Lucas.","Le joueur explore des villages et des paysages en vue de dessus, enchaîne les dialogues et gère une équipe. Les combats au tour par tour associent attaques physiques, pouvoirs PSI, soins et objets ; presser la commande au rythme de la musique permet d'enchaîner des coups. La jauge de vie diminue progressivement, ce qui laisse parfois le temps de sauver un allié."],
 "world-208":["RPG tactique","Roy, fils d'Eliwood, prend la tête d'une armée sur le continent d'Elibe. Alors que le royaume de Bern lance une campagne de conquête, il cherche à réunir ses alliés et à découvrir les origines de la menace qui pèse sur les peuples du continent.","Les combats se déroulent au tour par tour sur des cartes quadrillées. Chaque unité possède une classe, une portée de déplacement et des armes dont le triangle détermine les avantages. Le recrutement, la progression, les promotions et les soutiens permettent de construire une armée ; perdre un personnage au combat peut être irréversible."],
 "world-155":["Action-plateformes 2D","Jill pilote un engin de forage et part récupérer une pierre précieuse de sa famille. Les étapes mêlent affrontements, exploration et utilisation inventive de sa foreuse dans des décors variés.","La foreuse sert à briser certains obstacles, à combattre et à franchir des passages. Des engrenages trouvés dans les niveaux permettent de monter en puissance à condition de déclencher le changement au bon moment ; inverser la rotation aide à reculer ou à se dégager. Le joueur doit donc maîtriser les commandes aussi bien que les sauts."],
 "world-179":["Course futuriste","Les pilotes de F-Zero participent à des courses futuristes sur des pistes où la vitesse et les trajectoires déterminent l'issue de la compétition. Le jeu privilégie le championnat et la maîtrise des circuits, sans intrigue centrale.","Les machines antigravité exigent une gestion précise des virages et des accélérations. La jauge d'énergie impose un compromis entre l'usage des turbos et les risques liés aux collisions. Un éditeur de circuits permet également de créer ses propres pistes, au-delà des parcours proposés."],
 "world-508":["Rythme / Mini-jeux","Sans récit continu, le jeu enchaîne des situations humoristiques et de petites scènes autonomes : le joueur doit par exemple reproduire des mouvements, suivre des gestes ou réagir à de brèves séquences musicales.","Chaque épreuve repose sur la régularité des commandes par rapport à la musique. Il faut écouter attentivement les signaux sonores, anticiper les temps forts et parfois s'affranchir des indices visuels. Les mini-jeux sont ensuite combinés dans des remixes qui mélangent plusieurs mécaniques rythmiques."],
 "world-578":["Action-RPG","Un jeune apprenti forgeur souhaite suivre la voie de son père défunt et devenir un maître artisan. Un tournoi organisé au sein de sa communauté motive son apprentissage, mais sa quête le conduit aussi à explorer des lieux peuplés de créatures et à nouer de nouvelles relations.","L'exploration, les dialogues et la collecte de ressources alternent avec des combats en temps réel. Le joueur forge ses armes à partir des matériaux trouvés, expérimente différentes familles d'équipement et surveille leur résistance. Le choix du matériel et l'apprentissage des techniques de fabrication jouent un rôle central."],
 "world-655":["Micro-jeux / Contrôle par mouvement","Wario et ses amis proposent des séries de défis extravagants. Des saynètes indépendantes servent de prétexte à de brefs jeux de réflexes et d'adresse, dans lesquels la manière d'orienter la console devient l'élément principal.","La cartouche contient un capteur de rotation qui détecte les mouvements du joueur. Les micro-jeux demandent de faire pivoter ou incliner la console au bon moment, parfois en combinant cette action avec les boutons. Les défis s'enchaînent de plus en plus vite et débloquent d'autres activités."],

 "eu-009":["Stratégie au tour par tour","Les nations d'Orange Star, Blue Moon, Green Earth et Yellow Comet sont entraînées dans une guerre dont les causes cachent un adversaire commun. Le joueur mène les commandants d'Orange Star à travers une succession de batailles.","Chaque carte se joue sur une grille. Il faut produire des unités dans les bases, capturer des villes pour financer son armée et combiner blindés, infanterie, artillerie et aviation. Les commandants possèdent des pouvoirs distincts ; terrain, ravitaillement et visibilité influencent les décisions."],
 "eu-010":["Stratégie au tour par tour","L'armée Black Hole revient menacer les nations de Wars World. Les anciens rivaux doivent repousser ses forces, détruire ses installations et reconquérir leurs territoires.","Les missions alternent gestion de ressources, production et manœuvres sur une grille. Les nouveaux commandants, les super-pouvoirs et le néotank renouvellent les affrontements ; certaines cartes imposent des objectifs spécifiques plutôt que la simple destruction de l'ennemi."],
 "eu-106":["Metroidvania / Action-RPG","En 2035, Soma Cruz et Mina se retrouvent mystérieusement dans le château de Dracula pendant une éclipse. Soma découvre que les créatures du château lui transmettent leurs pouvoirs et cherche à comprendre son lien avec ce lieu.","Exploration libre d'un château interconnecté, combats à l'arme blanche et acquisition d'âmes de monstres. Ces âmes confèrent des attaques, transformations ou améliorations ; les nouvelles capacités ouvrent progressivement des passages jusque-là inaccessibles."],
 "eu-107":["Metroidvania / Action-RPG","Le jeune chasseur de vampires Nathan Graves pénètre dans le château de Dracula pour sauver son maître. Il doit affronter les créatures qui le peuplent avant la résurrection du comte.","Le fouet est l'arme principale. On explore les salles, combat les boss, accumule de l'expérience et trouve des cartes magiques ; associer deux cartes permet de créer des effets de combat et d'adapter ses pouvoirs."],
 "eu-108":["Metroidvania / Action-RPG","Juste Belmont et Maxim entrent dans un château mystérieux afin de retrouver leur amie Lydie, disparue. Deux versions du château et d'étranges souvenirs brouillent la nature de leur quête.","Exploration en deux dimensions, maniement du fouet, sous-armes et magie obtenue en combinant des livres et objets. Les deux états du château multiplient les chemins ; la progression dépend des capacités acquises, des passages cachés et des boss."],
 "eu-258":["Course futuriste","Des pilotes s'affrontent à très haute vitesse dans des compétitions où les enjeux du championnat se mêlent aux rivalités du monde de F-Zero. Le jeu propose notamment des scénarios centrés sur plusieurs pilotes.","Les véhicules antigravité négocient des virages serrés et des zones dangereuses. Le turbo consomme une réserve liée à l'intégrité de la machine ; le joueur doit arbitrer entre vitesse, trajectoire et récupération d'énergie."],
 "eu-259":["Course futuriste","Une nouvelle génération de pilotes dispute des grands prix sur des circuits futuristes, dans l'univers de F-Zero. Le championnat est au cœur du jeu, plutôt qu'une intrigue narrative.","Les courses utilisent une perspective pseudo-3D. Chaque machine possède ses propres caractéristiques d'accélération, de vitesse et de tenue de route ; le freinage, les sauts et les turbos doivent être maîtrisés pour rester sur la piste."],
 "eu-274":["RPG tactique","Des enfants sont transportés dans Ivalice, un monde magique où leurs rêves prennent forme. Marche cherche à revenir dans le monde réel, alors que ses amis ont de bonnes raisons de vouloir rester.","Escarmouches au tour par tour sur des terrains quadrillés en perspective isométrique. Les membres du clan changent de métiers, apprennent des compétences grâce aux équipements et doivent respecter les lois propres à chaque bataille."],
 "eu-278":["RPG tactique","Lyn, Eliwood et Hector se retrouvent entraînés dans des complots qui menacent le continent d'Elibe. Leur quête mêle rivalités politiques, disparitions mystérieuses et menace liée aux dragons.","On déplace des unités une par une sur une carte quadrillée. Le triangle des armes, le terrain, les classes et leurs promotions orientent la stratégie. Une unité vaincue disparaît définitivement de l'armée dans le mode normal du jeu."],
 "eu-279":["RPG tactique","Eirika et Ephraim, héritiers de Renais, sont séparés lorsque l'empire de Grado envahit leur royaume. Ils cherchent à comprendre la trahison de ce voisin autrefois allié et à sauver les pierres sacrées de Magvel.","Les batailles reposent sur le placement, les affinités d'armes et la progression des classes. Une carte du monde permet de choisir des étapes et de réaliser des combats facultatifs pour entraîner l'armée ; certaines promotions proposent plusieurs voies."],
 "eu-304":["RPG / JRPG","Vlad et ses compagnons quittent leur village après un incident qui menace les sceaux protégeant l'Alchimie. Leur voyage à travers Weyard vise à empêcher que les phares élémentaires soient rallumés par leurs adversaires.","Combats au tour par tour, magie de Psynergie et créatures élémentaires appelées Djinn. Les Djinn modifient les classes et permettent des invocations ; les pouvoirs psychiques servent aussi à résoudre des énigmes et à manipuler le décor hors combat."],
 "eu-305":["RPG / JRPG","L'aventure reprend sous un autre point de vue : le groupe de Pavel poursuit la quête des phares, tandis que le danger qui pèse sur Weyard devient plus clair. Le voyage révèle progressivement pourquoi le retour de l'Alchimie est si controversé.","Exploration d'un monde plus vaste, navigation maritime, énigmes fondées sur la Psynergie et combats au tour par tour. La gestion des Djinn et des invocations est centrale ; les données du premier épisode peuvent être transférées."],
 "eu-383":["Plateformes 2D","Les habitants de Dream Land sont privés de leurs rêves après que la Baguette Étoile a été brisée. Kirby entreprend d'en réunir les fragments et de découvrir la véritable menace derrière ces événements.","Kirby saute, plane, aspire les ennemis et copie leurs pouvoirs. Les niveaux sont organisés en mondes avec boss et passages secrets ; les transformations permettent d'aborder différemment les obstacles et les combats."],
 "eu-384":["Plateformes 2D / Exploration","Une menace venue du monde des miroirs divise Kirby en quatre personnages. Ils explorent un royaume non linéaire afin de réunir les fragments du miroir et de délivrer le monde de son emprise.","Contrairement aux épisodes linéaires, les salles forment un réseau d'embranchements et de portes. Les capacités copiées débloquent des passages ; Kirby peut appeler ses doubles à l'aide et le jeu permet aussi une coopération par connexion de consoles."],
 "eu-425":["RPG / JRPG","Lorsque la voix de la princesse Peach est dérobée, Mario et Luigi quittent le Royaume Champignon pour le royaume de Végésia. Ils y affrontent Graguémona et ses complices tout en découvrant une multitude de personnages et de situations comiques.","Le joueur contrôle les deux frères avec des commandes distinctes. Les combats au tour par tour intègrent des actions minutées pour attaquer et esquiver ; sauts combinés, marteaux et autres techniques résolvent des énigmes en exploration."],
 "eu-469":["Metroidvania","Samus Aran reçoit pour mission d'infiltrer la planète Zèbes et d'arrêter les Pirates de l'espace avant qu'ils exploitent les Métroïdes. Le récit reprend la première aventure de la série tout en ajoutant un épisode après l'affrontement principal.","Exploration non linéaire en 2D, collecte de missiles et de réserves d'énergie, capacités débloquant de nouveaux itinéraires. Une section inédite met l'accent sur l'infiltration et l'évitement plutôt que sur l'arsenal habituel."],
 "eu-667":["Plateformes 2D","Sonic et ses amis tentent de faire échouer les plans du docteur Eggman, à travers des zones colorées inspirées des premiers épisodes de la série.","Niveaux rapides à défilement horizontal, anneaux, boucles et chemins alternatifs. Sonic, Tails, Knuckles et Amy possèdent des capacités propres qui changent la façon d'explorer les stages."],
 "eu-668":["Plateformes 2D","Eggman capture plusieurs amis de Sonic. Le hérisson part les libérer à travers une succession de zones où vitesse et réflexes jouent un rôle majeur.","Course et sauts à grande vitesse, rampes, figures aériennes et affrontements contre des boss. La collecte d'objets spéciaux permet d'accéder aux épreuves bonus ; plusieurs personnages jouables se débloquent."],
 "eu-669":["Plateformes 2D","La planète est fragmentée par Eggman. Sonic et ses alliés s'unissent par paires pour traverser les zones et empêcher le savant d'imposer son plan.","Le joueur forme un duo parmi les personnages disponibles. Selon l'association, attaques, mobilité et aptitudes coopératives changent. Les zones sont reliées par des espaces centraux et offrent des chemins et objets cachés."],
 "eu-270":["RPG / JRPG","Deux aventures historiques de Final Fantasy sont réunies : quatre guerriers de la lumière rétablissent l'équilibre des cristaux, puis de jeunes rebelles s'opposent à un empire conquérant dans le second jeu.","Les deux RPG mêlent exploration, donjons et combats au tour par tour. Le premier s'appuie sur le choix de classes ; le second sur la progression des attributs et des compétences par leur utilisation. La compilation GBA ajoute du contenu facultatif."],
 "eu-271":["RPG / JRPG","Cecil, chevalier noir au service de Baron, remet en question les ordres de son roi. Sa quête de rédemption le conduit avec ses compagnons à affronter une menace qui dépasse les conflits entre royaumes.","Équipe de personnages aux compétences définies, explorations de donjons et combats utilisant l'Active Time Battle. La composition de l'équipe change au fil du récit et la version GBA inclut des défis supplémentaires."],
 "eu-272":["RPG / JRPG","Quatre voyageurs sont réunis par la disparition des cristaux élémentaires qui protègent le monde. Ils cherchent à empêcher la libération d'Exdeath et découvrent peu à peu l'histoire des mondes qu'ils parcourent.","Les personnages changent librement de métier et peuvent combiner des capacités apprises dans différentes classes. Le système Active Time Battle dynamise les combats ; l'expérimentation des combinaisons fait partie du défi."],
 "eu-273":["RPG / JRPG","Dans un monde où une civilisation industrielle exploite la magie, Terra rencontre une résistance qui s'oppose à l'Empire. Le destin d'un vaste groupe de personnages se croise alors que Kefka menace l'équilibre du monde.","Combats Active Time Battle, compétences propres à chaque héros et acquisition de sorts grâce aux Espers. La structure évolue d'un récit relativement linéaire vers une exploration plus ouverte ; la version GBA ajoute notamment un donjon."],
};

// GBA Museum 3.3 — unified three-region catalogue. Existing EU IDs and cache keys remain stable.
const EU_LIST_SOURCE='https://en.wikipedia.org/wiki/List_of_Game_Boy_Advance_games';
const EU_OWNED={'001':'eu-554','002':'eu-555','003':'eu-556','004':'eu-560','005':'eu-221','006':'eu-400','007':'eu-214','008':'eu-213','009':'eu-468','010':'eu-730','011':'eu-806','012':'eu-724','013':'eu-726','014':'eu-841','015':'eu-725','016':'eu-427','017':'eu-222','018':'eu-676','019':'eu-678','020':'eu-836','021':'eu-347','022':'eu-061','023':'eu-566','024':'eu-416','025':'eu-418','026':'eu-503','027':'eu-237','028':'eu-327','029':'eu-673','030':'eu-127','032':'eu-266','033':'world-212','034':'world-213','035':'world-470','036':'world-448','037':'world-449','038':'world-447','039':'world-655','040':'eu-742','041':'eu-094'};
const GBA_BY_ID=new Map(GBA_CATALOGUE.map(c=>[c.id,c]));
const GBA_ZONES=['EU','JP','NA'];
const GBA_ZONE_LABEL={EU:'Europe / PAL',JP:'Japon',NA:'USA / Amérique du Nord'};
const GBA_ZONE_SHORT={EU:'EUR',JP:'JPN',NA:'USA'};
const GBA_ZONE_PERSONAL={EU:'Europe',JP:'Japon',NA:'USA'};
const GBA_ZONE_QUERY={EU:'eu',JP:'jp',NA:'usa'};
const gbaZones=c=>GBA_ZONES.filter(z=>c.regions.includes(z));
const gbaPersonalZone=g=>({Europe:'EU',France:'EU',Japon:'JP',USA:'NA'})[g.region]||null;
const gbaRegionLabel=g=>g.region||'Région à vérifier';
const euNorm=s=>clean(s).replace(/[^a-z0-9]/g,'');
const euNames=c=>[c.title,c.original,...c.aliases,...Object.values(c.localTitles||{})].map(euNorm);
const euMatches=g=>{
 if(g.catalogueId&&GBA_BY_ID.has(g.catalogueId))return g.catalogueId;
 if(EU_OWNED[g.id])return EU_OWNED[g.id];
 const zone=gbaPersonalZone(g),keys=[g.title,g.pcTitle,g.ebayQuery].map(euNorm).filter(x=>x.length>3);
 const matches=GBA_CATALOGUE.filter(c=>(!zone||c.regions.includes(zone))&&euNames(c).some(n=>keys.includes(n)));
 return matches.length===1?matches[0].id:null;
};
const euOwnership=new Map();
for(const g of allGames){const id=euMatches(g);if(id){const list=euOwnership.get(id)||[];list.push(g);euOwnership.set(id,list)}}
const euOwnedList=c=>euOwnership.get(c.id)||[];
const euOwned=c=>euOwnedList(c)[0];
const euBase=c=>{
 const owned=euOwned(c), e=EU_EDITORIAL[c.id];
 return {genre:owned?genreTypes(owned)[0]:e?.[0]||'',synopsis:owned?.synopsis||e?.[1]||'',gameplay:e?.[2]||EU_OWNED_GAMEPLAY[c.id]||owned?.desc||'',image:owned?.image||'',owned};
};
const gbaZoneFromQuery=q=>({eu:'EU',jp:'JP',usa:'NA',na:'NA'})[q]||'';
const gbaCatalogueURL=z=>'?catalogue='+(GBA_ZONE_QUERY[z]||'world');
const gbaZoneChips=c=>gbaZones(c).map(z=>'<span class="score-chip" title="'+esc(GBA_ZONE_LABEL[z])+'">'+esc(GBA_ZONE_SHORT[z])+'</span>').join('');
const gbaYear=c=>c.year?String(c.year):'—';
const gbaYearLabel=(c,z)=>z?(c.years[z]?String(c.years[z]):gbaYear(c)+'*'):gbaYear(c);
const gbaReleaseRows=c=>gbaZones(c).map(z=>'<div class="gba-release-row"><div><strong>'+esc(GBA_ZONE_LABEL[z])+'</strong><p class="tiny muted">'+(c.localTitles[z]?esc(c.localTitles[z]):'Titre local non renseigné')+'</p></div><div style="text-align:right"><strong>'+esc(c.years[z]||'—')+'</strong><p class="tiny muted">'+(c.years[z]?'Année renseignée':'Date non renseignée')+'</p></div></div>').join('');
const EU_CACHE_KEY='gbaMuseum.eu.enrichment.v1';
let euCache=read(EU_CACHE_KEY,{});
if(!euCache||typeof euCache!=='object'||Array.isArray(euCache))euCache={};
const euCached=c=>euCache[c.id]||{};
function euStore(c,data){euCache={...euCache,[c.id]:data};save(EU_CACHE_KEY,euCache)}
const euGenre=c=>euBase(c).genre||euCached(c).genres?.[0]||'';
const euWikiSearch=c=>'https://en.wikipedia.org/w/index.php?search='+encodeURIComponent(c.original+' Game Boy Advance');
const euApi=async(host,params)=>{
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{
 const u='https://'+host+'/w/api.php?'+new URLSearchParams({...params,origin:'*',format:'json',formatversion:'2'});
 const r=await fetch(u,{signal:controller.signal,credentials:'omit'});
 if(!r.ok)throw Error('HTTP '+r.status); const data=await r.json();if(data.error)throw Error(data.error.code);return data;
 }finally{clearTimeout(timer)}
};
const euPlain=s=>String(s||'').replace(/\s+/g,' ').trim();
const euPlatform=p=>/game\s*boy\s*advance|\bGBA\b/i.test(p.extract||'');
const euTitleCore=s=>euNorm(String(s||'').replace(/\s*\((?:[^)]*(?:video game|jeu vidéo|game boy advance|\d{4})[^)]*)\)\s*$/i,''));
function euAccept(c,p){
 if(!p||p.missing||p.pageprops?.disambiguation!==undefined||!euPlatform(p))return false;
 const names=euNames(c),match=names.includes(euTitleCore(p.title));
 // Never choose a different sequel merely because the search engine ranks it highly.
 return match;
}
const euWikiProps={prop:'info|extracts|langlinks|pageimages|pageprops',inprop:'url',exintro:'1',explaintext:'1',exlimit:'5',lllang:'fr',lllimit:'1',piprop:'thumbnail|name',pithumbsize:'400',pilicense:'free',redirects:'1'};
async function euFind(c){
 const req=await euApi('en.wikipedia.org',{action:'query',...euWikiProps,titles:[...new Set([c.original,c.title,c.original+' (video game)',c.original+' (Game Boy Advance game)',...c.aliases])].slice(0,5).join('|')});
 let pg=(req.query?.pages||[]).find(p=>euAccept(c,p));
 if(!pg){
  const res=await euApi('en.wikipedia.org',{action:'query',...euWikiProps,generator:'search',gsrsearch:'"'+c.original+'" "Game Boy Advance"',gsrlimit:'5'});
  pg=(res.query?.pages||[]).find(p=>euAccept(c,p));
 }
 if(!pg)return null;
 let fr=null;
 const frTitle=pg.langlinks?.find(l=>l.lang==='fr')?.title;
 if(frTitle){
  try{const res=await euApi('fr.wikipedia.org',{action:'query',...euWikiProps,titles:frTitle});const p=res.query?.pages?.[0];if(p&&!p.missing&&p.pageprops?.disambiguation===undefined&&euPlatform(p))fr=p}catch{}
 }
 return {en:pg,fr};
}
const euArticle=(lang,p)=>({lang,title:p.title,url:'https://'+lang+'.wikipedia.org/wiki/'+encodeURIComponent(p.title.replace(/ /g,'_')),id:p.pageid,rev:p.lastrevid||null});
const euRevUrl=a=>a.rev?'https://'+a.lang+'.wikipedia.org/w/index.php?oldid='+encodeURIComponent(a.rev):a.url;
async function euSections(lang,page){
 const data=await euApi(lang+'.wikipedia.org',{action:'parse',pageid:String(page.pageid),prop:'sections'});
 return data.parse?.sections||[];
}
async function euSectionText(lang,page,section){
 const data=await euApi(lang+'.wikipedia.org',{action:'parse',pageid:String(page.pageid),prop:'text',section:String(section.index)});
 const raw=data.parse?.text,html=typeof raw==='string'?raw:raw?.['*']||'';
 const doc=new DOMParser().parseFromString(html,'text/html');
 doc.querySelectorAll('script,style,table,figure,sup,.reference,.mw-editsection,.hatnote,.navbox,.reflist,.metadata').forEach(n=>n.remove());
 const paras=[...doc.querySelectorAll('p')].map(n=>euPlain(n.textContent)).filter(Boolean);
 let result=paras.slice(0,5).join('\n\n');
 if(result.length>2600){result=result.slice(0,2600);result=result.slice(0,result.lastIndexOf(' '))+'…'}
 return result;
}
async function euWikidata(item){
 if(!/^Q\d+$/.test(item||''))return [];
 const data=await euApi('www.wikidata.org',{action:'wbgetentities',ids:item,props:'claims'});
 const claims=data.entities?.[item]?.claims?.P136||[];
 const ids=[...new Set(claims.filter(cl=>cl.rank!=='deprecated').map(cl=>cl.mainsnak?.datavalue?.value?.id).filter(x=>/^Q\d+$/.test(x||'')))].slice(0,10);
 if(!ids.length)return [];
 const labels=await euApi('www.wikidata.org',{action:'wbgetentities',ids:ids.join('|'),props:'labels',languages:'fr|en',languagefallback:'1'});
 return ids.map(id=>labels.entities?.[id]?.labels?.fr?.value||labels.entities?.[id]?.labels?.en?.value).filter(Boolean);
}
const euValidImage=s=>typeof s==='string'&&/^https:\/\/upload\.wikimedia\.org\//.test(s);
function euWikiPhoto(c,d,detailed=false){
 const local=euBase(c).image;
 if(local)return {url:local,caption:'Photographie de ta collection'};
 const cover=gbaExternalCover(c,detailed);if(cover)return cover;
 if(euValidImage(d?.image?.url))return {url:d.image.url,caption:'Illustration proposée par Wikipédia',source:d.image.source};
 return null;
}
const euThumb=(c,d={},detailed=false)=>{
 const im=euWikiPhoto(c,d,detailed);
 return im?'<img loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+esc(im.url)+'" alt="'+esc('Illustration de '+c.title)+'" onerror="this.replaceWith(Object.assign(document.createElement(\'div\'),{className:\'placeholder\',textContent:\'Illustration indisponible\'}))">':'<div class="placeholder" style="height:100%;display:grid;place-content:center;text-align:center;gap:8px;padding:14px"><span style="font-size:26px;letter-spacing:.08em;font-weight:800;color:#b9b1f1">GBA</span><small>Jaquette non disponible</small></div>';
};
function euArticleLink(a){
 return a?'<a target="_blank" rel="noopener" href="'+esc(euRevUrl(a))+'">'+esc(a.title)+' · Wikipédia '+esc(a.lang.toUpperCase())+'</a>':'';
}
function euAttribution(a){return a?'<p class="tiny muted" style="margin-top:8px">Extrait de '+euArticleLink(a)+' (contributeurs Wikipédia, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" target="_blank" rel="noopener">CC BY-SA 4.0</a>). Extrait abrégé ; non traduit automatiquement.</p>':''}
function euExcerpt(t,a){return '<p style="white-space:pre-line">'+esc(t)+'</p>'+euAttribution(a)}
async function euLoad(c,force=false){
 const prior=euCached(c);
 if(!force&&prior.loaded&&prior.reviewScan&&Date.now()-prior.loaded<7*86400000)return prior;
 const found=await euFind(c);
 if(!found){const data={loaded:Date.now(),notFound:true,reviewScan:true};euStore(c,data);return data}
 const opts=[found.fr&&['fr',found.fr],['en',found.en]].filter(Boolean);
 const primary=opts[0],source=euArticle(primary[0],primary[1]),d={loaded:Date.now(),article:source,genres:[],synopsis:'',gameplay:'',intro:primary[1].extract||'',introSource:source,reviews:{...(prior.reviews||{})},reviewScan:true};
 const imageOption=opts.find(([lang,p])=>euValidImage(p.thumbnail?.source)&&p.pageimage);
 if(imageOption){const [lang,p]=imageOption;d.image={url:p.thumbnail.source,source:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(p.pageimage.replace(/ /g,'_'))}}
 const item=found.en.pageprops?.wikibase_item;
 if(item){d.item=item;try{d.genres=await euWikidata(item)}catch{d.genresError=true}}
 for(const [lang,p] of opts){
  if(d.synopsis&&d.gameplay&&d.reviews.mc&&d.reviews.gr)break;
  try{
   const secs=await euSections(lang,p);
   if(!d.reviews.mc||!d.reviews.gr){try{const r=await gbaRetrieveWikiReviews(lang,p,secs);d.reviews={...r,...d.reviews}}catch{d.reviewScan=false}}
   for(const [field,re] of [['synopsis',/^(plot|story|storyline|synopsis|intrigue|scénario|histoire|trame)$/i],['gameplay',/^(gameplay|game mechanics|système de jeu|jouabilité|principe du jeu|mécaniques de jeu)$/i]]){
    if(d[field])continue;
    const sec=secs.find(s=>re.test(euPlain(s.line).replace(/<[^>]*>/g,'')));
    if(sec){d[field]=await euSectionText(lang,p,sec);d[field+'Source']=euArticle(lang,p)}
   }
  }catch{d.sectionsError=true}
 }
 euStore(c,d);return d;
}
function gbaRandomGameURL(currentId='',random=Math.random){
 const choices=GBA_CATALOGUE.filter(c=>c.id!==currentId);
 const game=choices[Math.floor(random()*choices.length)];
 return game?'?titre='+encodeURIComponent(game.id):'?catalogue=world';
}
function euNavigation(){
 const style=document.createElement('style');style.textContent='button:disabled{opacity:.42;cursor:default;transform:none}.photo-panel .placeholder{min-height:200px}.gba-region-switch{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 18px}.gba-region-switch .button[aria-current="page"]{background:var(--purple);color:#242040;border-color:transparent}.gba-region-switch .button small{color:inherit}.gba-release-row{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:12px 0;border-top:1px solid var(--border)}.gba-release-row:first-child{border-top:0}.gba-release-row div:first-child{min-width:0;overflow-wrap:anywhere}.gba-release-row div:last-child{flex:none}.gba-collection-links{display:flex;flex-wrap:wrap;gap:8px}.gba-owned-label{overflow-wrap:anywhere}.gba-edition-picker{display:flex;align-items:center;gap:9px;flex-wrap:wrap}.gba-edition-picker select{width:auto;min-width:130px;flex:1}@media(max-width:600px){.header{height:auto;min-height:88px;padding-block:12px;gap:8px;flex-wrap:wrap}.header .brand{margin-right:auto}.header #catalogue-nav{margin-left:0!important;margin-right:0!important}.header .nav-link{font-size:13px}}';document.head.appendChild(style);
 const nav=document.querySelector('header .nav-link');
 const randomStyle=document.createElement('style');randomStyle.textContent='.header #random-nav{background:#ffffff14;color:#fff;cursor:pointer}.header #random-nav:hover,.header #random-nav:focus-visible{background:#fff;color:var(--indigo);border-color:#fff}.header #random-nav:focus-visible{outline:2px solid #e8deff;outline-offset:3px}@media(max-width:560px){.header.wrap{grid-template-columns:1fr 1fr}.header #random-nav{min-width:0}}.gba-catalogue-stats{grid-template-columns:repeat(3,minmax(0,1fr))}@media(max-width:730px){.gba-catalogue-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.gba-catalogue-stats .stat:last-child{grid-column:1/-1}}';document.head.appendChild(randomStyle);
 const wishStyle=document.createElement('style');wishStyle.textContent='body:has(#wishlist-nav[aria-current="page"]) #catalogue-nav{background:transparent;color:#e4dff5;border-color:#ffffff24;box-shadow:none}body:has(#wishlist-nav[aria-current="page"]) #catalogue-nav:hover{background:#ffffff1a;color:white}.header #wishlist-nav[aria-current="page"]{background:#fff;color:var(--indigo);border-color:#fff}.gba-wish-card{display:flex;flex-direction:column;min-width:0;gap:6px}.gba-wish-card>.game{flex:1;min-width:0}.gba-wish-toggle{font-weight:700;min-height:42px;border-color:#c7b9ec}.gba-wish-toggle[aria-pressed="true"]{background:#e8e0ff;color:#4b348c;border-color:#a48cde}.gba-quick-price{margin:0;padding:4px 8px;border:1px solid var(--border);border-radius:8px}.gba-quick-price summary{font-size:12px;padding:3px 0}.gba-quick-price form{display:grid;gap:8px;padding:8px 0}.gba-price-links{display:flex;gap:6px;flex-wrap:wrap}.gba-price-links .button{flex:1;font-size:12px;padding:5px 8px;min-height:34px}.gba-wish-toggle:focus-visible{outline:2px solid #6c4dbc;outline-offset:2px}.gba-wish-empty{grid-column:1/-1;padding:24px;text-align:center}.gba-wish-empty .button{margin-top:12px}@media(max-width:730px){.header.wrap{display:grid;grid-template-columns:1fr 1fr}.header .brand{grid-column:1/-1;margin:0!important}.header .nav-link{width:100%;margin:0!important}.gba-wish-toggle{font-size:13px}}';document.head.appendChild(wishStyle);

 if(nav&&!document.querySelector('#catalogue-nav'))nav.insertAdjacentHTML('beforebegin','<a class="nav-link" id="catalogue-nav" href="?catalogue=world" style="margin-left:auto;margin-right:18px">Catalogue mondial</a>');
 if(nav&&!document.querySelector('#random-nav')){
  nav.insertAdjacentHTML('beforebegin','<button class="nav-link" id="random-nav" type="button" title="Découvrir un jeu au hasard dans tout le catalogue">random</button>');
  document.querySelector('#random-nav').onclick=()=>{location.href=gbaRandomGameURL(new URLSearchParams(location.search).get('titre')||'')};
 }
 if(nav&&!document.querySelector('#wishlist-nav'))nav.insertAdjacentHTML('beforebegin','<a class="nav-link" id="wishlist-nav" href="?acheter=1" '+(new URLSearchParams(location.search).has('acheter')?'aria-current="page"':'')+'>À acheter</a>');
 gbaWishNav();
}
function renderGBACatalogue(initialZone='',wishlistOnly=false){
 const baseCount=GBA_CATALOGUE.filter(c=>euOwned(c)).length;
 const zoneCount=z=>GBA_CATALOGUE.filter(c=>!z||c.regions.includes(z)).length;
 const view=initialZone?GBA_CATALOGUE.filter(c=>c.regions.includes(initialZone)):GBA_CATALOGUE;
 const selectedOwned=view.filter(c=>euOwned(c)).length;
 document.title=wishlistOnly?'GBA Museum — À acheter':'GBA Museum — Catalogue '+(initialZone?GBA_ZONE_LABEL[initialZone]:'mondial');
 app.innerHTML=(wishlistOnly?'<section class="hero"><div><h1>À acheter</h1><p class="muted">Les jeux de ta liste d’achats, toutes régions confondues.</p></div><a class="button" href="?catalogue=world">Catalogue mondial</a></section>':'<section class="hero"><div><span class="meta">GAME BOY ADVANCE · TOUTES ZONES</span><h1>Catalogue mondial</h1><p class="muted">Un jeu, une fiche. Les éditions régionales sont regroupées.</p></div><a class="button" href="index.html">Ma collection</a></section><nav class="gba-region-switch" aria-label="Régions">'+['',...GBA_ZONES].map(z=>'<a class="button" href="'+gbaCatalogueURL(z)+'" '+(z===initialZone?'aria-current="page"':'')+'>'+esc(z?GBA_ZONE_LABEL[z]:'Toutes les régions')+' <small>'+zoneCount(z).toLocaleString('fr-FR')+'</small></a>').join('')+'</nav><section class="stats gba-catalogue-stats"><div class="stat"><small>Jeux uniques · trois zones</small><strong>'+GBA_CATALOGUE.length.toLocaleString('fr-FR')+'</strong><small>Sans doublons de localisation</small></div><div class="stat"><small>Jeux différents dans ma collection</small><strong>'+baseCount+'</strong><small>Exemplaires régionaux regroupés ici</small></div><div class="stat"><small>'+(initialZone?'Titres de cette zone que je possède':'Progression du catalogue')+'</small><strong>'+selectedOwned+' / '+view.length+'</strong><small>'+Math.round(selectedOwned/view.length*1000)/10+' % · toutes éditions confondues</small></div></section><p class="notice">Europe/PAL, Japon et Amérique du Nord (USA) : un même titre peut appartenir à plusieurs zones. Les jeux exclusifs à d’autres zones ne sont pas inclus. Les titres locaux, années et régions proviennent de la <a target="_blank" rel="noopener" href="'+EU_LIST_SOURCE+'">liste Wikipédia</a> (17/12/2026). Un astérisque (*) signale une année connue mais sans date documentée pour la zone choisie.</p>')+'<div class="controls"><input id="eu-q" placeholder="Rechercher un titre, même japonais…" aria-label="Rechercher un titre"><select id="eu-year" aria-label="Année"><option value="">Toutes années</option>'+[...new Set(view.map(c=>initialZone?(c.years[initialZone]||c.year):c.year))].filter(Boolean).sort().map(y=>'<option>'+y+'</option>').join('')+'</select><select id="eu-genre" aria-label="Genre"><option value="">Tous les genres</option><option value="__missing">Genre à compléter</option>'+[...new Set(view.map(euGenre).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr')).map(g=>'<option>'+esc(g)+'</option>').join('')+'</select><select id="eu-owned" aria-label="Collection"><option value="">Tous les jeux</option><option value="yes">Dans ma collection (toute région)</option><option value="no">À collectionner</option>'+(initialZone?'<option value="edition">Édition de cette zone possédée</option>':'')+'</select><select id="gba-data-status" aria-label="Notes et cotations"><option value="">Toutes les fiches</option><option value="mc">Avec Metacritic</option><option value="gr">Avec GameRankings</option><option value="price">Avec au moins une cote</option><option value="missing">Cotation manquante</option></select><select id="gba-sort" aria-label="Trier"><option value="">Titre A–Z</option><option value="mc">Metacritic décroissant</option><option value="gr">GameRankings décroissant</option><option value="mine">Ma note décroissante</option></select><select id="gba-cover-status" aria-label="Illustrations"><option value="">Toutes illustrations</option><option value="yes">Avec jaquette ou photo</option><option value="no">Sans illustration</option><option value="libretro">Jaquette Libretro</option><option value="igdb">Jaquette IGDB</option></select><select id="eu-exclusive" aria-label="Disponibilité"><option value="">Toutes disponibilités</option><option value="one">Exclusifs à une des 3 zones</option><option value="multi">Sortis dans plusieurs zones</option></select></div><div class="actions" style="justify-content:space-between;margin:12px 0"><p class="count" id="eu-count"></p><div class="actions"><button id="eu-prev">‹ Précédent</button><button id="eu-next">Suivant ›</button></div></div><div id="eu-grid" class="grid"></div><div class="actions" style="justify-content:center;margin:20px 0"><button id="eu-prev2">‹ Précédent</button><span id="eu-page" class="muted" style="align-self:center"></span><button id="eu-next2">Suivant ›</button></div>'+gbaBackupUI();
 gbaBindBackup();
 let page=0,per=36;
 const draw=()=>{
  const q=euNorm(document.querySelector('#eu-q').value),yr=document.querySelector('#eu-year').value,ge=document.querySelector('#eu-genre').value,own=document.querySelector('#eu-owned').value,ex=document.querySelector('#eu-exclusive').value,sort=document.querySelector('#gba-sort').value,coverStatus=document.querySelector('#gba-cover-status').value,dataStatus=document.querySelector('#gba-data-status').value;
  const results=view.filter(c=>(!wishlistOnly||gbaWished(c.id))&&(!q||euNames(c).some(n=>n.includes(q)))&&(!yr||String(initialZone?(c.years[initialZone]||c.year):c.year)===yr)&&(!ge||(ge==='__missing'?!euGenre(c):euGenre(c)===ge))&&(!own||(own==='yes'?!!euOwned(c):own==='edition'?euOwnedList(c).some(g=>gbaPersonalZone(g)===initialZone):!euOwned(c)))&&(!ex||(ex==='one'?gbaZones(c).length===1:gbaZones(c).length>1))&&(!dataStatus||(dataStatus==='mc'||dataStatus==='gr'?!!gbaCritics(c)[dataStatus]:(dataStatus==='price')===gbaZones(c).some(z=>(!initialZone||z===initialZone)&&(gbaMarketRecord(c,z,'pc')||gbaMarketRecord(c,z,'ebay')))))&&(!coverStatus||(coverStatus==='yes'?!!euWikiPhoto(c,euCached(c)):coverStatus==='no'?!euWikiPhoto(c,euCached(c)):window.GBA_COVERS?.[c.id]?.provider?.toLowerCase()===coverStatus))).sort((a,b)=>(sort?gbaSortScore(b,sort)-gbaSortScore(a,sort):0)||(initialZone?(a.localTitles[initialZone]||a.title):a.title).localeCompare(initialZone?(b.localTitles[initialZone]||b.title):b.title,'fr'));
  const num=Math.max(1,Math.ceil(results.length/per));page=Math.min(page,num-1);
  document.querySelector('#eu-count').textContent=results.length+' jeu'+(results.length===1?'':'x')+' · page '+(page+1)+'/'+num;
  document.querySelector('#eu-page').textContent=(page+1)+' / '+num;
  document.querySelector('#eu-prev').disabled=document.querySelector('#eu-prev2').disabled=page===0;
  document.querySelector('#eu-next').disabled=document.querySelector('#eu-next2').disabled=page>=num-1;
  document.querySelector('#eu-grid').innerHTML=results.slice(page*per,(page+1)*per).map(c=>{
   const name=initialZone?(c.localTitles[initialZone]||c.title):c.title,owned=euOwnedList(c);
   return '<div class="gba-wish-card"><a class="game" href="?titre='+encodeURIComponent(c.id)+(initialZone?'&zone='+initialZone:'')+'"><div class="game-media">'+euThumb(c,euCached(c))+'</div><div class="game-content"><span class="meta">'+esc(gbaYearLabel(c,initialZone))+'</span><h2>'+esc(name)+'</h2>'+(name!==c.title?'<p class="muted tiny">'+esc(c.title)+'</p>':'')+'<div class="score-chips">'+gbaZoneChips(c)+'</div><p class="muted tiny">'+esc(euGenre(c)||'Genre à compléter')+'</p>'+gbaCardRatings(c)+gbaTileCotes(c,initialZone)+'<div class="score-chips" style="margin-top:auto">'+(owned.length?'<span class="score-chip up gba-owned-label">✓ '+esc([...new Set(owned.map(gbaRegionLabel))].join(' · '))+'</span>':'<span class="score-chip">À collectionner</span>')+'</div></div></a>'+gbaWishButton(c.id,wishlistOnly)+gbaPriceShortcuts(c,initialZone)+'</div>';
  }).join('')||(wishlistOnly&&!gbaUser.wishlist.length?'<div class="panel gba-wish-empty"><h2>Ta liste est vide</h2><p class="muted">Sélectionne les jeux que tu aimerais acheter dans le catalogue.</p><a class="button primary" href="?catalogue=world">Explorer le catalogue</a></div>':'<p class="no-results">Aucun jeu ne correspond.</p>');
  gbaBindWishlist(wishlistOnly?draw:null);
  document.querySelectorAll('[data-quick-price]').forEach(form=>{form.onsubmit=e=>{
   e.preventDefault();const c=GBA_BY_ID.get(form.dataset.quickPrice),z=form.dataset.zone;
   const pc=form.querySelector('input').value,eb=form.querySelector('textarea').value,msg=form.querySelector('.message');
   const err=gbaRecordPrice(c,z,today(),pc,eb);if(err){msg.textContent=err;return}draw();
  }});
 };
 document.querySelectorAll('#eu-q,#eu-year,#eu-genre,#eu-owned,#eu-exclusive,#gba-sort,#gba-cover-status,#gba-data-status').forEach(e=>e.addEventListener('input',()=>{page=0;draw()}));
 for(const k of ['#eu-prev','#eu-prev2'])document.querySelector(k).onclick=()=>{page--;draw();window.scrollTo({top:0,behavior:'smooth'})};
 for(const k of ['#eu-next','#eu-next2'])document.querySelector(k).onclick=()=>{page++;draw();window.scrollTo({top:0,behavior:'smooth'})};
 draw();
}
function renderEUDetail(c,initialZone=''){
 document.title='GBA Museum — '+c.title;
 const base=euBase(c),owned=euOwnedList(c),zones=gbaZones(c);
 const preferred=zones.includes(initialZone)?initialZone:(zones.find(z=>!owned.some(g=>gbaPersonalZone(g)===z))||zones[0]);
 const draw=(d={},state='')=>{
  const im=euWikiPhoto(c,d,true);
  const genre=base.genre||d.genres?.join(' · ')||'Genre à compléter';
  const synopsis=base.synopsis?'<p>'+esc(base.synopsis)+'</p>':d.synopsis?euExcerpt(d.synopsis,d.synopsisSource):'<p class="muted">Synopsis détaillé non disponible dans les sources consultées.</p>';
  const gameplay=base.gameplay?'<p>'+esc(base.gameplay)+'</p>':d.gameplay?euExcerpt(d.gameplay,d.gameplaySource):'<p class="muted">Gameplay détaillé à compléter ; aucune section spécifique vérifiée.</p>';
  const compilation=['eu-009','eu-010'].includes(c.id)?'<p class="notice">Au Japon, les deux épisodes Advance Wars sont distribués ensemble sous le même titre. Les deux jeux distincts conservent chacun leur fiche.</p>':'';
  app.innerHTML='<a class="back" href="'+gbaCatalogueURL(initialZone)+'">‹ '+esc(initialZone?'Catalogue '+GBA_ZONE_LABEL[initialZone]:'Catalogue mondial')+'</a><section class="detail-head"><div class="panel photo-panel">'+euThumb(c,d,true)+'<small>'+esc(im?.caption||'Aucune illustration libre identifiée pour cette fiche.')+(im?.source?' · <a target="_blank" rel="noopener" href="'+esc(im.source)+'">'+esc(im.sourceLabel||'Fichier, auteur et licence')+'</a>':'')+'</small></div><div class="info"><span class="meta">GAME BOY ADVANCE</span><h1>'+esc(c.title)+'</h1><div class="score-chips">'+gbaZoneChips(c)+'</div><dl class="fields"><div><dt>Année connue</dt><dd>'+esc(gbaYear(c))+'</dd></div><div><dt>Genre</dt><dd>'+esc(genre)+(d.item&&!base.genre?' · <a target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/'+esc(d.item)+'">Wikidata</a>':'')+'</dd></div><div><dt>Développeur</dt><dd>'+esc(c.developer||'À compléter')+'</dd></div><div><dt>Éditeur</dt><dd>'+esc((c.publisher||'À compléter').replace(/\^\{([^}]+)\}/g,' ($1)'))+'</dd></div></dl>'+(c.aliases.length?'<p class="muted tiny">Autres titres : '+esc(c.aliases.join(' · '))+'</p>':'')+'<div class="actions"><a class="button" target="_blank" rel="noopener" href="'+esc(d.article?.url||euWikiSearch(c))+'">Wikipédia</a><button id="eu-refresh" '+(state==='Recherche des informations…'?'disabled':'')+'>Actualiser la fiche</button>'+gbaWishButton(c.id)+'</div><p class="tiny muted">'+(state?esc(state):d.notFound?'Aucun article spécifique à ce jeu GBA n’a été identifié.':d.loaded?'Informations récupérées le '+new Date(d.loaded).toLocaleDateString('fr-FR')+'.':'Recherche de la fiche en cours…')+'</p></div></section><section class="market panel"><h2>Éditions par région</h2><div style="margin-top:8px">'+gbaReleaseRows(c)+'</div>'+compilation+'<h3 style="margin-top:16px">Dans ma collection</h3>'+(owned.length?'<div class="gba-collection-links" style="margin-top:8px">'+owned.map(g=>'<a class="button" href="?jeu='+encodeURIComponent(g.id)+'">✓ '+esc(g.title)+' · '+esc(gbaRegionLabel(g))+'</a>').join('')+'</div>':'<p class="muted" style="margin-top:8px">Aucun exemplaire enregistré.</p>')+'<div class="gba-edition-picker" style="margin-top:14px"><label for="gba-edition">Ajouter une édition :</label><select id="gba-edition" aria-label="Région de l’exemplaire">'+zones.map(z=>'<option value="'+z+'" '+(z===preferred?'selected':'')+'>'+esc(GBA_ZONE_LABEL[z])+'</option>').join('')+'</select><button class="primary" id="eu-add" '+(state==='Recherche des informations…'?'disabled':'')+'>'+ (owned.length?'+ Ajouter un autre exemplaire':'+ Ajouter à ma collection')+'</button></div><small>La fiche du jeu reste unique ; tes exemplaires et leurs cotations restent séparés.</small></section><div id="editor"></div>'+gbaCriticPanel(c,d)+gbaMyRatingPanel(c)+gbaMarketPanel(c)+gbaCoverReviewPanel(c)+'<section class="market panel"><h2>Synopsis</h2><div style="margin-top:12px">'+synopsis+'</div>'+(base.synopsis&&d.synopsis?'<details><summary>Complément Wikipédia</summary>'+euExcerpt(d.synopsis,d.synopsisSource)+'</details>':'')+'</section><section class="market panel"><h2>Gameplay</h2><div style="margin-top:12px">'+gameplay+'</div>'+(base.gameplay&&d.gameplay?'<details><summary>Complément Wikipédia</summary>'+euExcerpt(d.gameplay,d.gameplaySource)+'</details>':'')+'</section>'+(d.intro?'<section class="market panel"><h2>Présentation encyclopédique</h2><div style="margin-top:12px">'+euExcerpt(d.intro,d.introSource)+'</div><p class="notice">Les articles peuvent traiter de plusieurs versions d’un jeu : certains détails ne sont pas spécifiques à la GBA.</p></section>':'')+'<p class="muted tiny">Source : <a target="_blank" rel="noopener" href="'+EU_LIST_SOURCE+'">Wikipédia, List of Game Boy Advance games</a>. Les descriptions locales sont des notices éditoriales ; les extraits Wikipédia sont attribués. Les informations non confirmées restent à compléter. Aucune valeur marchande n’est attribuée par défaut.</p>';
  gbaBindWishlist();gbaBindRating(c);gbaBindMarket(c,initialZone);gbaBindCoverReview(c,initialZone);
  document.querySelector('#eu-add').onclick=()=>{
   const zone=document.querySelector('#gba-edition').value||preferred,typ=base.genre||d.genres?.[0]||'À compléter';
   const local=c.localTitles[zone]||c.title;
   editor({catalogueId:c.id,title:local,year:c.years[zone]||c.year,region:GBA_ZONE_PERSONAL[zone],genre:typ,types:typ==='À compléter'?[]:[typ],synopsis:base.synopsis||'',desc:base.gameplay||'',condition:'Cartouche seule',language:'À vérifier',ebayQuery:local},true);
  };
  document.querySelector('#eu-refresh').onclick=()=>load(true);
 };
 const load=async(force=false)=>{draw(euCached(c),'Recherche des informations…');try{const d=await euLoad(c,force);if(!document.activeElement?.closest?.('form'))draw(d);else document.querySelector('#eu-refresh').disabled=false}catch{if(document.activeElement?.closest?.('form')){document.querySelector('#eu-refresh').disabled=false;return}draw(euCached(c),'Recherche indisponible pour le moment. Les informations locales sont conservées ; réessaie plus tard.')}};
 const cached=euCached(c);draw(cached);if(!cached.loaded||!cached.reviewScan||Date.now()-cached.loaded>7*86400000)load();
}

const GBA_ARCHIVE_SCORES={"eu-772":{"mc":90,"gr":[88.33,27]},"eu-399":{"mc":95,"gr":[91.74,39]},"world-371":{"mc":76,"gr":[79.5,4]},"eu-773":{"mc":85,"gr":[87.5,12]},"world-372":{"mc":70,"gr":[74.6,5]},"eu-725":{"mc":94,"gr":[92.25,37]},"eu-695":{"mc":63,"gr":[57.08,12]},"eu-765":{"mc":77,"gr":[77.28,29]},"eu-427":{"mc":93,"gr":[91.54,39]},"eu-696":{"mc":66,"gr":[65.27,11]},"eu-578":{"mc":75,"gr":[72.77,24]},"eu-009":{"mc":92,"gr":[92.38,44]},"eu-726":{"mc":92,"gr":[92.36,45]},"eu-468":{"mc":92,"gr":[91.21,56]},"world-373":{"mc":79,"gr":[80,7]},"eu-841":{"mc":91,"gr":[89.55,34]},"eu-771":{"mc":95,"gr":[89.88,26]},"eu-106":{"mc":91,"gr":[87.9,48]},"eu-304":{"mc":91,"gr":[89.1,48]},"eu-107":{"mc":91,"gr":[88.11,40]},"eu-657":{"mc":58,"gr":[57.91,11]},"eu-425":{"mc":90,"gr":[90.41,64]},"eu-774":{"mc":86,"gr":[87.75,8]},"eu-469":{"mc":89,"gr":[90.19,51]},"eu-750":{"mc":75,"gr":[77.57,7]},"eu-400":{"mc":89,"gr":[90.36,67]},"eu-010":{"mc":89,"gr":[90.16,50]},"eu-807":{"mc":89,"gr":[88.83,54]},"world-594":{"mc":88,"gr":[83.62,26]},"eu-806":{"mc":88,"gr":[85.34,32]},"world-655":{"mc":88,"gr":[87.79,40]},"eu-080":{"mc":88,"gr":[83.64,28]},"eu-262":{"mc":76,"gr":[72.8,5]},"eu-278":{"mc":88,"gr":[88.83,48]},"eu-108":{"mc":87,"gr":[85.12,33]},"eu-274":{"mc":87,"gr":[87.64,66]},"eu-667":{"mc":87,"gr":[83.32,36]},"eu-305":{"mc":86,"gr":[87.21,51]},"eu-491":{"mc":86,"gr":[83,13]},"eu-259":{"mc":86,"gr":[83.37,39]},"eu-017":{"mc":75,"gr":[69.02,11]},"eu-039":{"mc":85,"gr":[86.72,41]},"eu-279":{"mc":85,"gr":[84.81,49]},"eu-417":{"mc":77,"gr":[78.69,12]},"eu-507":{"mc":77,"gr":[77.33,9]},"eu-426":{"mc":84,"gr":[85.41,31]},"eu-263":{"mc":82,"gr":[84.2,5]},"eu-730":{"mc":84,"gr":[82.91,29]},"world-277":{"mc":64,"gr":[65.42,6]},"eu-676":{"mc":84,"gr":[80.38,20]},"eu-724":{"mc":84,"gr":[82.17,44]},"eu-128":{"mc":84,"gr":[80.2,23]},"eu-769":{"mc":64,"gr":[68.87,8]},"eu-581":{"mc":84,"gr":[82.33,28]},"eu-125":{"mc":84,"gr":[79.02,21]},"eu-688":{"mc":64,"gr":[69.18,17]},"eu-118":{"mc":79,"gr":[82.68,28]},"eu-386":{"mc":83,"gr":[83.1,32]},"eu-586":{"mc":83,"gr":[81.55,22]},"eu-728":{"mc":83,"gr":[81.29,26]},"eu-133":{"mc":80,"gr":[82.5,12]},"eu-314":{"mc":83,"gr":[83.26,37]},"eu-590":{"mc":83,"gr":[82.34,35]},"eu-668":{"mc":83,"gr":[85.65,37]},"world-009":{"mc":77,"gr":[77.14,7]},"eu-002":{"mc":73,"gr":[69.58,18]},"eu-076":{"mc":83,"gr":[79.72,32]},"eu-309":{"mc":82,"gr":[78.49,21]},"eu-559":{"mc":82,"gr":[84.21,50]},"eu-727":{"mc":82,"gr":[78.99,34]},"eu-462":{"mc":82,"gr":[81.59,23]},"eu-743":{"mc":82,"gr":[79.44,24]},"world-272":{"mc":82,"gr":[79.36,14]},"eu-508":{"mc":65,"gr":[69.45,11]},"eu-416":{"mc":79,"gr":[75.92,19]},"eu-275":{"mc":82,"gr":[75.72,25]},"eu-516":{"mc":82,"gr":[83.73,20]},"world-155":{"mc":81,"gr":[81.49,33]},"eu-235":{"mc":81,"gr":[81.07,23]},"eu-407":{"mc":55,"gr":[62.4,10]},"world-456":{"mc":68,"gr":[69.6,5]},"eu-463":{"mc":81,"gr":[82.29,18]},"eu-430":{"mc":81,"gr":[80.76,26]},"eu-375":{"mc":81,"gr":[80.42,12]},"eu-383":{"mc":81,"gr":[79.74,29]},"eu-431":{"mc":81,"gr":[79.07,48]},"eu-558":{"mc":81,"gr":[80.03,27]},"eu-289":{"mc":65,"gr":[68.83,6]},"eu-555":{"mc":81,"gr":[81.92,36]},"eu-556":{"mc":81,"gr":[80.78,35]},"eu-328":{"mc":81,"gr":[82,31]},"eu-089":{"mc":81,"gr":[74.8,28]},"eu-453":{"mc":81,"gr":[81.4,21]},"eu-240":{"mc":80,"gr":[76.13,29]},"world-375":{"mc":68,"gr":[63.4,5]},"eu-758":{"mc":80,"gr":[76.05,10]},"eu-381":{"mc":80,"gr":[77.62,13]},"eu-805":{"mc":67,"gr":[68,5]},"eu-435":{"mc":71,"gr":[66.5,14]},"eu-191":{"mc":80,"gr":[75.58,12]},"eu-790":{"mc":80,"gr":[80.71,7]},"eu-280":{"mc":80,"gr":[77.29,21]},"eu-211":{"mc":80,"gr":[81.14,21]},"world-039":{"mc":80,"gr":[80.51,17]},"eu-609":{"mc":80,"gr":[82.29,14]},"eu-445":{"mc":80,"gr":[81.06,17]},"eu-384":{"mc":80,"gr":[77.54,25]},"eu-541":{"mc":79,"gr":[78.07,25]},"eu-526":{"mc":79,"gr":[78.22,15]},"eu-270":{"mc":79,"gr":[80.02,44]},"eu-489":{"mc":81,"gr":[84.63,18]},"eu-735":{"mc":79,"gr":[62.74,21]},"eu-450":{"mc":79,"gr":[79.47,20]},"eu-501":{"mc":72,"gr":[72.08,20]},"eu-467":{"mc":79,"gr":[78.61,32]},"world-579":{"mc":79,"gr":[79.95,10]},"eu-829":{"mc":75,"gr":[64,4]},"eu-720":{"mc":79,"gr":[75.47,26]},"eu-669":{"mc":79,"gr":[81.37,30]},"world-367":{"mc":79,"gr":[78.64,29]},"eu-088":{"mc":79,"gr":[75.94,26]},"eu-804":{"mc":78,"gr":[76.2,10]},"eu-471":{"mc":50,"gr":[48.43,7]},"world-330":{"mc":78,"gr":[77.5,26]},"eu-388":{"mc":78,"gr":[79.21,14]},"eu-306":{"mc":78,"gr":[76.3,24]},"eu-210":{"mc":78,"gr":[78.61,33]},"eu-722":{"mc":78,"gr":[79.71,24]},"world-451":{"mc":52,"gr":[50,5]},"eu-003":{"mc":66,"gr":[71,8]},"eu-792":{"mc":62,"gr":[62.67,6]},"world-415":{"mc":43,"gr":[48,4]},"eu-439":{"mc":78,"gr":[79.68,40]},"eu-596":{"mc":78,"gr":[77.83,30]},"eu-389":{"mc":78,"gr":[80.69,16]},"eu-777":{"mc":78,"gr":[77.42,12]},"eu-406":{"mc":75,"gr":[77.6,15]},"eu-077":{"mc":78,"gr":[77.16,22]},"eu-359":{"mc":78,"gr":[80.12,24]},"eu-137":{"mc":78,"gr":[78.82,20]},"eu-315":{"mc":77,"gr":[74.7,20]},"eu-464":{"mc":77,"gr":[78.24,22]},"world-084":{"mc":77,"gr":[75.3,10]},"eu-376":{"mc":72,"gr":[72,3]},"eu-310":{"mc":77,"gr":[77.44,18]},"eu-465":{"mc":77,"gr":[76.55,21]},"eu-258":{"mc":77,"gr":[77.15,27]},"eu-212":{"mc":77,"gr":[75.08,23]},"world-578":{"mc":77,"gr":[76.59,22]},"eu-455":{"mc":77,"gr":[77.91,22]},"eu-442":{"mc":77,"gr":[75.17,9]},"eu-642":{"mc":77,"gr":[75.23,27]},"eu-190":{"mc":77,"gr":[76.78,9]},"eu-671":{"mc":77,"gr":[79.38,16]},"eu-764":{"mc":76,"gr":[75.77,11]},"eu-186":{"mc":70,"gr":[70.8,5]},"eu-151":{"mc":76,"gr":[79.5,8]},"world-426":{"mc":76,"gr":[78.36,11]},"eu-436":{"mc":82,"gr":[80,6]},"world-511":{"mc":76,"gr":[79.64,37]},"eu-537":{"mc":76,"gr":[76.09,31]},"eu-333":{"mc":62,"gr":[64.9,10]},"eu-382":{"mc":76,"gr":[77.59,46]},"eu-800":{"mc":82,"gr":[79.6,18]},"world-453":{"mc":37,"gr":[37.74,13]},"eu-554":{"mc":76,"gr":[76.65,29]},"world-366":{"mc":76,"gr":[70.75,14]},"eu-616":{"mc":75,"gr":[79.1,29]},"eu-223":{"mc":75,"gr":[76.04,26]},"world-001":{"mc":79,"gr":[79.92,12]},"eu-179":{"mc":68,"gr":[66.83,6]},"eu-079":{"mc":75,"gr":[73.36,14]},"eu-419":{"mc":75,"gr":[76.62,21]},"eu-482":{"mc":75,"gr":[74.31,13]},"eu-078":{"mc":75,"gr":[71.5,6]},"eu-138":{"mc":75,"gr":[75.07,27]},"eu-221":{"mc":75,"gr":[74.88,8]},"world-431":{"mc":75,"gr":[76.41,11]},"world-141":{"mc":75,"gr":[75,18]},"eu-217":{"mc":74,"gr":[76.44,18]},"eu-365":{"mc":74,"gr":[75.73,26]},"eu-644":{"mc":74,"gr":[78.75,14]},"world-374":{"mc":71,"gr":[69,6]},"eu-311":{"mc":74,"gr":[77.23,15]},"eu-336":{"mc":74,"gr":[68.36,14]},"eu-612":{"mc":63,"gr":[58.63,16]},"eu-394":{"mc":73,"gr":[76.17,20]},"eu-229":{"mc":73,"gr":[63.36,19]},"world-062":{"mc":73,"gr":[75.38,8]},"eu-361":{"mc":73,"gr":[75.68,19]},"eu-224":{"mc":73,"gr":[73.47,30]},"eu-831":{"mc":73,"gr":[64,10]},"eu-130":{"mc":73,"gr":[68.88,13]},"world-209":{"mc":72,"gr":[74.7,10]},"eu-408":{"mc":72,"gr":[69.55,11]},"eu-734":{"mc":72,"gr":[70.55,35]},"eu-650":{"mc":72,"gr":[72.56,9]},"eu-637":{"mc":72,"gr":[76.4,10]},"eu-852":{"mc":72,"gr":[72.71,17]},"eu-373":{"mc":72,"gr":[70,9]},"eu-050":{"mc":72,"gr":[68.58,11]},"eu-316":{"mc":72,"gr":[78,5]},"eu-051":{"mc":72,"gr":[72.7,33]},"eu-267":{"mc":57,"gr":[52,4]},"eu-729":{"mc":72,"gr":[72.03,19]},"eu-164":{"mc":72,"gr":[74.94,11]},"eu-818":{"mc":72,"gr":[65.67,12]},"eu-627":{"mc":72,"gr":[71.49,15]},"eu-691":{"mc":72,"gr":[74.5,12]},"eu-786":{"mc":72,"gr":[71.62,15]},"eu-014":{"mc":71,"gr":[67.08,14]},"eu-714":{"mc":77,"gr":[68.96,13]},"eu-103":{"mc":50,"gr":[54.33,9]},"eu-645":{"mc":71,"gr":[68.5,6]},"eu-536":{"mc":71,"gr":[71.33,9]},"eu-294":{"mc":71,"gr":[71.38,13]},"eu-323":{"mc":76,"gr":[73.44,9]},"eu-856":{"mc":71,"gr":[69.97,16]},"eu-741":{"mc":71,"gr":[70.35,21]},"eu-245":{"mc":70,"gr":[67.62,13]},"world-637":{"mc":70,"gr":[70.95,11]},"eu-630":{"mc":76,"gr":[75.89,9]},"eu-136":{"mc":70,"gr":[64.09,16]},"world-624":{"mc":70,"gr":[68.8,10]},"eu-797":{"mc":72,"gr":[68.92,13]},"eu-204":{"mc":70,"gr":[71.85,39]},"eu-299":{"mc":70,"gr":[74,7]},"eu-632":{"mc":70,"gr":[67.64,14]},"eu-134":{"mc":70,"gr":[67.5,13]},"world-094":{"mc":70,"gr":[67.07,15]},"eu-246":{"mc":70,"gr":[66.24,11]},"eu-185":{"mc":69,"gr":[58.25,4]},"world-148":{"mc":69,"gr":[67.92,12]},"eu-326":{"mc":69,"gr":[69.58,12]},"eu-573":{"mc":69,"gr":[74.93,18]},"eu-492":{"mc":69,"gr":[64.35,10]},"eu-233":{"mc":69,"gr":[65.94,18]},"eu-140":{"mc":77,"gr":[69.71,7]},"eu-670":{"mc":69,"gr":[69.06,33]},"eu-201":{"mc":68,"gr":[71.44,9]},"eu-117":{"mc":66,"gr":[65.25,8]},"eu-220":{"mc":68,"gr":[69.67,12]},"eu-457":{"mc":68,"gr":[70.75,18]},"eu-364":{"mc":68,"gr":[66.56,9]},"eu-322":{"mc":53,"gr":[52.8,5]},"eu-307":{"mc":68,"gr":[70.35,37]},"eu-851":{"mc":68,"gr":[69.9,20]},"eu-324":{"mc":71,"gr":[70.1,10]},"eu-357":{"mc":68,"gr":[62,8]},"eu-052":{"mc":68,"gr":[66.78,23]},"eu-858":{"mc":68,"gr":[68.73,15]},"eu-061":{"mc":68,"gr":[68.37,8]},"world-530":{"mc":68,"gr":[62.5,6]},"eu-653":{"mc":68,"gr":[67.31,42]},"eu-648":{"mc":58,"gr":[52,2]},"eu-313":{"mc":67,"gr":[64.97,17]},"eu-121":{"mc":67,"gr":[63.69,21]},"eu-456":{"mc":67,"gr":[69.05,21]},"eu-551":{"mc":67,"gr":[72.43,16]},"eu-255":{"mc":67,"gr":[67.36,14]},"eu-557":{"mc":67,"gr":[70.82,14]},"eu-857":{"mc":71,"gr":[70.33,16]},"eu-458":{"mc":67,"gr":[68.4,20]},"eu-074":{"mc":67,"gr":[68.64,11]},"world-082":{"mc":66,"gr":[67.07,7]},"world-632":{"mc":73,"gr":[75.67,6]},"eu-844":{"mc":66,"gr":[63.44,9]},"eu-122":{"mc":66,"gr":[69.25,12]},"eu-123":{"mc":66,"gr":[64.56,16]},"eu-232":{"mc":66,"gr":[65.82,11]},"eu-124":{"mc":66,"gr":[64.06,17]},"eu-459":{"mc":66,"gr":[65.81,16]},"eu-548":{"mc":66,"gr":[65.75,12]},"eu-768":{"mc":66,"gr":[65.1,24]},"eu-012":{"mc":65,"gr":[52.67,3]},"eu-008":{"mc":65,"gr":[64.91,31]},"eu-498":{"mc":65,"gr":[48.33,3]},"eu-479":{"mc":65,"gr":[72.79,19]},"eu-168":{"mc":65,"gr":[68.58,11]},"eu-157":{"mc":65,"gr":[64.98,21]},"world-392":{"mc":65,"gr":[67.1,21]},"eu-746":{"mc":65,"gr":[65.3,18]},"eu-059":{"mc":56,"gr":[55.87,8]},"eu-520":{"mc":64,"gr":[59.43,21]},"eu-476":{"mc":42,"gr":[41.09,17]},"eu-243":{"mc":75,"gr":[73,5]},"eu-640":{"mc":58,"gr":[60.54,12]},"eu-285":{"mc":64,"gr":[66.89,19]},"eu-172":{"mc":64,"gr":[59.22,9]},"eu-619":{"mc":63,"gr":[64.55,11]},"eu-679":{"mc":68,"gr":[63,3]},"eu-788":{"mc":63,"gr":[67.7,10]},"eu-460":{"mc":63,"gr":[62.77,15]},"eu-024":{"mc":63,"gr":[60.15,13]},"eu-639":{"mc":63,"gr":[57.22,9]},"world-041":{"mc":63,"gr":[58.8,15]},"eu-090":{"mc":53,"gr":[57.75,12]},"world-622":{"mc":62,"gr":[64.5,14]},"eu-711":{"mc":66,"gr":[48.5,4]},"eu-429":{"mc":62,"gr":[64.75,32]},"eu-171":{"mc":62,"gr":[63.67,9]},"eu-833":{"mc":62,"gr":[62.23,13]},"eu-348":{"mc":55,"gr":[52.63,16]},"eu-041":{"mc":62,"gr":[67.2,10]},"eu-461":{"mc":62,"gr":[65.38,12]},"world-146":{"mc":62,"gr":[69.24,21]},"eu-493":{"mc":62,"gr":[65.18,17]},"world-120":{"mc":62,"gr":[62.39,9]},"eu-260":{"mc":57,"gr":[55.5,10]},"eu-155":{"mc":57,"gr":[59,4]},"eu-545":{"mc":61,"gr":[67.06,21]},"eu-848":{"mc":61,"gr":[62.33,15]},"eu-592":{"mc":61,"gr":[59.27,15]},"eu-598":{"mc":61,"gr":[52.86,7]},"eu-018":{"mc":71,"gr":[68.3,5]},"world-156":{"mc":61,"gr":[61,12]},"eu-836":{"mc":61,"gr":[59.34,16]},"eu-606":{"mc":61,"gr":[63.08,12]},"eu-678":{"mc":65,"gr":[60.4,15]},"eu-840":{"mc":60,"gr":[61.12,29]},"eu-572":{"mc":60,"gr":[62.62,13]},"eu-703":{"mc":60,"gr":[65.32,25]},"eu-704":{"mc":60,"gr":[61.42,13]},"eu-634":{"mc":60,"gr":[61.94,16]},"world-537":{"mc":60,"gr":[59.31,13]},"eu-169":{"mc":60,"gr":[58,6]},"eu-698":{"mc":60,"gr":[58.92,12]},"eu-148":{"mc":60,"gr":[62,9]},"eu-694":{"mc":60,"gr":[58.56,24]},"world-232":{"mc":37,"gr":[35.25,12]},"eu-849":{"mc":60,"gr":[58.7,10]},"world-448":{"mc":60,"gr":[50.53,15]},"world-536":{"mc":59,"gr":[58.92,13]},"eu-392":{"mc":59,"gr":[61.82,11]},"eu-713":{"mc":59,"gr":[62.89,9]},"eu-161":{"mc":59,"gr":[58.13,15]},"eu-401":{"mc":24,"gr":[28.44,8]},"eu-180":{"mc":59,"gr":[65.17,18]},"eu-633":{"mc":59,"gr":[56.6,10]},"eu-480":{"mc":69,"gr":[66.5,10]},"eu-415":{"mc":51,"gr":[48.06,22]},"eu-178":{"mc":59,"gr":[58.6,10]},"eu-343":{"mc":58,"gr":[61.79,14]},"eu-198":{"mc":58,"gr":[65.56,9]},"eu-643":{"mc":58,"gr":[56.86,21]},"eu-580":{"mc":58,"gr":[54.33,17]},"eu-717":{"mc":58,"gr":[63.63,8]},"eu-549":{"mc":58,"gr":[53.09,18]},"eu-834":{"mc":72,"gr":[76.67,6]},"eu-247":{"mc":57,"gr":[52.38,8]},"world-418":{"mc":57,"gr":[59.25,8]},"eu-230":{"mc":73,"gr":[75.42,12]},"eu-236":{"mc":57,"gr":[52,8]},"eu-652":{"mc":57,"gr":[59.75,8]},"eu-646":{"mc":57,"gr":[52.17,12]},"eu-032":{"mc":57,"gr":[55.44,18]},"eu-347":{"mc":57,"gr":[57.17,22]},"world-504":{"mc":56,"gr":[56.9,10]},"eu-739":{"mc":56,"gr":[57.18,11]},"eu-176":{"mc":56,"gr":[62.5,4]},"eu-237":{"mc":56,"gr":[54.83,26]},"eu-297":{"mc":56,"gr":[51.73,11]},"eu-005":{"mc":56,"gr":[51.12,13]},"world-603":{"mc":61,"gr":[60.3,10]},"eu-044":{"mc":64,"gr":[65,4]},"eu-372":{"mc":56,"gr":[54.62,17]},"world-449":{"mc":55,"gr":[57.36,11]},"eu-290":{"mc":55,"gr":[55.57,7]},"eu-832":{"mc":55,"gr":[52.62,13]},"eu-853":{"mc":58,"gr":[60.39,11]},"eu-228":{"mc":68,"gr":[66.18,14]},"eu-672":{"mc":55,"gr":[59.42,19]},"eu-837":{"mc":55,"gr":[52.91,11]},"eu-718":{"mc":55,"gr":[62.6,5]},"eu-428":{"mc":54,"gr":[56.53,32]},"eu-451":{"mc":54,"gr":[49.9,28]},"eu-153":{"mc":65,"gr":[59.17,6]},"eu-302":{"mc":53,"gr":[48.87,16]},"eu-358":{"mc":53,"gr":[56.62,26]},"eu-062":{"mc":53,"gr":[58.83,6]},"eu-222":{"mc":53,"gr":[51.98,32]},"eu-149":{"mc":53,"gr":[48,10]},"eu-547":{"mc":70,"gr":[74.3,11]},"eu-635":{"mc":51,"gr":[45,7]},"eu-599":{"mc":51,"gr":[48.04,14]},"eu-745":{"mc":50,"gr":[49.06,18]},"eu-681":{"mc":50},"world-389":{"mc":50,"gr":[59.9,10]},"eu-475":{"mc":54,"gr":[59,6]},"eu-830":{"mc":66,"gr":[63.36,11]},"eu-156":{"mc":50,"gr":[48.42,19]},"eu-838":{"mc":50,"gr":[50.67,15]},"eu-618":{"mc":55,"gr":[56.36,11]},"eu-504":{"mc":49,"gr":[42.89,11]},"eu-524":{"mc":49,"gr":[49.54,13]},"eu-546":{"mc":49,"gr":[50.33,12]},"eu-564":{"mc":48,"gr":[53.04,12]},"eu-205":{"mc":48,"gr":[49.21,12]},"eu-146":{"mc":48,"gr":[47.07,14]},"eu-020":{"mc":37,"gr":[39,4]},"eu-472":{"mc":48,"gr":[54.5,8]},"eu-481":{"mc":58,"gr":[55.62,8]},"eu-344":{"mc":47,"gr":[46,11]},"eu-187":{"mc":47,"gr":[46.08,12]},"eu-742":{"mc":65,"gr":[61.31,13]},"eu-748":{"mc":47,"gr":[46.1,15]},"eu-414":{"mc":47,"gr":[49.38,8]},"eu-109":{"mc":61,"gr":[57.33,9]},"eu-584":{"mc":46,"gr":[57.72,9]},"eu-239":{"mc":45,"gr":[37.56,9]},"eu-473":{"mc":44,"gr":[44.91,11]},"eu-371":{"mc":44,"gr":[48.94,13]},"eu-094":{"mc":44,"gr":[49.7,22]},"world-304":{"mc":43,"gr":[41.14,7]},"eu-034":{"mc":40,"gr":[37.75,8]},"eu-219":{"mc":40},"eu-225":{"mc":40,"gr":[37.4,27]},"eu-789":{"mc":39,"gr":[55.5,2]},"eu-702":{"mc":39,"gr":[41.43,14]},"eu-601":{"mc":38,"gr":[47.43,14]},"eu-700":{"mc":38,"gr":[38.87,20]},"eu-163":{"mc":37,"gr":[36.28,12]},"eu-177":{"mc":42,"gr":[44.86,7]},"eu-112":{"mc":36,"gr":[51.63,8]},"eu-710":{"mc":35,"gr":[38.2,5]},"eu-424":{"mc":44,"gr":[39,5]},"eu-842":{"mc":33,"gr":[39.67,7]},"eu-799":{"mc":33,"gr":[36.64,14]},"eu-488":{"mc":33,"gr":[33.68,16]},"world-206":{"mc":30,"gr":[33.44,17]},"world-436":{"mc":26,"gr":[26.08,13]},"world-118":{"mc":56,"gr":[16,1]},"eu-273":{"gr":[91.02,25]},"eu-791":{"gr":[92,4]},"eu-022":{"gr":[88.33,6]},"world-121":{"gr":[90,2]},"world-123":{"gr":[90,2]},"eu-591":{"gr":[85.06,21]},"eu-560":{"gr":[84.03,49]},"eu-709":{"gr":[83.59,22]},"eu-271":{"gr":[83.33,40]},"world-329":{"gr":[90,1]},"world-122":{"gr":[90,1]},"world-091":{"gr":[90,1]},"eu-272":{"gr":[82.45,24]},"eu-166":{"gr":[82.55,11]},"world-433":{"gr":[83.5,4]},"eu-813":{"gr":[85,2]},"eu-091":{"gr":[81.19,25]},"eu-264":{"gr":[82,6]},"eu-398":{"gr":[81.75,4]},"eu-213":{"gr":[79.87,34]},"eu-366":{"gr":[81.67,3]},"eu-452":{"gr":[79.53,20]},"world-508":{"gr":[85,1]},"world-055":{"gr":[85,1]},"world-577":{"gr":[85,1]},"eu-114":{"gr":[79.4,10]},"world-510":{"gr":[78.45,21]},"eu-674":{"gr":[79,5]},"eu-092":{"gr":[79.25,4]},"world-455":{"gr":[79.67,3]},"eu-850":{"gr":[78.64,7]},"eu-658":{"gr":[77.87,24]},"eu-749":{"gr":[80,2]},"world-130":{"gr":[78.75,4]},"eu-317":{"gr":[77.95,11]},"eu-636":{"gr":[78.4,5]},"eu-081":{"gr":[78.17,6]},"eu-677":{"gr":[77.56,18]},"world-427":{"gr":[77.88,8]},"eu-693":{"gr":[77.4,21]},"eu-216":{"gr":[79.5,2]},"eu-511":{"gr":[78.25,4]},"world-024":{"gr":[79,2]},"eu-497":{"gr":[77.5,4]},"eu-214":{"gr":[76.64,14]},"world-208":{"gr":[78.5,2]},"eu-070":{"gr":[78.5,2]},"eu-454":{"gr":[76.46,13]},"eu-801":{"gr":[76.29,19]},"world-109":{"gr":[80,1]},"eu-538":{"gr":[80,1]},"eu-087":{"gr":[80,1]},"eu-587":{"gr":[76.18,11]},"world-498":{"gr":[77.5,2]},"eu-540":{"gr":[76.67,3]},"eu-673":{"gr":[76,5]},"world-324":{"gr":[79,1]},"eu-685":{"gr":[75.29,7]},"eu-082":{"gr":[74.81,18]},"eu-380":{"gr":[74.75,16]},"eu-231":{"gr":[76,2]},"eu-654":{"gr":[74.83,6]},"world-507":{"gr":[75.33,3]},"world-667":{"gr":[75,4]},"eu-521":{"gr":[75,4]},"eu-418":{"gr":[74,12]},"world-010":{"gr":[74.5,4]},"eu-403":{"gr":[75,2]},"eu-301":{"gr":[75,2]},"world-235":{"gr":[75,2]},"eu-510":{"gr":[76,1]},"world-136":{"gr":[74,3]},"eu-719":{"gr":[73.23,11]},"world-179":{"gr":[75,1]},"eu-007":{"gr":[75,1]},"eu-215":{"gr":[75,1]},"world-457":{"gr":[75,1]},"eu-544":{"gr":[73.33,3]},"eu-040":{"gr":[72.29,7]},"eu-433":{"gr":[72.67,3]},"world-554":{"gr":[72.3,5]},"eu-692":{"gr":[71.75,23]},"world-643":{"gr":[72,6]},"eu-683":{"gr":[72.5,2]},"eu-192":{"gr":[71.67,6]},"eu-184":{"gr":[71.67,6]},"eu-701":{"gr":[71.41,17]},"eu-049":{"gr":[71.37,19]},"eu-292":{"gr":[72,2]},"world-568":{"gr":[72,2]},"eu-684":{"gr":[71.67,3]},"eu-120":{"gr":[70.92,12]},"eu-291":{"gr":[71,7]},"eu-086":{"gr":[71.5,2]},"eu-332":{"gr":[70.75,8]},"eu-763":{"gr":[71,3]},"eu-847":{"gr":[70.67,6]},"eu-793":{"gr":[70.5,6]},"eu-183":{"gr":[70.67,3]},"eu-775":{"gr":[70.33,3]},"eu-254":{"gr":[70,3]},"world-125":{"gr":[69.8,5]},"world-289":{"gr":[70,2]},"eu-470":{"gr":[70,2]},"eu-641":{"gr":[69.67,6]},"eu-752":{"gr":[69.43,7]},"eu-308":{"gr":[70,1]},"world-634":{"gr":[70,1]},"eu-562":{"gr":[70,1]},"eu-295":{"gr":[70,1]},"eu-202":{"gr":[70,1]},"world-057":{"gr":[70,1]},"eu-794":{"gr":[70,1]},"eu-368":{"gr":[69.15,20]},"eu-248":{"gr":[69.19,7]},"eu-505":{"gr":[69.33,3]},"eu-802":{"gr":[69,10]},"eu-518":{"gr":[69,6]},"eu-571":{"gr":[69,3]},"eu-350":{"gr":[68.83,6]},"eu-093":{"gr":[68.71,7]},"eu-796":{"gr":[68.71,7]},"eu-300":{"gr":[68.75,4]},"eu-025":{"gr":[68.67,6]},"eu-477":{"gr":[69,1]},"eu-370":{"gr":[68.54,12]},"eu-276":{"gr":[68.5,8]},"eu-327":{"gr":[68.37,10]},"eu-378":{"gr":[68.4,5]},"eu-659":{"gr":[68.5,2]},"eu-209":{"gr":[68.33,3]},"eu-319":{"gr":[68.33,3]},"eu-611":{"gr":[68,3]},"eu-218":{"gr":[68,2]},"eu-716":{"gr":[67.91,11]},"eu-269":{"gr":[68,1]},"world-641":{"gr":[68,1]},"eu-782":{"gr":[68,1]},"eu-686":{"gr":[67.83,4]},"eu-825":{"gr":[67.8,5]},"eu-422":{"gr":[67.6,5]},"eu-054":{"gr":[67.5,2]},"eu-506":{"gr":[67.33,3]},"eu-338":{"gr":[67.29,7]},"eu-004":{"gr":[67.29,7]},"eu-631":{"gr":[67.17,6]},"eu-766":{"gr":[67.19,20]},"eu-167":{"gr":[67,2]},"eu-253":{"gr":[67,3]},"eu-196":{"gr":[66.75,8]},"eu-785":{"gr":[66.53,19]},"world-137":{"gr":[66,1]},"eu-203":{"gr":[66.43,7]},"eu-622":{"gr":[66.25,4]},"eu-421":{"gr":[66.25,8]},"eu-496":{"gr":[66,3]},"world-154":{"gr":[66,3]},"eu-104":{"gr":[66,3]},"world-042":{"gr":[66,4]},"eu-238":{"gr":[66.13,21]},"world-246":{"gr":[65,1]},"eu-413":{"gr":[65,1]},"eu-181":{"gr":[65,1]},"eu-174":{"gr":[65,1]},"world-119":{"gr":[65.72,9]},"world-251":{"gr":[65.67,6]},"eu-604":{"gr":[65.33,3]},"eu-514":{"gr":[65.4,5]},"eu-437":{"gr":[65,2]},"eu-154":{"gr":[65,2]},"eu-826":{"gr":[65,2]},"eu-096":{"gr":[65,2]},"eu-045":{"gr":[65,2]},"eu-073":{"gr":[65,3]},"eu-563":{"gr":[65.17,6]},"eu-145":{"gr":[64,1]},"world-177":{"gr":[64,1]},"eu-525":{"gr":[64.6,5]},"world-229":{"gr":[64.38,4]},"world-678":{"gr":[64,2]},"eu-404":{"gr":[64,2]},"eu-770":{"gr":[64,2]},"world-445":{"gr":[64.25,4]},"eu-485":{"gr":[64.33,9]},"world-088":{"gr":[63.5,2]},"eu-732":{"gr":[63.5,2]},"eu-139":{"gr":[64.2,23]},"eu-762":{"gr":[63.67,3]},"eu-760":{"gr":[63.75,4]},"eu-682":{"gr":[63.62,4]},"eu-360":{"gr":[62,1]},"eu-474":{"gr":[62,1]},"world-033":{"gr":[62,1]},"eu-363":{"gr":[62.83,3]},"world-370":{"gr":[62.67,3]},"world-512":{"gr":[62.75,4]},"world-074":{"gr":[62.75,4]},"eu-767":{"gr":[62.75,4]},"world-362":{"gr":[62.86,7]},"eu-334":{"gr":[62.5,4]},"eu-170":{"gr":[62.5,4]},"eu-188":{"gr":[62.6,5]},"eu-194":{"gr":[62.67,6]},"eu-795":{"gr":[62.25,4]},"eu-817":{"gr":[62.55,11]},"eu-129":{"gr":[62.57,14]},"world-363":{"gr":[62.2,5]},"world-378":{"gr":[60,1]},"world-245":{"gr":[60,1]},"eu-824":{"gr":[60,1]},"eu-828":{"gr":[60,1]},"eu-355":{"gr":[60,1]},"world-400":{"gr":[60,1]},"eu-624":{"gr":[60,1]},"world-529":{"gr":[60,1]},"world-487":{"gr":[60,1]},"eu-577":{"gr":[60,1]},"world-580":{"gr":[60,1]},"world-053":{"gr":[60,1]},"eu-065":{"gr":[61.67,3]},"eu-286":{"gr":[61.67,3]},"eu-060":{"gr":[62.14,7]},"eu-053":{"gr":[61,2]},"world-178":{"gr":[61.63,4]},"eu-339":{"gr":[61.33,3]},"eu-626":{"gr":[61.6,5]},"eu-737":{"gr":[61.25,4]},"eu-761":{"gr":[61.25,4]},"eu-814":{"gr":[59,1]},"eu-126":{"gr":[61.54,14]},"eu-614":{"gr":[61,4]},"eu-189":{"gr":[61,4]},"eu-778":{"gr":[60,2]},"eu-447":{"gr":[60,2]},"eu-448":{"gr":[60,2]},"world-513":{"gr":[60.75,4]},"eu-197":{"gr":[61.15,10]},"eu-021":{"gr":[61,7]},"world-613":{"gr":[60.33,3]},"eu-033":{"gr":[60.5,4]},"eu-662":{"gr":[60.5,4]},"eu-175":{"gr":[60.67,6]},"world-108":{"gr":[58,1]},"eu-037":{"gr":[59.5,2]},"eu-515":{"gr":[60.2,5]},"eu-779":{"gr":[60,4]},"eu-823":{"gr":[60.44,9]},"eu-379":{"gr":[59,2]},"eu-502":{"gr":[60.19,8]},"eu-443":{"gr":[59.33,3]},"eu-528":{"gr":[59,3]},"eu-509":{"gr":[59.25,4]},"eu-569":{"gr":[59.2,5]},"eu-318":{"gr":[58.67,3]},"eu-552":{"gr":[59.44,9]},"eu-534":{"gr":[59.38,8]},"eu-027":{"gr":[56,1]},"eu-111":{"gr":[56,1]},"eu-784":{"gr":[59.17,6]},"eu-754":{"gr":[58.33,3]},"world-636":{"gr":[57.5,2]},"eu-715":{"gr":[57.5,2]},"eu-783":{"gr":[58,3]},"eu-589":{"gr":[58.67,6]},"eu-843":{"gr":[58.83,9]},"eu-208":{"gr":[58.78,9]},"eu-402":{"gr":[58.64,7]},"eu-115":{"gr":[55,1]},"eu-594":{"gr":[57,2]},"eu-780":{"gr":[57,2]},"eu-513":{"gr":[57,2]},"world-514":{"gr":[58.17,6]},"eu-345":{"gr":[57.75,4]},"eu-013":{"gr":[57.8,5]},"eu-666":{"gr":[57.5,4]},"eu-036":{"gr":[54,1]},"eu-277":{"gr":[55.5,2]},"eu-095":{"gr":[56.8,5]},"eu-664":{"gr":[56.86,7]},"eu-655":{"gr":[56.86,7]},"world-098":{"gr":[55,2]},"eu-354":{"gr":[56.4,5]},"eu-058":{"gr":[56,4]},"world-211":{"gr":[56.2,5]},"world-026":{"gr":[52,1]},"world-249":{"gr":[54.5,2]},"eu-385":{"gr":[55.33,3]},"eu-030":{"gr":[55.75,4]},"eu-042":{"gr":[56.45,11]},"eu-602":{"gr":[56.14,7]},"eu-048":{"gr":[56,6]},"eu-736":{"gr":[56,7]},"eu-349":{"gr":[54,2]},"eu-182":{"gr":[55.86,7]},"eu-690":{"gr":[54.67,3]},"eu-412":{"gr":[55,4]},"eu-776":{"gr":[55.26,5]},"eu-023":{"gr":[54.75,4]},"eu-127":{"gr":[55.75,18]},"eu-651":{"gr":[54.5,4]},"eu-495":{"gr":[54.5,4]},"world-520":{"gr":[50,1]},"eu-098":{"gr":[50,1]},"eu-105":{"gr":[50,1]},"eu-466":{"gr":[50,1]},"world-376":{"gr":[50,1]},"eu-827":{"gr":[50,1]},"eu-072":{"gr":[50,1]},"eu-038":{"gr":[50,1]},"eu-068":{"gr":[50,1]},"eu-647":{"gr":[50,1]},"eu-617":{"gr":[55,7]},"eu-250":{"gr":[54.6,5]},"eu-542":{"gr":[53.67,3]},"eu-057":{"gr":[52.5,2]},"eu-374":{"gr":[54.96,13]},"eu-535":{"gr":[53.33,3]},"eu-512":{"gr":[53.33,3]},"world-101":{"gr":[49,1]},"eu-119":{"gr":[54.83,18]},"eu-113":{"gr":[53,3]},"world-089":{"gr":[53.25,4]},"eu-069":{"gr":[52.67,3]},"eu-687":{"gr":[52.67,3]},"world-614":{"gr":[54.07,9]},"world-029":{"gr":[53,4]},"eu-331":{"gr":[52.33,3]},"eu-595":{"gr":[54.03,19]},"world-147":{"gr":[53,5]},"eu-721":{"gr":[51,2]},"eu-625":{"gr":[53.2,10]},"eu-751":{"gr":[52.4,5]},"eu-747":{"gr":[52,4]},"eu-257":{"gr":[50,2]},"world-638":{"gr":[50,2]},"eu-835":{"gr":[46,1]},"eu-543":{"gr":[46,1]},"eu-341":{"gr":[49.5,2]},"eu-265":{"gr":[49.5,2]},"world-583":{"gr":[51.25,4]},"eu-444":{"gr":[51.6,5]},"world-490":{"gr":[51.6,5]},"eu-819":{"gr":[51.4,5]},"eu-251":{"gr":[50.33,3]},"eu-325":{"gr":[50.33,3]},"eu-369":{"gr":[49,2]},"eu-434":{"gr":[49,2]},"eu-731":{"gr":[45,1]},"eu-821":{"gr":[45,1]},"eu-116":{"gr":[45,1]},"eu-733":{"gr":[45,1]},"eu-227":{"gr":[50,3]},"eu-446":{"gr":[49.67,3]},"eu-656":{"gr":[51.82,19]},"eu-083":{"gr":[44,1]},"eu-367":{"gr":[44,1]},"world-571":{"gr":[44,1]},"eu-723":{"gr":[44,1]},"eu-588":{"gr":[44,1]},"eu-593":{"gr":[49,3]},"eu-567":{"gr":[50.67,9]},"eu-337":{"gr":[47.5,2]},"eu-200":{"gr":[49.5,4]},"eu-527":{"gr":[50.4,10]},"world-526":{"gr":[48.33,3]},"eu-566":{"gr":[48.75,4]},"eu-629":{"gr":[46.5,2]},"eu-449":{"gr":[46.5,2]},"eu-283":{"gr":[49,5]},"eu-561":{"gr":[48.2,5]},"eu-312":{"gr":[41,1]},"eu-519":{"gr":[49.45,22]},"eu-340":{"gr":[49.08,13]},"eu-256":{"gr":[46.67,3]},"eu-099":{"gr":[46.67,3]},"eu-405":{"gr":[45,2]},"eu-661":{"gr":[45,2]},"eu-822":{"gr":[45,2]},"eu-390":{"gr":[48.19,7]},"eu-570":{"gr":[48.14,7]},"eu-680":{"gr":[46.33,3]},"eu-812":{"gr":[40,1]},"eu-281":{"gr":[40,1]},"world-598":{"gr":[40,1]},"world-574":{"gr":[40,1]},"world-048":{"gr":[40,1]},"eu-781":{"gr":[40,1]},"eu-047":{"gr":[48,8]},"eu-607":{"gr":[46.75,4]},"eu-395":{"gr":[43.5,2]},"world-569":{"gr":[45.5,4]},"eu-026":{"gr":[45.5,4]},"eu-675":{"gr":[45.5,4]},"eu-397":{"gr":[44.67,3]},"world-045":{"gr":[43,2]},"eu-282":{"gr":[43,2]},"world-107":{"gr":[38,1]},"world-144":{"gr":[38,1]},"world-478":{"gr":[45.6,5]},"world-320":{"gr":[37.5,1]},"eu-173":{"gr":[45.4,5]},"eu-029":{"gr":[46.22,9]},"eu-530":{"gr":[43.67,3]},"eu-346":{"gr":[43.5,3]},"world-570":{"gr":[43.33,3]},"world-360":{"gr":[36,1]},"eu-097":{"gr":[41,2]},"world-612":{"gr":[44.57,7]},"eu-623":{"gr":[44.43,7]},"world-050":{"gr":[35,1]},"eu-284":{"gr":[35,1]},"eu-432":{"gr":[42,3]},"eu-539":{"gr":[40,2]},"eu-522":{"gr":[40,2]},"eu-298":{"gr":[40,2]},"world-230":{"gr":[40,2]},"eu-529":{"gr":[41.67,3]},"eu-303":{"gr":[34,1]},"eu-787":{"gr":[43,7]},"world-385":{"gr":[33,1]},"eu-199":{"gr":[40.33,3]},"eu-499":{"gr":[41.8,5]},"world-060":{"gr":[37.5,2]},"eu-517":{"gr":[37,2]},"eu-845":{"gr":[41.14,7]},"eu-241":{"gr":[39.75,4]},"eu-035":{"gr":[36.5,2]},"eu-075":{"gr":[30,1]},"world-020":{"gr":[30,1]},"world-176":{"gr":[36,2]},"eu-663":{"gr":[38.75,4]},"eu-660":{"gr":[38.5,4]},"eu-583":{"gr":[37.17,3]},"world-403":{"gr":[37.5,4]},"eu-855":{"gr":[33.33,3]},"eu-064":{"gr":[35.67,6]},"eu-160":{"gr":[36.83,12]},"eu-266":{"gr":[30.5,2]},"world-248":{"gr":[22,1]},"world-663":{"gr":[29.5,2]},"eu-162":{"gr":[33.4,5]},"eu-028":{"gr":[20,1]},"eu-411":{"gr":[20,1]},"world-031":{"gr":[27.5,2]},"world-566":{"gr":[32.5,6]},"eu-579":{"gr":[29.67,3]},"eu-321":{"gr":[31.6,5]},"eu-697":{"gr":[18,1]},"world-163":{"gr":[14,1]},"world-454":{"gr":[29,7]},"eu-484":{"gr":[22.5,2]},"eu-391":{"gr":[25.33,3]},"eu-649":{"gr":[26.4,5]},"eu-705":{"gr":[10,1]},"eu-144":{"gr":[10,1]},"eu-244":{"gr":[23.9,5]},"world-615":{"gr":[21,3]},"eu-608":{"gr":[23.5,6]}};
const GBA_MC_ARCHIVE="https://github.com/StadynR/metacritic-reviews-dataset/blob/main/metacritic_dataset_raw.csv";
const GBA_GR_ARCHIVE="https://docs.google.com/spreadsheets/d/1wtV8yBr5RXAjO_1kakzFcHd7TKGw7pIUVNI5SYouCUM/edit?gid=772034741#gid=772034741";
const GBA_REVIEW_SEED={"eu-771":{"mc":[95,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[89.88,"https://en.wikipedia.org/wiki/2001_in_video_games"]},"eu-427":{"mc":[93,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[91.54,"https://en.wikipedia.org/wiki/2001_in_video_games"]},"eu-009":{"mc":[92,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[92.38,"https://en.wikipedia.org/wiki/2001_in_video_games"]},"eu-726":{"mc":[92,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[92.36,"https://en.wikipedia.org/wiki/2001_in_video_games"]},"eu-304":{"mc":[91,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[89.1,"https://en.wikipedia.org/wiki/2001_in_video_games"]},"eu-107":{"mc":[91,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[88.11,"https://en.wikipedia.org/wiki/2001_in_video_games"]},"eu-806":{"mc":[88,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[85.34,"https://en.wikipedia.org/wiki/2001_in_video_games"]},"world-594":{"mc":[88,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[83.62,"https://en.wikipedia.org/wiki/2001_in_video_games"]},"eu-399":{"mc":[95,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[91.74,"https://en.wikipedia.org/wiki/2002_in_video_games"]},"eu-468":{"mc":[92,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[91.21,"https://en.wikipedia.org/wiki/2002_in_video_games"]},"eu-841":{"mc":[91,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[89.55,"https://en.wikipedia.org/wiki/2002_in_video_games"]},"eu-772":{"mc":[90,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[88.33,"https://en.wikipedia.org/wiki/2002_in_video_games"]},"eu-725":{"mc":[94,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[92.25,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-106":{"mc":[91,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[87.9,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-425":{"mc":[90,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[90.41,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-010":{"mc":[89,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[90.16,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-807":{"mc":[89,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[88.83,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-278":{"mc":[88,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[88.83,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-274":{"mc":[87,"https://en.wikipedia.org/wiki/2003_in_video_games"],"gr":[87.64,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"world-436":{"mc":[26,"https://en.wikipedia.org/wiki/2003_in_video_games"],"gr":[26.08,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-842":{"mc":[33,"https://en.wikipedia.org/wiki/2003_in_video_games"],"gr":[39.67,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"world-478":{"mc":[36,"https://en.wikipedia.org/wiki/2003_in_video_games"],"gr":[45.6,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-225":{"mc":[40,"https://en.wikipedia.org/wiki/2003_in_video_games"],"gr":[37.4,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-400":{"mc":[89,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[90.36,"https://en.wikipedia.org/wiki/2004_in_video_games"]},"eu-469":{"mc":[89,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[90.19,"https://en.wikipedia.org/wiki/2004_in_video_games"]},"world-655":{"mc":[88,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[87.79,"https://en.wikipedia.org/wiki/2004_in_video_games"]},"eu-273":{"mc":[92,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[91.02,"https://en.wikipedia.org/wiki/2006_in_video_games"]},"eu-080":{"mc":[88,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"]},"eu-108":{"mc":[87,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[85.12,"https://en.wikipedia.org/wiki/Castlevania#Reception"]},"eu-305":{"mc":[86,"https://en.wikipedia.org/wiki/Golden_Sun:_The_Lost_Age"],"gr":[87,"https://en.wikipedia.org/wiki/Golden_Sun:_The_Lost_Age"]},"eu-384":{"mc":[80,"https://ru.wikipedia.org/wiki/Kirby_%26_the_Amazing_Mirror"],"gr":[77.54,"https://ru.wikipedia.org/wiki/Kirby_%26_the_Amazing_Mirror"]},"world-578":{"mc":[77,"https://www.gamespot.com/games/summon-night-swordcraft-story/"]}};
// GBA Museum 3.4 — critical reviews, private personal ratings and regional observations.
const GBA_USER_KEY='gbaMuseum.ratingsMarket.v1';
const gbaValidScore=(v,max=100)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max;
const gbaGameKey=g=>GBA_BY_ID.has(g.id)?g.id:euMatches(g)||'personal:'+g.id;
const gbaValidKey=k=>GBA_BY_ID.has(k)||/^personal:\d+$/.test(k);
const gbaDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d&&d<=today();
const gbaPositive=v=>typeof v==='number'&&Number.isFinite(v)&&v>0;
function gbaSanitize(data){
 const out={ratings:{},market:{},wishlist:[...new Set((Array.isArray(data?.wishlist)?data.wishlist:[]).filter(id=>GBA_BY_ID.has(id)))]};
 for(const [k,v] of Object.entries(data?.ratings||{}))if(gbaValidKey(k)&&gbaValidScore(v,10)&&Number.isInteger(v*2))out.ratings[k]=v;
 for(const [k,v] of Object.entries(data?.market||{})){
  const [id,z,...extra]=k.split(':');if(extra.length||!GBA_BY_ID.get(id)?.regions.includes(z))continue;
  const entry={};for(const kind of ['pc','ebay']){
   const list=Array.isArray(v?.[kind])?v[kind]:[];
   entry[kind]=Object.values(Object.fromEntries(list.filter(p=>gbaDate(p?.date)&&gbaPositive(p.avg)&&(kind==='pc'||Number.isInteger(p.count)&&p.count>=1&&p.count<=10)).map(p=>[p.date,{date:p.date,avg:p.avg,...(kind==='ebay'?{count:p.count}:{})}]))).sort((a,b)=>a.date.localeCompare(b.date)).slice(-52);
  }out.market[k]=entry;
 }
 return out;
}
let gbaUser=gbaSanitize(read(GBA_USER_KEY,{}));
const gbaWished=id=>gbaUser.wishlist.includes(id);
function gbaToggleWish(id){
 if(!GBA_BY_ID.has(id))return false;
 const wishlist=gbaWished(id)?gbaUser.wishlist.filter(k=>k!==id):[...gbaUser.wishlist,id];
 return gbaSave({...gbaUser,wishlist});
}
function gbaWishButton(id,remove=false){
 const active=gbaWished(id);
 return '<button type="button" class="gba-wish-toggle" data-wishlist-id="'+esc(id)+'" aria-pressed="'+active+'" aria-label="'+esc((active?'Retirer de la liste à acheter : ':'Ajouter à la liste à acheter : ')+GBA_BY_ID.get(id).title)+'">'+(active?(remove?'Retirer de ma liste':'✓ Dans ma liste'):'+ À acheter')+'</button>';
}
function gbaWishNav(){
 const nav=document.querySelector('#wishlist-nav');
 if(nav)nav.textContent='À acheter'+(gbaUser.wishlist.length?' ('+gbaUser.wishlist.length+')':'');
}
function gbaBindWishlist(onChange=null){
 document.querySelectorAll('[data-wishlist-id]').forEach(button=>{
  button.onclick=()=>{
   const id=button.dataset.wishlistId;
   if(!gbaToggleWish(id)){alert('Impossible d’enregistrer la liste sur cet appareil.');return}
   gbaWishNav();
   if(onChange){onChange();return}
   const active=gbaWished(id);
   button.textContent=active?'✓ Dans ma liste':'+ À acheter';
   button.setAttribute('aria-pressed',String(active));
   button.setAttribute('aria-label',(active?'Retirer de la liste à acheter : ':'Ajouter à la liste à acheter : ')+GBA_BY_ID.get(id).title);
  };
 });
}
const gbaMyRating=g=>gbaUser.ratings[gbaGameKey(g)];
function gbaSave(next){if(!save(GBA_USER_KEY,next))return false;gbaUser=next;return true}
function gbaSetRating(g,v){
 const k=gbaGameKey(g), ratings={...gbaUser.ratings};if(v===null)delete ratings[k];else if(gbaValidScore(v,10)&&Number.isInteger(v*2))ratings[k]=v;else return false;
 return gbaSave({...gbaUser,ratings});
}
const gbaRatingChip=g=>'<span class="score-chip" title="Ma note personnelle">Moi <b>'+score(gbaMyRating(g),'/10')+'</b></span>';
function gbaMyRatingPanel(g){return '<section class="market panel"><h2>Ma note personnelle</h2><div class="market-top"><div><div class="market-value" id="gba-own-value">'+score(gbaMyRating(g),'/10')+'</div><small>Note privée, commune aux éditions de ce jeu.</small></div></div><form id="gba-rating-form"><label>Note sur 10 (par demi-point)<input id="gba-my-note" type="number" min="0" max="10" step="0.5" required value="'+esc(gbaMyRating(g)??'')+'" placeholder="Ex. 8,5"></label><div class="actions"><button type="submit" class="primary">Enregistrer ma note</button><button type="button" id="gba-clear-note">Effacer</button></div><p class="message" aria-live="polite" id="gba-rating-msg"></p></form></section>'}
function gbaBindRating(g){
 const input=document.querySelector('#gba-my-note'),msg=document.querySelector('#gba-rating-msg'),value=document.querySelector('#gba-own-value');
 const change=v=>{if(gbaSetRating(g,v)){input.value=v??'';value.textContent=score(v,'/10');msg.textContent=v===null?'Note effacée.':'Note enregistrée sur cet appareil.'}else msg.textContent='Note invalide ou stockage local indisponible.'};
 document.querySelector('#gba-rating-form').onsubmit=e=>{e.preventDefault();if(input.value.trim()===''){msg.textContent='Saisis une note sur 10.';return}change(Number(input.value))};
 document.querySelector('#gba-clear-note').onclick=()=>change(null);
}
function gbaBackupUI(){return '<details class="panel form-section"><summary>Sauvegarde de mes notes, cotations et liste à acheter</summary><p class="muted">Ces données restent privées sur cet appareil. Exporte ce fichier pour les transférer vers un autre navigateur ou ton iPhone. À l’import, les données du fichier remplacent les notes, les relevés et, si elle est incluse, la liste à acheter sur cet appareil.</p><div class="actions"><button id="gba-backup">Exporter ma sauvegarde JSON</button><label>Importer une sauvegarde<input id="gba-import" type="file" accept=".json,application/json"></label></div><p id="gba-backup-msg" class="message" aria-live="polite"></p><p class="tiny muted">Option : <a href="https://github.com/87vg95ykmb-a11y/GBA-Collection/blob/main/GUIDE-COTATIONS-EBAY.md" target="_blank" rel="noopener">configurer une collecte officielle eBay</a> (inactive par défaut). Les relevés manuels ne quittent pas ce navigateur.</p></details>'}
function gbaBindBackup(){
 document.querySelector('#gba-backup').onclick=()=>{const blob=new Blob([JSON.stringify({version:1,...gbaUser},null,2)],{type:'application/json'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='gba-museum-sauvegarde.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
 document.querySelector('#gba-import').onchange=async e=>{const f=e.target.files?.[0],msg=document.querySelector('#gba-backup-msg');if(!f)return;try{const data=JSON.parse(await f.text());if(data.version!==1||!data.ratings||!data.market||typeof data.ratings!=='object'||typeof data.market!=='object'||Array.isArray(data.ratings)||Array.isArray(data.market))throw Error();if(data.wishlist!==undefined&&!Array.isArray(data.wishlist))throw Error();if(!confirm('Remplacer les notes, les cotations et la liste à acheter (si incluse) sur cet appareil ?'))return;if(!gbaSave(gbaSanitize({...data,wishlist:data.wishlist??gbaUser.wishlist})))throw Error();location.reload()}catch{msg.textContent='Sauvegarde invalide ou stockage indisponible.'}finally{e.target.value=''}};
}
const gbaReviewSources={mc:'https://www.metacritic.com/browse/game/gba/all/all-time/metascore/',gr:grURL};
const gbaHttp=s=>typeof s==='string'&&/^https:\/\//.test(s);
function gbaCritics(c,d=euCached(c)){
 const result={};for(const [kind,field] of [['mc','metacritic'],['gr','grScore']]){
  const owned=euOwnedList(c).find(g=>gbaValidScore(g[field]));
  const seed=GBA_REVIEW_SEED[c.id]?.[kind],wiki=d.reviews?.[kind],archive=GBA_ARCHIVE_SCORES[c.id]?.[kind];
  if(kind==='mc'&&gbaValidScore(archive))result[kind]={v:archive,url:GBA_MC_ARCHIVE,label:'Metacritic · archive GBA du 07/10/2025'};
  else if(kind==='gr'&&Array.isArray(archive)&&gbaValidScore(archive[0]))result[kind]={v:archive[0],url:GBA_GR_ARCHIVE,label:'GameRankings · 08/12/2019 · '+archive[1]+' critique'+(archive[1]===1?'':'s')+(archive[1]<3?' (échantillon limité)':'')};
  else if(owned)result[kind]={v:owned[field],url:kind==='mc'&&gbaHttp(owned.metacriticUrl)?owned.metacriticUrl:gbaReviewSources[kind],label:'Note de la fiche collection'};
  else if(seed&&gbaValidScore(seed[0]))result[kind]={v:seed[0],url:seed[1],label:seed[1].includes('metacritic.com')?'Metacritic, classement GBA':'Source documentaire, version GBA'};
  else if(wiki&&gbaValidScore(wiki.v)&&gbaHttp(wiki.url))result[kind]={v:wiki.v,url:wiki.url,label:'Wikipédia, version GBA identifiée'};
 }return result;
}
function gbaCriticsFor(g){const c=GBA_BY_ID.get(gbaGameKey(g));return c?gbaCritics(c):{}}
function gbaCardRatings(c){const r=gbaCritics(c);return '<div class="score-chips"><span class="score-chip">MC <b>'+score(r.mc?.v,'/100')+'</b></span><span class="score-chip">GR <b>'+score(r.gr?.v,'%')+'</b></span>'+gbaRatingChip(c)+'</div>'}
function gbaCriticPanel(c,d){const r=gbaCritics(c,d);return '<section class="panel ratings"><h2>Notes de la presse</h2><div class="ratings-grid">'+[['mc','Metacritic · critiques','/100'],['gr','GameRankings · archive 2019','%']].map(([k,label,suffix])=>'<div><small>'+label+'</small><strong>'+score(r[k]?.v,suffix)+'</strong><p class="tiny muted">'+esc(r[k]?.label||'Aucune note GBA vérifiée')+'</p><a class="button" target="_blank" rel="noopener" href="'+esc(r[k]?.url||gbaReviewSources[k])+'">'+(r[k]?'Source':'Consulter '+(k==='mc'?'Metacritic':'l’archive'))+'</a></div>').join('')+'</div><p class="tiny muted">Les notes sont issues d’archives spécifiques à la GBA et des sources individuelles. GameRankings a fermé en 2019 ; une note issue d’une ou deux critiques est peu représentative. Aucun score n’est estimé pour les jeux non notés.</p></section>'}
function gbaReviewFromRows(rows,solo){
 const rv={};let headers=null;
 for(const cells of rows){
  if(cells.some(x=>/^(gba|game boy advance)$/i.test(x)))headers=cells;
  const k=/^metacritic$/i.test(cells[0]||'')?'mc':/^gamerankings$/i.test(cells[0]||'')?'gr':null;if(!k||rv[k]!=null)continue;
  let idx=headers&&headers.length===cells.length?headers.findIndex(x=>/^(gba|game boy advance)$/i.test(x)):-1;
  if(idx<1&&solo&&cells.length===2)idx=1;if(idx<1)continue;
  const m=cells[idx]?.match(/^(\d{1,3}(?:[.,]\d+)?)\s*(%|\/\s*100)(?=\s|$|\()/);
  if(!m)continue;const v=Number(m[1].replace(',','.'));if(gbaValidScore(v))rv[k]=v;
 }return rv;
}
async function gbaRetrieveWikiReviews(lang,p,sections){
 const sec=sections.find(s=>/^(reception|critical reception|accueil|critique|critiques)$/i.test(euPlain(s.line).replace(/<[^>]*>/g,'')));if(!sec)return {};
 const parse=async index=>{const d=await euApi(lang+'.wikipedia.org',{action:'parse',pageid:String(p.pageid),prop:'text',section:String(index)});const raw=d.parse?.text;return new DOMParser().parseFromString(typeof raw==='string'?raw:raw?.['*']||'','text/html')};
 const head=await parse(0);head.querySelectorAll('sup,.reference').forEach(n=>n.remove());
 let solo=false;
 for(const r of head.querySelectorAll('table.infobox tr')){
  const th=r.querySelector('th'),td=r.querySelector('td');
  if(th&&td&&/^(platforms?|plates?[- ]?formes?)$/i.test(euPlain(th.textContent)))solo=/^(game boy advance|gba)( \(gba\))?$/i.test(euPlain(td.textContent));
 }
 const doc=await parse(sec.index),out={};doc.querySelectorAll('sup,.reference').forEach(n=>n.remove());
 for(const t of doc.querySelectorAll('table')){
  const rows=[...t.rows].filter(r=>[...r.cells].every(c=>c.colSpan===1&&c.rowSpan===1)).map(r=>[...r.cells].map(c=>euPlain(c.textContent)));
  for(const [k,v] of Object.entries(gbaReviewFromRows(rows,solo)))out[k]={v,url:euRevUrl(euArticle(lang,p))};
 }return out;
}
function gbaMarketLinks(c,z){
 const g=euOwnedList(c).find(g=>gbaPersonalZone(g)===z),name=c.localTitles[z]||c.title;
 const region=GBA_ZONE_PERSONAL[z],q={title:name,region,ebayQuery:name+' '+({EU:'PAL',JP:'Japan',NA:'USA'})[z]};
 return {pc:g?pricechart(g):pricechart(q),eb:ebay(q),sold:'https://www.ebay.fr/sch/i.html?_nkw='+encodeURIComponent(query(q))+'&_sacat=139973&LH_Sold=1&LH_Complete=1'};
}
function gbaPriceShortcuts(c,z){
 z=z||gbaZones(c)[0];const links=gbaMarketLinks(c,z);
 return '<div class="gba-price-links"><a class="button" target="_blank" rel="noopener" href="'+esc(links.pc)+'" title="PriceCharting '+GBA_ZONE_LABEL[z]+'">PriceCharting</a><a class="button" target="_blank" rel="noopener" href="'+esc(links.sold)+'" title="Ventes eBay '+GBA_ZONE_LABEL[z]+'">eBay</a></div><details class="gba-quick-price"><summary>Relever une cote '+GBA_ZONE_SHORT[z]+'</summary><form data-quick-price="'+esc(c.id)+'" data-zone="'+z+'"><label>PriceCharting (USD)<input type="text" inputmode="decimal" placeholder="Ex. 25,50"></label><label>eBay (EUR) · 1 à 10 annonces<textarea rows="2" placeholder="10 ; 12 ; 15"></textarea></label><small>Cartouche seule, même région, hors port · relevé du jour.</small><button type="submit" class="primary">Enregistrer</button><p class="message" aria-live="polite"></p></form></details>';
}
function gbaMarketHistory(c,z,kind){
 const src=gbaUser.market[c.id+':'+z]?.[kind]||[],byDate={};
 if(kind==='ebay')for(const p of remote.catalogueSeries?.[c.id+':'+z]||[])if(gbaDate(p.date)&&gbaPositive(p.avg)&&Number.isInteger(p.count)&&p.count>=1&&p.count<=10)byDate[p.date]={...p,label:'API eBay · annonces comparables'};

 for(const g of euOwnedList(c).filter(g=>gbaPersonalZone(g)===z)){
  for(const p of (kind==='pc'?pcPoints(g):points(g)))byDate[p.date]={...p,label:'Exemplaire '+g.region};
 }
 for(const p of src)byDate[p.date]={...p,label:'Relevé personnel'};
 return Object.values(byDate).sort((a,b)=>a.date.localeCompare(b.date));
}
function gbaMarketRecord(c,z,kind){
 const p=gbaMarketHistory(c,z,kind).at(-1);if(p)return p;
 if(kind==='pc'){const g=euOwnedList(c).find(g=>gbaPersonalZone(g)===z&&pcReference(g));if(g){const ref=pcReference(g);return {...ref,label:'Ancien index · exemplaire '+g.region}}}
 return null;
}
function gbaMarketTrend(c,z,kind){
 const h=gbaMarketHistory(c,z,kind),p=h.at(-1),prev=h.at(-2);
 if(!prev||!p)return '<small class="muted">Historique : '+h.length+' relevé'+(h.length===1?'':'s')+' daté'+(h.length===1?'':'s')+'</small>';
 const diff=(p.avg/prev.avg-1)*100,sign=diff>0?'+':'';
 return '<small class="'+(diff>0?'up':diff<0?'down':'muted')+'">'+sign+diff.toFixed(1).replace('.',',')+' % depuis le '+esc(fmtDate(prev.date))+'</small>';
}
function gbaTileCotes(c,initialZone){
 const z=initialZone||gbaZones(c)[0],pc=gbaMarketRecord(c,z,'pc'),eb=gbaMarketRecord(c,z,'ebay');
 return '<div class="tiny muted">Cotes '+GBA_ZONE_SHORT[z]+' · PC '+usd(pc?.avg)+' · eBay '+money(eb?.avg)+(pc&&!pc.date?' (PC non datée)':'')+'</div>';
}
function gbaMarketPanel(c){
 return '<section class="market panel"><h2>Cotations par région · cartouche seule</h2><p class="muted">PriceCharting en USD ; eBay en EUR, moyenne des annonces comparables, hors port (pas les ventes conclues). Les montants non relevés restent vides.</p>'+gbaZones(c).map(z=>{
  const links=gbaMarketLinks(c,z),pc=gbaMarketRecord(c,z,'pc'),eb=gbaMarketRecord(c,z,'ebay');
  const summary=(p,k)=>'<strong>'+ (k==='pc'?usd(p?.avg):money(p?.avg))+'</strong><p class="tiny muted">'+(p?esc(p.label+' · '+(p.date?fmtDate(p.date):'date inconnue')+(k==='ebay'?' · '+p.count+'/10 annonces':'')):'Aucun relevé')+'</p>'+gbaMarketTrend(c,z,k);
  return '<div class="gba-market-region" style="border-top:1px solid var(--border);padding:16px 0"><h3>'+GBA_ZONE_LABEL[z]+'</h3><div class="ratings-grid" style="margin-top:10px"><div><small>PriceCharting</small>'+summary(pc,'pc')+'<a class="button" href="'+esc(links.pc)+'" target="_blank" rel="noopener">Chercher la cote</a></div><div><small>eBay · annonces</small>'+summary(eb,'ebay')+'<div class="actions"><a class="button" href="'+esc(links.eb)+'" target="_blank" rel="noopener">Annonces</a><a class="button" href="'+esc(links.sold)+'" target="_blank" rel="noopener">Ventes</a></div></div></div><details id="gba-market-details-'+z+'"><summary>Enregistrer un relevé '+GBA_ZONE_SHORT[z]+'</summary><form id="gba-market-form-'+z+'"><label>Date du relevé<input id="gba-date-'+z+'" type="date" max="'+today()+'" value="'+today()+'" required></label><label>PriceCharting · cartouche seule (USD)<input id="gba-pc-'+z+'" type="text" inputmode="decimal" placeholder="Ex. 25,50 (facultatif)"></label><label>eBay · 1 à 10 prix comparables en EUR, séparés par des points-virgules ou retours à la ligne<textarea id="gba-eb-'+z+'" rows="3" placeholder="10,50 ; 12 ; 14,90 (facultatif)"></textarea></label><p class="tiny muted">Vérifie l’édition, écarte reproductions, lots, boîtes et jeux complets. La recherche est un point de départ.</p><button class="primary" type="submit">Calculer et enregistrer</button><p class="message" id="gba-market-msg-'+z+'" aria-live="polite"></p></form></details></div>';
 }).join('')+'<p class="tiny muted">Les cotes manuelles sont sauvegardées sur cet appareil, sans publication. L’API eBay facultative nécessite une autorisation du service et des identifiants configurés sur GitHub. Les relevés d’un exemplaire déjà possédé sont identifiés séparément.</p></section>';
}
const gbaParsePrice=s=>/^\d+(?:[.,]\d{1,2})?$/.test(s.trim())?Number(s.trim().replace(',','.')):NaN;
function gbaRecordPrice(c,z,date,pcText,ebText){
 if(!gbaDate(date))return 'Date invalide.';
 const pc=pcText.trim()?gbaParsePrice(pcText):null,prices=ebText.split(/[;\n]+/).map(x=>x.trim()).filter(Boolean).map(gbaParsePrice);
 if(pc===null&&!prices.length)return 'Saisis au moins une cote ou des annonces.';
 if(pc!==null&&!gbaPositive(pc)||prices.length>10||prices.some(v=>!gbaPositive(v)))return 'Saisis des prix strictement positifs, et au maximum 10 annonces.';
 const k=c.id+':'+z,entry={...(gbaUser.market[k]||{})};
 if(pc!==null)entry.pc=[...(entry.pc||[]).filter(p=>p.date!==date),{date,avg:pc}];
 if(prices.length)entry.ebay=[...(entry.ebay||[]).filter(p=>p.date!==date),{date,avg:Math.round(prices.reduce((a,b)=>a+b,0)/prices.length*100)/100,count:prices.length}];
 return gbaSave(gbaSanitize({...gbaUser,market:{...gbaUser.market,[k]:entry}}))?'':'Stockage local indisponible.';
}
function gbaBindMarket(c,initialZone){
 for(const z of gbaZones(c))document.querySelector('#gba-market-form-'+z).onsubmit=e=>{e.preventDefault();const get=k=>document.querySelector('#gba-'+k+'-'+z).value,err=gbaRecordPrice(c,z,get('date'),get('pc'),get('eb'));
 if(err){document.querySelector('#gba-market-msg-'+z).textContent=err;return}
 renderEUDetail(c,initialZone);document.querySelector('#gba-market-details-'+z).open=true;document.querySelector('#gba-market-msg-'+z).textContent='Relevé enregistré.'};
}
function gbaSortScore(c,s){const r=gbaCritics(c);return s==='mine'?gbaMyRating(c)??-1:r[s]?.v??-1}

// IGDB manifests contain only cover IDs and public attribution, not credentials.
let gbaLocalCovers=read('gbaMuseum.manualCovers.v1',{});
if(!gbaLocalCovers||typeof gbaLocalCovers!=='object'||Array.isArray(gbaLocalCovers))gbaLocalCovers={};
const gbaCoverSearch=c=>'https://www.google.com/search?tbm=isch&q='+encodeURIComponent((c.localTitles?.EU||c.original||c.title)+' Game Boy Advance box art front');
function gbaExternalCover(c,detailed=false){
 const manual=gbaLocalCovers[c.id];if(manual&&typeof manual.url==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(manual.url)){
  return {url:manual.url,caption:'Jaquette sélectionnée sur cet appareil',source:/^https:\/\//.test(manual.source||'')?manual.source:null,sourceLabel:'Source de la jaquette'};
 }
 const rec=window.GBA_COVERS?.[c.id];if(rec?.provider==='IGDB'&&/^[a-zA-Z0-9_-]{1,80}$/.test(rec.imageId||'')&&/^https:\/\/www\.igdb\.com\/games\/[a-z0-9-]+$/.test(rec.source||'')){
  return {url:'https://images.igdb.com/igdb/image/upload/t_cover_big'+(detailed?'_2x':'')+'/'+rec.imageId+'.jpg',
       caption:'Jaquette de référence · IGDB.com · '+(rec.edition||'édition régionale non précisée'),source:rec.source,sourceLabel:'Fiche IGDB.com'};
 }
 if(rec?.provider==='Libretro'&&/^[a-f0-9]{40}$/.test(rec.commit||'')&&typeof rec.file==='string'&&rec.file.length<=260&&rec.file.endsWith('.png')&&!/[\/\\\x00-\x1f]/.test(rec.file)){
  const archive='libretro-thumbnails/Nintendo_-_Game_Boy_Advance',path=rec.commit+'/Named_Boxarts/'+encodeURIComponent(rec.file);
  return {url:'https://raw.githubusercontent.com/'+archive+'/'+path,
       caption:(rec.sharedCompilation?'Jaquette de la compilation commune':'Jaquette de référence')+' · Libretro · '+(rec.edition||'édition régionale non précisée'),
       source:'https://github.com/'+archive+'/blob/'+path,sourceLabel:'Jaquette et provenance (Libretro)'};
 }
 return null;
}
function gbaCoverDomain(url){
 try{const u=new URL(url);if(u.protocol!=='https:')return '';const p=u.hostname.toLowerCase().split('.');if(p.length<2)return '';const end=p.slice(-2).join('.');return ['co.uk','com.au','co.jp','co.nz','com.br','co.in'].includes(end)?p.slice(-3).join('.'):end}catch{return ''}
}
// 63-bit DCT hash; pairwise similarity between all members of a cluster.
const gbaPhashBasis=Array.from({length:8},(_,u)=>Array.from({length:32},(_,x)=>Math.cos((2*x+1)*u*Math.PI/64)));
function gbaHashPixels(p){
 const horiz=Array.from({length:32},(_,y)=>Array.from({length:8},(_,u)=>gbaPhashBasis[u].reduce((sum,b,x)=>sum+p[y*32+x]*b,0)));
 const vals=[];for(let v=0;v<8;v++)for(let u=0;u<8;u++)vals.push(horiz.reduce((sum,row,y)=>sum+row[u]*gbaPhashBasis[v][y],0));
 const rest=vals.slice(1),mid=[...rest].sort((a,b)=>a-b)[31];return rest.map(x=>+(x>mid));
}
const gbaHashDistance=(a,b)=>a.reduce((s,x,i)=>s+(x!==b[i]),0);
function gbaConsensus(items){
 const near=(a,b)=>gbaHashDistance(a.hash,b.hash)<=7;
 const groups=[];let bestDomains=0,bestSize=0;
 const visit=(group,available)=>{
  if(group.length+available.length<bestDomains)return;
  if(!available.length){
   const domains=new Set(group.map(x=>x.domain)).size;if(domains<4)return;
   if(domains>bestDomains||domains===bestDomains&&group.length>bestSize){bestDomains=domains;bestSize=group.length;groups.length=0}
   if(domains===bestDomains&&group.length===bestSize)groups.push(group);
   return;
  }
  for(let i=0;i<available.length;i++){const x=available[i];visit([...group,x],available.slice(i+1).filter(y=>near(x,y)))}
 };
 visit([],items.slice(0,20));
 if(!groups.length)return {status:'insufficient'};
 const g=groups[0];if(groups.slice(1).some(other=>other.every(x=>!g.some(y=>y.index===x.index))))return {status:'ambiguous'};
 return {status:'ok',group:g,domains:bestDomains,best:[...g].sort((a,b)=>b.area-a.area||a.index-b.index)[0]};
}
async function gbaReadCandidate(file,source,index){
 if(!file.type.startsWith('image/')||file.size>20*1024*1024||!gbaCoverDomain(source))return null;
 const uri=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=uri;await img.decode();
  const w=img.naturalWidth,h=img.naturalHeight;if(w<120||h<100||w/h>2.2||h/w>2.2)return null;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});canvas.width=32;canvas.height=32;
  ctx.fillStyle='#fff';ctx.fillRect(0,0,32,32);ctx.drawImage(img,0,0,32,32);
  const a=ctx.getImageData(0,0,32,32).data,gray=Array.from({length:1024},(_,i)=>.299*a[i*4]+.587*a[i*4+1]+.114*a[i*4+2]);
  const hash=gbaHashPixels(gray),scale=Math.min(1,512/Math.max(w,h));canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
  return {index,hash,area:w*h,source,domain:gbaCoverDomain(source),url:canvas.toDataURL('image/jpeg',.84)};
 }catch{return null}finally{URL.revokeObjectURL(uri)}
}
function gbaCoverReviewPanel(c){
 const record=window.GBA_COVERS?.[c.id];
 const jpSearch='https://www.google.com/search?tbm=isch&hl=ja&gl=jp&q='+encodeURIComponent((c.localTitles?.JP||c.title)+' ゲームボーイアドバンス パッケージ');
 const verify=record?.verification&&/^https:\/\/(?:www\.)?(?:nintendo\.co\.jp|consoledictionary\.com|jpsearch\.go\.jp|super-famicom\.jp|suruga-ya\.jp|titlescreen\.org|raido\.moe|regvault\.org)\//.test(record.verification)?'<a class="button" target="_blank" rel="noopener" href="'+esc(record.verification)+'">Référence du titre et de l’édition</a>':'';
 return '<section class="market panel"><h2>Jaquette du jeu</h2><p class="muted">Jaquettes de référence : IGDB et archives Libretro, identifiées par titre et édition. Les photographies de tes exemplaires sont toujours prioritaires. Les illustrations restent la propriété de leurs ayants droit.</p>'+(record?.sharedCompilation?'<p class="notice">Ce jeu est inclus dans une cartouche de compilation : la jaquette est commune aux trois fiches Aggravation, Sorry! et Scrabble Junior.</p>':'')+'<div class="actions" style="margin-top:12px"><a class="button" target="_blank" rel="noopener" href="'+esc(gbaCoverSearch(c))+'">Chercher dans Google Images</a>'+(c.regions.includes('JP')?'<a class="button" target="_blank" rel="noopener" href="'+esc(jpSearch)+'">Chercher la jaquette au Japon</a>':'')+verify+'</div><details id="gba-cover-review"><summary>Choisir une image Google ou comparer jusqu’à 20</summary><p class="muted">Télécharge uniquement des images que tu es autorisé à utiliser. Sélectionne les fichiers dans l’ordre des sources et saisis une adresse de page HTTPS par ligne (pas l’adresse du moteur Google). Le script cherche quatre images similaires venant de quatre sites différents ; à défaut, il propose la première image exploitable, à vérifier manuellement. La sélection reste sur cet appareil.</p><form id="gba-cover-form"><label>Photos candidates (1 à 20)<input id="gba-cover-files" type="file" accept="image/*" multiple required></label><label>Adresses des pages sources, une par ligne dans le même ordre<textarea id="gba-cover-sources" rows="4" placeholder="https://site-exemple.fr/jeu"></textarea></label><button class="primary" type="submit">Comparer les images</button></form><div id="gba-cover-result" aria-live="polite"></div>'+(gbaLocalCovers[c.id]?'<button type="button" id="gba-cover-remove">Retirer ma jaquette locale</button>':'')+'</details></section>';
}
function gbaBindCoverReview(c,zone){
 const form=document.querySelector('#gba-cover-form'),result=document.querySelector('#gba-cover-result');if(!form||!result)return;
 form.onsubmit=async e=>{
  e.preventDefault();const files=[...document.querySelector('#gba-cover-files').files],sources=document.querySelector('#gba-cover-sources').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  if(files.length<1||files.length>20||files.length!==sources.length||sources.some(s=>!gbaCoverDomain(s))){result.textContent='Choisis 1 à 20 fichiers et indique exactement une URL HTTPS source par fichier.';return}
  result.textContent='Comparaison en cours…';const submit=form.querySelector('button');submit.disabled=true;
  const data=[];try{
   for(let i=0;i<files.length;i++){const item=await gbaReadCandidate(files[i],sources[i],i);if(item)data.push(item)}
   const res=gbaConsensus(data);
   if(!data.length){result.textContent='Aucun fichier image exploitable.';return}
   const best=res.status==='ok'?res.best:data[0];
   const status=res.status==='ok'?res.group.length+' images similaires · '+res.domains+' sites distincts':'Première image exploitable · validation manuelle indispensable';
   result.innerHTML='<div style="margin-top:14px"><p><strong>'+esc(status)+'</strong></p><img alt="Jaquette proposée à contrôler" src="'+esc(best.url)+'" style="display:block;width:100%;max-width:320px;max-height:300px;object-fit:contain;margin:12px 0"><p class="tiny muted">Candidat '+(best.index+1)+' : '+esc(best.domain)+'. Vérifie qu’il s’agit bien de la face avant du jeu Game Boy Advance.</p><label><input id="gba-cover-confirm" type="checkbox" style="width:auto;min-height:auto"> Je confirme la bonne jaquette et que son utilisation est autorisée.</label><button id="gba-cover-save" type="button" class="primary">Enregistrer cette jaquette sur cet appareil</button><p class="message" id="gba-cover-feedback"></p></div>';
   document.querySelector('#gba-cover-save').onclick=()=>{
    if(!document.querySelector('#gba-cover-confirm').checked){document.querySelector('#gba-cover-feedback').textContent='Confirme d’abord la jaquette et son droit d’utilisation.';return}
    const next={...gbaLocalCovers,[c.id]:{url:best.url,source:best.source}};
    if(!save('gbaMuseum.manualCovers.v1',next)){document.querySelector('#gba-cover-feedback').textContent='Stockage local plein ou indisponible.';return}
    gbaLocalCovers=next;renderEUDetail(c,zone);
   };
  }catch{result.textContent='Impossible de comparer ces fichiers.'}finally{submit.disabled=false}
 };
 if(gbaLocalCovers[c.id])document.querySelector('#gba-cover-remove').onclick=()=>{const next={...gbaLocalCovers};delete next[c.id];if(save('gbaMuseum.manualCovers.v1',next)){gbaLocalCovers=next;renderEUDetail(c,zone)}};
}

euNavigation();
const params=new URLSearchParams(location.search);
const selected=allGames.find(g=>g.id===params.get('jeu')),euSelected=GBA_BY_ID.get(params.get('titre'));
const zone=GBA_ZONES.includes(params.get('zone'))?params.get('zone'):'';
if(selected)renderDetail(selected);
else if(euSelected)renderEUDetail(euSelected,zone);
else if(params.has('acheter'))renderGBACatalogue('',true);
else if(params.has('catalogue'))renderGBACatalogue(gbaZoneFromQuery(params.get('catalogue')));
else renderHome();
