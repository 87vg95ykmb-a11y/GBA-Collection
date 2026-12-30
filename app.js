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
const GBA_REMOVED_KEY='gbaMuseum.collection.removed.v1';
let gbaRemoved=read(GBA_REMOVED_KEY,{});
if(!gbaRemoved||typeof gbaRemoved!=='object'||Array.isArray(gbaRemoved))gbaRemoved={};
const gbaIsRemoved=id=>Object.prototype.hasOwnProperty.call(gbaRemoved,id)&&gbaRemoved[id]===true;
// Reserve all IDs, including removed copies, so their QR links and old price records cannot be reused.
const gbaNextCopyId=()=>String(Math.max(0,...games.map(g=>Number(g.id)||0),...Object.keys(overrides).map(id=>Number(id)||0),...Object.keys(gbaRemoved).map(id=>Number(id)||0))+1).padStart(3,'0');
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
 const cached=g.catalogueId&&!g.genre?euCached(GBA_BY_ID.get(g.catalogueId)||{id:g.catalogueId}).genres?.[0]:'';
 return [...new Set(custom.length?custom:(GBA_GAME_TYPES[g.id]||[g.genre||cached||'À renseigner']))];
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

function mergeGames(){allGames=games.map(g=>({...g,...(overrides[g.id]||{})}));for(const g of Object.values(overrides))if(!games.some(x=>x.id===g.id))allGames.push(g);allGames=allGames.filter(g=>!gbaIsRemoved(g.id))}
mergeGames();
const clean=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const url=g=>location.href.split('?')[0].split('#')[0]+'?jeu='+encodeURIComponent(g.id);
const edition=g=>({'Japon':'JAP JP','USA':'USA NTSC','France':'FR français','Europe':'PAL EUR'})[g.region]||'';
const query=g=>[g.ebayQuery||g.title,g.pcConsole||'GBA',g.region==='Japon'?'JAP':g.region==='USA'?'USA':g.region==='France'?'FR':g.region==='Europe'?'PAL':''].filter(Boolean).join(' ');
const ebay=g=>'https://www.ebay.fr/sch/i.html?_nkw='+encodeURIComponent(query(g))+'&_sacat=139973&LH_BIN=1&LH_ItemCondition=3000&_sop=12';
const sold=g=>ebay(g)+'&LH_Sold=1&LH_Complete=1';
const wiki=g=>'https://fr.wikipedia.org/w/index.php?search='+encodeURIComponent(g.title+' jeu vidéo');
const pricechart=g=>g.pcUrl||'https://www.pricecharting.com/search-products?q='+encodeURIComponent((g.pcTitle||g.title)+' '+(g.pcConsole|| (g.region==='Japon'?'JP GameBoy Advance':g.region==='USA'?'GameBoy Advance':'PAL GameBoy Advance')))+'&type=prices';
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
function scoreBadges(g){const cr=gbaCriticsFor(g);return '<div class="score-chips"><span class="score-chip" title="Metascore GBA">MC <b>'+score(g.metacritic??cr.mc?.v,'')+'</b></span><span class="score-chip" title="GameRankings, archive 2019">GR <b>'+score(cr.gr?.v??g.grScore,'%')+'</b></span>'+gbaRegionalChips(cr)+gbaRatingChip(g)+'</div>'}
function ratings(g){const cr=gbaCriticsFor(g);return '<section class="panel ratings"><h2>Accueil critique</h2><div class="ratings-grid"><div><small>Metacritic · critiques</small><strong>'+score(cr.mc?.v??g.metacritic,'/100')+'</strong><p class="tiny muted">'+esc(cr.mc?.label||g.metacriticNote||(g.metacritic==null?'Aucune note GBA vérifiée':'Metascore GBA'))+'</p>'+((cr.mc?.url||g.metacriticUrl)?'<a class="button" href="'+esc(cr.mc?.url||g.metacriticUrl)+'" target="_blank" rel="noopener">Source</a>':'')+'</div><div><small>GameRankings · archive 2019</small><strong>'+score(cr.gr?.v??g.grScore,'%')+'</strong><p class="tiny muted">'+esc(cr.gr?.label||(g.grReviews?g.grReviews+' critiques agrégées':g.grScore!=null?'Score archivé':'Aucune note GBA vérifiée'))+'</p><a class="button" href="'+esc(cr.gr?.url||grURL)+'" target="_blank" rel="noopener">Source / archive</a></div>'+gbaRegionalReviewHTML(cr)+'</div>'+(g.ratingsNote?'<p class="notice">'+esc(g.ratingsNote)+'</p>':'')+(g.id==='031'?'<p class="muted">Les deux jeux de cette compilation sont évalués séparément ; aucune moyenne artificielle n’a été créée.</p>':'')+'</section>'}
function pcMarket(g){let p=pcReference(g),hist=pcPoints(g).slice(-12).reverse();return '<section class="market panel"><h2>PriceCharting · cote de référence</h2><div class="market-top"><div><div class="market-value">'+usd(p?.avg)+'</div><p class="'+trendClass(g,'pc')+'">'+esc(trendText(g,'pc'))+'</p><small>'+esc(pcLabel(p))+'</small>'+(p?.source==='archive'?'<p class="notice">Cotation d’un index antérieur ; date exacte inconnue. Non incluse dans la courbe ni le total.</p>':'')+'</div><div>'+chart(g,false,'pc')+'</div></div><p class="muted">Cartouche seule (loose), région '+esc(g.pcConsole||'à confirmer')+'. Prix PriceCharting calculé à partir de ventes conclues ; montant en dollars US. La cote suppose un exemplaire standard, sans correction pour l’état particulier de ta cartouche.</p><div class="actions"><a class="button primary" href="'+esc(pricechart(g))+'" target="_blank" rel="noopener">Voir PriceCharting et son historique</a>'+(p?.url?'<a class="button" href="'+esc(p.url)+'" target="_blank" rel="noopener">Source du relevé</a>':'')+'</div><details><summary>Enregistrer une cote PriceCharting</summary><p class="muted">Sur PriceCharting, sélectionne la région correcte et la valeur Loose en USD ; entre le montant affiché et la date de consultation. Aucun abonnement nécessaire pour un relevé manuel.</p><form id="pc-form"><div class="price-inputs"><label>Date<input id="pc-date" type="date" max="'+today()+'" value="'+today()+'" required></label><label>Prix en USD<input id="pc-price" inputmode="decimal" placeholder="USD" required></label></div><button class="primary" type="submit">Enregistrer la cote</button> <button type="button" id="export-pc-detail">Exporter pricecharting.js</button><p class="message" id="pc-message"></p></form></details><details><summary>Historique PriceCharting ('+hist.length+(pcPoints(g).length>12?' derniers':'')+')</summary>'+(hist.length?'<table class="history"><thead><tr><th>Date</th><th>Cote</th><th>Source</th></tr></thead><tbody>'+hist.map(x=>'<tr><td>'+esc(fmtDate(x.date))+'</td><td>'+usd(x.avg)+'</td><td>'+esc(pcLabel(x))+'</td></tr>').join('')+'</tbody></table>':'<p class="muted">Aucune observation datée.</p>')+'</details></section>'}

const legacyValue=g=>latest(g)?.avg??g.value??null;
const value=g=>copyEstimate(g)?.mid??matchedPrice(g,"ebay")?.avg??legacyValue(g);
const age=p=>Math.max(0,Math.floor((new Date(today())-new Date(p.date))/86400000));
function recent(g,kind='ebay'){let until=new Date(today());let start=new Date(until-55*86400000);return (kind==='pc'?pcPoints(g):points(g)).filter(p=>new Date(p.date)>=start&&new Date(p.date)<=until)}
function trend(g,kind='ebay'){let p=recent(g,kind);if(p.length<2)return null;return (p.at(-1).avg/p[0].avg-1)*100}
function trendText(g,kind='ebay'){let t=trend(g,kind);return t===null?'Historique à constituer':(t>0?'+':'')+t.toLocaleString('fr-FR',{maximumFractionDigits:1})+' % sur la période'}
function trendClass(g,kind='ebay'){const t=trend(g,kind);return t===null||t===0?'muted':t>0?'up':'down'}
function source(p){return p.source==='ebay'?'eBay automatique':'Relevé manuel eBay'}
function status(g){let p=matchedPrice(g,'ebay')||latest(g);return p?(p.count<10?'Partiel · ':'')+p.count+'/10 annonces'+(age(p)>7?' · ancien':''):g.value!=null?'Estimation initiale':'Pas de cote'}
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
function imageMarkup(g){if(g.image)return '<img loading="lazy" src="'+esc(g.image)+'" alt="'+esc('Photo de '+g.title)+'">';const c=GBA_BY_ID.get(gbaGameKey(g));return c?euThumb(c,euCached(c)):'<div class="placeholder">Photo à ajouter</div>'}
function download(name,content){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/javascript;charset=utf-8'}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function exportGames(){download('games.js','const games = '+JSON.stringify(allGames,null,2)+';\n')}
function exportPrices(){const series={...remote.series};for(const g of allGames){let p=points(g);if(p.length)series[g.id]=p}download('prices.js','window.GBA_PRICE_DATA = '+JSON.stringify({...remote,schema:1,series},null,2)+';\n')}
function exportPC(){const series={...pcRemote.series};for(const g of allGames){let p=pcPoints(g);if(p.length)series[g.id]=p}download('pricecharting.js','window.GBA_PC_DATA = '+JSON.stringify({...pcRemote,schema:1,series},null,2)+';\n')}
function renderHome(){
 const allGames=windowMuseumGames().filter(g=>inScope(GBA_BY_ID.get(euMatches(g))));
 const GBA_CATALOGUE=windowMuseumTitles().filter(inScope);
 const baseCount=GBA_CATALOGUE.filter(c=>euOwned(c)).length;const datedPC=allGames.map(g=>matchedPrice(g,'pc')||pcLatest(g)).filter(Boolean),pcObserved=datedPC.length,pcTotal=datedPC.reduce((a,p)=>a+p.avg,0);const covered=allGames.map(copyEstimate).filter(Boolean),subtotal=covered.reduce((sum,r)=>sum+r.mid,0);let total=allGames.reduce((s,g)=>s+(value(g)||0),0),missing=allGames.filter(g=>value(g)==null).length;
 app.innerHTML='<section class="hero"><div><h1>Ma collection</h1><p class="muted">Tes jeux, leur histoire et leur valeur.</p></div><div class="actions"><a href="?catalogue=world" class="button">Catalogue mondial</a><a id="add" class="button primary" href="?rechercher=1">Rechercher un jeu</a></div></section><section class="stats"><div class="stat"><small>Références</small><strong>'+allGames.length+'</strong><small>Exemplaires</small></div><div class="stat"><small>Total indicatif · ventes puis annonces et anciennes estimations</small><strong>'+money(missing===allGames.length?null:total)+'</strong><small>'+missing+' sans estimation · '+covered.length+' sur ventes récentes ('+money(covered.length?subtotal:null)+')</small></div><div class="stat"><small>PriceCharting · support seul</small><strong>'+usd(pcObserved?pcTotal:null)+'</strong><small>'+pcObserved+' / '+allGames.length+' références</small></div><div class="stat"><small>Progression du catalogue</small><strong>'+baseCount+' / '+GBA_CATALOGUE.length+'</strong><small>'+Math.round(baseCount/GBA_CATALOGUE.length*1000)/10+' % · toutes éditions confondues</small></div></section><p class="notice">PriceCharting (USD) et eBay (EUR) sont deux cotations indépendantes. Les anciens index non datés ne comptent pas dans le total PriceCharting. Les courbes affichent uniquement des observations réelles.</p><div class="controls"><input id="q" placeholder="Rechercher un jeu…" aria-label="Rechercher un jeu"><select id="r" aria-label="Région"><option value="">Toutes régions</option>'+[...new Set(allGames.map(g=>g.region))].map(r=>'<option>'+esc(r)+'</option>').join('')+'</select><select id="genre" aria-label="Genre"><option value="">Tous les genres</option>'+[...new Set(allGames.flatMap(genreOptions))].sort((a,b)=>a.localeCompare(b,'fr')).map(r=>'<option>'+esc(r)+'</option>').join('')+'</select><select id="sort" aria-label="Trier"><option value="title">Titre A–Z</option><option value="pc">Cote PriceCharting décroissante</option><option value="value">Valeur eBay / estimée décroissante</option><option value="mc">Metacritic décroissant</option><option value="gr">GameRankings décroissant</option><option value="ign">IGN décroissant</option><option value="famitsu">Famitsu décroissant</option><option value="chirimen">Chirimen décroissant</option><option value="bangumi">Bangumi décroissant</option><option value="minimap">Minimap décroissant</option><option value="mine">Ma note décroissante</option><option value="year">Année</option></select></div><p class="count" id="count"></p><div class="grid" id="list"></div><details class="panel form-section"><summary>Sauvegarde et partage de mes modifications</summary><p class="muted">Tes ajouts manuels sont enregistrés sur cet appareil. Pour les partager avec ton iPhone, télécharge les fichiers modifiés et remplace-les sur ton hébergement GitHub Pages.</p><div class="actions" style="margin-top:12px"><button id="export-games">Exporter games.js</button><button id="export-prices">Exporter prices.js</button><button id="export-pc">Exporter pricecharting.js</button></div></details>'+gbaBackupUI()+'<div id="editor"></div>';
 gbaBindBackup();
 const filters=()=>{let q=clean(document.querySelector('#q').value),r=document.querySelector('#r').value,ge=document.querySelector('#genre').value,s=document.querySelector('#sort').value;let shown=allGames.filter(g=>clean(g.title+' '+(g.ebayQuery||'')+' '+genreOptions(g).join(' ')).includes(q)&&(!r||g.region===r)&&(!ge||genreOptions(g).includes(ge))).sort((a,b)=>s==='pc'?(pcReference(b)?.avg??-1)-(pcReference(a)?.avg??-1):s==='mc'?(b.metacritic??gbaCriticsFor(b).mc?.v??-1)-(a.metacritic??gbaCriticsFor(a).mc?.v??-1):s==='gr'?(b.grScore??gbaCriticsFor(b).gr?.v??-1)-(a.grScore??gbaCriticsFor(a).gr?.v??-1):['ign','famitsu','chirimen','bangumi','minimap'].includes(s)?(gbaCriticsFor(b)[s]?.v??-1)-(gbaCriticsFor(a)[s]?.v??-1):s==='mine'?(gbaMyRating(b)??-1)-(gbaMyRating(a)??-1):s==='value'?(value(b)??-1)-(value(a)??-1):s==='year'?a.year-b.year:a.title.localeCompare(b.title,'fr'));document.querySelector('#count').textContent=shown.length+' jeu'+(shown.length!==1?'x':'');document.querySelector('#list').innerHTML=shown.length?shown.map(g=>'<a class="game" href="?jeu='+encodeURIComponent(g.id)+'"><div class="game-media">'+imageMarkup(g)+'</div><div class="game-content"><span class="meta">'+esc(g.region)+' · '+esc(g.year)+' · '+esc(genreTypes(g)[0])+'</span><h2>'+esc(g.title)+'</h2><div class="game-price"><div><strong>'+usd(pcReference(g)?.avg)+'</strong><small>PriceCharting · '+esc(pcLabel(pcReference(g)))+'</small></div>'+chart(g,true,'pc')+'</div><div class="game-price secondary-price"><div><strong>'+money(value(g))+'</strong><small>'+esc(copyEstimate(g)?'Médiane · '+copyEstimate(g).n+' ventes':status(g))+'</small></div>'+chart(g,true)+'</div>'+scoreBadges(g)+'</div></a>').join(''):'<p class="no-results">Aucun jeu ne correspond.</p>'};
 document.querySelectorAll('.controls input,.controls select').forEach(e=>e.addEventListener('input',filters));filters();
 document.querySelector('#export-games').onclick=exportGames;document.querySelector('#export-prices').onclick=exportPrices;document.querySelector('#export-pc').onclick=exportPC
}
/* Gameplay: verified game and platform links, only instantiated on a game detail. */
const GBA_GAMEPLAY = {"eu-554":{"yt":"d2pNOcWuRlk","start":715,"dm":"x9nthi2"},"eu-555":{"yt":"_6uv4msYJiM","start":740},"eu-556":{"yt":"oBuA3SN0dtw","start":720},"eu-560":{"yt":"rAib7ceM8lw","start":588},"eu-221":{"yt":"IW6NKW9ozrE","start":120},"eu-400":{"yt":"2euDSlH-_VY","start":1128},"eu-214":{"yt":"hk_jqMVFcH0","start":460},"eu-213":{"yt":"e_5zgvJKoWY","start":75},"eu-468":{"yt":"Y9T5m1tjGzA","start":400},"eu-730":{"yt":"axjPyzUR6Fw","start":70},"eu-806":{"yt":"wJPSs6f9aNk","start":155},"eu-724":{"yt":"nGIZa9lwDT4","start":120},"eu-726":{"yt":"-4mC3mKifus","start":150},"eu-841":{"yt":"vjX1QoGRWxE","start":125},"eu-725":{"yt":"UMpSt4ss-tM","start":100},"eu-427":{"yt":"33K7phmxxu8","start":90},"eu-222":{"yt":"mJDG6k5gRoQ","start":335},"eu-676":{"yt":"KVVHwWQFMr8","start":90},"eu-678":{"yt":"sdS3oIybgNE","start":120},"eu-836":{"yt":"YZELq5-y5DY","start":195},"eu-347":{"yt":"zbkFXdZjcC0","start":195},"eu-061":{"yt":"gel1DfrkY0I","start":80},"eu-566":{"yt":"WIj6FgQy3mo","start":70},"eu-416":{"yt":"xhy9sRKzM4Q","start":75},"eu-418":{"yt":"3UGtQVwPaTA","start":90},"eu-503":{"yt":"cmjSgttjjUA","start":8},"eu-237":{"yt":"9TTq0atjBAM","start":180},"eu-327":{"yt":"QLcHtL9uG4E","start":360},"eu-673":{"yt":"am4x7aZHI4w","start":60},"eu-127":{"yt":"jJsyPl0ZTYI","start":40},"eu-266":{"yt":"K-E5qpRjFrk","start":100},"world-212":{"yt":"CSAiVqg5kGE","start":80},"world-213":{"yt":"Jk0GBvjxKWI","start":1000},"world-470":{"yt":"CqavEZm4UXE","start":80},"world-448":{"yt":"OTsC6y25L9o","start":100},"world-449":{"yt":"gSWpTY8L-qU","start":100},"world-447":{"yt":"GNd7-v75_aI","start":180},"world-655":{"yt":"3Cu7EEq8p5U","start":180},"eu-742":{"yt":"SdUyuj9BCkg","start":865},"eu-094":{"yt":"eAHbzvCO3uc","start":180},"eu-009":{"yt":"hNA9mIhlTqo","start":210},"eu-010":{"yt":"mqtbFFI3dus","start":590},"eu-304":{"yt":"RY6viqCnNmQ","start":360},"eu-305":{"yt":"-8pwO_MbwIk","start":420},"eu-106":{"yt":"suGt68lQ0r4","start":275},"eu-107":{"yt":"bvrjM-NtWGg","start":180},"eu-108":{"yt":"3_HvEtjqI5U","start":215},"eu-278":{"yt":"n3OVfPf_1d4","start":300},"eu-279":{"yt":"Miv9QeUvZEM","start":300},"world-433":{"yt":"i6rPJJjLQ9c","start":900},"eu-469":{"yt":"WINinwf6_Yc","start":65},"eu-383":{"yt":"e-x1GSHFzGU","start":40},"eu-384":{"yt":"sjDZR7YsTeE","start":105},"eu-425":{"yt":"ZoVuzyngKps","start":750},"eu-274":{"yt":"A3yIbNFy5UI","start":300},"eu-667":{"yt":"aCbbdS5t8nU","start":95},"eu-668":{"yt":"BJNtLM3Ua4k","start":80},"eu-669":{"yt":"kAOaORo2L7w","start":145},"eu-259":{"yt":"hvogup7JUes","start":90},"eu-258":{"yt":"m6u9K09z4vs","start":100},"eu-039":{"yt":"MOnHSZrkhRE","start":430},"eu-807":{"yt":"52VTRZZXM0M","start":340},"eu-328":{"yt":"xzzYKoTdP0A","start":1290},"eu-462":{"yt":"rvT80apgcmM","start":180,"dm":"xa13h3w"},"eu-452":{"yt":"-TrutmFRTtU","start":400},"eu-076":{"yt":"OWppMbFWSRw","start":160},"eu-467":{"yt":"Ay2s9vyu9o8","start":55,"dm":"x9hlmws"},"eu-046":{"yt":"N0TydRUYoXQ","start":4,"duration":8,"source":"VGL"},"eu-047":{"yt":"N0TydRUYoXQ","start":14,"duration":8,"source":"VGL"},"eu-048":{"yt":"N0TydRUYoXQ","start":24,"duration":8,"source":"VGL"},"world-024":{"yt":"N0TydRUYoXQ","start":34,"duration":8,"source":"VGL"},"world-025":{"yt":"N0TydRUYoXQ","start":44,"duration":8,"source":"VGL"},"world-026":{"yt":"N0TydRUYoXQ","start":54,"duration":8,"source":"VGL"},"world-027":{"yt":"N0TydRUYoXQ","start":64,"duration":8,"source":"VGL"},"world-028":{"yt":"N0TydRUYoXQ","start":74,"duration":8,"source":"VGL"},"world-029":{"yt":"N0TydRUYoXQ","start":84,"duration":8,"source":"VGL"},"world-030":{"yt":"N0TydRUYoXQ","start":94,"duration":8,"source":"VGL"},"world-031":{"yt":"N0TydRUYoXQ","start":104,"duration":8,"source":"VGL"},"world-032":{"yt":"N0TydRUYoXQ","start":114,"duration":8,"source":"VGL"},"world-033":{"yt":"N0TydRUYoXQ","start":124,"duration":8,"source":"VGL"},"world-035":{"yt":"N0TydRUYoXQ","start":144,"duration":8,"source":"VGL"},"world-034":{"yt":"N0TydRUYoXQ","start":154,"duration":8,"source":"VGL"},"eu-049":{"yt":"N0TydRUYoXQ","start":164,"duration":8,"source":"VGL"},"eu-051":{"yt":"N0TydRUYoXQ","start":184,"duration":8,"source":"VGL"},"eu-052":{"yt":"N0TydRUYoXQ","start":194,"duration":8,"source":"VGL"},"eu-053":{"yt":"N0TydRUYoXQ","start":204,"duration":8,"source":"VGL"},"world-038":{"yt":"N0TydRUYoXQ","start":214,"duration":8,"source":"VGL"},"eu-054":{"yt":"N0TydRUYoXQ","start":224,"duration":8,"source":"VGL"},"eu-055":{"yt":"N0TydRUYoXQ","start":234,"duration":8,"source":"VGL"},"eu-056":{"yt":"N0TydRUYoXQ","start":244,"duration":8,"source":"VGL"},"eu-057":{"yt":"N0TydRUYoXQ","start":254,"duration":8,"source":"VGL"},"eu-058":{"yt":"N0TydRUYoXQ","start":264,"duration":8,"source":"VGL"},"eu-059":{"yt":"N0TydRUYoXQ","start":274,"duration":8,"source":"VGL"},"world-039":{"yt":"N0TydRUYoXQ","start":284,"duration":8,"source":"VGL"},"world-040":{"yt":"N0TydRUYoXQ","start":294,"duration":8,"source":"VGL"},"eu-060":{"yt":"N0TydRUYoXQ","start":304,"duration":8,"source":"VGL"},"world-041":{"yt":"N0TydRUYoXQ","start":314,"duration":8,"source":"VGL"},"world-042":{"yt":"N0TydRUYoXQ","start":334,"duration":8,"source":"VGL"},"world-043":{"yt":"N0TydRUYoXQ","start":344,"duration":8,"source":"VGL"},"world-044":{"yt":"N0TydRUYoXQ","start":354,"duration":8,"source":"VGL"},"eu-062":{"yt":"N0TydRUYoXQ","start":364,"duration":8,"source":"VGL"},"world-045":{"yt":"N0TydRUYoXQ","start":374,"duration":8,"source":"VGL"},"world-046":{"yt":"N0TydRUYoXQ","start":384,"duration":8,"source":"VGL"},"world-047":{"yt":"N0TydRUYoXQ","start":394,"duration":8,"source":"VGL"},"eu-063":{"yt":"N0TydRUYoXQ","start":404,"duration":8,"source":"VGL"},"world-048":{"yt":"N0TydRUYoXQ","start":414,"duration":8,"source":"VGL"},"eu-064":{"yt":"N0TydRUYoXQ","start":434,"duration":8,"source":"VGL"},"eu-065":{"yt":"N0TydRUYoXQ","start":444,"duration":8,"source":"VGL"},"eu-066":{"yt":"N0TydRUYoXQ","start":454,"duration":8,"source":"VGL"},"eu-067":{"yt":"N0TydRUYoXQ","start":464,"duration":8,"source":"VGL"},"world-050":{"yt":"N0TydRUYoXQ","start":474,"duration":8,"source":"VGL"},"eu-068":{"yt":"N0TydRUYoXQ","start":484,"duration":8,"source":"VGL"},"eu-069":{"yt":"N0TydRUYoXQ","start":494,"duration":8,"source":"VGL"},"eu-070":{"yt":"N0TydRUYoXQ","start":504,"duration":8,"source":"VGL"},"eu-071":{"yt":"N0TydRUYoXQ","start":514,"duration":8,"source":"VGL"},"eu-072":{"yt":"N0TydRUYoXQ","start":524,"duration":8,"source":"VGL"},"world-051":{"yt":"N0TydRUYoXQ","start":534,"duration":8,"source":"VGL"},"world-052":{"yt":"N0TydRUYoXQ","start":544,"duration":8,"source":"VGL"},"world-053":{"yt":"N0TydRUYoXQ","start":554,"duration":8,"source":"VGL"},"world-054":{"yt":"N0TydRUYoXQ","start":564,"duration":8,"source":"VGL"},"world-055":{"yt":"N0TydRUYoXQ","start":574,"duration":8,"source":"VGL"},"world-056":{"yt":"N0TydRUYoXQ","start":584,"duration":8,"source":"VGL"},"world-057":{"yt":"N0TydRUYoXQ","start":594,"duration":8,"source":"VGL"},"eu-073":{"yt":"N0TydRUYoXQ","start":604,"duration":8,"source":"VGL"},"world-058":{"yt":"N0TydRUYoXQ","start":614,"duration":8,"source":"VGL"},"world-059":{"yt":"N0TydRUYoXQ","start":624,"duration":8,"source":"VGL"},"eu-074":{"yt":"N0TydRUYoXQ","start":634,"duration":8,"source":"VGL"},"world-060":{"yt":"N0TydRUYoXQ","start":644,"duration":8,"source":"VGL"},"world-061":{"yt":"N0TydRUYoXQ","start":654,"duration":8,"source":"VGL"},"world-062":{"yt":"N0TydRUYoXQ","start":664,"duration":8,"source":"VGL"},"world-063":{"yt":"N0TydRUYoXQ","start":674,"duration":8,"source":"VGL"},"eu-075":{"yt":"N0TydRUYoXQ","start":684,"duration":8,"source":"VGL"},"eu-077":{"yt":"N0TydRUYoXQ","start":744,"duration":8,"source":"VGL"},"world-068":{"yt":"N0TydRUYoXQ","start":754,"duration":8,"source":"VGL"},"world-069":{"yt":"N0TydRUYoXQ","start":764,"duration":8,"source":"VGL"},"world-070":{"yt":"N0TydRUYoXQ","start":774,"duration":8,"source":"VGL"},"world-072":{"yt":"N0TydRUYoXQ","start":794,"duration":8,"source":"VGL"},"world-073":{"yt":"N0TydRUYoXQ","start":804,"duration":8,"source":"VGL"},"eu-078":{"yt":"N0TydRUYoXQ","start":814,"duration":8,"source":"VGL"},"eu-079":{"yt":"N0TydRUYoXQ","start":824,"duration":8,"source":"VGL"},"eu-080":{"yt":"N0TydRUYoXQ","start":834,"duration":8,"source":"VGL"},"world-074":{"yt":"N0TydRUYoXQ","start":844,"duration":8,"source":"VGL"},"world-075":{"yt":"N0TydRUYoXQ","start":854,"duration":8,"source":"VGL"},"world-078":{"yt":"N0TydRUYoXQ","start":884,"duration":8,"source":"VGL"},"world-079":{"yt":"N0TydRUYoXQ","start":894,"duration":8,"source":"VGL"},"eu-081":{"yt":"N0TydRUYoXQ","start":904,"duration":8,"source":"VGL"},"eu-082":{"yt":"N0TydRUYoXQ","start":914,"duration":8,"source":"VGL"},"eu-083":{"yt":"N0TydRUYoXQ","start":924,"duration":8,"source":"VGL"},"eu-084":{"yt":"N0TydRUYoXQ","start":934,"duration":8,"source":"VGL"},"eu-085":{"yt":"N0TydRUYoXQ","start":944,"duration":8,"source":"VGL"},"eu-086":{"yt":"N0TydRUYoXQ","start":954,"duration":8,"source":"VGL"},"eu-087":{"yt":"N0TydRUYoXQ","start":964,"duration":8,"source":"VGL"},"eu-088":{"yt":"N0TydRUYoXQ","start":974,"duration":8,"source":"VGL"},"eu-089":{"yt":"N0TydRUYoXQ","start":984,"duration":8,"source":"VGL"},"eu-090":{"yt":"N0TydRUYoXQ","start":1004,"duration":8,"source":"VGL"},"eu-091":{"yt":"N0TydRUYoXQ","start":1014,"duration":8,"source":"VGL"},"eu-092":{"yt":"N0TydRUYoXQ","start":1024,"duration":8,"source":"VGL"},"eu-093":{"yt":"N0TydRUYoXQ","start":1034,"duration":8,"source":"VGL"},"eu-095":{"yt":"N0TydRUYoXQ","start":1054,"duration":8,"source":"VGL"},"eu-096":{"yt":"ErPiaJFW3Hc","start":4,"duration":8,"source":"VGL"},"world-080":{"yt":"ErPiaJFW3Hc","start":14,"duration":8,"source":"VGL"},"eu-097":{"yt":"ErPiaJFW3Hc","start":24,"duration":8,"source":"VGL"},"world-081":{"yt":"ErPiaJFW3Hc","start":44,"duration":8,"source":"VGL"},"eu-099":{"yt":"ErPiaJFW3Hc","start":54,"duration":8,"source":"VGL"},"eu-100":{"yt":"ErPiaJFW3Hc","start":64,"duration":8,"source":"VGL"},"world-082":{"yt":"ErPiaJFW3Hc","start":74,"duration":8,"source":"VGL"},"world-084":{"yt":"ErPiaJFW3Hc","start":94,"duration":8,"source":"VGL"},"world-085":{"yt":"ErPiaJFW3Hc","start":104,"duration":8,"source":"VGL"},"world-086":{"yt":"ErPiaJFW3Hc","start":114,"duration":8,"source":"VGL"},"world-087":{"yt":"ErPiaJFW3Hc","start":124,"duration":8,"source":"VGL"},"eu-101":{"yt":"ErPiaJFW3Hc","start":134,"duration":8,"source":"VGL"},"eu-102":{"yt":"ErPiaJFW3Hc","start":144,"duration":8,"source":"VGL"},"eu-103":{"yt":"ErPiaJFW3Hc","start":154,"duration":8,"source":"VGL"},"eu-104":{"yt":"ErPiaJFW3Hc","start":164,"duration":8,"source":"VGL"},"world-088":{"yt":"ErPiaJFW3Hc","start":174,"duration":8,"source":"VGL"},"world-089":{"yt":"ErPiaJFW3Hc","start":184,"duration":8,"source":"VGL"},"eu-105":{"yt":"ErPiaJFW3Hc","start":194,"duration":8,"source":"VGL"},"eu-219":{"yt":"ErPiaJFW3Hc","start":234,"duration":8,"source":"VGL"},"eu-109":{"yt":"ErPiaJFW3Hc","start":244,"duration":8,"source":"VGL"},"eu-110":{"yt":"ErPiaJFW3Hc","start":254,"duration":8,"source":"VGL"},"eu-111":{"yt":"ErPiaJFW3Hc","start":264,"duration":8,"source":"VGL"},"world-090":{"yt":"ErPiaJFW3Hc","start":274,"duration":8,"source":"VGL"},"eu-112":{"yt":"ErPiaJFW3Hc","start":284,"duration":8,"source":"VGL"},"eu-113":{"yt":"ErPiaJFW3Hc","start":294,"duration":8,"source":"VGL"},"world-091":{"yt":"ErPiaJFW3Hc","start":304,"duration":8,"source":"VGL"},"eu-114":{"yt":"ErPiaJFW3Hc","start":314,"duration":8,"source":"VGL"},"eu-115":{"yt":"ErPiaJFW3Hc","start":324,"duration":8,"source":"VGL"},"eu-116":{"yt":"ErPiaJFW3Hc","start":334,"duration":8,"source":"VGL"},"world-093":{"yt":"ErPiaJFW3Hc","start":354,"duration":8,"source":"VGL"},"eu-117":{"yt":"ErPiaJFW3Hc","start":364,"duration":8,"source":"VGL"},"eu-118":{"yt":"ErPiaJFW3Hc","start":374,"duration":8,"source":"VGL"},"world-094":{"yt":"ErPiaJFW3Hc","start":384,"duration":8,"source":"VGL"},"world-095":{"yt":"ErPiaJFW3Hc","start":394,"duration":8,"source":"VGL"},"world-096":{"yt":"ErPiaJFW3Hc","start":404,"duration":8,"source":"VGL"},"world-097":{"yt":"ErPiaJFW3Hc","start":414,"duration":8,"source":"VGL"},"eu-119":{"yt":"ErPiaJFW3Hc","start":424,"duration":8,"source":"VGL"},"eu-120":{"yt":"ErPiaJFW3Hc","start":434,"duration":8,"source":"VGL"},"eu-121":{"yt":"ErPiaJFW3Hc","start":444,"duration":8,"source":"VGL"},"eu-122":{"yt":"ErPiaJFW3Hc","start":454,"duration":8,"source":"VGL"},"eu-123":{"yt":"ErPiaJFW3Hc","start":464,"duration":8,"source":"VGL"},"eu-124":{"yt":"ErPiaJFW3Hc","start":474,"duration":8,"source":"VGL"},"eu-126":{"yt":"ErPiaJFW3Hc","start":484,"duration":8,"source":"VGL"},"eu-128":{"yt":"ErPiaJFW3Hc","start":504,"duration":8,"source":"VGL"},"eu-125":{"yt":"ErPiaJFW3Hc","start":514,"duration":8,"source":"VGL"},"eu-129":{"yt":"ErPiaJFW3Hc","start":524,"duration":8,"source":"VGL"},"eu-130":{"yt":"ErPiaJFW3Hc","start":534,"duration":8,"source":"VGL"},"eu-131":{"yt":"ErPiaJFW3Hc","start":544,"duration":8,"source":"VGL"},"eu-132":{"yt":"ErPiaJFW3Hc","start":554,"duration":8,"source":"VGL"},"world-098":{"yt":"ErPiaJFW3Hc","start":564,"duration":8,"source":"VGL"},"eu-133":{"yt":"ErPiaJFW3Hc","start":574,"duration":8,"source":"VGL"},"eu-134":{"yt":"ErPiaJFW3Hc","start":584,"duration":8,"source":"VGL"},"world-099":{"yt":"ErPiaJFW3Hc","start":594,"duration":8,"source":"VGL"},"eu-135":{"yt":"ErPiaJFW3Hc","start":604,"duration":8,"source":"VGL"},"world-100":{"yt":"ErPiaJFW3Hc","start":614,"duration":8,"source":"VGL"},"eu-136":{"yt":"ErPiaJFW3Hc","start":624,"duration":8,"source":"VGL"},"world-101":{"yt":"ErPiaJFW3Hc","start":634,"duration":8,"source":"VGL"},"eu-137":{"yt":"ErPiaJFW3Hc","start":644,"duration":8,"source":"VGL"},"eu-138":{"yt":"ErPiaJFW3Hc","start":654,"duration":8,"source":"VGL"},"eu-139":{"yt":"ErPiaJFW3Hc","start":664,"duration":8,"source":"VGL"},"eu-140":{"yt":"ErPiaJFW3Hc","start":674,"duration":8,"source":"VGL"},"eu-141":{"yt":"ErPiaJFW3Hc","start":684,"duration":8,"source":"VGL"},"eu-142":{"yt":"ErPiaJFW3Hc","start":694,"duration":8,"source":"VGL"},"eu-143":{"yt":"ErPiaJFW3Hc","start":704,"duration":8,"source":"VGL"},"eu-145":{"yt":"ErPiaJFW3Hc","start":714,"duration":8,"source":"VGL"},"eu-144":{"yt":"ErPiaJFW3Hc","start":724,"duration":8,"source":"VGL"},"eu-146":{"yt":"ErPiaJFW3Hc","start":734,"duration":8,"source":"VGL"},"eu-147":{"yt":"ErPiaJFW3Hc","start":744,"duration":8,"source":"VGL"},"world-103":{"yt":"ErPiaJFW3Hc","start":754,"duration":8,"source":"VGL"},"world-104":{"yt":"ErPiaJFW3Hc","start":764,"duration":8,"source":"VGL"},"world-105":{"yt":"ErPiaJFW3Hc","start":774,"duration":8,"source":"VGL"},"world-106":{"yt":"ErPiaJFW3Hc","start":784,"duration":8,"source":"VGL"},"world-102":{"yt":"ErPiaJFW3Hc","start":794,"duration":8,"source":"VGL"},"eu-148":{"yt":"ErPiaJFW3Hc","start":804,"duration":8,"source":"VGL"},"eu-149":{"yt":"ErPiaJFW3Hc","start":814,"duration":8,"source":"VGL"},"world-107":{"yt":"ErPiaJFW3Hc","start":824,"duration":8,"source":"VGL"},"eu-150":{"yt":"ErPiaJFW3Hc","start":834,"duration":8,"source":"VGL"},"eu-151":{"yt":"ErPiaJFW3Hc","start":844,"duration":8,"source":"VGL"},"world-108":{"yt":"ErPiaJFW3Hc","start":864,"duration":8,"source":"VGL"},"eu-153":{"yt":"ErPiaJFW3Hc","start":874,"duration":8,"source":"VGL"},"world-109":{"yt":"ErPiaJFW3Hc","start":884,"duration":8,"source":"VGL"},"world-110":{"yt":"ErPiaJFW3Hc","start":894,"duration":8,"source":"VGL"},"world-111":{"yt":"Vjfy7DGgNpU","start":4,"duration":8,"source":"VGL"},"world-113":{"yt":"Vjfy7DGgNpU","start":24,"duration":8,"source":"VGL"},"world-114":{"yt":"Vjfy7DGgNpU","start":34,"duration":8,"source":"VGL"},"world-115":{"yt":"Vjfy7DGgNpU","start":44,"duration":8,"source":"VGL"},"eu-156":{"yt":"Vjfy7DGgNpU","start":64,"duration":8,"source":"VGL"},"world-117":{"yt":"Vjfy7DGgNpU","start":74,"duration":8,"source":"VGL"},"eu-157":{"yt":"Vjfy7DGgNpU","start":84,"duration":8,"source":"VGL"},"eu-158":{"yt":"Vjfy7DGgNpU","start":94,"duration":8,"source":"VGL"},"eu-159":{"yt":"Vjfy7DGgNpU","start":104,"duration":8,"source":"VGL"},"eu-160":{"yt":"Vjfy7DGgNpU","start":114,"duration":8,"source":"VGL"},"eu-161":{"yt":"Vjfy7DGgNpU","start":124,"duration":8,"source":"VGL"},"eu-162":{"yt":"Vjfy7DGgNpU","start":134,"duration":8,"source":"VGL"},"world-118":{"yt":"Vjfy7DGgNpU","start":144,"duration":8,"source":"VGL"},"eu-163":{"yt":"Vjfy7DGgNpU","start":154,"duration":8,"source":"VGL"},"eu-164":{"yt":"Vjfy7DGgNpU","start":164,"duration":8,"source":"VGL"},"world-119":{"yt":"Vjfy7DGgNpU","start":174,"duration":8,"source":"VGL"},"world-120":{"yt":"Vjfy7DGgNpU","start":184,"duration":8,"source":"VGL"},"eu-166":{"yt":"Vjfy7DGgNpU","start":204,"duration":8,"source":"VGL"},"world-124":{"yt":"Vjfy7DGgNpU","start":244,"duration":8,"source":"VGL"},"world-125":{"yt":"Vjfy7DGgNpU","start":254,"duration":8,"source":"VGL"},"eu-167":{"yt":"Vjfy7DGgNpU","start":264,"duration":8,"source":"VGL"},"eu-168":{"yt":"Vjfy7DGgNpU","start":274,"duration":8,"source":"VGL"},"world-127":{"yt":"Vjfy7DGgNpU","start":284,"duration":8,"source":"VGL"},"world-128":{"yt":"Vjfy7DGgNpU","start":294,"duration":8,"source":"VGL"},"world-126":{"yt":"Vjfy7DGgNpU","start":304,"duration":8,"source":"VGL"},"eu-815":{"yt":"Vjfy7DGgNpU","start":314,"duration":8,"source":"VGL"},"eu-816":{"yt":"Vjfy7DGgNpU","start":324,"duration":8,"source":"VGL"},"eu-169":{"yt":"Vjfy7DGgNpU","start":334,"duration":8,"source":"VGL"},"eu-170":{"yt":"Vjfy7DGgNpU","start":344,"duration":8,"source":"VGL"},"eu-171":{"yt":"Vjfy7DGgNpU","start":354,"duration":8,"source":"VGL"},"eu-172":{"yt":"Vjfy7DGgNpU","start":364,"duration":8,"source":"VGL"},"eu-173":{"yt":"Vjfy7DGgNpU","start":394,"duration":8,"source":"VGL"},"eu-175":{"yt":"Vjfy7DGgNpU","start":414,"duration":8,"source":"VGL"},"eu-176":{"yt":"Vjfy7DGgNpU","start":434,"duration":8,"source":"VGL"},"eu-177":{"yt":"Vjfy7DGgNpU","start":444,"duration":8,"source":"VGL"},"eu-178":{"yt":"Vjfy7DGgNpU","start":454,"duration":8,"source":"VGL"},"eu-179":{"yt":"Vjfy7DGgNpU","start":464,"duration":8,"source":"VGL"},"eu-180":{"yt":"Vjfy7DGgNpU","start":474,"duration":8,"source":"VGL"},"eu-181":{"yt":"Vjfy7DGgNpU","start":484,"duration":8,"source":"VGL"},"eu-182":{"yt":"Vjfy7DGgNpU","start":494,"duration":8,"source":"VGL"},"eu-183":{"yt":"Vjfy7DGgNpU","start":504,"duration":8,"source":"VGL"},"eu-184":{"yt":"Vjfy7DGgNpU","start":514,"duration":8,"source":"VGL"},"eu-185":{"yt":"Vjfy7DGgNpU","start":524,"duration":8,"source":"VGL"},"eu-186":{"yt":"Vjfy7DGgNpU","start":544,"duration":8,"source":"VGL"},"eu-187":{"yt":"Vjfy7DGgNpU","start":554,"duration":8,"source":"VGL"},"eu-188":{"yt":"Vjfy7DGgNpU","start":564,"duration":8,"source":"VGL"},"eu-189":{"yt":"Vjfy7DGgNpU","start":574,"duration":8,"source":"VGL"},"eu-190":{"yt":"Vjfy7DGgNpU","start":584,"duration":8,"source":"VGL"},"world-130":{"yt":"Vjfy7DGgNpU","start":594,"duration":8,"source":"VGL"},"eu-192":{"yt":"Vjfy7DGgNpU","start":614,"duration":8,"source":"VGL"},"eu-193":{"yt":"Vjfy7DGgNpU","start":624,"duration":8,"source":"VGL"},"eu-196":{"yt":"Vjfy7DGgNpU","start":634,"duration":8,"source":"VGL"},"eu-197":{"yt":"Vjfy7DGgNpU","start":644,"duration":8,"source":"VGL"},"eu-198":{"yt":"Vjfy7DGgNpU","start":654,"duration":8,"source":"VGL"},"eu-199":{"yt":"Vjfy7DGgNpU","start":674,"duration":8,"source":"VGL"},"eu-200":{"yt":"Vjfy7DGgNpU","start":684,"duration":8,"source":"VGL"},"eu-201":{"yt":"Vjfy7DGgNpU","start":694,"duration":8,"source":"VGL"},"eu-194":{"yt":"Vjfy7DGgNpU","start":704,"duration":8,"source":"VGL"},"eu-202":{"yt":"Vjfy7DGgNpU","start":714,"duration":8,"source":"VGL"},"eu-203":{"yt":"Vjfy7DGgNpU","start":724,"duration":8,"source":"VGL"},"eu-204":{"yt":"Vjfy7DGgNpU","start":784,"duration":8,"source":"VGL"},"eu-205":{"yt":"Vjfy7DGgNpU","start":794,"duration":8,"source":"VGL"},"eu-206":{"yt":"Vjfy7DGgNpU","start":804,"duration":8,"source":"VGL"},"eu-207":{"yt":"Vjfy7DGgNpU","start":814,"duration":8,"source":"VGL"},"eu-208":{"yt":"Vjfy7DGgNpU","start":824,"duration":8,"source":"VGL"},"world-131":{"yt":"Vjfy7DGgNpU","start":834,"duration":8,"source":"VGL"},"world-132":{"yt":"Vjfy7DGgNpU","start":844,"duration":8,"source":"VGL"},"world-134":{"yt":"Vjfy7DGgNpU","start":864,"duration":8,"source":"VGL"},"eu-210":{"yt":"Vjfy7DGgNpU","start":884,"duration":8,"source":"VGL"},"eu-211":{"yt":"Vjfy7DGgNpU","start":894,"duration":8,"source":"VGL"},"eu-212":{"yt":"Vjfy7DGgNpU","start":904,"duration":8,"source":"VGL"},"world-137":{"yt":"Vjfy7DGgNpU","start":944,"duration":8,"source":"VGL"},"eu-215":{"yt":"Vjfy7DGgNpU","start":954,"duration":8,"source":"VGL"},"world-136":{"yt":"Vjfy7DGgNpU","start":964,"duration":8,"source":"VGL"},"world-141":{"yt":"Vjfy7DGgNpU","start":994,"duration":8,"source":"VGL"},"eu-216":{"yt":"Vjfy7DGgNpU","start":1024,"duration":8,"source":"VGL"},"eu-218":{"yt":"Vjfy7DGgNpU","start":1044,"duration":8,"source":"VGL"},"world-144":{"yt":"Vjfy7DGgNpU","start":1054,"duration":8,"source":"VGL"},"eu-220":{"yt":"Vjfy7DGgNpU","start":1074,"duration":8,"source":"VGL"},"world-148":{"yt":"Vjfy7DGgNpU","start":1094,"duration":8,"source":"VGL"},"world-146":{"yt":"Vjfy7DGgNpU","start":1104,"duration":8,"source":"VGL"},"world-147":{"yt":"Vjfy7DGgNpU","start":1114,"duration":8,"source":"VGL"},"eu-224":{"yt":"Vjfy7DGgNpU","start":1124,"duration":8,"source":"VGL"},"eu-225":{"yt":"Vjfy7DGgNpU","start":1134,"duration":8,"source":"VGL"},"eu-223":{"yt":"Vjfy7DGgNpU","start":1154,"duration":8,"source":"VGL"},"world-149":{"yt":"Vjfy7DGgNpU","start":1164,"duration":8,"source":"VGL"},"world-152":{"yt":"Vjfy7DGgNpU","start":1194,"duration":8,"source":"VGL"},"world-153":{"yt":"Vjfy7DGgNpU","start":1204,"duration":8,"source":"VGL"},"eu-226":{"yt":"Vjfy7DGgNpU","start":1214,"duration":8,"source":"VGL"},"eu-251":{"yt":"o_mfpti17sk","start":4,"duration":8,"source":"VGL"},"eu-238":{"yt":"o_mfpti17sk","start":14,"duration":8,"source":"VGL"},"eu-239":{"yt":"o_mfpti17sk","start":24,"duration":8,"source":"VGL"},"eu-240":{"yt":"o_mfpti17sk","start":34,"duration":8,"source":"VGL"},"eu-241":{"yt":"o_mfpti17sk","start":44,"duration":8,"source":"VGL"},"eu-242":{"yt":"o_mfpti17sk","start":54,"duration":8,"source":"VGL"},"world-161":{"yt":"o_mfpti17sk","start":74,"duration":8,"source":"VGL"},"world-162":{"yt":"o_mfpti17sk","start":84,"duration":8,"source":"VGL"},"world-163":{"yt":"o_mfpti17sk","start":94,"duration":8,"source":"VGL"},"eu-244":{"yt":"o_mfpti17sk","start":104,"duration":8,"source":"VGL"},"eu-245":{"yt":"o_mfpti17sk","start":114,"duration":8,"source":"VGL"},"eu-246":{"yt":"o_mfpti17sk","start":134,"duration":8,"source":"VGL"},"eu-247":{"yt":"o_mfpti17sk","start":144,"duration":8,"source":"VGL"},"eu-248":{"yt":"o_mfpti17sk","start":154,"duration":8,"source":"VGL"},"eu-249":{"yt":"o_mfpti17sk","start":164,"duration":8,"source":"VGL"},"eu-250":{"yt":"o_mfpti17sk","start":174,"duration":8,"source":"VGL"},"eu-252":{"yt":"o_mfpti17sk","start":184,"duration":8,"source":"VGL"},"world-166":{"yt":"o_mfpti17sk","start":194,"duration":8,"source":"VGL"},"world-167":{"yt":"o_mfpti17sk","start":204,"duration":8,"source":"VGL"},"world-169":{"yt":"o_mfpti17sk","start":224,"duration":8,"source":"VGL"},"world-170":{"yt":"o_mfpti17sk","start":234,"duration":8,"source":"VGL"},"world-171":{"yt":"o_mfpti17sk","start":244,"duration":8,"source":"VGL"},"world-172":{"yt":"o_mfpti17sk","start":254,"duration":8,"source":"VGL"},"world-173":{"yt":"o_mfpti17sk","start":264,"duration":8,"source":"VGL"},"world-175":{"yt":"o_mfpti17sk","start":284,"duration":8,"source":"VGL"},"eu-254":{"yt":"-Prv1nv3QGs","start":4,"duration":8,"source":"VGL"},"eu-255":{"yt":"-Prv1nv3QGs","start":14,"duration":8,"source":"VGL"},"world-176":{"yt":"-Prv1nv3QGs","start":24,"duration":8,"source":"VGL"},"world-180":{"yt":"-Prv1nv3QGs","start":64,"duration":8,"source":"VGL"},"world-181":{"yt":"-Prv1nv3QGs","start":74,"duration":8,"source":"VGL"},"world-182":{"yt":"-Prv1nv3QGs","start":84,"duration":8,"source":"VGL"},"world-183":{"yt":"-Prv1nv3QGs","start":94,"duration":8,"source":"VGL"},"world-185":{"yt":"-Prv1nv3QGs","start":104,"duration":8,"source":"VGL"},"world-186":{"yt":"-Prv1nv3QGs","start":114,"duration":8,"source":"VGL"},"world-187":{"yt":"-Prv1nv3QGs","start":124,"duration":8,"source":"VGL"},"world-191":{"yt":"-Prv1nv3QGs","start":134,"duration":8,"source":"VGL"},"world-192":{"yt":"-Prv1nv3QGs","start":154,"duration":8,"source":"VGL"},"world-188":{"yt":"-Prv1nv3QGs","start":174,"duration":8,"source":"VGL"},"world-190":{"yt":"-Prv1nv3QGs","start":184,"duration":8,"source":"VGL"},"world-194":{"yt":"-Prv1nv3QGs","start":204,"duration":8,"source":"VGL"},"world-195":{"yt":"-Prv1nv3QGs","start":214,"duration":8,"source":"VGL"},"world-196":{"yt":"-Prv1nv3QGs","start":224,"duration":8,"source":"VGL"},"world-198":{"yt":"-Prv1nv3QGs","start":244,"duration":8,"source":"VGL"},"world-199":{"yt":"-Prv1nv3QGs","start":254,"duration":8,"source":"VGL"},"world-200":{"yt":"-Prv1nv3QGs","start":264,"duration":8,"source":"VGL"},"world-201":{"yt":"-Prv1nv3QGs","start":274,"duration":8,"source":"VGL"},"world-202":{"yt":"-Prv1nv3QGs","start":284,"duration":8,"source":"VGL"},"world-203":{"yt":"-Prv1nv3QGs","start":294,"duration":8,"source":"VGL"},"eu-260":{"yt":"-Prv1nv3QGs","start":304,"duration":8,"source":"VGL"},"world-204":{"yt":"-Prv1nv3QGs","start":324,"duration":8,"source":"VGL"},"world-206":{"yt":"-Prv1nv3QGs","start":344,"duration":8,"source":"VGL"},"world-207":{"yt":"-Prv1nv3QGs","start":354,"duration":8,"source":"VGL"},"eu-267":{"yt":"-Prv1nv3QGs","start":404,"duration":8,"source":"VGL"},"eu-268":{"yt":"-Prv1nv3QGs","start":424,"duration":8,"source":"VGL"},"eu-269":{"yt":"-Prv1nv3QGs","start":434,"duration":8,"source":"VGL"},"eu-270":{"yt":"-Prv1nv3QGs","start":444,"duration":8,"source":"VGL"},"eu-271":{"yt":"-Prv1nv3QGs","start":454,"duration":8,"source":"VGL"},"eu-272":{"yt":"-Prv1nv3QGs","start":474,"duration":8,"source":"VGL"},"eu-273":{"yt":"-Prv1nv3QGs","start":484,"duration":8,"source":"VGL"},"eu-275":{"yt":"-Prv1nv3QGs","start":494,"duration":8,"source":"VGL"},"eu-280":{"yt":"-Prv1nv3QGs","start":534,"duration":8,"source":"VGL"},"world-209":{"yt":"-Prv1nv3QGs","start":544,"duration":8,"source":"VGL"},"eu-281":{"yt":"-Prv1nv3QGs","start":554,"duration":8,"source":"VGL"},"eu-284":{"yt":"-Prv1nv3QGs","start":564,"duration":8,"source":"VGL"},"world-210":{"yt":"-Prv1nv3QGs","start":574,"duration":8,"source":"VGL"},"eu-285":{"yt":"-Prv1nv3QGs","start":584,"duration":8,"source":"VGL"},"eu-286":{"yt":"-Prv1nv3QGs","start":594,"duration":8,"source":"VGL"},"eu-287":{"yt":"-Prv1nv3QGs","start":604,"duration":8,"source":"VGL"},"eu-288":{"yt":"-Prv1nv3QGs","start":614,"duration":8,"source":"VGL"},"eu-289":{"yt":"-Prv1nv3QGs","start":624,"duration":8,"source":"VGL"},"eu-290":{"yt":"-Prv1nv3QGs","start":634,"duration":8,"source":"VGL"},"eu-291":{"yt":"-Prv1nv3QGs","start":644,"duration":8,"source":"VGL"},"eu-292":{"yt":"-Prv1nv3QGs","start":654,"duration":8,"source":"VGL"},"world-211":{"yt":"-Prv1nv3QGs","start":664,"duration":8,"source":"VGL"},"world-214":{"yt":"-Prv1nv3QGs","start":694,"duration":8,"source":"VGL"},"world-179":{"yt":"-Prv1nv3QGs","start":764,"duration":8,"source":"VGL"},"world-219":{"yt":"FlbnEtHqIaM","start":4,"duration":8,"source":"VGL"},"world-220":{"yt":"FlbnEtHqIaM","start":14,"duration":8,"source":"VGL"},"world-221":{"yt":"FlbnEtHqIaM","start":24,"duration":8,"source":"VGL"},"world-222":{"yt":"FlbnEtHqIaM","start":34,"duration":8,"source":"VGL"},"world-223":{"yt":"FlbnEtHqIaM","start":44,"duration":8,"source":"VGL"},"world-224":{"yt":"FlbnEtHqIaM","start":64,"duration":8,"source":"VGL"},"world-225":{"yt":"FlbnEtHqIaM","start":74,"duration":8,"source":"VGL"},"world-226":{"yt":"FlbnEtHqIaM","start":84,"duration":8,"source":"VGL"},"world-227":{"yt":"FlbnEtHqIaM","start":94,"duration":8,"source":"VGL"},"world-229":{"yt":"FlbnEtHqIaM","start":114,"duration":8,"source":"VGL"},"eu-294":{"yt":"FlbnEtHqIaM","start":134,"duration":8,"source":"VGL"},"world-230":{"yt":"FlbnEtHqIaM","start":154,"duration":8,"source":"VGL"},"world-231":{"yt":"FlbnEtHqIaM","start":164,"duration":8,"source":"VGL"},"eu-297":{"yt":"FlbnEtHqIaM","start":174,"duration":8,"source":"VGL"},"eu-296":{"yt":"FlbnEtHqIaM","start":184,"duration":8,"source":"VGL"},"eu-298":{"yt":"FlbnEtHqIaM","start":194,"duration":8,"source":"VGL"},"world-232":{"yt":"FlbnEtHqIaM","start":204,"duration":8,"source":"VGL"},"world-233":{"yt":"FlbnEtHqIaM","start":214,"duration":8,"source":"VGL"},"eu-299":{"yt":"FlbnEtHqIaM","start":224,"duration":8,"source":"VGL"},"world-235":{"yt":"FlbnEtHqIaM","start":234,"duration":8,"source":"VGL"},"world-239":{"yt":"FlbnEtHqIaM","start":274,"duration":8,"source":"VGL"},"world-240":{"yt":"FlbnEtHqIaM","start":284,"duration":8,"source":"VGL"},"world-241":{"yt":"FlbnEtHqIaM","start":294,"duration":8,"source":"VGL"},"world-242":{"yt":"FlbnEtHqIaM","start":304,"duration":8,"source":"VGL"},"world-243":{"yt":"FlbnEtHqIaM","start":314,"duration":8,"source":"VGL"},"world-244":{"yt":"FlbnEtHqIaM","start":324,"duration":8,"source":"VGL"},"eu-300":{"yt":"FlbnEtHqIaM","start":334,"duration":8,"source":"VGL"},"world-245":{"yt":"FlbnEtHqIaM","start":344,"duration":8,"source":"VGL"},"eu-301":{"yt":"FlbnEtHqIaM","start":354,"duration":8,"source":"VGL"},"eu-302":{"yt":"FlbnEtHqIaM","start":364,"duration":8,"source":"VGL"},"world-246":{"yt":"FlbnEtHqIaM","start":374,"duration":8,"source":"VGL"},"eu-303":{"yt":"FlbnEtHqIaM","start":394,"duration":8,"source":"VGL"},"eu-306":{"yt":"FlbnEtHqIaM","start":424,"duration":8,"source":"VGL"},"world-247":{"yt":"FlbnEtHqIaM","start":434,"duration":8,"source":"VGL"},"world-248":{"yt":"FlbnEtHqIaM","start":454,"duration":8,"source":"VGL"},"eu-308":{"yt":"FlbnEtHqIaM","start":464,"duration":8,"source":"VGL"},"world-249":{"yt":"FlbnEtHqIaM","start":474,"duration":8,"source":"VGL"},"world-250":{"yt":"FlbnEtHqIaM","start":484,"duration":8,"source":"VGL"},"eu-309":{"yt":"FlbnEtHqIaM","start":494,"duration":8,"source":"VGL"},"eu-310":{"yt":"FlbnEtHqIaM","start":504,"duration":8,"source":"VGL"},"eu-311":{"yt":"FlbnEtHqIaM","start":514,"duration":8,"source":"VGL"},"eu-312":{"yt":"FlbnEtHqIaM","start":524,"duration":8,"source":"VGL"},"eu-313":{"yt":"FlbnEtHqIaM","start":534,"duration":8,"source":"VGL"},"world-251":{"yt":"FlbnEtHqIaM","start":544,"duration":8,"source":"VGL"},"eu-314":{"yt":"FlbnEtHqIaM","start":554,"duration":8,"source":"VGL"},"world-253":{"yt":"FlbnEtHqIaM","start":574,"duration":8,"source":"VGL"},"world-254":{"yt":"FlbnEtHqIaM","start":584,"duration":8,"source":"VGL"},"world-255":{"yt":"FlbnEtHqIaM","start":594,"duration":8,"source":"VGL"},"world-256":{"yt":"vAhy4lAfrUI","start":4,"duration":8,"source":"VGL"},"world-257":{"yt":"vAhy4lAfrUI","start":14,"duration":8,"source":"VGL"},"world-259":{"yt":"vAhy4lAfrUI","start":24,"duration":8,"source":"VGL"},"world-260":{"yt":"vAhy4lAfrUI","start":34,"duration":8,"source":"VGL"},"world-261":{"yt":"vAhy4lAfrUI","start":54,"duration":8,"source":"VGL"},"world-262":{"yt":"vAhy4lAfrUI","start":64,"duration":8,"source":"VGL"},"world-263":{"yt":"vAhy4lAfrUI","start":74,"duration":8,"source":"VGL"},"world-264":{"yt":"vAhy4lAfrUI","start":84,"duration":8,"source":"VGL"},"world-265":{"yt":"vAhy4lAfrUI","start":94,"duration":8,"source":"VGL"},"world-267":{"yt":"vAhy4lAfrUI","start":104,"duration":8,"source":"VGL"},"world-266":{"yt":"vAhy4lAfrUI","start":114,"duration":8,"source":"VGL"},"eu-316":{"yt":"vAhy4lAfrUI","start":124,"duration":8,"source":"VGL"},"eu-315":{"yt":"vAhy4lAfrUI","start":134,"duration":8,"source":"VGL"},"eu-317":{"yt":"vAhy4lAfrUI","start":144,"duration":8,"source":"VGL"},"world-268":{"yt":"vAhy4lAfrUI","start":154,"duration":8,"source":"VGL"},"world-269":{"yt":"vAhy4lAfrUI","start":164,"duration":8,"source":"VGL"},"eu-318":{"yt":"vAhy4lAfrUI","start":174,"duration":8,"source":"VGL"},"eu-319":{"yt":"vAhy4lAfrUI","start":194,"duration":8,"source":"VGL"},"eu-320":{"yt":"vAhy4lAfrUI","start":204,"duration":8,"source":"VGL"},"eu-321":{"yt":"vAhy4lAfrUI","start":214,"duration":8,"source":"VGL"},"world-270":{"yt":"vAhy4lAfrUI","start":224,"duration":8,"source":"VGL"},"eu-323":{"yt":"vAhy4lAfrUI","start":244,"duration":8,"source":"VGL"},"eu-326":{"yt":"vAhy4lAfrUI","start":254,"duration":8,"source":"VGL"},"eu-324":{"yt":"vAhy4lAfrUI","start":264,"duration":8,"source":"VGL"},"eu-325":{"yt":"vAhy4lAfrUI","start":274,"duration":8,"source":"VGL"},"eu-322":{"yt":"vAhy4lAfrUI","start":284,"duration":8,"source":"VGL"},"world-272":{"yt":"vAhy4lAfrUI","start":314,"duration":8,"source":"VGL"},"world-273":{"yt":"vAhy4lAfrUI","start":324,"duration":8,"source":"VGL"},"eu-329":{"yt":"vAhy4lAfrUI","start":334,"duration":8,"source":"VGL"},"world-275":{"yt":"vAhy4lAfrUI","start":344,"duration":8,"source":"VGL"},"eu-330":{"yt":"vAhy4lAfrUI","start":354,"duration":8,"source":"VGL"},"world-274":{"yt":"vAhy4lAfrUI","start":364,"duration":8,"source":"VGL"},"eu-331":{"yt":"vAhy4lAfrUI","start":374,"duration":8,"source":"VGL"},"eu-332":{"yt":"vAhy4lAfrUI","start":384,"duration":8,"source":"VGL"},"world-276":{"yt":"vAhy4lAfrUI","start":394,"duration":8,"source":"VGL"},"eu-333":{"yt":"vAhy4lAfrUI","start":404,"duration":8,"source":"VGL"},"world-277":{"yt":"vAhy4lAfrUI","start":414,"duration":8,"source":"VGL"},"world-279":{"yt":"vAhy4lAfrUI","start":424,"duration":8,"source":"VGL"},"world-280":{"yt":"vAhy4lAfrUI","start":434,"duration":8,"source":"VGL"},"eu-334":{"yt":"vAhy4lAfrUI","start":454,"duration":8,"source":"VGL"},"eu-335":{"yt":"vAhy4lAfrUI","start":464,"duration":8,"source":"VGL"},"eu-336":{"yt":"vAhy4lAfrUI","start":474,"duration":8,"source":"VGL"},"eu-337":{"yt":"vAhy4lAfrUI","start":484,"duration":8,"source":"VGL"},"eu-338":{"yt":"vAhy4lAfrUI","start":494,"duration":8,"source":"VGL"},"eu-339":{"yt":"vAhy4lAfrUI","start":504,"duration":8,"source":"VGL"},"eu-340":{"yt":"vAhy4lAfrUI","start":514,"duration":8,"source":"VGL"},"eu-341":{"yt":"vAhy4lAfrUI","start":524,"duration":8,"source":"VGL"},"eu-342":{"yt":"vAhy4lAfrUI","start":594,"duration":8,"source":"VGL"},"eu-343":{"yt":"vAhy4lAfrUI","start":604,"duration":8,"source":"VGL"},"world-288":{"yt":"vAhy4lAfrUI","start":614,"duration":8,"source":"VGL"},"world-305":{"yt":"Zj1fCMAyBOs","start":4,"duration":8,"source":"VGL"},"world-306":{"yt":"Zj1fCMAyBOs","start":14,"duration":8,"source":"VGL"},"world-307":{"yt":"Zj1fCMAyBOs","start":24,"duration":8,"source":"VGL"},"world-308":{"yt":"Zj1fCMAyBOs","start":34,"duration":8,"source":"VGL"},"world-310":{"yt":"Zj1fCMAyBOs","start":54,"duration":8,"source":"VGL"},"eu-374":{"yt":"Zj1fCMAyBOs","start":64,"duration":8,"source":"VGL"},"world-311":{"yt":"Zj1fCMAyBOs","start":74,"duration":8,"source":"VGL"},"eu-375":{"yt":"Zj1fCMAyBOs","start":84,"duration":8,"source":"VGL"},"world-314":{"yt":"Zj1fCMAyBOs","start":154,"duration":8,"source":"VGL"},"world-315":{"yt":"Zj1fCMAyBOs","start":164,"duration":8,"source":"VGL"},"world-316":{"yt":"Zj1fCMAyBOs","start":174,"duration":8,"source":"VGL"},"eu-376":{"yt":"Zj1fCMAyBOs","start":204,"duration":8,"source":"VGL"},"world-320":{"yt":"Zj1fCMAyBOs","start":224,"duration":8,"source":"VGL"},"eu-377":{"yt":"Zj1fCMAyBOs","start":244,"duration":8,"source":"VGL"},"world-322":{"yt":"Zj1fCMAyBOs","start":254,"duration":8,"source":"VGL"},"world-323":{"yt":"Zj1fCMAyBOs","start":264,"duration":8,"source":"VGL"},"world-417":{"yt":"Zj1fCMAyBOs","start":274,"duration":8,"source":"VGL"},"world-324":{"yt":"Zj1fCMAyBOs","start":284,"duration":8,"source":"VGL"},"world-325":{"yt":"Zj1fCMAyBOs","start":294,"duration":8,"source":"VGL"},"eu-378":{"yt":"Zj1fCMAyBOs","start":314,"duration":8,"source":"VGL"},"eu-379":{"yt":"Zj1fCMAyBOs","start":324,"duration":8,"source":"VGL"},"eu-380":{"yt":"Zj1fCMAyBOs","start":334,"duration":8,"source":"VGL"},"eu-381":{"yt":"Zj1fCMAyBOs","start":344,"duration":8,"source":"VGL"},"eu-382":{"yt":"Zj1fCMAyBOs","start":354,"duration":8,"source":"VGL"},"world-326":{"yt":"Zj1fCMAyBOs","start":364,"duration":8,"source":"VGL"},"world-327":{"yt":"Zj1fCMAyBOs","start":374,"duration":8,"source":"VGL"},"world-328":{"yt":"Zj1fCMAyBOs","start":404,"duration":8,"source":"VGL"},"eu-386":{"yt":"Zj1fCMAyBOs","start":414,"duration":8,"source":"VGL"},"world-329":{"yt":"Zj1fCMAyBOs","start":424,"duration":8,"source":"VGL"},"world-330":{"yt":"Zj1fCMAyBOs","start":434,"duration":8,"source":"VGL"},"eu-387":{"yt":"Zj1fCMAyBOs","start":444,"duration":8,"source":"VGL"},"world-331":{"yt":"Zj1fCMAyBOs","start":454,"duration":8,"source":"VGL"},"world-333":{"yt":"Zj1fCMAyBOs","start":474,"duration":8,"source":"VGL"},"eu-388":{"yt":"Zj1fCMAyBOs","start":484,"duration":8,"source":"VGL"},"eu-389":{"yt":"Zj1fCMAyBOs","start":494,"duration":8,"source":"VGL"},"world-334":{"yt":"Zj1fCMAyBOs","start":504,"duration":8,"source":"VGL"},"world-335":{"yt":"Zj1fCMAyBOs","start":514,"duration":8,"source":"VGL"},"eu-391":{"yt":"Zj1fCMAyBOs","start":544,"duration":8,"source":"VGL"},"eu-392":{"yt":"Zj1fCMAyBOs","start":554,"duration":8,"source":"VGL"},"eu-390":{"yt":"Zj1fCMAyBOs","start":564,"duration":8,"source":"VGL"},"world-339":{"yt":"Zj1fCMAyBOs","start":574,"duration":8,"source":"VGL"},"world-343":{"yt":"Zj1fCMAyBOs","start":614,"duration":8,"source":"VGL"},"world-344":{"yt":"Zj1fCMAyBOs","start":624,"duration":8,"source":"VGL"},"world-345":{"yt":"Zj1fCMAyBOs","start":634,"duration":8,"source":"VGL"},"world-346":{"yt":"Zj1fCMAyBOs","start":644,"duration":8,"source":"VGL"},"world-347":{"yt":"Zj1fCMAyBOs","start":654,"duration":8,"source":"VGL"},"world-348":{"yt":"Zj1fCMAyBOs","start":664,"duration":8,"source":"VGL"},"world-349":{"yt":"Zj1fCMAyBOs","start":674,"duration":8,"source":"VGL"},"world-350":{"yt":"Zj1fCMAyBOs","start":684,"duration":8,"source":"VGL"},"world-351":{"yt":"Zj1fCMAyBOs","start":694,"duration":8,"source":"VGL"},"world-352":{"yt":"Zj1fCMAyBOs","start":704,"duration":8,"source":"VGL"},"eu-393":{"yt":"Zj1fCMAyBOs","start":714,"duration":8,"source":"VGL"},"world-353":{"yt":"Zj1fCMAyBOs","start":724,"duration":8,"source":"VGL"},"world-368":{"yt":"XeXNdjK8hfo","start":4,"duration":8,"source":"VGL"},"world-369":{"yt":"XeXNdjK8hfo","start":14,"duration":8,"source":"VGL"},"eu-421":{"yt":"XeXNdjK8hfo","start":24,"duration":8,"source":"VGL"},"world-370":{"yt":"XeXNdjK8hfo","start":34,"duration":8,"source":"VGL"},"world-371":{"yt":"XeXNdjK8hfo","start":44,"duration":8,"source":"VGL"},"world-372":{"yt":"XeXNdjK8hfo","start":54,"duration":8,"source":"VGL"},"world-373":{"yt":"XeXNdjK8hfo","start":64,"duration":8,"source":"VGL"},"world-374":{"yt":"XeXNdjK8hfo","start":74,"duration":8,"source":"VGL"},"world-375":{"yt":"XeXNdjK8hfo","start":84,"duration":8,"source":"VGL"},"world-376":{"yt":"XeXNdjK8hfo","start":94,"duration":8,"source":"VGL"},"world-377":{"yt":"XeXNdjK8hfo","start":104,"duration":8,"source":"VGL"},"world-378":{"yt":"XeXNdjK8hfo","start":114,"duration":8,"source":"VGL"},"world-380":{"yt":"XeXNdjK8hfo","start":134,"duration":8,"source":"VGL"},"world-381":{"yt":"XeXNdjK8hfo","start":144,"duration":8,"source":"VGL"},"world-382":{"yt":"XeXNdjK8hfo","start":154,"duration":8,"source":"VGL"},"eu-001":{"yt":"XeXNdjK8hfo","start":174,"duration":8,"source":"VGL"},"world-385":{"yt":"XeXNdjK8hfo","start":204,"duration":8,"source":"VGL"},"world-386":{"yt":"XeXNdjK8hfo","start":214,"duration":8,"source":"VGL"},"eu-423":{"yt":"XeXNdjK8hfo","start":224,"duration":8,"source":"VGL"},"world-387":{"yt":"XeXNdjK8hfo","start":234,"duration":8,"source":"VGL"},"eu-424":{"yt":"XeXNdjK8hfo","start":254,"duration":8,"source":"VGL"},"world-388":{"yt":"XeXNdjK8hfo","start":264,"duration":8,"source":"VGL"},"eu-426":{"yt":"XeXNdjK8hfo","start":284,"duration":8,"source":"VGL"},"eu-428":{"yt":"XeXNdjK8hfo","start":304,"duration":8,"source":"VGL"},"eu-429":{"yt":"XeXNdjK8hfo","start":314,"duration":8,"source":"VGL"},"eu-430":{"yt":"XeXNdjK8hfo","start":324,"duration":8,"source":"VGL"},"eu-431":{"yt":"XeXNdjK8hfo","start":334,"duration":8,"source":"VGL"},"eu-432":{"yt":"XeXNdjK8hfo","start":344,"duration":8,"source":"VGL"},"eu-433":{"yt":"XeXNdjK8hfo","start":364,"duration":8,"source":"VGL"},"eu-434":{"yt":"XeXNdjK8hfo","start":374,"duration":8,"source":"VGL"},"world-389":{"yt":"XeXNdjK8hfo","start":384,"duration":8,"source":"VGL"},"eu-435":{"yt":"XeXNdjK8hfo","start":394,"duration":8,"source":"VGL"},"eu-436":{"yt":"XeXNdjK8hfo","start":404,"duration":8,"source":"VGL"},"world-390":{"yt":"XeXNdjK8hfo","start":414,"duration":8,"source":"VGL"},"eu-437":{"yt":"XeXNdjK8hfo","start":424,"duration":8,"source":"VGL"},"eu-438":{"yt":"XeXNdjK8hfo","start":434,"duration":8,"source":"VGL"},"world-391":{"yt":"XeXNdjK8hfo","start":444,"duration":8,"source":"VGL"},"eu-439":{"yt":"XeXNdjK8hfo","start":454,"duration":8,"source":"VGL"},"eu-440":{"yt":"XeXNdjK8hfo","start":464,"duration":8,"source":"VGL"},"eu-441":{"yt":"XeXNdjK8hfo","start":474,"duration":8,"source":"VGL"},"world-392":{"yt":"XeXNdjK8hfo","start":484,"duration":8,"source":"VGL"},"eu-442":{"yt":"XeXNdjK8hfo","start":494,"duration":8,"source":"VGL"},"eu-445":{"yt":"XeXNdjK8hfo","start":544,"duration":8,"source":"VGL"},"eu-446":{"yt":"XeXNdjK8hfo","start":554,"duration":8,"source":"VGL"},"world-393":{"yt":"XeXNdjK8hfo","start":564,"duration":8,"source":"VGL"},"world-394":{"yt":"XeXNdjK8hfo","start":574,"duration":8,"source":"VGL"},"eu-450":{"yt":"XeXNdjK8hfo","start":584,"duration":8,"source":"VGL"},"eu-451":{"yt":"XeXNdjK8hfo","start":594,"duration":8,"source":"VGL"},"eu-453":{"yt":"XeXNdjK8hfo","start":614,"duration":8,"source":"VGL"},"eu-456":{"yt":"XeXNdjK8hfo","start":644,"duration":8,"source":"VGL"},"eu-457":{"yt":"XeXNdjK8hfo","start":654,"duration":8,"source":"VGL"},"eu-459":{"yt":"XeXNdjK8hfo","start":664,"duration":8,"source":"VGL"},"eu-458":{"yt":"XeXNdjK8hfo","start":674,"duration":8,"source":"VGL"},"eu-460":{"yt":"XeXNdjK8hfo","start":684,"duration":8,"source":"VGL"},"eu-461":{"yt":"XeXNdjK8hfo","start":694,"duration":8,"source":"VGL"},"eu-463":{"yt":"XeXNdjK8hfo","start":714,"duration":8,"source":"VGL"},"eu-464":{"yt":"XeXNdjK8hfo","start":724,"duration":8,"source":"VGL"},"eu-465":{"yt":"XeXNdjK8hfo","start":734,"duration":8,"source":"VGL"},"eu-533":{"yt":"XeXNdjK8hfo","start":744,"duration":8,"source":"VGL"},"world-395":{"yt":"XeXNdjK8hfo","start":754,"duration":8,"source":"VGL"},"world-396":{"yt":"XeXNdjK8hfo","start":764,"duration":8,"source":"VGL"},"eu-466":{"yt":"XeXNdjK8hfo","start":774,"duration":8,"source":"VGL"},"world-397":{"yt":"XeXNdjK8hfo","start":784,"duration":8,"source":"VGL"},"world-398":{"yt":"XeXNdjK8hfo","start":794,"duration":8,"source":"VGL"},"world-399":{"yt":"XeXNdjK8hfo","start":804,"duration":8,"source":"VGL"},"world-400":{"yt":"XeXNdjK8hfo","start":814,"duration":8,"source":"VGL"},"world-401":{"yt":"XeXNdjK8hfo","start":834,"duration":8,"source":"VGL"},"world-402":{"yt":"XeXNdjK8hfo","start":864,"duration":8,"source":"VGL"},"eu-470":{"yt":"XeXNdjK8hfo","start":874,"duration":8,"source":"VGL"},"eu-471":{"yt":"XeXNdjK8hfo","start":884,"duration":8,"source":"VGL"},"eu-472":{"yt":"XeXNdjK8hfo","start":894,"duration":8,"source":"VGL"},"world-403":{"yt":"XeXNdjK8hfo","start":904,"duration":8,"source":"VGL"},"eu-473":{"yt":"XeXNdjK8hfo","start":914,"duration":8,"source":"VGL"},"eu-474":{"yt":"XeXNdjK8hfo","start":924,"duration":8,"source":"VGL"},"world-404":{"yt":"XeXNdjK8hfo","start":934,"duration":8,"source":"VGL"},"world-405":{"yt":"XeXNdjK8hfo","start":944,"duration":8,"source":"VGL"},"world-406":{"yt":"XeXNdjK8hfo","start":954,"duration":8,"source":"VGL"},"world-407":{"yt":"XeXNdjK8hfo","start":964,"duration":8,"source":"VGL"},"world-408":{"yt":"XeXNdjK8hfo","start":984,"duration":8,"source":"VGL"},"world-410":{"yt":"XeXNdjK8hfo","start":994,"duration":8,"source":"VGL"},"world-412":{"yt":"XeXNdjK8hfo","start":1004,"duration":8,"source":"VGL"},"world-413":{"yt":"XeXNdjK8hfo","start":1014,"duration":8,"source":"VGL"},"eu-475":{"yt":"XeXNdjK8hfo","start":1024,"duration":8,"source":"VGL"},"world-414":{"yt":"XeXNdjK8hfo","start":1034,"duration":8,"source":"VGL"},"eu-476":{"yt":"XeXNdjK8hfo","start":1044,"duration":8,"source":"VGL"},"world-415":{"yt":"XeXNdjK8hfo","start":1054,"duration":8,"source":"VGL"},"world-416":{"yt":"XeXNdjK8hfo","start":1064,"duration":8,"source":"VGL"},"world-418":{"yt":"XeXNdjK8hfo","start":1074,"duration":8,"source":"VGL"},"world-429":{"yt":"XeXNdjK8hfo","start":1084,"duration":8,"source":"VGL"},"world-420":{"yt":"XeXNdjK8hfo","start":1094,"duration":8,"source":"VGL"},"eu-477":{"yt":"XeXNdjK8hfo","start":1114,"duration":8,"source":"VGL"},"eu-479":{"yt":"XeXNdjK8hfo","start":1124,"duration":8,"source":"VGL"},"world-421":{"yt":"XeXNdjK8hfo","start":1134,"duration":8,"source":"VGL"},"world-423":{"yt":"XeXNdjK8hfo","start":1154,"duration":8,"source":"VGL"},"eu-480":{"yt":"XeXNdjK8hfo","start":1164,"duration":8,"source":"VGL"},"eu-481":{"yt":"XeXNdjK8hfo","start":1174,"duration":8,"source":"VGL"},"world-424":{"yt":"XeXNdjK8hfo","start":1184,"duration":8,"source":"VGL"},"world-425":{"yt":"XeXNdjK8hfo","start":1194,"duration":8,"source":"VGL"},"world-426":{"yt":"XeXNdjK8hfo","start":1204,"duration":8,"source":"VGL"},"world-427":{"yt":"XeXNdjK8hfo","start":1214,"duration":8,"source":"VGL"},"world-428":{"yt":"XeXNdjK8hfo","start":1224,"duration":8,"source":"VGL"},"eu-482":{"yt":"XeXNdjK8hfo","start":1234,"duration":8,"source":"VGL"},"eu-483":{"yt":"XeXNdjK8hfo","start":1244,"duration":8,"source":"VGL"},"eu-484":{"yt":"XeXNdjK8hfo","start":1254,"duration":8,"source":"VGL"},"eu-478":{"yt":"XeXNdjK8hfo","start":1264,"duration":8,"source":"VGL"},"eu-486":{"yt":"XeXNdjK8hfo","start":1274,"duration":8,"source":"VGL"},"world-446":{"yt":"74nC5vHfqb4","start":14,"duration":8,"source":"VGL"},"eu-501":{"yt":"74nC5vHfqb4","start":24,"duration":8,"source":"VGL"},"eu-502":{"yt":"74nC5vHfqb4","start":34,"duration":8,"source":"VGL"},"world-445":{"yt":"74nC5vHfqb4","start":44,"duration":8,"source":"VGL"},"world-450":{"yt":"74nC5vHfqb4","start":94,"duration":8,"source":"VGL"},"world-451":{"yt":"74nC5vHfqb4","start":104,"duration":8,"source":"VGL"},"world-452":{"yt":"74nC5vHfqb4","start":114,"duration":8,"source":"VGL"},"eu-504":{"yt":"74nC5vHfqb4","start":124,"duration":8,"source":"VGL"},"eu-505":{"yt":"74nC5vHfqb4","start":134,"duration":8,"source":"VGL"},"eu-506":{"yt":"74nC5vHfqb4","start":144,"duration":8,"source":"VGL"},"eu-509":{"yt":"74nC5vHfqb4","start":154,"duration":8,"source":"VGL"},"eu-507":{"yt":"74nC5vHfqb4","start":164,"duration":8,"source":"VGL"},"eu-508":{"yt":"74nC5vHfqb4","start":174,"duration":8,"source":"VGL"},"world-453":{"yt":"74nC5vHfqb4","start":184,"duration":8,"source":"VGL"},"world-454":{"yt":"74nC5vHfqb4","start":194,"duration":8,"source":"VGL"},"eu-510":{"yt":"74nC5vHfqb4","start":204,"duration":8,"source":"VGL"},"world-455":{"yt":"74nC5vHfqb4","start":214,"duration":8,"source":"VGL"},"world-456":{"yt":"74nC5vHfqb4","start":224,"duration":8,"source":"VGL"},"eu-513":{"yt":"74nC5vHfqb4","start":274,"duration":8,"source":"VGL"},"eu-514":{"yt":"74nC5vHfqb4","start":284,"duration":8,"source":"VGL"},"eu-515":{"yt":"74nC5vHfqb4","start":294,"duration":8,"source":"VGL"},"eu-511":{"yt":"74nC5vHfqb4","start":304,"duration":8,"source":"VGL"},"eu-512":{"yt":"74nC5vHfqb4","start":314,"duration":8,"source":"VGL"},"eu-516":{"yt":"74nC5vHfqb4","start":324,"duration":8,"source":"VGL"},"eu-517":{"yt":"74nC5vHfqb4","start":344,"duration":8,"source":"VGL"},"world-458":{"yt":"74nC5vHfqb4","start":354,"duration":8,"source":"VGL"},"world-459":{"yt":"74nC5vHfqb4","start":364,"duration":8,"source":"VGL"},"world-460":{"yt":"74nC5vHfqb4","start":394,"duration":8,"source":"VGL"},"eu-526":{"yt":"Pz5328FaglQ","start":4,"duration":8,"source":"VGL"},"eu-527":{"yt":"Pz5328FaglQ","start":14,"duration":8,"source":"VGL"},"eu-528":{"yt":"Pz5328FaglQ","start":24,"duration":8,"source":"VGL"},"eu-529":{"yt":"Pz5328FaglQ","start":34,"duration":8,"source":"VGL"},"eu-530":{"yt":"Pz5328FaglQ","start":44,"duration":8,"source":"VGL"},"eu-531":{"yt":"Pz5328FaglQ","start":54,"duration":8,"source":"VGL"},"eu-532":{"yt":"Pz5328FaglQ","start":64,"duration":8,"source":"VGL"},"eu-534":{"yt":"Pz5328FaglQ","start":74,"duration":8,"source":"VGL"},"eu-535":{"yt":"Pz5328FaglQ","start":84,"duration":8,"source":"VGL"},"world-480":{"yt":"Pz5328FaglQ","start":94,"duration":8,"source":"VGL"},"world-481":{"yt":"Pz5328FaglQ","start":104,"duration":8,"source":"VGL"},"eu-410":{"yt":"Pz5328FaglQ","start":114,"duration":8,"source":"VGL"},"eu-411":{"yt":"Pz5328FaglQ","start":124,"duration":8,"source":"VGL"},"eu-536":{"yt":"Pz5328FaglQ","start":134,"duration":8,"source":"VGL"},"eu-537":{"yt":"Pz5328FaglQ","start":144,"duration":8,"source":"VGL"},"world-482":{"yt":"Pz5328FaglQ","start":154,"duration":8,"source":"VGL"},"world-484":{"yt":"Pz5328FaglQ","start":174,"duration":8,"source":"VGL"},"eu-539":{"yt":"Pz5328FaglQ","start":184,"duration":8,"source":"VGL"},"eu-541":{"yt":"Pz5328FaglQ","start":204,"duration":8,"source":"VGL"},"eu-542":{"yt":"Pz5328FaglQ","start":214,"duration":8,"source":"VGL"},"eu-543":{"yt":"Pz5328FaglQ","start":224,"duration":8,"source":"VGL"},"eu-544":{"yt":"Pz5328FaglQ","start":234,"duration":8,"source":"VGL"},"world-485":{"yt":"Pz5328FaglQ","start":244,"duration":8,"source":"VGL"},"world-486":{"yt":"Pz5328FaglQ","start":254,"duration":8,"source":"VGL"},"eu-545":{"yt":"Pz5328FaglQ","start":264,"duration":8,"source":"VGL"},"eu-547":{"yt":"Pz5328FaglQ","start":294,"duration":8,"source":"VGL"},"eu-546":{"yt":"Pz5328FaglQ","start":304,"duration":8,"source":"VGL"},"eu-548":{"yt":"Pz5328FaglQ","start":314,"duration":8,"source":"VGL"},"eu-549":{"yt":"Pz5328FaglQ","start":324,"duration":8,"source":"VGL"},"eu-550":{"yt":"Pz5328FaglQ","start":334,"duration":8,"source":"VGL"},"eu-551":{"yt":"Pz5328FaglQ","start":344,"duration":8,"source":"VGL"},"eu-552":{"yt":"Pz5328FaglQ","start":354,"duration":8,"source":"VGL"},"world-487":{"yt":"Pz5328FaglQ","start":364,"duration":8,"source":"VGL"},"world-488":{"yt":"Pz5328FaglQ","start":374,"duration":8,"source":"VGL"},"eu-553":{"yt":"Pz5328FaglQ","start":384,"duration":8,"source":"VGL"},"world-489":{"yt":"Pz5328FaglQ","start":394,"duration":8,"source":"VGL"},"world-490":{"yt":"Pz5328FaglQ","start":404,"duration":8,"source":"VGL"},"eu-557":{"yt":"Pz5328FaglQ","start":444,"duration":8,"source":"VGL"},"eu-558":{"yt":"Pz5328FaglQ","start":454,"duration":8,"source":"VGL"},"eu-561":{"yt":"Pz5328FaglQ","start":484,"duration":8,"source":"VGL"},"eu-562":{"yt":"Pz5328FaglQ","start":494,"duration":8,"source":"VGL"},"eu-563":{"yt":"Pz5328FaglQ","start":504,"duration":8,"source":"VGL"},"eu-564":{"yt":"Pz5328FaglQ","start":524,"duration":8,"source":"VGL"},"eu-565":{"yt":"Pz5328FaglQ","start":534,"duration":8,"source":"VGL"},"eu-567":{"yt":"Pz5328FaglQ","start":624,"duration":8,"source":"VGL"},"eu-568":{"yt":"Pz5328FaglQ","start":634,"duration":8,"source":"VGL"},"eu-569":{"yt":"Pz5328FaglQ","start":644,"duration":8,"source":"VGL"},"eu-570":{"yt":"Pz5328FaglQ","start":654,"duration":8,"source":"VGL"},"eu-571":{"yt":"Pz5328FaglQ","start":664,"duration":8,"source":"VGL"},"eu-572":{"yt":"Pz5328FaglQ","start":674,"duration":8,"source":"VGL"},"eu-573":{"yt":"Pz5328FaglQ","start":684,"duration":8,"source":"VGL"},"eu-574":{"yt":"Pz5328FaglQ","start":694,"duration":8,"source":"VGL"},"eu-575":{"yt":"Pz5328FaglQ","start":704,"duration":8,"source":"VGL"},"eu-576":{"yt":"Pz5328FaglQ","start":714,"duration":8,"source":"VGL"},"eu-577":{"yt":"Pz5328FaglQ","start":724,"duration":8,"source":"VGL"},"eu-578":{"yt":"Pz5328FaglQ","start":734,"duration":8,"source":"VGL"},"world-281":{"yt":"Pz5328FaglQ","start":744,"duration":8,"source":"VGL"},"eu-579":{"yt":"Pz5328FaglQ","start":754,"duration":8,"source":"VGL"},"world-498":{"yt":"Pz5328FaglQ","start":784,"duration":8,"source":"VGL"},"world-499":{"yt":"Pz5328FaglQ","start":794,"duration":8,"source":"VGL"},"world-500":{"yt":"Pz5328FaglQ","start":804,"duration":8,"source":"VGL"},"world-501":{"yt":"Pz5328FaglQ","start":814,"duration":8,"source":"VGL"},"eu-580":{"yt":"Pz5328FaglQ","start":824,"duration":8,"source":"VGL"},"world-502":{"yt":"Pz5328FaglQ","start":834,"duration":8,"source":"VGL"},"eu-581":{"yt":"Pz5328FaglQ","start":844,"duration":8,"source":"VGL"},"eu-582":{"yt":"Pz5328FaglQ","start":854,"duration":8,"source":"VGL"},"world-503":{"yt":"Pz5328FaglQ","start":864,"duration":8,"source":"VGL"},"eu-583":{"yt":"S1mX2ddzKbk","start":4,"duration":8,"source":"VGL"},"eu-616":{"yt":"yggkKL-A0pw","start":4,"duration":8,"source":"VGL"},"eu-617":{"yt":"yggkKL-A0pw","start":14,"duration":8,"source":"VGL"},"world-517":{"yt":"yggkKL-A0pw","start":24,"duration":8,"source":"VGL"},"world-518":{"yt":"yggkKL-A0pw","start":34,"duration":8,"source":"VGL"},"eu-618":{"yt":"yggkKL-A0pw","start":44,"duration":8,"source":"VGL"},"world-519":{"yt":"yggkKL-A0pw","start":54,"duration":8,"source":"VGL"},"world-520":{"yt":"yggkKL-A0pw","start":64,"duration":8,"source":"VGL"},"eu-619":{"yt":"yggkKL-A0pw","start":74,"duration":8,"source":"VGL"},"world-522":{"yt":"yggkKL-A0pw","start":94,"duration":8,"source":"VGL"},"world-523":{"yt":"yggkKL-A0pw","start":104,"duration":8,"source":"VGL"},"world-524":{"yt":"yggkKL-A0pw","start":114,"duration":8,"source":"VGL"},"world-525":{"yt":"yggkKL-A0pw","start":124,"duration":8,"source":"VGL"},"eu-621":{"yt":"yggkKL-A0pw","start":144,"duration":8,"source":"VGL"},"world-526":{"yt":"yggkKL-A0pw","start":154,"duration":8,"source":"VGL"},"world-527":{"yt":"yggkKL-A0pw","start":164,"duration":8,"source":"VGL"},"eu-622":{"yt":"yggkKL-A0pw","start":174,"duration":8,"source":"VGL"},"eu-624":{"yt":"yggkKL-A0pw","start":184,"duration":8,"source":"VGL"},"eu-625":{"yt":"yggkKL-A0pw","start":194,"duration":8,"source":"VGL"},"eu-623":{"yt":"yggkKL-A0pw","start":204,"duration":8,"source":"VGL"},"eu-626":{"yt":"yggkKL-A0pw","start":214,"duration":8,"source":"VGL"},"eu-627":{"yt":"yggkKL-A0pw","start":224,"duration":8,"source":"VGL"},"eu-628":{"yt":"yggkKL-A0pw","start":234,"duration":8,"source":"VGL"},"eu-629":{"yt":"yggkKL-A0pw","start":244,"duration":8,"source":"VGL"},"eu-630":{"yt":"yggkKL-A0pw","start":254,"duration":8,"source":"VGL"},"world-529":{"yt":"yggkKL-A0pw","start":264,"duration":8,"source":"VGL"},"world-528":{"yt":"yggkKL-A0pw","start":274,"duration":8,"source":"VGL"},"world-530":{"yt":"yggkKL-A0pw","start":284,"duration":8,"source":"VGL"},"eu-631":{"yt":"yggkKL-A0pw","start":304,"duration":8,"source":"VGL"},"eu-632":{"yt":"yggkKL-A0pw","start":314,"duration":8,"source":"VGL"},"eu-633":{"yt":"yggkKL-A0pw","start":324,"duration":8,"source":"VGL"},"eu-634":{"yt":"yggkKL-A0pw","start":334,"duration":8,"source":"VGL"},"world-531":{"yt":"yggkKL-A0pw","start":344,"duration":8,"source":"VGL"},"world-532":{"yt":"yggkKL-A0pw","start":354,"duration":8,"source":"VGL"},"world-533":{"yt":"yggkKL-A0pw","start":364,"duration":8,"source":"VGL"},"world-534":{"yt":"yggkKL-A0pw","start":384,"duration":8,"source":"VGL"},"world-535":{"yt":"yggkKL-A0pw","start":394,"duration":8,"source":"VGL"},"eu-636":{"yt":"yggkKL-A0pw","start":404,"duration":8,"source":"VGL"},"eu-637":{"yt":"yggkKL-A0pw","start":414,"duration":8,"source":"VGL"},"world-538":{"yt":"yggkKL-A0pw","start":424,"duration":8,"source":"VGL"},"eu-640":{"yt":"yggkKL-A0pw","start":434,"duration":8,"source":"VGL"},"eu-641":{"yt":"yggkKL-A0pw","start":444,"duration":8,"source":"VGL"},"world-539":{"yt":"yggkKL-A0pw","start":454,"duration":8,"source":"VGL"},"world-540":{"yt":"yggkKL-A0pw","start":464,"duration":8,"source":"VGL"},"world-541":{"yt":"yggkKL-A0pw","start":474,"duration":8,"source":"VGL"},"world-543":{"yt":"yggkKL-A0pw","start":494,"duration":8,"source":"VGL"},"world-544":{"yt":"yggkKL-A0pw","start":504,"duration":8,"source":"VGL"},"world-546":{"yt":"yggkKL-A0pw","start":514,"duration":8,"source":"VGL"},"world-547":{"yt":"yggkKL-A0pw","start":524,"duration":8,"source":"VGL"},"world-548":{"yt":"yggkKL-A0pw","start":534,"duration":8,"source":"VGL"},"world-549":{"yt":"yggkKL-A0pw","start":544,"duration":8,"source":"VGL"},"world-545":{"yt":"yggkKL-A0pw","start":554,"duration":8,"source":"VGL"},"world-550":{"yt":"yggkKL-A0pw","start":564,"duration":8,"source":"VGL"},"world-551":{"yt":"yggkKL-A0pw","start":574,"duration":8,"source":"VGL"},"world-552":{"yt":"yggkKL-A0pw","start":584,"duration":8,"source":"VGL"},"eu-642":{"yt":"yggkKL-A0pw","start":594,"duration":8,"source":"VGL"},"eu-643":{"yt":"yggkKL-A0pw","start":604,"duration":8,"source":"VGL"},"eu-644":{"yt":"yggkKL-A0pw","start":614,"duration":8,"source":"VGL"},"world-553":{"yt":"yggkKL-A0pw","start":624,"duration":8,"source":"VGL"},"world-554":{"yt":"yggkKL-A0pw","start":634,"duration":8,"source":"VGL"},"eu-650":{"yt":"yggkKL-A0pw","start":664,"duration":8,"source":"VGL"},"eu-651":{"yt":"yggkKL-A0pw","start":674,"duration":8,"source":"VGL"},"eu-645":{"yt":"yggkKL-A0pw","start":684,"duration":8,"source":"VGL"},"eu-646":{"yt":"yggkKL-A0pw","start":694,"duration":8,"source":"VGL"},"eu-647":{"yt":"yggkKL-A0pw","start":704,"duration":8,"source":"VGL"},"eu-648":{"yt":"yggkKL-A0pw","start":714,"duration":8,"source":"VGL"},"eu-649":{"yt":"yggkKL-A0pw","start":724,"duration":8,"source":"VGL"},"eu-652":{"yt":"yggkKL-A0pw","start":734,"duration":8,"source":"VGL"},"eu-653":{"yt":"yggkKL-A0pw","start":744,"duration":8,"source":"VGL"},"eu-654":{"yt":"yggkKL-A0pw","start":754,"duration":8,"source":"VGL"},"world-556":{"yt":"yggkKL-A0pw","start":764,"duration":8,"source":"VGL"},"eu-655":{"yt":"yggkKL-A0pw","start":774,"duration":8,"source":"VGL"},"world-557":{"yt":"yggkKL-A0pw","start":784,"duration":8,"source":"VGL"},"eu-656":{"yt":"yggkKL-A0pw","start":804,"duration":8,"source":"VGL"},"eu-658":{"yt":"yggkKL-A0pw","start":814,"duration":8,"source":"VGL"},"eu-657":{"yt":"yggkKL-A0pw","start":824,"duration":8,"source":"VGL"},"eu-659":{"yt":"yggkKL-A0pw","start":834,"duration":8,"source":"VGL"},"world-561":{"yt":"yggkKL-A0pw","start":844,"duration":8,"source":"VGL"},"eu-660":{"yt":"yggkKL-A0pw","start":854,"duration":8,"source":"VGL"},"eu-661":{"yt":"yggkKL-A0pw","start":864,"duration":8,"source":"VGL"},"world-562":{"yt":"yggkKL-A0pw","start":874,"duration":8,"source":"VGL"},"world-563":{"yt":"yggkKL-A0pw","start":884,"duration":8,"source":"VGL"},"world-564":{"yt":"yggkKL-A0pw","start":894,"duration":8,"source":"VGL"},"eu-662":{"yt":"yggkKL-A0pw","start":904,"duration":8,"source":"VGL"},"eu-663":{"yt":"yggkKL-A0pw","start":914,"duration":8,"source":"VGL"},"world-565":{"yt":"yggkKL-A0pw","start":924,"duration":8,"source":"VGL"},"eu-664":{"yt":"yggkKL-A0pw","start":934,"duration":8,"source":"VGL"},"eu-665":{"yt":"yggkKL-A0pw","start":944,"duration":8,"source":"VGL"},"eu-666":{"yt":"yggkKL-A0pw","start":954,"duration":8,"source":"VGL"},"eu-283":{"yt":"yggkKL-A0pw","start":964,"duration":8,"source":"VGL"},"eu-670":{"yt":"yggkKL-A0pw","start":1004,"duration":8,"source":"VGL"},"eu-671":{"yt":"yggkKL-A0pw","start":1014,"duration":8,"source":"VGL"},"world-566":{"yt":"yggkKL-A0pw","start":1024,"duration":8,"source":"VGL"},"eu-004":{"yt":"yggkKL-A0pw","start":1044,"duration":8,"source":"VGL"},"eu-672":{"yt":"yggkKL-A0pw","start":1054,"duration":8,"source":"VGL"},"world-567":{"yt":"yggkKL-A0pw","start":1064,"duration":8,"source":"VGL"},"eu-674":{"yt":"yggkKL-A0pw","start":1084,"duration":8,"source":"VGL"},"eu-677":{"yt":"yggkKL-A0pw","start":1094,"duration":8,"source":"VGL"},"eu-679":{"yt":"yggkKL-A0pw","start":1114,"duration":8,"source":"VGL"},"eu-675":{"yt":"yggkKL-A0pw","start":1124,"duration":8,"source":"VGL"},"eu-681":{"yt":"yggkKL-A0pw","start":1154,"duration":8,"source":"VGL"},"eu-682":{"yt":"yggkKL-A0pw","start":1164,"duration":8,"source":"VGL"},"eu-683":{"yt":"yggkKL-A0pw","start":1174,"duration":8,"source":"VGL"},"eu-684":{"yt":"yggkKL-A0pw","start":1184,"duration":8,"source":"VGL"},"eu-687":{"yt":"yggkKL-A0pw","start":1194,"duration":8,"source":"VGL"},"eu-685":{"yt":"yggkKL-A0pw","start":1204,"duration":8,"source":"VGL"},"eu-686":{"yt":"yggkKL-A0pw","start":1214,"duration":8,"source":"VGL"},"world-568":{"yt":"yggkKL-A0pw","start":1224,"duration":8,"source":"VGL"},"world-569":{"yt":"yggkKL-A0pw","start":1234,"duration":8,"source":"VGL"},"world-570":{"yt":"yggkKL-A0pw","start":1244,"duration":8,"source":"VGL"},"eu-688":{"yt":"yggkKL-A0pw","start":1254,"duration":8,"source":"VGL"},"eu-689":{"yt":"yggkKL-A0pw","start":1264,"duration":8,"source":"VGL"},"eu-690":{"yt":"yggkKL-A0pw","start":1274,"duration":8,"source":"VGL"},"world-594":{"yt":"gjNQI7T8H7I","start":4,"duration":8,"source":"VGL"},"world-595":{"yt":"gjNQI7T8H7I","start":14,"duration":8,"source":"VGL"},"eu-735":{"yt":"gjNQI7T8H7I","start":24,"duration":8,"source":"VGL"},"eu-736":{"yt":"gjNQI7T8H7I","start":34,"duration":8,"source":"VGL"},"eu-737":{"yt":"gjNQI7T8H7I","start":44,"duration":8,"source":"VGL"},"eu-738":{"yt":"gjNQI7T8H7I","start":54,"duration":8,"source":"VGL"},"world-596":{"yt":"gjNQI7T8H7I","start":64,"duration":8,"source":"VGL"},"world-597":{"yt":"gjNQI7T8H7I","start":74,"duration":8,"source":"VGL"},"world-598":{"yt":"gjNQI7T8H7I","start":84,"duration":8,"source":"VGL"},"eu-739":{"yt":"gjNQI7T8H7I","start":104,"duration":8,"source":"VGL"},"world-600":{"yt":"gjNQI7T8H7I","start":114,"duration":8,"source":"VGL"},"world-601":{"yt":"gjNQI7T8H7I","start":124,"duration":8,"source":"VGL"},"eu-740":{"yt":"gjNQI7T8H7I","start":144,"duration":8,"source":"VGL"},"world-603":{"yt":"gjNQI7T8H7I","start":154,"duration":8,"source":"VGL"},"eu-741":{"yt":"gjNQI7T8H7I","start":174,"duration":8,"source":"VGL"},"eu-743":{"yt":"gjNQI7T8H7I","start":194,"duration":8,"source":"VGL"},"world-605":{"yt":"gjNQI7T8H7I","start":204,"duration":8,"source":"VGL"},"eu-744":{"yt":"gjNQI7T8H7I","start":214,"duration":8,"source":"VGL"},"world-608":{"yt":"gjNQI7T8H7I","start":224,"duration":8,"source":"VGL"},"world-609":{"yt":"gjNQI7T8H7I","start":234,"duration":8,"source":"VGL"},"world-610":{"yt":"gjNQI7T8H7I","start":244,"duration":8,"source":"VGL"},"world-611":{"yt":"gjNQI7T8H7I","start":254,"duration":8,"source":"VGL"},"world-606":{"yt":"gjNQI7T8H7I","start":264,"duration":8,"source":"VGL"},"world-607":{"yt":"gjNQI7T8H7I","start":274,"duration":8,"source":"VGL"},"eu-745":{"yt":"gjNQI7T8H7I","start":284,"duration":8,"source":"VGL"},"eu-746":{"yt":"gjNQI7T8H7I","start":294,"duration":8,"source":"VGL"},"eu-747":{"yt":"gjNQI7T8H7I","start":304,"duration":8,"source":"VGL"},"world-612":{"yt":"gjNQI7T8H7I","start":314,"duration":8,"source":"VGL"},"world-613":{"yt":"gjNQI7T8H7I","start":324,"duration":8,"source":"VGL"},"world-614":{"yt":"gjNQI7T8H7I","start":334,"duration":8,"source":"VGL"},"world-615":{"yt":"gjNQI7T8H7I","start":344,"duration":8,"source":"VGL"},"eu-748":{"yt":"gjNQI7T8H7I","start":354,"duration":8,"source":"VGL"},"eu-749":{"yt":"gjNQI7T8H7I","start":364,"duration":8,"source":"VGL"},"eu-751":{"yt":"gjNQI7T8H7I","start":374,"duration":8,"source":"VGL"},"eu-750":{"yt":"gjNQI7T8H7I","start":384,"duration":8,"source":"VGL"},"eu-752":{"yt":"gjNQI7T8H7I","start":394,"duration":8,"source":"VGL"},"eu-753":{"yt":"gjNQI7T8H7I","start":404,"duration":8,"source":"VGL"},"eu-754":{"yt":"gjNQI7T8H7I","start":414,"duration":8,"source":"VGL"},"eu-755":{"yt":"gjNQI7T8H7I","start":424,"duration":8,"source":"VGL"},"eu-757":{"yt":"gjNQI7T8H7I","start":434,"duration":8,"source":"VGL"},"eu-756":{"yt":"gjNQI7T8H7I","start":444,"duration":8,"source":"VGL"},"eu-758":{"yt":"gjNQI7T8H7I","start":454,"duration":8,"source":"VGL"},"eu-759":{"yt":"gjNQI7T8H7I","start":464,"duration":8,"source":"VGL"},"world-616":{"yt":"gjNQI7T8H7I","start":474,"duration":8,"source":"VGL"},"world-617":{"yt":"gjNQI7T8H7I","start":484,"duration":8,"source":"VGL"},"eu-760":{"yt":"gjNQI7T8H7I","start":494,"duration":8,"source":"VGL"},"eu-762":{"yt":"gjNQI7T8H7I","start":504,"duration":8,"source":"VGL"},"eu-761":{"yt":"gjNQI7T8H7I","start":514,"duration":8,"source":"VGL"},"eu-763":{"yt":"gjNQI7T8H7I","start":524,"duration":8,"source":"VGL"},"eu-764":{"yt":"gjNQI7T8H7I","start":534,"duration":8,"source":"VGL"},"eu-765":{"yt":"gjNQI7T8H7I","start":544,"duration":8,"source":"VGL"},"eu-766":{"yt":"gjNQI7T8H7I","start":554,"duration":8,"source":"VGL"},"world-618":{"yt":"gjNQI7T8H7I","start":564,"duration":8,"source":"VGL"},"world-619":{"yt":"gjNQI7T8H7I","start":574,"duration":8,"source":"VGL"},"eu-769":{"yt":"gjNQI7T8H7I","start":584,"duration":8,"source":"VGL"},"eu-770":{"yt":"gjNQI7T8H7I","start":594,"duration":8,"source":"VGL"},"eu-771":{"yt":"gjNQI7T8H7I","start":604,"duration":8,"source":"VGL"},"eu-772":{"yt":"gjNQI7T8H7I","start":614,"duration":8,"source":"VGL"},"eu-773":{"yt":"gjNQI7T8H7I","start":624,"duration":8,"source":"VGL"},"eu-774":{"yt":"gjNQI7T8H7I","start":634,"duration":8,"source":"VGL"},"eu-775":{"yt":"gjNQI7T8H7I","start":644,"duration":8,"source":"VGL"},"eu-776":{"yt":"gjNQI7T8H7I","start":654,"duration":8,"source":"VGL"},"eu-777":{"yt":"gjNQI7T8H7I","start":664,"duration":8,"source":"VGL"},"world-620":{"yt":"gjNQI7T8H7I","start":674,"duration":8,"source":"VGL"},"eu-778":{"yt":"gjNQI7T8H7I","start":684,"duration":8,"source":"VGL"},"eu-779":{"yt":"gjNQI7T8H7I","start":694,"duration":8,"source":"VGL"},"eu-780":{"yt":"gjNQI7T8H7I","start":704,"duration":8,"source":"VGL"},"eu-781":{"yt":"gjNQI7T8H7I","start":714,"duration":8,"source":"VGL"},"world-621":{"yt":"gjNQI7T8H7I","start":734,"duration":8,"source":"VGL"},"world-622":{"yt":"gjNQI7T8H7I","start":744,"duration":8,"source":"VGL"},"world-623":{"yt":"gjNQI7T8H7I","start":754,"duration":8,"source":"VGL"},"eu-782":{"yt":"gjNQI7T8H7I","start":764,"duration":8,"source":"VGL"},"eu-783":{"yt":"gjNQI7T8H7I","start":774,"duration":8,"source":"VGL"},"eu-784":{"yt":"gjNQI7T8H7I","start":784,"duration":8,"source":"VGL"},"eu-785":{"yt":"gjNQI7T8H7I","start":794,"duration":8,"source":"VGL"},"world-624":{"yt":"gjNQI7T8H7I","start":804,"duration":8,"source":"VGL"},"eu-786":{"yt":"gjNQI7T8H7I","start":814,"duration":8,"source":"VGL"},"eu-787":{"yt":"gjNQI7T8H7I","start":824,"duration":8,"source":"VGL"},"world-627":{"yt":"gjNQI7T8H7I","start":854,"duration":8,"source":"VGL"},"world-631":{"yt":"gjNQI7T8H7I","start":894,"duration":8,"source":"VGL"},"eu-788":{"yt":"gjNQI7T8H7I","start":904,"duration":8,"source":"VGL"},"world-632":{"yt":"gjNQI7T8H7I","start":914,"duration":8,"source":"VGL"},"world-644":{"yt":"akjvEYbzH5c","start":4,"duration":8,"source":"VGL"},"eu-798":{"yt":"akjvEYbzH5c","start":14,"duration":8,"source":"VGL"},"eu-799":{"yt":"akjvEYbzH5c","start":24,"duration":8,"source":"VGL"},"world-642":{"yt":"akjvEYbzH5c","start":34,"duration":8,"source":"VGL"},"world-643":{"yt":"akjvEYbzH5c","start":44,"duration":8,"source":"VGL"},"eu-801":{"yt":"akjvEYbzH5c","start":54,"duration":8,"source":"VGL"},"eu-802":{"yt":"akjvEYbzH5c","start":64,"duration":8,"source":"VGL"},"eu-800":{"yt":"akjvEYbzH5c","start":74,"duration":8,"source":"VGL"},"eu-803":{"yt":"Ht7obzvQgl8","start":4,"duration":8,"source":"VGL"},"eu-804":{"yt":"Ht7obzvQgl8","start":14,"duration":8,"source":"VGL"},"world-645":{"yt":"Ht7obzvQgl8","start":24,"duration":8,"source":"VGL"},"world-646":{"yt":"Ht7obzvQgl8","start":34,"duration":8,"source":"VGL"},"world-647":{"yt":"Ht7obzvQgl8","start":44,"duration":8,"source":"VGL"},"world-648":{"yt":"Ht7obzvQgl8","start":54,"duration":8,"source":"VGL"},"world-649":{"yt":"Ht7obzvQgl8","start":64,"duration":8,"source":"VGL"},"world-650":{"yt":"Ht7obzvQgl8","start":74,"duration":8,"source":"VGL"},"eu-805":{"yt":"Ht7obzvQgl8","start":84,"duration":8,"source":"VGL"},"world-654":{"yt":"Ht7obzvQgl8","start":114,"duration":8,"source":"VGL"},"world-651":{"yt":"Ht7obzvQgl8","start":124,"duration":8,"source":"VGL"},"world-652":{"yt":"Ht7obzvQgl8","start":134,"duration":8,"source":"VGL"},"world-653":{"yt":"Ht7obzvQgl8","start":144,"duration":8,"source":"VGL"},"world-656":{"yt":"Ht7obzvQgl8","start":184,"duration":8,"source":"VGL"},"eu-808":{"yt":"Ht7obzvQgl8","start":194,"duration":8,"source":"VGL"},"world-657":{"yt":"Ht7obzvQgl8","start":204,"duration":8,"source":"VGL"},"eu-809":{"yt":"Ht7obzvQgl8","start":224,"duration":8,"source":"VGL"},"eu-810":{"yt":"Ht7obzvQgl8","start":234,"duration":8,"source":"VGL"},"world-662":{"yt":"Ht7obzvQgl8","start":244,"duration":8,"source":"VGL"},"eu-813":{"yt":"Ht7obzvQgl8","start":254,"duration":8,"source":"VGL"},"eu-812":{"yt":"Ht7obzvQgl8","start":264,"duration":8,"source":"VGL"},"eu-814":{"yt":"Ht7obzvQgl8","start":274,"duration":8,"source":"VGL"},"eu-817":{"yt":"Ht7obzvQgl8","start":284,"duration":8,"source":"VGL"},"eu-818":{"yt":"Ht7obzvQgl8","start":294,"duration":8,"source":"VGL"},"world-658":{"yt":"Ht7obzvQgl8","start":304,"duration":8,"source":"VGL"},"eu-820":{"yt":"Ht7obzvQgl8","start":314,"duration":8,"source":"VGL"},"eu-821":{"yt":"Ht7obzvQgl8","start":324,"duration":8,"source":"VGL"},"eu-822":{"yt":"Ht7obzvQgl8","start":334,"duration":8,"source":"VGL"},"world-659":{"yt":"Ht7obzvQgl8","start":344,"duration":8,"source":"VGL"},"eu-823":{"yt":"Ht7obzvQgl8","start":354,"duration":8,"source":"VGL"},"eu-824":{"yt":"Ht7obzvQgl8","start":364,"duration":8,"source":"VGL"},"world-660":{"yt":"Ht7obzvQgl8","start":374,"duration":8,"source":"VGL"},"eu-825":{"yt":"Ht7obzvQgl8","start":394,"duration":8,"source":"VGL"},"eu-826":{"yt":"Ht7obzvQgl8","start":404,"duration":8,"source":"VGL"},"eu-827":{"yt":"Ht7obzvQgl8","start":414,"duration":8,"source":"VGL"},"eu-828":{"yt":"Ht7obzvQgl8","start":424,"duration":8,"source":"VGL"},"eu-829":{"yt":"Ht7obzvQgl8","start":434,"duration":8,"source":"VGL"},"eu-830":{"yt":"Ht7obzvQgl8","start":444,"duration":8,"source":"VGL"},"eu-831":{"yt":"Ht7obzvQgl8","start":454,"duration":8,"source":"VGL"},"eu-832":{"yt":"Ht7obzvQgl8","start":464,"duration":8,"source":"VGL"},"eu-833":{"yt":"Ht7obzvQgl8","start":474,"duration":8,"source":"VGL"},"eu-834":{"yt":"79t5kE0jfFQ","start":4,"duration":8,"source":"VGL"},"eu-835":{"yt":"79t5kE0jfFQ","start":14,"duration":8,"source":"VGL"},"eu-837":{"yt":"79t5kE0jfFQ","start":34,"duration":8,"source":"VGL"},"world-663":{"yt":"79t5kE0jfFQ","start":44,"duration":8,"source":"VGL"},"eu-838":{"yt":"79t5kE0jfFQ","start":54,"duration":8,"source":"VGL"},"eu-002":{"yt":"KYVGqjh09D8","start":4,"duration":8,"source":"VGL"},"eu-003":{"yt":"KYVGqjh09D8","start":14,"duration":8,"source":"VGL"},"eu-050":{"yt":"N0TydRUYoXQ","start":174,"duration":8,"source":"VGL"},"world-049":{"yt":"N0TydRUYoXQ","start":424,"duration":8,"source":"VGL"},"world-064":{"yt":"N0TydRUYoXQ","start":694,"duration":8,"source":"VGL"},"world-065":{"yt":"N0TydRUYoXQ","start":704,"duration":8,"source":"VGL"},"world-066":{"yt":"N0TydRUYoXQ","start":714,"duration":8,"source":"VGL"},"world-067":{"yt":"N0TydRUYoXQ","start":724,"duration":8,"source":"VGL"},"world-071":{"yt":"N0TydRUYoXQ","start":784,"duration":8,"source":"VGL"},"world-076":{"yt":"N0TydRUYoXQ","start":864,"duration":8,"source":"VGL"},"world-077":{"yt":"N0TydRUYoXQ","start":874,"duration":8,"source":"VGL"},"eu-098":{"yt":"ErPiaJFW3Hc","start":34,"duration":8,"source":"VGL"},"world-083":{"yt":"ErPiaJFW3Hc","start":84,"duration":8,"source":"VGL"},"world-092":{"yt":"ErPiaJFW3Hc","start":344,"duration":8,"source":"VGL"},"eu-152":{"yt":"ErPiaJFW3Hc","start":854,"duration":8,"source":"VGL"},"world-116":{"yt":"Vjfy7DGgNpU","start":54,"duration":8,"source":"VGL"},"eu-165":{"yt":"Vjfy7DGgNpU","start":194,"duration":8,"source":"VGL"},"world-121":{"yt":"Vjfy7DGgNpU","start":214,"duration":8,"source":"VGL"},"world-122":{"yt":"Vjfy7DGgNpU","start":224,"duration":8,"source":"VGL"},"world-123":{"yt":"Vjfy7DGgNpU","start":234,"duration":8,"source":"VGL"},"world-278":{"yt":"Vjfy7DGgNpU","start":374,"duration":8,"source":"VGL"},"eu-538":{"yt":"Vjfy7DGgNpU","start":384,"duration":8,"source":"VGL"},"eu-174":{"yt":"Vjfy7DGgNpU","start":404,"duration":8,"source":"VGL"},"eu-209":{"yt":"Vjfy7DGgNpU","start":534,"duration":8,"source":"VGL"},"eu-449":{"yt":"Vjfy7DGgNpU","start":664,"duration":8,"source":"VGL"},"eu-819":{"yt":"Vjfy7DGgNpU","start":734,"duration":8,"source":"VGL"},"eu-276":{"yt":"Vjfy7DGgNpU","start":744,"duration":8,"source":"VGL"},"eu-277":{"yt":"Vjfy7DGgNpU","start":754,"duration":8,"source":"VGL"},"eu-485":{"yt":"Vjfy7DGgNpU","start":764,"duration":8,"source":"VGL"},"eu-589":{"yt":"Vjfy7DGgNpU","start":774,"duration":8,"source":"VGL"},"world-133":{"yt":"Vjfy7DGgNpU","start":854,"duration":8,"source":"VGL"},"world-135":{"yt":"Vjfy7DGgNpU","start":874,"duration":8,"source":"VGL"},"world-138":{"yt":"Vjfy7DGgNpU","start":934,"duration":8,"source":"VGL"},"world-139":{"yt":"Vjfy7DGgNpU","start":974,"duration":8,"source":"VGL"},"world-140":{"yt":"Vjfy7DGgNpU","start":984,"duration":8,"source":"VGL"},"world-142":{"yt":"Vjfy7DGgNpU","start":1004,"duration":8,"source":"VGL"},"world-143":{"yt":"Vjfy7DGgNpU","start":1014,"duration":8,"source":"VGL"},"eu-217":{"yt":"Vjfy7DGgNpU","start":1034,"duration":8,"source":"VGL"},"world-150":{"yt":"Vjfy7DGgNpU","start":1174,"duration":8,"source":"VGL"},"world-151":{"yt":"Vjfy7DGgNpU","start":1184,"duration":8,"source":"VGL"},"eu-243":{"yt":"o_mfpti17sk","start":64,"duration":8,"source":"VGL"},"world-165":{"yt":"o_mfpti17sk","start":124,"duration":8,"source":"VGL"},"eu-253":{"yt":"o_mfpti17sk","start":214,"duration":8,"source":"VGL"},"world-174":{"yt":"o_mfpti17sk","start":274,"duration":8,"source":"VGL"},"world-177":{"yt":"-Prv1nv3QGs","start":34,"duration":8,"source":"VGL"},"eu-256":{"yt":"-Prv1nv3QGs","start":44,"duration":8,"source":"VGL"},"eu-257":{"yt":"-Prv1nv3QGs","start":54,"duration":8,"source":"VGL"},"world-184":{"yt":"-Prv1nv3QGs","start":144,"duration":8,"source":"VGL"},"world-189":{"yt":"-Prv1nv3QGs","start":164,"duration":8,"source":"VGL"},"world-193":{"yt":"-Prv1nv3QGs","start":194,"duration":8,"source":"VGL"},"world-197":{"yt":"-Prv1nv3QGs","start":234,"duration":8,"source":"VGL"},"eu-261":{"yt":"-Prv1nv3QGs","start":314,"duration":8,"source":"VGL"},"eu-262":{"yt":"-Prv1nv3QGs","start":364,"duration":8,"source":"VGL"},"eu-263":{"yt":"-Prv1nv3QGs","start":374,"duration":8,"source":"VGL"},"eu-264":{"yt":"-Prv1nv3QGs","start":384,"duration":8,"source":"VGL"},"eu-265":{"yt":"-Prv1nv3QGs","start":394,"duration":8,"source":"VGL"},"world-208":{"yt":"-Prv1nv3QGs","start":514,"duration":8,"source":"VGL"},"world-258":{"yt":"-Prv1nv3QGs","start":704,"duration":8,"source":"VGL"},"world-215":{"yt":"-Prv1nv3QGs","start":724,"duration":8,"source":"VGL"},"world-216":{"yt":"-Prv1nv3QGs","start":734,"duration":8,"source":"VGL"},"world-218":{"yt":"-Prv1nv3QGs","start":754,"duration":8,"source":"VGL"},"world-555":{"yt":"FlbnEtHqIaM","start":124,"duration":8,"source":"VGL"},"eu-295":{"yt":"FlbnEtHqIaM","start":144,"duration":8,"source":"VGL"},"world-236":{"yt":"FlbnEtHqIaM","start":244,"duration":8,"source":"VGL"},"world-237":{"yt":"FlbnEtHqIaM","start":254,"duration":8,"source":"VGL"},"world-238":{"yt":"FlbnEtHqIaM","start":264,"duration":8,"source":"VGL"},"world-168":{"yt":"FlbnEtHqIaM","start":384,"duration":8,"source":"VGL"},"eu-307":{"yt":"FlbnEtHqIaM","start":444,"duration":8,"source":"VGL"},"world-252":{"yt":"FlbnEtHqIaM","start":564,"duration":8,"source":"VGL"},"world-409":{"yt":"vAhy4lAfrUI","start":184,"duration":8,"source":"VGL"},"world-271":{"yt":"vAhy4lAfrUI","start":294,"duration":8,"source":"VGL"},"world-282":{"yt":"vAhy4lAfrUI","start":534,"duration":8,"source":"VGL"},"world-283":{"yt":"vAhy4lAfrUI","start":544,"duration":8,"source":"VGL"},"world-284":{"yt":"vAhy4lAfrUI","start":554,"duration":8,"source":"VGL"},"world-285":{"yt":"vAhy4lAfrUI","start":564,"duration":8,"source":"VGL"},"world-286":{"yt":"vAhy4lAfrUI","start":574,"duration":8,"source":"VGL"},"world-309":{"yt":"Zj1fCMAyBOs","start":44,"duration":8,"source":"VGL"},"world-312":{"yt":"Zj1fCMAyBOs","start":94,"duration":8,"source":"VGL"},"world-313":{"yt":"Zj1fCMAyBOs","start":104,"duration":8,"source":"VGL"},"world-444":{"yt":"Zj1fCMAyBOs","start":134,"duration":8,"source":"VGL"},"world-317":{"yt":"Zj1fCMAyBOs","start":184,"duration":8,"source":"VGL"},"world-318":{"yt":"Zj1fCMAyBOs","start":194,"duration":8,"source":"VGL"},"world-321":{"yt":"Zj1fCMAyBOs","start":234,"duration":8,"source":"VGL"},"world-332":{"yt":"Zj1fCMAyBOs","start":464,"duration":8,"source":"VGL"},"world-337":{"yt":"Zj1fCMAyBOs","start":524,"duration":8,"source":"VGL"},"world-336":{"yt":"Zj1fCMAyBOs","start":534,"duration":8,"source":"VGL"},"world-338":{"yt":"Zj1fCMAyBOs","start":584,"duration":8,"source":"VGL"},"world-341":{"yt":"Zj1fCMAyBOs","start":594,"duration":8,"source":"VGL"},"world-383":{"yt":"XeXNdjK8hfo","start":184,"duration":8,"source":"VGL"},"world-384":{"yt":"XeXNdjK8hfo","start":194,"duration":8,"source":"VGL"},"eu-385":{"yt":"XeXNdjK8hfo","start":244,"duration":8,"source":"VGL"},"eu-357":{"yt":"XeXNdjK8hfo","start":354,"duration":8,"source":"VGL"},"eu-443":{"yt":"XeXNdjK8hfo","start":504,"duration":8,"source":"VGL"},"eu-444":{"yt":"XeXNdjK8hfo","start":514,"duration":8,"source":"VGL"},"eu-447":{"yt":"XeXNdjK8hfo","start":524,"duration":8,"source":"VGL"},"eu-448":{"yt":"XeXNdjK8hfo","start":534,"duration":8,"source":"VGL"},"eu-454":{"yt":"XeXNdjK8hfo","start":624,"duration":8,"source":"VGL"},"eu-455":{"yt":"XeXNdjK8hfo","start":634,"duration":8,"source":"VGL"},"world-411":{"yt":"XeXNdjK8hfo","start":974,"duration":8,"source":"VGL"},"world-419":{"yt":"XeXNdjK8hfo","start":1104,"duration":8,"source":"VGL"},"world-422":{"yt":"XeXNdjK8hfo","start":1144,"duration":8,"source":"VGL"},"world-441":{"yt":"74nC5vHfqb4","start":4,"duration":8,"source":"VGL"},"world-668":{"yt":"74nC5vHfqb4","start":54,"duration":8,"source":"VGL"},"eu-154":{"yt":"74nC5vHfqb4","start":234,"duration":8,"source":"VGL"},"eu-155":{"yt":"74nC5vHfqb4","start":244,"duration":8,"source":"VGL"},"world-154":{"yt":"74nC5vHfqb4","start":254,"duration":8,"source":"VGL"},"eu-613":{"yt":"74nC5vHfqb4","start":264,"duration":8,"source":"VGL"},"world-299":{"yt":"74nC5vHfqb4","start":334,"duration":8,"source":"VGL"},"eu-518":{"yt":"74nC5vHfqb4","start":374,"duration":8,"source":"VGL"},"world-457":{"yt":"74nC5vHfqb4","start":384,"duration":8,"source":"VGL"},"world-483":{"yt":"Pz5328FaglQ","start":164,"duration":8,"source":"VGL"},"eu-540":{"yt":"Pz5328FaglQ","start":194,"duration":8,"source":"VGL"},"eu-038":{"yt":"Pz5328FaglQ","start":514,"duration":8,"source":"VGL"},"world-479":{"yt":"Pz5328FaglQ","start":544,"duration":8,"source":"VGL"},"world-491":{"yt":"Pz5328FaglQ","start":554,"duration":8,"source":"VGL"},"world-492":{"yt":"Pz5328FaglQ","start":564,"duration":8,"source":"VGL"},"world-493":{"yt":"Pz5328FaglQ","start":574,"duration":8,"source":"VGL"},"world-494":{"yt":"Pz5328FaglQ","start":584,"duration":8,"source":"VGL"},"world-495":{"yt":"Pz5328FaglQ","start":594,"duration":8,"source":"VGL"},"world-496":{"yt":"Pz5328FaglQ","start":604,"duration":8,"source":"VGL"},"world-497":{"yt":"Pz5328FaglQ","start":764,"duration":8,"source":"VGL"},"world-664":{"yt":"Pz5328FaglQ","start":774,"duration":8,"source":"VGL"},"eu-620":{"yt":"yggkKL-A0pw","start":134,"duration":8,"source":"VGL"},"eu-638":{"yt":"yggkKL-A0pw","start":294,"duration":8,"source":"VGL"},"eu-635":{"yt":"yggkKL-A0pw","start":374,"duration":8,"source":"VGL"},"world-542":{"yt":"yggkKL-A0pw","start":484,"duration":8,"source":"VGL"},"world-536":{"yt":"yggkKL-A0pw","start":644,"duration":8,"source":"VGL"},"world-537":{"yt":"yggkKL-A0pw","start":654,"duration":8,"source":"VGL"},"world-559":{"yt":"yggkKL-A0pw","start":794,"duration":8,"source":"VGL"},"eu-680":{"yt":"yggkKL-A0pw","start":1144,"duration":8,"source":"VGL"},"world-599":{"yt":"gjNQI7T8H7I","start":94,"duration":8,"source":"VGL"},"world-602":{"yt":"gjNQI7T8H7I","start":134,"duration":8,"source":"VGL"},"world-604":{"yt":"gjNQI7T8H7I","start":164,"duration":8,"source":"VGL"},"world-007":{"yt":"gjNQI7T8H7I","start":724,"duration":8,"source":"VGL"},"world-625":{"yt":"gjNQI7T8H7I","start":834,"duration":8,"source":"VGL"},"world-626":{"yt":"gjNQI7T8H7I","start":844,"duration":8,"source":"VGL"},"world-628":{"yt":"gjNQI7T8H7I","start":864,"duration":8,"source":"VGL"},"world-629":{"yt":"gjNQI7T8H7I","start":874,"duration":8,"source":"VGL"},"world-630":{"yt":"gjNQI7T8H7I","start":884,"duration":8,"source":"VGL"},"world-164":{"yt":"Ht7obzvQgl8","start":94,"duration":8,"source":"VGL"},"eu-811":{"yt":"Ht7obzvQgl8","start":214,"duration":8,"source":"VGL"},"world-661":{"yt":"Ht7obzvQgl8","start":384,"duration":8,"source":"VGL"}};
const GBA_VIDEO_SECONDS=120;
const gbaVideoDuration=v=>Number.isInteger(v?.duration)&&v.duration>=5&&v.duration<=120?v.duration:GBA_VIDEO_SECONDS;
function gbaVideoSearch(title,provider='youtube'){
 const q=encodeURIComponent(title+' gameplay');
 return provider==='dailymotion'?'https://www.dailymotion.com/search/'+q+'/videos':'https://www.youtube.com/results?search_query='+q;
}
function gbaVideoFor(c){
 const v=c?.system?{yt:euCached(c).yt||'',start:0}:c&&GBA_GAMEPLAY[c.id];
 return v&&/^[A-Za-z0-9_-]{11}$/.test(v.yt)&&Number.isInteger(v.start)&&v.start>=0?v:null;
}
function gbaGameplayMarkup(c,title,markup){
 const v=gbaVideoFor(c),name=(c?.title||title)+' '+platforms[platform(c)];
 if(!v)return markup+'<div class="gba-gameplay-links"><a target="_blank" rel="noopener" href="'+esc(gbaVideoSearch(name))+'">Chercher du gameplay</a> · <a target="_blank" rel="noopener" href="'+esc(gbaVideoSearch(name,'dailymotion'))+'">Dailymotion</a></div>';
 const source='https://www.youtube.com/watch?v='+v.yt+'&t='+v.start+'s';
 const alt=v.dm?' · <a target="_blank" rel="noopener" href="https://www.dailymotion.com/video/'+esc(v.dm)+'">Dailymotion</a>':'';
 return '<div id="gba-gameplay-host" class="gba-gameplay-host"><div id="gba-gameplay-image">'+markup+'</div><div id="gba-gameplay-player" hidden></div></div><div class="gba-gameplay-links"><button id="gba-gameplay-toggle" type="button" class="button">Voir le gameplay</button><span id="gba-gameplay-status" class="tiny muted" role="status">Aperçu de '+gbaVideoDuration(v)+' s · sans son</span><a target="_blank" rel="noopener" href="'+esc(source)+'">'+(v.source==='VGL'?'VGL (YouTube)':'YouTube')+'</a>'+alt+'</div>';
}
let gbaYTPromise=null,gbaGameplayCleanup=null;
function gbaLoadYT(){
 if(window.YT&&typeof window.YT.Player==='function')return Promise.resolve(window.YT);
 if(gbaYTPromise)return gbaYTPromise;
 gbaYTPromise=new Promise((resolve,reject)=>{
  const prior=window.onYouTubeIframeAPIReady;
  const timer=setTimeout(()=>reject(new Error('YouTube indisponible')),10000);
  window.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);if(typeof prior==='function')prior();resolve(window.YT)};
  const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.async=true;
  script.onerror=()=>{clearTimeout(timer);reject(new Error('YouTube indisponible'))};document.head.appendChild(script);
 }).catch(e=>{gbaYTPromise=null;throw e});
 return gbaYTPromise;
}
function gbaBindGameplay(c){
 if(gbaGameplayCleanup)gbaGameplayCleanup();
 const v=gbaVideoFor(c),host=document.querySelector('#gba-gameplay-host');
 if(!v||!host||typeof host.getBoundingClientRect!=='function')return;
 const image=document.querySelector('#gba-gameplay-image'),slot=document.querySelector('#gba-gameplay-player'),toggle=document.querySelector('#gba-gameplay-toggle'),status=document.querySelector('#gba-gameplay-status');
 if(!image||!slot||!toggle||!status)return;
 let active=true,started=false,manual=false,player=null,timer=null,finishTimer=null,readyTimer=null,observer=null,visible=false,attempt=0,elapsed=false;
 const visibleNow=()=>{
  const r=host.getBoundingClientRect(),h=window.innerHeight||document.documentElement.clientHeight;
  return r.width>=200&&r.height>=200&&Math.min(r.bottom,h)-Math.max(r.top,0)>=r.height*.5;
 };
 const clear=()=>{clearTimeout(timer);clearTimeout(finishTimer);clearTimeout(readyTimer);timer=finishTimer=readyTimer=null;};
 const restore=(message='Aperçu terminé · sans son')=>{
  ++attempt;clear();started=false;elapsed=false;
  if(player){try{player.destroy()}catch{}player=null}
  slot.replaceChildren();slot.hidden=true;image.hidden=false;toggle.textContent='Voir le gameplay';status.textContent=message;
 };
 const start=async()=>{
  if(!active||started||document.hidden||!host.isConnected)return;
  started=true;const serial=++attempt;toggle.textContent='Revenir à l’illustration';status.textContent='Chargement de l’aperçu…';
  try{
   const YT=await gbaLoadYT();
   if(!active||serial!==attempt||document.hidden||!host.isConnected)return;
   image.hidden=true;slot.hidden=false;
   const iframe=document.createElement('iframe');
   iframe.title='Aperçu gameplay · '+c.title;iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';iframe.allowFullscreen=true;
   iframe.referrerPolicy='strict-origin-when-cross-origin';
   iframe.src='https://www.youtube-nocookie.com/embed/'+v.yt+'?enablejsapi=1&autoplay=0&playsinline=1&rel=0&start='+v.start+'&end='+(v.start+gbaVideoDuration(v))+'&origin='+encodeURIComponent(location.origin);
   slot.replaceChildren(iframe);
   readyTimer=setTimeout(()=>{if(serial===attempt)restore('Vidéo indisponible · lien source ci-dessous')},12000);
   player=new YT.Player(iframe,{events:{
    onReady:e=>{if(!active||serial!==attempt)return;try{e.target.mute();e.target.playVideo()}catch{restore('Lecture automatique indisponible')}},
    onStateChange:e=>{if(!active||serial!==attempt)return;if(e.data===1){clearTimeout(readyTimer);status.textContent='Gameplay · sans son';if(!finishTimer)finishTimer=setTimeout(()=>restore(),gbaVideoDuration(v)*1000)}else if(e.data===0){restore()}},
    onError:()=>{if(serial===attempt)restore('Vidéo indisponible · lien source ci-dessous')},
    onAutoplayBlocked:()=>{if(serial===attempt){clearTimeout(readyTimer);status.textContent='Lecture automatique bloquée · touche Lecture';}}
   }});
  }catch{if(serial===attempt)restore('Vidéo indisponible · lien source ci-dessous')}
 };
 const tryAuto=()=>{if(active&&elapsed&&!manual&&!started&&!document.hidden&&visible&&visibleNow())start()};
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches||navigator.connection?.saveData;
 if(typeof IntersectionObserver==='function'){
  observer=new IntersectionObserver(entries=>{visible=entries[0]?.intersectionRatio>=.5;if(!visible&&started){manual=true;restore('Aperçu interrompu')}else tryAuto()},{threshold:[0,.5]});observer.observe(host);
 }else visible=true;
 if(!reduce)timer=setTimeout(()=>{elapsed=true;tryAuto()},5000);
 else status.textContent='Aperçu sur demande · sans son';
 toggle.onclick=()=>{manual=true;if(started)restore('Illustration affichée');else start()};
 const visibility=()=>{if(document.hidden&&started){manual=true;restore('Aperçu interrompu')}else tryAuto()};
 const cleanup=()=>{active=false;restore();observer?.disconnect();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',cleanup)};
 document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',cleanup,{once:true});gbaGameplayCleanup=cleanup;
}

function renderDetail(g){
 const p=latest(g),ps=points(g),hist=ps.slice(-12).reverse();
 const c=GBA_BY_ID.get(gbaGameKey(g)),d=c?euCached(c):{},base=c?euBase(c):{},zone=gbaPersonalZone(g);
 const synopsis=g.synopsis||base.synopsis,gameplay=g.desc||base.gameplay;
 app.innerHTML='<a class="back" href="index.html">‹ Retour à la collection</a><section class="detail-head"><div class="panel photo-panel">'+gbaGameplayMarkup(c,g.title,imageMarkup(g))+(g.extraImages||[]).map(x=>'<img loading="lazy" src="'+esc(x)+'" alt="Autre photo de '+esc(g.title)+'">').join('')+'<small>'+(g.image?'Photographie de la collection':'Illustration du catalogue (pas une photo de cet exemplaire)')+(g.note?' · '+esc(g.note):'')+'</small></div><div class="info"><span class="meta">GAME BOY ADVANCE · '+esc(g.region)+'</span><h1>'+esc(g.title)+'</h1><div class="synopsis"><h2>Type de jeu</h2>'+genreBadges(g)+'<h2>Synopsis</h2>'+(synopsis?'<p>'+esc(synopsis)+'</p>':d.synopsis?euExcerpt(d.synopsis,d.synopsisSource):'<p>Synopsis à compléter.</p>')+(gameplay||d.gameplay?'<h2>Gameplay</h2>'+(gameplay?'<p>'+esc(gameplay)+'</p>':euExcerpt(d.gameplay,d.gameplaySource)):'')+'</div><dl class="fields"><div><dt>Année</dt><dd>'+esc(g.year||'—')+'</dd></div><div><dt>Langue</dt><dd>'+esc(g.language||'À vérifier')+'</dd></div><div><dt>État</dt><dd>'+esc(g.condition)+'</dd></div><div><dt>Référence cartouche</dt><dd>'+esc(g.code||'À renseigner')+'</dd></div><div><dt>Prix d’achat</dt><dd>'+money(g.purchase)+'</dd></div></dl><div class="actions"><button class="primary" id="copy">Copier le lien QR</button><button id="edit">Modifier la fiche</button>'+gbaRemoveButton(g)+(c?'<a class="button" href="?titre='+encodeURIComponent(c.id)+(zone?'&zone='+zone:'')+'">Fiche complète du catalogue</a>':'')+(GBA_BY_ID.has(gbaGameKey(g))?gbaWishButton(gbaGameKey(g)):'')+'</div><p class="muted tiny" id="copy-status"></p><div class="actions"><a class="button" href="'+esc(wiki(g))+'" target="_blank" rel="noopener">Wikipédia</a><a class="button" href="'+esc(pricechart(g))+'" target="_blank" rel="noopener">PriceCharting</a></div></div></section>'+ratings(g)+gbaMyRatingPanel(g)+(c?gbaDeepCritiques(c,euCached(c)):'')+(c&&zone?'<section class="panel market"><h2>Cotations du catalogue · '+esc(GBA_ZONE_LABEL[zone])+'</h2>'+(copyEstimate(g)?'<p>Estimation de cet exemplaire · <b>'+money(copyEstimate(g).mid)+'</b> · '+copyEstimate(g).n+' ventes</p>':'')+gbaTileCotes(c,zone)+'<p class="tiny muted">Les relevés de cette édition restent disponibles dans sa fiche catalogue.</p><a class="button" href="?titre='+encodeURIComponent(c.id)+'&zone='+zone+'">Voir les cotations et historiques</a></section>':'')+pcMarket(g)+'<section class="market panel"><h2>Cote eBay · cartouche seule</h2><div class="market-top"><div><div class="market-value">'+money(legacyValue(g))+'</div><p class="'+trendClass(g)+'">'+esc(trendText(g))+'</p><small>'+ (p?esc(source(p)+' · '+fmtDate(p.date)+' · '+p.count+'/10'):'Ancienne estimation, non vérifiée sur eBay')+'</small>'+(p&&age(p)>7?'<p class="notice">Dernier relevé datant de plus de 7 jours.</p>':'')+'</div><div>'+chart(g)+'</div></div><p class="muted">Moyenne arithmétique des 10 premières annonces comparables, classées par pertinence. Prix affichés hors port, en euros, non prix de vente conclus. Si moins de 10 annonces correspondent, le relevé est partiel.</p><p class="notice">'+(remote.status?.[g.id]?.state==='insufficient'?'Dernière recherche automatique : aucun résultat comparable. Le dernier relevé valide est conservé.':p?'Courbe : jusqu’aux 8 dernières semaines, selon les relevés réellement disponibles.':'Aucun historique eBay n’a encore été relevé. La courbe apparaîtra au fil des relevés.')+'</p><div class="actions"><a class="button primary" href="'+esc(ebay(g))+'" target="_blank" rel="noopener">Voir les annonces eBay</a><a class="button" href="'+esc(sold(g))+'" target="_blank" rel="noopener">Ventes terminées</a></div><details><summary>Enregistrer un relevé manuel</summary><p class="muted">Ouvre eBay, élimine les lots, reproductions, boîtes seules, jeux complets et éditions différentes. Saisis les prix hors port des 10 premières annonces restantes. Tu peux en saisir moins si nécessaire.</p><form id="price-form"><label>Date du relevé<input type="date" id="obs-date" max="'+today()+'" value="'+today()+'" required></label><div class="price-inputs">'+Array.from({length:10},(_,i)=>'<label>Annonce '+(i+1)+'<input type="text" inputmode="decimal" placeholder="€" class="obs-price" aria-label="Prix annonce '+(i+1)+'"></label>').join('')+'</div><button class="primary" type="submit">Calculer et enregistrer</button> <button type="button" id="export-price-detail">Exporter prices.js</button><p class="message" id="obs-message"></p></form></details><details><summary>Historique des relevés ('+ps.length+')</summary>'+(hist.length?'<table class="history"><thead><tr><th>Date</th><th>Moyenne</th><th>Échantillon</th><th>Source</th></tr></thead><tbody>'+hist.map(x=>'<tr><td>'+esc(fmtDate(x.date))+'</td><td>'+money(x.avg)+'</td><td>'+x.count+'/10</td><td>'+esc(source(x))+'</td></tr>').join('')+'</tbody></table>':'<p class="muted">Aucune observation.</p>')+'</details></section><div id="editor"></div>';
 gbaBindWishlist();gbaBindRating(g);gbaBindGameplay(c);gbaBindRemove(()=>{location.href='index.html'});
 document.querySelector('#copy').onclick=async()=>{let link=url(g);let st=document.querySelector('#copy-status');if(location.protocol==='file:'){st.textContent='Ce lien est local. Publie d’abord le site pour créer un QR code accessible sur iPhone.';return}try{await navigator.clipboard.writeText(link);st.textContent='Lien copié.'}catch{st.textContent=link}};
 document.querySelector('#export-pc-detail').onclick=exportPC;
 document.querySelector('#pc-form').onsubmit=e=>{e.preventDefault();let avg=Number(document.querySelector('#pc-price').value.trim().replace(',','.')),date=document.querySelector('#pc-date').value,msg=document.querySelector('#pc-message');if(!Number.isFinite(avg)||avg<=0||!date||date>today()){msg.textContent='Saisis un prix strictement positif et une date valide.';return}avg=Math.round(avg*100)/100;localPC={...localPC,[g.id]:[...(localPC[g.id]||[]).filter(p=>p.date!==date),{date,avg,source:'manual',url:pricechart(g)}]};if(!save('gbaMuseum.pc.v3',localPC)){msg.textContent='Stockage local indisponible : exporte le fichier pour conserver le relevé.';return}renderDetail(g);document.querySelector('#pc-form').closest('details').open=true;document.querySelector('#pc-message').textContent='Cote enregistrée : '+usd(avg)};
 document.querySelector('#edit').onclick=()=>editor(g);document.querySelector('#export-price-detail').onclick=exportPrices;
 document.querySelector('#price-form').onsubmit=e=>{e.preventDefault();let fields=[...document.querySelectorAll('.obs-price')].map(e=>e.value.trim()).filter(Boolean),v=fields.map(x=>Number(x.replace(',','.'))),date=document.querySelector('#obs-date').value,msg=document.querySelector('#obs-message');if(!v.length||v.some(x=>!Number.isFinite(x)||x<=0)||!date||date>today()){msg.textContent='Saisis des prix strictement positifs et une date valide.';msg.classList.add('error');return}const avg=Math.round(v.reduce((a,b)=>a+b,0)/v.length*100)/100;let old=localPrices[g.id]||[];localPrices={...localPrices,[g.id]:[...old.filter(x=>x.date!==date),{date,avg,count:v.length,source:'manual'}]};if(!save('gbaMuseum.prices.v2',localPrices)){msg.textContent='Stockage local indisponible : exporte immédiatement prices.js pour conserver ce relevé.';msg.classList.add('error');return}renderDetail(g);document.querySelector('#price-form').closest('details').open=true;document.querySelector('#obs-message').textContent='Relevé enregistré : '+money(avg)+' ('+v.length+'/10).'}
}
function editor(g,isNew=false){
 let host=document.querySelector('#editor'),original=g||{},photo=original.image||'';
 host.innerHTML='<section class="panel form-section"><h2>'+(g&&!isNew?'Modifier la fiche':'Ajouter un jeu')+'</h2><form id="game-form" class="form-grid"><label class="full">Titre<input name="title" value="'+esc(original.title)+'" required></label><label>Année<input name="year" type="number" min="1980" max="2100" value="'+esc(original.year)+'" required></label><label>Genre général<input name="genre" value="'+esc(original.genre)+'" required></label><label class="full">Type de jeu (genre principal puis types secondaires, séparés par des virgules)<input name="types" value="'+esc(g?genreTypes(original).join(', '):'')+'" placeholder="Ex. RPG tactique, Stratégie au tour par tour"></label><label>Région<select name="region">'+['Europe','France','Japon','USA','À vérifier'].map(r=>'<option'+(r===original.region?' selected':'')+'>'+r+'</option>').join('')+'</select></label><label>Langue<input name="language" value="'+esc(original.language)+'"></label><label>État<input name="condition" list="copy-states" value="'+esc(original.condition||'Cartouche seule')+'"><datalist id="copy-states"><option value="Cartouche seule"><option value="Disquette seule"><option value="Cartouche seule, sans étiquette"><option value="Complet avec boîte et notice"><option value="Neuf sous blister"></datalist></label><label>Référence cartouche<input name="code" value="'+esc(original.code)+'"></label><label>Prix d’achat (€)<input name="purchase" type="number" step=".01" min="0" value="'+esc(original.purchase)+'"></label><label>Estimation initiale (€)<input name="value" type="number" step=".01" min="0" value="'+esc(original.value)+'"></label><label class="full">Synopsis<textarea rows="4" name="synopsis">'+esc(original.synopsis) +'</textarea></label><label class="full">Photo de la cartouche<input id="photo" type="file" accept="image/*"><small>Une photo JPEG, PNG ou WebP est intégrée à la fiche et à sa miniature.</small></label><div id="photo-preview" class="full"></div><label>Metacritic /100<input type="number" name="metacritic" min="0" max="100" value="'+esc(original.metacritic)+'"></label><label>GameRankings %<input type="number" name="grScore" step="0.01" min="0" max="100" value="'+esc(original.grScore)+'"></label><label class="full">Lien PriceCharting (URL exacte du jeu)<input type="url" name="pcUrl" value="'+esc(original.pcUrl)+'"></label><label class="full">Nom exact dans PriceCharting (optionnel, pour l’API)<input name="pcTitle" value="'+esc(original.pcTitle)+'"></label><label class="full">Mots-clés eBay (titre précis)<input name="ebayQuery" value="'+esc(original.ebayQuery||original.title)+'"></label><div class="actions full"><button type="submit" class="primary">Enregistrer la fiche</button><button type="button" id="cancel-edit">Annuler</button></div><p class="message full" id="edit-message"></p></form></section>';
 document.querySelector('#cancel-edit').onclick=()=>host.replaceChildren();
 const preview=()=>document.querySelector('#photo-preview').innerHTML=photo?'<img style="max-width:240px;border-radius:8px" src="'+esc(photo)+'" alt="Aperçu de la photo">':'';
 preview();host.scrollIntoView({behavior:'smooth'});
 document.querySelector('#photo').onchange=e=>{const f=e.target.files[0];if(!f)return;const im=new Image();let u=URL.createObjectURL(f);im.onload=()=>{const c=document.createElement('canvas'),s=Math.min(1,800/Math.max(im.width,im.height));c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);photo=c.toDataURL('image/jpeg',.78);URL.revokeObjectURL(u);preview()};im.onerror=()=>{URL.revokeObjectURL(u);document.querySelector('#edit-message').textContent='Image illisible. Essaie un JPEG ou PNG.'};im.src=u};
 document.querySelector('#game-form').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target),get=n=>String(f.get(n)||'').trim(),num=n=>get(n)===''?null:Number(get(n));let id=g?.id||gbaNextCopyId();let updated={...original,id,title:get('title'),year:num('year'),genre:get('genre'),region:get('region'),language:get('language'),condition:get('condition'),code:get('code'),purchase:num('purchase'),value:num('value'),desc:original.desc||'',types:get('types').split(',').map(t=>t.trim()).filter(Boolean),synopsis:get('synopsis'),metacritic:num('metacritic'),grScore:num('grScore'),pcUrl:get('pcUrl'),pcTitle:get('pcTitle'),pcConsole:({'Japon':'JP GameBoy Advance','USA':'GameBoy Advance','France':'PAL GameBoy Advance','Europe':'PAL GameBoy Advance'})[get('region')]||null,image:photo,ebayQuery:get('ebayQuery')||get('title')};if(g&&!isNew&&updated.metacritic!==original.metacritic){updated.metacriticNote='Note modifiée manuellement';updated.metacriticUrl=null}if(g&&!isNew&&updated.grScore!==original.grScore){updated.grReviews=null;updated.ratingsNote='Note GameRankings modifiée manuellement.'}if(updated.pcTitle!==original.pcTitle||updated.pcConsole!==original.pcConsole)delete updated.pcId;if(!g||isNew||updated.ebayQuery!==original.ebayQuery||updated.title!==original.title){updated.ebayRequired='';updated.ebayExclude=''}let next={...overrides,[id]:updated};if(!save('gbaMuseum.games.v2',next)){document.querySelector('#edit-message').textContent='Impossible d’enregistrer sur cet appareil (espace insuffisant). Essaie une photo plus légère.';return}overrides=next;mergeGames();location.href='?jeu='+encodeURIComponent(id)}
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

// Nintendo Retro Museum 3.3 — unified three-region catalogue. Existing EU IDs and cache keys remain stable.
const EU_LIST_SOURCE='https://en.wikipedia.org/wiki/List_of_Game_Boy_Advance_games';
const EU_OWNED={'001':'eu-554','002':'eu-555','003':'eu-556','004':'eu-560','005':'eu-221','006':'eu-400','007':'eu-214','008':'eu-213','009':'eu-468','010':'eu-730','011':'eu-806','012':'eu-724','013':'eu-726','014':'eu-841','015':'eu-725','016':'eu-427','017':'eu-222','018':'eu-676','019':'eu-678','020':'eu-836','021':'eu-347','022':'eu-061','023':'eu-566','024':'eu-416','025':'eu-418','026':'eu-503','027':'eu-237','028':'eu-327','029':'eu-673','030':'eu-127','032':'eu-266','033':'world-212','034':'world-213','035':'world-470','036':'world-448','037':'world-449','038':'world-447','039':'world-655','040':'eu-742','041':'eu-094'};
const platforms={all:'Toutes',gb:'Game Boy',gbc:'Game Boy Color',gba:'Game Boy Advance',dual:'Color compatible GB',nes:'NES / Famicom',snes:'Super NES / Super Famicom',fds:'Famicom Disk System'};
const platform=c=>c?.system||'gba';
const scope=new URLSearchParams(location.search).get('console');
document.documentElement.dataset.console=scope||'all';
const inScope=c=>scope==='dual'?c.dual:!Object.hasOwn(platforms,scope)||scope==='all'||platform(c)===scope;
function platformMenu(){
 const url=new URL(location.href);
 return '<nav class="systems" aria-label="Consoles">'+Object.entries(platforms).map(([id,label])=>{
  url.searchParams.set('console',id);
  const items=GBA_CATALOGUE.filter(c=>id==='all'||(id==='dual'?c.dual:platform(c)===id));
  return (id==='gb'?'<strong class="family">Consoles portables</strong>':id==='nes'?'<strong class="family">Consoles de salon</strong>':'')+'<a class="sys-'+id+'" href="'+esc(url.search)+'" '+((scope||'all')===id?'aria-current="page"':'')+'>'+label+'<small>'+items.filter(euOwned).length+' / '+items.length+'</small></a>';
 }).join('')+'</nav>';
}
function classicDetail(c,z){
 const zones=gbaZones(c);
 if(!zones.includes(z))z=zones[0];
 const copies=euOwnedList(c);
 document.documentElement.dataset.console=c.system;
 const label=platforms[c.system], m=euCached(c);
 const img=gbaExternalCover(c,true,z);
 const illustration=img?'<figure style="margin:0"><img style="max-width:100%;max-height:340px" referrerpolicy="no-referrer" src="'+esc(img.url)+'" alt="'+esc(c.title)+'"><figcaption data-source class="muted" style="font-size:.8rem;margin-top:8px">'+esc(img.caption)+'</figcaption></figure>':'';
 const feature='<section class="classic-feature panel"><div>'+gbaGameplayMarkup(c,c.title,illustration)+'</div><div><h2>'+esc(m.genres?.join(' · ')||'Présentation')+'</h2>'+
 frenchSummary(c,m)+
 (m.review?'<h3>Avis de la rédaction du musée</h3><p>'+esc(m.review)+'</p>':'')+
 (m.score?'<p>Critiques IGDB · '+m.score+'/100 ('+m.votes+' avis)</p>':'')+
 (m.source?'<a href="'+esc(m.source)+'" target="_blank" rel="noopener">Source IGDB</a> · ':'')+
 '<a href="https://www.google.com/search?q='+encodeURIComponent(c.title+' '+label+' test critique')+'" target="_blank" rel="noopener">Rechercher des tests</a></div></section>';
 document.title=c.title+' · '+label;
 app.innerHTML='<a class="back" href="?catalogue=world&console='+c.system+'">‹ '+esc(label)+'</a><section class="hero"><div><span class="meta">'+label+(m.turbo?' · Adaptateur Sufami Turbo':'')+(c.dual?' · Compatible Game Boy':'')+'</span><h1>'+esc(c.title)+'</h1><p>'+esc(c.aliases.join(' · '))+'</p></div></section>'+
 feature+frenchGuide(c,m)+'<section class="panel"><h2>Éditions</h2><p>'+esc(c.developer)+' · '+esc(c.publisher)+'</p><p>'+zones.map(k=>GBA_ZONE_LABEL[k]+(c.localTitles[k]?' — '+esc(c.localTitles[k]):'')+(c.years[k]?' ('+c.years[k]+')':'')).join(' · ')+'</p>'+
 '<div class="classic-private"><div class="actions"><select id="edition" aria-label="Édition">'+zones.map(k=>'<option value="'+k+'" '+(k===z?'selected':'')+'>'+GBA_ZONE_LABEL[k]+'</option>').join('')+'</select><button class="button primary" id="classic-add">Ajouter à ma collection</button>'+gbaWishButton(c.id)+'</div>'+
 copies.map(g=>'<p>'+esc(g.region)+' · #'+esc(g.id)+' '+gbaRemoveButton(g)+'</p>').join('')+gbaMyRatingPanel(c)+'</div></section>'+gbaMarketPanel(c);
 gbaBindMarket(c,z);gbaBindGameplay(c);
 document.querySelector('#edition').onchange=e=>classicDetail(c,e.target.value);
 document.querySelector('#classic-add').onclick=()=>{
  const zone=document.querySelector('#edition').value;
  const result=gbaAddEdition(c,zone);
  if(result.error)return alert(result.error);
  classicDetail(c,zone);
 };
 gbaBindWishlist();gbaBindRating(c);gbaBindRemove(()=>classicDetail(c,z));
}

const classicRows=[["gb-f0ddc1dd6e889f","3 Chōme no Tama: Tama and Friends – 3 Chōme Obake Panic!!",[],"Tom Create","B-AI",{"JP":1994},false,1994],
["gb-67783893545685","3-Pun Yosō Umaban Club",[],"Hect","Hect",{"JP":1992},false,1992],
["gb-507d817b684254","4-in-1 Fun Pak",[],"Beam Software","Interplay NA/EU Imagineer JP",{"JP":1992,"NA":1992,"EU":1992},false,1992],
["gb-a65e1ec6586224","4-in-1 Funpak: Volume II",[],"Beam Software","Interplay",{"NA":1993,"EU":1995},false,1993],
["gb-4e08250843595c","Aa Harimanada",[],"Atelier Double","ASK Kodansha",{"JP":1993},false,1993],
["gb-a369ff8d0ebf7f","The Addams Family",[],"Ocean","Ocean NA/EU Misawa JP",{"JP":1992,"NA":1992,"EU":1992},false,1992],
["gb-d4dd72c6439ce4","The Addams Family: Pugsley's Scavenger Hunt",[],"Enigma Variations","Ocean",{"NA":1993,"EU":1993},false,1993],
["gb-03a7434e1d23b7","Adventure Island",["Takahashi Meijin no Boken Jima II"],"Hudson Soft","Hudson Soft",{"JP":1992,"NA":1992,"EU":1992},false,1992],
["gb-0ebed1c235de2f","Adventure Island II: Aliens in Paradise",["Takahashi Meijin no Boken Jima III","Adventure Island II"],"Now Production","Hudson Soft",{"JP":1993,"NA":1993,"EU":1993},false,1993],
["gb-9a1e26d03d59eb","Adventures of Lolo",["Lolo no Daibōken"],"HAL Laboratory","Imagineer JP Nintendo EU",{"JP":1994,"EU":1995},false,1994],
["gb-865ba532833ebc","The Adventures of Rocky and Bullwinkle and Friends",[],"Imagineering","THQ",{"NA":1992},false,1992],
["gb-f0cf06dc41bf58","The Adventures of Star Saver",["Rubble Saver"],"A-Wave","Taito NA/EU King Records JP",{"JP":1991,"NA":1992,"EU":1992},false,1991],
["gb-67adb73f0a68b7","Aerostar",[],"Vic Tokai","Vic Tokai",{"JP":1991,"NA":1991,"EU":1992},false,1991],
["gb-9f958cc2d89451","After Burst",[],"Dual","NCS",{"JP":1990},false,1990],
["gb-bf4873ceb850c6","Aguri Suzuki F-1 Super Driving",[],"Pixel","LOZC G. Amusements",{"JP":1993},false,1993],
["gb-11d42f46312962","Akazukin Cha Cha",[],"Access","Tomy",{"JP":1995},false,1995],
["gb-255c133be7a5d1","Aladdin",[],"NMS Software","Virgin Interactive Entertainment NA/EU THQ NA",{"NA":1995,"EU":1994},false,1994],
["gb-3346e0666755a2","Alfred Chicken",[],"Twilight","Mindscape NA/EU Sunsoft JP",{"JP":1995,"NA":1994,"EU":1993},false,1993],
["gb-893307f88debdd","Alien Olympics 2044 AD",[],"Dark Technologies","Ocean",{"EU":1994},false,1994],
["gb-0c45553d766726","Alien vs Predator: The Last of His Clan",["Alien vs. Predator"],"ASK Kodansha","Activision NA ASK Kodansha JP",{"JP":1993,"NA":1993},false,1993],
["gb-ec7ac9f7f0b8b1","Alien³",[],"Bits Studios","LJN NA/EU Acclaim Japan JP",{"JP":1993,"NA":1993,"EU":1993},false,1993],
["gb-611f89cc818903","All-Star Baseball '99",[],"Realtime Associates","Acclaim",{"NA":1998},false,1998],
["gb-7324d30e885062","Alleyway",[],"Nintendo R&D1 Intelligent Systems","Nintendo",{"JP":1989,"NA":1989,"EU":1990},false,1989],
["gb-886b75ddb72610","Altered Space: A 3-D Alien Adventure",[],"Software Creations","Sony Imagesoft NA Epic/Sony Records JP Hi Tech Expressions EU",{"JP":1991,"NA":1991,"EU":1992},false,1991],
["gb-906c3c71a848dd","Amazing Penguin",["Osawagase! Penguin Boy"],"Natsume Co., Ltd.","Natsume Co., Ltd.",{"JP":1990,"NA":1990,"EU":1992},false,1990],
["gb-1d54d4d378b7fb","The Amazing Spider-Man",[],"Rare","LJN NA Nintendo EU",{"NA":1990,"EU":1991},false,1990],
["gb-0bf98b01e3a4ec","The Amazing Spider-Man 2",[],"Bits Studios","LJN",{"NA":1992,"EU":1993},false,1992],
["gb-2812d618930069","Amazing Tater",["Puzzle Boy II"],"Atlus","Atlus",{"JP":1991,"NA":1992},false,1991],
["gb-1ac951fd202c68","America Ōdan Ultra Quiz",[],"","Tomy",{"JP":1990},false,1990],
["gb-0fabc1f1f77454","America Ōdan Ultra Quiz Part 2",[],"","Tomy",{"JP":1991},false,1991],
["gb-b45474132591f9","America Ōdan Ultra Quiz Part 3",[],"","Tomy",{"JP":1992},false,1992],
["gb-813aaa0164ab57","America Ōdan Ultra Quiz Part 4",[],"","Tomy",{"JP":1993},false,1993],
["gb-3d330ba1d0e8cc","Amida",[],"Sofix","Coconuts Japan",{"JP":1990},false,1990],
["gb-a3d802c5f1dd4c","Animal Breeder",[],"","J-Wing",{"JP":1997},false,1997],
["gb-0af91a0f8adef7","Animal Breeder 2",[],"","J-Wing",{"JP":1998},false,1998],
["gb-860bd9b7e51af2","Animaniacs",[],"Factor 5","Konami",{"NA":1995,"EU":1995},false,1995],
["gb-16dbbd177e4313","Another Bible",[],"Dice","Atlus",{"JP":1995},false,1995],
["gb-5c0f38bacbef48","Aoki Densetsu Shoot!",[],"","Banpresto",{"JP":1995},false,1995],
["gb-c9f531b98e1e3c","Arcade Classic No. 1: Asteroids / Missile Command",[],"The Code Monkeys","Nintendo",{"NA":1995,"EU":1995},false,1995],
["gb-f705829fa614b9","Arcade Classic No. 2: Centipede / Millipede",[],"The Code Monkeys","Nintendo",{"NA":1995,"EU":1995},false,1995],
["gb-ccf37eaa6cbab1","Arcade Classic No. 3: Galaga / Galaxian",["Galaga & Galaxian"],"Namco","Namco JP Nintendo NA/EU",{"JP":1995,"NA":1995,"EU":1995},false,1995],
["gb-e294a20af7e824","Arcade Classic No. 4: Defender / Joust",[],"Williams","Nintendo",{"NA":1995,"EU":1995},false,1995],
["gb-31fe9a8cac442b","Arcade Classics: Super Breakout / Battlezone",[],"Black Pearl Software","Black Pearl Software",{"NA":1996,"EU":1996},false,1996],
["gb-37457a07e887ee","Aretha",[],"Japan Art Media","Yanoman",{"JP":1990},false,1990],
["gb-f0224b04a5dfcd","Aretha II",[],"Japan Art Media","Yanoman",{"JP":1991},false,1991],
["gb-b2ff590cc1c5aa","Aretha III",[],"Japan Art Media","Yanoman",{"JP":1992},false,1992],
["gb-c483fcb8bc724b","Asmik-kun World 2",[],"Cyclone System","Asmik Ace Entertainment",{"JP":1991},false,1991],
["gb-4634137ca45a87","Asterix",[],"Bit Managers","Infogrames",{"EU":1993},false,1993],
["gb-983fff47ffe716","Asterix & Obelix",[],"Bit Managers","Infogrames",{"EU":1995},false,1995],
["gb-f53d15b5032dc3","Asteroids",[],"The Code Monkeys","Accolade",{"NA":1992,"EU":1992},false,1992],
["gb-c9e6939a242695","Astro Rabby",[],"Cyclone System","IGS",{"JP":1990},false,1990],
["gb-91c62f09d98ab5","Atomic Punk",["Bomber Boy","Dynablaster"],"Hudson Soft","Hudson Soft",{"JP":1990,"NA":1991,"EU":1991},false,1990],
["gb-12863aeef6fd4f","Attack of the Killer Tomatoes",["Killer Tomato"],"Equilibrium","THQ NA Nintendo EU Altron JP",{"JP":1993,"NA":1992,"EU":1992},false,1992],
["gb-3bde6a3f6fd282","Avenging Spirit",["Phantasm"],"Jaleco","Jaleco",{"JP":1992,"NA":1992,"EU":1993},false,1992],
["gb-2a474e7c50c7ae","Ayakashi no Shiro",[],"","SETA Corporation",{"JP":1990},false,1990],
["gb-013d4e88537064","Baby T-Rex",["We're Back! A Dinosaur's Story","Bamse","AgroSoar"],"Beam Software","Hi Tech Expressions NA Laser Beam Entertainment AU/EU",{"NA":1993,"EU":1993},false,1993],
["gb-e99d7c277e495b","Bakenō TV '94",[],"Graphic Research","Asmik Ace Entertainment",{"JP":1994},false,1994],
["gb-044f64a8963d45","Bakenō V3",[],"Graphic Research","Asmik Ace Entertainment",{"JP":1993},false,1993],
["gb-b05e5fa4750538","Bakuchō Retrieve Master",[],"TOSE","Konami",{"JP":1998},false,1998],
["gb-5157ac36eed945","Bakuchō Retsuden Shō: Hyper Fishing",[],"","Starfish",{"JP":1998},false,1998],
["gb-f58aa42961cb6a","Balloon Kid",[],"Nintendo R&D1 Pax Softnica","Nintendo",{"NA":1990,"EU":1991},false,1990],
["gb-5e5e18c1396ebd","Banishing Racer",[],"","Jaleco",{"JP":1991},false,1991],
["gb-dcd2b9d08c305e","Barbie: Game Girl",[],"Imagineering","Hi Tech Expressions",{"NA":1992,"EU":1992},false,1992],
["gb-cf33be59f26fe5","Bart Simpson's Escape from Camp Deadly",["Bart no Survival Camp"],"Imagineering","Acclaim NA/EU Acclaim Japan JP",{"JP":1993,"NA":1991,"EU":1993},false,1991],
["gb-c1b6c828073584","Baseball",[],"Intelligent Systems","Nintendo",{"JP":1989,"NA":1989,"EU":1995},false,1989],
["gb-f206f1d5633c0a","Bases Loaded",["Baseball Kids"],"TOSE","Jaleco",{"JP":1990,"NA":1990},false,1990],
["gb-a07da9b868e1f0","Bass Fishing Tatsujin Techō",[],"","Starfish",{"JP":1996},false,1996],
["gb-274a003ddd2886","Batman Forever",[],"Probe Entertainment Limited","Acclaim NA/EU Acclaim Japan JP",{"JP":1995,"NA":1995,"EU":1995},false,1995],
["gb-92965386fdf0c0","Batman: Return of the Joker",[],"Sunsoft","Sunsoft",{"JP":1992,"NA":1992,"EU":1992},false,1992],
["gb-f38acb5e3ff998","Batman: The Animated Series",[],"Konami","Konami",{"NA":1993,"EU":1993},false,1993],
["gb-023e09ae9f2a8d","Batman: The Video Game",["Batman"],"Sunsoft","Sunsoft",{"JP":1990,"NA":1990,"EU":1991},false,1990],
["gb-c1cedb487bff75","Battle Arena Toshinden",["Nettō Toshinden"],"Betop","Takara JP Nintendo NA Laguna EU",{"JP":1996,"NA":1996,"EU":1996},false,1996],
["gb-249e0a6658404f","Battle Bull",[],"Jorudan","SETA Corporation",{"JP":1990,"NA":1991},false,1990],
["gb-9ed622f39df35f","Battle City",[],"Nova Games","Nova Games",{"JP":1991},false,1991],
["gb-c5afaf99c16976","Battle Crusher",[],"Sun L","Banpresto",{"JP":1995},false,1995],
["gb-753030b7775e09","Battle Dodge Ball",[],"Sun L","Banpresto",{"JP":1992},false,1992],
["gb-c858d0707715a9","Battle of Kingdom",[],"Lenar","Meldac",{"JP":1991},false,1991],
["gb-b2bd986d4ae9af","The Battle of Olympus",[],"Radical Entertainment","Imagineer",{"EU":1993},false,1993],
["gb-a866bdf0b44cd9","Battle Pingpong",[],"Quest","Quest",{"JP":1990},false,1990],
["gb-6ca52ebeb02bbe","Battle Space",[],"","Namco",{"JP":1992},false,1992],
["gb-9901a15039add0","Battle Unit Zeoth",[],"Jaleco","Jaleco",{"JP":1990,"NA":1991,"EU":1992},false,1990],
["gb-792949457ea4f5","Battleship",["Kaisen Game: Navy Blue"],"Pack-In-Video","Use Corporation JP Mindscape NA/EU",{"JP":1989,"NA":1992,"EU":1993},false,1989],
["gb-8674e8502b5feb","Battletoads",[],"Rare","Tradewest NA/EU NCS JP",{"JP":1994,"NA":1991,"EU":1993},false,1991],
["gb-da838c1b503cd3","Battletoads & Double Dragon: The Ultimate Team",[],"Rare","Tradewest NA Sony Imagesoft EU",{"NA":1993,"EU":1993},false,1993],
["gb-ae35ee1f2fa826","Battletoads in Ragnarok's World",[],"Rare","Tradewest",{"NA":1993,"EU":1993},false,1993],
["gb-98047f6cea72a9","Beavis and Butt-head",[],"Torus Games","GT Interactive",{"NA":1999,"EU":1999},false,1999],
["gb-0e068db1355d7e","Beethoven",[],"Unexpected Development","Hi Tech Expressions",{"EU":1995},false,1995],
["gb-22d3048ced9330","Beetlejuice",[],"Rare","LJN",{"NA":1992},false,1992],
["gb-9be49c8b6c0551","Best of the Best: Championship Karate",["The Kick Boxing"],"Loriciels","Electro Brain NA Loriciels EU Micro World JP",{"JP":1993,"NA":1992,"EU":1993},false,1992],
["gb-eace5c0892a400","Bikkuri Nekketsu Shin Kiroku! Dokodemo Kin Medal",[],"Million Corp.","Technōs Japan",{"JP":1993},false,1993],
["gb-b63aa1d2c03d0c","Bill & Ted's Excellent Game Boy Adventure: A Bogus Journey!",[],"Beam Software","LJN",{"NA":1991,"EU":1992},false,1991],
["gb-f3d49a44aa0e9c","Bill Elliott's NASCAR Fast Tracks",[],"Distinctive Software","Konami",{"NA":1991},false,1991],
["gb-417afea5382f7d","Bionic Battler",["VS Battler"],"Copya Systems","Use Corporation JP Electro Brain NA",{"JP":1990,"NA":1992},false,1990],
["gb-0472ed40c40fc9","Bionic Commando",[],"Minakuchi Engineering","Capcom",{"JP":1992,"NA":1992,"EU":1993},false,1992],
["gb-1b87e680acf6bd","Bishōjo Senshi Sailor Moon",[],"Arc System Works","Angel",{"JP":1992},false,1992],
["gb-c109edecc2f4f7","Bishōjo Senshi Sailor Moon R",[],"Angel","Angel",{"JP":1994},false,1994],
["gb-524ca68d209758","Black Bass: Lure Fishing",["Hyper Black Bass"],"Hot B","Hot B",{"JP":1992,"NA":1994},false,1992],
["gb-37ec49bcc8c063","Blades of Steel",[],"Konami","Ultra Games NA Palcom Software EU Konami JP",{"JP":1992,"NA":1991,"EU":1992},false,1991],
["gb-8495777eabfd70","Blaster Master Boy",["Blaster Master Jr.","Bomber King: Scenario 2"],"Sunsoft","Sunsoft",{"JP":1991,"NA":1992,"EU":1992},false,1991],
["gb-c9bb995b97580f","Block Kuzushi GB",[],"OeRSTED","Pow",{"JP":1995},false,1995],
["gb-f2744fc14bbf6e","Blodia",[],"","Tonkin House",{"JP":1990},false,1990],
["gb-381c9b5ff1da12","The Blues Brothers",[],"Titus Software","Titus Software",{"NA":1992,"EU":1993},false,1992],
["gb-1438c37398dbb8","The Blues Brothers: Jukebox Adventure",[],"Titus Software","Titus Software",{"EU":1994},false,1994],
["gb-61d241427cca89","Bo Jackson: Two Games In One",[],"Equilibrium","THQ",{"NA":1991},false,1991],
["gb-76f30d7f034e4f","Boggle Plus",[],"Sculptured Software","Parker Brothers",{"NA":1992},false,1992],
["gb-fc55d6a811341b","Bomb Jack",[],"Bit Managers","Infogrames",{"EU":1993},false,1993],
["gb-f351f323acd7a8","Bomberman GB",["Bomberman GB 2"],"S-Plan A.I","Hudson Soft JP Nintendo NA Virgin Interactive Entertainment EU",{"JP":1995,"NA":1998,"EU":1995},false,1995],
["gb-6092e4c2fd9d48","Bomberman GB 3",[],"A.I","Hudson Soft",{"JP":1996},false,1996],
["gb-47c4889946ebf9","Bonk's Adventure",["GB Genjin","B.C. Kid"],"Red Company Mutech","Hudson Soft",{"JP":1992,"NA":1992,"EU":1993},false,1992],
["gb-4384ce479db4e3","Bonk's Revenge",["GB Genjin 2","B.C. Kid 2"],"A.I","Hudson Soft",{"JP":1994,"NA":1994,"EU":1995},false,1994],
["gb-706df5b85a41f9","Booby Boys",[],"Nichibutsu","Nichibutsu",{"JP":1993},false,1993],
["gb-7de6f0a7804542","Boomer's Adventure in ASMIK World",["Teke! Teke! Asmik-kun World"],"Dual","Asmik Ace Entertainment JP Asmik Corporation of America NA",{"JP":1989,"NA":1990},false,1989],
["gb-faf06a821205ce","Boulder Dash",[],"Beam Software","Victor Interactive Software JP Nintendo EU",{"JP":1990,"EU":1991},false,1990],
["gb-ab50a1dd123dca","Boxxle",["Sōkoban"],"Atelier Double","Pony Canyon JP FCI NA/EU",{"JP":1989,"NA":1990,"EU":1992},false,1989],
["gb-ffc5f7d32ae411","Boxxle II",["Sōkoban 2"],"Atelier Double","Pony Canyon JP FCI NA",{"JP":1990,"NA":1992},false,1990],
["gb-14d2af7a130d1a","Brain Drain",[],"Visual Impact","Acclaim NA Acclaim Japan JP Bandai EU",{"JP":1998,"NA":1998,"EU":1997},false,1997],
["gb-e7bc54f979c71b","Brainbender",["Migrain"],"Gremlin Graphics","Electro Brain NA Gremlin Graphics EU Acclaim Japan JP",{"JP":1992,"NA":1991,"EU":1994},false,1991],
["gb-57f07a01aca52c","Bram Stoker's Dracula",[],"Probe Entertainment Limited","Sony Imagesoft",{"NA":1993,"EU":1993},false,1993],
["gb-4db1d4b8163c26","BreakThru!",[],"Realtime Associates","Spectrum HoloByte",{"NA":1995},false,1995],
["gb-6f865b5e30872a","Bubble Bobble",[],"Taito","Taito",{"JP":1990,"NA":1991,"EU":1992},false,1990],
["gb-dd180cbd96c158","Bubble Bobble Part 2",["Bubble Bobble Junior"],"OLM Taito","Taito",{"JP":1993,"NA":1993,"EU":1994},false,1993],
["gb-bca06c34b2e75c","Bubble Ghost",[],"Opera House","FCI NA/EU Pony Canyon JP",{"JP":1990,"NA":1990,"EU":1992},false,1990],
["gb-dd213085cd9164","Bubsy II",[],"Accolade","Telstar EU Accolade NA",{"NA":1995,"EU":1995},false,1995],
["gb-f38c15e9dbb943","The Bugs Bunny Crazy Castle",["Mickey Mouse"],"Kotobuki Systems","Kemco",{"JP":1989,"NA":1990,"EU":1991},false,1989],
["gb-a968f96e9ed005","The Bugs Bunny Crazy Castle 2",["Mickey Mouse II","Mickey Mouse","Hugo"],"Kotobuki Systems","Kemco Laguna EU",{"JP":1991,"NA":1991,"EU":1992},false,1991],
["gb-c82191b86d470e","Burai Fighter Deluxe",["Burai Senshi Deluxe"],"KID","Taito JP Taxan NA/EU",{"JP":1990,"NA":1991,"EU":1992},false,1990],
["gb-66e5d21378b074","BurgerTime Deluxe",[],"Data East","Data East",{"JP":1991,"NA":1991,"EU":1992},false,1991],
["gb-f7a3c830313755","Burning Paper",[],"Pixel","LOZC G. Amusements",{"JP":1993},false,1993],
["gb-efcc5285f158fe","Bust-A-Move 2: Arcade Edition",["Puzzle Bobble GB"],"Probe Entertainment Limited","Acclaim NA/EU Taito JP",{"JP":1998,"NA":1998,"EU":1998},false,1998],
["gb-099a678d8d8604","Bust-a-Move 3 DX",[],"Probe Entertainment Limited","Taito",{"EU":1998},false,1998],
["gb-097b82fd80e71f","Buster Brothers",["Pang"],"","Hudson Soft",{"NA":1993,"EU":1993},false,1993],
["gb-f6d2cab1038490","Caesars Palace",[],"Magnin and Associates","Arcadia Systems NA Ocean EU Coconuts Japan JP",{"JP":1992,"NA":1991,"EU":1992},false,1991],
["gb-0c9222eacb23d8","Capcom Quiz: Hatena? no Daibōken",[],"","Capcom",{"JP":1990},false,1990],
["gb-aad5fc40df67a8","Captain America and The Avengers",[],"Realtime Associates","Mindscape",{"NA":1994},false,1994],
["gb-a1b3de4834e287","Captain Tsubasa J: Zenkoku Seiha Heno Chōsen",[],"","Bandai",{"JP":1995},false,1995],
["gb-712be61dba4d4d","Captain Tsubasa VS",[],"Graphic Research","Tecmo",{"JP":1992},false,1992],
["gb-b7cb0ead4596f3","Card Game",[],"Marionette","Coconuts Japan",{"JP":1990},false,1990],
["gb-b87c31d76e02d1","Casino FunPak",[],"Beam Software","Interplay",{"NA":1995,"EU":1995},false,1995],
["gb-57d96f829f4d29","Casper",[],"Bonsai Entertainment","Natsume Inc. NA Laguna EU",{"NA":1996,"EU":1997},false,1996],
["gb-9e4909f5c95894","Castelian",["Kyoro-Chan Land"],"Bits Studios","Triffix NA The Sales Curve EU Hiro JP",{"JP":1992,"NA":1991,"EU":1991},false,1991],
["gb-d535a1b3009706","Castle Quest",[],"","Hudson Soft",{"EU":1993},false,1993],
["gb-612e751c4e1223","Castlevania II: Belmont's Revenge",[],"Konami","Konami",{"JP":1991,"NA":1991,"EU":1992},false,1991],
["gb-09c11871e040e7","Castlevania Legends",[],"Konami Computer Entertainment Nagoya","Konami",{"JP":1997,"NA":1998,"EU":1998},false,1997],
["gb-4bae4423b554af","Castlevania: The Adventure",[],"Konami","Konami",{"JP":1989,"NA":1989,"EU":1991},false,1989],
["gb-b7f3fa08f47361","Catrap",[],"Kodansha","Kodansha JP Asmik Corp. of America NA",{"JP":1990,"NA":1990},false,1990],
["gb-8a9799ba5cb929","Cave Noire",[],"Konami","Konami",{"JP":1991},false,1991],
["gb-49f0912530be88","Centipede",[],"Accolade","Accolade",{"NA":1992,"EU":1992},false,1992],
["gb-5659456b721f09","Chacha-Maru Panic",[],"","Human Entertainment",{"JP":1991},false,1991],
["gb-0a7114e974d81e","Chachamaru Bōkenki 3: Abyss no Tō",[],"","Human Entertainment",{"JP":1991},false,1991],
["gb-96a85db1d09a74","Chalvo 55",[],"Japan System Supply","Japan System Supply",{"JP":1997},false,1997],
["gb-4a46b0ead90a0a","Championship Pool",[],"Bitmasters","Mindscape",{"NA":1993},false,1993],
["gb-21b21eb360c03e","Chase H.Q.",["Taito Chase H.Q."],"Bits Studios","Taito NA/JP Bandai EU",{"JP":1991,"NA":1990,"EU":1991},false,1990],
["gb-ff0c9573df0e43","The Chessmaster",[],"Park Place Productions","Hi Tech Expressions NA Nintendo EU Altron JP",{"JP":1994,"NA":1991,"EU":1991},false,1991],
["gb-aec0bb5196d636","Chibi Maruko-Chan 2 : Deluxe Maruko World",[],"KID","Takara",{"JP":1991},false,1991],
["gb-f6ea3b569dbfe4","Chibi Maruko-Chan 3 : Mezase! Game Taishō no Maki",[],"KID","Takara",{"JP":1992},false,1992],
["gb-03896c7cf73c8e","Chibi Maruko Chan 4: Korega Nihon Dayo Ōji Sama",[],"KID","Takara",{"JP":1992},false,1992],
["gb-b01daf96a0fe40","Chibi Maruko Chan: Maruko Deluxe Gekijō",[],"KID","Takara",{"JP":1995},false,1995],
["gb-3d7f1516288488","Chibi Maruko Chan: Okozukai Daisakusen",[],"KID","Takara",{"JP":1990},false,1990],
["gb-e174495cca8978","Chiki Chiki Machine Mō Race",[],"","Atlus",{"JP":1992},false,1992],
["gb-5ae65d9a29280b","Chiki Chiki Tengoku",[],"","J-Wing",{"JP":1995},false,1995],
["gb-3e2eae661141af","Chikyū Kaihō Gun ZAS",[],"T&E Soft","T&E Soft",{"JP":1992},false,1992],
["gb-6abffd73dbbd92","Choplifter II",[],"Beam Software","Victor Interactive Software JP JVC Musical Industries NA/EU",{"JP":1991,"NA":1991,"EU":1992},false,1991],
["gb-0acd2b49753d7b","Choplifter III",[],"Teeny Weeny Games","Ocean",{"EU":1997},false,1997],
["gb-aae48527a06a62","Chō Majin Eiyūden: Wataru Mazekko Monster",[],"Alpha Unit","Banpresto",{"JP":1997},false,1997],
["gb-29f0252b0f23ba","Chō Majin Eiyūden: Wataru Mazekko Monster 2",[],"Alpha Unit","Banpresto",{"JP":1998},false,1998],
["gb-811aaa6a4288fb","Chōsoku Spinner",[],"Amble","Hudson Soft",{"JP":1998},false,1998],
["gb-ba87c85afada83","Chuck Rock",[],"Spidersoft","Sony Imagesoft",{"NA":1993,"EU":1993},false,1993],
["gb-952bc915c1bfb0","Cliffhanger",[],"Spidersoft","Sony Imagesoft",{"NA":1993,"EU":1993},false,1993],
["gb-78856600090fa7","Collection Pocket",[],"","Naxat Soft",{"JP":1997},false,1997],
["gb-4cc4ebe257fc5e","College Slam",[],"Iguana Entertainment","Acclaim",{"NA":1996},false,1996],
["gb-c66511897c54cb","Contra: The Alien Wars",["Contra Spirits","Probotector 2"],"Factor 5","Konami",{"JP":1994,"NA":1994,"EU":1994},false,1994],
["gb-1a32bbf2ba1a6c","Cool Ball",["Pop Up"],"Bit Managers","Infogrames EU Takara NA",{"NA":1994,"EU":1992},false,1992],
["gb-98987c7a018fb8","Cool Hand",[],"Tarantula Studios","Take-Two Interactive",{"EU":1998},false,1998],
["gb-b14fc774d73b34","Cool Spot",[],"NMS Software","Virgin Interactive Entertainment",{"NA":1994,"EU":1994},false,1994],
["gb-14e959d1540ce5","Cool World",[],"Twilight","Ocean",{"NA":1993,"EU":1993},false,1993],
["gb-51f81fd472e776","Cosmo Tank",[],"Asuka Technologies","Atlus",{"JP":1990,"NA":1990},false,1990],
["gb-66c3c7c75b10e0","Crayon Shin-Chan 2: Ora to Wanpaku Gokko Dazo",[],"TOSE","Banalex",{"JP":1993},false,1993],
["gb-28756452abe77b","Crayon Shin-Chan 3: Ora no Gokigen Athletic",[],"TOSE","Bandai",{"JP":1994},false,1994],
["gb-06738c53db6c13","Crayon Shin-Chan 4: Ora no Itazura Dai Henshin",[],"TOSE","Bandai",{"JP":1994},false,1994],
["gb-737ccd86afc536","Crayon Shin-Chan: Ora no Gokigen Collection",[],"TOSE","Bandai",{"JP":1996},false,1996],
["gb-f7fef2a4089ee4","Crayon Shin-Chan: Ora to Shiro ha Otomodachi Dayo",[],"TOSE","Bandai",{"JP":1993},false,1993],
["gb-928d919fb872c4","Crystal Quest",[],"NovaLogic","Data East",{"NA":1991},false,1991],
["gb-6e90220999890b","Cult Jump",[],"Sun L","Bandai",{"JP":1993},false,1993],
["gb-ecdc0386620adc","Cultmaster: Ultraman ni Miserarete",[],"Minato Giken","Bandai",{"JP":1993},false,1993],
["gb-2df33e20f92d04","Cutthroat Island",[],"Software Creations","Acclaim",{"NA":1996,"EU":1996},false,1996],
["gb-63a4a5e72e340a","Cyraid",["Bakuretsu Senshi Warrior"],"Epoch & SAS Sakata","Epoch JP Nexoft NA",{"JP":1990,"NA":1991},false,1990],
["gb-b4ea990c4c7767","Daedalian Opus",["Bōken! Puzzle Road"],"Vic Tokai","Vic Tokai",{"JP":1990,"NA":1990},false,1990],
["gb-cf01cd2cccff28","Daffy Duck: The Marvin Missions",["Daffy Duck","Looney Tunes Series: Daffy Duck"],"Sunsoft","Sunsoft",{"JP":1994,"NA":1995,"EU":1995},false,1994],
["gb-97fa78628d6bc9","Dainiji Super Robot Taisen G",[],"Winkysoft","Banpresto",{"JP":1995},false,1995],
["gb-70e1fb5f8794db","Daikaijū Monogatari: Miracle of the Zone",[],"A.I Birthday","Hudson Soft",{"JP":1998},false,1998],
["gb-7ca2f07be884b1","Daiku no Gen-san: Robot Teikoku no Yabō",[],"","Irem",{"JP":1994},false,1994],
["gb-529fa8ac7e332f","Daisenryaku",[],"","Hiro",{"JP":1991},false,1991],
["gb-62e79768236f31","Darkman",[],"","Ocean",{"NA":1992,"EU":1992},false,1992],
["gb-7bd5a4c839d439","Darkwing Duck",[],"","Capcom",{"NA":1993,"EU":1993},false,1993],
["gb-1347af7cb82ac8","David Crane's The Rescue of Princess Blobette",["Fushigi na Blobby: Princess Blob wo Tsukue!"],"Imagineering","Jaleco JP Absolute Entertainment NA Nintendo EU",{"JP":1990,"NA":1991,"EU":1991},false,1990],
["gb-408217f0e6dfd2","Days of Thunder",[],"Argonaut Games","Mindscape",{"NA":1992,"EU":1992},false,1992],
["gb-0b543153fae37e","Dead Heat Scramble",[],"Copya System","Copya System JP Electro Brain NA",{"JP":1990,"NA":1990},false,1990],
["gb-d8a9ca3e0a1c49","Dennis the Menace",["Dennis"],"Ocean","Ocean",{"NA":1994,"EU":1993},false,1993],
["gb-6fd0c8e4342a94","Desert Strike: Return to the Gulf",[],"Ocean","Malibu Games NA Ocean Software EU",{"NA":1995,"EU":1994},false,1994],
["gb-c072f44b1cf38f","Dexterity",["Funny Field"],"SNK","SNK",{"JP":1990,"NA":1990,"EU":1992},false,1990],
["gb-4622baca62bb3b","Dick Tracy",[],"Realtime Associates","Bandai",{"NA":1991},false,1991],
["gb-e25e047df9bfbb","Dig Dug",[],"Now Production","Namco",{"NA":1992,"EU":1992},false,1992],
["gb-2668c76894479a","Dino Breeder",[],"Digital Kids","J-Wing",{"JP":1997},false,1997],
["gb-12540bbe7ff0b3","Dino Breeder 2",[],"","J-Wing",{"JP":1998},false,1998],
["gb-5ed0cbc18e2426","Dirty Racing",[],"Gremlin Graphics","Jaleco",{"JP":1993},false,1993],
["gb-c56ba6502944d2","Dodge Boy",[],"TOSE","Tonkin House",{"JP":1991},false,1991],
["gb-1812b273ddbfa1","Donkey Kong",[],"Nintendo EAD Pax Softnica","Nintendo",{"JP":1994,"NA":1994,"EU":1994},false,1994],
["gb-5ac00a57559c0f","Donkey Kong Land",[],"Rare","Nintendo",{"JP":1995,"NA":1995,"EU":1995},false,1995],
["gb-08035609d44947","Donkey Kong Land 2",[],"Rare","Nintendo",{"JP":1996,"NA":1996,"EU":1996},false,1996],
["gb-ebe21980e76e77","Donkey Kong Land III",[],"Rare","Nintendo",{"NA":1997,"EU":1997},false,1997],
["gb-2f15daacb07ad4","Doraemon 2: Animal Wakusei Densetsu",[],"Agenda","Epoch",{"JP":1992},false,1992],
["gb-6343d00ddfa690","Doraemon Kart",[],"Epoch","Epoch",{"JP":1998},false,1998],
["gb-14f9003db5bb8c","Doraemon no GameBoy de Asobōyo DX10",[],"Epoch","Epoch",{"JP":1998},false,1998],
["gb-605fee5f44755c","Doraemon no Study Boy 1: Shōichi Koguko Kanji",[],"","Epoch",{"JP":1997},false,1997],
["gb-61cc6d254d26ad","Doraemon no Study Boy 2: Shōichi Sansū Keisan",[],"","Epoch",{"JP":1997},false,1997],
["gb-e14ae2a9509a59","Doraemon no Study Boy 3: Ku Ku Master",[],"","Epoch",{"JP":1997},false,1997],
["gb-b6aef8c747dedc","Doraemon no Study Boy 4: Shōni Kokugo Kanji",[],"","Epoch",{"JP":1997},false,1997],
["gb-419197ccb3d6de","Doraemon no Study Boy 5: Shōni Sansū Keisan",[],"","Epoch",{"JP":1997},false,1997],
["gb-dd114c3c91d91d","Doraemon no Study Boy 6: Gakushū Kanji Master 1006",[],"","Epoch",{"JP":1998},false,1998],
["gb-87622c2308c5fc","Doraemon: Taiketsu Himitsu Dogu!!",[],"Epoch & SAS Sakata","Epoch",{"JP":1991},false,1991],
["gb-a3bd35ea8fda58","Double Dragon",[],"Technōs Japan","Technōs Japan JP Tradewest NA Nintendo EU",{"JP":1990,"NA":1990,"EU":1991},false,1990],
["gb-e0b889b4208ba5","Double Dragon 3: The Arcade Game",[],"The Sales Curve","Acclaim",{"NA":1992,"EU":1992},false,1992],
["gb-52693628916751","Double Dragon II",["Nekketsu Kōha Kunio-Kun: Bangai Rantōhen"],"Technōs Japan","Technōs Japan JP Acclaim NA/EU",{"JP":1990,"NA":1991,"EU":1991},false,1990],
["gb-0ea052e93f5040","Double Dribble: 5 on 5",["Konamic Basket","HyperDunk"],"Konami","Konami",{"JP":1992,"NA":1991,"EU":1994},false,1991],
["gb-24f33e589dd54e","Double Yakuman",[],"Imagesoft","VAP",{"JP":1993},false,1993],
["gb-c06fc32523f83d","Double Yakuman II",[],"Imagesoft","VAP",{"JP":1993},false,1993],
["gb-ba40adfd0b43fb","Double Yakuman Jr.",[],"Imagesoft","VAP",{"JP":1993},false,1993],
["gb-943168aab13bd6","Downtown Nekketsu Kōshinkyoku: Dokodemo Daiundōkai",[],"Million Corp.","Technōs Japan",{"JP":1992},false,1992],
["gb-159daf96c81825","Downtown Special: Kunio-Kun no Jidaigeki Dayo Zenin Shūgō!",[],"Technōs Japan","Technōs Japan",{"JP":1993},false,1993],
["gb-242e04492ff3ab","Dr. Franken",[],"MotiveTime","Kemco JP/NA Elite Systems EU",{"JP":1992,"NA":1992,"EU":1992},false,1992],
["gb-75108d5c46c019","Dr. Franken II",[],"MotiveTime","Jaleco NA Elite Systems EU",{"NA":1997,"EU":1993},false,1993],
["gb-ad98d2bd70fe6c","Dr. Mario",[],"Nintendo R&D1","Nintendo",{"JP":1990,"NA":1990,"EU":1991},false,1990],
["gb-9d05eeb0fc6c58","Dragon Ball Z: Goku Gekitōden",[],"BEC Co., Ltd (Bandai Entertainment Company)","Bandai",{"JP":1995},false,1995],
["gb-0599137ebefa79","Dragon Ball Z: Goku Hishōden",[],"BEC Co., Ltd (Bandai Entertainment Company)","Bandai",{"JP":1994},false,1994],
["gb-de6ea7dfb6cde4","Dragon Slayer Gaiden: Nemuri no Ōkan",[],"Agenda","Epoch",{"JP":1992},false,1992],
["gb-366aa5fde7e4f0","Dragon Slayer I",[],"Falcom","Epoch",{"JP":1990},false,1990],
["gb-4e61dccee37696","Dragon's Lair: The Legend",["Dragon's Lair"],"MotiveTime","Ubisoft NA Epic/Sony Records JP Elite Systems EU",{"JP":1991,"NA":1991,"EU":1992},false,1991],
["gb-9bd0f369fef0e8","DragonHeart",[],"Torus Games","Acclaim",{"NA":1996,"EU":1996},false,1996],
["gb-361ed6c5efeae6","Dropzone",[],"Eurocom","Mindscape",{"EU":1993},false,1993],
["gb-059736c031484b","DuckTales",[],"Capcom","Capcom",{"JP":1990,"NA":1990,"EU":1991},false,1990],
["gb-047b5c46211b5a","DuckTales 2",[],"","Capcom",{"JP":1993,"NA":1993,"EU":1994},false,1993],
["gb-d6e11e72e78eab","Dungeon Land",[],"Random House","Enix",{"JP":1992},false,1992],
["gb-f70037ff886670","DX Bakenō Z",[],"Graphic Research","Asmik Ace Entertainment",{"JP":1992},false,1992],
["gb-46c548f9920b4c","Earthworm Jim",[],"Eurocom","Playmates Interactive Entertainment",{"NA":1995,"EU":1995},false,1995],
["gb-77885b3804328f","Eijukugo Target 1000",[],"C-Lab","Imagineer",{"JP":1997},false,1997],
["gb-7ab278de2eb54d","Eiken 2-Kyū Level no Kaiwa Hyūgen 333",[],"","Imagineer",{"JP":1997},false,1997],
["gb-a6ec222e804c04","Eitango Target 1900",[],"C-Lab","Imagineer",{"JP":1996},false,1996],
["gb-0adff7e6d27689","Elevator Action",[],"Taito","Taito",{"JP":1991,"NA":1991,"EU":1991},false,1991],
["gb-37e8f6644df6b9","Elite Soccer",["World Cup Striker","Soccer"],"Denton Designs","Coconuts Japan JP GameTek NA/EU",{"JP":1994,"NA":1994,"EU":1994},false,1994],
["gb-3261825d7da572","Extra Bases",["Famista"],"Namco","Namco JP Bandai NA",{"JP":1990,"NA":1991},false,1990],
["gb-51095ffef7f0bd","F-1 Race",[],"Nintendo R&D1","Nintendo",{"JP":1990,"NA":1991,"EU":1991},false,1990],
["gb-02520292395559","F-15 Strike Eagle",[],"NMS Software","MicroProse",{"NA":1993,"EU":1993},false,1993],
["gb-40a28f9362db8b","F1 Pole Position",["Satoru Nakajima Kanshū F-1 Hero GB '92: The Graded Driver"],"Natsu System","Varie JP Ubisoft NA",{"JP":1992,"NA":1993,"EU":1993},false,1992],
["gb-b92f478e61152b","Faceball 2000",[],"Xanth Software","Bullet-Proof Software",{"NA":1991},false,1991],
["gb-e2f4987fa33194","Family Jockey",[],"Use Corporation","Namco",{"JP":1991},false,1991],
["gb-78cbd763b85c27","Family Jockey 2: Meiba no Kettō",[],"Use Corporation","Namco",{"JP":1993},false,1993],
["gb-948149d6da0847","Famista 2",[],"","Namco",{"JP":1992},false,1992],
["gb-3cde5b3ffe01b2","Famista 3",[],"","Namco",{"JP":1993},false,1993],
["gb-d10f884eaf25fb","Fastest Lap",[],"KID","VAP JP NTVIC NA",{"JP":1991,"NA":1992},false,1991],
["gb-575bcef7425580","Felix the Cat",[],"A.I","Hudson Soft NA Sony Electronics EU",{"NA":1993,"EU":1993},false,1993],
["gb-404526d9edce33","Ferrari Grand Prix Challenge",["Ferrari"],"System 3 NMS Software","Acclaim NA/EU Coconuts Japan JP",{"JP":1992,"NA":1992,"EU":1992},false,1992],
["gb-9bb14f165ae6e6","The Fidgetts",[],"Game Over","Elite Systems EU Coconuts Japan JP Jaleco NA",{"JP":1994,"NA":1997,"EU":1993},false,1993],
["gb-e930b233853797","FIFA International Soccer",[],"Probe Entertainment Limited","Malibu Games",{"NA":1995,"EU":1995},false,1995],
["gb-f597c9d68d0dab","FIFA Soccer 96",[],"Probe Entertainment Limited","Black Pearl Software",{"NA":1995,"EU":1995},false,1995],
["gb-ab33850b32a27c","FIFA Soccer 97",["FIFA 97"],"Tiertex Design Studios","Black Pearl Software",{"NA":1996,"EU":1996},false,1996],
["gb-a03b1579253e40","FIFA: Road to World Cup 98",[],"Tiertex Design Studios","THQ",{"EU":1998},false,1998],
["gb-6a003387420183","Fighting Simulator: 2-in-1 Flying Warriors",["Hiryu no Ken Gaiden"],"Culture Brain","Culture Brain",{"JP":1990,"NA":1992,"EU":1992},false,1990],
["gb-71462a3dee8d50","Final Fantasy Adventure",["Seiken Densetsu: Final Fantasy Gaiden","Mystic Quest EU"],"Square","Square JP/NA Nintendo EU",{"JP":1991,"NA":1991,"EU":1993},false,1991],
["gb-58e6b30624c5e4","The Final Fantasy Legend",["Makai Tōshi SaGa"],"Square","Square",{"JP":1989,"NA":1990},false,1989],
["gb-175a95f722fc67","Final Fantasy Legend II",["SaGa 2: Hihō Densetsu"],"Square","Square",{"JP":1990,"NA":1991},false,1990],
["gb-d78853c2fee353","Final Fantasy Legend III",["SaGa 3: Jikū no Hasha"],"Square","Square",{"JP":1991,"NA":1993},false,1991],
["gb-362e11c4d070ed","Final Reverse",[],"Shōei System","Toei Animation",{"JP":1991},false,1991],
["gb-dd12106fbcddf9","Fire Fighter",[],"Teeny Weeny Games","Mindscape",{"EU":1993},false,1993],
["gb-4917899a65c4b4","Fish Dude",["Uoozu"],"Salio","Towa Chiki JP SOFEL NA",{"JP":1990,"NA":1991},false,1990],
["gb-c22c0f17873394","Fist of the North Star: 10 Big Brawls for the King of the Universe",["Hokuto no Ken: Seizetsu Jūban Shōbu"],"Shōei System","Toei Animation JP Electro Brain NA",{"JP":1989,"NA":1990},false,1989],
["gb-9c2ff26c5f634a","Flappy Special",[],"","Victor Interactive Software",{"JP":1990},false,1990],
["gb-f9acd0b1388ff5","The Flash",[],"Equilibrium","THQ",{"NA":1992,"EU":1992},false,1992],
["gb-a854c4f79a895b","Fleet Commander Vs.",[],"","ASCII Corporation",{"JP":1991},false,1991],
["gb-6e7198091ce928","The Flintstones",[],"Twilight","Ocean",{"NA":1994,"EU":1994},false,1994],
["gb-70aea86e2b930c","The Flintstones: King Rock Treasure Island",[],"Taito","Taito",{"NA":1993,"EU":1993},false,1993],
["gb-52c1f01a6ca6b1","Flipull: An Exciting Cube Game",[],"Taito","Taito",{"JP":1990,"NA":1990},false,1990],
["gb-5078d09d04daca","Football International",["Soccer"],"TOSE","Tonkin House JP Bandai EU",{"JP":1991,"EU":1992},false,1991],
["gb-2da8e9d3c469a4","Foreman for Real",[],"Software Creations","Acclaim",{"JP":1995,"NA":1995,"EU":1995},false,1995],
["gb-d1033a61faed7a","Fortified Zone",[],"Jaleco","Jaleco",{"JP":1991,"NA":1991,"EU":1992},false,1991],
["gb-b77babe1c6c007","Frank Thomas Big Hurt Baseball",[],"Realtime Associates","Acclaim",{"NA":1995,"EU":1995},false,1995],
["gb-054224149d0325","Franky, Joe & Dirk: On The Tiles",[],"Audio Visual Magic","Elite Systems",{"EU":1993},false,1993],
["gb-1d6baf60b58569","Frisky Tom",[],"Nichibutsu","Nichibutsu",{"JP":1995},false,1995],
["gb-bfe87ccd636cdb","Frogger",[],"Majesco","Majesco",{"NA":1998},false,1998],
["gb-0e8ad7a44411df","Fushigi no Dungeon: Furai no Shiren GB: Tsukikagemura no Kaibutsu",[],"Chunsoft","Chunsoft",{"JP":1996},false,1996],
["gb-0ceef91dce6326","G-Arms: Operation Gundam",[],"","Bandai",{"JP":1991},false,1991],
["gb-ceda5baa11c9e6","G1 King! 3-Hitsu no Yosōya",[],"Graphic Research","Vic Tokai",{"JP":1993},false,1993],
["gb-350e668b2634c1","Gakken Kanyōku: Kotowaza 210",[],"","Imagineer",{"JP":1998},false,1998],
["gb-9ee09dca75836f","Gakken Rekishi 512",[],"Sun-Tec","Imagineer",{"JP":1998},false,1998],
["gb-5941c05f5e9073","Gakken Shiaza Jukugo 288",[],"","Imagineer",{"JP":1998},false,1998],
["gb-1f1f7bcf2ec47e","Game & Watch Gallery",[],"Nintendo R&D1 TOSE","Nintendo",{"JP":1997,"NA":1997,"EU":1997},false,1997],
["gb-2afc1484d1afa1","Game Boy Gallery",[],"TOSE","Nintendo",{"EU":1995},false,1995],
["gb-7199cb786d2682","Game & Watch Gallery 2",[],"TOSE","Nintendo",{"JP":1997},false,1997],
["gb-d8c4d2f58eea69","Game Boy Wars",[],"Intelligent Systems","Nintendo",{"JP":1991},false,1991],
["gb-17625c3a5d20c8","Game Boy Wars Turbo",[],"Hudson Soft","Hudson Soft",{"JP":1997},false,1997],
["gb-1bf83347c72942","Game de Hakken!! Tamagotchi 2",[],"Tom Create","Bandai",{"JP":1997},false,1997],
["gb-48ecf1209805f8","Game de Hakken!! Tamagotchi Osucchi to Mesucchi",[],"Tom Create","Bandai",{"JP":1998},false,1998],
["gb-fd99396afed28d","The Game of Harmony",[],"The Code Monkeys","Accolade",{"NA":1991},false,1991],
["gb-f6ceac288ca6e2","Gamera: Daikaijū Kūchū Kessen",[],"KID","Angel",{"JP":1995},false,1995],
["gb-dbf86a96a95ba2","Ganbare Goemon: Sarawareta Ebisumaru!",[],"Konami","Konami",{"JP":1991},false,1991],
["gb-785f4b1a0ab54b","Ganso!! Yancha-Maru",[],"","Irem",{"JP":1991},false,1991],
["gb-78f06727faf908","Gargoyle's Quest",[],"Capcom","Capcom NA/JP Nintendo EU",{"JP":1990,"NA":1990,"EU":1991},false,1990],
["gb-5a81fe356912b5","Gauntlet II",[],"Eastridge Technology","Mindscape",{"NA":1991,"EU":1992},false,1991],
["gb-be635c046220ef","GB Genjin Land: Viva! Chikkun Ōkoku",[],"A.I Amble","Hudson Soft",{"JP":1994},false,1994],
["gb-184880d93789db","GB Pachi-Slot Hisshōhō Jr.",[],"","Sammy Corporation",{"JP":1994},false,1994],
["gb-fd9595b91c5b87","Gear Works",[],"Teque Interactive","Sony Imagesoft",{"NA":1993,"EU":1993},false,1993],
["gb-3a4a7e9b85a6cd","Gegege no Kitarō: Yōkai Sōzōshu Arawaru!",[],"Act Japan","Bandai",{"JP":1996},false,1996],
["gb-6d038bf11ea471","Gekitō Power Modeler",[],"Japan System Supply","Capcom",{"JP":1998},false,1998],
["gb-b0b2aa74b297a3","Gem Gem",[],"Graphic Research","Vic Tokai",{"JP":1991},false,1991],
["gb-2b110f6f355537","Genjin Kotts",[],"KID","B-AI",{"JP":1995},false,1995],
["gb-7241b805a7daf6","Genki Bakuhatsu Ganbaruger",[],"Sun L","Tomy",{"JP":1992},false,1992],
["gb-097e2d639bf140","George Foreman's KO Boxing",[],"Beam Software","Acclaim",{"NA":1992,"EU":1992},false,1992],
["gb-cb264133f91974","The Getaway: High Speed II",[],"Unexpected Development","Williams",{"NA":1995},false,1995],
["gb-e31c3d7c07a9e3","Ghostbusters II",["Ghostbusters 2"],"HAL Laboratory","Activision EU/NA HAL Laboratory JP",{"JP":1990,"NA":1990,"EU":1992},false,1990],
["gb-6308c06bff94cf","Ginga",[],"Hot B","Hot B",{"JP":1990},false,1990],
["gb-feaf9eafe0b096","Go Go Ackman",[],"","Banpresto",{"JP":1995},false,1995],
["gb-925e0cb1712a4b","Go! Go! Hitchhike",[],"Ocarina System","J-Wing",{"JP":1998},false,1998],
["gb-e568b1ae0e836f","Go! Go! Tank",[],"Copya Systems","Copya Systems JP Electro Brain NA",{"JP":1990,"NA":1991},false,1990],
["gb-962035eaa78581","Goal!",["J.Cup Soccer","Takeda Nobuhiro no Ace Striker"],"TOSE","Jaleco",{"JP":1993,"NA":1993,"EU":1993},false,1993],
["gb-c606013941c02f","God Medicine: Fantasy Sekai no Tanjō",[],"KCE Nagoya","Konami",{"JP":1993},false,1993],
["gb-7d956940509511","Godzilla",["Gojira-kun: Kaiju Daikoshin"],"Compile","Toho NA/JP Nintendo EU",{"JP":1990,"NA":1990,"EU":1992},false,1990],
["gb-007aafd4afea73","Golf",[],"Nintendo R&D2 HAL Laboratory","Nintendo",{"JP":1989,"NA":1990,"EU":1990},false,1989],
["gb-38d5fd24f00104","Gōkaku Boy Series - 99 Nendo Ban Eitango Center 1500",[],"C-Lab","Imagineer",{"JP":1998},false,1998],
["gb-5740b4eed18eda","Gradius: The Interstellar Assault",["Nemesis II","Nemesis II: The Return of the Hero"],"Konami","Konami",{"JP":1991,"NA":1992,"EU":1992},false,1991],
["gb-5f26b7850b4149","Grander Musashi RV",[],"TOSE","Bandai",{"JP":1998},false,1998],
["gb-55bce65b80dbbe","Great Greed",["Bitamīna Ōkoku Monogatari"],"Namco","Namco",{"JP":1992,"NA":1993},false,1992],
["gb-64ed41c90ec071","Gremlins 2: The New Batch",[],"Sunsoft","Sunsoft",{"JP":1990,"NA":1991,"EU":1992},false,1990],
["gb-69dce8dbd7b5e8","HAL Wrestling",["Pro Wrestling"],"Human Entertainment","Human Entertainment JP HAL Laboratory NA",{"JP":1990,"NA":1990},false,1990],
["gb-5b85d11b7131f3","Hammerin' Harry: Ghost Building Company",["Daiku no Gen-san: Ghost Building Company"],"Tamtex","Irem",{"JP":1992,"EU":1993},false,1992],
["gb-0fec107ad4655c","Harvest Moon GB",["Bokujō Monogatari GB"],"Victor Interactive Software","Victor Interactive Software JP Natsume Inc. NA",{"JP":1997,"NA":1998},false,1997],
["gb-b39ae5c2915b5f","Hatris",[],"Bullet-Proof Software","Bullet-Proof Software",{"JP":1991,"NA":1991},false,1991],
["gb-ce9608c0119cc4","Hayaoshi Quiz: Ōza Ketteisen",[],"","Jaleco",{"JP":1998},false,1998],
["gb-f966d1282832a2","Heavyweight Championship Boxing",["Boxing"],"TOSE","Tonkin House JP Activision NA",{"JP":1990,"NA":1990},false,1990],
["gb-39e43d2b92de00","Heiankyo Alien",[],"Hyperware","Meldac",{"JP":1990,"NA":1990},false,1990],
["gb-15d3f1a3316c68","Heisei Tensai Bakabon",[],"","Namco",{"JP":1992},false,1992],
["gb-7151f5d6c1c85f","Heracles no Eikō: Ugokidashita Kamigami",[],"Data East & SAS Sakata","Data East",{"JP":1992},false,1992],
["gb-ef97a66f043949","Hercules",[],"Tiertex Design Studios","THQ",{"NA":1997,"EU":1997},false,1997],
["gb-cc4dbf791947f0","Hero Shugo!! Pinball Party",[],"","Jaleco",{"JP":1990},false,1990],
["gb-65f1f8f876b5af","Hiden Inyo Kikoho: Ca Da",[],"","Yonezawa PR21",{"JP":1991},false,1991],
["gb-e3bca0f79012d0","Higashio Osamu Kanshū Pro Yakyū Stadium '91",[],"","Tokuma Shoten",{"JP":1991},false,1991],
["gb-2f09561ba52919","Higashio Osamu Kanshū Pro Yakyū Stadium '92",[],"","Tokuma Shoten",{"JP":1992},false,1992],
["gb-1fd0d02213e524","High Stakes Gambling",[],"Sculptured Software","Electro Brain",{"NA":1992},false,1992],
["gb-7b59b5fdbf09ea","Hit the Ice",[],"Taito","Taito",{"NA":1992,"EU":1992},false,1992],
["gb-82bc5d7f5c53f8","Hitori de Dekirumon! Cooking Densetsu",[],"Jorudan","VAP",{"JP":1992},false,1992],
["gb-9abd56939be202","Home Alone",[],"Imagineering","THQ NA/EU Altron JP",{"JP":1992,"NA":1991,"EU":1992},false,1991],
["gb-aa9240be890ea0","Home Alone 2: Lost in New York",[],"Imagineering","THQ",{"NA":1992,"EU":1992},false,1992],
["gb-0a49952a331def","Hon Shogi",[],"","Imagineer",{"JP":1994},false,1994],
["gb-1ed8c7e56c947b","Hong Kong",[],"Onion Software","Tokuma Shoten",{"JP":1990},false,1990],
["gb-0d9fa4340ee5a9","Honmei Boy",[],"Nichibutsu","Nichibutsu",{"JP":1994},false,1994],
["gb-7857b6fd535017","Honō no Dōkyūji: Dodge Danpei",[],"Hudson Soft","Hudson Soft",{"JP":1992},false,1992],
["gb-536ff5051d2541","Hook",[],"Painting by Numbers","Sony Imagesoft JP/NA Ocean EU",{"JP":1992,"NA":1992,"EU":1992},false,1992],
["gb-20cd5bc7655dd7","Hudson Hawk",[],"Ocean","Sony Imagesoft NA Epic/Sony Records JP",{"JP":1992,"NA":1991},false,1991],
["gb-9f57fceda1c463","Hugo 2",[],"Bit Managers","Laguna",{"EU":1997},false,1997],
["gb-ca3727ec372361","The Humans",[],"Imagitec Design","GameTek",{"NA":1992,"EU":1996},false,1992],
["gb-e78aaa15d40f29","The Hunchback of Notre Dame",[],"Tiertex Design Studios","THQ",{"NA":1997,"EU":1997},false,1997],
["gb-91c9374f4dbf12","The Hunt for Red October",[],"Beam Software","Hi Tech Expressions NA/EU Altron JP",{"JP":1992,"NA":1991,"EU":1992},false,1991],
["gb-a9076629399176","Hyper Black Bass '95",[],"","Black Label Games",{"JP":1995},false,1995],
["gb-d122753ee37aea","Hyper Lode Runner: The Labyrinth of Doom",["Hyper Lode Runner"],"TOSE","Bandai",{"JP":1989,"NA":1990,"EU":1991},false,1989],
["gb-9d4b894caf6f88","Ikari no Yōsai 2",[],"","Jaleco",{"JP":1992},false,1992],
["gb-603e166a5e14ec","In Your Face",[],"Jaleco","Jaleco",{"NA":1990},false,1990],
["gb-a2f8bdf5316778","The Incredible Crash Dummies",[],"Software Creations","LJN",{"NA":1992,"EU":1993},false,1992],
["gb-e2a1d5eb5bfb10","Indiana Jones and the Last Crusade",["Indiana Jones: Saigo no Seisen"],"NMS Software","Ubisoft NA/EU Coconuts Japan JP",{"JP":1994,"NA":1994,"EU":1996},false,1994],
["gb-f8144b27322a0b","Un Indien Dans La Ville",[],"Titus Software","Titus Software",{"EU":1995},false,1995],
["gb-75a98abb2331ad","Initial D Gaiden",[],"MTO","Kodansha",{"JP":1998},false,1998],
["gb-598f87057477a2","International Superstar Soccer",["World Soccer GB"],"KCE Nagoya","Konami",{"JP":1998,"NA":1998,"EU":1998},false,1998],
["gb-d5bfca83126ad6","Ippatsu Gyakuten: DX Bakenō",[],"Graphic Research","Asmik Ace Entertainment",{"JP":1991},false,1991],
["gb-c111a215c0c48a","Iron Man and X-O Manowar in Heavy Metal",[],"Realtime Associates","Acclaim",{"NA":1996,"EU":1996},false,1996],
["gb-ecdb3a53f12431","Ishida Masao no Tsumego Paradise",[],"","Pony Canyon",{"JP":1990},false,1990],
["gb-b4bc49970f0428","Ishido: The Way of Stones",[],"Nexoft","ASCII Corporation JP Nexoft NA",{"JP":1990,"NA":1990},false,1990],
["gb-b804e435943b1f","Itsudemo! Nyan to Wonderful",[],"Yoshidayama Workshop","Banpresto",{"JP":1998},false,1998],
["gb-8ed49bf9b1d39f","J-League Fighting Soccer: The King of Ace Strikers",[],"Graphic Research","IGS",{"JP":1992},false,1992],
["gb-6cd9d5e33e976e","J-League Live '95",[],"Graphic Research","Electronic Arts Victor",{"JP":1995},false,1995],
["gb-fdb6dc65a02935","J-League Supporter Soccer",[],"","J-Wing",{"JP":1998},false,1998],
["gb-e8e48d0b006035","J-League Winning Goal",[],"Graphic Research","Electronic Arts Victor",{"JP":1994},false,1994],
["gb-c0b77f3896128e","Jack Nicklaus Golf",[],"Sculptured Software","Tradewest",{"NA":1992,"EU":1993},false,1992],
["gb-0bf7f92da7a390","James Bond 007",[],"Saffire","Nintendo",{"NA":1998,"EU":1998},false,1998],
["gb-e1d734157e6d03","Janken Man",[],"","NCS",{"JP":1991},false,1991],
["gb-f459d6756695e5","Janshirō",[],"","Sammy Corporation",{"JP":1992},false,1992],
["gb-d924ea44a1bd4d","Janshirō II: Sekai Saikyō no Janshi",[],"","Sammy Corporation",{"JP":1994},false,1994],
["gb-efc522286db3a0","Jantaku Boy",[],"","Namco",{"JP":1992},false,1992],
["gb-9b7923f37caa36","Jeep Jamboree: Off Road Adventure",[],"Gremlin Graphics","Virgin Interactive Entertainment",{"NA":1992},false,1992],
["gb-5a943d2eb22fdd","Jelly Boy",[],"Probe Entertainment Limited","Ocean",{"EU":1995},false,1995],
["gb-c5a32bf4ee6031","Jeopardy!",[],"Data Design Interactive","GameTek",{"NA":1991},false,1991],
["gb-3305eca70b33b9","Jeopardy! Platinum Edition",[],"Data Design Interactive","GameTek",{"NA":1996},false,1996],
["gb-f0effb72bb4989","Jeopardy! Sports Edition",[],"Data Design Interactive","GameTek",{"NA":1994},false,1994],
["gb-d5f45cc400290e","Jeopardy! Teen Tournament",[],"Data Design Interactive","GameTek",{"NA":1996},false,1996],
["gb-4a8dc469c754ad","The Jetsons: Robot Panic",[],"Act Japan","Taito",{"NA":1992,"EU":1993},false,1992],
["gb-0a96b8f8c08d65","Jikū Senki Mu",[],"Hudson Soft","Hudson Soft",{"JP":1991},false,1991],
["gb-a6b3a16699690d","Jimmy Connors Tennis",["Jimmy Connors no Pro Tennis Tour","Yannick Noah Tennis"],"NMS Software","Misawa JP Ubisoft NA/EU",{"JP":1993,"NA":1998,"EU":1993},false,1993],
["gb-3f87d14ef7109c","Jinsei Game",[],"","Takara",{"JP":1995},false,1995],
["gb-35e2e14d791ce5","Jinsei Game Densetsu",[],"","Takara",{"JP":1991},false,1991],
["gb-6372d8c5388b1a","Joe & Mac",["Joe & Mac: Caveman Ninja"],"MotiveTime","Data East NA Elite Systems EU",{"NA":1993,"EU":1993},false,1993],
["gb-d9ffd13081179f","Jordan vs. Bird: One on One",["Michael Jordan: One on One"],"Imagineering","Electronic Arts NA/EU Electronic Arts Victor JP",{"JP":1993,"NA":1992,"EU":1992},false,1992],
["gb-68053cc47df6e1","Judge Dredd",[],"Probe Entertainment Limited","Acclaim NA/EU Acclaim Japan JP",{"JP":1995,"NA":1995,"EU":1995},false,1995],
["gb-7c4b9be750cc66","The Jungle Book",[],"Eurocom","Virgin Interactive Entertainment",{"NA":1994,"EU":1994},false,1994],
["gb-3f020efed0463b","Jungle no Ōja Tar-chan",[],"Sun L","Bandai",{"JP":1994},false,1994],
["gb-9e8e66c388c7e1","Jungle Strike",[],"Ocean","Malibu Games NA Ocean EU",{"NA":1995,"EU":1995},false,1995],
["gb-515b27ce20c6a2","Jungle Wars",[],"Atelier Double","Pony Canyon",{"JP":1991},false,1991],
["gb-5985ba76a23e8e","Jurassic Park",[],"Ocean","Ocean",{"NA":1993,"EU":1993},false,1993],
["gb-81dbbbf672fd48","Jurassic Park Part 2: The Chaos Continues",[],"Ocean","Ocean",{"NA":1994,"EU":1995},false,1994],
["gb-0b4199ff9aec0d","Kaeru no Tame ni Kane wa Naru",[],"Intelligent Systems","Nintendo",{"JP":1992},false,1992],
["gb-cdc7f8d0429a4a","Kaijū-ō Godzilla",[],"","Bandai",{"JP":1993},false,1993],
["gb-ffb413c9fe91b8","Kaisen Game: Navy Blue 90",[],"Use Corporation","Use Corporation",{"JP":1990},false,1990],
["gb-354373f49e28c7","Kamen Rider SD: Hashire! Mighty Riders",[],"","Yutaka",{"JP":1993},false,1993],
["gb-af162607d6fcbf","Kandume Monsters",[],"","I'Max",{"JP":1998},false,1998],
["gb-3bd9fdc2d14ffe","Karakuri Kengō Den Musashi Lord",[],"TOSE","Yutaka",{"JP":1991},false,1991],
["gb-416de9ee61a6a9","Karamuchō no Daijiken",[],"Freeqsoft","Starfish",{"JP":1997},false,1997],
["gb-07706a0253d780","Kaseki Sōsei Reborn",[],"Freeqsoft","Starfish",{"JP":1998},false,1998],
["gb-b3e6c186b6de3f","Kachiuma Yosō Keiba Kizoku",[],"","King Records",{"JP":1993},false,1993],
["gb-dcdd6c37a9e06c","Kachiuma Yosō Keiba Kizoku EX '94",[],"","King Records",{"JP":1994},false,1994],
["gb-c82b54bfef30de","Kachiuma Yosō Keiba Kizoku EX '95",[],"","King Records",{"JP":1995},false,1995],
["gb-45d117be6df756","Kattobi Road",[],"Now Production","Namco",{"JP":1993},false,1993],
["gb-423b530935209b","Keitai Keiba Eight Special",[],"","Imagineer",{"JP":1994},false,1994],
["gb-a8d7e25c61679a","Ken Griffey, Jr. Presents Major League Baseball",[],"Software Creations","Nintendo",{"NA":1997,"EU":1997},false,1997],
["gb-01f61780ee1c59","Kenyū Densetsu Yaiba",[],"","Banpresto",{"JP":1994},false,1994],
["gb-4b4646da93869d","Kibihara Hinshutsu Eibunpō: Gohō Mondai 1000",[],"Sun-Tec","Imagineer",{"JP":1998},false,1998],
["gb-f96f6734dc4c57","Kid Dracula",["Akumajō Special: Boku Dracula-kun"],"Konami","Konami",{"JP":1993,"NA":1993,"EU":1993},false,1993],
["gb-3455fb43dd5154","Kid Icarus: Of Myths and Monsters",[],"Nintendo R&D1 TOSE","Nintendo",{"NA":1991,"EU":1992},false,1991],
["gb-22242b2319f4bd","Kikō Keisatsu Metal Jack",[],"KID","Takara",{"JP":1992},false,1992],
["gb-5eb42d8b7a376f","Killer Instinct",[],"Rare","Nintendo",{"NA":1995,"EU":1995},false,1995],
["gb-ca25a55efbb1ff","The King of Fighters '95",["Nettō The King of Fighters '95"],"Gaibran","Takara JP Nintendo NA Laguna EU",{"JP":1996,"NA":1997,"EU":1996},false,1996],
["gb-f85698cd4fda3a","The King of Fighters: Heat of Battle",["Nettō The King of Fighters '96"],"Gaibran","Takara JP Laguna EU",{"JP":1997,"EU":1998},false,1997],
["gb-0aa060ca410361","Kingdom Crusade",["The Legend of Prince Valiant"],"Sculptured Software","Ocean EU Electro Brain NA",{"NA":1992,"EU":1992},false,1992],
["gb-1ed39ac2acf999","Kingyo Chūihō! 2 Gyopichan o Sagase!",[],"KID","B-AI",{"JP":1992},false,1992],
["gb-53ee26da9716b7","Kingyo Chūihō! Wapiko no Waku Waku Stamp Rally!",[],"Tom Create","Yutaka",{"JP":1991},false,1991],
["gb-a501c4d7145aec","Kininkō Maroku Oni",[],"Winkysoft","Banpresto",{"JP":1990},false,1990],
["gb-c8e331c4bd4b3d","Kinnikuman: The Dream Match",[],"","Yutaka",{"JP":1992},false,1992],
["gb-3cf700dc026c44","Kirby's Block Ball",[],"TOSE Nintendo R&D1","Nintendo",{"JP":1995,"NA":1996,"EU":1996},false,1995],
["gb-cca4bd27076cc4","Kirby's Dream Land",[],"HAL Laboratory","Nintendo",{"JP":1992,"NA":1992,"EU":1992},false,1992],
["gb-6540a1636a01db","Kirby's Dream Land 2",[],"HAL Laboratory","Nintendo",{"JP":1995,"NA":1995,"EU":1995},false,1995],
["gb-14ba199bc3640c","Kirby's Pinball Land",[],"HAL Laboratory","Nintendo",{"JP":1993,"NA":1993,"EU":1994},false,1993],
["gb-f1c0ede0aaadf3","Kirby's Star Stacker",[],"HAL Laboratory","Nintendo",{"JP":1997,"NA":1997,"EU":1997},false,1997],
["gb-f15d87037b727c","Kitchen Panic",[],"Bits Laboratory","Coconuts Japan",{"JP":1991},false,1991],
["gb-1049e1fd6409ff","Kiteretsu Daihyakka: Bōken Ōedo Juraki",[],"","Video System",{"JP":1994},false,1994],
["gb-7d9140c4c0d660","Kizuchida Quiz da Gen-San Da!",[],"Tamtex","Irem",{"JP":1992},false,1992],
["gb-5235c55d1c7b81","Klax",[],"Hudson Soft","Hudson Soft",{"JP":1990},false,1990],
["gb-cb1eac415b743e","Klax",[],"Eastridge Technology","Mindscape",{"NA":1991},false,1991],
["gb-04db26168dafa9","Knight Quest",[],"Lenar","Taito",{"JP":1991,"NA":1992},false,1991],
["gb-2225c06089ae3b","Koi Wa Kakehiki",[],"Graphic Research","Pony Canyon",{"JP":1991},false,1991],
["gb-ae86821962ac73","Konami GB Collection Vol.1",[],"TOSE","Konami",{"JP":1997},false,1997],
["gb-239493a84364c0","Konami GB Collection Vol.2",[],"TOSE","Konami",{"JP":1997},false,1997],
["gb-53a96466c86e3c","Konami GB Collection Vol.3",[],"TOSE","Konami",{"JP":1998},false,1998],
["gb-3f15055eb3dba7","Konami GB Collection Vol.4",[],"TOSE","Konami",{"JP":1998},false,1998],
["gb-919953f97c490b","Konchū Hakase",[],"Ocarina System","J-Wing",{"JP":1998},false,1998],
["gb-7383964798e64f","Koro Dice",[],"A-Wave","King Records",{"JP":1990},false,1990],
["gb-de6c3376f29b53","Kōkiatsu Boy",[],"KCE Shinjuku","Konami",{"JP":1998},false,1998],
["gb-d3d0bc663d3ad6","Kōkō Nyūshideru Jun: Chugaku Eijukugo 350",[],"C-Lab","Imagineer",{"JP":1997},false,1997],
["gb-ed8671a5dd3fc1","Kōkō Nyūshideru Jun: Chugaku Eitango 1700",[],"C-Lab","Imagineer",{"JP":1997},false,1997],
["gb-0b0550b8a35c5e","Kōkō Nyūshideru Jun: Kanji Mondai no Seifuku",[],"C-Lab","Imagineer",{"JP":1997},false,1997],
["gb-96ea9a1c7c6aba","Kōkō Nyūshideru Jun: Rekishi Nendai Anki Point 240",[],"C-Lab","Imagineer",{"JP":1997},false,1997],
["gb-c2a57a4c75ee89","Kōkō Nyūshideru Jun: Rika Anki Point 250",[],"C-Lab","Imagineer",{"JP":1997},false,1997],
["gb-a9b972d4651dd8","Krusty's Fun House",["Krusty World"],"Audiogenic","Acclaim NA/EU Acclaim Japan JP",{"JP":1994,"NA":1993,"EU":1994},false,1993],
["gb-39df661c753612","Kuma no Pūtarō: Takara Sagashi da Ooiri Game Battle!",[],"Eleca","Takara",{"JP":1996},false,1996],
["gb-87333b207188f7","Kung-Fu Master",["Spartan X"],"Irem","Irem JP/NA Nintendo EU",{"JP":1990,"NA":1991,"EU":1991},false,1990],
["gb-011653bbc145d9","Kūsō Kagaku Sekai Gulliver Boy: Kūsō Kagaku Puzzle – Puritto Pon",[],"","Bandai",{"JP":1995},false,1995],
["gb-3efa196db6eb1b","Kwirk",["Puzzle Boy"],"Atlus","Atlus JP Acclaim NA Nintendo EU",{"JP":1989,"NA":1990,"EU":1990},false,1989],
["gb-6e7a14055e60ca","Lamborghini American Challenge",[],"Titus Software","Titus Software",{"NA":1994,"EU":1993},false,1993],
["gb-579ac86302dd3a","Last Action Hero",[],"Bits Studios","Sony Imagesoft",{"NA":1993,"EU":1993},false,1993],
["gb-8286527d1a1729","The Lawnmower Man",["Virtual Wars"],"The Sales Curve","The Sales Curve EU Coconuts Japan JP",{"JP":1994,"EU":1993},false,1993],
["gb-5f4a60a4d92806","Lazlos' Leap",["Solitaire"],"Hect","Hect JP DTMC NA",{"JP":1992,"NA":1992},false,1992],
["gb-f279ce07e161c3","Legend: Ashita e no Tsubasa",[],"","Quest",{"JP":1991},false,1991],
["gb-bb131c297d40db","Legend of the River King",["Kawa no Nushi Tsuri 3"],"TOSE","Victor Interactive Software JP Natsume Inc. NA",{"JP":1997,"NA":1998},false,1997],
["gb-33ccbe91918731","The Legend of Zelda: Link's Awakening",[],"Nintendo EAD","Nintendo",{"JP":1993,"NA":1993,"EU":1993},false,1993],
["gb-5281fb94a66690","Lemmings",[],"Ocean","Imagineer JP Ocean NA/EU",{"JP":1993,"NA":1994,"EU":1993},false,1993],
["gb-10f14c5d15f893","Lemmings 2: The Tribes",[],"DMA Design","Psygnosis",{"EU":1994},false,1994],
["gb-3e76b4a39f7b4f","Lethal Weapon",[],"Eurocom","Ocean",{"NA":1993,"EU":1993},false,1993],
["gb-bb75d9279a9d87","Lingo",[],"PCSL Software","Altron",{"EU":1994},false,1994],
["gb-ff28050b7619df","The Lion King",[],"Dark Technologies","Virgin Interactive Entertainment",{"NA":1995,"EU":1995},false,1995],
["gb-5a02208e02c25e","Little Master 2: Raikō no Kishi",[],"Zener Works","Tokuma Shoten",{"JP":1992},false,1992],
["gb-6c1450a19bbf0e","Little Master: Likebahn no Densetsu",[],"Zener Works","Tokuma Shoten",{"JP":1991},false,1991],
["gb-3f2f02a8fee865","The Little Mermaid",[],"Great","Capcom",{"NA":1993,"EU":1994},false,1993],
["gb-e954f667c1f05a","Lock 'n' Chase",[],"Data East","Data East",{"JP":1990,"NA":1990,"EU":1996},false,1990],
["gb-33608d37a0ca37","Looney Tunes",["Looney Tunes: Bugs Bunny to Yukai na Nakama Tachi"],"Sunsoft","Sunsoft",{"JP":1992,"NA":1992,"EU":1992},false,1992],
["gb-828562325fa2b1","Loopz",[],"Argonaut Games","Mindscape",{"JP":1991,"NA":1991,"EU":1992},false,1991],
["gb-eaa1d77f1aabc9","The Lost World: Jurassic Park",["Le Monde Perdu: Jurassic Park"],"Torus Games","THQ",{"NA":1997,"EU":1997},false,1997],
["gb-0201fe3498672e","Lucky Luke",[],"Bit Managers","Infogrames",{"EU":1997},false,1997],
["gb-65d2a4e6680fb9","Lucle",[],"Vic Tokai","Vic Tokai JP Nintendo EU",{"JP":1994,"EU":1994},false,1994],
["gb-15b386c089444b","Lunar Lander",[],"","Pack-In-Video",{"JP":1990},false,1990],
["gb-fdc17711f2494a","Mach Go Go Go",[],"TOSE","Tomy",{"JP":1997},false,1997],
["gb-25921b9c17c885","Madden '95",[],"Halestorm","Malibu Games",{"NA":1994,"EU":1994},false,1994],
["gb-c31f90876489ab","Madden '96",[],"Halestorm","Black Pearl Software",{"NA":1995,"EU":1995},false,1995],
["gb-f3c509849d6415","Madden '97",[],"Tiertex Design Studios","Black Pearl Software",{"NA":1996},false,1996],
["gb-db13bf507b5a1f","Magical Taruruto-kun",[],"TOSE","Bandai",{"JP":1991},false,1991],
["gb-9e09552decf8ba","Magical Taruruto-kun 2: Rivar Zone Panic!!",[],"Tom Create","Bandai",{"JP":1992},false,1992],
["gb-4bf888d6dff474","Magnetic Soccer",[],"Nintendo","Nintendo",{"EU":1992},false,1992],
["gb-e33b3bcf17c159","Mahō Kishi Rayearth",[],"Pandora Box","Tomy",{"JP":1995},false,1995],
["gb-d52c09d8bf7864","Mahō Kishi Rayearth 2nd: The Missing Colors",[],"Pandora Box","Tomy",{"JP":1995},false,1995],
["gb-f6195936805c7a","Mahōjin GuruGuru: Yūsha to Kukuri no Daibōken",[],"KID","Takara",{"JP":1995},false,1995],
["gb-fedc63e566c84b","Makai-Mura Gaiden: The Demon Darkness",[],"Sun L","Capcom",{"JP":1993},false,1993],
["gb-65639b84d49175","Malibu Beach Volleyball",["Seaside Volley"],"TOSE","Tonkin House JP Activision NA",{"JP":1989,"NA":1990},false,1989],
["gb-e3cd55b9e6cb83","Marble Madness",[],"Eastridge Technology","Mindscape",{"NA":1991,"EU":1992},false,1991],
["gb-2a8725120aebcc","Marchen Club",[],"","Naxat Soft",{"JP":1992},false,1992],
["gb-8c5185ddd2e607","Mario's Picross",[],"Jupiter Ape","Nintendo",{"JP":1995,"NA":1995,"EU":1995},false,1995],
["gb-233f4556878aaa","Marmalade Boy",[],"Tom Create","Bandai",{"JP":1995},false,1995],
["gb-2cd86485d9d4e7","Maru's Mission",["Oira Jajamaru! Sekai Daiboken"],"TOSE","Jaleco",{"JP":1990,"NA":1991},false,1990],
["gb-1a50c85642ef25","Masakari Densetsu: Kintarō Action-Hen",[],"TOSE","Tonkin House",{"JP":1992},false,1992],
["gb-f7aa6fe7e5b16c","Masakari Densetsu: Kintaro RPG-Hen",[],"Tomcat System","Tonkin House",{"JP":1994},false,1994],
["gb-fa075cf240bc4f","Master Karateka",[],"TOSE","Bandai Shinsei",{"JP":1989},false,1989],
["gb-862a35e0b0d145","Matthias Sammer Soccer",["J-League Big Wave Soccer"],"Jupiter Corporation","Tomy JP Laguna EU",{"JP":1995,"EU":1997},false,1995],
["gb-7df64798db744a","Maui Mallard in Cold Shadow",[],"Bonsai Entertainment","Sunsoft",{"NA":1998},false,1998],
["gb-46d88f548d7bbf","Die Maus",[],"Bit Managers","Infogrames",{"EU":1997},false,1997],
["gb-a1a5936d3b0f8a","Max",["Rubble Saver II"],"A-Wave","King Records JP Infogrames EU",{"JP":1992,"EU":1992},false,1992],
["gb-096a4979990c1c","Medarot: Kabuto Version",[],"Natsume Co., Ltd.","Imagineer",{"JP":1997},false,1997],
["gb-7cb448d01619dd","Medarot: Kuwagata Version",[],"Natsume Co., Ltd.","Imagineer",{"JP":1997},false,1997],
["gb-520e4cea0c7b4b","Medarot Parts Collection",[],"Natsume Co., Ltd.","Imagineer",{"JP":1998},false,1998],
["gb-c766f8c3351ac6","Medarot Parts Collection 2",[],"Natsume Co., Ltd.","Imagineer",{"JP":1998},false,1998],
["gb-6b7342c38966d0","Mega Man II",[],"Thinking Rabbit","Capcom JP/NA Nintendo EU",{"JP":1991,"NA":1992,"EU":1992},false,1991],
["gb-cbfc47d169b656","Mega Man III",[],"Minakuchi Engineering","Capcom JP/NA Nintendo EU",{"JP":1992,"NA":1992,"EU":1993},false,1992],
["gb-f5e9e162f06a1c","Mega Man IV",[],"Minakuchi Engineering","Capcom",{"JP":1993,"NA":1993,"EU":1996},false,1993],
["gb-52a011452e7f08","Mega Man V",[],"Minakuchi Engineering","Capcom",{"JP":1994,"NA":1994,"EU":1996},false,1994],
["gb-95053fce80f9f7","Mega Man: Dr. Wily's Revenge",[],"Minakuchi Engineering","Capcom JP/NA Nintendo EU",{"JP":1991,"NA":1991,"EU":1992},false,1991],
["gb-c602355cf91523","Megalit",[],"ASCII Corporation","Asmik Ace Entertainment JP Takara NA/EU",{"JP":1991,"NA":1992,"EU":1993},false,1991],
["gb-cd2a5a3a9c6300","Megami Tensei Gaiden: Last Bible",[],"Multimedia Intelligence Transfer","Atlus",{"JP":1992},false,1992],
["gb-3d75ff337cbf7a","Megami Tensei Gaiden: Last Bible II",[],"Multimedia Intelligence Transfer","Atlus",{"JP":1993},false,1993],
["gb-42e49e406c473b","Meitantei Conan: Chika Yūenchi Satsujin Jiken",[],"Act Japan","Bandai",{"JP":1996},false,1996],
["gb-3ea3f1472187fa","Meitantei Conan: Giwaku no Gōka Ressha",[],"","Bandai",{"JP":1998},false,1998],
["gb-3df3171862e0ed","Mercenary Force",["Tenjin Kaisen"],"Lenar","Meldac JP/NA Nintendo EU",{"JP":1990,"NA":1990,"EU":1991},false,1990],
["gb-543773877dee8d","Metal Masters",[],"Bit Managers","Electro Brain",{"NA":1993},false,1993],
["gb-c2f28473162e37","Metroid II: Return of Samus",[],"Nintendo R&D1","Nintendo",{"JP":1992,"NA":1991,"EU":1992},false,1991],
["gb-ecafa618a41f0c","Mickey Mouse: Magic Wands!",["Mickey Mouse V: Mahō no Stick"],"Kotobuki Systems","Kemco JP Nintendo NA/EU",{"JP":1993,"NA":1998,"EU":1995},false,1993],
["gb-a0527fde132f88","Mickey's Dangerous Chase",["Mickey's Chase"],"Now Production","Capcom NA/EU Kemco JP",{"JP":1992,"NA":1991,"EU":1992},false,1991],
["gb-9edbb498751d42","Mickey's Ultimate Challenge",[],"Designer Software","Hi Tech Expressions",{"NA":1994,"EU":1994},false,1994],
["gb-cabd81df9382df","Micro Machines",[],"Mindscape","Ocean",{"NA":1995,"EU":1995},false,1995],
["gb-1dad1ed32474d7","Micro Machines 2: Turbo Tournament",[],"Codemasters","Ocean",{"EU":1995},false,1995],
["gb-8f43a0f3b69b09","Midori no Makibaō",[],"TOSE","Tomy",{"JP":1996,"EU":1995},false,1995],
["gb-d3c2591bc41d26","Mighty Morphin Power Rangers",[],"Tom Create","Bandai",{"NA":1994,"EU":1994},false,1994],
["gb-5c1abc263798e7","Mighty Morphin Power Rangers: The Movie",[],"Tom Create","Bandai",{"NA":1995,"EU":1995},false,1995],
["gb-55db770a5d9d75","Mikeneko Homuzu no Kishido",[],"","ASK Kodansha",{"JP":1991},false,1991],
["gb-17233801fef95e","Milon's Secret Castle",["Milon no Meikyū Kumikyoku"],"Make Software","Hudson Soft",{"JP":1993,"NA":1993,"EU":1995},false,1993],
["gb-d8f095a3ba6422","Miner 2049er",[],"Eastridge Technology","Mindscape",{"NA":1992},false,1992],
["gb-313f17ff0013ca","Minesweeper",[],"Arc System Works","Pack-In-Video",{"JP":1991},false,1991],
["gb-a051e617924dfb","Mini 4 Boy",[],"","J-Wing",{"JP":1996},false,1996],
["gb-e0b4a7ad8fbf7d","Mini 4 Boy II",[],"","J-Wing",{"JP":1997},false,1997],
["gb-2e78a1f589ec4e","Mini-Putt",[],"","A-Wave",{"JP":1991},false,1991],
["gb-cffeb36a857821","Mini-Yonku GB: Let's & Go!!",[],"Jupiter Corporation","ASCII Corporation",{"JP":1997},false,1997],
["gb-a11d415b1534a0","Mini-Yonku GB: Let's & Go!! All-Star Battle MAX",[],"Jupiter Corporation","ASCII Corporation",{"JP":1998},false,1998],
["gb-d76fb0f1e30558","Miracle Adventure of Esparks",[],"Sun L","Tomy",{"JP":1992},false,1992],
["gb-288292e7fec6db","Missile Command",[],"The Code Monkeys","Accolade",{"NA":1992,"EU":1992},false,1992],
["gb-095c252839a1a5","Mogu Mogu Gombo: Harukanaru Chō Ryōri Densetsu",[],"","Bandai",{"JP":1995},false,1995],
["gb-6992f141b7e8be","Mogura de Pon!",[],"","Athena",{"JP":1994},false,1994],
["gb-42f996af3e50ff","Mole Mania",[],"Pax Softnica Nintendo EAD","Nintendo",{"JP":1996,"NA":1997,"EU":1997},false,1996],
["gb-60222b47458018","Momotaro Collection",[],"A.I","Hudson Soft",{"JP":1996},false,1996],
["gb-c8f2eb3574f790","Momotaro Collection 2",[],"A.I","Hudson Soft",{"JP":1996},false,1996],
["gb-8956ba45f3efb0","Momotaro Dengeki: Momotaro Thunderbolt",[],"Now Production","Hudson Soft",{"JP":1993},false,1993],
["gb-46c5ea3c4ce8ea","Momotaro Dengeki 2: Momotaro Thunderbolt",[],"Now Production","Hudson Soft",{"JP":1994},false,1994],
["gb-6fe43541fc2947","Momotaro Densetsu Gaiden",[],"Hudson Soft","Hudson Soft",{"JP":1991},false,1991],
["gb-6b7ecb227597ab","Momotarō Dentetsu Jr.: Zenkoku Ramen Meguri no Maki",[],"Make Software","Hudson Soft",{"JP":1998},false,1998],
["gb-cfe9a9908cc849","Money Idol Exchanger",[],"Face","Athena",{"JP":1997},false,1997],
["gb-96cf014b5aea03","Monopoly",[],"Sculptured Software","Tomy JP Parker Brothers NA Konami EU",{"JP":1991,"NA":1991,"EU":1998},false,1991],
["gb-0f4d44b3ab8574","Monster * Race",[],"","Koei",{"JP":1998},false,1998],
["gb-c246e8b68a15f3","Monster * Race Okawari",[],"","Koei",{"JP":1998},false,1998],
["gb-4cfb06d84e86cb","Monster Maker",[],"","SOFEL",{"JP":1990},false,1990],
["gb-ebe47efbaed2f0","Monster Maker 2: Uru no Hiten",[],"","SOFEL",{"JP":1993},false,1993],
["gb-968c18bc99dc86","Monster Maker: Barcode Saga",[],"Jorudan","Namco",{"JP":1993},false,1993],
["gb-1a8706ef4d19ed","Monster Max",[],"Rare","Titus Software",{"EU":1994},false,1994],
["gb-515e39ca1f1d0e","Monster Truck",[],"Another","Varie",{"JP":1990},false,1990],
["gb-90f413ee41bf54","Monster Truck Wars",[],"Gremlin Graphics","Acclaim",{"NA":1994,"EU":1994},false,1994],
["gb-bf0ce869b3a5d3","Montezuma's Return",[],"Utopia Technologies","Take-Two Interactive",{"EU":1998},false,1998],
["gb-18402ddf582d91","Mortal Kombat",["Mortal Kombat: Shinken Kōrin Densetsu"],"Probe Entertainment Limited","Acclaim NA/EU Acclaim Japan JP",{"JP":1993,"NA":1993,"EU":1993},false,1993],
["gb-a567004286c503","Mortal Kombat 3",[],"Software Creations","Williams",{"NA":1995,"EU":1995},false,1995],
["gb-09c7125e7e8ce7","Mortal Kombat II",["Mortal Kombat II: Kyūkyoku Shinken"],"Probe Entertainment Limited","Acclaim NA/EU Acclaim Japan JP",{"JP":1994,"NA":1994,"EU":1994},false,1994],
["gb-3d4f1a3645f68f","Motocross Maniacs",[],"Konami","Konami JP/EU Ultra Games NA",{"JP":1989,"NA":1990,"EU":1991},false,1989],
["gb-8bc56ace35cb7f","Mouse Trap Hotel",[],"Imagineering","Electro Brain",{"NA":1992},false,1992],
["gb-f76f5f483c2e84","Mr. Chin's Gourmet Paradise",[],"Romstar","Romstar",{"NA":1990},false,1990],
["gb-7e117ae5f30381","Mr. Do!",[],"Ocean","Ocean",{"NA":1992,"EU":1992},false,1992],
["gb-f0360e7697718c","Mr. Go no Baken Tekichū Sube",[],"","Taito",{"JP":1994},false,1994],
["gb-dc5a785658d87b","Mr. Nutz",[],"Ocean","Ocean",{"EU":1995},false,1995],
["gb-dfc158c7a31b82","Ms. Pac-Man",[],"Namco","Namco",{"NA":1993,"EU":1994},false,1993],
["gb-7f7f9a0a7c3834","Muhammad Ali Heavyweight Boxing",[],"Gremlin Graphics","Virgin Interactive Entertainment",{"NA":1993,"EU":1993},false,1993],
["gb-cbaa9fe121b768","Mulan",[],"Tiertex Design Studios","THQ",{"NA":1998,"EU":1998},false,1998],
["gb-90bb4ecbf7cb06","Mysterium",[],"Maxis","Asmik Corporation of America NA VAP JP",{"JP":1993,"NA":1991},false,1991],
["gb-a6b7d95e2c5b5f","Mystical Ninja Starring Goemon",[],"Konami Computer Entertainment Nagoya","Konami",{"JP":1997,"NA":1998,"EU":1998},false,1997],
["gb-3884be840ba87e","Nada Asatarō & Kojima Takeo no Jissen Mahjong Kyōshitsu",[],"","Gaps",{"JP":1998},false,1998],
["gb-8de1d5ce0e8e50","Nada Asatarō no Powerful Mahjong: Tsugi no Itte 100 Dai",[],"Affect","Yojigen",{"JP":1994},false,1994],
["gb-3596ccbfcbf5bb","Nail 'n' Scale",["Dragon Tail"],"Bit2","I'Max JP Data East NA/EU",{"JP":1990,"NA":1992,"EU":1992},false,1990],
["gb-5bc2ca02bac83c","Namco Classic",[],"TOSE","Namco",{"JP":1991},false,1991],
["gb-0032e4092b4cd3","Namco Gallery Vol. 1",[],"TOSE","Namco",{"JP":1996},false,1996],
["gb-e2d11018c2c93c","Namco Gallery Vol. 2",[],"TOSE","Namco",{"JP":1996},false,1996],
["gb-e391357447f86b","Namco Gallery Vol. 3",[],"TOSE","Namco",{"JP":1997},false,1997],
["gb-d111a002bc0f4b","Nangoku Shōnen Papuwa-kun: Ganmadan no Yabō",[],"Daft","Enix",{"JP":1994},false,1994],
["gb-e5305ae32f2866","Nanonote",[],"","Konami",{"JP":1992},false,1992],
["gb-912edcd2d21e0b","Navy Blue 98",[],"Use Corporation","Shōei System",{"JP":1998},false,1998],
["gb-eca77384059436","Navy SEALs",[],"Ocean","Ocean",{"NA":1991,"EU":1991},false,1991],
["gb-2489b54a949275","NBA All-Star Challenge",[],"Beam Software","LJN",{"NA":1991,"EU":1991},false,1991],
["gb-11891507bca962","NBA All-Star Challenge 2",[],"Beam Software","LJN NA/EU Acclaim Japan JP",{"JP":1993,"NA":1992,"EU":1993},false,1992],
["gb-e2659de6e3af03","NBA Jam",[],"Beam Software","Acclaim",{"NA":1994,"EU":1994},false,1994],
["gb-275ae64bfa6f2b","NBA Jam: Tournament Edition",[],"Torus Games","Acclaim NA/EU Acclaim Japan JP",{"JP":1995,"NA":1995,"EU":1995},false,1995],
["gb-150efdd819ae48","NBA Live 96",[],"Tiertex Design Studios","Black Pearl Software",{"NA":1996,"EU":1996},false,1996],
["gb-b14910351ca3c9","Nectaris GB",[],"Tam Tam","Hudson Soft",{"JP":1998},false,1998],
["gb-2dacd14e5f163b","Nekketsu Kōkō Dodgeball Bu: Kyōteki! Dodge Soldier no Maki",[],"Million Corp.","Technōs Japan",{"JP":1991},false,1991],
["gb-f2bf7ee8b04d2f","Nekketsu! Beach Volley dayo Kunio-Kun",[],"Million Corp.","Technōs Japan",{"JP":1994},false,1994],
["gb-eae243bfc26b5c","Nekojara Monogatari",[],"","Kemco",{"JP":1990},false,1990],
["gb-0e00169ad80955","Nemesis",[],"Konami","Konami JP/EU Ultra Games NA",{"JP":1990,"NA":1990,"EU":1992},false,1990],
["gb-99f6ed7d0ae795","Nettō Garō Densetsu 2: Aratanaru Tatakai",[],"Sun L","Takara",{"JP":1994},false,1994],
["gb-32430a8036e01a","Nettō Real Bout Garō Densetsu Special",[],"Gaibrain","Takara",{"JP":1998},false,1998],
["gb-c636a2066dfb8d","Nettō Samurai Spirits: Zankuro Musōken",[],"Betop","Takara",{"JP":1996},false,1996],
["gb-66681ec9f78aca","The New Chessmaster",[],"Park Place Productions","Hi Tech Expressions NA Altron JP",{"JP":1998,"NA":1993},false,1993],
["gb-0eefe8ff443cfc","NFL Football",[],"Konami","Konami",{"NA":1990},false,1990],
["gb-04b7f6e1d62180","NFL Quarterback Club",[],"Beam Software","LJN",{"NA":1993,"EU":1994},false,1993],
["gb-94f3905dd567e4","NFL Quarterback Club 96",[],"Condor","Acclaim",{"NA":1995,"EU":1995},false,1995],
["gb-6e1d36107d501a","NFL Quarterback Club II",["NFL Quarterback Club '95"],"Condor","LJN NA/EU Acclaim Japan JP",{"JP":1995,"NA":1995,"EU":1995},false,1995],
["gb-aa323ae9f711fb","NHL 96",[],"Probe Entertainment Limited","Black Pearl Software",{"NA":1996,"EU":1996},false,1996],
["gb-5f01903d24a6d6","NHL Hockey 95",[],"Malibu Games","Malibu Games",{"NA":1995,"EU":1995},false,1995],
["gb-50772abe52f000","Nichibutsu Mahjong: Yoshimoto Gekijō",[],"Nichibutsu","Nichibutsu",{"JP":1994},false,1994],
["gb-7eda33b9af3818","Nigel Mansell's World Championship Racing",[],"Gremlin Graphics","Nintendo EU GameTek NA",{"NA":1993,"EU":1993},false,1993],
["gb-b10f8658ae93c7","Nihonshi Target 201",[],"C-Lab","Imagineer",{"JP":1996},false,1996],
["gb-5cce493198c8dc","Nikkan Berutomo Club",[],"","I'Max",{"JP":1998},false,1998],
["gb-0c8d9d5e38bddc","Ninja Boy",["Super Chinese Land"],"Culture Brain","Culture Brain",{"JP":1990,"NA":1990,"EU":1992},false,1990],
["gb-c793d63e969006","Ninja Boy 2",["Super Chinese Land 2"],"Culture Brain","Culture Brain",{"JP":1991,"NA":1993,"EU":1993},false,1991],
["gb-e427f71c0f4f46","Ninja Gaiden Shadow",["Ninja Ryūkenden GB: Matenrō Kessen","Shadow Warriors: Ninja Gaiden"],"Natsume Co., Ltd.","Tecmo",{"JP":1991,"NA":1991,"EU":1992},false,1991],
["gb-796117aa16c1d9","Ninja Taro",["Sengoku Ninja-Kun"],"NMK","UPL JP American Sammy NA",{"JP":1991,"NA":1992},false,1991],
["gb-eea2752f8b7822","Ninku",[],"TOSE","Tomy",{"JP":1995},false,1995],
["gb-11c3c88480884b","Ninku Dai-2-Tama: Ninku Sensōhen",[],"TOSE","Tomy",{"JP":1995},false,1995],
["gb-9ad28d7cce27f6","Nintama Rantarō GB",[],"","Culture Brain",{"JP":1995},false,1995],
["gb-52f5d842c53729","Nintama Rantarō GB: Eawase Challenge Puzzle",[],"","Culture Brain",{"JP":1998},false,1998],
["gb-cac47f4e2361f7","Nintendo World Cup",["Nekketsu Koko Soccer Bu: World Cup Hen"],"Technōs Japan","Technōs Japan JP Nintendo NA/EU",{"JP":1991,"NA":1991,"EU":1991},false,1991],
["gb-482b0b65e5f00d","Nippon Daihyō Team: Eikō no Eleven",[],"Jupiter Corporation","Tomy",{"JP":1998},false,1998],
["gb-037a193b2605e6","Nobunaga's Ambition",["Nobunaga no Yabō Game Boy Ban"],"Koei","Koei",{"JP":1990,"NA":1991},false,1990],
["gb-13acdb5e72072f","Nontan to Issho: Kuru Kuru Puzzle",[],"Game Freak","Victor Interactive Software",{"JP":1994},false,1994],
["gb-00d736c2a8e950","Noobow",[],"Irem","Irem",{"JP":1992},false,1992],
["gb-8c7d522d8c9ae9","Oddworld Adventures",[],"Saffire","GT Interactive",{"NA":1998,"EU":1998},false,1998],
["gb-047e5cc652a08c","Olympic Summer Games: Atlanta 1996",[],"Tiertex Design Studios","Black Pearl Software",{"NA":1996,"EU":1996},false,1996],
["gb-0889e68a07a839","Oni II: Innin Densetsu",[],"Pandora Box","Banpresto",{"JP":1992},false,1992],
["gb-85004425268b07","Oni III: Kuro no Hakaishin",[],"Pandora Box","Banpresto",{"JP":1993},false,1993],
["gb-2d86ffd7380f40","Oni IV: Kishin no Ketsuzoku",[],"Pandora Box","Banpresto",{"JP":1994},false,1994],
["gb-f504bb7a1037ba","Oni V: Innin no Tsugumono",[],"Pandora Box","Banpresto",{"JP":1995},false,1995],
["gb-2e89d073ad7d4d","Onigashima Pachinko-Ten",[],"Marionette","Coconuts Japan",{"JP":1991},false,1991],
["gb-4dfc07612cee8a","Operation C",["Contra","Probotector"],"Konami","Konami JP Ultra Games NA Palcom Software EU",{"JP":1991,"NA":1991,"EU":1992},false,1991],
["gb-f5958436e3f7af","Othello",[],"","Kawada JP Nintendo EU",{"JP":1990,"EU":1991},false,1990],
["gb-bcfb9165b829a7","Othello World",[],"Dice","Tsukuda Original",{"JP":1994},false,1994],
["gb-5cf362e3e2f816","Otogi Banashi Taisen",[],"Sun L","Yojigen",{"JP":1995},false,1995],
["gb-c2fc5e19003e0c","Ottos Ottifanten: Baby Brunos's Nightmare",[],"Bit Managers","Infogrames",{"EU":1998},false,1998],
["gb-708272f6bbb4bc","Out of Gas",[],"Realtime Associates","FCI",{"NA":1992},false,1992],
["gb-e7d347237e1fff","Oyatsu Quiz Mogumogu Q",[],"","Starfish",{"JP":1997},false,1997],
["gb-e238bfba612951","Pac-Attack",["Pac-Panic"],"Now Production","Namco",{"JP":1994,"NA":1994,"EU":1995},false,1994],
["gb-5ff8bc9bed794b","Pac-In-Time",[],"Kalisto Entertainment","Namco JP/NA Nintendo EU",{"JP":1995,"NA":1995,"EU":1995},false,1995],
["gb-f4971ed35989ad","Pac-Man",[],"Namco","Namco",{"JP":1990,"NA":1991,"EU":1992},false,1990],
["gb-bd4a59e75c00db","Pachi-Slot Hisshō Guide GB",[],"","Magifact",{"JP":1995},false,1995],
["gb-a11c661d8e2afe","Pachi-Slot Kids",[],"","Coconuts Japan",{"JP":1993},false,1993],
["gb-79c3c29af94842","Pachi-Slot Kids 2",[],"Aisystem Tokyo","Coconuts Japan",{"JP":1994},false,1994],
["gb-179f5197db6e13","Pachi-Slot Kids 3",[],"Aisystem Tokyo","Coconuts Japan",{"JP":1995},false,1995],
["gb-caf66fa0fa8ba2","Pachi-Slot World Cup '94",[],"","I'MAX",{"JP":1994},false,1994],
["gb-bd4fce5861d876","Pachinko CR Daiku no Gen-San GB",[],"","Telenet Japan",{"JP":1998},false,1998],
["gb-524f4be1a9942a","Pachinko Data Card: Chō Ataru-kun",[],"","Boss Communications",{"JP":1999},false,1999],
["gb-4daf9af792db94","Pachinko Kaguya Hime",[],"Marionette","Coconuts Japan",{"JP":1992},false,1992],
["gb-d83114b3945500","Pachinko Monogatari Gaiden",[],"Atelier Double","KSS",{"JP":1995},false,1995],
["gb-afa43280ea0649","Pachinko Seiyūki",[],"Marionette","Coconuts Japan",{"JP":1991},false,1991],
["gb-61bf843a896336","Pachinko Time",[],"Marionette","Coconuts Japan",{"JP":1989},false,1989],
["gb-31a4b5742beef1","Pachiokun",[],"Soft Machine","Coconuts Japan",{"JP":1993},false,1993],
["gb-8806b153c0cadb","Pachiokun 2",[],"Aisystem Tokyo","Coconuts Japan",{"JP":1994},false,1994],
["gb-9ccc5db1d12828","Pachiokun 3",[],"Aisystem Tokyo","Coconuts Japan",{"JP":1995},false,1995],
["gb-7ce35ea904246d","Pachiokun Puzzle Castle",[],"Marionette","Coconuts Japan",{"JP":1994},false,1994],
["gb-6754b0605ef815","The Pagemaster",[],"Probe Entertainment Limited","Fox Interactive NA Virgin Interactive Entertainment EU",{"NA":1994,"EU":1994},false,1994],
["gb-e6b303916f05d3","Painter Momopie",[],"","Sigma Enterprises",{"JP":1990},false,1990],
["gb-c520c583e623f3","Palamedes",[],"Natsu System","Hot B JP Takara EU",{"JP":1990,"EU":1992},false,1990],
["gb-264f9cd2f1755e","Panel Action Bingo",[],"Locus","FCI",{"NA":1993},false,1993],
["gb-1401b10f77dde2","Panel no Ninja Kesamaru",[],"Epoch & SAS Sakata","Epoch",{"JP":1992},false,1992],
["gb-4c1bb2cbc11a93","Paperboy",[],"Eastridge Technology","Mindscape",{"NA":1990,"EU":1991},false,1990],
["gb-d72e193ca66d25","Paperboy 2",[],"Eastridge Technology","Mindscape",{"NA":1992,"EU":1992},false,1992],
["gb-fa2aed9bf28336","Parasol Henbē",[],"Epoch & SAS Sakata","Epoch",{"JP":1990},false,1990],
["gb-b95d9719750857","Parasol Stars: Rainbow Islands II",[],"Ocean","Ocean",{"EU":1992},false,1992],
["gb-d42f6542bd78c6","Parodius",["Parodius da!"],"Konami","Konami JP Palcom Software EU",{"JP":1991,"EU":1992},false,1991],
["gb-b71a4645274b16","Patlabor: The Mobile Police",[],"","Yutaka",{"JP":1990},false,1990],
["gb-0602305856ad66","Peetan",[],"Inter State","Kaneko",{"JP":1991},false,1991],
["gb-d9403330da2897","Peke to Poko no Daruman Busters",[],"Birthday","Banpresto",{"JP":1991},false,1991],
["gb-4c737dc3920ae0","Penguin Land",[],"Atelier Double","Pony Canyon",{"JP":1990},false,1990],
["gb-0c436af251fc63","Penguin Wars",["Penguin-Kun Wars Vs.","King of the Zoo"],"ASCII Corporation","ASCII Corporation JP Nexoft NA Nintendo EU",{"JP":1990,"NA":1990,"EU":1990},false,1990],
["gb-3a54baed9812e2","Penta Dragon",[],"Japan Art Media","Yanoman",{"JP":1992},false,1992],
["gb-9aa065fa092cae","PGA European Tour",[],"Unexpected Development","Malibu Games",{"NA":1995,"EU":1995},false,1995],
["gb-3bcc75a3b7209a","PGA Tour 96",[],"Unexpected Development","Black Pearl Software",{"NA":1995,"EU":1996},false,1995],
["gb-a9f6d5b3181149","Picross 2",[],"Jupiter Creatures Inc.","Nintendo",{"JP":1996},false,1996],
["gb-de7f74f671686e","Pierre le Chef is... Out to Lunch",[],"Mindscape","Mindscape",{"EU":1993},false,1993],
["gb-0465560550c179","Pinball Dreams",[],"Spidersoft","GameTek",{"NA":1993,"EU":1993},false,1993],
["gb-be9e9fc0041ee7","Pinball Fantasies",[],"Spidersoft","GameTek",{"NA":1995,"EU":1997},false,1995],
["gb-e439dfeb438874","Pinball Mania",[],"Spidersoft","GameTek",{"EU":1995},false,1995],
["gb-59986ad51bb198","Revenge of the 'Gator",["Pinball: Revenge of the 'Gator"],"HAL Laboratory","HAL Laboratory NA/JP Nintendo EU",{"JP":1989,"NA":1990,"EU":1991},false,1989],
["gb-675b5cc4875023","Pingu: Sekai de Ichiban Genki na Penguin",[],"Tom Create","B-AI",{"JP":1993},false,1993],
["gb-89d9ef470325a8","Pinocchio",[],"NMS Software","Black Pearl Software NA Virgin Interactive Entertainment EU",{"NA":1996,"EU":1996},false,1996],
["gb-0df23efa51806d","Pipe Dream",[],"Bullet-Proof Software","Bullet-Proof Software",{"JP":1990,"NA":1990},false,1990],
["gb-18963668296279","Pit-Fighter",[],"Eastridge Technology","THQ",{"NA":1992,"EU":1992},false,1992],
["gb-2f559c92f0633c","Play Action Football",[],"TOSE","Nintendo",{"NA":1990},false,1990],
["gb-27e6f2a5ec23f6","Pocahontas",[],"Black Pearl Software","Black Pearl Software",{"NA":1996,"EU":1996},false,1996],
["gb-6fb3e3cf879bdb","Pocket Bass Fishing",[],"","Bottom Up",{"JP":1998},false,1998],
["gb-917d10b295d380","Pocket Battle",[],"","Sigma Enterprises",{"JP":1992},false,1992],
["gb-24bbf45bd3e40e","Pocket Bomberman",[],"Hudson Soft","Hudson Soft",{"JP":1997,"EU":1998},false,1997],
["gb-c7f4341f0531f4","Pocket Densha",[],"","Coconuts Japan",{"JP":1998},false,1998],
["gb-b3e364e18b8917","Pocket Family GB",[],"Outback","Hudson Soft",{"JP":1998},false,1998],
["gb-a814eb98a7d0d1","Pocket Golf",[],"","Bottom Up",{"JP":1998},false,1998],
["gb-99b54a2341b83e","Pocket Kanjirō",[],"Jupiter Corporation","Shingakusha",{"JP":1998},false,1998],
["gb-0317bfa378b42b","Pocket Kyorochan",[],"Jupiter Corporation","Tomy",{"JP":1998},false,1998],
["gb-aa94b982c5c307","Pocket Love",[],"KID","KID",{"JP":1997},false,1997],
["gb-325944cff6177d","Pocket Love 2",[],"KID","KID",{"JP":1998},false,1998],
["gb-2be861463de163","Pocket Mahjong",[],"","Bottom Up",{"JP":1997},false,1997],
["gb-33e809c57eda64","Pocket Monsters Midori",[],"Game Freak","Nintendo",{"JP":1996},false,1996],
["gb-3717e58a2bdadd","Pocket Puyo Puyo 2",[],"Compile","Compile",{"JP":1996},false,1996],
["gb-936505873ac467","Pocket Shogi",[],"","Bottom Up",{"JP":1998},false,1998],
["gb-480eb289ed739a","Pocket Stadium",[],"","Atlus",{"JP":1990},false,1990],
["gb-9c39846adbb43a","Pokémon Blue Version",[],"Game Freak","Nintendo",{"JP":1996,"NA":1998,"EU":1999},false,1996],
["gb-a999f0f2858d26","Pokémon Red Version",[],"Game Freak","Nintendo",{"JP":1996,"NA":1998,"EU":1999},false,1996],
["gb-4c517e532376dd","Pokémon Yellow Version: Special Pikachu Edition",[],"Game Freak","Nintendo",{"JP":1998,"NA":1999,"EU":2000},false,1998],
["gb-86a9d40bdebfcf","Pokonyan! Yume no Daibōken",[],"","Toho",{"JP":1994},false,1994],
["gb-aba534f3613c6e","Ponta to Hinako no Chindōchū: Yūjō Hen",[],"","Naxat Soft",{"JP":1990},false,1990],
["gb-7667c466d97545","Pop'n TwinBee",["TwinBee Da!!"],"Konami","Konami",{"JP":1990,"EU":1994},false,1990],
["gb-f93ca91e1c3a8a","Popeye",[],"Sigma Enterprises","Sigma Enterprises",{"JP":1990},false,1990],
["gb-88bc54a1b88a3c","Popeye 2",[],"Copya Systems","Sigma Enterprises JP Activision NA/EU",{"JP":1991,"NA":1993,"EU":1993},false,1991],
["gb-ed2e7e7018a51d","Populous",["Populous Gaiden"],"Enigma Variations","Imagineer",{"JP":1993,"EU":1993},false,1993],
["gb-bc588e3592a9ea","Power Mission",[],"Graphic Research","VAP JP NTVIC NA",{"JP":1990,"NA":1991},false,1990],
["gb-d87e04c696dd26","Power Pro GB",[],"KCE Nagoya","Konami",{"JP":1998},false,1998],
["gb-83d4957f0a7445","Power Racer",["Head On"],"Graphic Research","Tecmo",{"JP":1990,"NA":1990,"EU":1991},false,1990],
["gb-ef7a2de3b55607","Prehistorik Man",["P-Man"],"Titus Software","Kemco JP Titus Software",{"JP":1995,"NA":1996,"EU":1996},false,1995],
["gb-4850c139700eff","Pri Pri: Primitive Princess!",[],"","Sunsoft",{"JP":1990},false,1990],
["gb-5ff3aa244464b2","Primal Rage",[],"Probe Entertainment Limited","Time Warner Interactive",{"NA":1995,"EU":1995},false,1995],
["gb-2381f62a7c59a1","Prince of Persia",[],"Broderbund","Virgin Interactive Entertainment NA NCS JP Mindscape EU",{"JP":1992,"NA":1992,"EU":1993},false,1992],
["gb-86b6e5df5472e6","Pro Mahjong Kiwame GB",[],"","Athena",{"JP":1994},false,1994],
["gb-76e01c5642ab80","Prophecy: The Viking Child",[],"Imagitec Design","GameTek",{"NA":1992,"EU":1993},false,1992],
["gb-46185fd72ee434","The Punisher: The Ultimate Payback",[],"Beam Software","Acclaim",{"NA":1991},false,1991],
["gb-efaa9b10b88246","Purikura Pocket 2: Kareshi Kaizō Daisakusen",[],"","Atlus",{"JP":1997},false,1997],
["gb-4c89a1ca58fff2","Purikura Pocket 3: Talent Debut Daisakusen",[],"Avit","Atlus",{"JP":1998},false,1998],
["gb-216652faf383e6","Purikura Pocket: Fukanzen Joshikōsei Manual",[],"","Atlus",{"JP":1997},false,1997],
["gb-69baf9e6fd545b","Puyo Puyo",[],"Winkysoft","Banpresto",{"JP":1994},false,1994],
["gb-b0dfa3d8fba2a6","Puzzle Nintama Rantarō GB",[],"","Culture Brain",{"JP":1996},false,1996],
["gb-d99cdf30da7452","Puzznic",[],"","Taito",{"JP":1990},false,1990],
["gb-0ef1b83a2869b8","Pyramids of Ra",[],"MICROS","Matchbox",{"NA":1993},false,1993],
["gb-d1a1727fdee45b","QBillion",[],"SETA Corporation","SETA Corporation",{"JP":1989,"NA":1990},false,1989],
["gb-c60c33679c2d47","Q*bert for Game Boy",[],"Realtime Associates","Jaleco",{"JP":1992,"NA":1992,"EU":1992},false,1992],
["gb-d33f3e4a4bb02d","Qix",[],"Minakuchi Engineering","Nintendo",{"JP":1990,"NA":1990,"EU":1990},false,1990],
["gb-cf2fd68eb7616c","Quarth",[],"Konami","Ultra Games",{"JP":1990,"NA":1990},false,1990],
["gb-5e6e1a870747e4","Quiz Nihon Mukashi Banashi: Athena no Hatena",[],"Athena","Athena",{"JP":1992},false,1992],
["gb-7f9ec241b7824a","Quiz Sekai wa Show by Shōbai!!",[],"Sun L","Takara",{"JP":1992},false,1992],
["gb-671d56f7316f0c","R-Type",[],"Bits Studios","Irem",{"JP":1991,"NA":1991,"EU":1991},false,1991],
["gb-315b716bec054f","R-Type II",[],"Bits Studios","Irem",{"JP":1992,"EU":1992},false,1992],
["gb-64c4bdcbefa012","Race Drivin'",[],"Argonaut Games","THQ",{"NA":1993,"EU":1993},false,1993],
["gb-62411b37e36615","Racing Damashii",[],"Irem","Irem",{"JP":1991},false,1991],
["gb-5c2da4dff3a514","Radar Mission",[],"Nintendo R&D1 Pax Softnica","Nintendo",{"JP":1990,"NA":1991,"EU":1991},false,1990],
["gb-94f5a637b4959c","Raging Fighter",["Outburst"],"Konami","Konami",{"JP":1993,"NA":1993,"EU":1993},false,1993],
["gb-49d193a1a63775","Rampart",[],"","Jaleco",{"JP":1992,"NA":1993,"EU":1993},false,1992],
["gb-8f3d51af14184b","Ranma ½: Kakugeki Mondō!!",[],"Sun L","Banpresto",{"JP":1993},false,1993],
["gb-3b2c62ef2d22d3","Ranma ½: Kakuren Bodesu Match",[],"","Banpresto",{"JP":1990},false,1990],
["gb-bb33d0119a6fa9","Ranma ½: Netsuretsu Kakutōhen",[],"","Banpresto",{"JP":1992},false,1992],
["gb-855b65530eee0d","Ray-Thunder",[],"Nichibutsu","Nichibutsu",{"JP":1991},false,1991],
["gb-8ca2df4f9a0e9c","The Real Ghostbusters",["Mickey Mouse IV: Mahō no Labyrinth","Garfield Labyrinth"],"Kotobuki Systems","Kemco JP/EU Activision NA",{"JP":1993,"NA":1993,"EU":1993},false,1993],
["gb-ba5e408f772833","Reibun de Oboeru: Chūgaku Eitango 1132",[],"Tomcat System","Imagineer",{"JP":1998},false,1998],
["gb-c020b6575de68f","Reibun de Oboeru: Kyūkyoku no Kobun Tango",[],"Tomcat System","Imagineer",{"JP":1998},false,1998],
["gb-eed34c719985ce","The Ren & Stimpy Show: Space Cadet Adventures",[],"Imagineering","THQ",{"NA":1992},false,1992],
["gb-349f032979ce74","The Ren & Stimpy Show: Veediots!",[],"Eastridge Technology","THQ",{"NA":1993,"EU":1993},false,1993],
["gb-52a5cf1b166698","Renju Club: Gomoku Narabe",[],"Natsu System","Hect",{"JP":1996},false,1996],
["gb-30c661799d2e17","Rentaiō",[],"","Visit",{"JP":1994},false,1994],
["gb-4e56af1b8bdf4a","Rats!",["Reservoir Rat"],"Tarantula Studios","Take-Two Interactive",{"NA":1998,"EU":1998},false,1998],
["gb-a8b3df00b561fc","Riddick Bowe Boxing",[],"Equilibrium","Extreme Entertainment Group NA GameTek EU",{"NA":1994,"EU":1995},false,1994],
["gb-f7bb099b35030f","Ring Rage",[],"Taito","Taito JP Natsume Inc. NA",{"JP":1993,"NA":1998},false,1993],
["gb-37916747aabe0c","Road Rash",[],"The Code Monkeys","Ocean",{"NA":1994,"EU":1994},false,1994],
["gb-53429e0302cc1f","Roadster",[],"TOSE","Tonkin House",{"JP":1990},false,1990],
["gb-38453a9d0097ca","Robin Hood: Prince of Thieves",[],"Bits Studios","Virgin Interactive Entertainment",{"NA":1993,"EU":1993},false,1993],
["gb-5ed2fa11bf3123","RoboCop",[],"","Ocean NA/EU Epic/Sony Records JP",{"JP":1991,"NA":1990,"EU":1991},false,1990],
["gb-e4fbfff81cd0d3","RoboCop 2",[],"Painting by Numbers","Ocean NA Epic/Sony Records JP",{"JP":1992,"NA":1991},false,1991],
["gb-cd9cf613a74257","RoboCop Versus The Terminator",[],"Unexpected Development","Interplay",{"NA":1994,"EU":1995},false,1994],
["gb-5e046c3dd31b75","Rock'n! Monster!!",[],"Eleca","Hori",{"JP":1994},false,1994],
["gb-658941c8609064","Rod Land",["Yōsei Monogatari: RodLand"],"Eurocom","Jaleco JP Storm EU",{"JP":1993,"EU":1993},false,1993],
["gb-bf63709213997b","Roger Clemens' MVP Baseball",["MVP Baseball"],"Sculptured Software","LJN NA Acclaim Japan JP",{"JP":1993,"NA":1992},false,1992],
["gb-4c8946d64f7d21","Rolan's Curse",["Velious: Roland no Majū"],"NMK","Sammy Corporation JP American Sammy NA",{"JP":1990,"NA":1991},false,1990],
["gb-40fa1e75cb54c2","Rolan's Curse 2",["Velious II: Fukushū no Jashin"],"NMK","Sammy Corporation JP American Sammy NA",{"JP":1992,"NA":1992},false,1992],
["gb-3daf80d7945596","The Rugrats Movie",[],"Software Creations","THQ",{"NA":1998},false,1998],
["gb-980fd61df8f45d","Sagaia",[],"Act Japan","Taito",{"JP":1991},false,1991],
["gb-f475b3e2704683","Saigo no Nindō: Ninja Spirit",[],"Bits Studios","Irem",{"JP":1993},false,1993],
["gb-9bb41d07c0fb01","Saint Paradise",[],"","Bandai",{"JP":1992},false,1992],
["gb-6f657348f4eb7c","Sakigake!! Otokojuku: Meikōshima Kessen",[],"","Yutaka",{"JP":1990},false,1990],
["gb-a58c67fa033408","SameGame",[],"Shimada Kikaku A.I","Hudson Soft",{"JP":1997},false,1997],
["gb-6de61bb14bb68d","Samurai Shodown",["Nettō Samurai Spirits"],"Takara","Takara",{"JP":1994,"NA":1994,"EU":1994},false,1994],
["gb-70f32a7b91393a","Sangokushi Game Boy Han",[],"Koei","Koei",{"JP":1992},false,1992],
["gb-313efc1f07b747","Sanrio Carnival",[],"Scitron & Art","Character Soft",{"JP":1991},false,1991],
["gb-6866233496aaaa","Sanrio Carnival 2",[],"","Character Soft",{"JP":1993},false,1993],
["gb-4ad594bada7ebb","Sanrio Uranai Party",[],"","Imagineer",{"JP":1997},false,1997],
["gb-575aa4526db388","Satoru Nakajima F-1 Hero GB World Championship '91",[],"Natsu System","Varie",{"JP":1991},false,1991],
["gb-1bab3a5eea9bad","Scotland Yard",[],"Shōei System","Toei Animation",{"JP":1990},false,1990],
["gb-a335d6f41dd245","SD Gundam Gaiden: Lacroan Heroes",[],"Human Entertainment","Bandai",{"JP":1990},false,1990],
["gb-f177a1cdc380db","SD Gundam: SD Sengokuden: Kunitori Monogatari",[],"","Bandai",{"JP":1990},false,1990],
["gb-6f7429740d2ac5","SD Gundam: Sengokuden 2: Tenka Tōitsuhen",[],"","Bandai",{"JP":1992},false,1992],
["gb-f3eee2bb084784","SD Gundam: SD Sengokuden 3: Chijō Saikyōhen",[],"","Bandai",{"JP":1992},false,1992],
["gb-d7521471b161af","SD Hiryū no Ken Gaiden",[],"Culture Brain","Culture Brain",{"JP":1995},false,1995],
["gb-f19bef421c8b34","SD Hiryū no Ken Gaiden 2",[],"Culture Brain","Culture Brain",{"JP":1996},false,1996],
["gb-2983386839a126","SD Lupin Sansei: Kinko Yaburi Daisakusen",[],"Nova Games","Banpresto",{"JP":1990},false,1990],
["gb-79e6471be16046","Sea Battle",["Bataille Navale","Schiffe Versenken"],"Bit Managers","Infogrames",{"EU":1998},false,1998],
["gb-5d27ce8c4ec68a","seaQuest DSV",[],"Unexpected Development","Malibu Games",{"NA":1994,"EU":1994},false,1994],
["gb-f35bdea929b73a","Selection I & II: Erabareshi Mono & Ankoku no Fūin",[],"Kemco","Kemco",{"JP":1998},false,1998],
["gb-c23107f553860b","Sensible Soccer: European Champions",[],"Sensible Software","Sony Imagesoft",{"EU":1994},false,1994],
["gb-bb01a030df6242","Serpent",["Kakomunja"],"Dual","Naxat Soft JP Taxan NA",{"JP":1990,"NA":1990},false,1990],
["gb-303b1fa993cf89","Shanghai",[],"HAL Laboratory","HAL Laboratory",{"JP":1989,"NA":1990},false,1989],
["gb-52a82775fa103d","Shanghai Pocket",[],"Sunsoft","Sunsoft",{"JP":1998},false,1998],
["gb-04dbe8dd2cf4a0","Shaq Fu",[],"Unexpected Development","Black Pearl Software",{"NA":1995},false,1995],
["gb-9115e9a2d977a4","Shikakui Atama o Maruku Suru",[],"","Imagineer",{"JP":1998},false,1998],
["gb-dd24b3faaabcc8","Shikakui Atama o Maruku Suru: Jōshiki no Sho",[],"","Imagineer",{"JP":2000},false,2000],
["gb-e9939372f55ed6","Shikakui Atama o Maruku Suru: Kanji no Tatsujin",[],"","Imagineer",{"JP":2001},false,2001],
["gb-0aa3656c8872fe","Shikakui Atama o Maruku Suru: Keisan no Tatsujin",[],"","Imagineer",{"JP":2001},false,2001],
["gb-ea8747c98e1175","Shikakui Atama o Maruku Suru: Kokugo Battle-Hen",[],"","Imagineer",{"JP":1999},false,1999],
["gb-af189a9cdc0bd3","Shikakui Atama o Maruku Suru: Nanmon no Sho",[],"","Imagineer",{"JP":2000},false,2000],
["gb-7366a6c2f7eada","Shikakui Atama o Maruku Suru: Rika Battle-Hen",[],"","Imagineer",{"JP":1999},false,1999],
["gb-e5ca802555413a","Shikakui Atama o Maruku Suru: Sansū Battle-Hen",[],"","Imagineer",{"JP":1999},false,1999],
["gb-d104a6ba3583e1","Shikakui Atama o Maruku Suru: Shakai Battle-Hen",[],"","Imagineer",{"JP":1999},false,1999],
["gb-40f27641882e7a","Shikakui Atama o Maruku Suru: Zukei no Tatsujin",[],"","Imagineer",{"JP":2000},false,2000],
["gb-6158f7722bd70c","Shikinjō",[],"Shōei System","Toei Animation",{"JP":1991},false,1991],
["gb-211242922ff732","Shin Keiba Kizoku Pocket Jockey",[],"Graphic Research","King Records",{"JP":1998},false,1998],
["gb-7c02bf8727f540","Shin Nippon Pro Wrestling: Tōkon Sanjushi",[],"","Varie",{"JP":1993},false,1993],
["gb-fcb9a0fa443b7d","Shin SD Gundam Gaiden: Knight Gundam Monogatari",[],"Tom Create","Bandai",{"JP":1994},false,1994],
["gb-89ff0028e4524a","The Shinri Game",[],"","Visit",{"JP":1994},false,1994],
["gb-aa1c348008869d","The Shinri Game 2: Osaka-Hen",[],"","Visit",{"JP":1994},false,1994],
["gb-8a1777e74ca218","Shinseiki GPX Cyber Formula",[],"","Varie",{"JP":1992},false,1992],
["gb-5c7c18bbd2e64f","Shippū! Iron Leaguer",[],"Sun L","Bandai",{"JP":1994},false,1994],
["gb-65b2bd14ba19cf","Shisenshō: Match-Mania",[],"Tamtex","Irem",{"JP":1990},false,1990],
["gb-fbf9e60e40add1","Shogi",[],"","Pony Canyon",{"JP":1989},false,1989],
["gb-cf80afb4ce5842","Shogi Saikyō",[],"","Magical Company",{"JP":1994},false,1994],
["gb-f67ae0d787f0f3","Shōnen Ashibe: Yūenchi Panic",[],"","Takara",{"JP":1991},false,1991],
["gb-34661270c6999c","Shuyaku Sentai Irem Fighter",[],"","Irem",{"JP":1993},false,1993],
["gb-1ab7f6956fb16d","Side Pocket",[],"Data East","Data East JP/NA Nintendo EU",{"JP":1990,"NA":1990,"EU":1991},false,1990],
["gb-d59d458770e30b","The Simpsons: Bart & the Beanstalk",["Bart no Jack to Mame no Ki"],"Software Creations","Acclaim NA/EU Acclaim Japan JP",{"JP":1994,"NA":1994,"EU":1994},false,1994],
["gb-f25e1366778cfd","The Simpsons: Bart vs. The Juggernauts",[],"Imagineering","Acclaim",{"NA":1992,"EU":1992},false,1992],
["gb-40152e3c5d2ff4","The Simpsons: Itchy & Scratchy in Miniature Golf Madness",[],"Beam Software","Acclaim",{"NA":1994,"EU":1994},false,1994],
["gb-04a909df7c15dc","Skate or Die: Bad 'N Rad",[],"Konami","Konami",{"NA":1990,"EU":1991},false,1990],
["gb-163ab05a55350d","Skate or Die: Tour de Thrash",[],"Realtime Associates","EA Sports",{"NA":1991},false,1991],
["gb-4ec5034f6855f8","Slam Dunk: Gakeppuchi no Kesshō League",[],"","Bandai",{"JP":1994},false,1994],
["gb-e439df32f23cca","Slam Dunk 2: Zenkoku e no Tip Off",[],"","Bandai",{"JP":1995},false,1995],
["gb-a12874d08b2b81","Small Soldiers",[],"Tiertex Design Studios","THQ",{"NA":1998,"EU":1998},false,1998],
["gb-63fc007bba1281","The Smurfs",[],"Bit Managers","Infogrames",{"NA":1998,"EU":1996},false,1996],
["gb-90e88c6c98d180","The Smurfs 2: The Smurfs Travel The World",[],"Infogrames","Infogrames",{"EU":1996},false,1996],
["gb-5045630fc10762","The Smurfs 3: The Smurfs' Nightmare",[],"Infogrames","Infogrames",{"EU":1997},false,1997],
["gb-7abbacfce299f6","Sneaky Snakes",[],"Rare","Tradewest",{"NA":1991,"EU":1992},false,1991],
["gb-f6d5ce66eceae0","Snoopy no Hajimete no Otsukai",[],"Kotobuki Systems","Kemco",{"JP":1996},false,1996],
["gb-1bc11a8cbc01f6","Snoopy's Magic Show",[],"Kemco","Kemco",{"JP":1990,"NA":1990,"EU":1992},false,1990],
["gb-102b2ddce3e1db","Snow Bros. Jr.",[],"Naxat Soft","Naxat Soft JP Capcom NA/EU",{"JP":1991,"NA":1992,"EU":1992},false,1991],
["gb-ac731e4f0c1779","Soccer Mania",["Soccer Boy"],"Kitty Group","Epic/Sony Records JP Sony Imagesoft NA",{"JP":1990,"NA":1992},false,1990],
["gb-e8a5d0d75fd867","Solar Striker",[],"Nintendo R&D1 Minakuchi Engineering","Nintendo",{"JP":1990,"NA":1990,"EU":1990},false,1990],
["gb-b960a43b56ef4d","Soldam",[],"Jaleco","Jaleco",{"JP":1993},false,1993],
["gb-2f4bbba847a7c9","Solitaire FunPak",[],"Beam Software","Interplay",{"NA":1994,"EU":1995},false,1994],
["gb-a2c0b00e906bfd","Solomon's Club",[],"Graphic Research","Tecmo",{"JP":1991,"NA":1991,"EU":1992},false,1991],
["gb-6504e7d8aa3482","Soreyuke!! Kid",[],"Kotobuki Systems","Kemco",{"JP":1997},false,1997],
["gb-ba212890018e94","Space Invaders (1990)",[],"Taito","Taito",{"JP":1990},false,1990],
["gb-3d42ab09f04a47","Space Invaders (1994)",[],"Taito","Nintendo",{"NA":1994,"EU":1995},false,1994],
["gb-bb6e7606e3d3ad","Spanky's Quest",["Lucky Monkey"],"Natsume Co., Ltd.","Natsume Co., Ltd.",{"JP":1991,"NA":1992,"EU":1992},false,1991],
["gb-f124deb1696235","Speedball 2: Brutal Deluxe",[],"Spidersoft","Mindscape",{"NA":1992,"EU":1992},false,1992],
["gb-3a333408b87ea2","Speedy Gonzales",["Soreyuke! Speedy Gonzales"],"Citizen Software","Sunsoft",{"JP":1994,"NA":1993,"EU":1994},false,1993],
["gb-3511072d7b8eec","Spider-Man 3: Invasion of the Spider-Slayers",[],"Bits Studios","LJN",{"NA":1993,"EU":1993},false,1993],
["gb-6ddfe67a6e1915","Spider-Man and the X-Men in Arcade's Revenge",[],"Unexpected Development","LJN",{"NA":1993,"EU":1993},false,1993],
["gb-c81e5d2067a450","Spirō",[],"Bit Managers","Infogrames",{"EU":1996},false,1996],
["gb-a219067249dbb6","Splitz",["Splitz: Nigaoe 15 Game"],"Enigma Variations","Imagineer",{"JP":1993,"EU":1993},false,1993],
["gb-24db4a29260dce","Sports Illustrated for Kids: The Ultimate Triple Dare!",[],"Halestorm","Malibu Games",{"NA":1994},false,1994],
["gb-c7d882f817ea57","Sports Illustrated: Championship Football & Baseball",[],"Halestorm","Malibu Games",{"NA":1993},false,1993],
["gb-fa1ac44af5a275","Sports Illustrated: Golf Classic",["Golf Classic"],"Unexpected Development","Malibu Games",{"NA":1994,"EU":1994},false,1994],
["gb-dafbcffef3e543","Spot: The Cool Adventure",["McDonaldland","Spot: Cool Adventure"],"Visual Concepts","Ocean EU Virgin Interactive Entertainment NA/JP",{"JP":1994,"NA":1993,"EU":1992},false,1992],
["gb-0caa7fa60f749b","Spot: The Video Game",["Spot"],"Software Creations","Virgin Interactive Entertainment NA Bullet-Proof Software JP Hi Tech Expressions EU",{"JP":1992,"NA":1991,"EU":1992},false,1991],
["gb-be40b48ddd9902","Spud's Adventure",["Totsugeki! Valetions"],"Atlus","Atlus",{"JP":1991,"NA":1991},false,1991],
["gb-eb57d4ed7248d8","Spy vs. Spy: Operation Boobytrap",["Trappers Tengoku: Spy vs. Spy"],"Kemco","Kemco",{"JP":1992,"NA":1992,"EU":1997},false,1992],
["gb-6297c65dc25c9d","Square Deal: The Game of Two Dimensional Poker",["Cadillac II"],"Hect","Hect JP DTMC NA",{"JP":1990,"NA":1992},false,1990],
["gb-483c2300aba7d3","Star Sweep",[],"Fupac","Axela",{"JP":1997},false,1997],
["gb-f7644393c3da61","Star Trek Generations: Beyond the Nexus",[],"Imagineering","Absolute Entertainment NA GameTek EU",{"NA":1994,"EU":1994},false,1994],
["gb-3c496f631aa6a6","Star Trek: 25th Anniversary",[],"Visual Concepts","Ultra Games NA Palcom Software EU",{"NA":1992,"EU":1992},false,1992],
["gb-e1000d879dd0af","Star Trek: The Next Generation",[],"Imagineering","Absolute Entertainment NA GameTek EU",{"NA":1993,"EU":1993},false,1993],
["gb-37b08a03e00cdc","Star Wars",[],"NMS Software","Capcom NA Ubisoft EU",{"NA":1992,"EU":1993},false,1992],
["gb-b8037d6de80603","Star Wars: The Empire Strikes Back",[],"NMS Software","Ubisoft EU Capcom NA",{"NA":1993,"EU":1993},false,1993],
["gb-3b4677088740eb","Stargate",[],"Probe Entertainment Limited","Acclaim",{"NA":1994,"EU":1995},false,1994],
["gb-6332980a659c9a","StarHawk",[],"NMS Software","Accolade",{"EU":1993},false,1993],
["gb-be850f025e0892","Stop That Roach!",["Hoi Hoi: Game Boy Ban"],"Koei","Koei",{"JP":1994,"NA":1994},false,1994],
["gb-f423f689320dcf","Street Fighter II",[],"Sun L","Capcom JP Nintendo NA/EU",{"JP":1995,"NA":1995,"EU":1995},false,1995],
["gb-c5d4ed3fe1fa59","Street Racer",[],"Vivid Image","Ubisoft",{"JP":1996,"NA":1996,"EU":1997},false,1996],
["gb-a7aef505ec3bbd","Sumo Fighter",["Sumo Fighter: Tōkaidō Basho"],"KID","I'Max JP DTMC NA",{"JP":1991,"NA":1993},false,1991],
["gb-bae081e8c8f834","Sunsoft Grand Prix",["F1 Boy"],"Lenar","ASK Kodansha JP Sunsoft EU",{"JP":1990,"EU":1992},false,1990],
["gb-793ccb71ccede3","Super B-Daman: Fighting Phoenix",[],"Amble","Hudson Soft",{"JP":1997},false,1997],
["gb-ab5be2986bbed6","Super Battletank: War in the Gulf",[],"Panoramic Software Eastridge Technology","Absolute Entertainment NA GameTek EU",{"NA":1994,"EU":1996},false,1994],
["gb-357e3d5eeaa58b","Super Bikkuriman: Densetsu no Sekiban",[],"Tom Create","Yutaka",{"JP":1992},false,1992],
["gb-8182cf8818d180","Super Black Bass",["Super Black Bass Pocket"],"Starfish","Starfish JP Hot B NA",{"JP":1996,"NA":1998},false,1996],
["gb-e232190aeb9b56","Super Black Bass Pocket 2",[],"Starfish","Starfish",{"JP":1997},false,1997],
["gb-ce3a0daff1f7df","Super Breakout",[],"Morning Star Multimedia","Majesco",{"NA":1998},false,1998],
["gb-7168477b5ca089","Super Chase H.Q.",[],"ITL","Taito",{"NA":1994,"EU":1994},false,1994],
["gb-7bbcabdbe86061","Super Chinese Fighter GB",[],"Culture Brain","Culture Brain",{"JP":1996},false,1996],
["gb-98700676ffc110","Super Chinese Land 1-2-3 Dash",[],"Culture Brain","Culture Brain",{"JP":1996},false,1996],
["gb-8a5c65e1a38a3b","Super Chinese Land 3",[],"Culture Brain","Culture Brain",{"JP":1995},false,1995],
["gb-0fb100af707ac9","Super Hunchback",[],"Ocean","Ocean NA/EU Imagineer JP",{"JP":1992,"NA":1992,"EU":1992},false,1992],
["gb-19ffa4868d8e5b","Super James Pond",[],"Millennium Interactive","Ocean",{"EU":1993},false,1993],
["gb-361cac9a783130","Super Kick Off",["Pro Soccer"],"Enigma Variations","Imagineer",{"JP":1992,"EU":1992},false,1992],
["gb-bbc80c2ce9f53b","Super Mario Land",[],"Nintendo R&D1","Nintendo",{"JP":1989,"NA":1989,"EU":1990},false,1989],
["gb-9367c0965aa03a","Super Mario Land 2: 6 Golden Coins",[],"Nintendo R&D1","Nintendo",{"JP":1992,"NA":1992,"EU":1993},false,1992],
["gb-cf53fb498943d8","Super Momotaro Dentetsu",[],"Hudson Soft","Hudson Soft",{"JP":1991},false,1991],
["gb-e6d2fdd5efc899","Super Momotaro Dentetsu II",[],"Make Software","Hudson Soft",{"JP":1994},false,1994],
["gb-1ca3baf08f3ec0","Super Off Road",[],"NMS Software","Tradewest",{"NA":1992,"EU":1992},false,1992],
["gb-38a457fbb787ec","Super Pachinko Taisen",[],"Kan's","Banpresto",{"JP":1995},false,1995],
["gb-2d42c4a1bd7457","Super R.C. Pro-Am",[],"Rare","Nintendo",{"NA":1991,"EU":1992},false,1991],
["gb-71de4a35087b5f","Super Robot Taisen",[],"Winkysoft","Banpresto",{"JP":1991},false,1991],
["gb-ccb78e4dfe2270","Super Scrabble",[],"Imagineering","Milton Bradley Company",{"NA":1991},false,1991],
["gb-88cb1d5611595c","Super Star Wars: Return of the Jedi",[],"Realtime Associates","Black Pearl Software",{"NA":1995,"EU":1995},false,1995],
["gb-9d47131523a3ee","Super Street Basketball",[],"C-Lab","VAP",{"JP":1992},false,1992],
["gb-937422bf10a05b","Super Street Basketball 2",[],"Arcadia","VAP",{"JP":1994},false,1994],
["gb-27d5233ddd8968","Superman",[],"Titus Software","Titus Software",{"NA":1997,"EU":1998},false,1997],
["gb-09356f6618752d","Swamp Thing",[],"Equilibrium","THQ",{"NA":1992,"EU":1992},false,1992],
["gb-2e7acbf2190fda","The Sword of Hope",[],"Kemco","Seika Corporation",{"JP":1989,"NA":1991,"EU":1993},false,1989],
["gb-f942dcf7b47477","The Sword of Hope II",[],"Kemco","Kemco",{"JP":1992,"NA":1996},false,1992],
["gb-9ad54a28e42bf9","T2: The Arcade Game",[],"Beam Software","LJN NA/EU Acclaim Japan JP",{"JP":1994,"NA":1992,"EU":1992},false,1992],
["gb-0058352a0b1014","Taikyoku Renju",[],"","Towa Chiki",{"JP":1990},false,1990],
["gb-639aec226692d3","Tail 'Gator",["Shippo de Bun"],"Natsume Co., Ltd.","Natsume Co., Ltd. NA/EU VAP",{"JP":1992,"NA":1991,"EU":1992},false,1991],
["gb-b024fac8f947b7","Taiyō no Tenshi Marlow: O Hanabatake wa Dai-Panic",[],"Technōs Japan","Technōs Japan",{"JP":1994},false,1994],
["gb-221fc3a5dba534","Taiyō no Yūsha Fighbird GB",[],"Japan System House","Irem",{"JP":1991},false,1991],
["gb-3c3f2f3ec6c0b7","TaleSpin",[],"Dual","Capcom NA Bandai EU",{"NA":1992,"EU":1993},false,1992],
["gb-e25ac859bd0a8e","Tamagotchi",["Game de Hakken!! Tamagotchi"],"Tom Create","Bandai",{"JP":1997,"NA":1997,"EU":1997},false,1997],
["gb-1163b3e8a70f31","Tarzan: Lord of the Jungle",[],"Eurocom","GameTek",{"NA":1994,"EU":1996},false,1994],
["gb-d2959db9ca0912","Tasmania Story",["Tasmania Monogatari"],"Pony Canyon","Pony Canyon JP FCI NA",{"JP":1990,"NA":1991},false,1990],
["gb-8c793387c3b0af","Taz-Mania",["Looney Tunes 2: Tazmanian Devil in Island Chase"],"David A. Palmer Productions","Sunsoft",{"NA":1994,"EU":1994},false,1994],
["gb-3424104ef2a3ce","Taz-Mania 2",["Taz-Mania"],"Beam Software","THQ",{"NA":1997,"EU":1997},false,1997],
["gb-faf57bd0f44b9e","Tecmo Bowl",["Tecmo Bowl GB"],"Sculptured Software","Tecmo",{"JP":1991,"NA":1991},false,1991],
["gb-76d767bff9968d","Teenage Mutant Ninja Turtles II: Back from the Sewers",["Teenage Mutant Ninja Turtles 2","Teenage Mutant Hero Turtles II: Back From the Sewers"],"Konami","Konami",{"JP":1991,"NA":1991,"EU":1992},false,1991],
["gb-a58bbbb29fcf87","Teenage Mutant Ninja Turtles III: Radical Rescue",["Teenage Mutant Ninja Turtles 3: Turtles Kiki Ippatsu","Teenage Mutant Hero Turtles III: Radical Rescue"],"Konami","Konami",{"JP":1993,"NA":1993,"EU":1993},false,1993],
["gb-023f748035d8ee","Teenage Mutant Ninja Turtles: Fall of the Foot Clan",["Teenage Mutant Ninja Turtles","Teenage Mutant Hero Turtles: Fall of the Foot Clan"],"Konami","Konami JP/EU Ultra Games NA",{"JP":1990,"NA":1990,"EU":1991},false,1990],
["gb-762e30d560041d","Tekichū Rush",[],"","Japan Clary Business",{"JP":1993},false,1993],
["gb-0705f993d6b657","Tekkyu Fight! The Great Battle Gaiden",[],"Sun L","Banpresto",{"JP":1993},false,1993],
["gb-a62ec57fa3d7d8","Tenchi o Kurau",[],"Sun L","Capcom",{"JP":1994},false,1994],
["gb-130d9b0f3b2afe","Tenjin Kaisen 2: Yomihon Yumegoyomi",[],"KAZe","Meldac",{"JP":1992},false,1992],
["gb-a0a5719b1d11a4","Tennis",[],"Nintendo R&D1 Intelligent Systems","Nintendo",{"JP":1989,"NA":1989,"EU":1990},false,1989],
["gb-7246ec2b23b179","Terminator 2: Judgement Day",[],"Bits Studios","LJN",{"NA":1992,"EU":1992},false,1992],
["gb-cc1d894deddcf6","Tesserae",[],"Eurocom","GameTek",{"NA":1993,"EU":1996},false,1993],
["gb-c2028759cf0dd2","Tetris",[],"Nintendo R&D1","Nintendo",{"JP":1989,"NA":1989,"EU":1990},false,1989],
["gb-6a5e5e03792b8f","Tetris 2",[],"Nintendo R&D1 TOSE","Nintendo",{"JP":1994,"NA":1993,"EU":1994},false,1993],
["gb-3108bce58328eb","Tetris Attack",["Yoshi no Panepon"],"Intelligent Systems","Nintendo",{"JP":1996,"NA":1996,"EU":1996},false,1996],
["gb-6c412dd739da42","Tetris Blast",["Super Bombliss"],"Bullet-Proof Software TOSE","Bullet-Proof Software JP Nintendo NA/EU",{"JP":1995,"NA":1996,"EU":1996},false,1995],
["gb-ac7c1b2ead080f","Tetris Plus",[],"Natsume Co., Ltd.","Jaleco JP Nintendo NA/EU",{"JP":1996,"NA":1997,"EU":1996},false,1996],
["gb-11306db8fd11a4","Thunderbirds",[],"KID","B-AI",{"JP":1993},false,1993],
["gb-0411bc73603dd3","Tintin in Tibet",[],"Bit Managers","Infogrames",{"EU":1996},false,1996],
["gb-830a846e63f06e","Tintin: Prisoners of the Sun",[],"Bit Managers","Infogrames",{"EU":1997},false,1997],
["gb-fa8976c812d46d","Tiny Toon Adventures 2: Montana's Movie Madness",["Tiny Toon Adventures 2: Buster Bunny no Kattobi Daibōken"],"Konami","Konami",{"JP":1993,"NA":1993,"EU":1994},false,1993],
["gb-60b693a77bcee7","Tiny Toon Adventures: Babs' Big Break",["Tiny Toon Adventures"],"Konami","Konami",{"JP":1992,"NA":1992,"EU":1992},false,1992],
["gb-e45861f4d5fc9e","Tiny Toon Adventures: Wacky Sports",["Tiny Toon Adventures 3: Doki Doki Sports Festival"],"Konami","Konami",{"JP":1994,"NA":1994,"EU":1994},false,1994],
["gb-ff298b44f10d00","Tip Off",["GB Basketball"],"Enigma Variations","Imagineer",{"JP":1993,"EU":1993},false,1993],
["gb-63489f4de574ce","Titus the Fox",[],"Aqua Pacific","Titus Software",{"NA":1993,"EU":1993},false,1993],
["gb-e63ccc6f49954f","Tokio Senki: Eiyū Retsuden",[],"","Human Entertainment",{"JP":1992},false,1992],
["gb-3dfc2ee2f36a29","Tokoro's Mahjong Jr.",[],"","Vic Tokai",{"JP":1994},false,1994],
["gb-1ae1e8f84167fc","Tokyo Disneyland: Fantasy Tour",[],"TOSE","Tomy",{"JP":1998},false,1998],
["gb-f216dea2414b99","Tokyo Disneyland: Mickey no Cinderella Shiro Mystery Tour",[],"Graphic Research","Tomy",{"JP":1995},false,1995],
["gb-24f8d5b84df107","Tom & Jerry",[],"Beam Software","Hi Tech Expressions NA/EU Altron JP",{"JP":1992,"NA":1992,"EU":1993},false,1992],
["gb-42b050dffa1d18","Tom and Jerry: Frantic Antics",["Tom & Jerry 2: The Movie","Tom and Jerry Part 2"],"Beam Software","Hi Tech Expressions NA/EU Altron JP",{"JP":1994,"NA":1993,"EU":1994},false,1993],
["gb-5cc62931670456","Top Gun: Guts and Glory",[],"Distinctive Software","Konami",{"NA":1993,"EU":1993},false,1993],
["gb-485b78c3eee79c","Top Rank Tennis",["Top Ranking Tennis"],"Pax Softnica","Nintendo",{"NA":1993,"EU":1994},false,1993],
["gb-87cf370c016b23","Torpedo Range",[],"SETA Corporation","SETA Corporation",{"JP":1991,"NA":1996},false,1991],
["gb-cb7a4c8eb5544d","Total Carnage",[],"Midway Games","Malibu Games",{"NA":1994,"EU":1994},false,1994],
["gb-28f18806fd9f56","Tottemo! Lucky Man: Lucky Cookie Minna Daisuki!!",[],"Bandai","Bandai",{"JP":1994},false,1994],
["gb-d3d32e6259f5ea","The Tower of Druaga",[],"TOSE","Angel",{"JP":1990},false,1990],
["gb-4312ae640bc382","Toxic Crusaders",[],"Realtime Associates","Bandai",{"NA":1992},false,1992],
["gb-09c101788b3729","Toy Story",[],"Tiertex Design Studios","Black Pearl Software",{"NA":1996,"EU":1996},false,1996],
["gb-9382ff8f0800a1","Track & Field",["Konamic Sports in Barcelona"],"Konami","Konami",{"JP":1992,"NA":1992,"EU":1993},false,1992],
["gb-f82efc4d432dd0","Track Meet",["Track Meet: Mezase! Barcelona","Litti's Summer Sports"],"Interplay","Interplay NA/EU Hiro JP",{"JP":1992,"NA":1991,"EU":1992},false,1991],
["gb-0d4fdc50931547","Trax",["Totsugeki! Ponkotsu Tank"],"HAL Laboratory","HAL Laboratory JP Electro Brain NA/EU",{"JP":1991,"NA":1991,"EU":1992},false,1991],
["gb-11451caaa705da","Trip World",[],"Sunsoft","Sunsoft",{"JP":1992,"EU":1993},false,1992],
["gb-c68a4428083010","True Lies",[],"Beam Software","LJN",{"NA":1995,"EU":1995},false,1995],
["gb-79e08141564244","Trump Boy",[],"","Pack-In-Video",{"JP":1990},false,1990],
["gb-edff3569a68842","Trump Boy II",[],"","Pack-In-Video",{"JP":1990},false,1990],
["gb-709bbf108ad4e4","Trump Collection GB",[],"","Bottom Up",{"JP":1997},false,1997],
["gb-9fb066d1cbebb9","Tsume Go Series 1: Fujisawa Hideyuki Meiyo Kisei",[],"","Magical Company",{"JP":1994},false,1994],
["gb-c17e11a6d5cba7","Tsume Shogi Hyakuban Shōbu",[],"C-Lab","Imagineer",{"JP":1994},false,1994],
["gb-8d9861b47c7a55","Tsume Shogi Mondai Teikyō: Shogi Sekai",[],"Use Corporation","I'Max",{"JP":1994},false,1994],
["gb-93dee529909410","Tsume Shogi: Kanki Godan",[],"","Magical Company",{"JP":1994},false,1994],
["gb-998f2934115a51","Tsuri Sensei",[],"Ocarina System","J-Wing",{"JP":1998},false,1998],
["gb-6cf0a7d162c6f7","Tumblepop",[],"Data East","Data East",{"JP":1992,"NA":1993},false,1992],
["gb-4dc64828a8ab1a","Turn and Burn: The F-14 Dogfight Simulator",["Phantom Air Mission"],"Imagineering","Absolute Entertainment NA Activision EU",{"NA":1992,"EU":1992},false,1992],
["gb-242f4505f0fdf3","Turok: Battle of the Bionosaurs",["Turok"],"Bit Managers","Acclaim NA/EU Starfish JP",{"JP":1998,"NA":1997,"EU":1997},false,1997],
["gb-f24f0a29b67f6f","Turrican",[],"The Code Monkeys","Accolade",{"NA":1991,"EU":1992},false,1991],
["gb-122c2f1c919af5","TV Champion",[],"Tom Create","Yutaka",{"JP":1994},false,1994],
["gb-eac9f8c23aa505","Twin",[],"Athena","Athena",{"JP":1992},false,1992],
["gb-eaa4f8a34e914c","Uchū no Kishi Tekkaman Blade",[],"Sun L","Yutaka",{"JP":1992},false,1992],
["gb-0866caaed2bf7e","Uchū Senkan Yamato",[],"","Bec",{"JP":1992},false,1992],
["gb-fad5b3e541861f","Ultima: Runes of Virtue",["Ultima"],"Origin Systems","Pony Canyon JP FCI NA",{"JP":1991,"NA":1992},false,1991],
["gb-29b52fa876cccb","Ultima: Runes of Virtue II",["Ultima 2"],"Origin Systems","Pony Canyon JP FCI NA",{"JP":1993,"NA":1994},false,1993],
["gb-e8105b3e79c928","Ultra Golf",["Konamic Golf","Konami Golf"],"Konami","Konami JP/EU Ultra Games NA",{"JP":1991,"NA":1992,"EU":1994},false,1991],
["gb-8cee770a73a758","Ultraman",[],"","Bec",{"JP":1991},false,1991],
["gb-14aba0d8b2b688","Ultraman Ball",[],"","Bec",{"JP":1994},false,1994],
["gb-50d06d89e76154","Ultraman Chō Tōshi Gekiden",[],"","Angel",{"JP":1994},false,1994],
["gb-a22fdff75de639","Ultraman Club: Teki Kaijū o Hakken Seyo!",[],"TOSE","Bandai",{"JP":1990},false,1990],
["gb-6de5c17fb32e21","Umi no Nushi Tsuri 2",[],"TOSE","Pack-In-Video",{"JP":1998},false,1998],
["gb-5c8b8f3383205b","Undercover Cops Gaiden: Hakaishin Garumaa",[],"","Irem",{"JP":1993},false,1993],
["gb-b2bc9884709957","Universal Soldier",[],"The Code Monkeys","Accolade",{"NA":1992,"EU":1994},false,1992],
["gb-ff12d5de6a804d","Uno 2: Small World",[],"Jupiter Corporation","Tomy",{"JP":1995},false,1995],
["gb-d3e3147eff11d1","Uno: Small World",[],"","Tomy",{"JP":1993},false,1993],
["gb-dfc1064e941ebe","Urban Strike",[],"Borta","Black Pearl Software",{"NA":1996,"EU":1996},false,1996],
["gb-e7caa77889252f","Urusei Yatsura: Miss Tomobiki o Sagase!",[],"KID","Yanoman",{"JP":1992},false,1992],
["gb-31b220a97dd7b5","V-Rally: Championship Edition",[],"Velez & Dubail","Ocean",{"EU":1998},false,1998],
["gb-d024acf86c4b51","Vattle Giuce",[],"","IGS",{"JP":1991},false,1991],
["gb-6c39b0a6527673","Vegas Stakes",[],"HAL Laboratory","Nintendo",{"NA":1995,"EU":1995},false,1995],
["gb-a47b4e2598e7bb","Versus Hero: Kakutō-Ō e no Michi",[],"","Banpresto",{"JP":1992},false,1992],
["gb-6c46ec6f39a1e6","Volley Fire",[],"","Toei Animation",{"JP":1990},false,1990],
["gb-4624461b2dbd49","Wario Blast: Featuring Bomberman!",["Bomberman GB"],"A.I","Hudson Soft JP Nintendo NA/EU",{"JP":1994,"NA":1994,"EU":1995},false,1994],
["gb-5224c90f6e94cf","Wario Land II",[],"Nintendo R&D1","Nintendo",{"NA":1998,"EU":1998},false,1998],
["gb-7dfcf102e9d9e5","Wario Land: Super Mario Land 3",[],"Nintendo R&D1","Nintendo",{"JP":1994,"NA":1994,"EU":1994},false,1994],
["gb-43934fb6b49f86","Waterworld",[],"PAM Development","Ocean",{"EU":1995},false,1995],
["gb-5f5167efaa1418","Wave Race",[],"Pax Softnica Nintendo EAD","Nintendo",{"NA":1992,"EU":1997},false,1992],
["gb-96247448badc35","Wayne's World",[],"Radical Entertainment","THQ",{"NA":1993},false,1993],
["gb-2fd106f57f6ca2","WCW World Championship Wrestling: The Main Event",["WCW Wrestling: The Main Event"],"Beam Software","FCI",{"NA":1994,"EU":1994},false,1994],
["gb-0d019ecca9d7c1","Wedding Peach: Jamapii Panic",[],"Atelier Double","KSS",{"JP":1995},false,1995],
["gb-97860e2053cb1a","Welcome Nakayoshi Park",[],"Tom Create","Bandai",{"JP":1994},false,1994],
["gb-1150067a35fb85","Wheel of Fortune",["Glücksrad"],"Data Design Interactive","GameTek",{"NA":1990,"EU":1992},false,1990],
["gb-9c4795e56ecbb3","Who Framed Roger Rabbit",[],"Capcom","Capcom",{"NA":1991,"EU":1993},false,1991],
["gb-33e02a62e86d24","WildSnake",["Super Snakey"],"Bullet-Proof Software","Spectrum HoloByte NA Yojigen JP",{"JP":1994,"NA":1994},false,1994],
["gb-adca573cd69182","Winner's Horse",[],"NCS","NCS",{"JP":1991},false,1991],
["gb-8ee968133d25a0","Winter Olympic Games: Lillehammer '94",["Winter Gold"],"Unexpected Development","U.S. Gold",{"NA":1994,"EU":1994},false,1994],
["gb-c732ef28b6f78d","Wizardry Gaiden 1: Suffering of the Queen",[],"Sir-Tech","ASCII Corporation",{"JP":1991},false,1991],
["gb-c99a03636ae28d","Wizardry Gaiden 2: Curse of the Ancient Emperor",[],"Sir-Tech","ASCII Corporation",{"JP":1992},false,1992],
["gb-b3ba416e42a099","Wizardry Gaiden 3: Scripture of the Dark",[],"Sir-Tech","ASCII Corporation",{"JP":1993},false,1993],
["gb-f9dc0c47b83e5d","Wizards & Warriors X: The Fortress of Fear",[],"Rare","Acclaim",{"NA":1990,"EU":1990},false,1990],
["gb-ef64e4cacdd88b","WordZap",[],"Realtime Associates","Jaleco",{"NA":1992},false,1992],
["gb-a37e17bc06666c","Wordtris",[],"Realtime Associates","Spectrum HoloByte",{"NA":1992},false,1992],
["gb-fc7a8c7ec4d4ec","World Beach Volley: 1992 GB Cup",["World Beach Volley: 1991 GB Cup"],"Graphic Research","IGS JP Taito EU",{"JP":1991,"EU":1992},false,1991],
["gb-d093aa6ebdee56","World Bowling",[],"Athena","Athena JP Romstar NA",{"JP":1990,"NA":1990},false,1990],
["gb-2ee111c1fc33f9","World Circuit Series",["F-1 Spirit","The Spirit of F-1"],"Konami","Konami JP/EU Ultra Games NA",{"JP":1991,"NA":1992,"EU":1992},false,1991],
["gb-c5011cf3d17fc0","World Cup 98",[],"Tiertex Design Studios","THQ",{"NA":1998,"EU":1998},false,1998],
["gb-621743e688f610","World Cup USA '94",[],"Tiertex Design Studios","Sunsoft JP U.S. Gold EU",{"JP":1994,"EU":1994},false,1994],
["gb-1472d043d1e27f","World Heroes 2 Jet",["Nettō World Heroes 2 Jet"],"Takara","Takara",{"JP":1995,"NA":1995,"EU":1995},false,1995],
["gb-ffa2f13e9d9e48","World Ice Hockey",[],"","Athena",{"JP":1991},false,1991],
["gb-5281e8e53c87c1","Worms",[],"Team17","Ocean",{"EU":1997},false,1997],
["gb-ee00382a868244","WWF King of the Ring",[],"Eastridge Technology","LJN NA/EU Acclaim Japan JP",{"JP":1994,"NA":1993,"EU":1993},false,1993],
["gb-a90c95e4acac5c","WWF Raw",[],"Realtime Associates","LJN",{"NA":1994,"EU":1994},false,1994],
["gb-6ba57d24935ae9","WWF Superstars",[],"Rare","LJN NA/EU Hot B JP",{"JP":1992,"NA":1991,"EU":1991},false,1991],
["gb-0889c27e74be0f","WWF Superstars 2",[],"Sculptured Software","LJN NA/EU Acclaim Japan JP",{"JP":1993,"NA":1992,"EU":1992},false,1992],
["gb-a588a5fd7b504e","WWF War Zone",[],"Probe Entertainment Limited","Acclaim",{"NA":1998,"EU":1998},false,1998],
["gb-4b68ab3847feda","X",[],"Argonaut Games Nintendo R&D1","Nintendo",{"JP":1992},false,1992],
["gb-97abb47b28f216","Xenon 2 Megablast",[],"Teeny Weeny Games","Mindscape NA/EU PCM Complete JP",{"JP":1992,"NA":1992,"EU":1992},false,1992],
["gb-72226e0a0dacef","Xerd no Densetsu",[],"Graphic Research","Vic Tokai",{"JP":1991},false,1991],
["gb-e8a02f1bba2047","Xerd no Densetsu 2: Xerd!! Gishin no Ryōiki",[],"Graphic Research","Vic Tokai",{"JP":1993},false,1993],
["gb-0c74a2a1e29b10","Yakuman",[],"Intelligent Systems","Nintendo",{"JP":1989},false,1989],
["gb-eda0c39ac7a856","Yamakawa Ichimonittō Nihonshi B Yōgo Mondaishū",[],"C-Lab","Imagineer",{"JP":1998},false,1998],
["gb-2e4ac42a24e1a1","Yamakawa Ichimonittō Sekaishi B Yōgo Mondaishū",[],"C-Lab","Imagineer",{"JP":1998},false,1998],
["gb-22a5b25cc9eec2","Yogi Bear's Gold Rush",["Yogi Bear in Yogi Bear's Goldrush"],"Twilight","GameTek NA Sunsoft EU",{"NA":1994,"EU":1994},false,1994],
["gb-9b6f637a58ec30","Yoshi",["Mario & Yoshi"],"Game Freak","Nintendo",{"JP":1991,"NA":1992,"EU":1992},false,1991],
["gb-da7e00a1b0d0fb","Yoshi's Cookie",[],"TOSE","Nintendo",{"JP":1992,"NA":1993,"EU":1993},false,1992],
["gb-43d91e4046bcd0","Yu-Gi-Oh! Duel Monsters",[],"KCE Shinjuku","Konami",{"JP":1998},false,1998],
["gb-41f825db6db631","Yū Yū Hakusho",[],"Tomy","Tomy",{"JP":1993},false,1993],
["gb-25ff8acfbd8033","Yū Yū Hakusho Dai-Ni-Dan: Ankoku Bujutsu Kai Hen",[],"","Tomy",{"JP":1993},false,1993],
["gb-c30fbe70245feb","Yū Yū Hakusho Dai-San-Dan: Makai no Tobira",[],"","Tomy",{"JP":1994},false,1994],
["gb-39098d16077bd9","Yū Yū Hakusho Dai-Yon-Dan: Makai Tōitsu Hen",[],"","Tomy",{"JP":1994},false,1994],
["gb-2ed0cb0bab51bc","Z-Kai Kyūkyoku no Eigo Kōbun 285",[],"Tomcat System","Imagineer",{"JP":1997},false,1997],
["gb-f3cc9e20323dc4","Z-Kai Kyūkyoku no Eijukugo 1017",[],"Tomcat System","Imagineer",{"JP":1997},false,1997],
["gb-b0510c2da417d8","Z-Kai Kyūkyoku no Eitango 1500",[],"Tomcat System","Imagineer",{"JP":1997},false,1997],
["gb-bbef1714860564","Zen-Nippon Pro Wrestling Jet",[],"Geo Factory","NCS",{"JP":1994},false,1994],
["gb-9d01a848faf2e8","Zen: Intergalactic Ninja",[],"Konami","Konami",{"NA":1993,"EU":1995},false,1993],
["gb-e43137a12f0053","Zettai Muteki Raijin-Oh",[],"","Tomy",{"JP":1991},false,1991],
["gb-82e4984504e293","Zoids Densetsu",[],"Nova Games","Tomy",{"JP":1990},false,1990],
["gb-b2e1fa41565376","Zool: Ninja of the \"Nth\" Dimension",[],"Gremlin Graphics","GameTek NA Gremlin Graphics EU",{"NA":1993,"EU":1994},false,1993],
["gb-8658d2af4a2895","Zoop",[],"Hookstone","Viacom New Media NA/EU Yanoman JP",{"JP":1997,"NA":1995,"EU":1995},false,1995],
["gbc-0f8dbf015391e4","102 Dalmatians: Puppies to the Rescue",[],"Digital Eclipse","Activision",{"NA":2000,"EU":2000},false,2000],
["gbc-8d349c405f8f69","3D Pocket Pool",[],"Aardvark Software","Virgin Interactive",{"EU":2001},false,2001],
["gbc-95adbdb24f6502","3-D Ultra Pinball: Thrillride",[],"Left Field Productions","Sierra On-Line",{"NA":2000},false,2000],
["gbc-0573d6aef9da7d","10 Pin Bowling",[],"Morning Star Multimedia","Majesco",{"NA":1999,"EU":1999},false,1999],
["gbc-7fb754c0792cd5","1942",[],"Digital Eclipse","Capcom",{"NA":2000,"EU":2001},false,2000],
["gbc-e9bb9e4ca1e006","720°",[],"Digital Eclipse","Midway",{"NA":2000,"EU":2000},true,2000],
["gbc-af9d7f0d6e635e","Action Man: Search for Base X",[],"Natsume Co., Ltd.","THQ",{"NA":2001,"EU":2001},false,2001],
["gbc-7e60502b4a4102","The Adventures of the Smurfs",[],"Infogrames","Infogrames",{"EU":2001},false,2001],
["gbc-aed8a2a1e256c7","AirForce Delta",["Deadly Skies"],"Climax","Konami",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-255c133be7a5d1","Aladdin",[],"Crawfish Interactive","Ubi Soft",{"NA":2000,"EU":2000},false,2000],
["gbc-473be038f7e36e","Alfred's Adventure",[],"Möbius Entertainment","Sales Curve Interactive",{"EU":2000},false,2000],
["gbc-8905c627f0e644","Alice in Wonderland",[],"Digital Eclipse","Nintendo",{"NA":2000,"EU":2001},false,2000],
["gbc-f1dccb26353e0c","Aliens: Thanatos Encounter",[],"Crawfish Interactive","THQ",{"NA":2001,"EU":2001},false,2001],
["gbc-01ed84ef9a0f7a","All-Star Baseball 2000",[],"Realtime Associates","Acclaim Sports",{"NA":2000,"EU":2000},false,2000],
["gbc-d0f1f25c0bf9e7","All-Star Baseball 2001",[],"KnowWonder","Acclaim Sports",{"NA":2000},false,2000],
["gbc-340d6489ca2c6c","All Star Tennis 2000",[],"Smart Dog","Ubi Soft",{"EU":1999},true,1999],
["gbc-220dd7e309ff19","Alone in the Dark: The New Nightmare",[],"Pocket Studios","Infogrames",{"NA":2001,"EU":2001},false,2001],
["gbc-ff33c31a5b8bce","Animal Breeder 3",[],"J-Wing","J-Wing",{"JP":1999},true,1999],
["gbc-08a364d42d415c","Animal Breeder 4",[],"J-Wing","J-Wing",{"JP":2001},false,2001],
["gbc-a10a11191b3fba","Animastar GB",[],"Aki Corp.","Media Factory",{"JP":2001},false,2001],
["gbc-0f341b6edd942c","Animorphs",[],"Runny-Fun","Ubi Soft",{"NA":2000,"EU":2000},false,2000],
["gbc-fd275add061543","Antz",[],"CLCE & Planet","Infogrames",{"NA":1999,"EU":1999},true,1999],
["gbc-eae5a9bc74441b","Antz Racing",[],"RFX Interactive","Acclaim Entertainment NA Electronic Arts EU",{"NA":2001,"EU":2001},false,2001],
["gbc-924fa4ed0e198e","Antz World Sportz",[],"M4 Limited","Light and Shadow Production",{"EU":2001},false,2001],
["gbc-7652e19de18055","AquaLife",[],"Tamsoft","Tamsoft",{"JP":1999},true,1999],
["gbc-89df9b52754c0e","Arle no Bouken: Mahou no Jewel",[],"Compile","Compile",{"JP":2000},true,2000],
["gbc-17d927a741c410","Armada F/X Racers",[],"Metro3D","Metro3D",{"NA":2000},false,2000],
["gbc-1446d9ddb8d8a2","Armorines: Project S.W.A.R.M.",[],"Neon Software","Acclaim Entertainment",{"NA":1999,"EU":2000},false,1999],
["gbc-488c6db948509b","Army Men",[],"Digital Eclipse","The 3DO Company",{"NA":2000,"EU":2000},false,2000],
["gbc-624e40242a22b7","Army Men 2",[],"Digital Eclipse","The 3DO Company",{"NA":2000,"EU":2000},false,2000],
["gbc-a1446622793f04","Army Men: Air Combat",[],"Fluid Studios","The 3DO Company",{"NA":2000,"EU":2000},false,2000],
["gbc-3cb52467c73e40","Army Men: Sarge's Heroes 2",[],"Game Brains","The 3DO Company",{"NA":2000,"EU":2000},false,2000],
["gbc-885b8bf8c0a1bb","Arthur's Absolutely Fun Day!",[],"Magnin & Associates","The Learning Company Mattel Interactive",{"NA":2000,"EU":2000},false,2000],
["gbc-3008fb4ce6249f","Astérix: Search for Dogmatix",["Astérix: Auf Der Suche Nach Idefix"],"Rebellion","Infogrames",{"EU":2000},false,2000],
["gbc-bf57a29a07eb0e","Astérix & Obelix",[],"Bit Managers","Infogrames",{"EU":1999},false,1999],
["gbc-25a4b8c9619986","Astérix & Obélix vs. Caesar",[],"Cryo Interactive","Cryo Interactive",{"EU":2000},true,2000],
["gbc-f53d15b5032dc3","Asteroids",[],"Syrox Developments","Activision",{"NA":1999,"EU":1999},true,1999],
["gbc-03913f72c5c71d","Atlantis: The Lost Empire",[],"Eurocom","THQ",{"NA":2001,"EU":2001},false,2001],
["gbc-ddc5bea7be0741","Austin Powers: Oh, Behave!",[],"Tarantula Studios","Rockstar Games",{"NA":2000,"EU":2000},false,2000],
["gbc-002f98354e8b06","Austin Powers: Welcome to My Underground Lair!",[],"Tarantula Studios","Rockstar Games",{"NA":2000,"EU":2000},false,2000],
["gbc-0137d88d5030c9","Azarashi Sentai Inazuma: Doki Doki Daisakusen!?",[],"Omega Products","Omega Products",{"JP":2002},false,2002],
["gbc-7c6a08de72a908","Azure Dreams",["Other Life: Azure Dreams"],"Konami","Konami",{"JP":1999,"NA":2000,"EU":2000},true,1999],
["gbc-8586cfefa033c1","B-Daman Bakugaiden: Victory e no Michi",[],"C.P. Brain","Media Factory",{"JP":1999},true,1999],
["gbc-44815dcab2eb08","B-Daman Bakugaiden V: Final Mega Tune",[],"Media Factory","Media Factory",{"JP":2000},false,2000],
["gbc-ae039ef3432a4b","Babe and Friends",[],"Aqua Pacific","Crave Entertainment",{"NA":1999,"EU":1999},true,1999],
["gbc-8b396a9b53b0d0","Baby Felix: Halloween",[],"Bit Managers","Light and Shadow Production",{"EU":2001},false,2001],
["gbc-1e655ab47673e1","Backgammon",[],"Altron","JVC Music Europe EU Altron JP",{"JP":1999,"EU":2000},true,1999],
["gbc-3ccbdd79db7f87","Bad Batsumaru: Robo Battle",[],"TOSE","Imagineer",{"JP":2001},false,2001],
["gbc-7f94a3f17f3d6a","Bakukyuu Renpatsu!! Super B-Daman: Gekitan! Rising Valkyrie!",[],"Alpha Unit","Takara",{"JP":2000},true,2000],
["gbc-09d39edbb85e90","Bakusou Dekotora Densetsu GB Special: Otoko Dokyou no Tenka Touitsu",[],"KID","KID",{"JP":2000},false,2000],
["gbc-74607297319ebd","Bakuten Shoot Beyblade",[],"Broccoli","Hudson Soft",{"JP":2001},false,2001],
["gbc-10db06f6e50e84","Ballistic",["Puzz Loop"],"Mitchell Corporation","Infogrames NA Capcom JP",{"JP":2000,"NA":2000},true,2000],
["gbc-b10828b5f3c677","Balloon Fight GB",[],"Pax Softonica","Nintendo",{"JP":2000},true,2000],
["gbc-4335f195ff05cf","Barbie: Fashion Pack Games",[],"Hyperspace Cowgirls","Mattel Interactive",{"NA":2000,"EU":2000},true,2000],
["gbc-6a4e531a080f52","Barbie: Magic Genie Adventure",[],"Vicarious Visions","Mattel Interactive",{"NA":2000},false,2000],
["gbc-cc9af7aef241b2","Barbie: Ocean Discovery",[],"Realtime Associates","Mattel Interactive",{"NA":1999,"EU":1999},true,1999],
["gbc-d8c8313429df5b","Barbie: Pet Rescue",["Barbie: Pet Patrol"],"HotGen","Vivendi Universal Interactive Publishing",{"NA":2001,"EU":2001},false,2001],
["gbc-df8bb0e9b4f532","Barcode Taisen Bardigun",[],"Graphic Research","Tamsoft",{"JP":1999},true,1999],
["gbc-fce87f90514267","Bass Masters Classic",[],"Natsume Co., Ltd.","THQ",{"NA":1999,"EU":1999},true,1999],
["gbc-feadc84d0e9f9f","Batman: Chaos in Gotham",[],"Digital Eclipse","Ubi Soft",{"NA":2001,"EU":2001},false,2001],
["gbc-21221fc5c8657a","Batman Beyond: Return of the Joker",["Batman of the Future: Return of the Joker"],"Kemco","Ubi Soft",{"NA":2000,"EU":2000},false,2000],
["gbc-792949457ea4f5","Battleship",[],"Pack-In-Video","Majesco",{"NA":1999,"EU":1999},true,1999],
["gbc-8489f809f0d02c","BattleTanx",[],"Lucky Chicken Games","3DO",{"NA":2000,"EU":2000},false,2000],
["gbc-2478387aaa800d","Beatmania GB",[],"Konami","Konami",{"JP":1999},true,1999],
["gbc-c9141276a8a710","Beatmania GB2: GotchaMix",[],"Konami","Konami",{"JP":1999},true,1999],
["gbc-a55295b3b04df2","Beatmania GB: GotchaMix 2",[],"Konami","Konami",{"JP":2000},false,2000],
["gbc-fc167bda901f28","Beauty and the Beast: A Board Game Adventure",[],"Left Field Productions","Nintendo",{"NA":1999,"EU":1999},true,1999],
["gbc-771c694fe620dc","Benjamin Blümchen: Ein Verrückter Tag im Zoo",[],"BVM Produktion","Kiddinx",{"EU":2001},false,2001],
["gbc-aa0bd873445af9","Beyblade: Fighting Tournament",[],"Hudson Soft","Hudson Soft",{"JP":2000},false,2000],
["gbc-282acbbe94ac4c","Bibi Blocksberg: Im Bann Der Hexenkugel",[],"BVM Produktion","Kiddinx",{"EU":2001},false,2001],
["gbc-d350f51c9ac8d4","Bibi und Tina: Fohlen \"Felix\" in Gefahr",[],"BVM Produktion","Kiddinx",{"EU":2002},false,2002],
["gbc-e527aa00db1d08","Bikkuriman 2000: Charging Card GB",[],"Imagineer","Imagineer",{"JP":2000},true,2000],
["gbc-16738451199911","Billy Bob's Huntin'-n-Fishin'",[],"Saffire","Midway",{"NA":1999,"EU":1999},false,1999],
["gbc-0ef175fbc01546","Bionic Commando: Elite Forces",[],"Nintendo Software Technology","Nintendo",{"NA":2000,"EU":null},false,2000],
["gbc-524ca68d209758","Black Bass: Lure Fishing",[],"Hot-B","Majesco",{"NA":1999,"EU":1999},true,1999],
["gbc-63e65aa91b893a","The Black Onyx",[],"Atelier Double","Taito",{"JP":1999},false,1999],
["gbc-b300137c3d8c1e","Blade",[],"HAL Laboratory","Activision",{"NA":2000,"EU":2000},false,2000],
["gbc-b2f24f894782f8","Blaster Master: Enemy Below",["Meta Fight EX"],"Sunsoft","Sunsoft",{"JP":2000,"NA":2000,"EU":2000},true,2000],
["gbc-77f69588a19e99","Blue's Clues: Blue's Alphabet Book",[],"Vicarious Visions","Mattel Interactive",{"NA":2001},false,2001],
["gbc-4befceb2cc6c8b","Boarder Zone",["Supreme Snowboarding"],"Software Creations","Infogrames",{"NA":1999,"EU":1999},false,1999],
["gbc-4d67973b34953d","Bob et Bobette: Les Dompteurs du Temps",[],"Engine Software","Witan Entertainment",{"EU":2001},false,2001],
["gbc-1de2f354a1201e","Bob the Builder: Fix It Fun!",[],"Tiertex","BBC Multimedia EU THQ NA",{"NA":2001,"EU":2000},false,2001],
["gbc-698933068e2aec","Boku no Camp Jou",[],"D-1000 Project","Naxat Soft",{"JP":2000},false,2000],
["gbc-72dd281125ed79","Bomberman Max: Blue Champion",["Bomberman Max: Hikari no Yuusha"],"Hudson Soft","Vatical Entertainment Hudson Soft JP",{"JP":1999,"NA":2000},false,1999],
["gbc-e22c80d0fc2af1","Bomberman Max: Red Challenger",["Bomberman Max: Yami no Senshi"],"Hudson Soft","Vatical Entertainment Hudson Soft JP",{"JP":1999,"NA":2000},false,1999],
["gbc-f4f61ba898befa","Bomberman Quest",[],"Hudson Soft","Electro Brain Hudson Soft JP Virgin Interactive EU",{"JP":1998,"NA":1999,"EU":1999},true,1998],
["gbc-34ea097f893b10","Bomberman Selection",[],"Hudson Soft","Jupiter Corp.",{"JP":null},false,2003],
["gbc-7fbfeecaaabd66","Bouken! Dondoko Shima",[],"D-1000 Project","Global A Entertainment",{"JP":2002},false,2002],
["gbc-b24bdedf2dabe8","Brave Saga Shinshou Astaria",[],"Takara","Takara",{"JP":2001},false,2001],
["gbc-e9c42c807b89aa","Buffy the Vampire Slayer",[],"Game Brains","THQ",{"NA":2000,"EU":2000},false,2000],
["gbc-8262c05ad291b2","Bugs Bunny: Crazy Castle 3",[],"Kemco","Nintendo Kemco JP",{"JP":1999,"NA":1999,"EU":1999},true,1999],
["gbc-1e8e27882b4ad4","Bugs Bunny in Crazy Castle 4",[],"Kemco","Kemco",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-4d476a5365c9a8","A Bug's Life",[],"Tiertex Design Studios","THQ NA Activision EU",{"NA":1998,"EU":1999},true,1998],
["gbc-2c38fe148513e2","Buzz Lightyear of Star Command",[],"Traveller's Tales","Activision",{"NA":2000,"EU":2001},false,2000],
["gbc-8d76838c60cbe5","Burger Burger Pocket: Hamburger Simulation",[],"Biox","Gaps Inc.",{"JP":1999},true,1999],
["gbc-cdbc1984e2690b","Burger Paradise International",[],"Biox","Gaps Inc.",{"JP":2000},false,2000],
["gbc-7590af67a03bf3","Bust-A-Move 4",["Puzzle Bobble 4"],"Crawfish Interactive","Club Acclaim Altron JP",{"JP":2000,"NA":1999,"EU":1999},true,2000],
["gbc-cb41920283a73a","Bust-A-Move Millennium",["Puzzle Bobble Millennium"],"Dreams Co., Ltd.","Club Acclaim Altron JP",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-ab16bda76d6810","Caesars Palace II",[],"RuneCraft Ltd.","Interplay Entertainment",{"NA":1999,"EU":1999},false,1999],
["gbc-8646795d1049aa","Cannon Fodder",[],"Codemasters","Codemasters",{"NA":2000,"EU":2000},false,2000],
["gbc-f553131218db3a","Cardcaptor Sakura: Itsumo Sakura-chan to Issho!",[],"M²TO","M²TO",{"JP":1999},true,1999],
["gbc-8e358cfa791f57","Cardcaptor Sakura: Tomoeda Shougakkou Daiundoukai",[],"M²TO","M²TO",{"JP":2000},false,2000],
["gbc-92035b437d5a63","Carl Lewis Athletics 2000",[],"Planet Interactive","Ubi Soft",{"EU":2000},false,2000],
["gbc-90d108b1ce2f85","Carmageddon",[],"Aqua Pacific","Titus Software NA Sales Curve Interactive EU",{"NA":2000,"EU":2000},false,2000],
["gbc-57d96f829f4d29","Casper",[],"G3 Interactive","Interplay Entertainment",{"NA":2000},false,2000],
["gbc-dd8867a9bb2aeb","Catwoman",[],"Kemco","Kemco",{"NA":1999,"EU":2000},false,1999],
["gbc-705667fb0deced","Catz",[],"Saffire","Mindscape",{"NA":1999,"EU":1999},false,1999],
["gbc-49f0912530be88","Centipede",[],"Accolade","Majesco",{"NA":1998,"EU":1998},true,1998],
["gbc-f901cd48e80eaa","Championship Motocross 2001 Featuring Ricky Carmichael",[],"Tiertex","THQ",{"NA":2000},false,2000],
["gbc-af17c168c4504d","Chase H.Q.: Secret Police",["Taito Memorial: Chase H.Q."],"Dreams Co., Ltd.","Metro3D NA Gaga Communications Inc. EU Jorudan JP",{"JP":2000,"NA":2000,"EU":2000},true,2000],
["gbc-7e664f912998e1","Checkmate",[],"Altron","Altron",{"JP":1999},true,1999],
["gbc-9bf91f95bbe6fc","Chee-Chai Alien",[],"Creatures, Inc.","Creatures, Inc.",{"JP":2001},false,2001],
["gbc-c8cf1fb6c61827","Chessmaster",[],"Park Place Productions","Mindscape",{"NA":1999,"EU":1999},true,1999],
["gbc-568a0b6bc1fe84","Chi to Ase to Namida no Koukou Yakyuu",[],"J-Wing","J-Wing",{"JP":1999},false,1999],
["gbc-5904fce4093218","Chibi Maruko-chan: Go Chounai Minna de Game Da Yo!",[],"Epoch","Epoch",{"JP":2001},false,2001],
["gbc-7f57e32dcfc4fb","Chicken Run",[],"Blitz Games","THQ",{"NA":2000,"EU":2000},false,2000],
["gbc-0eb1cb512845d7","Choro Q Hyper GB",[],"Electronics Application","Takara",{"JP":1999},false,1999],
["gbc-2502226bbbbd41","Chou Gals! Kotobuki Ran",[],"Konami","Konami",{"JP":2001},false,2001],
["gbc-417c606774ce1b","Chou Gals! Kotobuki Ran 2: Miracle Getting",[],"Konami","Konami",{"JP":2002},false,2002],
["gbc-762a9d9ea41b8a","Classic Bubble Bobble",["Taito Memorial: Bubble Bobble"],"Dreams Co., Ltd.","Metro3D NA Gaga Communications Inc. EU Jorudan JP",{"JP":2000,"NA":1999,"EU":1999},true,1999],
["gbc-741161c224850f","Colin McRae Rally",[],"Spellbound Entertainment","THQ",{"EU":2001},false,2001],
["gbc-31eadc30974ce2","Columns GB: Tezuka Ozamu Characters",[],"Game Studio","Media Factory",{"JP":1999},true,1999],
["gbc-dfe64ffe879e47","Command Master",[],"Brain Dock","Enix",{"JP":2000},false,2000],
["gbc-6ae4d2e505c005","Commander Keen",[],"David A. Palmer Productions","Activision",{"NA":2001,"EU":2001},false,2001],
["gbc-dd23725f239d7e","Conker's Pocket Tales",[],"Rare","Rare",{"NA":1999,"EU":1999},true,1999],
["gbc-b5c4b45ae49c21","Cool Bricks",[],"Freestylez","Sales Curve Interactive",{"EU":1999},false,1999],
["gbc-1acb5d8e423868","Croc",[],"Virtucraft","THQ",{"NA":2000,"EU":2000},false,2000],
["gbc-e9110e98dfb973","Croc 2",[],"Natsume Co., Ltd.","THQ",{"NA":2001,"EU":2001},false,2001],
["gbc-f197d3a6caf0a3","Cross Hunter: Monster Hunter Version",[],"Game Village","Game Village",{"JP":2001},false,2001],
["gbc-9831baacac3826","Cross Hunter: Treasure Hunter Version",[],"Game Village","Game Village",{"JP":2001},false,2001],
["gbc-f3eabe905e15ca","Cross Hunter: X Hunter Version",[],"Game Village","Game Village",{"JP":2001},false,2001],
["gbc-0129bc14429f60","Cruis'n Exotica",[],"Crawfish Interactive","Midway",{"NA":2000},false,2000],
["gbc-4e1173ba32dab6","Crystalis",[],"Nintendo Software Technology","Nintendo",{"NA":2000},false,2000],
["gbc-422cfadf86a3c6","Cubix: Robots for Everyone - Race 'N Robots",[],"Blitz Games","The 3DO Company",{"NA":null},false,2001],
["gbc-253979ad7f2d84","CyberTiger",[],"Xantera","Electronic Arts",{"NA":2000,"EU":2000},false,2000],
["gbc-507dd06092d048","Cyborg Kuro-chan: Devil Fukkatsu!!",[],"Konami","Konami",{"JP":2000},false,2000],
["gbc-7a55f891e9c5d2","Cyborg Kuro-chan 2: White Woods no Gyakushuu",[],"Konami","Konami",{"JP":2000},false,2000],
["gbc-ff1b8be3ca4430","Daa! Daa! Daa! Totsuzen ★ Card de Battle de Uranai!?",[],"Video System","Video System",{"JP":2000},false,2000],
["gbc-fb9c5f70015231","Daffy Duck: Fowl Play",["Daffy Duck: Auf Schatzsuche","Daffy Duck: Subette Koronde Ookanemochi"],"Sunsoft","Sunsoft",{"JP":2000,"NA":1999,"EU":2000},true,2000],
["gbc-cbd8fa7e841869","Daikaijuu Monogatari: The Miracle of the Zone II",[],"Birthday","Hudson Soft",{"JP":1999},true,1999],
["gbc-160c60765717d1","Daiku no Gen-san: Kachikachi no Tonkachi ga Kachi",[],"Biox","Gaps Inc.",{"JP":2000},true,2000],
["gbc-ecd1cf48b535e9","Dance Dance Revolution GB",[],"KCET","Konami",{"JP":2000},false,2000],
["gbc-6a1a2b3790a97d","Dance Dance Revolution GB: Disney Mix",[],"KCET","Konami",{"JP":2001},false,2001],
["gbc-d5deed8554523f","Dance Dance Revolution GB2",[],"KCET","Konami",{"JP":2000},false,2000],
["gbc-029d8ed917524d","Dance Dance Revolution GB3",[],"KCET","Konami",{"JP":2001},false,2001],
["gbc-6c4b15ae5f8c67","Dancing Furby",[],"TOSE","Tomy Corporation",{"JP":1999},true,1999],
["gbc-6c9250685a086f","Das Geheimnis der Happy Hippo-Insel",[],"Kritzelkratz 3000","JoWooD Productions",{"EU":null},false,2001],
["gbc-3bdd02666fef1b","Data-Navi Pro Yakyuu",[],"Now Production","Nowpro",{"JP":2000},false,2000],
["gbc-113c380a8827a3","Data-Navi Pro Yakyuu 2",[],"Now Production","Nowpro",{"JP":2001},false,2001],
["gbc-cc58fe4e9840ab","Dave Mirra Freestyle BMX",[],"Neon Studios","Acclaim Max Sports",{"NA":2000,"EU":2000},false,2000],
["gbc-a1611a3c596f5c","David Beckham Soccer",[],"Yoyo Entertainment","Rage Software",{"EU":2002},false,2002],
["gbc-ab391f2382a785","David O'Leary's Total Soccer 2000",[],"Exient Entertainment","Ubi Soft",{"EU":2000},false,2000],
["gbc-2040172f03a4dd","Dear Daniel no Sweet Adventure: Kitty-chan o Sagashite",[],"TOSE","Imagineer",{"JP":2000},true,2000],
["gbc-6e6b3ba3dc00e3","Deer Hunter",[],"Morning Star Multimedia","Vatical Entertainment",{"NA":1999},false,1999],
["gbc-8204a51685b6d7","Déjà Vu I&II: The Casebooks of Ace Harding",["Deja Vu I&II"],"Infinite Ventures","Vatical Entertainment NA Kemco JP",{"JP":1999,"NA":1999},false,1999],
["gbc-3ead2755278c88","Dejiko no Mahjong Party",[],"Broccoli","King Records",{"JP":2000},false,2000],
["gbc-2629752f795c80","Denki Blocks",[],"Denki","Rage Software",{"EU":2001},false,2001],
["gbc-b6eeaa8c1b45ce","Densha de Go!",[],"Taito","CyberFront",{"JP":1999},false,1999],
["gbc-7ce15d265b4b4d","Densha de Go! 2",[],"Taito","CyberFront",{"JP":2000},false,2000],
["gbc-46d88f548d7bbf","Die Maus",[],"Bit Managers","Infogrames",{"EU":1999},false,1999],
["gbc-977183d74755e9","Die Maus: Verrueckte Olympiade",[],"Neon Studios","Infogrames",{"EU":2001},false,2001],
["gbc-6875cfe559d442","Die Original Moorhuhn Jagd",[],"Nival Interactive","Ravensburger Interactive Media",{"EU":2000},false,2000],
["gbc-cf529e668819b3","Dino Breeder 3: Gaia Fukkatsu",[],"J-Wing","J-Wing",{"JP":1999},true,1999],
["gbc-ca89820571f697","Dino Breeder 4",[],"J-Wing","J-Wing",{"JP":2000},true,2000],
["gbc-bc6435e5ee1f97","Dinosaur",[],"Digital Eclipse","Ubi Soft",{"NA":2000,"EU":2000},false,2000],
["gbc-ff54bcbf69ad1c","Dinosaur'us",[],"RFX Interactive","Electronic Arts",{"EU":2001},false,2001],
["gbc-eedb5f26269371","Diva Starz: Mall Mania",[],"Digital Eclipse","Vivendi Universal Interactive Publishing",{"NA":2001,"EU":null},false,2001],
["gbc-52522ded0138c5","Dogz",[],"Saffire","Mindscape",{"NA":1999,"EU":2000},false,1999],
["gbc-dc21d40735f4b9","Dokapon?! Millennium Quest",[],"Asmik Ace","Asmik Ace",{"JP":2000},true,2000],
["gbc-629325e11c3c81","Doki Doki Densetsu: Mahoujin Guruguru",[],"Tamtam","Enix",{"JP":2000},false,2000],
["gbc-5d780b6477fe9f","Doki Doki Sasete!!",[],"Victor Interactive Software","Victor Interactive Software",{"JP":2001},false,2001],
["gbc-728245ca2b2dd3","Donald Duck: Goin' Quackers",["Donald Duck: Quack Attack","Donald Duck: Daisy o Tsukue!"],"Ubi Soft Milan","Ubi Soft",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-69a0c55de9d3a3","Donkey Kong Country",[],"Rare","Nintendo",{"JP":2001,"NA":2000,"EU":2000},false,2000],
["gbc-0ec297b14cd7f8","Donkey Kong GB: Dinky Kong & Dixie Kong",[],"Rare","Nintendo",{"JP":2000},false,2000],
["gbc-4962c152862b96","Doraemon: Aruke Aruke Labyrinth",[],"Epoch","Epoch",{"JP":1999},true,1999],
["gbc-1030c2c04c3331","Doraemon: Kimi to Pet no Monogatari",[],"Epoch","Epoch",{"JP":2001},true,2001],
["gbc-60303444ddc633","Doraemon Kart 2",[],"Epoch","Epoch",{"JP":1999},true,1999],
["gbc-b177872fac3438","Doraemon Memories: Nobita no Omoide Daibouken",[],"Epoch","Epoch",{"JP":2000},true,2000],
["gbc-0f4407a6601364","Doraemon no Quiz Boy",[],"Shogakukan","Shogakukan",{"JP":2000},false,2000],
["gbc-f13f377c1d768a","Doraemon no Quiz Boy 2",[],"Shogakukan","Shogakukan",{"JP":2002},false,2002],
["gbc-109e4831496e1a","Doraemon no Study Boy: Gakushuu Kanji Game",[],"Shogakukan","Shogakukan",{"JP":2001},false,2001],
["gbc-c8ba795a8d99b6","Doraemon no Study Boy: Kanji Yomikaki Master",[],"Shogakukan","Shogakukan",{"JP":2003},false,2003],
["gbc-39bab913a0b093","Doraemon no Study Boy: Kuku Game",[],"Shogakukan","Shogakukan",{"JP":2000},false,2000],
["gbc-203eacd37f332e","Doug's Big Game",[],"Magellan Interactive","NewKidCo NA Ubi Soft EU",{"NA":2000,"EU":2001},false,2000],
["gbc-73c16e6e193d7c","Dr. Rin ni Kiitemite!: Koi no Rin Fuusui",[],"Will","Hudson Soft",{"JP":2002},false,2002],
["gbc-bdb4eadf7dafdd","Dracula: Crazy Vampire",[],"Planet Interactive","DreamCatcher Interactive NA Cryo Interactive EU",{"NA":2001,"EU":2001},false,2001],
["gbc-6298f798b53c44","Dragon Ball Z: Legendary Super Warriors",["Dragon Ball Z: Densetsu no Chou Senshi-tachi"],"Banpresto","Infogrames NA/EU Banpresto JP",{"JP":2002,"NA":2002,"EU":2002},false,2002],
["gbc-4f083799af0b7b","Dragon Dance",["Pocket Color Block"],"Natsume Co., Ltd.","Crave Entertainment NA/EU Bottom Up JP",{"JP":1998,"NA":2000,"EU":2000},true,1998],
["gbc-1c004845926289","Dragon Tales: Dragon Adventures",[],"Handheld Games","NewKidCo",{"NA":2001},false,2001],
["gbc-0c9f6844fc6a62","Dragon Tales: Dragon Wings",[],"Zed Two Limited","NewKidCo NA Ubi Soft EU",{"NA":2000,"EU":2000},false,2000],
["gbc-ac732fb0c40206","Dragon Warrior I & II",["Dragon Quest I & II"],"TOSE","Enix",{"JP":1999,"NA":2000},true,1999],
["gbc-92668d4d7f5786","Dragon Warrior III",["Dragon Quest III"],"TOSE","Enix",{"JP":2000,"NA":2001},false,2000],
["gbc-fadaba628c214c","Dragon Warrior Monsters",["Dragon Quest Monsters: Terry no Wonderland"],"TOSE","Eidos Interactive NA/EU Enix JP",{"JP":1998,"NA":2000,"EU":2000},true,1998],
["gbc-50d98a5a0f6a48","Dragon Warrior Monsters 2: Cobi's Journey",["Dragon Quest Monsters 2: Malta no Fushigina Kagi - Ruka no Tabidachi"],"TOSE","Enix",{"JP":2001,"NA":2001},true,2001],
["gbc-b6f68bf1b87b77","Dragon Warrior Monsters 2: Tara's Adventure",["Dragon Quest Monsters 2: Malta no Fushigina Kagi - Iru no Bouken"],"TOSE","Enix",{"JP":2001,"NA":2001},true,2001],
["gbc-de5fc49b699ce3","Dragon's Lair",[],"Digital Eclipse","Capcom",{"NA":2001,"EU":2001},false,2001],
["gbc-0a6989f4207a08","Driver: You Are the Wheelman",["Driver"],"Crawfish Interactive","Infogrames",{"NA":2000,"EU":2001},false,2000],
["gbc-361ed6c5efeae6","Dropzone",[],"Awesome Developments","Acclaim Entertainment",{"EU":1999},true,1999],
["gbc-65f84974d4bbca","DT: Lords of Genomes",[],"Game Studio","Media Factory",{"JP":2001},true,2001],
["gbc-97fac395bd827b","Duke Nukem",[],"Torus Games","GT Interactive",{"NA":1999,"EU":1999},false,1999],
["gbc-8a39697e8ea4b7","The Dukes of Hazzard: Racing for Home",["The Dukes of Hazzard"],"Spellbound Entertainment","SouthPeak Interactive NA Ubi Soft EU",{"NA":2000,"EU":2000},false,2000],
["gbc-b1394ca237ce29","Dungeon Savior",[],"J-Wing","J-Wing",{"JP":2000},true,2000],
["gbc-a7158a2d61d3fc","DX Jinsei Game",[],"Takara","Takara",{"JP":2001},false,2001],
["gbc-a0550ccc4571f9","DX Monopoly GB",[],"Takara","Takara",{"JP":2000},true,2000],
["gbc-648f4f6f513c6b","E.T. The Extra-Terrestrial and the Cosmic Garden",[],"Zed Two Limited","NewKidCo",{"NA":2002,"EU":2002},false,2002],
["gbc-532ae9780b71dc","E.T. The Extra-Terrestrial: Digital Companion",[],"Powerhead Games","NewKidCo",{"NA":2001},false,2001],
["gbc-aaed1546e7106b","E.T. The Extra-Terrestrial: Escape from Planet Earth",["E.T. The Extra-Terrestrial: The 20th Anniversary"],"Saffire","NewKidCo NA Ubi Soft EU",{"NA":2001,"EU":2002},false,2001],
["gbc-03286d3d858016","Earthworm Jim: Menace 2 the Galaxy",[],"David A. Palmer Productions","Crave Entertainment",{"NA":1999,"EU":1999},true,1999],
["gbc-621d1752f921e7","ECW Hardcore Revolution",[],"Crawfish Interactive","Acclaim Entertainment",{"NA":2000,"EU":2000},false,2000],
["gbc-b1a8e3c6094f5b","Elevator Action EX JP",["Elevator Action","Dexter's Laboratory: Robot Rampage"],"Altron","Taito JP TDK Mediactive EU BAM! Entertainment NA",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-796ceb9198ac2f","Elie no Atelier GB",[],"TOSE","Imagineer",{"JP":2000},true,2000],
["gbc-95ef7cb78287a6","The Emperor's New Groove",[],"Sandbox Studios","Ubi Soft",{"NA":2000,"EU":2001},false,2000],
["gbc-fdaded32096786","ESPN International Track & Field",["International Track & Field: Summer Games","Ganbare Nippon! Olympic 2000"],"Konami","Konami",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-dd5909df2fb031","ESPN National Hockey Night",[],"Konami","Konami",{"NA":2001},false,2001],
["gbc-31deb38d4643b0","Evel Knievel",[],"Tarantula Studios","Rockstar Games NA Take 2 Interactive EU",{"NA":1999,"EU":1999},true,1999],
["gbc-d47b2b1e88f9c5","Extreme Ghostbusters",[],"Magic Pockets","Light and Shadow Production",{"EU":2001},false,2001],
["gbc-2d6a297778a5fc","Extreme Sports with the Berenstain Bears",[],"Magnin & Associates","Sound Source Interactive",{"NA":2000,"EU":2000},false,2000],
["gbc-e08157f30b1637","The F.A. Premier League Stars 2001",[],"Krisalis Software","THQ",{"EU":2001},false,2001],
["gbc-d922b2e2f3c8dc","F1 Championship Season 2000",[],"Tiertex","EA Sports",{"EU":2000},false,2000],
["gbc-9c32f834cbe400","F1 Racing Championship",[],"Ubi Soft","Video System",{"EU":2000},false,2000],
["gbc-dafde02eb5af12","F-1 World Grand Prix",[],"Video System","Video System",{"JP":2000,"EU":2000},false,2000],
["gbc-01bdc68ff58c6d","F1 World Grand Prix II",[],"ITL","Konami NA/EU> Video System JP",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-0949d66a8a2406","F-18 Thunder Strike",[],"Morning Star Multimedia","Majesco NA Take 2 Interactive EU",{"NA":2000,"EU":2000},false,2000],
["gbc-824a3af4880012","Fairy Kitty no Kaiun Jiten: Yousei no Kuni no Uranai Shugyou",[],"TOSE","Imagineer",{"JP":1998},true,1998],
["gbc-45f4e48dea838c","Ferret Monogatari: Watashi no Okini Iri",[],"Culture Brain","Culture Brain",{"JP":2000},false,2000],
["gbc-183724d20d2587","FIFA 2000",[],"Tiertex","THQ NA EA Sports EU",{"NA":1999,"EU":1999},true,1999],
["gbc-3845c23bdd01ba","The Fish Files",[],"7th Sense","Microids",{"EU":2001},false,2001],
["gbc-b2086a6892b482","Fisher Price Rescue Heroes Fire Frenzy",[],"Engine Software","Mattel Interactive",{"NA":2000},false,2000],
["gbc-8f63bfede2a678","Fix & Foxi - Episode 1: Lupo",[],"Similis","Ravensburger Interactive Media",{"EU":2000},false,2000],
["gbc-667062ae2b4c8e","The Flintstones: Burgertime in Bedrock",[],"Conspiracy Entertainment","Classified Games NA Swing! Entertainment Media AG DE",{"NA":2001},false,2001],
["gbc-320202c4595545","Flipper & Lopaka",[],"Planet Interactive","Ubi Soft",{"EU":2001},false,2001],
["gbc-56541dc56a02f5","Force 21",[],"The Code Monkeys","Red Storm Entertainment",{"NA":2000},false,2000],
["gbc-b1e185d05ea532","Formula One 2000",[],"Tarantula Studios","Take 2 Interactive",{"NA":2000},false,2000],
["gbc-d80271c02fffcf","Fort Boyard",[],"Microids","Microids",{"EU":2001},false,2001],
["gbc-bfe87ccd636cdb","Frogger",[],"Morning Star Multimedia","Majesco",{"NA":1998,"EU":1997},true,1998],
["gbc-70576339528842","Frogger 2",[],"Game Titan","Hasbro Interactive",{"NA":2000},false,2000],
["gbc-8b544bce3d8325","From TV Animation One Piece: Yume no Luffy Kaizokudan Tanjou!",[],"Alpha Unit","Banpresto",{"JP":2001},true,2001],
["gbc-f5a41b2ce69cc9","From TV Animation One Piece: Maboroshi no Grand Line Boukenki!",[],"Alpha Unit","Banpresto",{"JP":2002},true,2002],
["gbc-d47b35696c97aa","Front Row",[],"KID","KID",{"JP":1999},false,1999],
["gbc-7296e2f4b27bc6","Fushigi no Dungeon: Fuurai no Shiren GB2: Sabaku no Majou",[],"ChunSoft","ChunSoft",{"JP":2001},false,2001],
["gbc-ea29fc0b7b3283","Gaia Master Duel: Card Attackers",[],"","Capcom",{"JP":2001},false,2001],
["gbc-c63e49078a8c0f","Gakkyuu Ou Yamazaki",[],"","Koei",{"JP":1999},true,1999],
["gbc-70518102aecee1","Gakuen Battle Fishers: Yoky Shiimono wa Tsure",[],"Konami","Konami",{"JP":2000},false,2000],
["gbc-b21bf4b1ee4311","Galaga: Destination Earth",[],"Pipe Dream Interactive","Hasbro Interactive",{"NA":2000},false,2000],
["gbc-c7ded544e22515","Game Boy Wars 2",[],"Hudson Soft","Hudson Soft",{"JP":1998},true,1998],
["gbc-56e27d84f63515","Game Boy Wars 3",[],"Hudson Soft","Hudson Soft",{"JP":2001},false,2001],
["gbc-675fb44827822c","Game Conveni 21",[],"","Starfish",{"JP":2000},true,2000],
["gbc-7199cb786d2682","Game & Watch Gallery 2",["Game Boy Gallery 3"],"TOSE","Nintendo",{"NA":1998,"EU":1998},true,1998],
["gbc-a1432442344a45","Game & Watch Gallery 3",["Game Boy Gallery 3","Game Boy Gallery 4"],"TOSE","Nintendo",{"JP":1999,"NA":1999,"EU":2000},true,1999],
["gbc-5a263d22582867","Ganbare Goemon: Mononoke Dōchū Tobidase Nabe-Bugyō!",[],"Konami","Konami",{"JP":1999},true,1999],
["gbc-7c98390033a1de","Ganbare Goemon: Seikūshi Dynamites Arawaru!!",[],"Konami","Konami",{"JP":2000},false,2000],
["gbc-ffc1a64e755378","Ganbare Goemon: Tengu-tou no Gyakushuu!",[],"TOSE","Konami",{"JP":1999},true,1999],
["gbc-c2d5c692a0b405","GB Harobots",[],"Sunrise Interactive","Sunrise Interactive",{"JP":2000},false,2000],
["gbc-ce3bfa77e9ccad","Gensoumaden Saiyuuki: Sabaku no Shikami",[],"","J-Wing",{"JP":2001},false,2001],
["gbc-de73da1b975fef","Gessou! Dangun Racer Onsoku Buster: Dangun Tama",[],"","Imagineer",{"JP":2001},false,2001],
["gbc-d97db64ff4d245","Get Mushi Club: Minna no Konchuu Daizukan",[],"Jaleco Entertainment","Jaleco Entertainment",{"JP":1999},true,1999],
["gbc-06033f8ea93f69","Gex: Enter the Gecko",[],"David A. Palmer Productions","Crave Entertainment NA Interplay Entertainment EU",{"NA":1998,"EU":1998},true,1998],
["gbc-fc8c762baa4105","Gex 3: Deep Pocket Gecko",["Gex 3: Deep Cover Gecko"],"David A. Palmer Productions","Eidos Interactive",{"NA":1999,"EU":2000},false,1999],
["gbc-c5e67ebe87a43f","Ghosts 'n Goblins",[],"Digital Eclipse","Capcom",{"NA":2000,"EU":2001},true,2000],
["gbc-1a596a091cc509","Gift",["Gifty"],"Cryo Interactive","Cryo Interactive",{"EU":2001},false,2001],
["gbc-7f10143679e7e8","Gobs of Games",["Games Frenzy"],"2N Productions","The 3DO Company",{"NA":2000,"EU":2000},false,2000],
["gbc-47e11b2ca11091","Godzilla: The Series",[],"Crawfish Interactive","Crave Entertainment",{"NA":1999,"EU":2000},true,1999],
["gbc-b189be524bc60d","Godzilla: The Series - Monster Wars",[],"Crawfish Interactive","Crave Entertainment",{"NA":2000,"EU":2000},false,2000],
["gbc-c6295afe9df1ed","Gold and Glory: The Road to El Dorado",[],"Planet Interactive","Ubi Soft",{"NA":2000,"EU":2000},false,2000],
["gbc-a6a83f5176a243","Golf Daisuki",[],"KID","KID",{"JP":1999},true,1999],
["gbc-c10ffd445dc66f","Golf Ou: The King of Golf",[],"Digital Kids","Digital Kids",{"JP":1999},true,1999],
["gbc-1723393de9c104","Gonta no Okiraku Daibouken",[],"","Lay-Up",{"JP":2000},false,2000],
["gbc-d85664bf3c1b63","Goraku Ou Tango!",[],"","J-Wing",{"JP":2000},true,2000],
["gbc-a6443b21b4ed4d","Grandia: Parallel Trippers",[],"Game Arts","Hudson Soft",{"JP":2000},false,2000],
["gbc-70241118731253","Grand Theft Auto",[],"Tarantula Studios","Rockstar Games",{"NA":1999,"EU":1999},true,1999],
["gbc-1ba62dca770b52","Grand Theft Auto 2",[],"Tarantula Studios","Rockstar Games",{"NA":2000,"EU":2000},false,2000],
["gbc-b8bccddf0118b3","Gran Duel: Shinki Dungeon no Hihou",[],"Studio VeX","Bottom Up",{"JP":1999},false,1999],
["gbc-c63be6745c4b97","The Great Battle Pocket",[],"Alpha Unit","Banpresto",{"JP":1999},true,1999],
["gbc-46c03353517845","Gremlins: Unleashed!",[],"Planet Interactive","Light and Shadow Production",{"EU":2001},false,2001],
["gbc-1e5f53aed10e97","The Grinch",[],"Konami","Konami",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-ef7d775ecb02c4","Guruguru Garakutas",[],"Multimedia Intelligence Transfer","Atlus",{"JP":1999},true,1999],
["gbc-6c3d64f57b5d4d","Guruguru Town Hanamaru-kun",[],"","J-Wing",{"JP":2001},false,2001],
["gbc-21b342bc57fc24","Gute Zeiten Schlechte Zeiten Quiz",[],"Software 2000","Software 2000",{"EU":null},false,2000],
["gbc-181c494ce492e7","Gyouten Ningen Batseelor: Doctor Guy no Yabou",[],"","Konami",{"JP":2001},false,2001],
["gbc-4f3ea458fc96d2","Halloween Racer",[],"Visual Impact","Microids",{"EU":1999},false,1999],
["gbc-d671ce690b14d4","Hamster Club",[],"Nekogumi","Jorudan",{"JP":1999},true,1999],
["gbc-0e2fa70cc08f15","Hamster Club 2",[],"Nekogumi","Jorudan",{"JP":2000},true,2000],
["gbc-bcff7ff925e61b","Hamster Club: Awasete Chuu",[],"Nekogumi","Jorudan",{"JP":2000},false,2000],
["gbc-61b7383643e370","Hamster Club: Oshiema Chuu",[],"Nekogumi","Jorudan",{"JP":2001},false,2001],
["gbc-aa80b294450403","Hamster Monogatari GB + Magi Ham Mahou no Shoujo",[],"","Culture Brain",{"JP":2002},false,2002],
["gbc-a27a707ddbac23","Hamster Paradise",[],"Shimada Kikaku","Atlus",{"JP":1999},true,1999],
["gbc-fdec5e724b9900","Hamster Paradise 2",[],"Digital Kids","Atlus",{"JP":2000},false,2000],
["gbc-5ecc02f702cce5","Hamster Paradise 3",[],"Digital Kids","Atlus",{"JP":2000},false,2000],
["gbc-a0224a9452a76d","Hamster Paradise 4",[],"Digital Kids","Atlus",{"JP":2001},false,2001],
["gbc-8eb71e9b7ca2e1","Hamtaro: Tomodachi Daisakusen Dechu",[],"Pax Softonica","Nintendo",{"JP":2000},false,2000],
["gbc-bd8b76b289beac","Hamtaro: Ham-Hams Unite!",["Tottoko Hamtaro 2: Hamchans Daishuugou Dechu"],"Pax Softonica","Nintendo",{"JP":2001,"NA":2002,"EU":2003},false,2001],
["gbc-6d393707cae5b9","Hanasaka Tenshi Tenten-kun no Beat Breaker",[],"ITL","Konami",{"JP":1999},true,1999],
["gbc-fed28ea28f56fa","Hana Yori Dango: Another Love Story",[],"","TDK Core",{"JP":2001},false,2001],
["gbc-26a76066a8f2b0","Hands of Time",[],"Mirage","Titus Software",{"NA":2001,"EU":2001},false,2001],
["gbc-3a1837cb165777","Harley-Davidson: Race Across America",[],"Running Dog Software","WizardWorks",{"NA":2000},false,2000],
["gbc-cc9a7516b7f9c2","Harry Potter and the Chamber of Secrets",[],"Griptonite Games","Electronic Arts",{"NA":2002,"EU":2002},false,2002],
["gbc-5dd8a7a90b5dbf","Harry Potter and the Philosopher's Stone",["Harry Potter and the Sorcerer's Stone","Harry Potter to Kenja no Ishi"],"Griptonite Games","Electronic Arts NA/EU EA Victor JP",{"JP":2001,"NA":2001,"EU":2001},false,2001],
["gbc-eb8f690cd05b3e","Harvest Moon GBC",["Harvest Moon GB"],"TOSE","Natsume Inc. NA Nintendo EU",{"NA":1999,"EU":1999},true,1999],
["gbc-b67fdae832da72","Harvest Moon 2 GBC",["Bokujo Monogatari 2 GB"],"Victor Interactive Software","Victor Interactive Software JP Natsume Inc. NA Ubi Soft EU",{"JP":1999,"NA":2000,"EU":2001},true,1999],
["gbc-2a2685c67fa06a","Harvest Moon 3 GBC",["Bokujo Monogatari GB3: Boy Meets Girl"],"Victor Interactive Software","Victor Interactive Software JP Natsume Inc. NA",{"JP":2000,"NA":2001},false,2000],
["gbc-4f8278880a9e1c","Hello Kitty's Cube Frenzy",[],"Torus Games","NewKidCo",{"NA":1999,"EU":2001},true,1999],
["gbc-f9783f1bcad7e1","Hello Kitty no Beads Koubou",[],"","Imagineer",{"JP":1999},true,1999],
["gbc-d08b8d29a273c2","Hello Kitty no Happy House",[],"","MTO",{"JP":2002},false,2002],
["gbc-f8fdac5bdffb69","Hello Kitty no Magical Museum",[],"Atelier Double","Imagineer",{"JP":1999},true,1999],
["gbc-482e0d258cf0bf","Hello Kitty no Sweet Adventure: Daniel-kun ni Aitai",[],"TOSE","Imagineer",{"JP":2000},true,2000],
["gbc-114590eee5d48a","Hello Kitty to Dear Daniel no Dream Adventure",[],"TOSE","Imagineer",{"JP":2001},false,2001],
["gbc-8d881da14311e0","Hercules: The Legendary Journeys",[],"Titus Software","Titus Software",{"EU":2001},false,2001],
["gbc-7006e971142c6a","Heroes of Might and Magic",[],"KnowWonder","The 3DO Company",{"NA":2000,"EU":2000},false,2000],
["gbc-fe9524009d193f","Heroes of Might and Magic II",[],"KnowWonder","The 3DO Company",{"NA":2000,"EU":2001},false,2000],
["gbc-f9c142e40a2bda","Hero Hero-kun",[],"TOSE","Imagineer",{"JP":2001},false,2001],
["gbc-5bd2eab698cae8","Hexcite: The Shapes of Victory",["Glocal HexCite"],"Landwarf","Ubi Soft NA/EU NEC Interchannel JP",{"JP":1998,"NA":1999,"EU":1999},true,1998],
["gbc-c00e085a71d061","Hiryuu no Ken Retsuden GB",[],"","Culture Brain",{"JP":2000},false,2000],
["gbc-5a723f72a42078","Hissatsu Pachinko Boy: CR Monster House",[],"","Sunsoft",{"JP":2000},false,2000],
["gbc-623a0ca7a31a2c","Hole in One Golf",["Golf de Oha Suta"],"Natsume Co., Ltd.","Epoch JP Natsume Inc. NA",{"JP":1999,"NA":1999},true,1999],
["gbc-85e00279bc6226","Hollywood Pinball",[],"Tarantula Studios","Take-Two Interactive EU Starfish JP",{"JP":1999,"EU":1999},true,1999],
["gbc-b02a582b7dec56","Honkaku 4 Ninda Mahjong: Mahjong Ou",[],"Warashi","Warashi",{"JP":1999},true,1999],
["gbc-ec5c12b4cdd926","Honkaku Hanafuda GB",[],"","Altron",{"JP":2000},false,2000],
["gbc-473cb01df01d78","Honkaku Shougi: Shougi Ou",[],"Warashi","Warashi",{"JP":1998},true,1998],
["gbc-d4eed0291ef025","Honkaku Taisen Shougi Ayumu",[],"","Culture Brain",{"JP":2000},true,2000],
["gbc-222535e6506377","Hot Wheels: Stunt Track Driver",[],"Lucky Chicken Games","Mattel Interactive",{"NA":2000,"EU":2000},true,2000],
["gbc-275d8587a6b382","Hoyle Card Games",[],"Sandbox Interactive","Sierra On-Line",{"NA":2000},false,2000],
["gbc-605770e3e60592","Hoyle Casino",[],"Pulsar Interactive","Sierra On-Line",{"NA":2000},false,2000],
["gbc-9cd329a2b3e37f","Hugo 2½",[],"Bit Managers","Infogrames",{"EU":1999},true,1999],
["gbc-add8cc27d26e42","Hugo: Black Diamond Fever",[],"ITE Media","ITE Media",{"EU":2001},false,2001],
["gbc-a27c0d31be5a2a","Hugo: The Evil Mirror",[],"ITE Media","ITE Media",{"EU":2002},false,2002],
["gbc-30215b6d00ea6e","Hunter X Hunter: Hunter no Keifu",[],"Konami","Konami",{"JP":2000},false,2000],
["gbc-9fead3a55d73be","Hunter X Hunter: Kindan no Hihou",[],"ITL","Konami",{"JP":2001},false,2001],
["gbc-b6791c72a71f0f","Hype: The Time Quest",[],"Planet Interactive","Ubi Soft",{"EU":2000},false,2000],
["gbc-7511a2b96af3d5","Ide Yosuke no Mahjong Kyoushitsu GB",[],"","Athena",{"JP":2000},false,2000],
["gbc-d797c27a9acae2","Indiana Jones and the Infernal Machine",[],"HotGen","THQ",{"NA":2001,"EU":2001},false,2001],
["gbc-6020bec672b57b","Inspector Gadget: Operation Madkactus",[],"RFX Interactive","Ubi Soft",{"NA":2001,"EU":2000},false,2000],
["gbc-6916121f26010f","International Karate 2000",[],"Studio 3","Studio 3",{"EU":2000},false,2000],
["gbc-7e431aa2ac2913","International Rally",["Cross Country Racing","It's a World Rally"],"Konami","Konami",{"JP":1999,"NA":2000,"EU":2000},true,1999],
["gbc-3899bd5922a68a","International Superstar Soccer '99",["World Soccer GB2"],"Konami","Konami",{"JP":1999,"NA":2000,"EU":1999},true,1999],
["gbc-77a6598092ec4d","International Superstar Soccer 2000",["World Soccer GB 2000"],"Konami","Konami",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-234d68f8a10612","International Track & Field",["Hyper Olympic Track & Field GB"],"Konami","Konami",{"JP":1999,"NA":2000,"EU":1999},true,1999],
["gbc-7d48985f03b78c","Itsudemo Pachinko GB: CR Monster House",[],"Graphic Research","Tamsoft",{"JP":2000},false,2000],
["gbc-8eaa11f02033ab","Jagainu-kun",[],"Pack-In-Video","Victor Interactive Software",{"JP":2000},false,2000],
["gbc-256d4edf6bac3a","Jankyuusei: Cosplay ★ Paradise",[],"","élf",{"JP":2001},false,2001],
["gbc-28d6fb6baee457","Janosch: Das grosse Panama-Spiel",[],"NEON Software GmbH","Infogrames",{"EU":1999},false,1999],
["gbc-8fc40b4b2dc232","Jaguar Mishin Sashi Senyou Soft: Mario Family",[],"Natsume Co., Ltd.","Jaguar",{"JP":2001},false,2001],
["gbc-9f8cd50d6dd5ce","Jeff Gordon XS Racing",[],"Natsume Co., Ltd.","ASC Games",{"NA":1999},true,1999],
["gbc-7c430eefdf55d8","Jeremy McGrath Supercross 2000",[],"M4 Entertainment","Acclaim Sports",{"NA":2000,"EU":2000},false,2000],
["gbc-4f8b37648c7f30","Jet de Go!: Let's go by Airliner",[],"","Altron",{"JP":2000},false,2000],
["gbc-343bdde121cd50","Jim Henson's Bear in the Big Blue House",[],"Ubi Soft","Ubi Soft",{"NA":2002,"EU":2001},false,2002],
["gbc-62adc99fcdd640","Jim Henson's Muppets",[],"Tarantula Studios","Take 2 Interactive",{"NA":2000,"EU":2000},true,2000],
["gbc-3d81ee6cff8362","Jimmy White's Cue Ball",[],"Vicarious Visions","Vatical Entertainment",{"EU":2000},false,2000],
["gbc-02967cd80bc664","Jinsei Game: Tomedachi Takusan Tsukurouyo!",[],"Alpha Unit","Takara",{"JP":1999},true,1999],
["gbc-8302e297f221dc","Jissen ni Yakudatsu Tsumego",[],"Pony Canyon","Pony Canyon",{"JP":2000},false,2000],
["gbc-f5fd9e072b3f9a","J.League Excite Stage GB",[],"Art","Epoch",{"JP":1999},false,1999],
["gbc-4126bc6236c926","J.League Excite Stage Tactics",[],"","Epoch",{"JP":2001},false,2001],
["gbc-cff819bf6fa1de","Jisedai Begoma Battle Beyblade",[],"Rokumendo","Hudson Soft",{"JP":1999},false,1999],
["gbc-b58f726846a536","John Romero's Daikatana",[],"Will Co., Ltd.","Kemco",{"JP":2001,"EU":2000},false,2001],
["gbc-e75b1538c8624a","Joryuu Janshi ni Chousen GB: Watashitachi ni Chousen Shitene",[],"","Culture Brain",{"JP":1999},true,1999],
["gbc-4f6d1032ab7d91","JumpStart: Dino Adventure Field Trip",[],"Digital Illusions","Knowledge Adventure",{"NA":2001},false,2001],
["gbc-c1eefa7c7bd42b","The Jungle Book: Mowgli's Wild Adventure",[],"Ubi Soft","Ubi Soft",{"NA":2000,"EU":2000},false,2000],
["gbc-df05462f350913","Juukou Senki Bullet Battlers",[],"KCEK","Konami",{"JP":1999},true,1999],
["gbc-a3c1bed90b5bfe","Kaijin Zona",[],"Vistec","Nintendo",{"JP":2000},true,2000],
["gbc-04c50b399c4f7d","Kaitei Densetsu!! Treasure World",[],"Nexus Interact","Dazz",{"JP":2000},true,2000],
["gbc-86a7a7c9a004f8","Kakurenbo Battle Monster Tactics",[],"","Nintendo",{"JP":2000},false,2000],
["gbc-a9adf8c8fa0bac","Kakutou Ryouri Densetsu Bistro Recipe: Gekitou ★ Foodon Battle Hen",[],"Red 5 Software","Banpresto",{"JP":1999},true,1999],
["gbc-643e02981eb3b5","Kakutou Ryouri Densetsu Bistro Recipe: Kettou ★ Bistgarm Hen",[],"Red 5 Software","Banpresto",{"JP":1999},true,1999],
["gbc-90ac1512669310","Kandume Monsters Parfait",[],"Airsystem Tokyo","Starfish",{"JP":1999},true,1999],
["gbc-32b71389150abe","Kanji Boy",[],"","J-Wing",{"JP":1999},true,1999],
["gbc-59181db62dc441","Kanji Boy 2",[],"","J-Wing",{"JP":2000},true,2000],
["gbc-60ef60a41ff037","Kanji Boy 3",[],"J-Wing","J-Wing",{"JP":2003},false,2003],
["gbc-556c00631c9df3","Kanji de Puzzle",[],"","MTO",{"JP":2000},true,2000],
["gbc-00d0a27cd35437","Käpt'n Blaubär: Die Verrückte Schatzsuche",[],"Shin'en","Ravensburger Interactive Media",{"EU":null},false,2001],
["gbc-06a118db87807c","Karamuchou wa Oosawagi!: Okawari!",[],"Starfish","Starfish",{"JP":2000},true,2000],
["gbc-8f5d323121f470","Karamuchou wa Oosawagi!: Porinkiis to Okashina Nakamatachi",[],"Starfish","Starfish",{"JP":1998},true,1998],
["gbc-3cd54b194c7e92","Karan Koron Gakuen: Hanafuda Mahjong",[],"","J-Wing",{"JP":2000},false,2000],
["gbc-aafa435b9ecb57","Kaseki Sousei Reborn II: Monster Digger",[],"Starfish","Starfish",{"JP":1999},true,1999],
["gbc-282260dfc0e930","Katou Ichi-Ni-San Kudan: Shougi Kyoushitsu",[],"","Culture Brain",{"JP":2000},true,2000],
["gbc-225bbc7e96ed32","Kawaii Pet Shop Monogatari",[],"","Taito",{"JP":1999},true,1999],
["gbc-d901f56d461f29","Kawaii Pet Shop Monogatari 2",[],"Taito","Taito",{"JP":2000},true,2000],
["gbc-bf2d4f47950bcb","Keep the Balance",[],"Karma Studios","JoWooD Productions",{"EU":2001},false,2001],
["gbc-540f7104948763","Keibajou he Gyoukou! Wide",[],"","Hect",{"JP":2000},true,2000],
["gbc-8039ed295b9050","Keitai Denju Telefang: Power Version",[],"Natsume Co., Ltd.","Smilesoft",{"JP":2000},true,2000],
["gbc-4ccdf3933abc73","Keitai Denju Telefang: Speed Version",[],"Natsume Co., Ltd.","Smilesoft",{"JP":2000},true,2000],
["gbc-52a38ff95755be","Kelly Club: Clubhouse Fun",["Shelly Club"],"Vicarious Visions","Vivendi Universal Games",{"NA":2001,"EU":2001},false,2001],
["gbc-f10f7ca43cfb42","Ken Griffey Jr.'s Slugfest",[],"Software Creations","Nintendo",{"NA":1999},false,1999],
["gbc-f5977f2933a6a5","Kettou Transformers Beast Wars: Beast Senshi Saikyo Ketteisen",[],"Gaibrain","Takara",{"JP":1999},true,1999],
["gbc-3d7a231c400032","Kidou Senkan Nadesico: Ruri Ruri Mahjong",[],"Studio Saizensen","King Records",{"JP":1999},false,1999],
["gbc-dae89dbfab6480","Kindaichi Shounen no Jikenbo: 10nenme no Shoutaijou",[],"Aspect","Banpresto",{"JP":2000},true,2000],
["gbc-750d1628cf6062","Kinniku Banzuke GB: Chousensha wa Kimida!",[],"KCE Sapporo","Konami",{"JP":1999},true,1999],
["gbc-d4e128319ace1a","Kinniku Banzuke GB2: Mezase! Muscle Champion",[],"","Konami",{"JP":2000},true,2000],
["gbc-11d94d1ed4f0bd","Kinniku Banzuke GB3: Shinseiki Survival Retsuden!",[],"","Konami",{"JP":2001},false,2001],
["gbc-3924d80bfbc469","Kirby Tilt 'n' Tumble",[],"Nintendo R&D2","Nintendo",{"JP":2000,"NA":2001},false,2000],
["gbc-49b2eb034c15a3","Kirikou",[],"Planet Interactive","Wanadoo Edition",{"EU":2001},false,2001],
["gbc-8451079a1ab61d","Kisekae Series 2: Oshare Nikki",[],"","Victor Interactive Software",{"JP":2001},false,2001],
["gbc-e2b9b4377d0534","Kisekae Series 3: Kisekae Hamster",[],"Kouyousha","Victor Interactive Software",{"JP":2001},false,2001],
["gbc-e3fc4d7fc401eb","Klax",[],"Digital Eclipse","Midway",{"NA":1999},false,1999],
["gbc-29d6c7b82a52b2","Klustar",[],"Rebellion","Infogrames",{"NA":1999,"EU":1999},true,1999],
["gbc-387e4c912adacc","Knockout Kings",[],"Digital Eclipse","EA Sports",{"NA":1999},false,1999],
["gbc-a41914ed3fa7ea","K.O.: The Pro Boxing",[],"","Altron",{"JP":2000},false,2000],
["gbc-ae86821962ac73","Konami GB Collection Vol.1",[],"Konami","Konami",{"EU":2000},true,2000],
["gbc-239493a84364c0","Konami GB Collection Vol.2",[],"Konami","Konami",{"EU":2000},true,2000],
["gbc-53a96466c86e3c","Konami GB Collection Vol.3",[],"Konami","Konami",{"EU":2000},true,2000],
["gbc-3f15055eb3dba7","Konami GB Collection Vol.4",[],"Konami","Konami",{"EU":2000},true,2000],
["gbc-189ba7cb89957a","Konchuu Fighters",[],"Digital Kids","Digital Kids",{"JP":2002},false,2002],
["gbc-78c5dd8ffcd102","Konchuu Hakase 2",[],"J-Wing","J-Wing",{"JP":1999},true,1999],
["gbc-37cb1d8f82b55f","Konchuu Hakase 3",[],"","J-Wing",{"JP":2001},false,2001],
["gbc-54ca95638adc41","Koushien Pocket",[],"Magical Company (Mahou)","Magical Company (Mahou)",{"JP":1999},true,1999],
["gbc-6bb4c6d957ff8e","Koto Battle: Tengai no Moribito",[],"AlphaDream","Alphastar",{"JP":2001},false,2001],
["gbc-3395ac7d3bc6b1","KRTL: Jay und Die Spielzeugdiebe",[],"Eclipse Entertainment","THQ",{"EU":null},false,2000],
["gbc-f37b52b4c6a4b1","The Land Before Time",[],"Eclipse Entertainment","Conspiracy Entertainment",{"NA":2001,"EU":2001},false,2001],
["gbc-02611e499ca780","Las Vegas Cool Hand",["Cool Hand"],"Tarantula Studios","Take 2 Interactive",{"NA":1998,"EU":1998},true,1998],
["gbc-f0b8649dbd8cc2","Laura",[],"Planet Interactive","Ubi Soft",{"NA":2000,"EU":2000},false,2000],
["gbc-bb131c297d40db","Legend of the River King",["Legend of the River King GB"],"TOSE","Natsume Inc.",{"NA":1999,"EU":2000},true,1999],
["gbc-2dd0dcc0d53021","Legend of the River King 2",["Kawa no Nushi Tsuri 4"],"Victor Interactive Software","Victor Interactive Software JP Natsume Inc. NA Ubi Soft EU",{"JP":1999,"NA":2001,"EU":2001},true,1999],
["gbc-b897cbb5416d42","The Legend of Zelda: Link's Awakening DX",[],"Nintendo EAD","Nintendo",{"JP":1998,"NA":1998,"EU":1999},true,1998],
["gbc-31e6f0f92e01cf","The Legend of Zelda: Oracle of Ages",[],"Flagship","Nintendo",{"JP":2001,"NA":2001,"EU":2001},false,2001],
["gbc-4f8a3a0b2c449c","The Legend of Zelda: Oracle of Seasons",[],"Flagship","Nintendo",{"JP":2001,"NA":2001,"EU":2001},false,2001],
["gbc-5ac2d8a007daeb","Lego Alpha Team",[],"Climax Studios","Lego Media",{"NA":2000,"EU":2000},false,2000],
["gbc-97560428c9f1df","Lego Island 2: The Brickster's Revenge",[],"Crawfish Interactive","Lego Media",{"NA":2001,"EU":2001},false,2001],
["gbc-e4ecaccdcba02f","Lego Racers",[],"Climax Studios","Lego Media",{"NA":2000,"EU":2000},false,2000],
["gbc-6be225999a5767","Lego Stunt Rally",[],"Graphic State Games","Lego Media",{"NA":2000,"EU":2000},false,2000],
["gbc-a7979a83baf813","Lemmings & Oh No! More Lemmings",["Lemmings VS"],"J-Wing","Take 2 Interactive NA J-Wing JP",{"JP":2000,"NA":2000},false,2000],
["gbc-b85058ddab25e7","Les Visiteurs",[],"Gaumont Multimedia","Ubi Soft",{"EU":1999},true,1999],
["gbc-5bfd7b52e2589f","Lil' Monster",["Gem Gem Monster"],"KID","Agetec NA KID JP",{"JP":1999,"NA":2000},true,1999],
["gbc-7b55b18ae489ef","The Lion King: Simba's Mighty Adventure",[],"Torus Games","Activision",{"NA":2000,"EU":2001},false,2000],
["gbc-3b68536733ffe6","Little Magic",[],"Altron","Altron",{"JP":1999},false,1999],
["gbc-9af13f4b3f8812","The Little Mermaid II: Pinball Frenzy",[],"Left Field Productions","Nintendo",{"NA":2000,"EU":2001},false,2000],
["gbc-1d565ea5bbcf6d","Little Nicky",[],"Digital Eclipse","Ubi Soft",{"NA":2000},false,2000],
["gbc-cc16dd09600c21","Lode Runner: Domudomu Dan no Yabou",[],"","XING Entertainment",{"JP":2000},true,2000],
["gbc-60037c4e92af4b","Lodoss Tou Senki: Eiyuu Kishiden GB",[],"Tomy","Tomy",{"JP":1998},true,1998],
["gbc-74ae82e02c402d","Logical",[],"Conspiracy Entertainment","Sunsoft NA THQ EU",{"NA":1999,"EU":1999},false,1999],
["gbc-33608d37a0ca37","Looney Tunes",[],"Sunsoft","Sunsoft",{"NA":1999,"EU":1999},true,1999],
["gbc-4450cbd97940f1","Looney Tunes: Carrot Crazy",["Bugs Bunny & Lola Bunny: Operation Carrot Patch"],"Bit Managers","Infogrames",{"NA":1999,"EU":1998},true,1999],
["gbc-9bd637fe951f19","Looney Tunes: Marvin Strikes Back!",["Looney Tunes Collector: Martian Revenge!"],"Infogrames","Infogrames",{"NA":2000,"EU":2000},false,2000],
["gbc-d475cdfcc58e0a","Looney Tunes: Twouble!",["Sylvester & Tweety: Breakfast on the Run"],"Bit Managers","Infogrames",{"NA":1998,"EU":1998},true,1998],
["gbc-759b2b85856da1","Looney Tunes Collector: Alert!",["Looney Tunes Collector: Martian Alert!","Looney Tunes Collector: Martian Quest!"],"Infogrames","Infogrames NA/EU Syscom JP",{"JP":2001,"NA":2000,"EU":2000},false,2001],
["gbc-ca708ea635bed9","Looney Tunes Racing",[],"Xantera","Infogrames",{"NA":2000},false,2000],
["gbc-d62cf66fd806a0","Love Hina Party",[],"","Marvelous Entertainment",{"JP":2001},false,2001],
["gbc-44c0c8193ec756","Love Hina Pocket",[],"","Marvelous Entertainment",{"JP":2000},false,2000],
["gbc-8a70a7319409f6","Luca no Puzzle de Daibouken!",[],"","Human Entertainment",{"JP":1999},true,1999],
["gbc-0201fe3498672e","Lucky Luke",[],"Infogrames","Infogrames",{"NA":1999,"EU":1999},false,1999],
["gbc-ad4e5a10991e39","Lucky Luke: Desperado Train",[],"Infogrames","Infogrames",{"EU":2000},false,2000],
["gbc-e4d27e8e135eff","Lufia: The Legend Returns",["Estpolis Denki: Yomigaeru Densetsu"],"Neverland","Natsume Inc. NA Taito JP Ubi Soft EU",{"JP":2001,"NA":2001,"EU":2001},false,2001],
["gbc-886e067f342660","M&M's Minis Madness",[],"Pipe Dream Interactive","Majesco NA JoWooD Productions EU",{"NA":2000,"EU":2001},false,2000],
["gbc-9876aed30fb918","Macross 7: Ginga no Heart o Furuwasero!!",[],"Aisystem Tokyo","Epoch",{"JP":2000},false,2000],
["gbc-e3471bb299a8f1","Madden NFL 2000",[],"Tiertex","THQ NA EA Sports EU",{"NA":1999,"EU":1999},true,1999],
["gbc-65d922bec19b58","Madden NFL 2001",[],"3d6 Games","EA Sports",{"NA":2000},false,2000],
["gbc-5e1bdde4dddeac","Madden NFL 2002",[],"3d6 Games","EA Sports",{"NA":2001},false,2001],
["gbc-f4f4a798617dd1","Magi Nation",[],"Interactive Imagination","Interactive Imagination",{"NA":2001},false,2001],
["gbc-5c624ad503a1be","Magical Chase GB: Minarai Mahoutsukai Kenja no Tani e",[],"","Micro Cabin",{"JP":2000},false,2000],
["gbc-1a9bd6ecc12a79","Magical Drop",[],"Conspiracy Entertainment","Classified Games NA Swing! Entertainment AG DE",{"NA":2000},false,2000],
["gbc-d099ec09542b66","Magical Tetris Challenge",["Tetris Adventure: Susume Mickey to Nakamatachi"],"Capcom","Capcom NA Activision EU",{"JP":1999,"NA":2000,"EU":2000},false,1999],
["gbc-6842143145f052","Mahjong Joou",[],"","Warashi",{"JP":2000},true,2000],
["gbc-0c2949e7861fe1","Mahjong Quest",[],"J-Wing","J-Wing",{"JP":1998},true,1998],
["gbc-b2521bc14dc63f","Majokko Mari-chan no Kisekae Monogatari",[],"","Pack-In-Video",{"JP":1999},true,1999],
["gbc-e3cd55b9e6cb83","Marble Madness",[],"Digital Eclipse","Midway",{"NA":1999,"EU":2000},false,1999],
["gbc-94e35f66749fc5","Marie no Atelier GB",[],"TOSE","Imagineer",{"JP":2000},true,2000],
["gbc-5772262fd5bec5","Mario Golf",[],"Camelot Software Planning","Nintendo",{"JP":1999,"NA":1999,"EU":1999},false,1999],
["gbc-63a95ded3c7199","Mario Tennis",[],"Camelot Software Planning","Nintendo",{"JP":2000,"NA":2001,"EU":2001},false,2000],
["gbc-0633e756f90e42","Mary-Kate & Ashley: Crush Course",[],"Crawfish Interactive","Club Acclaim",{"NA":2001,"EU":2001},false,2001],
["gbc-3ed622cd45d450","Mary-Kate and Ashley: Get A Clue",[],"Crawfish Interactive","Club Acclaim",{"NA":2000,"EU":2000},true,2000],
["gbc-0dd6f69a2435b6","Mary-Kate & Ashley: Pocket Planner",[],"Powerhead Games","Club Acclaim",{"NA":2000,"EU":2001},true,2000],
["gbc-cea3698890b8e9","Mary-Kate & Ashley: Winners Circle",[],"M4 Limited","Club Acclaim",{"NA":2001,"EU":2001},false,2001],
["gbc-7fe16ea3774431","The Mask of Zorro",[],"Saffire","Sunsoft NA Ubi Soft EU",{"NA":2000,"EU":2000},false,2000],
["gbc-abcee40d8e2176","Mat Hoffman's Pro BMX",[],"HotGen","Activision",{"NA":2001,"EU":2001},false,2001],
["gbc-905335c2839871","Matchbox Caterpillar Construction Zone",[],"Realtime Associates","Mattel Interactive",{"NA":2000,"EU":2000},true,2000],
["gbc-49920e83746add","Matchbox Emergency Patrol",[],"Lucky Chicken Games","THQ",{"NA":2001,"EU":null},false,2001],
["gbc-6404036af80780","Maya the Bee & Her Friends",[],"Crawfish Interactive","Acclaim Entertainment",{"EU":1999},true,1999],
["gbc-08a06df69bbb49","Maya the Bee: Garden Adventures",["Die Biene Maja: Auf Der Klatschmohnwiese"],"Neon Software","Acclaim Entertainment",{"EU":2000},false,2000],
["gbc-06b6df2cb19065","McDonald's Monogatari: Honobono Tenchou Ikusei Game",[],"","TDK Core",{"JP":2001},false,2001],
["gbc-2e8a968a869c5f","Medarot 2: Kabuto Version",[],"Natsume Co., Ltd.","Imagineer",{"JP":1999},true,1999],
["gbc-9ea005401c4891","Medarot 2: Kuwagata Version",[],"Natsume Co., Ltd.","Imagineer",{"JP":1999},true,1999],
["gbc-6c38862ed1c927","Medarot 2: Parts Collection",[],"","Imagineer",{"JP":1999},true,1999],
["gbc-d6f78ad4cf15ba","Medarot 3: Kabuto Version",[],"Natsume Co., Ltd.","Imagineer",{"JP":2000},false,2000],
["gbc-8ec7042c53f96f","Medarot 3: Kuwagata Version",[],"Natsume Co., Ltd.","Imagineer",{"JP":2000},false,2000],
["gbc-af8ee6e81029a8","Medarot 3: Parts Collection",[],"Natsume Co., Ltd.","Imagineer",{"JP":2000},false,2000],
["gbc-7b3d6d8039e737","Medarot 4: Kabuto Version",[],"Natsume Co., Ltd.","Imagineer",{"JP":2001},false,2001],
["gbc-9389973a197967","Medarot 4: Kuwagata Version",[],"Natsume Co., Ltd.","Imagineer",{"JP":2001},false,2001],
["gbc-919431dd441230","Medarot 5 - Susutake Mura no Tenkousei: Kabuto Version",[],"","Imagineer",{"JP":2001},false,2001],
["gbc-143051d255b3aa","Medarot 5 - Susutake Mura no Tenkousei: Kuwagata Version",[],"","Imagineer",{"JP":2001},false,2001],
["gbc-edfa048500489f","Medarot Card Robottle: Kabuto Version",[],"TOSE","Imagineer",{"JP":2000},true,2000],
["gbc-c3c423516ce98e","Medarot Card Robottle: Kuwagata Version",[],"TOSE","Imagineer",{"JP":2000},true,2000],
["gbc-fa84c57257a3c6","Mega Man Xtreme",["Rockman X: Cyber Mission"],"Capcom","Capcom",{"JP":2000,"NA":2001,"EU":2001},true,2000],
["gbc-d1ef3ce04dd93f","Mega Man Xtreme 2",["Rockman X: Soul Eraser"],"Capcom","Capcom",{"JP":2001,"NA":2001,"EU":2002},false,2001],
["gbc-3d75ff337cbf7a","Megami Tensei Gaiden: Last Bible II",[],"Multimedia Intelligence Transfer","Atlus",{"JP":1999},true,1999],
["gbc-6aa28d0ce80221","Meitantei Conan: Karakuri Jiin Satsujin Jiken",[],"Alpha Unit","Banpresto",{"JP":2000},true,2000],
["gbc-6353e4a8480fe1","Meitantei Conan: Kigantou Hihou Densetsu",[],"Alpha Unit","Banpresto",{"JP":2000},true,2000],
["gbc-ddc0417111b957","Meitantei Conan: Norowareta Kouro",[],"Alpha Unit","Banpresto",{"JP":2001},true,2001],
["gbc-b835f39fb9d670","Men in Black: The Series",[],"Tiertex","Crave Entertainment",{"NA":1998},true,1998],
["gbc-1875ecce7e56a7","Men in Black 2: The Series",[],"David A. Palmer Productions","Crave Entertainment",{"NA":2000,"EU":2000},false,2000],
["gbc-74e6fbb572af72","Merlin",[],"RFX Interactive","Electronic Arts",{"EU":2001},false,2001],
["gbc-96bc6849f904ec","Metal Gear Solid",["Metal Gear: Ghost Babel"],"TOSE","Konami",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-ac14402a5554ae","Metal Walker",["Bakusou Senki Metal Walker GB: Kotetsu no Yuujou"],"TOSE","Capcom",{"JP":1999,"NA":2001},true,1999],
["gbc-52d90ef35ee79b","Metamode",[],"","Koei",{"JP":2000},false,2000],
["gbc-83c60db1ef7682","Mia Hamm Soccer Shootout",["Telefoot Soccer 2000","European Super League"],"Aqua Pacific","SouthPeak Interactive NA Ubi Soft EU",{"NA":2000,"EU":2001},false,2000],
["gbc-8d3137f5797269","Mickey's Racing Adventure",[],"Rare","Nintendo",{"NA":1999,"EU":1999},false,1999],
["gbc-800573db2c404c","Mickey's Speedway USA",[],"Rare","Nintendo",{"NA":2001,"EU":2001},false,2001],
["gbc-f9082e973aa08f","Micro Machines 1 and 2: Twin Turbo",[],"Virtucraft","THQ",{"NA":2000,"EU":2000},false,2000],
["gbc-255a2efeb08ea2","Micro Machines V3",[],"Novalicious","THQ",{"NA":2000,"EU":2000},false,2000],
["gbc-e9c017f0248bc7","Micro Maniacs",[],"Hyperion Studios","THQ",{"EU":2001},false,2001],
["gbc-e37eedc059a20d","Microsoft: The 6-in-1 Puzzle Collection Entertainment Pack",[],"Conspiracy Entertainment","Classified Games NA Conspiracy Entertainment EU",{"NA":2000,"EU":2000},false,2000],
["gbc-e02ca401843ea4","Microsoft: The Best of Entertainment Pack",[],"Saffire","Classified Games NA Cryo Interactive EU",{"NA":2001,"EU":2001},false,2001],
["gbc-18581ca5b3839b","Microsoft Pinball Arcade",[],"Saffire","Classified Games NA Cryo Interactive EU",{"NA":2001,"EU":2001},false,2001],
["gbc-26aa6a7d79da08","Midway Presents Arcade Hits: Joust / Defender",[],"Digital Eclipse","Midway",{"NA":1999,"EU":1999},true,1999],
["gbc-1996cb02c85bbf","Midway Presents Arcade Hits: Moon Patrol / Spy Hunter",[],"Digital Eclipse","Midway",{"NA":1999,"EU":1999},true,1999],
["gbc-e653618ea22cb8","Millennium Winter Sports",["Hyper Olympic Winter 2000","Konami Winter Games"],"Konami","Konami",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-5c261572d24543","Minna no Shougi: Shokyuu Hen",[],"","MTO",{"JP":1999},true,1999],
["gbc-0605d4d305cad9","Minnie & Friends: Yume no Kuni wo Sagashite",[],"Hudson Soft","Hudson Soft",{"JP":2001},false,2001],
["gbc-288292e7fec6db","Missile Command",[],"The Code Monkeys","Hasbro Interactive",{"NA":1999,"EU":1999},false,1999],
["gbc-3f8f4c399a87f5","Mission: Impossible",[],"Rebellion","Infogrames",{"NA":2000,"EU":2000},false,2000],
["gbc-4d4a0d5aa26d24","Mizuki Shigeru no Shin Youkaiden",[],"","Prime System",{"JP":2001},false,2001],
["gbc-4e8a0e4182f02e","Mobile Golf",[],"Camelot Software Planning","Nintendo",{"JP":2001},false,2001],
["gbc-767cf409efb086","Momotarou Densetsu 1-2",[],"TamTam","Hudson Soft",{"JP":2001},false,2001],
["gbc-96ee783fed1c32","Monkey Puncher",["Saru Puncher"],"Atelier Double","Event Evolution Entertainment EU Taito JP",{"JP":2000,"EU":2000},true,2000],
["gbc-96cf014b5aea03","Monopoly",[],"Sculptured Software","Majesco NA Hasbro Interactive JP",{"JP":1998,"NA":1999},true,1998],
["gbc-8abc2eb2d970d8","Monster Rancher Battle Card GB",["Monster Farm Battle Card GB"],"Graphic Research","Tecmo",{"JP":1999,"NA":2000},true,1999],
["gbc-2a588edb810284","Monster ★ Race 2",[],"Koei","Koei",{"JP":1999},true,1999],
["gbc-a8d123d2a31dbc","Monster Rancher Explorer",["Solomon"],"Graphic Research","Tecmo",{"JP":2000,"NA":2000},false,2000],
["gbc-b701d24182608a","Monsters, Inc.",[],"Vicarious Visions","THQ",{"NA":2001,"EU":2002},false,2001],
["gbc-c89c724b093b45","Monster Traveler",[],"","Taito",{"JP":2002},false,2002],
["gbc-bf0ce869b3a5d3","Montezuma's Return",[],"Tarantula Studios","Take 2 Interactive",{"NA":1998,"EU":1998},true,1998],
["gbc-fafadf7da371ef","Moomin's Tale",["Mumin no Daibouken"],"Pixel (company)","Sunsoft",{"JP":2000,"EU":2000},false,2000],
["gbc-b7926a56bfab39","Moorhuhn 2: Die Jagd Geht Weiter",[],"Similis (game developer)","Ravensburger Interactive Media",{"EU":null},false,2001],
["gbc-3e55419a80c23c","Moorhuhn 3: ...Es Gibt Huhn!",[],"Similis (game developer)","Ubi Soft",{"EU":2002},false,2002],
["gbc-a2ff8ae80686e1","Mortal Kombat 4",[],"Digital Eclipse","Midway Games",{"NA":1998,"EU":1999},true,1998],
["gbc-7e5233ddad4c64","Motocross Maniacs 2",["Crazy Bikers"],"Konami","Konami",{"NA":1999,"EU":1999},false,1999],
["gbc-ee627717ee5626","Mr. Driller",[],"Namco","Namco NA/JP Virgin Interactive EU",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-dc5a785658d87b","Mr. Nutz",[],"Planet Interactive","Infogrames",{"NA":1999,"EU":1999},false,1999],
["gbc-d064760694c38f","Ms. Pac-Man: Special Color Edition",["Ms. Pac-Man: Special Colour Edition"],"Namco","Namco NA Acclaim Entertainment EU",{"NA":1999,"EU":1999},true,1999],
["gbc-76c093548f8207","MTV Sports: Pure Ride",[],"Visual Impact","THQ",{"NA":2000,"EU":2000},false,2000],
["gbc-2e606d9502f6e5","MTV Sports: Skateboarding featuring Andy Macdonald",[],"Yellowbelly Corporation","THQ",{"NA":2000,"EU":2000},false,2000],
["gbc-fd63d87139332a","MTV Sports: T.J. Lavin's Ultimate BMX",[],"Handheld Games","THQ",{"NA":2000,"EU":2000},false,2000],
["gbc-cc26d89a25fe44","The Mummy",["Hamunaptra: Ushinawareta Sabaku no Miyako"],"Konami","Konami",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-9fe71d6451c936","The Mummy Returns",[],"Game Brains","Universal Interactive",{"NA":2001,"EU":2001},false,2001],
["gbc-c2b5347d8221cb","Muteki Ou Tri-Zenon",[],"","Marvelous Entertainment",{"JP":2001},false,2001],
["gbc-bef5aecee0b629","Nakayoshi Cooking Series 1: Oishii Cake Okusan",[],"","MTO",{"JP":2000},false,2000],
["gbc-8c8b9d2d44595a","Nakayoshi Cooking Series 2: Oishii Panya-San",[],"","MTO",{"JP":2001},false,2001],
["gbc-6dc23d29a0114c","Nakayoshi Cooking Series 3: Tanoshii Obentou",[],"","MTO",{"JP":2001},false,2001],
["gbc-fabb5b4d3a1d9e","Nakayoshi Cooking Series 4: Tanoshii Dessert",[],"","MTO",{"JP":2001},false,2001],
["gbc-68545023c01d24","Nakayoshi Cooking Series 5: Komugi-Chan no Cake o Tsukurou!",[],"","MTO",{"JP":2002},false,2002],
["gbc-e8dc476d14d340","Nakayoshi Pet Series 1: Kawaii Hamster",[],"","MTO",{"JP":2000},true,2000],
["gbc-c10e80e2741e87","Nakayoshi Pet Series 2: Kawaii Usagi",[],"","MTO",{"JP":2000},true,2000],
["gbc-795988d597bb52","Nakayoshi Pet Series 3: Kawaii Koinu",[],"","MTO",{"JP":2000},false,2000],
["gbc-0b65feb0678ad4","Nakayoshi Pet Series 4: Kawaii Koneko",[],"","MTO",{"JP":2001},false,2001],
["gbc-bae3ca580b0f83","Nakayoshi Pet Series 5: Kawaii Hamster 2",[],"","MTO",{"JP":2001},false,2001],
["gbc-551574aad629ff","NASCAR 2000",[],"Software Creations","EA Sports",{"NA":2000},false,2000],
["gbc-4a3f6eb9091200","NASCAR Challenge",[],"Morning Star Multimedia","Hasbro Interactive",{"NA":1999},false,1999],
["gbc-89922ce1ca1245","NASCAR Heat",[],"Game Titan","Hasbro Interactive",{"NA":2000},false,2000],
["gbc-460f8474be1669","NASCAR Racers",[],"Digital Eclipse","Hasbro Interactive",{"NA":2000},false,2000],
["gbc-0f462fc1f9e866","The Nations: Land of Legends",[],"Neon Software","JoWooD Productions",{"EU":2002},false,2002],
["gbc-c953615d2e710a","NBA 3 on 3 featuring Kobe Bryant",[],"Left Field Productions","Nintendo",{"NA":1999},true,1999],
["gbc-129ed93ca9fe95","NBA Hoopz",[],"Torus Games","Midway",{"NA":2001},false,2001],
["gbc-7675427427fc0e","NBA in the Zone",["NBA Pro '99"],"Konami","Konami",{"NA":1999,"EU":1999},true,1999],
["gbc-ab666615751a85","NBA in the Zone 2000",[],"Konami","Konami",{"NA":2000,"EU":2000},false,2000],
["gbc-0b412a9c16c3c6","NBA Jam '99",[],"Torus Games","Acclaim Sports",{"NA":1999,"EU":1998},true,1999],
["gbc-a9e9537657725f","NBA Jam 2001",[],"dc Studios","Acclaim Sports",{"NA":2000,"EU":2000},false,2000],
["gbc-4064477535c37f","NBA Showtime: NBA on NBC",[],"Torus Games","Midway Games",{"NA":2000},false,2000],
["gbc-ba191b42a0241a","Net de Get: Mini-Game @ 100",[],"Konami","Konami",{"JP":2001},false,2001],
["gbc-8aec21cf49b5ee","Network Boukenki Bug Site: Alpha Version",[],"KAZe","Smile Soft",{"JP":2001},false,2001],
["gbc-da29c6000798eb","Network Boukenki Bug Site: Beta Version",[],"KAZe","Smile Soft",{"JP":2001},false,2001],
["gbc-88955357aaba15","The New Addams Family Series",[],"7th Sense","Microids",{"EU":2002},false,2002],
["gbc-5c989a41281d97","The New Adventures of Mary-Kate & Ashley",[],"Crawfish Interactive","Club Acclaim",{"NA":1999,"EU":2001},true,1999],
["gbc-bad8bbb2a28e6e","NFL Blitz",[],"Digital Eclipse","Midway Games",{"NA":1998,"EU":1998},true,1998],
["gbc-772564c580a258","NFL Blitz 2000",[],"Digital Eclipse","Midway Games",{"NA":1999},false,1999],
["gbc-b11e54f196e15c","NFL Blitz 2001",[],"Morning Star Multimedia","Midway Games",{"NA":2000},false,2000],
["gbc-e6644eb17796b7","NHL 2000",[],"Tiertex","THQ NA EA Sports EU",{"NA":1999,"EU":1999},true,1999],
["gbc-02e2ea7466f044","NHL Blades of Steel",[],"Climax Studios","Konami",{"NA":1999},false,1999],
["gbc-b4c5cd3a18d14d","NHL Blades of Steel 2000",[],"Climax Studios","Konami",{"NA":2000},false,2000],
["gbc-986ae7d5a19c4b","Nicktoons Racing",[],"Pipe Dream Interactive","Hasbro Interactive",{"NA":2000},false,2000],
["gbc-461c7542441e65","Nintama Rantarou: Ninjutsu Gakuen ni Nyuugakushou no Dan",[],"Polygon Magic","ASK",{"JP":2001},false,2001],
["gbc-b6617f325fc0a4","Nisemon: Puzzle da Mon! - Feromon Kyuushutsu Daisakusen!",[],"Prime System","Prime System",{"JP":2001},false,2001],
["gbc-9212847255fba4","Nobunaga's Ambition II",[],"Koei","Koei",{"JP":1999},true,1999],
["gbc-dd397d57e22ab3","No Fear Downhill Mountain Biking",[],"Spellbound Entertainment","THQ",{"EU":2001},false,2001],
["gbc-4fa89cb63f016d","Noddy and the Birthday Party",[],"Tiertex Design Studios","BBC Multimedia",{"EU":2000},false,2000],
["gbc-f5c6db782b0936","NSYNC: Get to the Show",[],"Stunt Puppy Entertainment","Infogrames",{"NA":2001},false,2001],
["gbc-da575bf037d3e9","Nushi Tsuri Adventure: Kite no Bouken",[],"TOSE","Victor Interactive Software",{"JP":2000},false,2000],
["gbc-eb3c674f5ab87f","NYR: New York Race",[],"Kalisto","Wanadoo Edition",{"EU":2001},false,2001],
["gbc-74e98aae0054a8","Oddworld Adventures 2",[],"Saffire","GT Interactive NA Infogrames EU",{"NA":2000,"EU":2000},true,2000],
["gbc-a39fff942b9b53","Ohasuta Dance Dance Revolution GB",[],"Now Production","Konami",{"JP":2001},false,2001],
["gbc-3fea9127a99b29","Ohasuta Yama-chan & Raymond",[],"Epoch","Epoch",{"JP":1999},true,1999],
["gbc-57a3ac805f3b37","Oide Rascal",[],"Agatsuma Entertainment","Tamsoft",{"JP":2001},false,2001],
["gbc-972851e04c7336","Ojarumaru: Mitsunegai Jinja no Ennichi de Ojaru!",[],"","MTO",{"JP":2000},true,2000],
["gbc-e8e09938493dcf","Ojarumaru: Tsukiyo ga Ike no Takaramono",[],"","Success",{"JP":2000},true,2000],
["gbc-01e8be4546a23e","O'Leary Manager 2000",[],"Live Media","Ubi Soft",{"EU":2000},false,2000],
["gbc-24ccb5b5229057","Othello Millennium",[],"Tomcat System","Tsukuda Original",{"JP":1999},true,1999],
["gbc-deb3446532aeec","Ottifanten: Kommando Stoertebeker",[],"Kritzelkratz","JoWooD Entertainment AG",{"EU":2001},false,2001],
["gbc-eac92515b77e18","Ou Dorobou Jing: Angel Version",[],"C.P. Brain","Nippon Computer Systems Corp.",{"JP":1999},true,1999],
["gbc-4700324bfed09d","Ou Dorobou Jing: Devil Version",[],"C.P. Brain","Nippon Computer Systems Corp.",{"JP":1999},true,1999],
["gbc-1583796f9de247","Owarai Yowiko no Game-dou: Oyaji Sagashite Sanchoume",[],"KCEK","Konami",{"JP":1999},true,1999],
["gbc-16804a59491ce0","Pac-Man: Special Color Edition",["Pac-Man: Special Colour Edition"],"Namco","Namco NA Acclaim Entertainment EU",{"NA":1999,"EU":1999},true,1999],
["gbc-2da868e34505a5","Pachinko CR Mouretsu Genjin T",[],"","Hect",{"JP":1999},true,1999],
["gbc-8035d07247553f","Pachinko Hisshou Guide: Data no Ou-sama",[],"","BOSS Communication",{"JP":1999},true,1999],
["gbc-fa5c81fbbddc20","Pachi Pachi Pachi-Slot: New Pulsar Hen",[],"","Starfish",{"JP":1999},true,1999],
["gbc-4c1bb2cbc11a93","Paperboy",[],"Digital Eclipse","Midway Games",{"NA":1999,"EU":1999},false,1999],
["gbc-0712a2e96ee678","Papyrus",[],"Planet Interactive","Ubi Soft",{"EU":2000},false,2000],
["gbc-4188334064cb03","Perfect Choro Q",[],"Electronics Application","Takara",{"JP":2000},false,2000],
["gbc-921c5a6ec47323","Perfect Dark",[],"Rare","Rare",{"NA":2000,"EU":2000},false,2000],
["gbc-77a35845fd8b08","Pia Carrot e Youkoso!! 2.2",[],"TOSE","NEC Interchannel",{"JP":2000},false,2000],
["gbc-5a663b09c0f8ae","Pitfall: Beyond the Jungle",["Pitfall GB"],"David A. Palmer Productions","Crave Entertainment NA Interplay Entertainment EU Pony Canyon JP",{"JP":1999,"NA":1998,"EU":1999},true,1998],
["gbc-70b6d735dd9bbd","Planet of the Apes",[],"Torus Games","Ubi Soft",{"NA":2001,"EU":2001},false,2001],
["gbc-aa07fc8bcfa82f","Player Manager 2001",["Anpfiff: Der RTL Fussball-Manager"],"G3 Interactive","THQ",{"EU":2001},false,2001],
["gbc-456046ec0f329f","Pocket Billiard: Funk The 9 Ball",[],"Sun-Tec","Tamsoft",{"JP":2000},false,2000],
["gbc-24bbf45bd3e40e","Pocket Bomberman",[],"Hudson Soft","Nintendo",{"NA":1998,"EU":1999},true,1998],
["gbc-d20448cf80ac20","Pocket Bowling",[],"Athena","Jaleco NA Athena JP",{"JP":1998,"NA":1999},true,1998],
["gbc-d54bbbcd0abe83","Pocket Cooking",[],"","J-Wing",{"JP":2001},false,2001],
["gbc-14584114596e3d","Pocket Color Billiard",[],"","Bottom Up",{"JP":1999},false,1999],
["gbc-285f2082e69050","Pocket Color Mahjong",[],"","Bottom Up",{"JP":1999},true,1999],
["gbc-6d7d65b9d8c4c1","Pocket Color Trump",[],"","Bottom Up",{"JP":1999},true,1999],
["gbc-f7d5564d68cb73","Pocket Densha 2",[],"Coconuts Japan","Coconuts Japan",{"JP":1999},true,1999],
["gbc-75be3ba87e967b","Pocket Family GB2",[],"Hudson Soft","Hudson Soft",{"JP":1999},false,1999],
["gbc-28bd1181dbb01f","Pocket GI Stable",[],"KCEN","Konami",{"JP":1999},true,1999],
["gbc-869cc3b177c8f5","Pocket Hanafuda",[],"","Bottom Up",{"JP":1999},false,1999],
["gbc-ab88bce0285aa6","Pocket King",[],"","Namco",{"JP":2001},true,2001],
["gbc-0e0d880afd67a1","Pocket Lure Boy",[],"Kaga Tech","King Records",{"JP":1999},false,1999],
["gbc-01446b23a26d43","Pocket Music",[],"Jester Interactive","Rage Software",{"EU":2002},false,2002],
["gbc-a9f8f5ad283d78","Pocket Pro Wrestling: Perfect Wrestler",[],"Dream Japan","J-Wing",{"JP":2000},false,2000],
["gbc-7c3dd50ffc51a4","Pocket Pro Yakyuu",[],"Pixel","Epoch",{"JP":2000},false,2000],
["gbc-ca53007902124a","Pocket Puyo Puyo SUN",[],"Compile","Compile",{"JP":1998},true,1998],
["gbc-7ab5fe65d9e315","Pocket Puyo Puyo~n",[],"Compile","Compile",{"JP":2000},false,2000],
["gbc-4c8d5b55e6c2a6","Pocket Racing",["Pocket GT"],"MTO","Virgin Interactive",{"JP":1999,"EU":2000},false,1999],
["gbc-6547968ef1e131","Pocket Soccer",[],"Game-Play Studios","Nintendo",{"EU":2001},false,2001],
["gbc-2dcfe6017f3570","Pokémon Card GB2: Great Rocket-Dan Sanjō!",[],"Hudson Soft Creatures Inc.","The Pokémon Company",{"JP":2001},false,2001],
["gbc-029c2c372d5c18","Pokémon Crystal Version",[],"Game Freak","Nintendo",{"JP":2000,"NA":2001,"EU":2001},false,2000],
["gbc-74c82c0aef2060","Pokémon Gold Version",[],"Game Freak","Nintendo",{"JP":1999,"NA":2000,"EU":2001},true,1999],
["gbc-d5bbf65ba25032","Pokémon Pinball",[],"HAL Laboratory Jupiter Corporation","Nintendo",{"JP":1999,"NA":1999,"EU":2000},true,1999],
["gbc-b8c78f7d8ec7d5","Pokémon Puzzle Challenge",["Pokémon de Panepon"],"Intelligent Systems","Nintendo",{"JP":2000,"NA":2000,"EU":2001},false,2000],
["gbc-1be8c95ccafd8b","Pokémon Silver Version",[],"Game Freak","Nintendo",{"JP":1999,"NA":2000,"EU":2001},true,1999],
["gbc-d11e1940bee474","Pokémon Trading Card Game",["Pokémon Card GB"],"Hudson Soft Creatures Inc.","Nintendo",{"JP":1998,"NA":2000,"EU":2000},true,1998],
["gbc-8dc0ae70e06292","Polaris SnoCross",["SnowCross"],"Vicarious Visions","Vatical Entertainment NA Wanadoo EU",{"NA":2000,"EU":2001},false,2000],
["gbc-db7e51fde6202d","Pong: The Next Level",[],"Morning Star Multimedia","Hasbro Interactive",{"NA":1999,"EU":2000},false,1999],
["gbc-d16789cb4d03d9","Pooh and Tigger's Hunny Safari",[],"Digital Eclipse","Electronic Arts NA Ubi Soft EU",{"NA":2001,"EU":2002},false,2001],
["gbc-a5b6512d767da1","Pop'n Music GB",[],"Konami","Konami",{"JP":2000},false,2000],
["gbc-527eceaafe1638","Pop'n Music GB: Animation Melody",[],"Konami","Konami",{"JP":2000},false,2000],
["gbc-e5cc09f46e7235","Pop'n Music GB: Disney Tunes",[],"Konami","Konami",{"JP":2000},false,2000],
["gbc-c527055b905524","Portal Runner",[],"Handheld Games","The 3DO Company",{"NA":2001},false,2001],
["gbc-350555aeb27fb8","Power Pro Kun Pocket",[],"Diamond Head","Konami",{"JP":1999},true,1999],
["gbc-02002cd86ee604","Power Pro Kun Pocket 2",[],"Diamond Head","Konami",{"JP":2000},true,2000],
["gbc-ad756dacaa1618","The Powerpuff Girls: Bad Mojo Jojo",[],"Sennari Interactive","Bam! Entertainment",{"NA":2000,"EU":2000},false,2000],
["gbc-2e30f846e62b36","The Powerpuff Girls: Battle Him",[],"Sennari Interactive","Bam! Entertainment",{"NA":2001,"EU":2001},false,2001],
["gbc-b7817eb4fcfc82","The Powerpuff Girls: Paint the Townsville Green",[],"Sennari Interactive","Bam! Entertainment",{"NA":2000,"EU":2000},false,2000],
["gbc-6fed58092fd468","Power Quest",[],"Japan System Supply","Sunsoft",{"NA":1998,"EU":1999},true,1998],
["gbc-17d87e84edb05e","Power Rangers: Lightspeed Rescue",[],"Natsume Co., Ltd.","THQ",{"NA":2000,"EU":2000},false,2000],
["gbc-2ac67832498a99","Power Rangers: Time Force",[],"Natsume Co., Ltd.","THQ",{"NA":2001,"EU":2001},false,2001],
["gbc-f0dc2e0e1856ba","Power Spike Pro Beach Volleyball",["Beach 'n Ball"],"Spark Creative","Infogrames",{"NA":2000,"EU":2001},false,2000],
["gbc-5abc0987d1016c","Poyon no Dungeon Room: Daikaiju Monogatari",[],"Birthday","Hudson Soft",{"JP":1999},true,1999],
["gbc-d88576c72cf34a","Poyon no Dungeon Room 2",[],"Birthday","Hudson Soft",{"JP":2000},false,2000],
["gbc-a733c0dc249085","Prince Naseem Boxing",[],"Virtucraft","THQ",{"EU":2001},false,2001],
["gbc-2381f62a7c59a1","Prince of Persia",[],"Ed Magnin and Associates","Red Orb Entertainment",{"NA":1999,"EU":1999},true,1999],
["gbc-8686e8cb01646c","Pro Darts",[],"Vicarious Visions","Vatical Entertainment",{"NA":2002},false,2002],
["gbc-53976d9af0f12c","Professional Mahjong Goku GB II",[],"","Athena",{"JP":1999},true,1999],
["gbc-b1cc6e58ec692e","Pro Mahjong Tsuwamono GB",[],"","Culture Brain",{"JP":1999},true,1999],
["gbc-f18969a217c118","Pro Mahjong Tsuwamono GB2",[],"","Culture Brain",{"JP":2000},false,2000],
["gbc-4002aeb33f1e76","Pro Pool",[],"Blade Interactive","Codemasters",{"NA":2000,"EU":2000},false,2000],
["gbc-9c833eb65a2963","Project S-11",[],"Paragon 5","Sunsoft",{"NA":2000},false,2000],
["gbc-a7f644c19d6183","Puchi Carat",[],"ITL","Event Evolution Entertainment EU Taito JP",{"JP":1999,"EU":2000},true,1999],
["gbc-b5fdf18eb22c51","Pumuckl's Abenteuer bei den Piraten",[],"NEON Software GmbH","Acclaim Entertainment",{"EU":null},false,1999],
["gbc-ec2df3e3bbc3a1","Pumuckl's Abenteuer im Geisterschloss",[],"NEON Studios","Acclaim Entertainment",{"EU":null},false,2000],
["gbc-908e4a72896d18","Puyo Puyo Gaiden: Puyo Wars",[],"Compile","Compile",{"JP":1999},true,1999],
["gbc-9b96863b00bf6a","Puzzle de Shoubuyo! Wootama-chan",[],"Kouyousha","Naxat Soft",{"JP":2000},true,2000],
["gbc-6836d88ceedcee","Puzzle Master",[],"Metro3D","Metro3D",{"NA":1999},true,1999],
["gbc-eb267be6b3806c","Puzzled",[],"Elo Interactive","Conspiracy Entertainment NA Swing! Entertainment AG EU",{"NA":2001,"EU":2001},false,2001],
["gbc-9d004dfe63dde0","Q*bert",[],"Pipe Dream Interactive","Hasbro Interactive",{"NA":2000},false,2000],
["gbc-e34d0186a2c209","Qix Adventure",[],"Taito","Event Evolution Entertainment EU Taito JP",{"JP":1999,"EU":2000},false,1999],
["gbc-54367f79d3bf53","Quest: Brian's Journey",["Elemental Tale - Jack no Daibouken: Daimaou no Gyakushuu"],"Atelier Double","Sunsoft NA Imagineer JP",{"JP":2000,"NA":2000},true,2000],
["gbc-34d236d95a4a7c","Quest: Fantasy Challenge",["Holy Magic Century"],"Imagineer","Sunsoft NA Virgin Games EU",{"NA":1999,"EU":1999},true,1999],
["gbc-d946d248c21168","Quest for Camelot",[],"Titus Intertactive","Titus Interactive Nintendo",{"NA":1998,"EU":1999},true,1998],
["gbc-5cf81c096ca4c5","Qui Qui",[],"Magical Company (Mahou)","Magical Company (Mahou)",{"JP":1999},true,1999],
["gbc-16dccf6d394729","R-Type DX",[],"Bits Studios","Nintendo NA/EU Epoch JP",{"JP":1999,"NA":1999,"EU":1999},true,1999],
["gbc-32c9261b9c885a","Rainbow Six",[],"Crawfish Interactive","Red Storm Entertainment",{"NA":2000,"EU":2000},false,2000],
["gbc-0c16f6330573ab","Rainbow Islands",[],"Taito","TDK Mediactive",{"EU":2001},false,2001],
["gbc-6113278f107c22","Rampage: World Tour",[],"Digital Eclipse","Midway",{"NA":1998,"EU":1998},true,1998],
["gbc-b6a79358e09add","Rampage 2: Universal Tour",[],"Digital Eclipse","Midway",{"NA":1999,"EU":1999},false,1999],
["gbc-49d193a1a63775","Rampart",[],"Digital Eclipse","Midway",{"NA":1999},false,1999],
["gbc-4e56af1b8bdf4a","Rats!",["Reservoir Rat"],"Tarantula Studios","Take 2 Interactive",{"NA":1998,"EU":1999},true,1998],
["gbc-31db80cddee29c","Rayman",["Rayman: Mister Dark no Wana"],"Digital Eclipse","Ubi Soft",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-3803ee8bf5b639","Rayman 2: The Great Escape",["Rayman 2 Forever"],"Ubi Soft Milan","Ubi Soft",{"NA":2002,"EU":2001},false,2002],
["gbc-90b8658249381f","Razor Freestyle Scooter",["Freestyle Scooter"],"Crawfish Interactive","Crave Entertainment",{"NA":2001,"EU":2001},false,2001],
["gbc-cabf1874d7510e","Ready 2 Rumble Boxing",[],"Crawfish Interactive","Midway",{"NA":1999,"EU":1999},false,1999],
["gbc-000303776ec78d","Real Pro Yakyuu!: Central League Hen",[],"Natsume Co., Ltd.","Natsume Co., Ltd.",{"JP":1999},true,1999],
["gbc-f7d448376be360","Real Pro Yakyuu!: Pacific League Hen",[],"Natsume Co., Ltd.","Natsume Co., Ltd.",{"JP":1999},true,1999],
["gbc-88cf0738008ef1","Resident Evil Gaiden",["BioHazard Gaiden"],"Capcom M4 Ltd.","Capcom NA/JP Virgin Interactive EU",{"JP":2002,"NA":2002,"EU":2001},false,2002],
["gbc-a51a46e1a987b0","Return of the Ninja",[],"Act Japan","Natsume Inc. NA Ubi Soft EU",{"NA":2001,"EU":2001},false,2001],
["gbc-0c7c2e4d5268a0","Revelations: The Demon Slayer",["Megami Tensei Gaiden: Last Bible"],"Multimedia Intelligence Transfer","Atlus",{"JP":1999,"NA":1999},true,1999],
["gbc-6d2cf4f3bc42be","Rhino Rumble",[],"Formula","Telegames",{"NA":2002,"EU":2000},false,2002],
["gbc-2e7c9a7117f840","Rip-Tide Racer",[],"Cryo Interactive","Cryo Interactive",{"EU":2000},true,2000],
["gbc-39583ff1ceb55d","Road Champs: BXS Stunt Biking",[],"HotGen","Activision",{"NA":2000,"EU":2001},false,2000],
["gbc-37916747aabe0c","Road Rash",[],"3d6 Games","Electronic Arts",{"NA":2000,"EU":2000},false,2000],
["gbc-782e0d3b5728d6","Roadsters Trophy",["Roadsters '99"],"Titus Software","Titus Software",{"NA":2000},true,2000],
["gbc-b7cc6309dbabc1","Robin Hood",[],"Planet Interactive","Electronic Arts",{"EU":2001},false,2001],
["gbc-5ed2fa11bf3123","RoboCop",[],"Mirage Interactive","Titus Software",{"EU":2001},false,2001],
["gbc-c21a1d2e3c2bea","Robot Ponkottsu: Comic BomBom Special Version",[],"Hudson Soft Red Entertainment","Hudson Soft",{"JP":1999},true,1999],
["gbc-b63c572b5bd7ab","Robot Ponkottsu: Moon Version",[],"Hudson Soft Red Entertainment","Hudson Soft",{"JP":1999},true,1999],
["gbc-5622b14fa50762","Robot Ponkottsu: Star Version",[],"Hudson Soft Red Entertainment","Hudson Soft",{"JP":1998},true,1998],
["gbc-8a0417d1755599","Robopon: Sun Version",["Robot Ponkottsu: Sun Version"],"Hudson Soft Red Entertainment","Atlus NA Hudson Soft JP",{"JP":1998,"NA":2000},true,1998],
["gbc-3e3922337330cd","Robot Wars: Metal Mayhem",[],"Tiertex Design Studios","BBC Multimedia",{"EU":2000},false,2000],
["gbc-a726991f2961f1","Rocket Power: Gettin' Air",[],"Tiertex","THQ",{"NA":2001,"EU":2001},false,2001],
["gbc-3f2bfa92e32a3e","Rocky Mountain Trophy Hunter",[],"Xantera","WizardWorks",{"NA":2000},false,2000],
["gbc-80254a59dfc12d","Rokumon Tengai Mon-Colle-Knight GB",[],"","Kadokawa Shoten",{"JP":2000},false,2000],
["gbc-e60cb2033691e1","Roland Garros French Open",[],"Visual Impact","Cryo Interactive",{"EU":2000},false,2000],
["gbc-185eba9d08438a","Ronaldo V-Soccer",["Ronaldo V-Football","UEFA 2000"],"Bit Managers","Infogrames",{"NA":2001,"EU":2001},true,2001],
["gbc-ad6b38d87fbe9f","Roswell Conspiracies: Aliens, Myths & Legends",[],"Crawfish Interactive","Red Storm Entertainment",{"NA":2001,"EU":2001},false,2001],
["gbc-8fa17bf2ddba5e","Rox",[],"Altron","Titus Software",{"JP":1999,"NA":2000,"EU":2001},true,1999],
["gbc-20762d439dee8d","RPG Tsukuru GB",[],"Kuusou Kagaku","ASCII Entertainment",{"JP":2000},false,2000],
["gbc-1d344bcf5f85d8","Rugrats: Time Travelers",[],"Software Creations","THQ",{"NA":1999,"EU":2000},true,1999],
["gbc-d174ec7bbed30f","Rugrats: Totally Angelica",[],"Tiertex","THQ",{"NA":2000,"EU":2000},false,2000],
["gbc-ea1e4ce3b21cfc","Rugrats in Paris: The Movie",[],"Software Creations","THQ",{"NA":2000,"EU":2001},false,2000],
["gbc-3daf80d7945596","The Rugrats Movie",[],"Software Creations","THQ",{"NA":1999,"EU":1999},true,1999],
["gbc-5110b2e9c67b29","Sabrina the Animated Series: Spooked!",[],"WayForward","Simon & Schuster Interactive",{"NA":2001,"EU":2001},false,2001],
["gbc-8a53d1547bdfc1","Sabrina the Animated Series: Zapped!",[],"WayForward","Simon & Schuster Interactive",{"NA":2000,"EU":2000},false,2000],
["gbc-7e5aa3d3cd757d","Sakata Gorou Kudan no Renju Kyoushitsu",[],"","Culture Brain",{"JP":1999},true,1999],
["gbc-d28cb5630e9c2a","Sakura Taisen GB: Geki Hana Kumi Nyuutai!",[],"","Media Factory",{"JP":2000},false,2000],
["gbc-0c5e32374cd1ff","Sakura Taisen GB2: Thunder Volt Sakusen",[],"","Sega",{"JP":2001},false,2001],
["gbc-e2492ac20cb9ca","Samurai Kid",[],"Biox","Koei",{"JP":2001},false,2001],
["gbc-518526c540fa73","San Francisco Rush 2049",[],"Handheld Games","Midway",{"NA":2000,"EU":2000},false,2000],
["gbc-7c94becd74b117","San Goku Shi: Game Boy Ban 2",[],"","Koei",{"JP":1999},true,1999],
["gbc-2a3097456c148e","Sanrio Timenet: Kako Hen",[],"TOSE","Imagineer",{"JP":1998},true,1998],
["gbc-ce15b4c1159cf7","Sanrio Timenet: Mirai Hen",[],"TOSE","Imagineer",{"JP":1998},true,1998],
["gbc-590732782e2184","Santa Claus Junior",[],"Neon Studios","JoWooD Productions",{"EU":2001},false,2001],
["gbc-a43ef3822aab2b","Scrabble",[],"Runecraft","Ubi Soft",{"EU":2001},false,2001],
["gbc-d1d687974dbe3c","Scooby-Doo! Classic Creep Capers",[],"Software Creations","THQ",{"NA":2001,"EU":2001},false,2001],
["gbc-52b1a1cf162912","SD Hiryuu no Ken EX",[],"","Culture Brain",{"JP":1999},true,1999],
["gbc-4353ad93cd9202","Seipoi Densetsu",[],"","Gaps",{"JP":2000},true,2000],
["gbc-15b6e7405816a7","Seme COM Dungeon: Drururuaga",[],"Kuusou Kagaku","Namco",{"JP":2000},true,2000],
["gbc-6119bcecc8c9f8","Senkai Ibonroku Juntei Taisen: TV Animation Senkaiden Houshin Engi Yori",[],"","Banpresto",{"JP":2000},true,2000],
["gbc-79872b2ef8b8a8","Sesame Street: Elmo's 123s",[],"Bonsai Entertainment Corporation","NewKidCo NA Ubi Soft EU",{"NA":1999,"EU":2001},true,1999],
["gbc-59598d02ca5204","Sesame Street: Elmo's ABCs",[],"Bonsai Entertainment Corporation","NewKidCo NA Ubi Soft EU",{"NA":1999,"EU":2001},true,1999],
["gbc-c0e3e76db871f9","Sesame Street: The Adventures of Elmo in Grouchland",[],"Bonsai Entertainment Corporation","NewKidCo NA Ubi Soft EU",{"NA":1999,"EU":2000},true,1999],
["gbc-3cde5417a6d1aa","Sesame Street Sports",[],"Bonsai Entertainment Corporation","NewKidCo NA Ubi Soft EU",{"NA":2001,"EU":2001},false,2001],
["gbc-960f4b7be7a982","Sgt. Rock: On the Frontline",["Front Line: The Next Mission"],"Altron","Bam! Entertainment",{"JP":2001,"NA":2000},false,2000],
["gbc-70e4d943480ffe","Shadowgate Classic",["Shadowgate Returns"],"Infinite Ventures","Nintendo NA/EU Kemco JP",{"JP":1999,"NA":1999,"EU":1999},true,1999],
["gbc-99a7f674d48259","Shaman King Chou Senjiryakketsu: Funbari Hen",[],"Studio Saizensen","King Records",{"JP":2001},false,2001],
["gbc-48682bdded3864","Shaman King Chou Senjiryakketsu: Meramera Hen",[],"Studio Saizensen","King Records",{"JP":2001},false,2001],
["gbc-017d8fa413bba8","Shamus",[],"Junglevision Software","Vatical Entertainment NA Telegames EU",{"NA":2000,"EU":2000},true,2000],
["gbc-52a82775fa103d","Shanghai Pocket",[],"Sunsoft","Sunsoft",{"NA":1998,"EU":1998},true,1998],
["gbc-e81f993d4f3c81","Shantae",[],"WayForward","Capcom",{"NA":2002},false,2002],
["gbc-bff3e3b8f6473b","Shaun Palmer's Pro Snowboarder",[],"ITL","Activision",{"NA":2001},false,2001],
["gbc-1b094e1fd82c46","Shin Megami Tensei Devil Children: Aka no Shou",[],"Multimedia Intelligence Transfer","Atlus",{"JP":2000},true,2000],
["gbc-2f5268176247ec","Shin Megami Tensei Devil Children: Kuro no Shou",[],"Multimedia Intelligence Transfer","Atlus",{"JP":2000},true,2000],
["gbc-bf926b994866cf","Shin Megami Tensei Devil Children: Shiro no Shou",[],"Multimedia Intelligence Transfer","Atlus",{"JP":2001},false,2001],
["gbc-05319fd1274013","Shin Megami Tensei Trading Card: Card Summoner",[],"","Enterbrain",{"JP":2001},false,2001],
["gbc-40c7971256d408","Shin Seiki Evangelion: Mahjong Hokan Keikaku",[],"Studio Saizensen","King Records",{"JP":2000},false,2000],
["gbc-9ddc39979ffa3d","Shogi 2",[],"","Pony Canyon",{"JP":1999},true,1999],
["gbc-53565c3b16b9b9","Shogi 3",[],"","Pony Canyon",{"JP":2001},true,2001],
["gbc-eb8be50858e7f5","Shoubushi Densetsu Tetsuya: Shinjuku Tenun-hen",[],"","Athena",{"JP":2001},false,2001],
["gbc-57db11f793a6bb","Shrek: Fairy Tale Freakdown",[],"Prolific","TDK Mediactive",{"NA":2001,"EU":2001},false,2001],
["gbc-b5e52d421ef364","The Shutokou Racing",[],"Opera House","Pony Canyon",{"JP":1998},true,1998],
["gbc-01198af3cf3eae","The Simpsons: Night of the Living Treehouse of Horror",[],"Software Creations","THQ",{"NA":2001,"EU":2001},false,2001],
["gbc-970e5e084d2e9a","The Smurfs' Nightmare",["Die Schlumpfe: Im Alptraumland"],"Bit Managers","Infogrames",{"NA":1999,"EU":2000},false,1999],
["gbc-a9ef1d08edb595","Snoopy Tennis",[],"Mermaid Studios","Infogrames",{"JP":2001,"NA":2001,"EU":2001},false,2001],
["gbc-aa81262d4171b9","Snowboard Champion",[],"Dream Japan","Bottom Up",{"JP":2000},false,2000],
["gbc-78aaf29cdc09d5","Snow White and the Seven Dwarfs",[],"Planet Interactive","Ubi Soft",{"NA":2001,"EU":2001},false,2001],
["gbc-cf76a18d4b05ab","Soccer Manager",[],"Broadsword Interactive","Acclaim Entertainment",{"EU":2000},false,2000],
["gbc-c41c42c79772ec","Soukoban Densetsu: Hikari to Yami no Kuni",[],"","J-Wing",{"JP":1999},true,1999],
["gbc-046c2df070e6da","Soreike! Anpanman: 5tsu no Tou no Ousama",[],"Graphic Research","Tamsoft",{"JP":2000},false,2000],
["gbc-e904b69c126bf2","Soreike! Anpanman: Fushigi na Nikoniko Album",[],"Graphic Research","Tamsoft",{"JP":1999},true,1999],
["gbc-433a0a89bc4633","Soul Getter: Houkago Bouken RPG",[],"","Micro Cabin",{"JP":2000},true,2000],
["gbc-de50a193c0e6b7","Space Invaders",["Space Invaders X"],"Crawfish Interactive","Activision NA/EU Taito JP",{"JP":2000,"NA":1999,"EU":1999},true,2000],
["gbc-25f6f8a79977cf","Space Marauder",["Burai Fighter Color"],"KID","Agetec NA KID JP",{"JP":1999,"NA":2000},false,1999],
["gbc-13ac51ed304a89","Space-Net: Cosmo Blue",[],"","Imagineer",{"JP":2001},false,2001],
["gbc-8f812b467d64d6","Space-Net: Cosmo Red",[],"","Imagineer",{"JP":2001},false,2001],
["gbc-a90969686fc8f5","Space Station Silicon Valley",[],"Tarantula Studios","Take-Two Interactive",{"EU":1999},true,1999],
["gbc-0fc12ed14135db","Spawn",[],"Konami","Konami",{"NA":1999},false,1999],
["gbc-be07f4883ddd82","Speedy Gonzales: Aztec Adventure",[],"Sunsoft","Sunsoft",{"NA":1999,"EU":2000},true,1999],
["gbc-acc5298da7e6c2","Spider-Man",[],"Vicarious Visions","Activision NA/EU Success JP",{"JP":2001,"NA":2000,"EU":2000},false,2001],
["gbc-27f3c0ae76a6fa","Spider-Man 2: The Sinister Six",["Spider-Man 2: Enter the Sinister Six"],"Torus Games","Activision",{"NA":2001,"EU":2001},false,2001],
["gbc-5c6ede3914b19f","Spirou: The Robot Invasion",[],"Planet Interactive","Ubi Soft",{"EU":2000},false,2000],
["gbc-f8746b681bff3c","SpongeBob SquarePants: Legend of the Lost Spatula",[],"Vicarious Visions","THQ",{"NA":2001,"EU":2001},false,2001],
["gbc-09bff3bb51700e","Spy vs. Spy",[],"Kemco","Vatical Entertainment NA Kemco EU/JP",{"JP":1999,"NA":1999,"EU":1999},false,1999],
["gbc-a3d31a33010c6b","Star Ocean: Blue Sphere",[],"tri-Ace","Enix",{"JP":2001},true,2001],
["gbc-9dfe6b9aa1eb70","Star Wars: Yoda Stories",[],"Torus Games","THQ",{"NA":1999,"EU":1999},true,1999],
["gbc-2ca145e6b9ba51","Star Wars Episode I: Obi-Wan's Adventures",[],"HotGen","THQ",{"NA":2000,"EU":2000},false,2000],
["gbc-4368af0c495e1e","Star Wars Episode I: Racer",[],"Pax Softonica","Nintendo",{"NA":1999,"EU":1999},false,1999],
["gbc-52b3772b6f0ac5","Street Fighter Alpha: Warriors' Dreams",[],"Crawfish Interactive","Capcom NA/JP Virgin Interactive EU",{"JP":2001,"NA":2000,"EU":1999},false,1999],
["gbc-f3b6557b4f406c","Stuart Little: The Journey Home",[],"Tiertex","Activision",{"NA":2001,"EU":2001},false,2001],
["gbc-efad7a4a1b5793","Super Black Bass: Real Fight",[],"HOT B","Starfish",{"JP":1999},false,1999],
["gbc-b903c6ba8aba5b","Super Bombliss DX",[],"TOSE","Bullet Proof Software",{"JP":1999},true,1999],
["gbc-ce3a0daff1f7df","Super Breakout",[],"Morning Star Multimedia","Majesco",{"NA":1998,"EU":1999},true,1998],
["gbc-472770dd71cc63","Super Chinese Fighter EX",[],"","Culture Brain",{"JP":1999},false,1999],
["gbc-5657bdc4225740","Super Doll Licca-chan: Kisekae Daisakusen",[],"","Vial One",{"JP":2000},false,2000],
["gbc-8535dc218fcc7c","Super Me-Mail GB: Me-Mail Bear no Happy Mail Town",[],"","Konami",{"JP":2000},false,2000],
["gbc-5f38484153122a","Super Mario Bros. Deluxe",[],"Nintendo R&D2","Nintendo",{"JP":2000,"NA":1999,"EU":1999},false,1999],
["gbc-84452222f0537f","Super Real Fishing",[],"Bottom Up","Bottom Up",{"JP":1999},false,1999],
["gbc-3f2245469becd4","Super Robot Pinball",[],"","Media Factory",{"JP":2001},false,2001],
["gbc-096a66cea228aa","Super Robot Wars: Link Battler [ broken anchor ]",["broken anchor"],"Amble","Banpresto",{"JP":1999},true,1999],
["gbc-4a7b3ac1d6ea25","Supercross Freestyle",[],"Velez & Dubail","Infogrames",{"EU":2000},false,2000],
["gbc-46d1b80475caca","Survival Kids",["Stranded Kids","Survival Kids: Kotou no Boukensha"],"Konami","Konami",{"JP":1999,"NA":1999,"EU":1999},true,1999],
["gbc-ca3ac8cc922f21","Survival Kids 2: Dasshutsu!! Futago-jima",[],"Konami","Konami",{"JP":2000},true,2000],
["gbc-e83b40e639be5a","Suzuki Alstare Extreme Racing",[],"Visual Impact","Ubi Soft",{"EU":1999},false,1999],
["gbc-afaeabca41c526","Sweet Ange",[],"Koei","Koei",{"JP":1999},true,1999],
["gbc-816f0656ebf4b6","Swing",[],"Software 2000","Software 2000",{"EU":null},false,2000],
["gbc-0eca6127273fcd","SWIV",[],"The Conversion Company","Sales Curve Interactive",{"EU":2001},false,2001],
["gbc-fba22216da363c","Sylvanian Families: Otogi no Kuni no Pendant",[],"","Epoch",{"JP":1999},true,1999],
["gbc-027e0a40b48b31","Sylvanian Families 2: Irozuku Mori no Fantasy",[],"","Epoch",{"JP":2000},false,2000],
["gbc-bdc840b8a5d6b6","Sylvanian Families 3: Hoshi Furu Yoru no Sunadokei",[],"","Epoch",{"JP":2001},false,2001],
["gbc-26382c8f8e66d5","Sylvanian Melody: Mori no Nakama to Odori Mashi!",[],"Natsume Co., Ltd.","Epoch",{"JP":2000},true,2000],
["gbc-f784eff3d0e532","Tabaluga",[],"NEON Software GmbH","Infogrames",{"EU":null},true,1999],
["gbc-2de0810a959435","Taisen Tsume Shougi",[],"Athena","Athena",{"JP":2000},false,2000],
["gbc-6f19188db2957d","Tales of Phantasia: Narikiri Dungeon",[],"Alfa System","Namco",{"JP":2000},true,2000],
["gbc-0f1d3ed7a0d455","Tanimura Hitoshi Ryuu Pachinko Kouryaku Daisakusen: Don Quijote ga Iku",[],"","Atlus",{"JP":2000},true,2000],
["gbc-bc02cbc2ef3650","Tarzan",[],"Digital Eclipse","Activision NA/EU Syscom JP",{"JP":2000,"NA":1999,"EU":1999},false,1999],
["gbc-4b5f105f30f43d","Tasmanian Devil: Munching Madness",[],"M4 Limited","Sunsoft",{"NA":1999,"EU":1999},true,1999],
["gbc-e50e95d5cdb826","Taxi 2",[],"Visual Impact","Ubi Soft",{"EU":null},false,2000],
["gbc-08a6f4940884d1","Taxi 3",[],"Visual Impact","Ubi Soft",{"EU":2002},false,2002],
["gbc-ffc9f998484170","Tech Deck Skateboarding",[],"Handheld Games","Activision",{"NA":2001,"EU":2001},false,2001],
["gbc-7deb45bdf5341d","Test Drive 6",[],"Xantera","Infogrames NA Cryo Interactive EU",{"NA":1999,"EU":2000},true,1999],
["gbc-8ee730a9313733","Test Drive 2001",[],"Xantera","Infogrames",{"NA":2000},false,2000],
["gbc-0c48ea7d57de60","Test Drive Cycles",[],"Xantera","Infogrames",{"NA":2000},false,2000],
["gbc-139b663f7857cf","Test Drive Le Mans",["Le Mans 24 Hours"],"Velez & Dubail","Infogrames",{"NA":2000,"EU":2000},false,2000],
["gbc-0fc4e859acb6cb","Test Drive Off-Road 3",["4x4 World Trophy"],"Xantera","Infogrames",{"NA":1999,"EU":2000},true,1999],
["gbc-dbbec7316d5e53","Tetris DX",[],"Nintendo","Nintendo",{"JP":1998,"NA":1998,"EU":1999},true,1998],
["gbc-0b47923a537410","Thomas the Tank Engine & Friends: The Friends of Sodor",[],"Tamsoft","Tamsoft",{"JP":2001},false,2001],
["gbc-9a5c4c23eb4151","Three Lions EU",["Golden Goal","Pro Foot"],"Tarantula Studios","Take 2 Interactive",{"EU":1999},true,1999],
["gbc-11306db8fd11a4","Thunderbirds",[],"Pukka Games","Sales Curve Interactive",{"EU":2000},false,2000],
["gbc-5555e5739ec841","Tiger Woods PGA Tour 2000",[],"Xantera","THQ NA EA Sports EU",{"NA":2000,"EU":1999},true,2000],
["gbc-e43836c06a682c","Tintin: Le Temple Du Soleil",[],"Bit Managers","Infogrames",{"EU":2000},false,2000],
["gbc-0411bc73603dd3","Tintin in Tibet",[],"Bit Managers","Infogrames",{"EU":2001},false,2001],
["gbc-cfd5db0b303ce4","Tiny Toon Adventures: Buster Saves the Day",[],"Warthog","Conspiracy Entertainment",{"NA":2001,"EU":2001},false,2001],
["gbc-6e9ce2c553e932","Tiny Toon Adventures: Dizzy's Candy Quest",[],"Formula","Conspiracy Entertainment",{"EU":2001},false,2001],
["gbc-63489f4de574ce","Titus the Fox",[],"Aqua Pacific","Titus Software",{"NA":2000,"EU":2000},true,2000],
["gbc-639bf1f5511d67","TNN Outdoors Fishing Champ",["Super Black Bass Pocket 3"],"Starfish","ASC Games NA Starfish JP",{"JP":1998,"NA":1999},true,1998],
["gbc-f932202f036720","TOCA Touring Car Championship",[],"Spellbound Entertainment","THQ",{"NA":2001,"EU":2001},false,2001],
["gbc-b361f055bcf2f0","Toki Tori",[],"Two Tribes Interactive","Capcom",{"NA":2001,"EU":2002},false,2001],
["gbc-e78e9a932e53ec","Tokimeki Memorial Pocket: Culture Hen: Komorebi no Melody",[],"KCEK","Konami",{"JP":1999},true,1999],
["gbc-4c6a199b29259a","Tokimeki Memorial Pocket: Sport Hen: Koutei no Photograph",[],"KCEK","Konami",{"JP":1999},true,1999],
["gbc-c713f1f3b83ada","Tokoro-san no Setagaya Country Club",[],"Natsume Co., Ltd.","Natsume Co., Ltd.",{"JP":2000},true,2000],
["gbc-d5c8e5af2e0447","Tom and Jerry",[],"Morning Star Multimedia","Majesco",{"NA":1999,"EU":2000},false,1999],
["gbc-27a6428567d9d0","Tom and Jerry: Mouse Hunt",[],"Conspiracy Entertainment","Conspiracy Entertainment Swing! Entertainment Media AG EU",{"NA":2001,"EU":2000},false,2001],
["gbc-4af75240d24e64","Tom and Jerry in Mouse Attacks!",[],"Warthog","NewKidCo NA Ubi Soft EU",{"NA":2000,"EU":2000},false,2000],
["gbc-ef3aee0fdf1e76","Tomb Raider",[],"Core Design","THQ",{"NA":2000,"EU":2000},false,2000],
["gbc-b97d89b17971d2","Tomb Raider: Curse of the Sword",[],"Core Design","Activision",{"NA":2001,"EU":2001},false,2001],
["gbc-3b547331c4b28c","Tonic Trouble",[],"RFX Interactive","Ubi Soft",{"EU":2000},false,2000],
["gbc-8ed5ea4a091b0e","Tonka Construction Site",[],"Sunset Entertainment","TDK Mediactive",{"NA":2002},false,2002],
["gbc-665191b6fa87dd","Tonka Raceway",[],"Morning Star Multimedia","Hasbro Interactive",{"NA":1999,"EU":1999},false,1999],
["gbc-4c8a4c6219ca48","Tony Hawk's Pro Skater",["Tony Hawk's Skateboarding"],"Natsume Co., Ltd.","Activision",{"NA":2000,"EU":2000},false,2000],
["gbc-8d1dde8bafb10f","Tony Hawk's Pro Skater 2",[],"Natsume Co., Ltd.","Activision",{"NA":2000,"EU":2000},false,2000],
["gbc-650b72ff289982","Tony Hawk's Pro Skater 3",[],"HotGen","Activision",{"NA":2001,"EU":2001},false,2001],
["gbc-2bf3f2376a22c8","Toobin'",[],"Digital Eclipse","Midway",{"NA":2000},false,2000],
["gbc-3d99dd11ca4359","Toonsylvania",[],"RFX Interactive","Ubi Soft",{"NA":2000,"EU":2000},false,2000],
["gbc-48985f895a0ffe","Tootuff",["Titeuf"],"Planet Interactive","Infogrames",{"EU":2001},false,2001],
["gbc-0dfdbde2408ee2","Top Gear Pocket",["Top Gear Rally"],"Vision Works","Kemco",{"JP":1999,"NA":1999,"EU":1999},false,1999],
["gbc-2e78a6b3929bfa","Top Gear Pocket 2",["Top Gear Rally 2"],"Vision Works","Vatical Entertainment NA Kemco EU/JP",{"JP":1999,"NA":2000,"EU":2000},false,1999],
["gbc-bc4aefde2a674f","Top Gun: Firestorm",[],"Fluid Studios","Titus Software",{"NA":2001,"EU":2001},false,2001],
["gbc-cf8a32e40dde29","Toreedo & Batoru Kaado Hiiroo",[],"Nintendo R&D1 Intelligent Systems","Nintendo",{"JP":2000},true,2000],
["gbc-cca4e29a1f0dee","Totsugeki! Pappara Tai",[],"","J-Wing",{"JP":2000},true,2000],
["gbc-e332a3b8585e4d","Towers: Lord Baniff's Deceit",[],"JV Games","Vatical Entertainment NA Telegames EU",{"NA":2000,"EU":2000},false,2000],
["gbc-c97474dd1e0043","Toy Story 2",[],"Tiertex","THQ NA Activision EU",{"NA":1999,"EU":2000},true,1999],
["gbc-c2f8cd44a0f2c7","Toy Story Racer",[],"Tiertex","Activision",{"NA":2001,"EU":2001},false,2001],
["gbc-2b33205be22e13","Trick Boarder",["Trickboarder GP"],"Act Japan","Athena JP Natsume Inc. NA",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-f4ab2d055210d4","Triple Play 2001",[],"Handheld Games","THQ",{"NA":2000,"EU":2000},false,2000],
["gbc-c01b72ff0d0e11","Trouballs",[],"Paragon 5","Capcom",{"NA":2001},false,2001],
["gbc-06bc847629ba30","Tsuriiko!!",[],"","ASCII Entertainment",{"JP":2001},false,2001],
["gbc-646b633a7cf27a","Tsuri Sensei 2",[],"","J-Wing",{"JP":1999},true,1999],
["gbc-a814b0a58fa43d","Turok: Rage Wars",[],"Bit Managers","Acclaim Entertainment",{"NA":2000,"EU":2000},false,2000],
["gbc-d94cc2098553af","Turok 2: Seeds of Evil",["Turok 2: Jikku Senshi"],"Bit Managers","Acclaim Entertainment",{"JP":1999,"NA":1998,"EU":1998},true,1998],
["gbc-871d57ccb527c0","Turok 3: Shadow of Oblivion",[],"Bit Managers","Acclaim Entertainment",{"NA":2000,"EU":2000},false,2000],
["gbc-f7c634722ccafd","Tweenies: Doodles' Bones",[],"Tiertex Design Studios","BBC Multimedia",{"EU":2001},false,2001],
["gbc-60b6a960496cfa","Tweety's High-Flying Adventure",[],"Kemco","Kemco",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-bb50fc81bc6d0f","Tyco R/C Racin' Ratz",[],"KnowWonder","Mattel Interactive",{"NA":2000},false,2000],
["gbc-2b77590609d1d0","Uchuu Nin Tanaka Tarou de RPG Tsukuru GB2",[],"","Enterbrain",{"JP":2001},false,2001],
["gbc-5743e37a4ee413","Ultimate Fighting Championship",[],"Fluid Studios","Crave Entertainment",{"NA":2000,"EU":2001},false,2000],
["gbc-21794e7b91e67f","Ultimate Paintball",[],"Morning Star Multimedia","Majesco",{"NA":2000,"EU":2000},false,2000],
["gbc-d713cf619d9b58","Ultimate Surfing",["Naminori Yarou!!"],"Act Japan","Natsume Inc.",{"JP":2001,"NA":2001,"EU":2001},false,2001],
["gbc-17bcc6fa36e1f8","Uno",[],"HotGen","Mattel Interactive",{"NA":1999,"EU":2000},true,1999],
["gbc-8de552ad76cb24","Vegas Games",[],"Digital Eclipse","3DO",{"NA":2000,"EU":2000},false,2000],
["gbc-b6bccc01b0a7ee","Vigilante 8",[],"Vicarious Visions","Vatical Entertainment",{"NA":1999},false,1999],
["gbc-986e2890737d7a","VIP",[],"Planet Interactive","Ubi Soft",{"NA":2001,"EU":2001},false,2001],
["gbc-a63514fd194912","V-Rally: Edition '99",["V-Rally: Championship Edition"],"Bit Managers","Infogrames NA/EU Spike JP",{"JP":1999,"NA":1999,"EU":1999},false,1999],
["gbc-55668e0cb5bca3","Wacky Races",["Chiki Chiki Machine Mou Race"],"Velez & Dubail","Infogrames NA/EU Syscom JP",{"JP":2001,"NA":2000,"EU":2000},false,2001],
["gbc-1175a27a6af168","Walt Disney World Quest: Magical Racing Tour",[],"Prolific","Activision NA Eidos Interactive EU",{"NA":2000,"EU":2000},false,2000],
["gbc-e48cc5bf75add5","Warau Inu no Bouken GB: Silly Go Lucky!",[],"Capcom","Capcom",{"JP":2001},false,2001],
["gbc-5224c90f6e94cf","Wario Land II",[],"Nintendo R&D1","Nintendo",{"JP":1998,"NA":1999,"EU":1999},true,1998],
["gbc-3fca14555316d1","Wario Land 3",[],"Nintendo R&D1","Nintendo",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-492131524d959f","Warlocked",[],"Bits Studios","Nintendo",{"NA":2000},false,2000],
["gbc-d7d4f8e184c75e","Warriors of Might and Magic",[],"Climax Studios","The 3DO Company",{"NA":2000,"EU":2001},false,2000],
["gbc-8d61c68e7f52b0","Watashi no Kitchen",[],"","Kirat",{"JP":2001},false,2001],
["gbc-84a8f129caf09d","Watashi no Restaurant",[],"","Kirat",{"JP":2002},false,2002],
["gbc-72b6b738a7543a","WCW Mayhem",[],"2n Productions","Electronic Arts",{"NA":2000,"EU":2000},false,2000],
["gbc-87223f44e44ecf","Wendy: Every Witch Way",[],"WayForward Technologies","TDK Mediactive",{"NA":2001,"EU":2001},false,2001],
["gbc-c20337bbaabb12","Wendy: Der Traum von Arizona",[],"Kiddinx","Kiddinx",{"EU":null},false,2002],
["gbc-7432d94b67e747","Wetrix GB",[],"Zed Two Ltd.","Infogrames EU Imagineer JP",{"JP":1999,"EU":2000},true,1999],
["gbc-ab39b879c55930","Who Wants to Be a Millionaire: 2nd Edition",[],"Valleycrest Productions","THQ",{"NA":2000},false,2000],
["gbc-94f846e1625e44","The Wild Thornberrys: Rambler",[],"Vicarious Visions","Mattel Interactive",{"NA":2000},false,2000],
["gbc-1be2b8e4c3f432","Wings of Fury",[],"Magnin & Associates","Red Orb Entertainment",{"NA":1999,"EU":1999},true,1999],
["gbc-d4c4846bbb93a6","Winnie the Pooh: Adventures in the 100 Acre Wood",["Kuma no Pooh-san: Mori no Takaramono"],"TOSE","NewKidCo NA Ubisoft EU Tomy JP",{"JP":2000,"NA":2000,"EU":2000},false,2000],
["gbc-cb35c7de7677a9","Wizardry: Proving Grounds of the Mad Overlord",[],"Game Studio","ASCII Entertainment",{"JP":2001},false,2001],
["gbc-3511fd317c59ca","Wizardry II: Llygamyn no Isan",[],"Game Studio","ASCII Entertainment",{"JP":2001},false,2001],
["gbc-574839d5433017","Wizardry III: Diamond no Kishi",[],"Game Studio","ASCII Entertainment",{"JP":2001},false,2001],
["gbc-4c7fed77b8dd3d","Wizardry Empire",[],"","Starfish",{"JP":1999},false,1999],
["gbc-d51e3ed08a33e0","Wizardry Empire: Fukkatsu no Tsue",[],"","Starfish",{"JP":2000},false,2000],
["gbc-26b20baa321b11","Woody Woodpecker: Escape from Buzz Buzzard Park",[],"Planet Interactive","DreamCatcher Interactive NA Cryo Interactive EU",{"NA":2001,"EU":2001},false,2001],
["gbc-e5bf5777453eb9","Woody Woodpecker Racing",["Woody Woodpecker no Go! Go! Racing"],"Konami","Konami",{"JP":2001,"NA":2000,"EU":2000},false,2001],
["gbc-98ecc6a17961fe","World Destruction League: Thunder Tanks",[],"Sunset Entertainment","The 3DO Company",{"NA":2000,"EU":2001},false,2000],
["gbc-80d93ce76fa98a","The World Is Not Enough",[],"2n Productions","Electronic Arts",{"NA":2001,"EU":2001},false,2001],
["gbc-516abc5c86f9ab","Worms: Armageddon",[],"Infogrames","Infogrames",{"NA":2000,"EU":2000},false,2000],
["gbc-95718798d941f3","WWF Attitude",[],"Crawfish Interactive","Acclaim Sports",{"NA":1999,"EU":1999},false,1999],
["gbc-4d41749ee2338f","WWF Betrayal",[],"WayForward","THQ",{"NA":2001,"EU":2001},false,2001],
["gbc-70e4e9f28092e9","WWF WrestleMania 2000",[],"Natsume Co., Ltd.","THQ",{"NA":1999,"EU":1999},true,1999],
["gbc-39f72863baa20e","X-Men: Mutant Academy",[],"Crawfish Interactive","Activision NA Success JP",{"JP":2001,"NA":2000},false,2000],
["gbc-7eabafb8786a0f","X-Men: Mutant Wars",[],"Avit, Inc.","Activision",{"NA":2000,"EU":2000},false,2000],
["gbc-01780bb9b0c5c0","X-Men: Wolverine's Rage",[],"Digital Eclipse","Activision",{"NA":2001,"EU":2001},false,2001],
["gbc-8a29bee1a8a545","Xena: Warrior Princess",[],"Titus Software","Titus Software",{"NA":2001,"EU":2001},false,2001],
["gbc-b151ca9572aa92","Xtreme Sports",[],"WayForward","Infogrames",{"NA":2000},false,2000],
["gbc-3042fd8da97115","Xtreme Wheels",[],"Spike","Bam! Entertainment NA Bergsala EU",{"NA":2001,"EU":2000},false,2000],
["gbc-275bcef92a60bf","Yakouchuu GB",[],"Athena","Athena",{"JP":1999},false,1999],
["gbc-471aac31ebd2a8","Yars' Revenge",[],"Telegames","Telegames",{"NA":1999,"EU":2000},true,1999],
["gbc-ef330a7429c42d","Yogi Bear: Great Balloon Blast",["Pop'n Pop"],"ITL","Bam! Entertainment NA JVC Music Europe EU Jorudan JP",{"JP":2001,"NA":2000,"EU":2001},false,2000],
["gbc-39222fda2bd1ae","Yu-Gi-Oh! Duel Monsters II: Dark Duel Stories",[],"Konami","Konami",{"JP":1999},true,1999],
["gbc-1ca45bebe0286f","Yu-Gi-Oh! Dark Duel Stories",["Yu-Gi-Oh! Duel Monsters III: Tri-Holy God Advent"],"Konami","Konami",{"JP":2000,"NA":2002,"EU":2003},false,2000],
["gbc-bf3114bd5d0115","Yu-Gi-Oh! Duel Monsters 4: Battle of Great Duelists - Jounouchi Deck",[],"Konami","Konami",{"JP":2000},false,2000],
["gbc-88553f3b7f7efa","Yu-Gi-Oh! Duel Monsters 4: Battle of Great Duelists - Kaiba Deck",[],"Konami","Konami",{"JP":2000},false,2000],
["gbc-2fe807b140b778","Yu-Gi-Oh! Duel Monsters 4: Battle of Great Duelists - Yugi Deck",[],"Konami","Konami",{"JP":2000},false,2000],
["gbc-4904db4d04de61","Yu-Gi-Oh! Monster Capsule GB",[],"Konami","Konami",{"JP":2000},true,2000],
["gbc-52fe37d59a84dc","Zebco Fishing",[],"Vicarious Visions","Vatical Entertainment",{"NA":1999,"EU":2000},false,1999],
["gbc-95d30ea1330e63","Zen-Nippon Shounen Soccer Taikai: Mezase Nippon Ichi!",[],"Boom","Success",{"JP":2001},false,2001],
["gbc-8874af461646bd","Zidane: Football Generation",[],"Aqua Pacific","Cryo Interactive",{"EU":2002},false,2002],
["gbc-142c100fc31f96","Zoboomafoo: Playtime in Zobooland",[],"Vicarious Visions","Encore Software",{"NA":2001},false,2001],
["gbc-d4f38182bc9b8f","Zoids: Jashin Fukkatsu! Genobreaker Hen",[],"Tomy Corporation","Tomy Corporation",{"JP":2000},true,2000],
["gbc-6850dfb1ba6f48","Zoids: Shirogane no Jukishin Liger Zero",[],"Will","Tomy Corporation",{"JP":2001},false,2001],
["gbc-35ac726f4b2f4c","Zok Zok Heroes",[],"KAZe","Media Factory",{"JP":2000},false,2000]];
for(const [id,title,aliases,developer,publisher,years,dual,year] of classicRows){
 GBA_CATALOGUE.push({id,title,aliases,developer,publisher,years,dual,system:id.split('-')[0],original:title,year,euYear:years.EU,regions:Object.keys(years),localTitles:{}});
}
const tvSystems=window.tvArt[1];
const tvMarket=(c,z)=>({nes:z==='JP'?'Famicom':'NES',snes:z==='JP'?'Super Famicom':'SNES',fds:'Famicom Disk System'})[c.system];
for(const [id,title,aliases,developer,publisher,years,dual,year,localTitles] of window.tvRows){
 const system=id.split('-')[0];
 GBA_CATALOGUE.push({id,title,aliases,developer,publisher,years,dual,year,localTitles,system,original:title,euYear:years.EU,regions:Object.keys(years)});
 window.classicMedia[id]=localizedRecord(id,{...window.tvArt[0][id],...window.tvInfo?.[id]});
}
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
 const matches=GBA_CATALOGUE.filter(c=>!c.system&&(!zone||c.regions.includes(zone))&&euNames(c).some(n=>keys.includes(n)));
 return matches.length===1?matches[0].id:null;
};
const euOwnership=new Map();
function gbaRebuildOwnership(){euOwnership.clear();for(const g of allGames){const id=euMatches(g);if(id){const list=euOwnership.get(id)||[];list.push(g);euOwnership.set(id,list)}}}
gbaRebuildOwnership();
function gbaRemoveCopy(id){
 const g=allGames.find(x=>x.id===id);
 if(!g)return {error:'Cet exemplaire n’est plus dans ta collection.'};
 const next={...gbaRemoved,[id]:true};
 if(!save(GBA_REMOVED_KEY,next))return {error:'Impossible d’enregistrer le retrait sur cet appareil. Rien n’a été modifié.'};
 gbaRemoved=next;mergeGames();gbaRebuildOwnership();
 return {id,catalogueId:euMatches(g)};
}
function gbaRemoveButton(g){
 return '<button type="button" class="gba-remove-copy" data-remove-collection="'+esc(g.id)+'" aria-label="'+esc('Retirer de ma collection : '+g.title+' · '+g.region+' · exemplaire '+g.id)+'">Retirer de ma collection</button>';
}
function gbaBindRemove(onRemoved){
 document.querySelectorAll('[data-remove-collection]').forEach(button=>{
  button.onclick=()=>{
   const g=allGames.find(x=>x.id===button.dataset.removeCollection);
   if(!g)return;
   if(!window.confirm('Retirer « '+g.title+' » ('+g.region+', exemplaire '+g.id+') de ta collection ?\n\nSeul cet exemplaire sera retiré. La fiche du catalogue et ta note personnelle seront conservées.'))return;
   const result=gbaRemoveCopy(g.id);
   if(result.error){window.alert(result.error);return}
   onRemoved(result);
  };
 });
}
const euOwnedList=c=>euOwnership.get(c.id)||[];
const euOwned=c=>euOwnedList(c)[0];
const euBase=c=>{
 const owned=euOwned(c), e=EU_EDITORIAL[c.id];
 return {genre:(owned&&genreTypes(owned)[0]!=='À renseigner'&&genreTypes(owned)[0]!=='À compléter'?genreTypes(owned)[0]:'')||e?.[0]||'',synopsis:owned?.synopsis||e?.[1]||'',gameplay:e?.[2]||EU_OWNED_GAMEPLAY[c.id]||owned?.desc||'',image:owned?.image||'',owned};
};
const gbaZoneFromQuery=q=>({eu:'EU',jp:'JP',usa:'NA',na:'NA'})[q]||'';
const gbaCatalogueURL=z=>'?catalogue='+(GBA_ZONE_QUERY[z]||'world');
const gbaZoneChips=c=>gbaZones(c).map(z=>'<span class="score-chip" title="'+esc(GBA_ZONE_LABEL[z])+'">'+esc(GBA_ZONE_SHORT[z])+'</span>').join('');
const gbaYear=c=>c.year?String(c.year):'—';
const gbaYearLabel=(c,z)=>z?(c.years[z]?String(c.years[z]):c.system?'—':gbaYear(c)+'*'):gbaYear(c);
const gbaReleaseRows=c=>gbaZones(c).map(z=>'<div class="gba-release-row"><div><strong>'+esc(GBA_ZONE_LABEL[z])+'</strong><p class="tiny muted">'+(c.localTitles[z]?esc(c.localTitles[z]):'Titre local non renseigné')+'</p></div><div style="text-align:right"><strong>'+esc(c.years[z]||'—')+'</strong><p class="tiny muted">'+(c.years[z]?'Année renseignée':'Date non renseignée')+'</p></div></div>').join('');
const EU_CACHE_KEY='gbaMuseum.eu.enrichment.v1';
let euCache=read(EU_CACHE_KEY,{});
if(!euCache||typeof euCache!=='object'||Array.isArray(euCache))euCache={};
const euCached=c=>{
 if(c.system)return window.classicMedia?.[c.id]||{};
 const local=euCache[c.id]||{},shared=window.GBA_DAILY?.records?.[c.id]||{};
 if(!shared.article)return local;
 const [older,newer]=(Number(local.loaded)||0)>(Number(shared.loaded)||0)?[shared,local]:[local,shared];
 const merged={...older,...newer};
 for(const [k,v] of Object.entries(older))if(v!=null&&(merged[k]==null||merged[k]===''||(Array.isArray(merged[k])&&!merged[k].length)))merged[k]=v;
 merged.reception={...(older.reception||{}),...(newer.reception||{})};
 merged.reviews={...(older.reviews||{}),...(newer.reviews||{})};
 if(merged.article)merged.notFound=false;
 return merged;
};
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
const euPlatform=p=>/game\s*boy\s*advance|\bGBA\b|ゲームボーイアドバンス|Game Boy Advance/i.test(p.extract||'');
const euTitleCore=s=>euNorm(String(s||'').replace(/\s*\((?:[^)]*(?:video game|jeu vidéo|game boy advance|\d{4})[^)]*)\)\s*$/i,''));
function euAccept(c,p){
 if(!p||p.missing||p.pageprops?.disambiguation!==undefined||!euPlatform(p))return false;
 const names=euNames(c),match=names.includes(euTitleCore(p.title));
 // Never choose a different sequel merely because the search engine ranks it highly.
 return match;
}
const euWikiProps={prop:'info|extracts|langlinks|pageimages|pageprops',inprop:'url',exintro:'1',explaintext:'1',exlimit:'5',lllimit:'max',piprop:'thumbnail|name',pithumbsize:'400',pilicense:'free',redirects:'1'};
async function euFind(c){
 const req=await euApi('en.wikipedia.org',{action:'query',...euWikiProps,titles:[...new Set([c.original,c.title,c.original+' (video game)',c.original+' (Game Boy Advance game)',...c.aliases])].slice(0,5).join('|')});
 let pg=(req.query?.pages||[]).find(p=>euAccept(c,p));
 if(!pg){
  const res=await euApi('en.wikipedia.org',{action:'query',...euWikiProps,generator:'search',gsrsearch:'"'+c.original+'" "Game Boy Advance"',gsrlimit:'5'});
  pg=(res.query?.pages||[]).find(p=>euAccept(c,p));
 }
 if(!pg){
  for(const lang of ['fr','ja']){
   const names=[...new Set([c.title,c.original,...c.aliases,...Object.values(c.localTitles||{})])].filter(Boolean);
   if(lang==='ja'&&!names.some(n=>/[ぁ-んァ-ン一-龯]/.test(n)))continue;
   try{const res=await euApi(lang+'.wikipedia.org',{action:'query',...euWikiProps,titles:names.slice(0,5).join('|')});const p=(res.query?.pages||[]).find(p=>euAccept(c,p));if(p)return {[lang]:p}}catch{}
  }
  return null;
 }
 let fr=null;
 const frTitle=pg.langlinks?.find(l=>l.lang==='fr')?.title;
 if(frTitle){
  try{const res=await euApi('fr.wikipedia.org',{action:'query',...euWikiProps,titles:frTitle});const p=res.query?.pages?.[0];if(p&&!p.missing&&p.pageprops?.disambiguation===undefined&&euPlatform(p))fr=p}catch{}
 }
 let ja=null;
 const jaTitle=pg.langlinks?.find(l=>l.lang==='ja')?.title;
 if(jaTitle){try{const res=await euApi('ja.wikipedia.org',{action:'query',...euWikiProps,titles:jaTitle});const p=res.query?.pages?.[0];if(p&&!p.missing&&p.pageprops?.disambiguation===undefined&&euPlatform(p))ja=p}catch{}}
 return {en:pg,fr,ja};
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
 if(!force&&prior.loaded&&prior.reviewScan&&prior.receptionScan&&prior.criticalScanV2&&Date.now()-prior.loaded<7*86400000)return prior;
 const found=await euFind(c);
 if(!found){if(prior.article)return prior;const data={loaded:Date.now(),notFound:true,reviewScan:true,receptionScan:true,criticalScanV2:true};euStore(c,data);return data}
 const opts=[found.fr&&['fr',found.fr],found.en&&['en',found.en],found.ja&&['ja',found.ja]].filter(Boolean);
 const primary=opts[0],source=euArticle(primary[0],primary[1]),d={loaded:Date.now(),article:source,genres:[],synopsis:'',gameplay:'',intro:primary[1].extract||'',introSource:source,reviews:{...(prior.reviews||{})},reviewScan:true,reception:{...(prior.reception||{})},receptionScan:true,criticalScanV2:true};
 const imageOption=opts.find(([lang,p])=>euValidImage(p.thumbnail?.source)&&p.pageimage);
 if(imageOption){const [lang,p]=imageOption;d.image={url:p.thumbnail.source,source:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(p.pageimage.replace(/ /g,'_'))}}
 const item=(found.en||found.fr||found.ja)?.pageprops?.wikibase_item;
 if(item){d.item=item;try{d.genres=await euWikidata(item)}catch{d.genresError=true}}
 for(const [lang,p] of opts){
  if(d.synopsis&&d.gameplay&&d.reviews.mc&&d.reviews.gr&&d.reception[lang])continue;
  try{
   const secs=await euSections(lang,p);
   if(!d.reception[lang]){try{
    const found=secs.find(s=>/^(reception|critical reception|accueil|accueil critique|réception|réception critique|critiques|評価|批評|反響|レビュー|評価・反響)$/i.test(euPlain(s.line).replace(/<[^>]*>/g,'')));
    if(found){const value=await euSectionText(lang,p,found);if(value)d.reception[lang]={text:value,source:euArticle(lang,p)}}
   }catch{d.receptionScan=false}}
   if(!d.reviews.mc||!d.reviews.gr){try{const r=await gbaRetrieveWikiReviews(lang,p,secs);d.reviews={...r,...d.reviews}}catch{d.reviewScan=false}}
   for(const [field,re] of [['synopsis',/^(plot|story|storyline|synopsis|intrigue|scénario|histoire|trame)$/i],['gameplay',/^(gameplay|game mechanics|système de jeu|jouabilité|principe du jeu|mécaniques de jeu)$/i]]){
    if(d[field])continue;
    const sec=secs.find(s=>re.test(euPlain(s.line).replace(/<[^>]*>/g,'')));
    if(sec){d[field]=await euSectionText(lang,p,sec);d[field+'Source']=euArticle(lang,p)}
   }
  }catch{d.sectionsError=true;d.receptionScan=false}
 }
 euStore(c,d);return euCached(c);
}
function gbaRandomGameURL(currentId='',random=Math.random){
 const choices=GBA_CATALOGUE.filter(c=>c.id!==currentId);
 const game=choices[Math.floor(random()*choices.length)];
 return game?'?titre='+encodeURIComponent(game.id):'?catalogue=world';
}
function euNavigation(){
 const removalStyle=document.createElement('style');removalStyle.textContent='.gba-remove-copy{border:1px solid #bd5364!important;color:#9e364a!important;background:transparent!important;border-radius:999px!important;font-weight:650;white-space:normal}.gba-remove-copy:hover,.gba-remove-copy:focus-visible{background:#fce7eb!important;color:#8b2036!important}.gba-owned-copy{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:6px}.gba-owned-copy .gba-remove-copy{font-size:.85rem;padding:7px 12px}.gba-collection-links{align-items:flex-start;flex-direction:column}';document.head.appendChild(removalStyle);
 const critiqueStyle=document.createElement('style');critiqueStyle.textContent=".gba-critique-window{margin-top:16px}.gba-critique-entry{border-top:1px solid var(--line,#ddd);padding:14px 0}.gba-critique-entry:first-of-type{border-top:0}.gba-review-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:12px 0}.gba-review-pair>div{min-width:0;overflow-wrap:anywhere;border:1px solid var(--line,#ddd);border-radius:11px;padding:12px}.gba-review-pair small{display:block;font-weight:700;margin-bottom:8px}.gba-review-pair p{white-space:pre-line}.gba-review-pair ul,.gba-critique-entry ul{padding-left:20px;margin:8px 0}.gba-review-pair li{margin:5px 0}.gba-pros h3{color:#247a4c}.gba-cons h3{color:#b43f49}.gba-critique-entry h3{margin:0 0 8px}.gba-critique-entry summary{cursor:pointer;font-weight:650}@media(max-width:480px){.gba-review-pair{gap:7px}.gba-review-pair>div{padding:8px;font-size:.86rem}.gba-review-pair ul{padding-left:14px}}";document.head.appendChild(critiqueStyle);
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
 if(nav&&!document.querySelector('#search-nav'))nav.insertAdjacentHTML('beforebegin','<a class="nav-link" id="search-nav" href="?rechercher=1" '+(new URLSearchParams(location.search).has('rechercher')?'aria-current="page"':'')+'>Rechercher un jeu</a>');
 const videoStyle=document.createElement('style');videoStyle.textContent='.gba-gameplay-host{position:relative;width:100%;min-height:200px;display:grid;align-content:center}.gba-gameplay-host #gba-gameplay-image{min-height:200px;display:grid;place-items:center}.gba-gameplay-host #gba-gameplay-image[hidden],.gba-gameplay-host #gba-gameplay-player[hidden]{display:none!important}.gba-gameplay-host #gba-gameplay-player{width:100%;min-height:200px;aspect-ratio:4/3;background:#171421;overflow:hidden;border-radius:8px}.gba-gameplay-host iframe{display:block;width:100%;height:100%;min-height:200px;border:0}.gba-gameplay-links{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0;font-size:12px}.gba-gameplay-links .button{font-size:12px;min-height:34px;padding:5px 9px}';document.head.appendChild(videoStyle);
 const searchStyle=document.createElement('style');searchStyle.textContent='.header #search-nav[aria-current="page"]{background:#fff;color:var(--indigo);border-color:#fff}.gba-search-panel{padding:18px;margin-bottom:18px}.gba-search-panel input{width:100%;margin-top:8px}.gba-search-results{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:12px}.gba-search-result{display:flex;align-items:center;gap:14px;padding:12px;min-width:0;text-decoration:none!important;color:inherit!important}.gba-search-result:hover,.gba-search-result:focus-visible{border-color:var(--purple)}.gba-search-result .gba-search-thumb{width:96px;height:80px;flex-shrink:0;display:grid;place-items:center;overflow:hidden;border-radius:8px}.gba-search-thumb img{width:100%;height:100%;object-fit:contain}.gba-search-result h2{font-size:16px;margin:0 0 4px;overflow-wrap:anywhere}.gba-search-result small{display:block}.gba-search-result .placeholder{font-size:10px!important;min-height:0!important;padding:4px!important}.gba-search-result .placeholder span{font-size:14px!important}@media(min-width:731px) and (max-width:1220px){.header.wrap{height:auto;min-height:88px;flex-wrap:wrap;padding-block:12px;justify-content:center}.header #catalogue-nav{margin-left:0!important}}';document.head.appendChild(searchStyle);
 gbaWishNav();
}
function gbaSearchNorm(s){return clean(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function gbaSearchGames(q){
 const needle=gbaSearchNorm(q);if(!needle)return [];
 const compact=needle.replace(/ /g,''),words=needle.split(' ');
 return GBA_CATALOGUE.map(c=>{
  const names=[c.title,c.original,...c.aliases,...Object.values(c.localTitles||{})].map(gbaSearchNorm).filter(Boolean);
  const score=Math.max(-1,...names.map(n=>n===needle?4:n.startsWith(needle)?3:n.includes(needle)||n.replace(/ /g,'').includes(compact)?2:words.every(w=>n.includes(w))?1:-1));
  return {c,score};
 }).filter(x=>x.score>=0).sort((a,b)=>b.score-a.score||a.c.title.localeCompare(b.c.title,'fr')).map(x=>x.c);
}
function renderAddSearch(){
 document.title='Nintendo Retro Museum — Rechercher un jeu';
 app.innerHTML='<a class="back" href="index.html">‹ Ma collection</a><section class="hero"><div><h1>Rechercher un jeu</h1><p class="muted">Trouve un jeu du catalogue mondial et ajoute son édition à ta collection.</p></div></section><section class="panel gba-search-panel"><label for="gba-add-query">Titre du jeu</label><input id="gba-add-query" type="search" placeholder="Ex. Pokémon Émeraude, Metroid, ファイアーエムブレム…" autocomplete="off"></section><p id="gba-add-count" class="count" aria-live="polite"></p><div id="gba-add-results" class="gba-search-results"></div><div class="actions" style="justify-content:center;margin:20px 0"><button id="gba-add-more" hidden>Afficher plus de résultats</button></div>';
 const input=document.querySelector('#gba-add-query'),more=document.querySelector('#gba-add-more');
 let limit=24;
 input.value=new URLSearchParams(location.search).get('q')||'';
 const draw=()=>{
  const results=gbaSearchGames(input.value);
  document.querySelector('#gba-add-count').textContent=!input.value.trim()?'':results.length+' résultat'+(results.length===1?'':'s');
  document.querySelector('#gba-add-results').innerHTML=results.slice(0,limit).map(c=>'<a class="panel gba-search-result" href="?titre='+encodeURIComponent(c.id)+'&depuis=recherche&q='+encodeURIComponent(input.value)+'"><div class="gba-search-thumb">'+euThumb(c,euCached(c))+'</div><div><h2>'+esc(c.title)+'</h2><small>'+platforms[platform(c)]+' · '+esc(gbaYear(c))+' · '+esc(euGenre(c)||'')+'</small><div class="score-chips">'+gbaZoneChips(c)+'</div>'+(euOwned(c)?'<small>✓ Déjà dans ma collection</small>':'')+'</div></a>').join('')||'<p class="muted">'+(input.value.trim()?'Aucun jeu trouvé. Essaie un titre alternatif ou seulement une partie du nom.':'Saisis quelques lettres du titre pour commencer.')+'</p>';
  more.hidden=results.length<=limit;
 };
 input.addEventListener('input',()=>{limit=24;draw()});
 more.onclick=()=>{limit+=24;draw()};draw();input.focus?.();
}
function gbaAddEdition(c,zone){
 if(!c||!gbaZones(c).includes(zone))return {error:'Choisis une édition disponible.'};
 const id=gbaNextCopyId();
 const base=euBase(c),d=euCached(c),title=c.localTitles[zone]||c.title,genre=(base.genre==='À renseigner'||base.genre==='À compléter'?'':base.genre)||d.genres?.[0]||'';
 const g={id,catalogueId:c.id,title,year:c.years[zone]||c.year,region:GBA_ZONE_PERSONAL[zone],genre,types:base.owned&&genre&&genreTypes(base.owned)[0]===genre?genreTypes(base.owned):genre?[genre]:[],synopsis:base.synopsis||'',desc:base.gameplay||'',condition:c.system==='fds'?'Disquette seule':'Cartouche seule',language:'À vérifier',image:'',purchase:null,value:null,ebayQuery:title,pcTitle:title,pcConsole:tvMarket(c,zone)?(zone==='EU'?'PAL ':'')+tvMarket(c,zone):c.system?({EU:'PAL ',JP:'JP ',NA:''})[zone]+(c.dual||c.system==='gbc'?'GameBoy Color':'GameBoy'):({EU:'PAL GameBoy Advance',JP:'JP GameBoy Advance',NA:'GameBoy Advance'})[zone]};
 const next={...overrides,[id]:g};
 if(!save('gbaMuseum.games.v2',next))return {error:'Impossible d’enregistrer le jeu sur cet appareil. Vérifie le stockage disponible.'};
 overrides=next;mergeGames();
 const copies=euOwnedList(c).slice();copies.push(g);euOwnership.set(c.id,copies);
 return {id};
}
function windowMuseumGames(){return allGames}
function windowMuseumTitles(){return GBA_CATALOGUE}
function renderGBACatalogue(initialZone='',wishlistOnly=false){
 const GBA_CATALOGUE=windowMuseumTitles().filter(inScope);
 const baseCount=GBA_CATALOGUE.filter(c=>euOwned(c)).length;
 const zoneCount=z=>GBA_CATALOGUE.filter(c=>!z||c.regions.includes(z)).length;
 const view=initialZone?GBA_CATALOGUE.filter(c=>c.regions.includes(initialZone)):GBA_CATALOGUE;
 const selectedOwned=view.filter(c=>euOwned(c)).length;
 document.title=wishlistOnly?'Nintendo Retro Museum — À acheter':'Nintendo Retro Museum — Catalogue '+(initialZone?GBA_ZONE_LABEL[initialZone]:'mondial');
 app.innerHTML=(wishlistOnly?'<section class="hero"><div><h1>À acheter</h1><p class="muted">Les jeux de ta liste d’achats, toutes régions confondues.</p></div><a class="button" href="?catalogue=world">Catalogue mondial</a></section>':'<section class="hero"><div><span class="meta">NINTENDO RETRO MUSEUM · TOUTES ZONES</span><h1>Catalogue mondial</h1><p class="muted">Un jeu, une fiche. Les éditions régionales sont regroupées.</p></div><a class="button" href="index.html">Ma collection</a></section><nav class="gba-region-switch" aria-label="Régions">'+['',...GBA_ZONES].map(z=>'<a class="button" href="'+gbaCatalogueURL(z)+(Object.hasOwn(platforms,scope)?'&console='+scope:'')+'" '+(z===initialZone?'aria-current="page"':'')+'>'+esc(z?GBA_ZONE_LABEL[z]:'Toutes les régions')+' <small>'+zoneCount(z).toLocaleString('fr-FR')+'</small></a>').join('')+'</nav><section class="stats gba-catalogue-stats"><div class="stat"><small>Jeux uniques · trois zones</small><strong>'+GBA_CATALOGUE.length.toLocaleString('fr-FR')+'</strong><small>Sans doublons de localisation</small></div><div class="stat"><small>Jeux différents dans ma collection</small><strong>'+baseCount+'</strong><small>Exemplaires régionaux regroupés ici</small></div><div class="stat"><small>'+(initialZone?'Titres de cette zone que je possède':'Progression du catalogue')+'</small><strong>'+selectedOwned+' / '+view.length+'</strong><small>'+Math.round(selectedOwned/view.length*1000)/10+' % · toutes éditions confondues</small></div></section><p class="notice">Europe/PAL, Japon et Amérique du Nord (USA) : un même titre peut appartenir à plusieurs zones. Les jeux exclusifs à d’autres zones ne sont pas inclus. Les titres locaux, années et régions proviennent de la <a target="_blank" rel="noopener" href="'+EU_LIST_SOURCE+'">liste Wikipédia</a> (17/12/2026). Un astérisque (*) signale une année connue mais sans date documentée pour la zone choisie.</p>')+'<div class="controls"><input id="eu-q" placeholder="Rechercher un titre, même japonais…" aria-label="Rechercher un titre"><select id="eu-year" aria-label="Année"><option value="">Toutes années</option>'+[...new Set(view.map(c=>initialZone?(c.years[initialZone]||c.year):c.year))].filter(Boolean).sort().map(y=>'<option>'+y+'</option>').join('')+'</select><select id="eu-genre" aria-label="Genre"><option value="">Tous les genres</option><option value="__missing">Genre à compléter</option>'+[...new Set(view.map(euGenre).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr')).map(g=>'<option>'+esc(g)+'</option>').join('')+'</select><select id="eu-owned" aria-label="Collection"><option value="">Tous les jeux</option><option value="yes">Dans ma collection (toute région)</option><option value="no">À collectionner</option>'+(initialZone?'<option value="edition">Édition de cette zone possédée</option>':'')+'</select><select id="gba-data-status" aria-label="Notes et cotations"><option value="">Toutes les fiches</option><option value="mc">Avec Metacritic</option><option value="gr">Avec GameRankings</option><option value="ign">Avec IGN (USA)</option><option value="famitsu">Avec Famitsu (Japon)</option><option value="chirimen">Avec Chirimen (Japon)</option><option value="bangumi">Avec Bangumi (Chine)</option><option value="minimap">Avec Minimap (Corée du Sud)</option><option value="unrated">Sans note vérifiée</option><option value="price">Avec au moins une cote</option><option value="missing">Cotation manquante</option></select><select id="gba-sort" aria-label="Trier"><option value="">Titre A–Z</option><option value="mc">Metacritic décroissant</option><option value="gr">GameRankings décroissant</option><option value="ign">IGN décroissant</option><option value="famitsu">Famitsu décroissant</option><option value="chirimen">Chirimen décroissant</option><option value="bangumi">Bangumi décroissant</option><option value="minimap">Minimap décroissant</option><option value="mine">Ma note décroissante</option></select><select id="market-filter" aria-label="Prix recensés"><option value="">Tous les jeux · prix</option><option value="ebay">Avec comparatifs eBay</option><option value="median">Avec médiane eBay</option></select><select id="gba-cover-status" aria-label="Illustrations"><option value="">Toutes illustrations</option><option value="yes">Avec jaquette ou photo</option><option value="no">Sans illustration</option><option value="libretro">Jaquette Libretro</option><option value="igdb">Jaquette IGDB</option></select><select id="eu-exclusive" aria-label="Disponibilité"><option value="">Toutes disponibilités</option><option value="one">Exclusifs à une des 3 zones</option><option value="multi">Sortis dans plusieurs zones</option></select></div><div class="actions" style="justify-content:space-between;margin:12px 0"><p class="count" id="eu-count"></p><div class="actions"><button id="eu-prev">‹ Précédent</button><button id="eu-next">Suivant ›</button></div></div><div id="eu-grid" class="grid"></div><div class="actions" style="justify-content:center;margin:20px 0"><button id="eu-prev2">‹ Précédent</button><span id="eu-page" class="muted" style="align-self:center"></span><button id="eu-next2">Suivant ›</button></div>'+gbaBackupUI();
 gbaBindBackup();
 let page=0,per=36;
 const draw=()=>{
  const q=euNorm(document.querySelector('#eu-q').value),yr=document.querySelector('#eu-year').value,ge=document.querySelector('#eu-genre').value,own=document.querySelector('#eu-owned').value,ex=document.querySelector('#eu-exclusive').value,sort=document.querySelector('#gba-sort').value,coverStatus=document.querySelector('#gba-cover-status').value,dataStatus=document.querySelector('#gba-data-status').value;
  const filter=document.querySelector('#market-filter').value;
  const results=view.filter(c=>(!filter||(initialZone?[initialZone]:gbaZones(c)).some(z=>{
   const row=publicComparisons[c.id+':'+z];return row&&(filter!=='median'||row[3]);
  }))&&(!wishlistOnly||gbaWished(c.id))&&(!q||euNames(c).some(n=>n.includes(q)))&&(!yr||String(initialZone?(c.years[initialZone]||c.year):c.year)===yr)&&(!ge||(ge==='__missing'?!euGenre(c):euGenre(c)===ge))&&(!own||(own==='yes'?!!euOwned(c):own==='edition'?euOwnedList(c).some(g=>gbaPersonalZone(g)===initialZone):!euOwned(c)))&&(!ex||(ex==='one'?gbaZones(c).length===1:gbaZones(c).length>1))&&(!dataStatus||(dataStatus==='unrated'?!Object.keys(gbaCritics(c)).length:['mc','gr','ign','famitsu','chirimen','bangumi','minimap'].includes(dataStatus)?!!gbaCritics(c)[dataStatus]:(dataStatus==='price')===gbaZones(c).some(z=>(!initialZone||z===initialZone)&&(gbaMarketRecord(c,z,'pc')||gbaMarketRecord(c,z,'ebay')))))&&(!coverStatus||(coverStatus==='yes'?!!euWikiPhoto(c,euCached(c)):coverStatus==='no'?!euWikiPhoto(c,euCached(c)):window.GBA_COVERS?.[c.id]?.provider?.toLowerCase()===coverStatus))).sort((a,b)=>(sort?gbaSortScore(b,sort)-gbaSortScore(a,sort):0)||(initialZone?(a.localTitles[initialZone]||a.title):a.title).localeCompare(initialZone?(b.localTitles[initialZone]||b.title):b.title,'fr'));
  const num=Math.max(1,Math.ceil(results.length/per));page=Math.min(page,num-1);
  document.querySelector('#eu-count').textContent=results.length+' jeu'+(results.length===1?'':'x')+' · page '+(page+1)+'/'+num;
  document.querySelector('#eu-page').textContent=(page+1)+' / '+num;
  document.querySelector('#eu-prev').disabled=document.querySelector('#eu-prev2').disabled=page===0;
  document.querySelector('#eu-next').disabled=document.querySelector('#eu-next2').disabled=page>=num-1;
  document.querySelector('#eu-grid').innerHTML=results.slice(page*per,(page+1)*per).map(c=>{
   const name=initialZone?(c.localTitles[initialZone]||c.title):c.title,owned=euOwnedList(c);
   return '<div class="gba-wish-card"><a class="game" href="?titre='+encodeURIComponent(c.id)+(initialZone?'&zone='+initialZone:'')+'"><div class="game-media">'+euThumb(c,euCached(c))+'</div><div class="game-content"><span class="meta">'+platforms[platform(c)]+' · '+esc(gbaYearLabel(c,initialZone))+'</span><h2>'+esc(name)+'</h2>'+(name!==c.title?'<p class="muted tiny">'+esc(c.title)+'</p>':'')+'<div class="score-chips">'+gbaZoneChips(c)+'</div><p class="muted tiny">'+esc(euGenre(c)||'Genre à compléter')+'</p>'+gbaCardRatings(c)+gbaTileCotes(c,initialZone)+'<div class="score-chips" style="margin-top:auto">'+(owned.length?'<span class="score-chip up gba-owned-label">✓ '+esc([...new Set(owned.map(gbaRegionLabel))].join(' · '))+'</span>':'<span class="score-chip">À collectionner</span>')+'</div></div></a>'+gbaWishButton(c.id,wishlistOnly)+gbaPriceShortcuts(c,initialZone)+'</div>';
  }).join('')||(wishlistOnly&&!gbaUser.wishlist.length?'<div class="panel gba-wish-empty"><h2>Ta liste est vide</h2><p class="muted">Sélectionne les jeux que tu aimerais acheter dans le catalogue.</p><a class="button primary" href="?catalogue=world">Explorer le catalogue</a></div>':'<p class="no-results">Aucun jeu ne correspond.</p>');
  gbaBindWishlist(wishlistOnly?draw:null);
  document.querySelectorAll('[data-quick-price]').forEach(form=>{form.onsubmit=e=>{
   e.preventDefault();const c=GBA_BY_ID.get(form.dataset.quickPrice),z=form.dataset.zone;
   const pc=form.querySelector('input').value,eb=form.querySelector('textarea').value,msg=form.querySelector('.message');
   const err=gbaRecordPrice(c,z,today(),pc,eb);if(err){msg.textContent=err;return}draw();
  }});
 };
 document.querySelectorAll('#eu-q,#eu-year,#eu-genre,#eu-owned,#eu-exclusive,#gba-sort,#gba-cover-status,#gba-data-status,#market-filter').forEach(e=>e.addEventListener('input',()=>{page=0;draw()}));
 if(params.get('prix')==='ebay')document.querySelector('#market-filter').value='ebay';
 for(const k of ['#eu-prev','#eu-prev2'])document.querySelector(k).onclick=()=>{page--;draw();window.scrollTo({top:0,behavior:'smooth'})};
 for(const k of ['#eu-next','#eu-next2'])document.querySelector(k).onclick=()=>{page++;draw();window.scrollTo({top:0,behavior:'smooth'})};
 draw();
}
function renderEUDetail(c,initialZone=''){
 document.title='Nintendo Retro Museum — '+c.title;
 const owned=euOwnedList(c),zones=gbaZones(c);
 const preferred=zones.includes(initialZone)?initialZone:(zones.find(z=>!owned.some(g=>gbaPersonalZone(g)===z))||zones[0]);
 const fromSearch=new URLSearchParams(location.search).get('depuis')==='recherche';
 const searchBack='?rechercher=1&q='+encodeURIComponent(new URLSearchParams(location.search).get('q')||'');
 let chosenZone=preferred,adding=false;
 const draw=(d={},state='')=>{
  const base=euBase(c),owned=euOwnedList(c);
  const previous=document.querySelector('#gba-edition')?.value;if(zones.includes(previous))chosenZone=previous;
  const im=euWikiPhoto(c,d,true);
  const genre=base.genre||d.genres?.join(' · ')||'Genre à compléter';
  const synopsis=base.synopsis?'<p>'+esc(base.synopsis)+'</p>':d.synopsis?euExcerpt(d.synopsis,d.synopsisSource):'<p class="muted">Synopsis détaillé non disponible dans les sources consultées.</p>';
  const gameplay=base.gameplay?'<p>'+esc(base.gameplay)+'</p>':d.gameplay?euExcerpt(d.gameplay,d.gameplaySource):'<p class="muted">Gameplay détaillé à compléter ; aucune section spécifique vérifiée.</p>';
  const compilation=['eu-009','eu-010'].includes(c.id)?'<p class="notice">Au Japon, les deux épisodes Advance Wars sont distribués ensemble sous le même titre. Les deux jeux distincts conservent chacun leur fiche.</p>':'';
  app.innerHTML='<a class="back" href="'+(fromSearch?searchBack:gbaCatalogueURL(initialZone))+'">‹ '+esc(fromSearch?'Rechercher un jeu':initialZone?'Catalogue '+GBA_ZONE_LABEL[initialZone]:'Catalogue mondial')+'</a><section class="detail-head"><div class="panel photo-panel">'+gbaGameplayMarkup(c,c.title,euThumb(c,d,true))+'<small>'+esc(im?.caption||'Aucune illustration libre identifiée pour cette fiche.')+(im?.source?' · <a target="_blank" rel="noopener" href="'+esc(im.source)+'">'+esc(im.sourceLabel||'Fichier, auteur et licence')+'</a>':'')+'</small></div><div class="info"><span class="meta">GAME BOY ADVANCE</span><h1>'+esc(c.title)+'</h1><div class="score-chips">'+gbaZoneChips(c)+'</div><dl class="fields"><div><dt>Année connue</dt><dd>'+esc(gbaYear(c))+'</dd></div><div><dt>Genre</dt><dd>'+esc(genre)+(d.item&&!base.genre?' · <a target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/'+esc(d.item)+'">Wikidata</a>':'')+'</dd></div><div><dt>Développeur</dt><dd>'+esc(c.developer||'À compléter')+'</dd></div><div><dt>Éditeur</dt><dd>'+esc((c.publisher||'À compléter').replace(/\^\{([^}]+)\}/g,' ($1)'))+'</dd></div></dl>'+(c.aliases.length?'<p class="muted tiny">Autres titres : '+esc(c.aliases.join(' · '))+'</p>':'')+'<div class="actions"><a class="button" target="_blank" rel="noopener" href="'+esc(d.article?.url||euWikiSearch(c))+'">Wikipédia</a><button id="eu-refresh" '+(state==='Recherche des informations…'?'disabled':'')+'>Actualiser la fiche</button>'+gbaWishButton(c.id)+'</div><p class="tiny muted">'+(state?esc(state):d.notFound?'Aucun article spécifique à ce jeu GBA n’a été identifié.':d.loaded?'Informations récupérées le '+new Date(d.loaded).toLocaleDateString('fr-FR')+'.':'Recherche de la fiche en cours…')+'</p></div></section><section class="market panel"><h2>Éditions par région</h2><div style="margin-top:8px">'+gbaReleaseRows(c)+'</div>'+compilation+'<h3 style="margin-top:16px">Dans ma collection</h3>'+(owned.length?'<div class="gba-collection-links" style="margin-top:8px">'+owned.map(g=>'<div class="gba-owned-copy"><a class="button" href="?jeu='+encodeURIComponent(g.id)+'">✓ '+esc(g.title)+' · '+esc(gbaRegionLabel(g))+' · #'+esc(g.id)+'</a>'+gbaRemoveButton(g)+'</div>').join('')+'</div>':'<p class="muted" style="margin-top:8px">Aucun exemplaire enregistré.</p>')+'<div class="gba-edition-picker" style="margin-top:14px"><label for="gba-edition">Ajouter une édition :</label><select id="gba-edition" aria-label="Région de l’exemplaire">'+zones.map(z=>'<option value="'+z+'" '+(z===chosenZone?'selected':'')+'>'+esc(GBA_ZONE_LABEL[z])+'</option>').join('')+'</select><button class="primary" id="eu-add">'+ (owned.length?'+ Ajouter un autre exemplaire':'+ Ajouter à la collection')+'</button></div><small>Ajout immédiat, sans formulaire. Tu pourras compléter les informations personnelles plus tard.</small><p class="message" id="gba-add-feedback" role="status"></p></section><div id="editor"></div>'+gbaCriticPanel(c,d)+gbaMyRatingPanel(c)+gbaDeepCritiques(c,d)+gbaMarketPanel(c)+gbaCoverReviewPanel(c)+'<section class="market panel"><h2>Synopsis</h2><div style="margin-top:12px">'+synopsis+'</div>'+(base.synopsis&&d.synopsis?'<details><summary>Complément Wikipédia</summary>'+euExcerpt(d.synopsis,d.synopsisSource)+'</details>':'')+'</section><section class="market panel"><h2>Gameplay</h2><div style="margin-top:12px">'+gameplay+'</div>'+(base.gameplay&&d.gameplay?'<details><summary>Complément Wikipédia</summary>'+euExcerpt(d.gameplay,d.gameplaySource)+'</details>':'')+'</section>'+(d.intro?'<section class="market panel"><h2>Présentation encyclopédique</h2><div style="margin-top:12px">'+euExcerpt(d.intro,d.introSource)+'</div><p class="notice">Les articles peuvent traiter de plusieurs versions d’un jeu : certains détails ne sont pas spécifiques à la GBA.</p></section>':'')+'<p class="muted tiny">Source : <a target="_blank" rel="noopener" href="'+EU_LIST_SOURCE+'">Wikipédia, List of Game Boy Advance games</a>. Les descriptions locales sont des notices éditoriales ; les extraits Wikipédia sont attribués. Les informations non confirmées restent à compléter. Aucune valeur marchande n’est attribuée par défaut.</p>';
  gbaBindWishlist();gbaBindRating(c);gbaBindMarket(c,initialZone);gbaBindCoverReview(c,initialZone);gbaBindGameplay(c);gbaBindRemove(()=>draw(euCached(c)));
  document.querySelector('#eu-add').onclick=()=>{
   if(adding)return;
   adding=true;const button=document.querySelector('#eu-add');button.disabled=true;
   const zone=document.querySelector('#gba-edition').value||chosenZone,result=gbaAddEdition(c,zone);
   if(result.error){document.querySelector('#gba-add-feedback').textContent=result.error;adding=false;button.disabled=false;return}
   location.href='?jeu='+encodeURIComponent(result.id);
  };
  document.querySelector('#eu-refresh').onclick=()=>load(true);
 };
 const load=async(force=false)=>{draw(euCached(c),'Recherche des informations…');try{const d=await euLoad(c,force);if(!document.activeElement?.closest?.('form'))draw(d);else document.querySelector('#eu-refresh').disabled=false}catch{if(document.activeElement?.closest?.('form')){document.querySelector('#eu-refresh').disabled=false;return}draw(euCached(c),'Recherche indisponible pour le moment. Les informations locales sont conservées ; réessaie plus tard.')}};
 const cached=euCached(c);draw(cached);if(!cached.loaded||!cached.reviewScan||!cached.receptionScan||Date.now()-cached.loaded>7*86400000)load();
}

const GBA_ARCHIVE_SCORES={"eu-772":{"mc":90,"gr":[88.33,27]},"eu-399":{"mc":95,"gr":[91.74,39]},"world-371":{"mc":76,"gr":[79.5,4]},"eu-773":{"mc":85,"gr":[87.5,12]},"world-372":{"mc":70,"gr":[74.6,5]},"eu-725":{"mc":94,"gr":[92.25,37]},"eu-695":{"mc":63,"gr":[57.08,12]},"eu-765":{"mc":77,"gr":[77.28,29]},"eu-427":{"mc":93,"gr":[91.54,39]},"eu-696":{"mc":66,"gr":[65.27,11]},"eu-578":{"mc":75,"gr":[72.77,24]},"eu-009":{"mc":92,"gr":[92.38,44]},"eu-726":{"mc":92,"gr":[92.36,45]},"eu-468":{"mc":92,"gr":[91.21,56]},"world-373":{"mc":79,"gr":[80,7]},"eu-841":{"mc":91,"gr":[89.55,34]},"eu-771":{"mc":95,"gr":[89.88,26]},"eu-106":{"mc":91,"gr":[87.9,48]},"eu-304":{"mc":91,"gr":[89.1,48]},"eu-107":{"mc":91,"gr":[88.11,40]},"eu-657":{"mc":58,"gr":[57.91,11]},"eu-425":{"mc":90,"gr":[90.41,64]},"eu-774":{"mc":86,"gr":[87.75,8]},"eu-469":{"mc":89,"gr":[90.19,51]},"eu-750":{"mc":75,"gr":[77.57,7]},"eu-400":{"mc":89,"gr":[90.36,67]},"eu-010":{"mc":89,"gr":[90.16,50]},"eu-807":{"mc":89,"gr":[88.83,54]},"world-594":{"mc":88,"gr":[83.62,26]},"eu-806":{"mc":88,"gr":[85.34,32]},"world-655":{"mc":88,"gr":[87.79,40]},"eu-080":{"mc":88,"gr":[83.64,28]},"eu-262":{"mc":76,"gr":[72.8,5]},"eu-278":{"mc":88,"gr":[88.83,48]},"eu-108":{"mc":87,"gr":[85.12,33]},"eu-274":{"mc":87,"gr":[87.64,66]},"eu-667":{"mc":87,"gr":[83.32,36]},"eu-305":{"mc":86,"gr":[87.21,51]},"eu-491":{"mc":86,"gr":[83,13]},"eu-259":{"mc":86,"gr":[83.37,39]},"eu-017":{"mc":75,"gr":[69.02,11]},"eu-039":{"mc":85,"gr":[86.72,41]},"eu-279":{"mc":85,"gr":[84.81,49]},"eu-417":{"mc":77,"gr":[78.69,12]},"eu-507":{"mc":77,"gr":[77.33,9]},"eu-426":{"mc":84,"gr":[85.41,31]},"eu-263":{"mc":82,"gr":[84.2,5]},"eu-730":{"mc":84,"gr":[82.91,29]},"world-277":{"mc":64,"gr":[65.42,6]},"eu-676":{"mc":84,"gr":[80.38,20]},"eu-724":{"mc":84,"gr":[82.17,44]},"eu-128":{"mc":84,"gr":[80.2,23]},"eu-769":{"mc":64,"gr":[68.87,8]},"eu-581":{"mc":84,"gr":[82.33,28]},"eu-125":{"mc":84,"gr":[79.02,21]},"eu-688":{"mc":64,"gr":[69.18,17]},"eu-118":{"mc":79,"gr":[82.68,28]},"eu-386":{"mc":83,"gr":[83.1,32]},"eu-586":{"mc":83,"gr":[81.55,22]},"eu-728":{"mc":83,"gr":[81.29,26]},"eu-133":{"mc":80,"gr":[82.5,12]},"eu-314":{"mc":83,"gr":[83.26,37]},"eu-590":{"mc":83,"gr":[82.34,35]},"eu-668":{"mc":83,"gr":[85.65,37]},"world-009":{"mc":77,"gr":[77.14,7]},"eu-002":{"mc":73,"gr":[69.58,18]},"eu-076":{"mc":83,"gr":[79.72,32]},"eu-309":{"mc":82,"gr":[78.49,21]},"eu-559":{"mc":82,"gr":[84.21,50]},"eu-727":{"mc":82,"gr":[78.99,34]},"eu-462":{"mc":82,"gr":[81.59,23]},"eu-743":{"mc":82,"gr":[79.44,24]},"world-272":{"mc":82,"gr":[79.36,14]},"eu-508":{"mc":65,"gr":[69.45,11]},"eu-416":{"mc":79,"gr":[75.92,19]},"eu-275":{"mc":82,"gr":[75.72,25]},"eu-516":{"mc":82,"gr":[83.73,20]},"world-155":{"mc":81,"gr":[81.49,33]},"eu-235":{"mc":81,"gr":[81.07,23]},"eu-407":{"mc":55,"gr":[62.4,10]},"world-456":{"mc":68,"gr":[69.6,5]},"eu-463":{"mc":81,"gr":[82.29,18]},"eu-430":{"mc":81,"gr":[80.76,26]},"eu-375":{"mc":81,"gr":[80.42,12]},"eu-383":{"mc":81,"gr":[79.74,29]},"eu-431":{"mc":81,"gr":[79.07,48]},"eu-558":{"mc":81,"gr":[80.03,27]},"eu-289":{"mc":65,"gr":[68.83,6]},"eu-555":{"mc":81,"gr":[81.92,36]},"eu-556":{"mc":81,"gr":[80.78,35]},"eu-328":{"mc":81,"gr":[82,31]},"eu-089":{"mc":81,"gr":[74.8,28]},"eu-453":{"mc":81,"gr":[81.4,21]},"eu-240":{"mc":80,"gr":[76.13,29]},"world-375":{"mc":68,"gr":[63.4,5]},"eu-758":{"mc":80,"gr":[76.05,10]},"eu-381":{"mc":80,"gr":[77.62,13]},"eu-805":{"mc":67,"gr":[68,5]},"eu-435":{"mc":71,"gr":[66.5,14]},"eu-191":{"mc":80,"gr":[75.58,12]},"eu-790":{"mc":80,"gr":[80.71,7]},"eu-280":{"mc":80,"gr":[77.29,21]},"eu-211":{"mc":80,"gr":[81.14,21]},"world-039":{"mc":80,"gr":[80.51,17]},"eu-609":{"mc":80,"gr":[82.29,14]},"eu-445":{"mc":80,"gr":[81.06,17]},"eu-384":{"mc":80,"gr":[77.54,25]},"eu-541":{"mc":79,"gr":[78.07,25]},"eu-526":{"mc":79,"gr":[78.22,15]},"eu-270":{"mc":79,"gr":[80.02,44]},"eu-489":{"mc":81,"gr":[84.63,18]},"eu-735":{"mc":79,"gr":[62.74,21]},"eu-450":{"mc":79,"gr":[79.47,20]},"eu-501":{"mc":72,"gr":[72.08,20]},"eu-467":{"mc":79,"gr":[78.61,32]},"world-579":{"mc":79,"gr":[79.95,10]},"eu-829":{"mc":75,"gr":[64,4]},"eu-720":{"mc":79,"gr":[75.47,26]},"eu-669":{"mc":79,"gr":[81.37,30]},"world-367":{"mc":79,"gr":[78.64,29]},"eu-088":{"mc":79,"gr":[75.94,26]},"eu-804":{"mc":78,"gr":[76.2,10]},"eu-471":{"mc":50,"gr":[48.43,7]},"world-330":{"mc":78,"gr":[77.5,26]},"eu-388":{"mc":78,"gr":[79.21,14]},"eu-306":{"mc":78,"gr":[76.3,24]},"eu-210":{"mc":78,"gr":[78.61,33]},"eu-722":{"mc":78,"gr":[79.71,24]},"world-451":{"mc":52,"gr":[50,5]},"eu-003":{"mc":66,"gr":[71,8]},"eu-792":{"mc":62,"gr":[62.67,6]},"world-415":{"mc":43,"gr":[48,4]},"eu-439":{"mc":78,"gr":[79.68,40]},"eu-596":{"mc":78,"gr":[77.83,30]},"eu-389":{"mc":78,"gr":[80.69,16]},"eu-777":{"mc":78,"gr":[77.42,12]},"eu-406":{"mc":75,"gr":[77.6,15]},"eu-077":{"mc":78,"gr":[77.16,22]},"eu-359":{"mc":78,"gr":[80.12,24]},"eu-137":{"mc":78,"gr":[78.82,20]},"eu-315":{"mc":77,"gr":[74.7,20]},"eu-464":{"mc":77,"gr":[78.24,22]},"world-084":{"mc":77,"gr":[75.3,10]},"eu-376":{"mc":72,"gr":[72,3]},"eu-310":{"mc":77,"gr":[77.44,18]},"eu-465":{"mc":77,"gr":[76.55,21]},"eu-258":{"mc":77,"gr":[77.15,27]},"eu-212":{"mc":77,"gr":[75.08,23]},"world-578":{"mc":77,"gr":[76.59,22]},"eu-455":{"mc":77,"gr":[77.91,22]},"eu-442":{"mc":77,"gr":[75.17,9]},"eu-642":{"mc":77,"gr":[75.23,27]},"eu-190":{"mc":77,"gr":[76.78,9]},"eu-671":{"mc":77,"gr":[79.38,16]},"eu-764":{"mc":76,"gr":[75.77,11]},"eu-186":{"mc":70,"gr":[70.8,5]},"eu-151":{"mc":76,"gr":[79.5,8]},"world-426":{"mc":76,"gr":[78.36,11]},"eu-436":{"mc":82,"gr":[80,6]},"world-511":{"mc":76,"gr":[79.64,37]},"eu-537":{"mc":76,"gr":[76.09,31]},"eu-333":{"mc":62,"gr":[64.9,10]},"eu-382":{"mc":76,"gr":[77.59,46]},"eu-800":{"mc":82,"gr":[79.6,18]},"world-453":{"mc":37,"gr":[37.74,13]},"eu-554":{"mc":76,"gr":[76.65,29]},"world-366":{"mc":76,"gr":[70.75,14]},"eu-616":{"mc":75,"gr":[79.1,29]},"eu-223":{"mc":75,"gr":[76.04,26]},"world-001":{"mc":79,"gr":[79.92,12]},"eu-179":{"mc":68,"gr":[66.83,6]},"eu-079":{"mc":75,"gr":[73.36,14]},"eu-419":{"mc":75,"gr":[76.62,21]},"eu-482":{"mc":75,"gr":[74.31,13]},"eu-078":{"mc":75,"gr":[71.5,6]},"eu-138":{"mc":75,"gr":[75.07,27]},"eu-221":{"mc":75,"gr":[74.88,8]},"world-431":{"mc":75,"gr":[76.41,11]},"world-141":{"mc":75,"gr":[75,18]},"eu-217":{"mc":74,"gr":[76.44,18]},"eu-365":{"mc":74,"gr":[75.73,26]},"eu-644":{"mc":74,"gr":[78.75,14]},"world-374":{"mc":71,"gr":[69,6]},"eu-311":{"mc":74,"gr":[77.23,15]},"eu-336":{"mc":74,"gr":[68.36,14]},"eu-612":{"mc":63,"gr":[58.63,16]},"eu-394":{"mc":73,"gr":[76.17,20]},"eu-229":{"mc":73,"gr":[63.36,19]},"world-062":{"mc":73,"gr":[75.38,8]},"eu-361":{"mc":73,"gr":[75.68,19]},"eu-224":{"mc":73,"gr":[73.47,30]},"eu-831":{"mc":73,"gr":[64,10]},"eu-130":{"mc":73,"gr":[68.88,13]},"world-209":{"mc":72,"gr":[74.7,10]},"eu-408":{"mc":72,"gr":[69.55,11]},"eu-734":{"mc":72,"gr":[70.55,35]},"eu-650":{"mc":72,"gr":[72.56,9]},"eu-637":{"mc":72,"gr":[76.4,10]},"eu-852":{"mc":72,"gr":[72.71,17]},"eu-373":{"mc":72,"gr":[70,9]},"eu-050":{"mc":72,"gr":[68.58,11]},"eu-316":{"mc":72,"gr":[78,5]},"eu-051":{"mc":72,"gr":[72.7,33]},"eu-267":{"mc":57,"gr":[52,4]},"eu-729":{"mc":72,"gr":[72.03,19]},"eu-164":{"mc":72,"gr":[74.94,11]},"eu-818":{"mc":72,"gr":[65.67,12]},"eu-627":{"mc":72,"gr":[71.49,15]},"eu-691":{"mc":72,"gr":[74.5,12]},"eu-786":{"mc":72,"gr":[71.62,15]},"eu-014":{"mc":71,"gr":[67.08,14]},"eu-714":{"mc":77,"gr":[68.96,13]},"eu-103":{"mc":50,"gr":[54.33,9]},"eu-645":{"mc":71,"gr":[68.5,6]},"eu-536":{"mc":71,"gr":[71.33,9]},"eu-294":{"mc":71,"gr":[71.38,13]},"eu-323":{"mc":76,"gr":[73.44,9]},"eu-856":{"mc":71,"gr":[69.97,16]},"eu-741":{"mc":71,"gr":[70.35,21]},"eu-245":{"mc":70,"gr":[67.62,13]},"world-637":{"mc":70,"gr":[70.95,11]},"eu-630":{"mc":76,"gr":[75.89,9]},"eu-136":{"mc":70,"gr":[64.09,16]},"world-624":{"mc":70,"gr":[68.8,10]},"eu-797":{"mc":72,"gr":[68.92,13]},"eu-204":{"mc":70,"gr":[71.85,39]},"eu-299":{"mc":70,"gr":[74,7]},"eu-632":{"mc":70,"gr":[67.64,14]},"eu-134":{"mc":70,"gr":[67.5,13]},"world-094":{"mc":70,"gr":[67.07,15]},"eu-246":{"mc":70,"gr":[66.24,11]},"eu-185":{"mc":69,"gr":[58.25,4]},"world-148":{"mc":69,"gr":[67.92,12]},"eu-326":{"mc":69,"gr":[69.58,12]},"eu-573":{"mc":69,"gr":[74.93,18]},"eu-492":{"mc":69,"gr":[64.35,10]},"eu-233":{"mc":69,"gr":[65.94,18]},"eu-140":{"mc":77,"gr":[69.71,7]},"eu-670":{"mc":69,"gr":[69.06,33]},"eu-201":{"mc":68,"gr":[71.44,9]},"eu-117":{"mc":66,"gr":[65.25,8]},"eu-220":{"mc":68,"gr":[69.67,12]},"eu-457":{"mc":68,"gr":[70.75,18]},"eu-364":{"mc":68,"gr":[66.56,9]},"eu-322":{"mc":53,"gr":[52.8,5]},"eu-307":{"mc":68,"gr":[70.35,37]},"eu-851":{"mc":68,"gr":[69.9,20]},"eu-324":{"mc":71,"gr":[70.1,10]},"eu-357":{"mc":68,"gr":[62,8]},"eu-052":{"mc":68,"gr":[66.78,23]},"eu-858":{"mc":68,"gr":[68.73,15]},"eu-061":{"mc":68,"gr":[68.37,8]},"world-530":{"mc":68,"gr":[62.5,6]},"eu-653":{"mc":68,"gr":[67.31,42]},"eu-648":{"mc":58,"gr":[52,2]},"eu-313":{"mc":67,"gr":[64.97,17]},"eu-121":{"mc":67,"gr":[63.69,21]},"eu-456":{"mc":67,"gr":[69.05,21]},"eu-551":{"mc":67,"gr":[72.43,16]},"eu-255":{"mc":67,"gr":[67.36,14]},"eu-557":{"mc":67,"gr":[70.82,14]},"eu-857":{"mc":71,"gr":[70.33,16]},"eu-458":{"mc":67,"gr":[68.4,20]},"eu-074":{"mc":67,"gr":[68.64,11]},"world-082":{"mc":66,"gr":[67.07,7]},"world-632":{"mc":73,"gr":[75.67,6]},"eu-844":{"mc":66,"gr":[63.44,9]},"eu-122":{"mc":66,"gr":[69.25,12]},"eu-123":{"mc":66,"gr":[64.56,16]},"eu-232":{"mc":66,"gr":[65.82,11]},"eu-124":{"mc":66,"gr":[64.06,17]},"eu-459":{"mc":66,"gr":[65.81,16]},"eu-548":{"mc":66,"gr":[65.75,12]},"eu-768":{"mc":66,"gr":[65.1,24]},"eu-012":{"mc":65,"gr":[52.67,3]},"eu-008":{"mc":65,"gr":[64.91,31]},"eu-498":{"mc":65,"gr":[48.33,3]},"eu-479":{"mc":65,"gr":[72.79,19]},"eu-168":{"mc":65,"gr":[68.58,11]},"eu-157":{"mc":65,"gr":[64.98,21]},"world-392":{"mc":65,"gr":[67.1,21]},"eu-746":{"mc":65,"gr":[65.3,18]},"eu-059":{"mc":56,"gr":[55.87,8]},"eu-520":{"mc":64,"gr":[59.43,21]},"eu-476":{"mc":42,"gr":[41.09,17]},"eu-243":{"mc":75,"gr":[73,5]},"eu-640":{"mc":58,"gr":[60.54,12]},"eu-285":{"mc":64,"gr":[66.89,19]},"eu-172":{"mc":64,"gr":[59.22,9]},"eu-619":{"mc":63,"gr":[64.55,11]},"eu-679":{"mc":68,"gr":[63,3]},"eu-788":{"mc":63,"gr":[67.7,10]},"eu-460":{"mc":63,"gr":[62.77,15]},"eu-024":{"mc":63,"gr":[60.15,13]},"eu-639":{"mc":63,"gr":[57.22,9]},"world-041":{"mc":63,"gr":[58.8,15]},"eu-090":{"mc":53,"gr":[57.75,12]},"world-622":{"mc":62,"gr":[64.5,14]},"eu-711":{"mc":66,"gr":[48.5,4]},"eu-429":{"mc":62,"gr":[64.75,32]},"eu-171":{"mc":62,"gr":[63.67,9]},"eu-833":{"mc":62,"gr":[62.23,13]},"eu-348":{"mc":55,"gr":[52.63,16]},"eu-041":{"mc":62,"gr":[67.2,10]},"eu-461":{"mc":62,"gr":[65.38,12]},"world-146":{"mc":62,"gr":[69.24,21]},"eu-493":{"mc":62,"gr":[65.18,17]},"world-120":{"mc":62,"gr":[62.39,9]},"eu-260":{"mc":57,"gr":[55.5,10]},"eu-155":{"mc":57,"gr":[59,4]},"eu-545":{"mc":61,"gr":[67.06,21]},"eu-848":{"mc":61,"gr":[62.33,15]},"eu-592":{"mc":61,"gr":[59.27,15]},"eu-598":{"mc":61,"gr":[52.86,7]},"eu-018":{"mc":71,"gr":[68.3,5]},"world-156":{"mc":61,"gr":[61,12]},"eu-836":{"mc":61,"gr":[59.34,16]},"eu-606":{"mc":61,"gr":[63.08,12]},"eu-678":{"mc":65,"gr":[60.4,15]},"eu-840":{"mc":60,"gr":[61.12,29]},"eu-572":{"mc":60,"gr":[62.62,13]},"eu-703":{"mc":60,"gr":[65.32,25]},"eu-704":{"mc":60,"gr":[61.42,13]},"eu-634":{"mc":60,"gr":[61.94,16]},"world-537":{"mc":60,"gr":[59.31,13]},"eu-169":{"mc":60,"gr":[58,6]},"eu-698":{"mc":60,"gr":[58.92,12]},"eu-148":{"mc":60,"gr":[62,9]},"eu-694":{"mc":60,"gr":[58.56,24]},"world-232":{"mc":37,"gr":[35.25,12]},"eu-849":{"mc":60,"gr":[58.7,10]},"world-448":{"mc":60,"gr":[50.53,15]},"world-536":{"mc":59,"gr":[58.92,13]},"eu-392":{"mc":59,"gr":[61.82,11]},"eu-713":{"mc":59,"gr":[62.89,9]},"eu-161":{"mc":59,"gr":[58.13,15]},"eu-401":{"mc":24,"gr":[28.44,8]},"eu-180":{"mc":59,"gr":[65.17,18]},"eu-633":{"mc":59,"gr":[56.6,10]},"eu-480":{"mc":69,"gr":[66.5,10]},"eu-415":{"mc":51,"gr":[48.06,22]},"eu-178":{"mc":59,"gr":[58.6,10]},"eu-343":{"mc":58,"gr":[61.79,14]},"eu-198":{"mc":58,"gr":[65.56,9]},"eu-643":{"mc":58,"gr":[56.86,21]},"eu-580":{"mc":58,"gr":[54.33,17]},"eu-717":{"mc":58,"gr":[63.63,8]},"eu-549":{"mc":58,"gr":[53.09,18]},"eu-834":{"mc":72,"gr":[76.67,6]},"eu-247":{"mc":57,"gr":[52.38,8]},"world-418":{"mc":57,"gr":[59.25,8]},"eu-230":{"mc":73,"gr":[75.42,12]},"eu-236":{"mc":57,"gr":[52,8]},"eu-652":{"mc":57,"gr":[59.75,8]},"eu-646":{"mc":57,"gr":[52.17,12]},"eu-032":{"mc":57,"gr":[55.44,18]},"eu-347":{"mc":57,"gr":[57.17,22]},"world-504":{"mc":56,"gr":[56.9,10]},"eu-739":{"mc":56,"gr":[57.18,11]},"eu-176":{"mc":56,"gr":[62.5,4]},"eu-237":{"mc":56,"gr":[54.83,26]},"eu-297":{"mc":56,"gr":[51.73,11]},"eu-005":{"mc":56,"gr":[51.12,13]},"world-603":{"mc":61,"gr":[60.3,10]},"eu-044":{"mc":64,"gr":[65,4]},"eu-372":{"mc":56,"gr":[54.62,17]},"world-449":{"mc":55,"gr":[57.36,11]},"eu-290":{"mc":55,"gr":[55.57,7]},"eu-832":{"mc":55,"gr":[52.62,13]},"eu-853":{"mc":58,"gr":[60.39,11]},"eu-228":{"mc":68,"gr":[66.18,14]},"eu-672":{"mc":55,"gr":[59.42,19]},"eu-837":{"mc":55,"gr":[52.91,11]},"eu-718":{"mc":55,"gr":[62.6,5]},"eu-428":{"mc":54,"gr":[56.53,32]},"eu-451":{"mc":54,"gr":[49.9,28]},"eu-153":{"mc":65,"gr":[59.17,6]},"eu-302":{"mc":53,"gr":[48.87,16]},"eu-358":{"mc":53,"gr":[56.62,26]},"eu-062":{"mc":53,"gr":[58.83,6]},"eu-222":{"mc":53,"gr":[51.98,32]},"eu-149":{"mc":53,"gr":[48,10]},"eu-547":{"mc":70,"gr":[74.3,11]},"eu-635":{"mc":51,"gr":[45,7]},"eu-599":{"mc":51,"gr":[48.04,14]},"eu-745":{"mc":50,"gr":[49.06,18]},"eu-681":{"mc":50},"world-389":{"mc":50,"gr":[59.9,10]},"eu-475":{"mc":54,"gr":[59,6]},"eu-830":{"mc":66,"gr":[63.36,11]},"eu-156":{"mc":50,"gr":[48.42,19]},"eu-838":{"mc":50,"gr":[50.67,15]},"eu-618":{"mc":55,"gr":[56.36,11]},"eu-504":{"mc":49,"gr":[42.89,11]},"eu-524":{"mc":49,"gr":[49.54,13]},"eu-546":{"mc":49,"gr":[50.33,12]},"eu-564":{"mc":48,"gr":[53.04,12]},"eu-205":{"mc":48,"gr":[49.21,12]},"eu-146":{"mc":48,"gr":[47.07,14]},"eu-020":{"mc":37,"gr":[39,4]},"eu-472":{"mc":48,"gr":[54.5,8]},"eu-481":{"mc":58,"gr":[55.62,8]},"eu-344":{"mc":47,"gr":[46,11]},"eu-187":{"mc":47,"gr":[46.08,12]},"eu-742":{"mc":65,"gr":[61.31,13]},"eu-748":{"mc":47,"gr":[46.1,15]},"eu-414":{"mc":47,"gr":[49.38,8]},"eu-109":{"mc":61,"gr":[57.33,9]},"eu-584":{"mc":46,"gr":[57.72,9]},"eu-239":{"mc":45,"gr":[37.56,9]},"eu-473":{"mc":44,"gr":[44.91,11]},"eu-371":{"mc":44,"gr":[48.94,13]},"eu-094":{"mc":44,"gr":[49.7,22]},"world-304":{"mc":43,"gr":[41.14,7]},"eu-034":{"mc":40,"gr":[37.75,8]},"eu-219":{"mc":40},"eu-225":{"mc":40,"gr":[37.4,27]},"eu-789":{"mc":39,"gr":[55.5,2]},"eu-702":{"mc":39,"gr":[41.43,14]},"eu-601":{"mc":38,"gr":[47.43,14]},"eu-700":{"mc":38,"gr":[38.87,20]},"eu-163":{"mc":37,"gr":[36.28,12]},"eu-177":{"mc":42,"gr":[44.86,7]},"eu-112":{"mc":36,"gr":[51.63,8]},"eu-710":{"mc":35,"gr":[38.2,5]},"eu-424":{"mc":44,"gr":[39,5]},"eu-842":{"mc":33,"gr":[39.67,7]},"eu-799":{"mc":33,"gr":[36.64,14]},"eu-488":{"mc":33,"gr":[33.68,16]},"world-206":{"mc":30,"gr":[33.44,17]},"world-436":{"mc":26,"gr":[26.08,13]},"world-118":{"mc":56,"gr":[16,1]},"eu-273":{"gr":[91.02,25]},"eu-791":{"gr":[92,4]},"eu-022":{"gr":[88.33,6]},"world-121":{"gr":[90,2]},"world-123":{"gr":[90,2]},"eu-591":{"gr":[85.06,21]},"eu-560":{"gr":[84.03,49]},"eu-709":{"gr":[83.59,22]},"eu-271":{"gr":[83.33,40]},"world-329":{"gr":[90,1]},"world-122":{"gr":[90,1]},"world-091":{"gr":[90,1]},"eu-272":{"gr":[82.45,24]},"eu-166":{"gr":[82.55,11]},"world-433":{"gr":[83.5,4]},"eu-813":{"gr":[85,2]},"eu-091":{"gr":[81.19,25]},"eu-264":{"gr":[82,6]},"eu-398":{"gr":[81.75,4]},"eu-213":{"gr":[79.87,34]},"eu-366":{"gr":[81.67,3]},"eu-452":{"gr":[79.53,20]},"world-508":{"gr":[85,1]},"world-055":{"gr":[85,1]},"world-577":{"gr":[85,1]},"eu-114":{"gr":[79.4,10]},"world-510":{"gr":[78.45,21]},"eu-674":{"gr":[79,5]},"eu-092":{"gr":[79.25,4]},"world-455":{"gr":[79.67,3]},"eu-850":{"gr":[78.64,7]},"eu-658":{"gr":[77.87,24]},"eu-749":{"gr":[80,2]},"world-130":{"gr":[78.75,4]},"eu-317":{"gr":[77.95,11]},"eu-636":{"gr":[78.4,5]},"eu-081":{"gr":[78.17,6]},"eu-677":{"gr":[77.56,18]},"world-427":{"gr":[77.88,8]},"eu-693":{"gr":[77.4,21]},"eu-216":{"gr":[79.5,2]},"eu-511":{"gr":[78.25,4]},"world-024":{"gr":[79,2]},"eu-497":{"gr":[77.5,4]},"eu-214":{"gr":[76.64,14]},"world-208":{"gr":[78.5,2]},"eu-070":{"gr":[78.5,2]},"eu-454":{"gr":[76.46,13]},"eu-801":{"gr":[76.29,19]},"world-109":{"gr":[80,1]},"eu-538":{"gr":[80,1]},"eu-087":{"gr":[80,1]},"eu-587":{"gr":[76.18,11]},"world-498":{"gr":[77.5,2]},"eu-540":{"gr":[76.67,3]},"eu-673":{"gr":[76,5]},"world-324":{"gr":[79,1]},"eu-685":{"gr":[75.29,7]},"eu-082":{"gr":[74.81,18]},"eu-380":{"gr":[74.75,16]},"eu-231":{"gr":[76,2]},"eu-654":{"gr":[74.83,6]},"world-507":{"gr":[75.33,3]},"world-667":{"gr":[75,4]},"eu-521":{"gr":[75,4]},"eu-418":{"gr":[74,12]},"world-010":{"gr":[74.5,4]},"eu-403":{"gr":[75,2]},"eu-301":{"gr":[75,2]},"world-235":{"gr":[75,2]},"eu-510":{"gr":[76,1]},"world-136":{"gr":[74,3]},"eu-719":{"gr":[73.23,11]},"world-179":{"gr":[75,1]},"eu-007":{"gr":[75,1]},"eu-215":{"gr":[75,1]},"world-457":{"gr":[75,1]},"eu-544":{"gr":[73.33,3]},"eu-040":{"gr":[72.29,7]},"eu-433":{"gr":[72.67,3]},"world-554":{"gr":[72.3,5]},"eu-692":{"gr":[71.75,23]},"world-643":{"gr":[72,6]},"eu-683":{"gr":[72.5,2]},"eu-192":{"gr":[71.67,6]},"eu-184":{"gr":[71.67,6]},"eu-701":{"gr":[71.41,17]},"eu-049":{"gr":[71.37,19]},"eu-292":{"gr":[72,2]},"world-568":{"gr":[72,2]},"eu-684":{"gr":[71.67,3]},"eu-120":{"gr":[70.92,12]},"eu-291":{"gr":[71,7]},"eu-086":{"gr":[71.5,2]},"eu-332":{"gr":[70.75,8]},"eu-763":{"gr":[71,3]},"eu-847":{"gr":[70.67,6]},"eu-793":{"gr":[70.5,6]},"eu-183":{"gr":[70.67,3]},"eu-775":{"gr":[70.33,3]},"eu-254":{"gr":[70,3]},"world-125":{"gr":[69.8,5]},"world-289":{"gr":[70,2]},"eu-470":{"gr":[70,2]},"eu-641":{"gr":[69.67,6]},"eu-752":{"gr":[69.43,7]},"eu-308":{"gr":[70,1]},"world-634":{"gr":[70,1]},"eu-562":{"gr":[70,1]},"eu-295":{"gr":[70,1]},"eu-202":{"gr":[70,1]},"world-057":{"gr":[70,1]},"eu-794":{"gr":[70,1]},"eu-368":{"gr":[69.15,20]},"eu-248":{"gr":[69.19,7]},"eu-505":{"gr":[69.33,3]},"eu-802":{"gr":[69,10]},"eu-518":{"gr":[69,6]},"eu-571":{"gr":[69,3]},"eu-350":{"gr":[68.83,6]},"eu-093":{"gr":[68.71,7]},"eu-796":{"gr":[68.71,7]},"eu-300":{"gr":[68.75,4]},"eu-025":{"gr":[68.67,6]},"eu-477":{"gr":[69,1]},"eu-370":{"gr":[68.54,12]},"eu-276":{"gr":[68.5,8]},"eu-327":{"gr":[68.37,10]},"eu-378":{"gr":[68.4,5]},"eu-659":{"gr":[68.5,2]},"eu-209":{"gr":[68.33,3]},"eu-319":{"gr":[68.33,3]},"eu-611":{"gr":[68,3]},"eu-218":{"gr":[68,2]},"eu-716":{"gr":[67.91,11]},"eu-269":{"gr":[68,1]},"world-641":{"gr":[68,1]},"eu-782":{"gr":[68,1]},"eu-686":{"gr":[67.83,4]},"eu-825":{"gr":[67.8,5]},"eu-422":{"gr":[67.6,5]},"eu-054":{"gr":[67.5,2]},"eu-506":{"gr":[67.33,3]},"eu-338":{"gr":[67.29,7]},"eu-004":{"gr":[67.29,7]},"eu-631":{"gr":[67.17,6]},"eu-766":{"gr":[67.19,20]},"eu-167":{"gr":[67,2]},"eu-253":{"gr":[67,3]},"eu-196":{"gr":[66.75,8]},"eu-785":{"gr":[66.53,19]},"world-137":{"gr":[66,1]},"eu-203":{"gr":[66.43,7]},"eu-622":{"gr":[66.25,4]},"eu-421":{"gr":[66.25,8]},"eu-496":{"gr":[66,3]},"world-154":{"gr":[66,3]},"eu-104":{"gr":[66,3]},"world-042":{"gr":[66,4]},"eu-238":{"gr":[66.13,21]},"world-246":{"gr":[65,1]},"eu-413":{"gr":[65,1]},"eu-181":{"gr":[65,1]},"eu-174":{"gr":[65,1]},"world-119":{"gr":[65.72,9]},"world-251":{"gr":[65.67,6]},"eu-604":{"gr":[65.33,3]},"eu-514":{"gr":[65.4,5]},"eu-437":{"gr":[65,2]},"eu-154":{"gr":[65,2]},"eu-826":{"gr":[65,2]},"eu-096":{"gr":[65,2]},"eu-045":{"gr":[65,2]},"eu-073":{"gr":[65,3]},"eu-563":{"gr":[65.17,6]},"eu-145":{"gr":[64,1]},"world-177":{"gr":[64,1]},"eu-525":{"gr":[64.6,5]},"world-229":{"gr":[64.38,4]},"world-678":{"gr":[64,2]},"eu-404":{"gr":[64,2]},"eu-770":{"gr":[64,2]},"world-445":{"gr":[64.25,4]},"eu-485":{"gr":[64.33,9]},"world-088":{"gr":[63.5,2]},"eu-732":{"gr":[63.5,2]},"eu-139":{"gr":[64.2,23]},"eu-762":{"gr":[63.67,3]},"eu-760":{"gr":[63.75,4]},"eu-682":{"gr":[63.62,4]},"eu-360":{"gr":[62,1]},"eu-474":{"gr":[62,1]},"world-033":{"gr":[62,1]},"eu-363":{"gr":[62.83,3]},"world-370":{"gr":[62.67,3]},"world-512":{"gr":[62.75,4]},"world-074":{"gr":[62.75,4]},"eu-767":{"gr":[62.75,4]},"world-362":{"gr":[62.86,7]},"eu-334":{"gr":[62.5,4]},"eu-170":{"gr":[62.5,4]},"eu-188":{"gr":[62.6,5]},"eu-194":{"gr":[62.67,6]},"eu-795":{"gr":[62.25,4]},"eu-817":{"gr":[62.55,11]},"eu-129":{"gr":[62.57,14]},"world-363":{"gr":[62.2,5]},"world-378":{"gr":[60,1]},"world-245":{"gr":[60,1]},"eu-824":{"gr":[60,1]},"eu-828":{"gr":[60,1]},"eu-355":{"gr":[60,1]},"world-400":{"gr":[60,1]},"eu-624":{"gr":[60,1]},"world-529":{"gr":[60,1]},"world-487":{"gr":[60,1]},"eu-577":{"gr":[60,1]},"world-580":{"gr":[60,1]},"world-053":{"gr":[60,1]},"eu-065":{"gr":[61.67,3]},"eu-286":{"gr":[61.67,3]},"eu-060":{"gr":[62.14,7]},"eu-053":{"gr":[61,2]},"world-178":{"gr":[61.63,4]},"eu-339":{"gr":[61.33,3]},"eu-626":{"gr":[61.6,5]},"eu-737":{"gr":[61.25,4]},"eu-761":{"gr":[61.25,4]},"eu-814":{"gr":[59,1]},"eu-126":{"gr":[61.54,14]},"eu-614":{"gr":[61,4]},"eu-189":{"gr":[61,4]},"eu-778":{"gr":[60,2]},"eu-447":{"gr":[60,2]},"eu-448":{"gr":[60,2]},"world-513":{"gr":[60.75,4]},"eu-197":{"gr":[61.15,10]},"eu-021":{"gr":[61,7]},"world-613":{"gr":[60.33,3]},"eu-033":{"gr":[60.5,4]},"eu-662":{"gr":[60.5,4]},"eu-175":{"gr":[60.67,6]},"world-108":{"gr":[58,1]},"eu-037":{"gr":[59.5,2]},"eu-515":{"gr":[60.2,5]},"eu-779":{"gr":[60,4]},"eu-823":{"gr":[60.44,9]},"eu-379":{"gr":[59,2]},"eu-502":{"gr":[60.19,8]},"eu-443":{"gr":[59.33,3]},"eu-528":{"gr":[59,3]},"eu-509":{"gr":[59.25,4]},"eu-569":{"gr":[59.2,5]},"eu-318":{"gr":[58.67,3]},"eu-552":{"gr":[59.44,9]},"eu-534":{"gr":[59.38,8]},"eu-027":{"gr":[56,1]},"eu-111":{"gr":[56,1]},"eu-784":{"gr":[59.17,6]},"eu-754":{"gr":[58.33,3]},"world-636":{"gr":[57.5,2]},"eu-715":{"gr":[57.5,2]},"eu-783":{"gr":[58,3]},"eu-589":{"gr":[58.67,6]},"eu-843":{"gr":[58.83,9]},"eu-208":{"gr":[58.78,9]},"eu-402":{"gr":[58.64,7]},"eu-115":{"gr":[55,1]},"eu-594":{"gr":[57,2]},"eu-780":{"gr":[57,2]},"eu-513":{"gr":[57,2]},"world-514":{"gr":[58.17,6]},"eu-345":{"gr":[57.75,4]},"eu-013":{"gr":[57.8,5]},"eu-666":{"gr":[57.5,4]},"eu-036":{"gr":[54,1]},"eu-277":{"gr":[55.5,2]},"eu-095":{"gr":[56.8,5]},"eu-664":{"gr":[56.86,7]},"eu-655":{"gr":[56.86,7]},"world-098":{"gr":[55,2]},"eu-354":{"gr":[56.4,5]},"eu-058":{"gr":[56,4]},"world-211":{"gr":[56.2,5]},"world-026":{"gr":[52,1]},"world-249":{"gr":[54.5,2]},"eu-385":{"gr":[55.33,3]},"eu-030":{"gr":[55.75,4]},"eu-042":{"gr":[56.45,11]},"eu-602":{"gr":[56.14,7]},"eu-048":{"gr":[56,6]},"eu-736":{"gr":[56,7]},"eu-349":{"gr":[54,2]},"eu-182":{"gr":[55.86,7]},"eu-690":{"gr":[54.67,3]},"eu-412":{"gr":[55,4]},"eu-776":{"gr":[55.26,5]},"eu-023":{"gr":[54.75,4]},"eu-127":{"gr":[55.75,18]},"eu-651":{"gr":[54.5,4]},"eu-495":{"gr":[54.5,4]},"world-520":{"gr":[50,1]},"eu-098":{"gr":[50,1]},"eu-105":{"gr":[50,1]},"eu-466":{"gr":[50,1]},"world-376":{"gr":[50,1]},"eu-827":{"gr":[50,1]},"eu-072":{"gr":[50,1]},"eu-038":{"gr":[50,1]},"eu-068":{"gr":[50,1]},"eu-647":{"gr":[50,1]},"eu-617":{"gr":[55,7]},"eu-250":{"gr":[54.6,5]},"eu-542":{"gr":[53.67,3]},"eu-057":{"gr":[52.5,2]},"eu-374":{"gr":[54.96,13]},"eu-535":{"gr":[53.33,3]},"eu-512":{"gr":[53.33,3]},"world-101":{"gr":[49,1]},"eu-119":{"gr":[54.83,18]},"eu-113":{"gr":[53,3]},"world-089":{"gr":[53.25,4]},"eu-069":{"gr":[52.67,3]},"eu-687":{"gr":[52.67,3]},"world-614":{"gr":[54.07,9]},"world-029":{"gr":[53,4]},"eu-331":{"gr":[52.33,3]},"eu-595":{"gr":[54.03,19]},"world-147":{"gr":[53,5]},"eu-721":{"gr":[51,2]},"eu-625":{"gr":[53.2,10]},"eu-751":{"gr":[52.4,5]},"eu-747":{"gr":[52,4]},"eu-257":{"gr":[50,2]},"world-638":{"gr":[50,2]},"eu-835":{"gr":[46,1]},"eu-543":{"gr":[46,1]},"eu-341":{"gr":[49.5,2]},"eu-265":{"gr":[49.5,2]},"world-583":{"gr":[51.25,4]},"eu-444":{"gr":[51.6,5]},"world-490":{"gr":[51.6,5]},"eu-819":{"gr":[51.4,5]},"eu-251":{"gr":[50.33,3]},"eu-325":{"gr":[50.33,3]},"eu-369":{"gr":[49,2]},"eu-434":{"gr":[49,2]},"eu-731":{"gr":[45,1]},"eu-821":{"gr":[45,1]},"eu-116":{"gr":[45,1]},"eu-733":{"gr":[45,1]},"eu-227":{"gr":[50,3]},"eu-446":{"gr":[49.67,3]},"eu-656":{"gr":[51.82,19]},"eu-083":{"gr":[44,1]},"eu-367":{"gr":[44,1]},"world-571":{"gr":[44,1]},"eu-723":{"gr":[44,1]},"eu-588":{"gr":[44,1]},"eu-593":{"gr":[49,3]},"eu-567":{"gr":[50.67,9]},"eu-337":{"gr":[47.5,2]},"eu-200":{"gr":[49.5,4]},"eu-527":{"gr":[50.4,10]},"world-526":{"gr":[48.33,3]},"eu-566":{"gr":[48.75,4]},"eu-629":{"gr":[46.5,2]},"eu-449":{"gr":[46.5,2]},"eu-283":{"gr":[49,5]},"eu-561":{"gr":[48.2,5]},"eu-312":{"gr":[41,1]},"eu-519":{"gr":[49.45,22]},"eu-340":{"gr":[49.08,13]},"eu-256":{"gr":[46.67,3]},"eu-099":{"gr":[46.67,3]},"eu-405":{"gr":[45,2]},"eu-661":{"gr":[45,2]},"eu-822":{"gr":[45,2]},"eu-390":{"gr":[48.19,7]},"eu-570":{"gr":[48.14,7]},"eu-680":{"gr":[46.33,3]},"eu-812":{"gr":[40,1]},"eu-281":{"gr":[40,1]},"world-598":{"gr":[40,1]},"world-574":{"gr":[40,1]},"world-048":{"gr":[40,1]},"eu-781":{"gr":[40,1]},"eu-047":{"gr":[48,8]},"eu-607":{"gr":[46.75,4]},"eu-395":{"gr":[43.5,2]},"world-569":{"gr":[45.5,4]},"eu-026":{"gr":[45.5,4]},"eu-675":{"gr":[45.5,4]},"eu-397":{"gr":[44.67,3]},"world-045":{"gr":[43,2]},"eu-282":{"gr":[43,2]},"world-107":{"gr":[38,1]},"world-144":{"gr":[38,1]},"world-478":{"gr":[45.6,5]},"world-320":{"gr":[37.5,1]},"eu-173":{"gr":[45.4,5]},"eu-029":{"gr":[46.22,9]},"eu-530":{"gr":[43.67,3]},"eu-346":{"gr":[43.5,3]},"world-570":{"gr":[43.33,3]},"world-360":{"gr":[36,1]},"eu-097":{"gr":[41,2]},"world-612":{"gr":[44.57,7]},"eu-623":{"gr":[44.43,7]},"world-050":{"gr":[35,1]},"eu-284":{"gr":[35,1]},"eu-432":{"gr":[42,3]},"eu-539":{"gr":[40,2]},"eu-522":{"gr":[40,2]},"eu-298":{"gr":[40,2]},"world-230":{"gr":[40,2]},"eu-529":{"gr":[41.67,3]},"eu-303":{"gr":[34,1]},"eu-787":{"gr":[43,7]},"world-385":{"gr":[33,1]},"eu-199":{"gr":[40.33,3]},"eu-499":{"gr":[41.8,5]},"world-060":{"gr":[37.5,2]},"eu-517":{"gr":[37,2]},"eu-845":{"gr":[41.14,7]},"eu-241":{"gr":[39.75,4]},"eu-035":{"gr":[36.5,2]},"eu-075":{"gr":[30,1]},"world-020":{"gr":[30,1]},"world-176":{"gr":[36,2]},"eu-663":{"gr":[38.75,4]},"eu-660":{"gr":[38.5,4]},"eu-583":{"gr":[37.17,3]},"world-403":{"gr":[37.5,4]},"eu-855":{"gr":[33.33,3]},"eu-064":{"gr":[35.67,6]},"eu-160":{"gr":[36.83,12]},"eu-266":{"gr":[30.5,2]},"world-248":{"gr":[22,1]},"world-663":{"gr":[29.5,2]},"eu-162":{"gr":[33.4,5]},"eu-028":{"gr":[20,1]},"eu-411":{"gr":[20,1]},"world-031":{"gr":[27.5,2]},"world-566":{"gr":[32.5,6]},"eu-579":{"gr":[29.67,3]},"eu-321":{"gr":[31.6,5]},"eu-697":{"gr":[18,1]},"world-163":{"gr":[14,1]},"world-454":{"gr":[29,7]},"eu-484":{"gr":[22.5,2]},"eu-391":{"gr":[25.33,3]},"eu-649":{"gr":[26.4,5]},"eu-705":{"gr":[10,1]},"eu-144":{"gr":[10,1]},"eu-244":{"gr":[23.9,5]},"world-615":{"gr":[21,3]},"eu-608":{"gr":[23.5,6]}};
const GBA_MC_ARCHIVE="https://github.com/StadynR/metacritic-reviews-dataset/blob/main/metacritic_dataset_raw.csv";
const GBA_GR_ARCHIVE="https://docs.google.com/spreadsheets/d/1wtV8yBr5RXAjO_1kakzFcHd7TKGw7pIUVNI5SYouCUM/edit?gid=772034741#gid=772034741";
const GBA_REVIEW_SEED={"eu-771":{"mc":[95,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[89.88,"https://en.wikipedia.org/wiki/2001_in_video_games"]},"eu-427":{"mc":[93,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[91.54,"https://en.wikipedia.org/wiki/2001_in_video_games"]},"eu-009":{"mc":[92,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[92.38,"https://en.wikipedia.org/wiki/2001_in_video_games"]},"eu-726":{"mc":[92,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[92.36,"https://en.wikipedia.org/wiki/2001_in_video_games"]},"eu-304":{"mc":[91,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[89.1,"https://en.wikipedia.org/wiki/2001_in_video_games"]},"eu-107":{"mc":[91,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[88.11,"https://en.wikipedia.org/wiki/2001_in_video_games"]},"eu-806":{"mc":[88,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[85.34,"https://en.wikipedia.org/wiki/2001_in_video_games"]},"world-594":{"mc":[88,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[83.62,"https://en.wikipedia.org/wiki/2001_in_video_games"]},"eu-399":{"mc":[95,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[91.74,"https://en.wikipedia.org/wiki/2002_in_video_games"]},"eu-468":{"mc":[92,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[91.21,"https://en.wikipedia.org/wiki/2002_in_video_games"]},"eu-841":{"mc":[91,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[89.55,"https://en.wikipedia.org/wiki/2002_in_video_games"]},"eu-772":{"mc":[90,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[88.33,"https://en.wikipedia.org/wiki/2002_in_video_games"]},"eu-725":{"mc":[94,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[92.25,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-106":{"mc":[91,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[87.9,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-425":{"mc":[90,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[90.41,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-010":{"mc":[89,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[90.16,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-807":{"mc":[89,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[88.83,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-278":{"mc":[88,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[88.83,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-274":{"mc":[87,"https://en.wikipedia.org/wiki/2003_in_video_games"],"gr":[87.64,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"world-436":{"mc":[26,"https://en.wikipedia.org/wiki/2003_in_video_games"],"gr":[26.08,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-842":{"mc":[33,"https://en.wikipedia.org/wiki/2003_in_video_games"],"gr":[39.67,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"world-478":{"mc":[36,"https://en.wikipedia.org/wiki/2003_in_video_games"],"gr":[45.6,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-225":{"mc":[40,"https://en.wikipedia.org/wiki/2003_in_video_games"],"gr":[37.4,"https://en.wikipedia.org/wiki/2003_in_video_games"]},"eu-400":{"mc":[89,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[90.36,"https://en.wikipedia.org/wiki/2004_in_video_games"]},"eu-469":{"mc":[89,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[90.19,"https://en.wikipedia.org/wiki/2004_in_video_games"]},"world-655":{"mc":[88,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[87.79,"https://en.wikipedia.org/wiki/2004_in_video_games"]},"eu-273":{"mc":[92,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[91.02,"https://en.wikipedia.org/wiki/2006_in_video_games"]},"eu-080":{"mc":[88,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"]},"eu-108":{"mc":[87,"https://www.metacritic.com/browse/game/gba/all/all-time/metascore/"],"gr":[85.12,"https://en.wikipedia.org/wiki/Castlevania#Reception"]},"eu-305":{"mc":[86,"https://en.wikipedia.org/wiki/Golden_Sun:_The_Lost_Age"],"gr":[87,"https://en.wikipedia.org/wiki/Golden_Sun:_The_Lost_Age"]},"eu-384":{"mc":[80,"https://ru.wikipedia.org/wiki/Kirby_%26_the_Amazing_Mirror"],"gr":[77.54,"https://ru.wikipedia.org/wiki/Kirby_%26_the_Amazing_Mirror"]},"world-578":{"mc":[77,"https://www.gamespot.com/games/summon-night-swordcraft-story/"]}};
// Nintendo Retro Museum 3.4 — critical reviews, private personal ratings and regional observations.
const GBA_USER_KEY='gbaMuseum.ratingsMarket.v1';
const gbaValidScore=(v,max=100)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max;
const gbaGameKey=g=>GBA_BY_ID.has(g.id)?g.id:euMatches(g)||'personal:'+g.id;
const gbaValidKey=k=>GBA_BY_ID.has(k)||/^personal:\d+$/.test(k);
const gbaDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d&&d<=today();
const gbaPositive=v=>typeof v==='number'&&Number.isFinite(v)&&v>0;
// Public guide snapshots, separate from private sales and asking prices.
const guideSamples={
 "gb-cca4bd27076cc4:EU": [
  "https://www.pricecharting.com/game/pal-gameboy/kirby%27s-dream-land",
  27.75,
  117.48,
  823.79
 ],
 "gb-c2028759cf0dd2:EU": [
  "https://www.pricecharting.com/game/pal-gameboy/tetris",
  9.29,
  63.82,
  1464.91
 ],
 "gbc-31e6f0f92e01cf:EU": [
  "https://www.pricecharting.com/game/pal-gameboy-color/zelda-oracle-of-ages",
  65,
  252.5,
  821.84
 ],
 "nes-3e8f1e3034f8dc:EU": [
  "https://www.pricecharting.com/game/pal-nes/castlevania",
  17.35,
  62.79,
  97.64
 ],
 "nes-95034aa4d03021:EU": [
  "https://www.pricecharting.com/game/pal-nes/metroid",
  47.29,
  272.67,
  437.26
 ],
 "eu-554:EU": [
  "https://www.pricecharting.com/game/pal-gameboy-advance/pokemon-emerald",
  134.12,
  326.16,
  927.13
 ],
 "eu-560:EU": [
  "https://www.pricecharting.com/game/pal-gameboy-advance/pokemon-sapphire",
  46.49,
  204.12,
  413.77
 ],
 "gbc-3fca14555316d1:EU": [
  "https://www.pricecharting.com/game/pal-gameboy-color/wario-land-3",
  29.05,
  149,
  274.99
 ],
 "snes-be2f7992cdbf44:EU": [
  "https://www.pricecharting.com/game/pal-super-nintendo/super-metroid",
  99.99,
  300,
  3512.5
 ],
 "eu-556:EU": [
  "https://www.pricecharting.com/game/pal-gameboy-advance/pokemon-leafgreen",
  99.99,
  405,
  1103.37
 ],
 "eu-555:EU": [
  "https://www.pricecharting.com/game/pal-gameboy-advance/pokemon-firered",
  108.5,
  332.5,
  1061
 ],
 "gb-bbc80c2ce9f53b:EU": [
  "https://www.pricecharting.com/game/pal-gameboy/super-mario-land",
  16,
  61.19,
  584.38
 ],
 "fds-8d2d88e74bba69:JP": [
  "https://www.pricecharting.com/game/famicom-disk-system/super-mario-bros",
  12.35,
  40.47,
  547
 ],
 "nes-9ed622f39df35f:JP": [
  "https://www.pricecharting.com/game/famicom/battle-city",
  26.68,
  218.57,
  699
 ]
};
const saleKinds={loose:'Support seul en bon état',damaged:'Support seul abîmé ou sans étiquette',boxed:'Complet avec boîte et notice',sealed:'Neuf sous blister'};
function validSales(rows){
 const unique=new Map();
 for(const r of Array.isArray(rows)?rows:[]){
  if(!gbaDate(r?.date)||!Object.hasOwn(saleKinds,r.kind)||!Array.isArray(r.cents)||!r.cents.length||r.cents.length>30||!r.cents.every(n=>Number.isSafeInteger(n)&&n>0&&n<=100000000))continue;
  unique.set(r.date+r.kind,{date:r.date,kind:r.kind,cents:r.cents});
 }
 return [...unique.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
function salesEstimate(rows,kind){
 const batches=rows.filter(r=>r.kind===kind&&age(r)<=90);
 const values=batches.flatMap(r=>r.cents).sort((a,b)=>a-b);
 const n=values.length;
 if(!n)return null;
 function q(f){
  const pos=(n-1)*f,i=Math.floor(pos);
  return Math.round(values[i]+(values[Math.ceil(pos)]-values[i])*(pos-i))/100;
 }
 const low=q(.25),high=q(.75),mid=q(.5),last=batches.at(-1);
 const spread=(high-low)/mid;
 const usable=n>=3&&spread<=.6&&age(last)<=45;
 return {mid,low,high,n,date:last.date,usable,reason:n<3?'Trop peu de ventes':spread>.6?'Prix très dispersés':age(last)>45?'Dernière vente ancienne':n<8?'Échantillon limité':'Ventes comparables'};
}
function gameSales(c,z){return gbaUser.market[c.id+':'+z]?.sales||[]}
function copyEstimate(g){
 const c=GBA_BY_ID.get(euMatches(g)),z=gbaPersonalZone(g);
 if(!c||!z)return null;
 const state=clean(g.condition).trim();
 const kind=/^(cartouche|disquette) seule(, en bon etat)?$/.test(state)?'loose':/^(cartouche|disquette) seule, sans etiquette$/.test(state)?'damaged':/^(complet|complet avec boite et notice)$/.test(state)?'boxed':state==='neuf sous blister'?'sealed':null;
 const s=kind&&salesEstimate(gameSales(c,z),kind);
 return s?.usable?s:null;
}
// Curated, undated secondary-market aggregates. Never include these in private 90-day estimates.
const publicComparisons={
 "gb-c2028759cf0dd2:EU": [
  "https://www.pricecharting.com/game/pal-gameboy/tetris",
  2,
  985,
  null,
  1245,
  "loose"
 ],
 "nes-95034aa4d03021:EU": [
  "https://www.pricecharting.com/game/pal-nes/metroid",
  2,
  14162,
  null,
  16619,
  "boxed"
 ],
 "nes-3e8f1e3034f8dc:EU": [
  "https://www.pricecharting.com/game/pal-nes/castlevania",
  3,
  4011,
  4628,
  5299,
  "loose"
 ],
 "gbc-31e6f0f92e01cf:EU": [
  "https://www.pricecharting.com/game/pal-gameboy-color/zelda-oracle-of-ages",
  4,
  2825,
  4276,
  6484,
  "loose"
 ],
 "gb-cca4bd27076cc4:EU": [
  "https://www.pricecharting.com/game/pal-gameboy/kirby%27s-dream-land",
  3,
  1127,
  1440,
  2923,
  "loose"
 ],
 "snes-be2f7992cdbf44:EU": [
  "https://www.pricecharting.com/game/pal-super-nintendo/super-metroid",
  2,
  5932,
  null,
  9986,
  "loose"
 ],
 "eu-560:EU": [
  "https://www.pricecharting.com/game/pal-gameboy-advance/pokemon-sapphire",
  2,
  3827,
  null,
  4598,
  "loose"
 ],
 "eu-555:EU": [
  "https://www.pricecharting.com/game/pal-gameboy-advance/pokemon-firered",
  3,
  4513,
  4948,
  6671,
  "loose"
 ],
 "eu-554:EU": [
  "https://www.pricecharting.com/game/pal-gameboy-advance/pokemon-emerald",
  2,
  11064,
  null,
  11689,
  "loose"
 ],
 "eu-556:EU": [
  "https://www.pricecharting.com/game/pal-gameboy-advance/pokemon-leafgreen",
  2,
  6380,
  null,
  6847,
  "loose"
 ],
 "nes-9ed622f39df35f:JP": [
  "https://www.pricecharting.com/game/famicom/battle-city",
  2,
  2800,
  null,
  2826,
  "loose"
 ],
 "nes-8d2d88e74bba69:EU": [
  "https://www.pricecharting.com/game/pal-nes/super-mario-bros",
  2,
  1908,
  null,
  3237,
  "loose"
 ],
 "snes-e64142f04b5bea:EU": [
  "https://www.pricecharting.com/game/pal-super-nintendo/super-mario-world",
  2,
  6821,
  null,
  12772,
  "boxed"
 ],
 "gb-9367c0965aa03a:EU": [
  "https://www.pricecharting.com/game/pal-gameboy/super-mario-land-2",
  2,
  693,
  null,
  752,
  "loose"
 ],
 "gbc-4f8a3a0b2c449c:EU": [
  "https://www.pricecharting.com/game/pal-gameboy-color/zelda-oracle-of-seasons",
  2,
  4142,
  null,
  4281,
  "loose"
 ],
 "fds-95034aa4d03021:JP": [
  "https://www.pricecharting.com/game/famicom-disk-system/metroid",
  2,
  3987,
  null,
  4630,
  "loose"
 ],
 "snes-7ea5bc8509f80f:EU": [
  "https://www.pricecharting.com/game/pal-super-nintendo/super-mario-kart",
  3,
  1843,
  2296,
  2413,
  "loose"
 ],
 "gb-9367c0965aa03a:NA": [
  "https://www.pricecharting.com/game/gameboy/super-mario-land-2",
  3,
  1346,
  1811,
  2399,
  "loose"
 ],
 "nes-8d2d88e74bba69:NA": [
  "https://www.pricecharting.com/game/nes/super-mario-bros",
  3,
  1185,
  1247,
  2999,
  "loose"
 ],
 "nes-562a5322b4bc2a:NA": [
  "https://www.pricecharting.com/game/nes/super-mario-bros-3",
  3,
  1499,
  1709,
  1979,
  "loose"
 ],
 "snes-7ea5bc8509f80f:NA": [
  "https://www.pricecharting.com/game/super-nintendo/super-mario-kart",
  5,
  3000,
  3495,
  4999,
  "loose"
 ],
 "gb-c2028759cf0dd2:NA": [
  "https://www.pricecharting.com/game/gameboy/tetris",
  4,
  1499,
  1694,
  2500,
  "loose"
 ],
 "nes-3e8f1e3034f8dc:NA": [
  "https://www.pricecharting.com/game/nes/castlevania",
  4,
  3832,
  3914,
  4199,
  "loose"
 ],
 "nes-95034aa4d03021:NA": [
  "https://www.pricecharting.com/game/nes/metroid",
  6,
  2499,
  2700,
  3136,
  "loose"
 ],
 "eu-560:NA": [
  "https://www.pricecharting.com/game/gameboy-advance/pokemon-sapphire",
  2,
  8000,
  null,
  8500,
  "loose"
 ],
 "snes-be2f7992cdbf44:NA": [
  "https://www.pricecharting.com/game/super-nintendo/super-metroid",
  4,
  7500,
  8550,
  10999,
  "loose"
 ],
 "eu-555:NA": [
  "https://www.pricecharting.com/game/gameboy-advance/pokemon-firered",
  2,
  11999,
  null,
  13500,
  "loose"
 ],
 "gbc-4f8a3a0b2c449c:NA": [
  "https://www.pricecharting.com/game/gameboy-color/zelda-oracle-of-seasons",
  3,
  6267,
  6499,
  7999,
  "loose"
 ]
};
function comparisonCard(c,z){
 const row=publicComparisons[c.id+':'+z];
 if(!row)return '';
 const [url,count,min,median,max,kind]=row;
 const state=kind==='boxed'?'Complet avec boîte et notice':c.system==='fds'?'Disquette seule':'Cartouche seule';
 return '<aside class="sale-price" data-comparison="'+z+'"><small>'+state+' · '+count+' prix eBay recensés</small>'+
  (median?'<strong>Médiane '+usd(median/100)+'</strong>':'<b>Échantillon trop petit pour une médiane</b>')+
  '<span>De '+usd(min/100)+' à '+usd(max/100)+'</span><small><a target="_blank" rel="noopener" href="'+esc(url)+'">Source · PriceCharting ↗</a> · consultée le 30/12/2026</small>'+
  '<small>Dates de vente non vérifiées. Langue, état et frais de port variables. Hors estimation sur 90 jours et hors total de la collection.</small></aside>';
}
function salesMarkup(c,z){
 const rows=gameSales(c,z),guide=guideSamples[c.id+':'+z];
 const html=Object.entries(saleKinds).map(([kind,label])=>{
  const s=salesEstimate(rows,kind);
  if(!s)return '';
  return '<div class="sale-price"><small>'+label+'</small><strong>'+money(s.mid)+'</strong><span>'+(s.n>=4?'50 % centraux entre '+money(s.low)+' et '+money(s.high)+' · ':'')+s.n+' vente'+(s.n>1?'s':'')+' · '+fmtDate(s.date)+'</span><small>'+s.reason+(s.usable?'':' · hors total')+'</small></div>';
 }).join('');
 const ref=guide?'<p class="tiny"><a target="_blank" rel="noopener" href="'+esc(guide[0])+'">Guide PriceCharting ↗</a> · '+(z==='EU'?'PAL, toutes langues':'Japon')+' · consulté le 30/12/2026<br>Seul '+usd(guide[1])+' · Complet '+usd(guide[2])+' · Neuf '+usd(guide[3])+'</p>':'';
 const history=rows.slice().reverse().map(r=>'<p><b>'+fmtDate(r.date)+'</b> · '+saleKinds[r.kind]+' · '+r.cents.map(x=>money(x/100)).join(' / ')+(age(r)>90?' · archivé':'')+' <button type="button" data-edit-sale="'+r.kind+':'+r.date+'">Modifier</button> <button type="button" data-drop-sale="'+r.kind+':'+r.date+'">Supprimer</button></p>').join('');
 return '<section class="sale-box" data-sales="'+z+'">'+comparisonCard(c,z)+'<h4>Mes ventes comparables · médiane sur 90 jours</h4>'+(html||'<p class="muted">Aucune vente récente renseignée pour cette région.</p>')+ref+
 '<details><summary>Ajouter des ventes'+(rows.length?' ou consulter l’historique':'')+'</summary><form class="sale-form"><label>État<select name="kind">'+Object.entries(saleKinds).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label><label>Date de vente<input type="date" name="day" required value="'+today()+'" max="'+today()+'"></label><label>Prix vendus en euros, hors port<textarea name="amounts" required rows="2" placeholder="18,50 ; 20 ; 21"></textarea></label><small>Une valeur par vente, 30 maximum par jour et par état. Même édition et langue, fonctionnement vérifié. Écarte lots, reproductions et offres dont le prix final est inconnu.</small><button class="primary">'+(window.GBA_GUEST?'Simuler les ventes':'Enregistrer les ventes')+'</button><span role="status"></span></form>'+history+'</details></section>';
}
function bindSales(c,z){
 const box=document.querySelector('[data-sales="'+z+'"]'),form=box.querySelector('form'),fields=form.elements;
 const msg=t=>form.querySelector('[role=status]').textContent=t;
 const key=c.id+':'+z,entry=gbaUser.market[key]||{},rows=entry.sales||[];
 function persist(sales){
  const market={...gbaUser.market,[key]:{...gbaUser.market[key],sales:validSales(sales)}};
  if(window.GBA_GUEST)gbaUser={...gbaUser,market};
  else if(!gbaSave({...gbaUser,market}))return msg('Enregistrement impossible sur cet appareil.');
  box.outerHTML=salesMarkup(c,z);
  bindSales(c,z);
  const updated=document.querySelector('[data-sales="'+z+'"]');
  updated.querySelector('details').open=true;
  updated.querySelector('[role=status]').textContent=window.GBA_GUEST?'Simulation temporaire. Connecte-toi pour la conserver.':'Historique mis à jour.';
 }
 const find=key=>rows.find(r=>r.kind+':'+r.date===key);
 for(const btn of box.querySelectorAll('[data-edit-sale]'))btn.onclick=()=>{
  const r=find(btn.dataset.editSale);
  fields.kind.value=r.kind;fields.day.value=r.date;fields.amounts.value=r.cents.map(v=>(v/100).toFixed(2).replace('.',',')).join(' ; ');
  fields.amounts.focus();msg('Même date et même état pour remplacer ce relevé. Sinon, un autre relevé sera créé.');
 };
 for(const btn of box.querySelectorAll('[data-drop-sale]'))btn.onclick=()=>{
  const r=find(btn.dataset.dropSale);
  if(confirm('Supprimer ces ventes du '+fmtDate(r.date)+' pour cet état ?'))persist(rows.filter(x=>x!==r));
 };
 form.onsubmit=e=>{
  e.preventDefault();
  const kind=fields.kind.value,date=fields.day.value;
  const cents=fields.amounts.value.split(/[;\n]+/).map(x=>x.trim()).filter(Boolean).map(x=>Math.round(gbaParsePrice(x)*100));
  const next={date,kind,cents};
  if(!validSales([next]).length)return msg('Vérifie la date et saisis de 1 à 30 prix positifs avec deux décimales maximum.');
  const old=find(kind+':'+date);
  if(old&&!confirm('Remplacer les '+old.cents.length+' prix déjà enregistrés pour cette date et cet état ?'))return;
  persist([...rows,next]);
 };
}
function matchedPrice(g,kind){
 const c=GBA_BY_ID.get(euMatches(g)),z=gbaPersonalZone(g);
 if(!c||!z||!/^(cartouche|disquette) seule(, en bon etat)?$/.test(clean(g.condition).trim()))return null;
 const p=gbaMarketHistory(c,z,kind).at(-1);
 return p&&age(p)<=90?p:null;
}

function gbaSanitize(data){
 const out={ratings:{},market:{},wishlist:[...new Set((Array.isArray(data?.wishlist)?data.wishlist:[]).filter(id=>GBA_BY_ID.has(id)))]};
 for(const [k,v] of Object.entries(data?.ratings||{}))if(gbaValidKey(k)&&gbaValidScore(v,10)&&Number.isInteger(v*2))out.ratings[k]=v;
 for(const [k,v] of Object.entries(data?.market||{})){
  const [id,z,...extra]=k.split(':');if(extra.length||!GBA_BY_ID.get(id)?.regions.includes(z))continue;
  const entry={};for(const kind of ['pc','ebay']){
   const list=Array.isArray(v?.[kind])?v[kind]:[];
   entry[kind]=Object.values(Object.fromEntries(list.filter(p=>gbaDate(p?.date)&&gbaPositive(p.avg)&&(kind==='pc'||Number.isInteger(p.count)&&p.count>=1&&p.count<=10)).map(p=>[p.date,{date:p.date,avg:p.avg,...(kind==='ebay'?{count:p.count}:{})}]))).sort((a,b)=>a.date.localeCompare(b.date)).slice(-52);
  }
  const sales=validSales(v?.sales);
  if(sales.length)entry.sales=sales;
  out.market[k]=entry;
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
const GBA_LOCAL_REVIEW_SCORES = {"eu-771":{"ign":[9.5,"/games/tony-hawks-pro-skater-2/gba-16246"]},"eu-259":{"ign":[9.0,"/games/f-zero-maximum-velocity/gba-15423"]},"eu-549":{"ign":[5.0,"/games/pitfall-the-mayan-adventure/gba-15799"]},"eu-389":{"ign":[8.0,"/games/konami-krazy-racers/gba-15250"]},"eu-545":{"ign":[6.0,"/games/pinobee-wings-of-adventure/gba-15378"]},"eu-501":{"ign":[8.5,"/games/namco-museum-gba/gba-15896"]},"eu-080":{"ign":[8.5,"/games/bomberman-tournament/gba-15429"]},"eu-336":{"ign":[8.0,"/games/hot-potato/gba-16356"]},"eu-591":{"ign":[9.0,"/games/rayman/gba-15895"]},"eu-238":{"ign":[7.0,"/games/earthworm-jim/gba-15798"]},"eu-358":{"ign":[5.5,"/games/iridion-3d/gba-15797"]},"eu-032":{"ign":[7.0,"/games/army-men-advance/gba-16247"]},"eu-280":{"ign":[7.5,"/games/fire-pro-wrestling-955469/gba-15839"]},"eu-595":{"ign":[3.5,"/games/ready-2-rumble-boxing-x/gba-16161"]},"eu-107":{"ign":[9.0,"/games/castlevania-circle-of-the-moon/gba-15396"]},"eu-118":{"ign":[8.5,"/games/chu-chu-rocket/gba-15981"]},"eu-724":{"ign":[8.0,"/games/super-mario-bros-2/gba-15853"]},"eu-309":{"ign":[8.0,"/games/gt-advance-championship-racing/gba-16299"]},"eu-720":{"ign":[6.5,"/games/super-dodge-ball-advance/gba-15773"]},"eu-787":{"ign":[4.5,"/games/tweety-and-the-magic-gems/gba-15444"]},"eu-526":{"ign":[9.0,"/games/pac-man-collection/gba-15897"],"famitsu":[28,"https://www.nintendoworldreport.com/news/6916/newest-famitsu-scores-mk-ii","Famitsu Cube + Advance (Japon)"]},"eu-246":{"ign":[6.5,"/games/espn-final-round-golf-2002/gba-16592"]},"eu-427":{"ign":[9.5,"/games/mario-kart-super-circuit/gba-15249"]},"eu-285":{"ign":[6.0,"/games/fortress/gba-15793"]},"eu-371":{"ign":[5.0,"/games/jurassic-park-iii/gba-15400"]},"world-453":{"ign":[2.5,"/games/nfl-blitz-20-02/gba-16400"]},"eu-664":{"ign":[6.5,"/games/snood/gba-16505"]},"world-569":{"ign":[3.5,"/games/sports-illustrated-for-kids-baseball/gba-16759"]},"eu-275":{"ign":[8.5,"/games/final-fight/gba-16205"]},"eu-394":{"ign":[8.0,"/games/lady-sia/gba-16224"]},"eu-370":{"ign":[7.0,"/games/jurassic-park-iii/gba-16443"]},"eu-333":{"ign":[4.5,"/games/high-heat-major-league-baseball-2002/gba-16311"]},"eu-676":{"ign":[8.5,"/games/spider-man-mysterios-menace/gba-16369"]},"eu-386":{"ign":[9.0,"/games/klonoa-empire-of-dreams/gba-16198"]},"eu-739":{"ign":[5.0,"/games/tang-tang/gba-16686"]},"eu-009":{"ign":[9.9,"/games/advance-wars/gba-15424"]},"eu-466":{"ign":[2.0,"/games/men-in-black-the-series/gba-16446"]},"eu-250":{"ign":[5.5,"/games/espn-x-games-skateboarding/gba-16790"],"famitsu":[25,"https://www.nintendoworldreport.com/news/6654/famitsu-673-stats","Famitsu · Weekly (Japon)"]},"eu-730":{"ign":[8.0,"/games/super-street-fighter-ii-turbo/gba-16204"]},"eu-746":{"ign":[5.5,"/games/star-wars-the-clone-wars-tetris-worlds-online-edition-combo/gba-16208"]},"eu-836":{"ign":[7.0,"/games/x-men-reign-of-apocalypse/gba-16411"]},"eu-048":{"ign":[4.0,"/games/backtrack/gba-16394"]},"eu-213":{"ign":[8.9,"/games/doom/gba-16301"]},"eu-255":{"ign":[6.0,"/games/f-14-tomcat/gba-16250"]},"eu-569":{"ign":[6.0,"/games/power-rangers-time-force/gba-16144"]},"eu-082":{"ign":[8.5,"/games/boxing-fever/gba-16843"]},"eu-304":{"ign":[9.7,"/games/golden-sun/gba-15255"]},"eu-452":{"ign":[8.5,"/games/mega-man-battle-network/gba-15252"]},"eu-168":{"ign":[6.5,"/games/dexters-laboratory-deesaster-strikes/gba-15408"]},"eu-471":{"ign":[4.5,"/games/midnight-club-street-racing/gba-16506"]},"eu-327":{"ign":[6.0,"/games/harry-potter-and-the-sorcerers-stone/gba-17222"]},"eu-806":{"ign":[9.0,"/games/wario-land-4/gba-15422"]},"eu-061":{"ign":[6.0,"/games/batman-vengeance/gba-16618"]},"eu-624":{"ign":[3.5,"/games/scooby-doo-and-the-cyber-chase/gba-16523"]},"eu-719":{"ign":[8.8,"/games/super-bust-a-move/gba-17140"],"famitsu":[24,"https://www.nintendoworldreport.com/news/6815/famitsu-gba-reviews","Famitsu · Weekly (Japon)"]},"eu-240":{"ign":[9.0,"/games/ecks-vs-sever/gba-16406"]},"eu-247":{"ign":[4.0,"/games/espn-great-outdoor-games-bass-2002/gba-17287"]},"eu-306":{"ign":[7.5,"/games/gradius-galaxies/gba-16920"],"famitsu":[28,"https://www.nintendoworldreport.com/news/6916/newest-famitsu-scores-mk-ii","Famitsu Cube + Advance (Japon)"]},"eu-208":{"ign":[7.5,"/games/dokapon-monster-hunter/gba-15439"]},"world-370":{"ign":[7.8,"/games/madden-nfl-2002/gba-16879"]},"eu-362":{"ign":[7.0,"/games/jackie-chan-adventures/gba-16433"]},"eu-228":{"ign":[6.5,"/games/driven/gba-16395"]},"eu-435":{"ign":[8.6,"/games/mat-hoffmans-pro-bmx/gba-16432"]},"eu-517":{"ign":[3.0,"/games/no-rules-get-phat/gba-16316"]},"eu-025":{"ign":[8.0,"/games/american-bass-challenge/gba-17313"]},"world-426":{"ign":[6.5,"/games/monster-rancher-advance/gba-15829"]},"eu-374":{"ign":[5.0,"/games/kao-the-kangaroo/gba-16652"]},"eu-743":{"ign":[8.5,"/games/tekken-advance/gba-15221"]},"eu-499":{"ign":[5.0,"/games/mx-2002-featuring-ricky-carmichael/gba-16524"]},"eu-488":{"ign":[2.0,"/games/ultimate-mortal-kombat-3/gba-17131"]},"eu-157":{"ign":[8.0,"/games/dark-arena/gba-16251"]},"eu-833":{"ign":[3.0,"/games/wwf-road-to-wrestlemania/gba-15770"]},"eu-552":{"ign":[6.0,"/games/planet-of-the-apes/gba-17019"]},"eu-587":{"ign":[8.5,"/games/rampage-puzzle-attack/gba-17146"]},"eu-640":{"ign":[4.0,"/games/shaun-palmers-pro-snowboarder/gba-16410"]},"eu-572":{"ign":[6.5,"/games/the-powerpuff-girls-mojo-jojo-a-go-go/gba-16760"]},"eu-149":{"ign":[6.0,"/games/cruisn-velocity/gba-17122"]},"eu-472":{"ign":[3.5,"/games/midways-greatest-arcade-hits/gba-17145"]},"eu-573":{"ign":[6.0,"/games/prehistorik-man/gba-16695"]},"eu-338":{"ign":[8.0,"/games/hot-wheels-burnin-rubber/gba-16944"]},"eu-209":{"ign":[6.5,"/games/donald-duck-advance/gba-17130"]},"eu-504":{"ign":[2.0,"/games/nba-jam-2002/gba-17142"]},"eu-618":{"ign":[5.1,"/games/salt-lake-2002/gba-17114"]},"eu-667":{"ign":[9.1,"/games/sonic-advance/gba-15980"],"famitsu":[32,"https://www.nintendoworldreport.com/news/6815/famitsu-gba-reviews","Famitsu · Weekly (Japon)"]},"eu-134":{"ign":[7.2,"/games/columns-crown/gba-16922"]},"eu-772":{"ign":[9.6,"/games/tony-hawks-pro-skater-3/gba-16314"]},"eu-856":{"ign":[6.3,"/games/zone-of-the-enders-the-fist-of-mars/gba-16701"]},"world-455":{"ign":[7.9,"/games/nhl-2002/gba-17480"]},"eu-581":{"ign":[9.0,"/games/puyo-pop/gba-15982"]},"eu-088":{"ign":[7.6,"/games/breath-of-fire/gba-16207"]},"eu-137":{"ign":[9.0,"/games/crash-bandicoot-the-huge-adventure/gba-15399"]},"eu-473":{"ign":[4.8,"/games/mike-tyson-boxing/gba-16998"]},"eu-033":{"ign":[6.2,"/games/army-men-operation-green/gba-17147"]},"eu-649":{"ign":[3.0,"/games/shrek-swamp-kart-speedway/gba-16742"]},"eu-388":{"ign":[9.0,"/games/konami-collectors-series-arcade-advanced/gba-17370"]},"world-277":{"ign":[5.1,"/games/high-heat-major-league-baseball-2003/gba-17523"]},"eu-673":{"ign":[8.1,"/games/space-invaders/gba-16779"]},"world-039":{"ign":[8.8,"/games/baseball-advance-142004/gba-17486"]},"eu-344":{"ign":[4.5,"/games/ice-age-807513/gba-17483"]},"eu-492":{"ign":[6.0,"/games/motocross-maniacs-advance/gba-17335"]},"world-614":{"ign":[6.0,"/games/the-three-stooges-17348/gba-17348"]},"eu-091":{"ign":[7.5,"/games/broken-sword-shadow-of-the-templars-the-directors-cut/gba-16660"]},"eu-497":{"ign":[7.9,"/games/muppet-pinball-mayhem/gba-477991"]},"eu-764":{"ign":[8.4,"/games/tom-clancys-counter-terrorism-classics-pack/gba-16619"]},"eu-627":{"ign":[8.0,"/games/the-scorpion-king-sword-of-osiris/gba-17432"]},"eu-481":{"ign":[5.5,"/games/monster-jam-maximum-destruction/gba-17275"]},"world-009":{"ign":[7.8,"/games/all-star-baseball-2003/gba-17482"]},"eu-688":{"ign":[7.2,"/games/spy-hunter-2001/gba-478222"]},"eu-040":{"ign":[8.0,"/games/atari-anniversary-advance/gba-17240"]},"world-062":{"ign":[7.8,"/games/blender-bros-166681/gba-16911"]},"world-125":{"ign":[8.0,"/games/desert-strike-advance/gba-481200"]},"world-594":{"ign":[8.5,"/games/tactics-ogre-the-knight-of-lodis/gba-15927"]},"eu-700":{"ign":[6.5,"/games/star-wars-episode-ii-attack-of-the-clones/gba-17527"]},"eu-823":{"ign":[5.0,"/games/wolfenstein-3-d/gba-478846"]},"eu-090":{"ign":[5.0,"/games/britneys-dance-beat/gba-17179"]},"eu-751":{"ign":[6.0,"/games/tiger-woods-pga-tour-golf/gba-479101"]},"eu-222":{"ign":[5.8,"/games/dragon-ball-z-the-legacy-of-goku/gba-17519"]},"eu-802":{"ign":[6.5,"/games/virtual-kasparov/gba-17113"]},"eu-704":{"ign":[4.5,"/games/star-x/gba-17134"]},"eu-677":{"ign":[8.8,"/games/action-replay-ultimate-codes-spider-man-the-movie/gba-478847"]},"eu-089":{"ign":[8.3,"/games/breath-of-fire-ii/gba-16915"],"famitsu":[29,"https://www.nintendoworldreport.com/news/6815/famitsu-gba-reviews","Famitsu · Weekly (Japon)"]},"eu-239":{"ign":[4.0,"/games/earthworm-jim-2/gba-478000"]},"eu-453":{"ign":[8.5,"/games/mega-man-battle-network-2/gba-16914"]},"eu-290":{"ign":[7.0,"/games/frogger-advance-the-great-quest/gba-477804"]},"eu-251":{"ign":[3.5,"/games/et-the-extra-terrestrial-945952/gba-15925"]},"eu-857":{"ign":[5.3,"/games/zoocube/gba-479813"]},"eu-580":{"ign":[6.0,"/games/punch-king/gba-17520"]},"eu-830":{"ign":[5.8,"/games/wta-tour-tennis/gba-17198"]},"eu-079":{"ign":[7.5,"/games/bomberman-max-2-red-advance/gba-17497"]},"eu-078":{"ign":[7.5,"/games/bomberman-max-2-blue-advance/gba-16932"]},"eu-511":{"ign":[8.0,"/games/nicktoons-racing/gba-478856"]},"eu-541":{"ign":[8.0,"/games/the-pinball-of-the-dead/gba-16905"]},"world-513":{"ign":[7.0,"/games/robopon-2-ring-version/gba-477062"]},"world-451":{"ign":[5.0,"/games/nascar-heat-2002/gba-17496"]},"eu-570":{"ign":[5.5,"/games/power-rangers-wild-force/gba-479334"]},"eu-786":{"ign":[8.0,"/games/turok-evolution/gba-482200"]},"eu-479":{"ign":[6.5,"/games/monster-force/gba-14667"]},"eu-042":{"ign":[5.5,"/games/atv-quad-power-racing/gba-487594"]},"eu-017":{"ign":[7.0,"/games/aggressive-inline/gba-481738"]},"world-371":{"ign":[8.2,"/games/madden-nfl-2003/gba-481304"]},"eu-796":{"ign":[7.0,"/games/urban-yeti/gba-17022"]},"eu-436":{"ign":[8.5,"/games/mat-hoffmans-pro-bmx-2/gba-478858"]},"eu-443":{"ign":[6.0,"/games/medabots-ax-metabee-version/gba-479417"]},"eu-444":{"ign":[6.0,"/games/medabots-ax-rokusho-version/gba-479418"]},"eu-235":{"ign":[9.0,"/games/duke-nukem-3d/gba-16471"]},"world-454":{"ign":[1.0,"/games/nfl-blitz-20-03/gba-481483"]},"eu-713":{"ign":[5.0,"/games/stuart-little-2/gba-479524"]},"eu-310":{"ign":[8.4,"/games/gt-advance-2-rally-racing/gba-16907"]},"eu-331":{"ign":[5.5,"/games/hey-arnold-the-movie/gba-479237"]},"eu-838":{"ign":[6.0,"/games/xxx/gba-481995"]},"eu-462":{"ign":[8.8,"/games/mega-man-zero/gba-17463"]},"eu-108":{"ign":[9.2,"/games/castlevania-harmony-of-dissonance/gba-477811"]},"eu-415":{"ign":[6.0,"/games/the-lord-of-the-rings-the-fellowship-of-the-ring/gba-477622"]},"eu-081":{"ign":[7.5,"/games/boulder-dash-ex/gba-16993"]},"eu-722":{"ign":[8.5,"/games/super-ghouls-n-ghosts/gba-481396"]},"eu-018":{"ign":[7.1,"/games/airforce-delta-storm/gba-482103"]},"eu-395":{"ign":[6.0,"/games/the-land-before-time/gba-15731"]},"eu-801":{"ign":[9.0,"/games/virtua-tennis/gba-480097"]},"eu-645":{"ign":[7.0,"/games/shrek-hassle-at-the-castle/gba-481913"]},"eu-050":{"ign":[8.4,"/games/ballistic-ecks-vs-sever/gba-482124"]},"world-456":{"ign":[7.0,"/games/nhl-hitz-20-03/gba-481478"]},"eu-376":{"ign":[8.0,"/games/kelly-slaters-pro-surfer/gba-17251"]},"eu-763":{"ign":[5.5,"/games/tom-and-jerry-the-magic-ring/gba-16477"]},"eu-243":{"ign":[7.0,"/games/egg-mania/gba-16994"]},"eu-634":{"ign":[6.0,"/games/sega-smash-pack-gba/gba-17485"]},"world-209":{"ign":[7.0,"/games/fire-pro-wrestling-2/gba-478859"]},"eu-666":{"ign":[7.0,"/games/soccer-kid/gba-481577"]},"world-156":{"ign":[5.5,"/games/dual-blades/gba-478855"]},"eu-606":{"ign":[5.0,"/games/robotech-the-macross-saga/gba-17469"]},"eu-164":{"ign":[8.0,"/games/defender-of-the-crown/gba-17347"]},"eu-773":{"ign":[9.2,"/games/tony-hawks-pro-skater-4/gba-481915"]},"eu-800":{"ign":[8.0,"/games/v-rally-checkered-flag/gba-17400"]},"eu-229":{"ign":[7.0,"/games/driver-2/gba-480250"]},"eu-161":{"ign":[5.0,"/games/davis-cup-tennis/gba-476187"]},"eu-133":{"ign":[8.9,"/games/colin-mcrae-rally-20/gba-482186"]},"eu-754":{"ign":[5.0,"/games/tiny-toon-adventures-wacky-stackers/gba-16613"]},"eu-468":{"ign":[9.5,"/games/metroid-fusion/gba-16227"]},"eu-281":{"ign":[4.0,"/games/the-flintstones-big-trouble-in-bedrock/gba-15732"]},"world-667":{"ign":[8.0,"/games/yu-gi-oh-the-eternal-duelist-soul/gba-492362"]},"world-229":{"ign":[4.0,"/games/galidor-defenders-of-the-outer-dimension/gba-487292"]},"eu-654":{"ign":[7.0,"/games/silent-scope/gba-482101"]},"world-624":{"ign":[7.5,"/games/turbo-turtle-adventure/gba-481979"]},"eu-696":{"ign":[6.5,"/games/ssx-tricky/gba-482165"]},"world-389":{"ign":[6.0,"/games/masters-of-the-universe-he-man-power-of-grayskull/gba-481828"]},"eu-340":{"ign":[5.5,"/games/hot-wheels-velocity-x/gba-490767"]},"eu-489":{"ign":[8.8,"/games/mortal-kombat-deadly-alliance/gba-17498"]},"eu-163":{"ign":[2.0,"/games/defender/gba-487664"]},"eu-390":{"ign":[5.0,"/games/kong-the-animated-series/gba-478852"]},"eu-617":{"ign":[6.0,"/games/sabrina-the-teenage-witch-potion-commotion/gba-489472"]},"eu-114":{"ign":[7.5,"/games/chessmaster-853293/gba-488999"]},"eu-323":{"ign":[7.8,"/games/harry-potter-and-the-chamber-of-secrets/gba-482092"]},"eu-831":{"ign":[7.0,"/games/wwe-road-to-wrestlemania-x8/gba-486787"]},"eu-380":{"ign":[8.0,"/games/the-king-of-fighters-ex-neoblood/gba-16732"],"famitsu":[25,"https://www.nintendoworldreport.com/news/6916/newest-famitsu-scores-mk-ii","Famitsu Cube + Advance (Japon)"]},"eu-136":{"ign":[7.0,"/games/contra-3/gba-482099"]},"eu-853":{"ign":[6.5,"/games/atari-kids-2006/gba-483033"]},"eu-383":{"ign":[8.5,"/games/kirby-nightmare-in-dream-land/gba-487666"]},"eu-727":{"ign":[9.0,"/games/super-monkey-ball-jr/gba-480095"]},"eu-434":{"ign":[4.0,"/games/mary-kate-and-ashley-sweet-16-licensed-to-drive/gba-489898"]},"eu-709":{"ign":[9.0,"/games/street-fighter-alpha-3/gba-16476"]},"world-084":{"ign":[7.7,"/games/car-battler-joe/gba-16833"]},"eu-024":{"ign":[7.5,"/games/altered-beast-guardian-of-the-realms/gba-481909"]},"eu-372":{"ign":[5.0,"/games/justice-league-injustice-for-all/gba-481445"]},"eu-401":{"ign":[2.0,"/games/legends-of-wrestling-ii/gba-486456"]},"eu-166":{"ign":[8.0,"/games/denki-blocks/gba-16500"]},"eu-571":{"ign":[7.5,"/games/the-powerpuff-girls-him-and-seek/gba-486602"]},"eu-302":{"ign":[5.5,"/games/godzilla-domination/gba-486837"]},"eu-311":{"ign":[8.5,"/games/gt-advance-3-pro-concept-racing/gba-480712"]},"world-367":{"ign":[7.0,"/games/lunar-legend/gba-488971"]},"eu-262":{"ign":[8.8,"/games/fifa-2003/gba-493939"]},"eu-169":{"ign":[6.5,"/games/digimon-battlespirit/gba-496102"]},"eu-175":{"ign":[8.0,"/games/disney-sports-basketball/gba-481700"]},"eu-062":{"ign":[5.0,"/games/battlebots-beyond-the-battlebox/gba-17004"]},"eu-364":{"ign":[6.5,"/games/jazz-jackrabbit/gba-490805"]},"eu-177":{"ign":[3.0,"/games/disney-sports-skateboarding/gba-481705"]},"world-530":{"ign":[6.0,"/games/sea-trader-rise-of-taipan/gba-495279"]},"eu-357":{"ign":[7.0,"/games/the-invincible-iron-man/gba-491190"]},"eu-416":{"ign":[8.0,"/games/the-lord-of-the-rings-the-two-towers/gba-482196"]},"eu-138":{"ign":[8.5,"/games/crash-bandicoot-2-n-tranced/gba-489174"]},"eu-718":{"ign":[4.0,"/games/super-bubble-pop/gba-496152"]},"eu-071":{"ign":[3.0,"/games/bionicle-matoran-adventures/gba-487291"]},"eu-375":{"ign":[8.8,"/games/karnaaj-rally/gba-17462"]},"eu-095":{"ign":[6.0,"/games/butt-ugly-martians-bkm-battles/gba-489613"]},"world-232":{"ign":[3.0,"/games/gauntlet-dark-legacy/gba-481479"]},"eu-491":{"ign":[9.0,"/games/moto-racer-advance/gba-482173"]},"eu-818":{"ign":[7.5,"/games/wings/gba-15851"]},"eu-160":{"ign":[2.2,"/games/david-beckham-soccer/gba-16501"]},"eu-178":{"ign":[6.0,"/games/disney-sports-snowboarding/gba-481703"]},"eu-590":{"ign":[9.0,"/games/rayman-3/gba-482163"]},"world-010":{"ign":[8.0,"/games/all-star-baseball-2004/gba-489901"]},"eu-716":{"ign":[6.0,"/games/the-sum-of-all-fears-gba/gba-490735"]},"eu-498":{"ign":[7.0,"/games/the-muppets-on-with-the-show/gba-499412"]},"eu-560":{"ign":[9.5,"/games/pokemon-sapphire-version/gba-496231"]},"eu-668":{"ign":[9.0,"/games/sonic-advance-2/gba-486566"]},"eu-790":{"ign":[8.5,"/games/ultimate-brain-games/gba-17504"]},"world-415":{"ign":[4.5,"/games/mlb-slugfest-20-04/gba-490729"]},"eu-559":{"ign":[9.5,"/games/pokemon-ruby-version/gba-17508"]},"eu-633":{"ign":[7.0,"/games/sega-rally/gba-489283"]},"eu-450":{"ign":[8.5,"/games/mega-man-and-bass/gba-487461"]},"eu-619":{"ign":[6.0,"/games/samurai-jack-the-amulet-of-time/gba-482126"]},"eu-305":{"ign":[9.0,"/games/golden-sun-the-lost-age/gba-481980"]},"eu-241":{"ign":[5.0,"/games/ed-edd-n-eddy-jawbreakers/gba-15410"]},"eu-537":{"ign":[6.0,"/games/phantasy-star-collection/gba-480096"]},"eu-146":{"ign":[6.5,"/games/crazy-taxi-catch-a-ride/gba-480098"]},"eu-731":{"ign":[4.5,"/games/superman-countdown-to-apokolips/gba-480248"]},"eu-316":{"ign":[8.0,"/games/hamtaro-ham-ham-heartbreak/gba-498291"]},"eu-419":{"ign":[8.5,"/games/the-lost-vikings/gba-491120"]},"eu-728":{"ign":[8.0,"/games/super-puzzle-fighter-ii/gba-491240"]},"eu-106":{"ign":[9.3,"/games/castlevania-aria-of-sorrow/gba-498341"]},"eu-176":{"ign":[5.5,"/games/disney-sports-motocross/gba-490740"]},"eu-765":{"ign":[8.0,"/games/tom-clancys-splinter-cell/gba-498081"]},"eu-516":{"ign":[8.5,"/games/ninja-five-o/gba-498343"]},"eu-852":{"ign":[8.0,"/games/yu-gi-oh-worldwide-edition-stairway-to-the-destined-duel/gba-499294"]},"eu-834":{"ign":[7.9,"/games/spider-man-mysterios-menace-x2-wolverines-revenge-2-in-1-game-pack/gba-481922"]},"eu-632":{"ign":[7.8,"/games/sega-arcade-gallery/gba-497370"]},"eu-546":{"ign":[5.5,"/games/pirates-of-the-caribbean/gba-486756"]},"eu-223":{"ign":[8.0,"/games/dragon-ball-z-the-legacy-of-goku-i-ii/gba-545796"]},"eu-609":{"ign":[8.5,"/games/rock-n-roll-racing/gba-491529"]},"eu-359":{"ign":[8.0,"/games/iridion-ii/gba-486930"]},"eu-672":{"ign":[5.0,"/games/space-channel-5/gba-481911"]},"eu-817":{"ign":[7.0,"/games/wing-commander-prophecy/gba-535821"]},"eu-210":{"ign":[8.0,"/games/donkey-kong-country/gba-498292"]},"eu-092":{"ign":[8.4,"/games/bruce-lee-return-of-the-legend/gba-498844"]},"eu-656":{"ign":[7.5,"/games/the-simpsons-road-rage/gba-486899"]},"eu-671":{"ign":[8.3,"/games/sonic-pinball-party/gba-498354"]},"eu-010":{"ign":[9.0,"/games/advance-wars-2-black-hole-rising/gba-497900"]},"eu-365":{"ign":[8.5,"/games/jet-set-radio/gba-496587"]},"eu-641":{"ign":[6.5,"/games/sheep/gba-478408"]},"eu-558":{"ign":[8.8,"/games/pokemon-pinball-ruby-sapphire/gba-550431"]},"eu-094":{"ign":[4.0,"/games/buffy-the-vampire-slayer-wrath-of-the-darkhul-king/gba-486898"]},"eu-482":{"ign":[7.5,"/games/monster-truck-madness/gba-483470"]},"world-372":{"ign":[7.0,"/games/madden-nfl-2004/gba-552311"]},"eu-646":{"ign":[5.9,"/games/shrek-reekin-havoc/gba-566202"]},"eu-714":{"ign":[8.5,"/games/stuntman/gba-550094"]},"eu-230":{"ign":[7.0,"/games/drome-racers/gba-536100"]},"eu-289":{"ign":[7.8,"/games/freekstyle/gba-551995"]},"world-431":{"ign":[8.5,"/games/mortal-kombat-tournament-edition/gba-536084"]},"eu-199":{"ign":[4.0,"/games/disneys-party/gba-571543"]},"eu-074":{"ign":[7.5,"/games/blackthorne/gba-491528"]},"eu-602":{"ign":[7.9,"/games/road-rash-jailbreak/gba-552010"]},"eu-051":{"ign":[8.0,"/games/banjo-kazooie-gruntys-revenge/gba-16484"]},"eu-643":{"ign":[5.5,"/games/shining-soul/gba-17159"],"famitsu":[30,"https://www.nintendoworldreport.com/news/7152/confirmed-boatload-of-japanese-magazine-scores","Famitsu · Weekly (Japon)"]},"eu-725":{"ign":[9.5,"/games/super-mario-bros-3/gba-497892"]},"eu-186":{"ign":[7.5,"/games/disneys-extreme-skate-adventure/gba-545985"]},"eu-625":{"ign":[5.0,"/games/scooby-doo-mystery-mayhem-564136/gba-564136"]},"world-119":{"ign":[5.5,"/games/demikids-dark-version/gba-573003"]},"world-120":{"ign":[5.5,"/games/demikids-dark-version/gba-573004"]},"eu-013":{"ign":[5.5,"/games/the-adventures-of-jimmy-neutron-boy-genius-jet-fusion-880262/gba-573020"]},"eu-519":{"ign":[4.0,"/games/oddworld-munchs-oddysee/gba-483469"]},"eu-274":{"ign":[9.0,"/games/final-fantasy-tactics-advance/gba-480116"]},"eu-774":{"ign":[9.5,"/games/tony-hawks-underground/gba-606385"]},"eu-463":{"ign":[8.0,"/games/mega-man-zero-2/gba-546794"]},"eu-777":{"ign":[8.0,"/games/boss-rally/gba-566825"]},"eu-148":{"ign":[6.0,"/games/crouching-tiger-hidden-dragon/gba-499615"]},"eu-735":{"ign":[5.0,"/games/tak-and-the-power-of-juju/gba-566941"]},"eu-322":{"ign":[6.0,"/games/harry-potter-quidditch-world-cup/gba-552459"]},"eu-170":{"ign":[7.0,"/games/digimon-battlespirit-2/gba-566939"]},"eu-263":{"ign":[8.5,"/games/fifa-2004/gba-569979"]},"world-041":{"ign":[5.5,"/games/batman-rise-of-sin-tzu/gba-552390"]},"eu-578":{"ign":[7.0,"/games/prince-of-persia-the-sands-of-time-game/gba-535905"]},"world-029":{"ign":[6.0,"/games/backyard-hockey-805573/gba-572342"]},"eu-750":{"ign":[8.0,"/games/tiger-woods-pga-tour-2004/gba-573033"]},"eu-278":{"ign":[9.5,"/games/fire-emblem/gba-499430"]},"world-141":{"ign":[7.0,"/games/double-dragon-advance/gba-566938"]},"eu-140":{"ign":[7.8,"/games/crash-bandicoot-action-pack/gba-572346"]},"eu-805":{"ign":[7.0,"/games/wakeboarding-unleashed-featuring-shaun-murray/gba-481921"]},"eu-417":{"ign":[8.0,"/games/the-lord-of-the-rings-the-return-of-the-king/gba-552312"]},"eu-425":{"ign":[9.0,"/games/mario-luigi-superstar-saga/gba-550433"]},"eu-658":{"ign":[8.0,"/games/the-sims-bustin-out/gba-566910"]},"eu-219":{"ign":[4.0,"/games/the-cat-in-the-hat/gba-572345"]},"eu-695":{"ign":[4.5,"/games/ssx-3/gba-573031"]},"eu-328":{"ign":[8.9,"/games/harvest-moon-friends-of-mineral-town/gba-489696"]},"world-089":{"ign":[3.0,"/games/cartoon-network-speedway/gba-535904"]},"world-304":{"ign":[4.0,"/games/justice-league-chronicles/gba-566642"]},"eu-445":{"ign":[8.8,"/games/medal-of-honor-infiltrator/gba-569589"]},"eu-520":{"ign":[6.5,"/games/onimusha-tactics/gba-496306"]},"world-094":{"ign":[6.0,"/games/cima-the-enemy/gba-567003"]},"eu-002":{"ign":[8.0,"/games/james-bond-007-everything-or-nothing/gba-566621"]},"world-235":{"ign":[8.0,"/games/gem-smashers/gba-568467"]},"eu-414":{"ign":[4.5,"/games/looney-tunes-back-in-action/gba-498557"]},"eu-734":{"ign":[7.0,"/games/sword-of-mana/gba-487812"]},"eu-439":{"ign":[9.0,"/games/max-payne/gba-613396"]},"eu-655":{"ign":[6.5,"/games/simcity-2000/gba-569072"]},"eu-225":{"ign":[4.0,"/games/dragon-ball-z-taiketsu/gba-566985"]},"world-001":{"ign":[8.5,"/games/activision-anthology/gba-573373"]},"world-436":{"ign":[2.0,"/games/mucha-lucha-mascaritas-of-the-lost-code/gba-573025"]},"eu-702":{"ign":[4.0,"/games/star-wars-flight-of-the-falcon/gba-569152"]},"eu-849":{"ign":[5.0,"/games/yu-gi-oh-double-pack/gba-566934"]},"world-478":{"ign":[3.5,"/games/ozzy-drix/gba-566978"]},"eu-670":{"ign":[8.0,"/games/sonic-battle/gba-552368"]},"eu-507":{"ign":[7.9,"/games/need-for-speed-underground/gba-552532"]},"eu-049":{"ign":[8.0,"/games/baldurs-gate-dark-alliance/gba-490722"]},"world-639":{"ign":[6.0,"/games/ultimate-winter-games/gba-566647"]},"eu-381":{"ign":[8.0,"/games/the-king-of-fighters-ex2-howling-blood/gba-490845"]},"eu-548":{"ign":[7.0,"/games/pitfall-the-lost-expedition/gba-498922"]},"eu-851":{"ign":[7.5,"/games/yu-gi-oh-world-championship-tournament-2004/gba-620297"]},"eu-469":{"ign":[9.0,"/games/metroid-zero-mission/gba-566746"]},"eu-451":{"ign":[4.0,"/games/mega-man-battle-chip-challenge/gba-572982"]},"eu-476":{"ign":[3.5,"/games/mission-impossible-operation-surma/gba-572996"]},"eu-710":{"ign":[3.5,"/games/street-jam-basketball/gba-493761"]},"eu-584":{"ign":[4.5,"/games/r-type-iii-the-third-lightning/gba-481996"]},"eu-766":{"ign":[7.0,"/games/splinter-cell-pandora-tomorrow/gba-654816"]},"eu-431":{"ign":[8.5,"/games/donkey-kong-plus/gba-566895"]},"eu-509":{"ign":[6.0,"/games/need-for-speed-porsche-unleashed/gba-498068"]},"eu-745":{"ign":[6.5,"/games/terminator-3-rise-of-the-machines/gba-486639"]},"eu-650":{"ign":[7.9,"/games/gba-video-shrek-2/gba-566201"]},"eu-804":{"ign":[8.0,"/games/wade-hixtons-counter-punch/gba-479231"]},"eu-842":{"ign":[3.0,"/games/yu-yu-hakusho-spirit-detective/gba-573035"]},"world-605":{"ign":[4.0,"/games/ten-pin-alley-2/gba-679835"]},"eu-635":{"ign":[5.0,"/games/serious-sam-advance/gba-664729"]},"eu-644":{"ign":[7.5,"/games/shining-soul-ii/gba-498624"]},"eu-694":{"ign":[7.0,"/games/spyro-orange-the-cortex-conspiracy/gba-661511"]},"eu-139":{"ign":[7.0,"/games/crash-bandicoot-purple-riptos-rampage/gba-661512"]},"eu-791":{"ign":[9.5,"/games/ultimate-card-games/gba-566645"]},"eu-669":{"ign":[9.0,"/games/sonic-advance-3/gba-595663"]},"eu-799":{"ign":[2.5,"/games/van-helsing/gba-672281"]},"world-510":{"ign":[7.8,"/games/river-city-ransom-ex/gba-566937"]},"eu-616":{"ign":[8.0,"/games/sabre-wulf/gba-16485"]},"world-403":{"ign":[3.0,"/games/mighty-beanz-pocket-puzzles/gba-680414"]},"eu-326":{"ign":[6.5,"/games/harry-potter-and-the-prisoner-of-azkaban/gba-621310"]},"world-074":{"ign":[6.0,"/games/bookworm-805852/gba-646553"]},"eu-642":{"ign":[7.8,"/games/shining-force-resurrection-of-the-dark-dragon/gba-592201"]},"eu-426":{"ign":[9.5,"/games/mario-golf-advance-tour/gba-550432"]},"eu-678":{"ign":[6.5,"/games/spider-man-2/gba-680980"]},"world-373":{"ign":[8.0,"/games/madden-nfl-2005/gba-680979"]},"eu-039":{"ign":[8.8,"/games/astro-boy-omega-factor/gba-572898"]},"eu-848":{"ign":[5.5,"/games/yu-gi-oh-reshef-of-destruction/gba-568736"]},"eu-151":{"ign":[7.0,"/games/ct-special-forces-2-back-in-the-trenches/gba-498667"]},"eu-748":{"ign":[5.0,"/games/thunderbirds/gba-694056"]},"world-663":{"ign":[2.5,"/games/xs-moto/gba-657579"]},"eu-224":{"ign":[7.5,"/games/dragon-ball-z-supersonic-warriors/gba-667042"]},"eu-315":{"ign":[8.0,"/games/hamtaro-ham-ham-games/gba-678920"]},"eu-034":{"ign":[3.5,"/games/around-the-world-in-80-days/gba-686345"]},"world-615":{"ign":[2.0,"/games/thunder-alley/gba-688896"]},"eu-233":{"ign":[8.0,"/games/duel-masters-sempai-legends/gba-623603"]},"eu-660":{"ign":[3.0,"/games/sitting-ducks/gba-567552"]},"eu-109":{"ign":[6.5,"/games/catwoman/gba-658008"]},"eu-457":{"ign":[6.5,"/games/mega-man-battle-network-4-red-sun/gba-572998"]},"eu-456":{"ign":[6.5,"/games/mega-man-battle-network-4-blue-moon/gba-628781"]},"eu-556":{"ign":[9.0,"/games/pokemon-leafgreen-version/gba-605908"]},"eu-555":{"ign":[9.0,"/games/pokemon-firered-version/gba-605909"]},"eu-008":{"ign":[6.0,"/games/advance-guardian-heroes/gba-676680"]},"world-418":{"ign":[5.5,"/games/mobile-suit-gundam-seed-battle-assault/gba-628658"]},"eu-171":{"ign":[7.0,"/games/digimon-racing/gba-566940"]},"eu-429":{"ign":[5.0,"/games/mario-pinball-land/gba-674009"]},"eu-378":{"ign":[7.5,"/games/killswitch/gba-683921"]},"eu-703":{"ign":[6.5,"/games/star-wars-trilogy-apprentice-of-the-force/gba-692545"]},"world-146":{"ign":[6.5,"/games/dragon-ball-z-buus-fury/gba-680571"]},"eu-258":{"ign":[8.0,"/games/f-zero-gp-legend/gba-608773"]},"eu-384":{"ign":[8.0,"/games/kirby-the-amazing-mirror/gba-620779"]},"eu-515":{"ign":[5.0,"/games/nicktoons-freeze-frame-frenzy/gba-674972"]},"eu-736":{"ign":[5.5,"/games/tak-2-the-staff-of-dreams/gba-678794"]},"eu-418":{"ign":[6.0,"/games/the-lord-of-the-rings-the-third-age/gba-679793"]},"eu-211":{"ign":[8.0,"/games/donkey-kong-country-2/gba-621154"]},"eu-797":{"ign":[8.0,"/games/the-urbz-sims-in-the-city/gba-677548"]},"eu-845":{"ign":[3.5,"/games/yu-gi-oh-destiny-board-traveler/gba-680573"]},"eu-307":{"ign":[8.5,"/games/grand-theft-auto/gba-621241"]},"eu-832":{"ign":[6.0,"/games/wwe-survivor-series/gba-681691"]},"eu-775":{"ign":[6.5,"/games/tony-hawks-underground-2/gba-693697"]},"eu-077":{"ign":[8.0,"/games/boktai-2-solar-boy-django/gba-659281"]},"eu-785":{"ign":[7.8,"/games/tron-20-killer-app/gba-682215"]},"eu-464":{"ign":[8.0,"/games/mega-man-zero-3/gba-656056"]},"eu-270":{"ign":[8.5,"/games/final-fantasy-i-and-ii-dawn-of-souls/gba-479100"]},"eu-232":{"ign":[7.5,"/games/duel-masters-kaijudo-showdown/gba-698245"]},"eu-382":{"ign":[8.0,"/games/kingdom-hearts-re-chain-of-memories/gba-606154"]},"eu-361":{"ign":[8.0,"/games/its-mr-pants/gba-572937"]},"eu-467":{"ign":[8.4,"/games/metal-slug-advance/gba-487645"]},"eu-508":{"ign":[8.0,"/games/action-replay-ultimate-codes-need-for-speed-underground-2/gba-679036"]},"eu-400":{"ign":[9.0,"/games/the-legend-of-zelda-the-minish-cap/gba-499614"]},"eu-052":{"ign":[8.0,"/games/banjo-pilot/gba-16482"]},"eu-844":{"ign":[7.5,"/games/yu-gi-oh-7-trials-to-glory-world-championship-tournament-2005/gba-724305"]},"eu-339":{"ign":[5.5,"/games/hot-wheels-stunt-track-challenge/gba-683994"]},"eu-586":{"ign":[8.9,"/games/racing-gears-advance/gba-680598"]},"eu-004":{"ign":[7.5,"/games/a-sound-of-thunder/gba-482127"]},"world-330":{"ign":[8.0,"/games/klonoa-2-dream-champ-tournament/gba-481993"]},"eu-005":{"ign":[4.5,"/games/ace-combat-advance/gba-714347"]},"eu-607":{"ign":[4.5,"/games/robots/gba-690393"]},"world-504":{"ign":[3.5,"/games/rave-master-special-attack-force/gba-680652"]},"world-060":{"ign":[3.5,"/games/blades-of-thunder/gba-731627"]},"eu-428":{"ign":[6.0,"/games/mario-party-advance/gba-674004"]},"eu-343":{"ign":[6.5,"/games/hugo-the-evil-mirror/gba-492566"]},"eu-493":{"ign":[6.0,"/games/mr-driller-2/gba-15912"]},"eu-406":{"ign":[8.0,"/games/lego-star-wars-1/gba-694424"]},"eu-592":{"ign":[6.5,"/games/rayman-hoodlums-revenge/gba-728843"]},"eu-554":{"ign":[8.0,"/games/pokemon-emerald-version/gba-692344"]},"eu-840":{"ign":[5.0,"/games/yoshi-topsy-turvy/gba-704095"]},"eu-279":{"ign":[8.5,"/games/fire-emblem-the-sacred-stones/gba-666790"]},"eu-421":{"ign":[7.0,"/games/madagascar/gba-723101"]},"world-655":{"ign":[9.5,"/games/wario-ware-twisted/gba-695223"]},"eu-701":{"ign":[7.0,"/games/star-wars-episode-iii-revenge-of-the-sith-the-game/gba-711529"]},"eu-458":{"ign":[6.5,"/games/mega-man-battle-network-5-team-protoman/gba-703635"]},"eu-459":{"ign":[6.5,"/games/mega-man-battle-network-5-team-colonel/gba-728349"]},"eu-060":{"ign":[7.0,"/games/batman-begins/gba-710797"]},"world-511":{"ign":[7.0,"/games/riviera/gba-690012"]},"eu-260":{"ign":[5.0,"/games/fantastic-4/gba-744007"]},"world-272":{"ign":[8.5,"/games/harvest-moon-more-friends-of-mineral-town/gba-620295"]},"world-374":{"ign":[7.8,"/games/madden-nfl-2006/gba-764851"]},"eu-637":{"ign":[8.0,"/games/shaman-king-master-of-spirits-2/gba-621369"]},"eu-530":{"ign":[4.0,"/games/paperboy/gba-746808"]},"eu-653":{"ign":[6.0,"/games/sigma-star-saga/gba-725353"]},"eu-502":{"ign":[6.0,"/games/namco-museum-50th-anniversary/gba-744427"]},"eu-237":{"ign":[4.0,"/games/dynasty-warriors-advance/gba-721615"]},"eu-204":{"ign":[7.8,"/games/dk-king-of-swing/gba-682880"]},"eu-596":{"ign":[7.7,"/games/rebelstar-tactical-command/gba-738202"]},"eu-298":{"ign":[4.0,"/games/gauntlet-rampart-bundle/gba-746806"]},"eu-385":{"ign":[4.5,"/games/klax/gba-746807"]},"eu-752":{"ign":[6.5,"/games/tim-burtons-the-nightmare-before-christmas-the-pumpkin-king/gba-682233"]},"eu-465":{"ign":[7.5,"/games/mega-man-zero-4/gba-720398"]},"eu-826":{"ign":[7.0,"/games/world-poker-tour/gba-748401"]},"eu-314":{"ign":[9.0,"/games/gunstar-super-heroes/gba-736628"]},"eu-212":{"ign":[7.5,"/games/donkey-kong-country-3/gba-714533"]},"eu-324":{"ign":[7.4,"/games/harry-potter-and-the-goblet-of-fire/gba-726161"]},"world-636":{"ign":[5.5,"/games/ultimate-arcade-games/gba-746978"]},"world-603":{"ign":[5.5,"/games/teen-titans/gba-743395"]},"eu-217":{"ign":[7.8,"/games/dr-mario/gba-763012"]},"world-325":{"ign":[3.0,"/games/kids-cards/gba-771084"]},"eu-117":{"ign":[7.4,"/games/the-chronicles-of-narnia-the-lion-the-witch-and-the-wardrobe/gba-684001"]},"world-050":{"ign":[3.5,"/games/the-bible-game/gba-746737"]},"eu-271":{"ign":[8.6,"/games/final-fantasy-iv/gba-771903"]},"world-028":{"ign":[5.5,"/games/backyard-football-2006/gba-778572"]},"eu-430":{"ign":[9.0,"/games/mario-tennis-power-tour/gba-674017"]},"world-155":{"ign":[8.0,"/games/drill-dozer/gba-748551"]},"eu-154":{"ign":[7.5,"/games/danny-phantom-the-ultimate-enemy-163381/gba-727080"]},"eu-779":{"ign":[6.0,"/games/top-spin-2-810552/gba-748403"]},"world-448":{"ign":[6.5,"/games/naruto-ninja-council/gba-497565"]},"eu-220":{"ign":[6.5,"/games/dr-sudoku/gba-777112"]},"eu-345":{"ign":[5.0,"/games/ice-age-2-arctic-slide/gba-790396"]},"eu-103":{"ign":[3.0,"/games/cars/gba-481683"]},"eu-729":{"ign":[6.5,"/games/super-robot-taisen-original-generation/gba-568109"]},"eu-837":{"ign":[5.0,"/games/x-men-the-official-game/gba-802718"]},"world-578":{"ign":[8.0,"/games/summon-night-swordcraft-story/gba-568673"]},"eu-221":{"ign":[7.5,"/games/dragon-ball-advanced-adventure/gba-707190"]},"world-622":{"ign":[6.5,"/games/the-tower-sp/gba-712239"]},"eu-461":{"ign":[5.5,"/games/mega-man-battle-network-6-cybeast-gregar/gba-765560"]},"eu-460":{"ign":[5.5,"/games/mega-man-battle-network-6-cybeast-falzar/gba-765561"]},"eu-711":{"ign":[5.5,"/games/street-racing-syndicate/gba-746799"]},"eu-030":{"ign":[4.5,"/games/the-ant-bully/gba-763830"]},"eu-068":{"ign":[5.0,"/games/big-mutha-truckers/gba-746794"]},"eu-059":{"ign":[6.0,"/games/barnyard/gba-727072"]},"world-042":{"ign":[6.0,"/games/battle-b-daman/gba-691551"]},"eu-480":{"ign":[7.0,"/games/monster-house/gba-786525"]},"eu-557":{"ign":[6.5,"/games/pokemon-mystery-dungeon-red-rescue-team/gba-764906"]},"eu-547":{"ign":[7.0,"/games/pirates-of-the-caribbean-dead-mans-chest/gba-811728"]},"eu-407":{"ign":[7.8,"/games/lego-star-wars-ii-the-original-trilogy/gba-804452"]},"eu-521":{"ign":[7.5,"/games/open-season-the-game/gba-822779"]},"world-449":{"ign":[5.0,"/games/naruto-ninja-council-2/gba-678907"]},"eu-683":{"ign":[7.0,"/games/spongebob-squarepants-creature-from-the-krusty-krab/gba-824658"]},"world-230":{"ign":[4.0,"/games/games-explosion/gba-854557"]},"eu-368":{"ign":[8.0,"/games/juka-and-the-monophonic-menace/gba-682336"]},"eu-373":{"ign":[8.0,"/games/justice-league-heroes/gba-833511"]},"eu-630":{"ign":[8.0,"/games/scurge-hive/gba-682333"]},"eu-432":{"ign":[2.0,"/games/marvel-ultimate-alliance/gba-826802"]},"eu-770":{"ign":[6.0,"/games/tony-hawks-downhill-jam/gba-826803"]},"world-375":{"ign":[7.5,"/games/madden-nfl-2007/gba-811798"]},"eu-282":{"ign":[5.0,"/games/flushed-away/gba-802343"]},"eu-505":{"ign":[7.0,"/games/need-for-speed-carbon/gba-837020"]},"eu-044":{"ign":[6.0,"/games/avatar-the-last-airbender/gba-824670"]},"eu-321":{"ign":[2.5,"/games/harlem-globetrotters-world-tour/gba-826010"]},"world-526":{"ign":[4.0,"/games/the-santa-clause-3-the-escape-clause/gba-853586"]},"eu-761":{"ign":[4.5,"/games/tom-and-jerry-tales/gba-826812"]},"eu-793":{"ign":[7.5,"/games/uno-skip-bo/gba-826013"]},"eu-099":{"ign":[4.0,"/games/camp-lazlo-leaky-lake-games/gba-826199"]},"eu-794":{"ign":[7.0,"/games/uno-52/gba-826016"]},"world-579":{"ign":[8.5,"/games/summon-night-swordcraft-story-2/gba-694441"]},"eu-286":{"ign":[5.5,"/games/fosters-home-for-imaginary-friends/gba-826193"]},"eu-675":{"ign":[4.5,"/games/spider-man-battle-for-new-york/gba-844068"]},"eu-245":{"ign":[7.5,"/games/eragon/gba-823200"]},"world-249":{"ign":[5.0,"/games/the-grim-adventures-of-billy-mandy/gba-814768"]},"eu-659":{"ign":[6.5,"/games/the-sims-2-pets/gba-837836"]},"eu-113":{"ign":[6.0,"/games/charlottes-web/gba-826359"]},"eu-579":{"ign":[4.5,"/games/princess-natasha-studentsecret-agentprincess/gba-826018"]},"eu-525":{"ign":[6.5,"/games/over-the-hedge-hammy-goes-nuts/gba-849349"]},"eu-647":{"ign":[5.0,"/games/shrek-smash-n-crash-racing/gba-855539"]},"eu-272":{"ign":[8.5,"/games/final-fantasy-v/gba-774642"]},"eu-424":{"ign":[4.5,"/games/march-of-the-penguins/gba-854739"]},"eu-070":{"ign":[8.0,"/games/bionicle-heroes/gba-826365"]},"eu-608":{"ign":[1.5,"/games/rock-em-sock-em-robots-826003/gba-826002"]},"eu-767":{"ign":[5.5,"/games/tomb-raider-legend/gba-825988"]},"eu-273":{"ign":[9.0,"/games/final-fantasy-vi/gba-774643"]},"eu-781":{"ign":[4.0,"/games/totally-spies-2-undercover/gba-843318"]},"eu-397":{"ign":[4.5,"/games/the-legend-of-spyro-a-new-beginning/gba-801387"]},"world-176":{"ign":[3.5,"/games/f-24-stealth-fighter-854485/gba-854485"]},"world-392":{"ign":[6.5,"/games/mazes-of-fate/gba-848533"]},"eu-318":{"ign":[4.0,"/games/happy-feet/gba-738178"]},"eu-758":{"ign":[8.5,"/games/tmnt/gba-794099"]},"eu-589":{"ign":[7.0,"/games/disneypixar-pc-collection-3-games-in-1-882535/gba-882539"]},"world-659":{"famitsu":[29,"https://www.nintendoworldreport.com/news/6815/famitsu-gba-reviews","Famitsu · Weekly (Japon)"]},"world-324":{"famitsu":[26,"https://www.nintendoworldreport.com/news/6815/famitsu-gba-reviews","Famitsu · Weekly (Japon)"]},"world-505":{"famitsu":[24,"https://www.nintendoworldreport.com/news/6815/famitsu-gba-reviews","Famitsu · Weekly (Japon)"]},"world-208":{"famitsu":[36,"https://www.nintendoworldreport.com/news/7152/confirmed-boatload-of-japanese-magazine-scores","Famitsu · Weekly (Japon)"]},"world-377":{"famitsu":[30,"https://www.nintendoworldreport.com/news/7152/confirmed-boatload-of-japanese-magazine-scores","Famitsu · Weekly (Japon)"]},"world-565":{"famitsu":[28,"https://www.nintendoworldreport.com/news/6916/newest-famitsu-scores-mk-ii","Famitsu Cube + Advance (Japon)"]},"world-670":{"famitsu":[26,"https://www.nintendoworldreport.com/news/6916/newest-famitsu-scores-mk-ii","Famitsu Cube + Advance (Japon)"]},"eu-313":{"famitsu":[31,"https://www.nintendoworldreport.com/news/6916/newest-famitsu-scores-mk-ii","Famitsu Cube + Advance (Japon)"]},"world-618":{"famitsu":[33,"https://www.nintendoworldreport.com/news/6916/newest-famitsu-scores-mk-ii","Famitsu Cube + Advance (Japon)"]},"world-015":{"famitsu":[25,"https://www.nintendoworldreport.com/news/6916/newest-famitsu-scores-mk-ii","Famitsu Cube + Advance (Japon)"]},"eu-248":{"famitsu":[24,"https://www.nintendoworldreport.com/news/6916/newest-famitsu-scores-mk-ii","Famitsu Cube + Advance (Japon)"]},"world-443":{"famitsu":[24,"https://www.nintendoworldreport.com/news/7139/gba-famitsu-scores","Famitsu · Weekly (Japon)"]},"world-014":{"famitsu":[28,"https://www.nintendoworldreport.com/news/7139/gba-famitsu-scores","Famitsu · Weekly (Japon)"]},"world-250":{"famitsu":[23,"https://www.nintendoworldreport.com/news/7139/gba-famitsu-scores","Famitsu · Weekly (Japon)"]},"world-493":{"famitsu":[34,"https://www.nintendoworldreport.com/news/7139/gba-famitsu-scores","Famitsu · Weekly (Japon)"]},"world-442":{"famitsu":[24,"https://www.nintendoworldreport.com/news/6654/famitsu-673-stats","Famitsu · Weekly (Japon)"]},"eu-536":{"famitsu":[26,"https://www.nintendoworldreport.com/news/6654/famitsu-673-stats","Famitsu · Weekly (Japon)"]},"world-432":{"famitsu":[35,"https://www.inside-games.jp/article/2003/06/11/10744.html","Famitsu · relevé Inside Games (Japon)"]},"world-400":{"famitsu":[27,"https://www.inside-games.jp/article/2003/06/11/10744.html","Famitsu · relevé Inside Games (Japon)"]},"world-596":{"famitsu":[32,"https://w.atwiki.jp/talesofdic/pages/2352.html","Famitsu · archive japonaise des tests Tales of"]},"world-597":{"famitsu":[30,"https://w.atwiki.jp/talesofdic/pages/2352.html","Famitsu · archive japonaise des tests Tales of"]},"world-598":{"famitsu":[29,"https://w.atwiki.jp/talesofdic/pages/2352.html","Famitsu · archive japonaise des tests Tales of"]},"eu-738":{"famitsu":[28,"https://w.atwiki.jp/talesofdic/pages/2352.html","Famitsu · archive japonaise des tests Tales of"]},"world-254":{"famitsu":[35,"https://w.atwiki.jp/gyakusai/pages/103.html","Famitsu · archive japonaise Ace Attorney"]},"world-255":{"famitsu":[35,"https://w.atwiki.jp/gyakusai/pages/103.html","Famitsu · archive japonaise Ace Attorney"]},"world-253":{"famitsu":[32,"https://retoge-mag.websa.jp/archives/4864","Famitsu · archive de la presse rétro japonaise"]}};
const GBA_IGN_ARCHIVE="https://github.com/TheSarang/IGN-20-years-of-Games-Analysis/blob/master/ign.csv";
const GBA_ASIA_SCORES = {"eu-469":{"bangumi":[8.3,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 214 votes · relevé du 17/12/2026"],"chirimen":[86,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-462":{"bangumi":[7.9,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 244 votes · relevé du 17/12/2026"],"chirimen":[63,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-585":{"bangumi":[8.4,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 274 votes · relevé du 17/12/2026"],"chirimen":[88,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-644":{"bangumi":[7.9,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 195 votes · relevé du 17/12/2026"],"chirimen":[69,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-508":{"bangumi":[8.3,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 258 votes · relevé du 17/12/2026"],"chirimen":[86,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-382":{"bangumi":[7.8,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 212 votes · relevé du 17/12/2026"]},"eu-009":{"bangumi":[7.8,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 176 votes · relevé du 17/12/2026"]},"eu-807":{"bangumi":[7.9,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 135 votes · relevé du 17/12/2026"],"chirimen":[93,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-224":{"bangumi":[7.4,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 137 votes · relevé du 17/12/2026"]},"world-579":{"bangumi":[7.6,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 147 votes · relevé du 17/12/2026"]},"eu-425":{"bangumi":[7.9,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 128 votes · relevé du 17/12/2026"],"chirimen":[86,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-729":{"bangumi":[7.8,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 217 votes · relevé du 17/12/2026"],"chirimen":[82,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-465":{"bangumi":[7.9,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 153 votes · relevé du 17/12/2026"]},"eu-464":{"bangumi":[8.2,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 176 votes · relevé du 17/12/2026"]},"eu-399":{"bangumi":[8.1,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 158 votes · relevé du 17/12/2026"],"chirimen":[80,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-588":{"bangumi":[7.6,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 175 votes · relevé du 17/12/2026"]},"world-596":{"bangumi":[7.8,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 119 votes · relevé du 17/12/2026"]},"world-447":{"bangumi":[6.3,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 87 votes · relevé du 17/12/2026"]},"world-578":{"bangumi":[7.4,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 110 votes · relevé du 17/12/2026"]},"world-589":{"bangumi":[7.1,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 123 votes · relevé du 17/12/2026"]},"world-580":{"bangumi":[7.7,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 118 votes · relevé du 17/12/2026"]},"eu-427":{"bangumi":[7.1,"https://bgm.tv/game/tag/GBA?page=2&sort=collects","Bangumi · avis de joueurs (Chine) · 81 votes · relevé du 17/12/2026"],"chirimen":[83,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-643":{"bangumi":[7,"https://bgm.tv/game/tag/GBA?page=3&sort=collects","Bangumi · avis de joueurs (Chine) · 91 votes · relevé du 17/12/2026"],"chirimen":[57,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-272":{"bangumi":[8.1,"https://bgm.tv/game/tag/GBA?page=3&sort=collects","Bangumi · avis de joueurs (Chine) · 107 votes · relevé du 17/12/2026"]},"eu-463":{"bangumi":[7.7,"https://bgm.tv/game/tag/GBA?page=3&sort=collects","Bangumi · avis de joueurs (Chine) · 132 votes · relevé du 17/12/2026"]},"world-449":{"bangumi":[6.7,"https://bgm.tv/game/tag/GBA?page=3&sort=collects","Bangumi · avis de joueurs (Chine) · 79 votes · relevé du 17/12/2026"]},"eu-010":{"bangumi":[8.1,"https://bgm.tv/game/tag/GBA?page=3&sort=collects","Bangumi · avis de joueurs (Chine) · 115 votes · relevé du 17/12/2026"]},"world-587":{"bangumi":[7.3,"https://bgm.tv/game/tag/GBA?page=3&sort=collects","Bangumi · avis de joueurs (Chine) · 105 votes · relevé du 17/12/2026"]},"world-586":{"bangumi":[7.5,"https://bgm.tv/game/tag/GBA?page=3&sort=collects","Bangumi · avis de joueurs (Chine) · 93 votes · relevé du 17/12/2026"]},"eu-557":{"bangumi":[7.5,"https://bgm.tv/game/tag/GBA?page=3&sort=collects","Bangumi · avis de joueurs (Chine) · 92 votes · relevé du 17/12/2026"]},"world-092":{"bangumi":[6.4,"https://bgm.tv/game/tag/GBA?page=3&sort=collects","Bangumi · avis de joueurs (Chine) · 68 votes · relevé du 17/12/2026"]},"eu-734":{"bangumi":[7.5,"https://bgm.tv/game/tag/GBA?page=3&sort=collects","Bangumi · avis de joueurs (Chine) · 57 votes · relevé du 17/12/2026"]},"eu-520":{"bangumi":[7,"https://bgm.tv/game/tag/GBA?page=3&sort=collects","Bangumi · avis de joueurs (Chine) · 40 votes · relevé du 17/12/2026"]},"world-365":{"bangumi":[6.4,"https://bgm.tv/game/tag/GBA?page=3&sort=collects","Bangumi · avis de joueurs (Chine) · 38 votes · relevé du 17/12/2026"]},"world-395":{"bangumi":[6.8,"https://bgm.tv/game/tag/GBA?page=3&sort=collects","Bangumi · avis de joueurs (Chine) · 60 votes · relevé du 17/12/2026"]},"world-597":{"bangumi":[7.1,"https://bgm.tv/game/tag/GBA?page=3&sort=collects","Bangumi · avis de joueurs (Chine) · 58 votes · relevé du 17/12/2026"]},"world-519":{"bangumi":[6.2,"https://bgm.tv/game/tag/GBA?page=3&sort=collects","Bangumi · avis de joueurs (Chine) · 32 votes · relevé du 17/12/2026"]},"world-561":{"bangumi":[5.4,"https://bgm.tv/game/tag/GBA?page=4&sort=collects","Bangumi · avis de joueurs (Chine) · 36 votes · relevé du 17/12/2026"]},"world-599":{"bangumi":[6.3,"https://bgm.tv/game/tag/GBA?page=4&sort=collects","Bangumi · avis de joueurs (Chine) · 38 votes · relevé du 17/12/2026"]},"eu-806":{"bangumi":[8,"https://bgm.tv/game/tag/GBA?page=4&sort=collects","Bangumi · avis de joueurs (Chine) · 53 votes · relevé du 17/12/2026"],"chirimen":[85,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-467":{"bangumi":[6.9,"https://bgm.tv/game/tag/GBA?page=4&sort=collects","Bangumi · avis de joueurs (Chine) · 41 votes · relevé du 17/12/2026"],"chirimen":[52,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-396":{"bangumi":[6.7,"https://bgm.tv/game/tag/GBA?page=4&sort=collects","Bangumi · avis de joueurs (Chine) · 28 votes · relevé du 17/12/2026"]},"eu-381":{"bangumi":[6.7,"https://bgm.tv/game/tag/GBA?page=4&sort=collects","Bangumi · avis de joueurs (Chine) · 37 votes · relevé du 17/12/2026"]},"eu-039":{"bangumi":[7,"https://bgm.tv/game/tag/GBA?page=4&sort=collects","Bangumi · avis de joueurs (Chine) · 33 votes · relevé du 17/12/2026"],"chirimen":[81,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-314":{"bangumi":[7.3,"https://bgm.tv/game/tag/GBA?page=4&sort=collects","Bangumi · avis de joueurs (Chine) · 36 votes · relevé du 17/12/2026"]},"eu-850":{"bangumi":[7.4,"https://bgm.tv/game/tag/GBA?page=4&sort=collects","Bangumi · avis de joueurs (Chine) · 27 votes · relevé du 17/12/2026"]},"eu-380":{"bangumi":[6.1,"https://bgm.tv/game/tag/GBA?page=5&sort=collects","Bangumi · avis de joueurs (Chine) · 20 votes · relevé du 17/12/2026"]},"world-388":{"bangumi":[8,"https://bgm.tv/game/tag/GBA?page=5&sort=collects","Bangumi · avis de joueurs (Chine) · 20 votes · relevé du 17/12/2026"]},"eu-222":{"bangumi":[6.7,"https://bgm.tv/game/tag/GBA?page=5&sort=collects","Bangumi · avis de joueurs (Chine) · 25 votes · relevé du 17/12/2026"]},"eu-461":{"bangumi":[8.2,"https://bgm.tv/game/tag/GBA?page=5&sort=collects","Bangumi · avis de joueurs (Chine) · 17 votes · relevé du 17/12/2026"]},"eu-386":{"bangumi":[7.1,"https://bgm.tv/game/tag/GBA?page=5&sort=collects","Bangumi · avis de joueurs (Chine) · 19 votes · relevé du 17/12/2026"]},"eu-848":{"bangumi":[5.6,"https://bgm.tv/game/tag/GBA?page=5&sort=collects","Bangumi · avis de joueurs (Chine) · 17 votes · relevé du 17/12/2026"]},"eu-669":{"bangumi":[7.1,"https://bgm.tv/game/tag/GBA?page=5&sort=collects","Bangumi · avis de joueurs (Chine) · 22 votes · relevé du 17/12/2026"]},"world-417":{"bangumi":[6.3,"https://bgm.tv/game/tag/GBA?page=5&sort=collects","Bangumi · avis de joueurs (Chine) · 20 votes · relevé du 17/12/2026"]},"eu-431":{"bangumi":[7.3,"https://bgm.tv/game/tag/GBA?page=5&sort=collects","Bangumi · avis de joueurs (Chine) · 21 votes · relevé du 17/12/2026"],"chirimen":[57,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-307":{"bangumi":[5.6,"https://bgm.tv/game/tag/GBA?page=5&sort=collects","Bangumi · avis de joueurs (Chine) · 23 votes · relevé du 17/12/2026"]},"world-233":{"bangumi":[5.6,"https://bgm.tv/game/tag/GBA?page=5&sort=collects","Bangumi · avis de joueurs (Chine) · 14 votes · relevé du 17/12/2026"]},"world-323":{"bangumi":[6.8,"https://bgm.tv/game/tag/GBA?page=6&sort=collects","Bangumi · avis de joueurs (Chine) · 22 votes · relevé du 17/12/2026"]},"eu-453":{"bangumi":[7.3,"https://bgm.tv/game/tag/GBA?page=6&sort=collects","Bangumi · avis de joueurs (Chine) · 27 votes · relevé du 17/12/2026"]},"eu-642":{"bangumi":[7.8,"https://bgm.tv/game/tag/GBA?page=6&sort=collects","Bangumi · avis de joueurs (Chine) · 10 votes · relevé du 17/12/2026"]},"world-448":{"bangumi":[5.5,"https://bgm.tv/game/tag/GBA?page=6&sort=collects","Bangumi · avis de joueurs (Chine) · 12 votes · relevé du 17/12/2026"]},"world-472":{"bangumi":[8,"https://bgm.tv/game/tag/GBA?page=6&sort=collects","Bangumi · avis de joueurs (Chine) · 18 votes · relevé du 17/12/2026"]},"world-584":{"bangumi":[6.9,"https://bgm.tv/game/tag/GBA?page=6&sort=collects","Bangumi · avis de joueurs (Chine) · 10 votes · relevé du 17/12/2026"]},"world-059":{"bangumi":[6.9,"https://bgm.tv/game/tag/GBA?page=6&sort=collects","Bangumi · avis de joueurs (Chine) · 11 votes · relevé du 17/12/2026"]},"eu-847":{"bangumi":[7.1,"https://bgm.tv/game/tag/GBA?page=6&sort=collects","Bangumi · avis de joueurs (Chine) · 12 votes · relevé du 17/12/2026"]},"world-146":{"bangumi":[7.4,"https://bgm.tv/game/tag/GBA?page=6&sort=collects","Bangumi · avis de joueurs (Chine) · 16 votes · relevé du 17/12/2026"]},"eu-430":{"bangumi":[7.3,"https://bgm.tv/game/tag/GBA?page=7&sort=collects","Bangumi · avis de joueurs (Chine) · 12 votes · relevé du 17/12/2026"],"chirimen":[63,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-668":{"bangumi":[6.9,"https://bgm.tv/game/tag/GBA?page=7&sort=collects","Bangumi · avis de joueurs (Chine) · 15 votes · relevé du 17/12/2026"]},"eu-667":{"bangumi":[7.2,"https://bgm.tv/game/tag/GBA?page=7&sort=collects","Bangumi · avis de joueurs (Chine) · 10 votes · relevé du 17/12/2026"]},"eu-454":{"bangumi":[7.9,"https://bgm.tv/game/tag/GBA?page=7&sort=collects","Bangumi · avis de joueurs (Chine) · 16 votes · relevé du 17/12/2026"]},"eu-460":{"bangumi":[8.1,"https://bgm.tv/game/tag/GBA?page=7&sort=collects","Bangumi · avis de joueurs (Chine) · 14 votes · relevé du 17/12/2026"]},"eu-008":{"bangumi":[6.7,"https://bgm.tv/game/tag/GBA?page=7&sort=collects","Bangumi · avis de joueurs (Chine) · 10 votes · relevé du 17/12/2026"],"chirimen":[81,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-607":{"bangumi":[6.5,"https://bgm.tv/game/tag/GBA?page=8&sort=collects","Bangumi · avis de joueurs (Chine) · 11 votes · relevé du 17/12/2026"]},"world-279":{"bangumi":[6.7,"https://bgm.tv/game/tag/GBA?page=8&sort=collects","Bangumi · avis de joueurs (Chine) · 10 votes · relevé du 17/12/2026"]},"eu-455":{"bangumi":[7.5,"https://bgm.tv/game/tag/GBA?page=8&sort=collects","Bangumi · avis de joueurs (Chine) · 15 votes · relevé du 17/12/2026"]},"world-595":{"bangumi":[6.1,"https://bgm.tv/game/tag/GBA?page=8&sort=collects","Bangumi · avis de joueurs (Chine) · 13 votes · relevé du 17/12/2026"],"chirimen":[32,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-598":{"bangumi":[6,"https://bgm.tv/game/tag/GBA?page=8&sort=collects","Bangumi · avis de joueurs (Chine) · 13 votes · relevé du 17/12/2026"]},"world-257":{"bangumi":[6.2,"https://bgm.tv/game/tag/GBA?page=9&sort=collects","Bangumi · avis de joueurs (Chine) · 18 votes · relevé du 17/12/2026"]},"world-528":{"bangumi":[7.1,"https://bgm.tv/game/tag/GBA?page=9&sort=collects","Bangumi · avis de joueurs (Chine) · 12 votes · relevé du 17/12/2026"]},"eu-077":{"bangumi":[7,"https://bgm.tv/game/tag/GBA?page=10&sort=collects","Bangumi · avis de joueurs (Chine) · 10 votes · relevé du 17/12/2026"]},"world-542":{"bangumi":[7,"https://bgm.tv/game/tag/GBA?page=10&sort=collects","Bangumi · avis de joueurs (Chine) · 10 votes · relevé du 17/12/2026"]},"world-258":{"bangumi":[6.4,"https://bgm.tv/game/tag/GBA?page=10&sort=collects","Bangumi · avis de joueurs (Chine) · 19 votes · relevé du 17/12/2026"]},"eu-107":{"chirimen":[80,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"],"minimap":[3.7,"https://minimap.net/game/castlevania-circle-of-the-moon?l=kr","Minimap · avis de joueurs (Corée du Sud) · 64 votes · relevé du 17/12/2026"]},"eu-309":{"chirimen":[58,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-179":{"chirimen":[78,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-258":{"chirimen":[63,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-259":{"chirimen":[89,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-305":{"chirimen":[78,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-304":{"chirimen":[75,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-309":{"chirimen":[75,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-090":{"chirimen":[61,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-253":{"chirimen":[88,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-254":{"chirimen":[85,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-255":{"chirimen":[87,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-106":{"chirimen":[85,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-306":{"chirimen":[73,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-393":{"chirimen":[71,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-143":{"chirimen":[71,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-352":{"chirimen":[47,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-351":{"chirimen":[66,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-294":{"chirimen":[60,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-402":{"chirimen":[26,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-389":{"chirimen":[62,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-343":{"chirimen":[65,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-541":{"chirimen":[63,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-553":{"chirimen":[80,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-300":{"chirimen":[50,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-560":{"chirimen":[43,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-730":{"chirimen":[67,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-210":{"chirimen":[70,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-211":{"chirimen":[60,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-212":{"chirimen":[63,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-724":{"chirimen":[63,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-726":{"chirimen":[78,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-841":{"chirimen":[75,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-725":{"chirimen":[65,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-429":{"chirimen":[51,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-727":{"chirimen":[60,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-155":{"chirimen":[86,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-709":{"chirimen":[59,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-673":{"chirimen":[59,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-633":{"chirimen":[53,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-674":{"chirimen":[71,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-400":{"chirimen":[82,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-776":{"chirimen":[44,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-671":{"chirimen":[56,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-113":{"chirimen":[53,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-722":{"chirimen":[75,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-366":{"chirimen":[57,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-562":{"chirimen":[63,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-746":{"chirimen":[27,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-121":{"chirimen":[76,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-134":{"chirimen":[65,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-217":{"chirimen":[69,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-777":{"chirimen":[61,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-618":{"chirimen":[79,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-151":{"chirimen":[72,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-152":{"chirimen":[68,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-503":{"chirimen":[71,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-501":{"chirimen":[48,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-516":{"chirimen":[75,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-457":{"chirimen":[66,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-526":{"chirimen":[56,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-273":{"chirimen":[53,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-492":{"chirimen":[66,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-493":{"chirimen":[73,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-494":{"chirimen":[75,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-495":{"chirimen":[74,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-496":{"chirimen":[62,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-052":{"chirimen":[56,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-056":{"chirimen":[59,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-052":{"chirimen":[60,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-057":{"chirimen":[56,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-053":{"chirimen":[54,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-055":{"chirimen":[62,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-051":{"chirimen":[51,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-545":{"chirimen":[45,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-270":{"chirimen":[80,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-274":{"chirimen":[81,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-279":{"chirimen":[85,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-208":{"chirimen":[91,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-278":{"chirimen":[87,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-275":{"chirimen":[74,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-800":{"chirimen":[68,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-284":{"chirimen":[57,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-204":{"chirimen":[63,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-088":{"chirimen":[73,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-076":{"chirimen":[62,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-384":{"chirimen":[67,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-383":{"chirimen":[80,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-432":{"chirimen":[80,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-433":{"chirimen":[81,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-378":{"chirimen":[87,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-426":{"chirimen":[73,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-428":{"chirimen":[60,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-655":{"chirimen":[85,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-581":{"chirimen":[62,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-468":{"chirimen":[85,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-419":{"chirimen":[44,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-840":{"chirimen":[49,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-511":{"chirimen":[75,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"world-469":{"chirimen":[35,"https://chirimenzeyo.ari-jigoku.com/review/gba.html","Chirimen Yūgidō · test individuel (Japon) · premier test listé"]},"eu-221":{"minimap":[3.8,"https://minimap.net/game/dragon-ball-advanced-adventure?l=kr","Minimap · avis de joueurs (Corée du Sud) · 27 votes · relevé du 17/12/2026"]}};
function gbaCritics(c,d=euCached(c)){
 const result={};for(const [kind,field] of [['mc','metacritic'],['gr','grScore']]){
  const owned=euOwnedList(c).find(g=>gbaValidScore(g[field]));
  const seed=GBA_REVIEW_SEED[c.id]?.[kind],wiki=d.reviews?.[kind],archive=GBA_ARCHIVE_SCORES[c.id]?.[kind];
  if(kind==='mc'&&gbaValidScore(archive))result[kind]={v:archive,url:GBA_MC_ARCHIVE,label:'Metacritic · archive GBA du 07/10/2025'};
  else if(kind==='gr'&&Array.isArray(archive)&&gbaValidScore(archive[0]))result[kind]={v:archive[0],url:GBA_GR_ARCHIVE,label:'GameRankings · 08/12/2019 · '+archive[1]+' critique'+(archive[1]===1?'':'s')+(archive[1]<3?' (échantillon limité)':'')};
  else if(owned)result[kind]={v:owned[field],url:kind==='mc'&&gbaHttp(owned.metacriticUrl)?owned.metacriticUrl:gbaReviewSources[kind],label:'Note de la fiche collection'};
  else if(seed&&gbaValidScore(seed[0]))result[kind]={v:seed[0],url:seed[1],label:seed[1].includes('metacritic.com')?'Metacritic, classement GBA':'Source documentaire, version GBA'};
  else if(wiki&&gbaValidScore(wiki.v)&&gbaHttp(wiki.url))result[kind]={v:wiki.v,url:wiki.url,label:'Wikipédia, version GBA identifiée'};
 }
 const regional=GBA_LOCAL_REVIEW_SCORES[c.id];
 if(regional?.ign&&gbaValidScore(regional.ign[0],10))result.ign={v:regional.ign[0],url:GBA_IGN_ARCHIVE,label:"IGN · test GBA (États-Unis) · archive"};
 if(regional?.famitsu&&gbaValidScore(regional.famitsu[0],40))result.famitsu={v:regional.famitsu[0],url:regional.famitsu[1],label:regional.famitsu[2]};
 const asia=GBA_ASIA_SCORES[c.id];
 for(const [k,max] of [['chirimen',100],['bangumi',10],['minimap',5]]){const r=asia?.[k];if(r&&gbaValidScore(r[0],max))result[k]={v:r[0],url:k==='chirimen'&&GBA_JP_REVIEW_PROFILES[c.id]?GBA_JP_REVIEW_PROFILES[c.id].url:r[1],label:r[2]};}
 return result;
}
function gbaCriticsFor(g){const c=GBA_BY_ID.get(gbaGameKey(g));return c?gbaCritics(c):{}}
const GBA_REGIONAL_REVIEW_TYPES=[['ign','IGN · États-Unis','/10'],['famitsu','Famitsu · Japon','/40'],['chirimen','Chirimen Yūgidō · Japon','/100'],['bangumi','Bangumi · avis joueurs (Chine)','/10'],['minimap','Minimap · avis joueurs (Corée du Sud)','/5']];
function gbaRegionalChips(r){return GBA_REGIONAL_REVIEW_TYPES.filter(([k])=>r[k]).map(([k,label,suffix])=>'<span class="score-chip" title="'+esc(r[k].label)+'">'+({ign:'IGN',famitsu:'Famitsu',chirimen:'Chirimen',bangumi:'Bangumi',minimap:'Minimap'})[k]+' <b>'+score(r[k].v,suffix)+'</b></span>').join('')}
function gbaRegionalReviewHTML(r){return GBA_REGIONAL_REVIEW_TYPES.filter(([k])=>r[k]).map(([k,label,suffix])=>'<div><small>'+label+'</small><strong>'+score(r[k].v,suffix)+'</strong><p class="tiny muted">'+esc(r[k].label)+'</p><a class="button" target="_blank" rel="noopener" href="'+esc(r[k].url)+'">Source</a></div>').join('')}
function gbaCardRatings(c){const r=gbaCritics(c);return '<div class="score-chips"><span class="score-chip">MC <b>'+score(r.mc?.v,'/100')+'</b></span><span class="score-chip">GR <b>'+score(r.gr?.v,'%')+'</b></span>'+gbaRegionalChips(r)+gbaRatingChip(c)+'</div>'}
function gbaCriticPanel(c,d){const r=gbaCritics(c,d);return '<section class="panel ratings"><h2>Notes et avis</h2><div class="ratings-grid">'+[['mc','Metacritic · critiques','/100'],['gr','GameRankings · archive 2019','%']].map(([k,label,suffix])=>'<div><small>'+label+'</small><strong>'+score(r[k]?.v,suffix)+'</strong><p class="tiny muted">'+esc(r[k]?.label||'Aucune note GBA vérifiée')+'</p><a class="button" target="_blank" rel="noopener" href="'+esc(r[k]?.url||gbaReviewSources[k])+'">'+(r[k]?'Source':'Consulter '+(k==='mc'?'Metacritic':'l’archive'))+'</a></div>').join('')+gbaRegionalReviewHTML(r)+'</div><p class="tiny muted">IGN et Famitsu sont des tests distincts ; Chirimen est un test individuel. Bangumi et Minimap présentent des avis de joueurs, non des notes de presse. Chaque source conserve son propre barème. Les notes sont issues d’archives spécifiques à la GBA et des sources individuelles. GameRankings a fermé en 2019 ; une note issue d’une ou deux critiques est peu représentative. Aucun score n’est estimé pour les jeux non notés.</p></section>'}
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
 if(c.system){
  const name=c.localTitles[z]||c.title, region={JP:'JP ',NA:'',EU:'PAL '}[z];
  const pc=encodeURIComponent(name+' '+(tvMarket(c,z)?(z==='EU'?'PAL ':'')+tvMarket(c,z):region+(c.system==='gb'?'GameBoy':'GameBoy Color')));
  const eb='https://www.ebay.fr/sch/i.html?_sacat=139973&_nkw='+encodeURIComponent(name+' "'+(tvMarket(c,z)||platforms[c.system])+'" '+({JP:'Japan',NA:'USA',EU:'PAL'})[z]+(c.system==='gb'?' -Advance -Color':c.system==='gbc'?' -Advance':''));
  return {pc:'https://www.pricecharting.com/search-products?q='+pc+'&type=prices',eb,sold:eb+'&LH_Sold=1&LH_Complete=1'};
 }
 const g=euOwnedList(c).find(g=>gbaPersonalZone(g)===z),name=c.localTitles[z]||c.title;
 const region=GBA_ZONE_PERSONAL[z],q={title:name,region,ebayQuery:name+' '+({EU:'PAL',JP:'Japan',NA:'USA'})[z]};
 return {pc:g?pricechart(g):pricechart(q),eb:ebay(q),sold:'https://www.ebay.fr/sch/i.html?_nkw='+encodeURIComponent(query(q))+'&_sacat=139973&LH_Sold=1&LH_Complete=1'};
}
function gbaPriceShortcuts(c,z){
 z=z||gbaZones(c)[0];const links=gbaMarketLinks(c,z);
 return '<div class="gba-price-links"><a class="button" target="_blank" rel="noopener" href="'+esc(links.pc)+'" title="PriceCharting '+GBA_ZONE_LABEL[z]+'">PriceCharting</a><a class="button" target="_blank" rel="noopener" href="'+esc(links.sold)+'" title="Ventes eBay '+GBA_ZONE_LABEL[z]+'">eBay</a></div><details class="gba-quick-price"><summary>Relever une cote '+GBA_ZONE_SHORT[z]+'</summary><form data-quick-price="'+esc(c.id)+'" data-zone="'+z+'"><label>PriceCharting (USD)<input type="text" inputmode="decimal" placeholder="Ex. 25,50"></label><label>eBay (EUR) · 1 à 10 annonces<textarea rows="2" placeholder="10 ; 12 ; 15"></textarea></label><small>Support seul, même région, hors port · relevé du jour.</small><button type="submit" class="primary">Enregistrer</button><p class="message" aria-live="polite"></p></form></details>';
}
function gbaMarketHistory(c,z,kind){
 const src=gbaUser.market[c.id+':'+z]?.[kind]||[],byDate={};
 if(kind==='pc'&&!c.system)for(const g of games){
  if(EU_OWNED[g.id]!==c.id||gbaPersonalZone(g)!==z)continue;
  for(const p of pcRemote.series?.[g.id]||[])if(gbaDate(p.date)&&gbaPositive(p.avg))byDate[p.date]={...p,label:'Index public PriceCharting'};
 }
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
 const medianOnly=document.querySelector('#market-filter')?.value==='median';
 const z=initialZone||(medianOnly&&gbaZones(c).find(z=>publicComparisons[c.id+':'+z]?.[3]))||gbaZones(c).find(z=>publicComparisons[c.id+':'+z])||gbaZones(c).find(z=>gameSales(c,z).length||gbaMarketRecord(c,z,'pc')||gbaMarketRecord(c,z,'ebay')||guideSamples[c.id+':'+z])||gbaZones(c)[0];
 const pc=gbaMarketRecord(c,z,'pc'),eb=gbaMarketRecord(c,z,'ebay'),guide=guideSamples[c.id+':'+z];
 const s=salesEstimate(gameSales(c,z),'loose');
 const publicRow=publicComparisons[c.id+':'+z];
 const labels=[publicRow?'eBay '+(publicRow[5]==='boxed'?'complet':'seul')+' · '+(publicRow[3]?'médiane '+usd(publicRow[3]/100):publicRow[1]+' prix')+' (non datés)':'',s?'Médiane '+money(s.mid)+' · '+s.n+' vente'+(s.n===1?'':'s')+''+(s.usable?'':' · fragile'):'',pc?'PC '+usd(pc.avg)+(pc.date?' · '+fmtDate(pc.date):' · non daté'):guide?'Guide '+usd(guide[1]):'',eb?'Annonces '+money(eb.avg):''].filter(Boolean);
 return '<div class="tiny muted">'+(labels.length?GBA_ZONE_SHORT[z]+' · '+labels.join(' · '):'Cote à renseigner')+'</div>';
}
function gbaMarketPanel(c){
 return '<section class="market panel"><h2>Cotations par région · '+(c.system==='fds'?'disquette seule':'cartouche seule')+'</h2><p class="muted">Ventes en euros hors port, séparées des annonces et du guide en dollars. Le total privilégie la médiane si au moins trois ventes correspondent à l’état de l’exemplaire, avec une vente dans les 45 derniers jours et un écart interquartile limité à 60 % de la médiane. Sinon, il conserve les anciennes références disponibles.</p><p class="tiny muted">'+(window.GBA_GUEST?'Mode visiteur · simulation temporaire, sans enregistrement sur ton compte.':'Relevés privés liés à ton compte.')+'</p>'+gbaZones(c).map(z=>{
  const links=gbaMarketLinks(c,z),pc=gbaMarketRecord(c,z,'pc'),eb=gbaMarketRecord(c,z,'ebay');
  const summary=(p,k)=>'<strong>'+ (k==='pc'?usd(p?.avg):money(p?.avg))+'</strong><p class="tiny muted">'+(p?esc(p.label+' · '+(p.date?fmtDate(p.date):'date inconnue')+(k==='ebay'?' · '+p.count+'/10 annonces':'')):'Aucun relevé')+'</p>'+gbaMarketTrend(c,z,k);
  return '<div class="gba-market-region" style="border-top:1px solid var(--border);padding:16px 0"><h3>'+GBA_ZONE_LABEL[z]+'</h3>'+salesMarkup(c,z)+'<div class="ratings-grid" style="margin-top:10px"><div><small>PriceCharting</small>'+summary(pc,'pc')+'<a class="button" href="'+esc(links.pc)+'" target="_blank" rel="noopener">Chercher la cote</a></div><div><small>eBay · annonces</small>'+summary(eb,'ebay')+'<div class="actions"><a class="button" href="'+esc(links.eb)+'" target="_blank" rel="noopener">Annonces</a><a class="button" href="'+esc(links.sold)+'" target="_blank" rel="noopener">Ventes</a></div></div></div><details id="gba-market-details-'+z+'"><summary>Enregistrer un relevé '+GBA_ZONE_SHORT[z]+'</summary><form id="gba-market-form-'+z+'"><label>Date du relevé<input id="gba-date-'+z+'" type="date" max="'+today()+'" value="'+today()+'" required></label><label>PriceCharting · '+(c.system==='fds'?'disquette':'cartouche')+' seule (USD)<input id="gba-pc-'+z+'" type="text" inputmode="decimal" placeholder="Ex. 25,50 (facultatif)"></label><label>eBay · 1 à 10 annonces comparables en EUR, séparés par des points-virgules ou retours à la ligne<textarea id="gba-eb-'+z+'" rows="3" placeholder="10,50 ; 12 ; 14,90 (facultatif)"></textarea></label><p class="tiny muted">Vérifie l’édition, écarte reproductions, lots, boîtes et jeux complets. La recherche est un point de départ.</p><button class="primary" type="submit">Calculer et enregistrer</button><p class="message" id="gba-market-msg-'+z+'" aria-live="polite"></p></form></details></div>';
 }).join('')+'<p class="tiny muted">Les relevés d’annonces restent distincts des ventes. Les prix de guide sont indicatifs et peuvent varier selon la langue.</p></section>';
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
 for(const z of gbaZones(c))bindSales(c,z);
 for(const z of gbaZones(c))document.querySelector('#gba-market-form-'+z).onsubmit=e=>{e.preventDefault();const get=k=>document.querySelector('#gba-'+k+'-'+z).value,err=gbaRecordPrice(c,z,get('date'),get('pc'),get('eb'));
 if(err){document.querySelector('#gba-market-msg-'+z).textContent=err;return}
 (c.system?classicDetail:renderEUDetail)(c,initialZone);document.querySelector('#gba-market-details-'+z).open=true;document.querySelector('#gba-market-msg-'+z).textContent='Relevé enregistré.'};
}
function gbaSortScore(c,s){const r=gbaCritics(c);return s==='mine'?gbaMyRating(c)??-1:r[s]?.v??-1}

// IGDB manifests contain only cover IDs and public attribution, not credentials.
let gbaLocalCovers=read('gbaMuseum.manualCovers.v1',{});
if(!gbaLocalCovers||typeof gbaLocalCovers!=='object'||Array.isArray(gbaLocalCovers))gbaLocalCovers={};
const gbaCoverSearch=c=>'https://www.google.com/search?tbm=isch&q='+encodeURIComponent((c.localTitles?.EU||c.original||c.title)+' Game Boy Advance box art front');
const museumAlternates=new Map();
function libraryImage(system,kind,file){
 if(tvSystems[system]){
  const [repo,sha]=tvSystems[system];
  return 'https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_'+repo+'/'+sha+'/Named_'+kind+'/'+encodeURIComponent(file);
 }
 if(system==='gba')return 'https://thumbnails.libretro.com/Nintendo%20-%20Game%20Boy%20Advance/Named_'+kind+'/'+file;
 const version=system==='gb'?'625145d8633736e4f55076ae2f3e95baad6b8ddc':'9bf72352c41d965988aa3b33574c67d2c924b8cb';
 return 'https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_'+platforms[system].replaceAll(' ','_')+'/'+version+'/Named_'+kind+'/'+file;
}
function gbaExternalCover(c,detailed=false,region=''){
 const im=museumPrimary(c,detailed,region);
 if(!im)return im;
 const alternatives=[];
 if(c.system){
  const m=euCached(c);
  for(const file of Object.values(m.boxes||{}))alternatives.push(libraryImage(m.turbo?'turbo':c.system,'Boxarts',file));
  for(const [kind,file] of Object.entries(m.backup||{}))alternatives.push(libraryImage(m.turbo?'turbo':c.system,kind,file));
 }else{
  const file=window.advanceTitles?.[c.id];
  if(file)alternatives.push(libraryImage('gba','Titles',file));
  if(im.url.includes('t_cover_big_2x/'))alternatives.unshift(im.url.replace('t_cover_big_2x/','t_cover_big/'));
 }
 if(c.system&&im.url.startsWith('https://raw.githubusercontent.com/')){
  alternatives.unshift('https://thumbnails.libretro.com/Nintendo%20-%20'+encodeURIComponent(tvSystems[c.system]?tvSystems[euCached(c).turbo?'turbo':c.system][0].replaceAll('_',' '):platforms[c.system])+'/Named_'+im.url.split('/Named_')[1]);
 }else if(im.url.startsWith('https://thumbnails.libretro.com/')){
  const path=im.url.split('/Named_')[1];
  alternatives.unshift('https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_'+platforms[platform(c)].replaceAll(' ','_')+'/master/Named_'+path);
 }
 museumAlternates.set(new URL(im.url,location.href).href,[...new Set(alternatives)].filter(v=>v!==im.url));
 return im;
}
document.addEventListener('error',event=>{
 const img=event.target;
 if(!(img instanceof HTMLImageElement))return;
 const choices=img.dataset.retries?JSON.parse(img.dataset.retries):museumAlternates.get(img.src);
 if(!choices?.length)return;
 event.stopImmediatePropagation();
 const [url,...rest]=choices;
 img.dataset.retries=JSON.stringify(rest);
 const caption=img.closest('figure')?.querySelector('figcaption[data-source]');
 if(caption)caption.textContent=url.includes('Named_Titles')?'Écran-titre · Libretro':url.includes('Named_Snaps')?'Capture de jeu · Libretro':'Jaquette de référence · Libretro';
 img.src=url;
},true);
function museumPrimary(c,detailed=false,region=''){
 if(c.system){
  const m=euCached(c), boxes=m.boxes||{};
  const selected=boxes[region]?region:['EU','NA','JP'].find(z=>boxes[z]);
  const file=boxes[selected]||m.reference||m.titleScreen;
  if(file)return {url:libraryImage(m.turbo?'turbo':c.system,m.snapOnly?'Snaps':m.titleScreen?'Titles':'Boxarts',file),caption:(m.snapOnly?'Capture de jeu':m.titleScreen?'Écran-titre':'Jaquette de référence')+' · Libretro',source:'https://thumbnails.libretro.com/'};
  if(m.cover)return {url:'https://images.igdb.com/igdb/image/upload/t_cover_big/'+m.cover+'.jpg',caption:'IGDB',source:m.source};
 }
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

/* Editorial review summaries and traceable local score profiles. */
const GBA_DEEP_REVIEWS={"eu-554":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/pokemon-emerald-review/1900-6123643/","fr":"Une version enrichie de Hoenn avec quelques zones supplémentaires, de petites modifications des capacités et une connexion sans fil. Le test regrette cependant que les joueurs de Rubis et Saphir retrouvent essentiellement la même aventure, et que les combats restent peu animés.","quote":"the combat sequences can’t help but feel a bit too staticky","translation":"Les phases de combat paraissent un peu trop statiques.","lang":"English"},{"site":"Nintendo Life","url":"https://www.nintendolife.com/reviews/2010/10/pokemon_emerald_retro","fr":"L’aventure reprend une mécanique de capture et de progression éprouvée, mais la critique estime que les habitués de la série risquent de ressentir une forte déjà-vu. Les cris des anciens Pokémon et la formule générale ont peu évolué."}],"plus":["Nouvelles zones","Capacités et détails remaniés","Échanges et combats sans fil","Univers coloré et vaste"],"minus":["Aventure très proche de Rubis et Saphir","Combats visuellement statiques","Graphismes peu renouvelés","Cris de Pokémon vieillissants"]},"eu-555":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/pokemon-firered-review/1900-6106866/","fr":"Le remake propose une longue aventure à Kanto et rend le multijoueur plus accessible grâce à l’adaptateur sans fil. La reconstitution en couleurs et les systèmes de combat restent plaisants malgré une formule peu modifiée.","quote":"a lengthy and involving role-playing adventure","translation":"Une longue aventure de jeu de rôle prenante.","lang":"English"},{"site":"Nintendophiles · via Metacritic","url":"https://www.metacritic.com/game/pokemon-firered-version/critic-reviews/","fr":"La variété des créatures, des attaques et des maîtres des capacités multiplie les possibilités de construction d’équipe. Le test recommande cet épisode aussi bien aux débutants qu’aux vétérans."}],"plus":["Longue aventure","Kanto remis en couleurs","Variété des équipes","Connexion sans fil"],"minus":["Forte impression de déjà-vu","Peu de révolution dans les mécaniques","Certains Pokémon nécessitent des échanges"]},"eu-556":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/pokemon-firered-review/1900-6106866/","fr":"Le remake propose une longue aventure à Kanto et rend le multijoueur plus accessible grâce à l’adaptateur sans fil. La reconstitution en couleurs et les systèmes de combat restent plaisants malgré une formule peu modifiée.","quote":"a lengthy and involving role-playing adventure","translation":"Une longue aventure de jeu de rôle prenante.","lang":"English"},{"site":"Nintendophiles · via Metacritic","url":"https://www.metacritic.com/game/pokemon-firered-version/critic-reviews/","fr":"La variété des créatures, des attaques et des maîtres des capacités multiplie les possibilités de construction d’équipe. Le test recommande cet épisode aussi bien aux débutants qu’aux vétérans."}],"plus":["Longue aventure","Kanto remis en couleurs","Variété des équipes","Connexion sans fil"],"minus":["Forte impression de déjà-vu","Peu de révolution dans les mécaniques","Certains Pokémon nécessitent des échanges"]},"eu-559":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/pokemon-sapphire-review/1900-2912805/","fr":"Le passage à la GBA conserve les qualités de la série : variété des créatures, présentation colorée et forte durée de vie. Le critique trouve la difficulté trop faible et juge les deux versions très similaires.","quote":"they’re a bit too easy","translation":"Ils sont un peu trop faciles.","lang":"English"}],"plus":["Vaste sélection de Pokémon","Graphismes colorés","Durée de vie élevée","Échanges entre versions"],"minus":["Difficulté modeste","Versions très proches","Collection complète impossible avec une seule version"]},"eu-560":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/pokemon-sapphire-review/1900-2912805/","fr":"Le passage à la GBA conserve les qualités de la série : variété des créatures, présentation colorée et forte durée de vie. Le critique trouve la difficulté trop faible et juge les deux versions très similaires.","quote":"they’re a bit too easy","translation":"Ils sont un peu trop faciles.","lang":"English"}],"plus":["Vaste sélection de Pokémon","Graphismes colorés","Durée de vie élevée","Échanges entre versions"],"minus":["Difficulté modeste","Versions très proches","Collection complète impossible avec une seule version"]},"eu-400":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/the-legend-of-zelda-the-minish-cap-review/1900-6116162/","fr":"La mécanique Zelda en vue du dessus fonctionne toujours aussi bien. Le jeu introduit des objets et pouvoirs adaptés à la réduction de taille, ainsi que des activités facultatives qui complètent une aventure principale assez courte.","quote":"The game is a little on the short side","translation":"Le jeu est un peu court.","lang":"English"},{"site":"Nintendo World Report","url":"https://nintendoworldreport.com/review/4319/the-legend-of-zelda-the-minish-cap-game-boy-advance","fr":"Le site salue particulièrement la richesse des décors visibles lorsque Link rétrécit et la qualité artistique de ce nouvel épisode conçu pour la GBA."}],"plus":["Décors minutieux","Pouvoir de rétrécissement","Quêtes facultatives","Mécaniques Zelda maîtrisées"],"minus":["Campagne principale relativement brève","Formule de base très familière"]},"eu-399":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/the-legend-of-zelda-a-link-to-the-past-review/1900-2901300/","fr":"Le portage conserve les qualités du classique Super Nintendo et ajoute Four Swords, une aventure coopérative particulièrement séduisante lorsque plusieurs joueurs disposent du matériel requis. Les voix de Link peuvent agacer certains habitués.","quote":"The Four Swords is a fantastic addition to an already spectacular package","translation":"Four Swords constitue un ajout remarquable à un ensemble déjà exceptionnel.","lang":"English"}],"plus":["Aventure solo classique","Coopération Four Swords","Portage de qualité"],"minus":["Multijoueur dépendant du matériel","Voix ajoutées discutables"]},"eu-468":{"reviews":[{"site":"Nintendo Life","url":"https://www.nintendolife.com/reviews/gba/metroid-fusion","fr":"Une aventure tendue, soignée et captivante, qui vaut le détour même si le site préfère Super Metroid.","quote":"Metroid Fusion is engaging, it’s tense, and it’s polished.","translation":"Metroid Fusion est captivant, tendu et soigné.","lang":"English"},{"site":"Réception · Wikipédia","url":"https://en.wikipedia.org/wiki/Metroid_Fusion","fr":"Plusieurs critiques, dont GameSpot et GamePro, regrettent la brièveté du jeu malgré leur enthousiasme pour ses secrets et ses améliorations."},{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_metroid_fusion.html","fr":"L’histoire de Samus et les poursuites du SA-X sont appréciées, ainsi que les commandes plus accessibles. Le guidage réduit toutefois la liberté d’exploration et la durée du premier parcours reste modeste.","quote":"主人公サムスに擬態した最強の敵『SA-X』から逃げる場面はスリル満点。","translation":"Les scènes de fuite face au SA-X, qui imite Samus, procurent des sensations fortes.","lang":"日本語"}],"plus":["Ambiance tendue","Secrets et améliorations","Réalisation soignée","Poursuites SA-X","Scénario étoffé","Commandes accessibles"],"minus":["Durée de vie courte","Progression dirigée","Cadre limité à un laboratoire","Premier parcours court"]},"eu-469":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/metroid-zero-mission-review/1900-6087505/","fr":"La refonte du premier Metroid combine d’excellentes commandes, une exploration bien conçue et de nouvelles séquences narratives. Le principal reproche concerne la durée de l’aventure, susceptible de se terminer en quelques sessions.","quote":"Zero Mission is a disappointingly short-lived experience.","translation":"Zero Mission est une expérience décevante par sa brièveté.","lang":"English"},{"site":"eToychest · via Metacritic","url":"https://www.metacritic.com/game/metroid-zero-mission/critic-reviews/?platform=game-boy-advance","fr":"Le site apprécie le travail de réinterprétation du point de départ de la série et la façon dont le remake enrichit l’histoire de Samus."},{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_metroid_zeromission.html","fr":"Le remake transforme radicalement le premier épisode avec des commandes rapides, des boss plus imposants et une séquence finale inédite. Le test déplore une durée de vie réduite.","quote":"1回クリアするだけなら3～4時間で足りてしまう。","translation":"Trois à quatre heures suffisent pour finir le jeu une première fois.","lang":"日本語"}],"plus":["Commandes réactives","Exploration et action","Nouvelle mise en scène","Refonte du premier Metroid","Nouveaux boss","Passage inédit sans armure","Difficultés multiples"],"minus":["Campagne très courte","Premier parcours court","Séquence sans armure brève","Même le mode facile peut être exigeant"]},"eu-009":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/advance-wars-review/1900-2811574/","fr":"Le système tactique associe un entraînement de quatorze missions, une grande lisibilité et des possibilités multijoueur avec une seule cartouche. La stratégie portative est jugée particulièrement addictive.","quote":"Advance Wars is both impressive and addictive.","translation":"Advance Wars est à la fois impressionnant et addictif.","lang":"English"}],"plus":["Tutoriel progressif","Stratégie à plusieurs","Direction artistique lisible"],"minus":["Début imposant le tutoriel"]},"eu-010":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/advance-wars-2-black-hole-rising-review/1900-6030327/","fr":"Le test voit dans cette suite une amélioration d’un système déjà très équilibré. La présentation graphique, la profondeur des choix tactiques et l’accessibilité de la série sont mises en avant."},{"site":"Cinescape · via Metacritic","url":"https://www.metacritic.com/game/advance-wars-2-black-hole-rising/","fr":"La publication classe cet épisode parmi les titres marquants de son année, toutes plateformes confondues."}],"plus":["Combats tactiques","Accessibilité","Équilibre stratégique"],"minus":[]},"eu-304":{"reviews":[{"site":"Nintendo Life","url":"https://www.nintendolife.com/reviews/gba/golden-sun","fr":"Les effets de combat et la caméra dynamique impressionnent compte tenu des capacités de la GBA. Les intérieurs sont détaillés ; la bande-son est jugée adaptée mais moins mémorable.","quote":"Graphically, Golden Sun was a marvel on its native system.","translation":"Graphiquement, Golden Sun était une merveille sur sa console d’origine.","lang":"English"},{"site":"GameSpot","url":"https://www.gamespot.com/reviews/golden-sun-review/1900-2824028/","fr":"Le site apprécie l’héritage des RPG Super Nintendo, la qualité des graphismes et l’ampleur de la quête."},{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_ougon_no_taiyou_1.html","fr":"Les énigmes utilisant la magie et les combats très dynamiques sont les points forts. Le récit, la gestion des classes et la fin interrompue convainquent moins.","quote":"戦闘だけでなく、フィールドでも謎解きに使えるのはユニークな点と言える。","translation":"Le fait de pouvoir utiliser la magie pour les énigmes en dehors des combats est original.","lang":"日本語"}],"plus":["Effets magiques","Combats dynamiques","Univers détaillé","Quête riche","Psynergie utile hors combat","Combats fluides"],"minus":["Personnages visuellement assez ordinaires","Musique inégalement mémorable","Fin interrompue","Récit peu marquant","Classes difficiles à suivre"]},"eu-305":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/golden-sun-the-lost-age-review/1900-6025147/","fr":"La suite prolonge le premier Golden Sun, notamment après sa fin abrupte, tout en réutilisant ses bases de jeu."},{"site":"Nintendo Life","url":"https://www.nintendolife.com/reviews/gba/golden-sun-the-lost-age","fr":"Le test replace le jeu dans la continuité immédiate du premier épisode, dont l’interruption avait frustré certains joueurs."},{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_golden_sun_usinawaresi.html","fr":"Le test relève la variété des énigmes utilisant la magie et une présentation spectaculaire. Les indications de progression trop rares et les dialogues prolongés nuisent à la fluidité.","quote":"特に中盤以降、ノーヒントで広大なフィールドに放り出され目的地がわからなくなる","translation":"À partir du milieu du jeu, on se retrouve dans un vaste monde sans indice sur la destination.","lang":"日本語"}],"plus":["Suite de la quête","Systèmes éprouvés","Mise en scène des combats","Magie dans les énigmes","Contenu plus important"],"minus":["Peu d’indices","Dialogues trop longs","Connaissance du premier épisode nécessaire"]},"eu-106":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/castlevania-aria-of-sorrow-review/1900-6026640/","fr":"Le troisième Castlevania GBA est considéré comme le plus abouti des trois pour ses mécaniques, sa conception et sa réalisation. Le test note cependant une forte proximité avec les deux précédents et Symphony of the Night."},{"site":"GameFAQs · test GameSpot","url":"https://gamefaqs.gamespot.com/gba/589456-castlevania-aria-of-sorrow/reviews","fr":"La collecte des âmes enrichit l’exploration et donne un attrait supplémentaire à la formule."}],"plus":["Collecte des âmes","Exploration","Réalisation visuelle et sonore"],"minus":["Formule proche des épisodes précédents"]},"eu-107":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/castlevania-circle-of-the-moon-review/1900-2770559/","fr":"Le grand château est rempli de bonus cachés. Le test apprécie les arrière-plans détaillés mais regrette une animation parfois saccadée et une palette trop sombre pour le premier écran GBA.","quote":"the game is a little too dark for the GBA’s already dim screen","translation":"Le jeu est un peu trop sombre pour l’écran déjà peu lumineux de la GBA.","lang":"English"},{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_akumajou_circle_of_the_moon.html","fr":"Le test vante la musique, le détail des décors et les combinaisons de pouvoirs. Il trouve l’action un peu lourde et préconise un écran plus lumineux.","quote":"画面の発色が暗く、背景とキャラクターが馴染んでしまいやすい。","translation":"L’écran est sombre, et les personnages se confondent facilement avec les décors.","lang":"日本語"}],"plus":["Château vaste","Secrets et objets","Arrière-plans détaillés","Combinaisons de capacités","Bande-son","Huit fichiers de sauvegarde"],"minus":["Écran sombre","Animation irrégulière","Mouvements peu nerveux","Lisibilité sur GBA non éclairée"]},"eu-108":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/castlevania-harmony-of-dissonance-review/1900-2880626/","fr":"Ce nouvel épisode améliore la lisibilité et propose une exploration généreuse. La réalisation graphique est notamment saluée.","quote":"Boasting better visuals and lots of gameplay","translation":"Avec une meilleure réalisation visuelle et beaucoup de contenu jouable.","lang":"English"},{"site":"PALGN · rapporté par Wikipédia","url":"https://en.wikipedia.org/wiki/Castlevania%3A_Harmony_of_Dissonance","fr":"David Low regrette la réutilisation de certains ressorts scénaristiques, le jeu devenu plus facile et les animations du personnage principal."}],"plus":["Graphismes améliorés","Exploration généreuse","Aventure accessible"],"minus":["Difficulté réduite","Animation du héros","Ressorts scénaristiques déjà utilisés"]},"eu-279":{"reviews":[{"site":"Nintendo Life","url":"https://www.nintendolife.com/reviews/gba/fire-emblem-the-sacred-stones","fr":"Le récit suit une invasion aux enjeux élevés et reste convaincant. L’interface montre toutefois son âge face aux épisodes modernes.","quote":"navigation and the overall user interface isn't the intuitive joy","translation":"La navigation et l’interface globale ne sont pas aussi agréablement intuitives.","lang":"English"},{"site":"GameSpot","url":"https://www.gamespot.com/reviews/fire-emblem-the-sacred-stones-review/1900-6126647/","fr":"Les décisions tactiques sont gratifiantes sur la durée, même si les animations, mécaniques et effets sonores évoluent peu par rapport au précédent épisode."}],"plus":["Campagne longue","Décisions tactiques stimulantes","Récit efficace"],"minus":["Interface vieillissante","Animations peu renouvelées","Effets sonores réutilisés"]},"eu-278":{"reviews":[{"site":"Réception · Wikipédia","url":"https://en.wikipedia.org/wiki/Fire_Emblem%3A_The_Blazing_Blade","fr":"Les critiques rapportées apprécient la qualité de l’écriture, les personnages et les commandes ; GamePro relève aussi des limites de profondeur face à Final Fantasy Tactics Advance."},{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_fe_rekka.html","fr":"L’introduction de Lyn sert de tutoriel, le contenu est généreux, les classes mieux équilibrées et le son amélioré. Quelques défauts d’interface et la forte difficulté du dernier chapitre tempèrent le verdict.","quote":"リン編はまるごとチュートリアルを兼ねており、初心者でも安心。","translation":"Toute la partie de Lyn sert aussi de tutoriel, ce qui rassure les débutants.","lang":"日本語"}],"plus":["Écriture","Personnages","Commandes","Tutoriel complet","Plusieurs campagnes","Classes équilibrées","Bande-son améliorée"],"minus":["Profondeur comparée à FFTA","Dernier chapitre difficile","Réutilisation des graphismes","Tutoriel parfois envahissant","Cartes bonus du précédent absentes"]},"eu-274":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/final-fantasy-tactics-advance-review/1900-6074647/","fr":"Un nouvel épisode tactique doté d’une intrigue et de personnages originaux, qui s’inscrit dans la continuité du jeu PlayStation."},{"site":"GameSpot · aperçu japonais","url":"https://www.gamespot.com/articles/hands-onfinal-fantasy-tactics-advance/1100-2911272/","fr":"Les combats se déroulent au tour par tour en vue isométrique ; le démarrage très narratif réserve beaucoup de place aux dialogues."}],"plus":["Combats tactiques","Univers original","Présentation isométrique"],"minus":["Début chargé en dialogues"]},"eu-427":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/mario-kart-super-circuit-review/1900-2808115/","fr":"La formule Mario Kart adaptée à la GBA propose un multijoueur à cartouche unique ; ce mode reste limité à quatre circuits et à Yoshi.","quote":"you can race as only Yoshi","translation":"On ne peut courir qu’avec Yoshi.","lang":"English"},{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_mario_kart_a.html","fr":"Le test japonais apprécie la simplicité des commandes, les objectifs de rang et le contenu des circuits. Il est plus réservé sur le comportement des adversaires et le mode multijoueur limité avec une seule cartouche.","quote":"タイムアタックも熱い。","translation":"Le contre-la-montre est lui aussi passionnant.","lang":"日本語"}],"plus":["Course en portable","Multijoueur à cartouche unique","Présentation 16 bits","Rang de fin de course","Circuits nombreux","Contre-la-montre","Graphismes lisibles"],"minus":["Mode à une cartouche restreint","IA des adversaires","Raccourcis excessifs","Circuits SNES simplifiés","Multijoueur complet nécessitant plusieurs cartouches"]},"eu-425":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/mario-and-luigi-superstar-saga/1900-6083876/","fr":"Le test présente l’aventure originale des frères Mario comme un RPG mêlant action et jeu de rôle."},{"site":"Metacritic","url":"https://www.metacritic.com/game/mario-and-luigi-superstar-saga/","fr":"Le recueil des notes et avis permet de comparer la réception du jeu GBA auprès des publications spécialisées."}],"plus":["Aventure originale","Duo Mario et Luigi","Mélange action et RPG"],"minus":[]},"eu-806":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/wario-land-4-review/1900-2831796/","fr":"Le critique apprécie les qualités techniques et artistiques de ce jeu de plateforme 2D, tout en le jugeant en retrait de certains épisodes Game Boy Color.","quote":"an excellent example of a 2D platformer done right","translation":"Un excellent exemple de jeu de plateforme 2D réussi.","lang":"English"},{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_wario_land_a.html","fr":"Le système d’exploration à l’aller puis de fuite chronométrée au retour est salué, comme les expressions de Wario et la musique. Le nombre de niveaux et de transformations recule face aux précédents jeux.","quote":"行きはじっくりお宝探し。帰りは制限時間内での脱出","translation":"À l’aller, on prend le temps de chercher les trésors ; au retour, il faut s’échapper avant la fin du temps.","lang":"日本語"}],"plus":["Plateforme 2D soignée","Qualité artistique","Réalisation technique","Aller-retour des niveaux","Animation de Wario","Bande-son originale","Tension du système de vie"],"minus":["Moins convaincant que certains prédécesseurs","Moins de transformations","Moins de niveaux"]},"eu-807":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/warioware-inc-mega-microgame-review/1900-6029025/","fr":"Une collection de microjeux au rythme frénétique, qui s’écarte des conventions des jeux portables classiques."},{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_made_in_wario.html","fr":"Les microjeux de quelques secondes rendent le jeu immédiat et très original. Les commandes sont simples et le mode de record apporte un objectif supplémentaire. En revanche, la formule est surtout adaptée à de courtes sessions.","quote":"直感的に誰でも楽しめる敷居の低さが嬉しい。","translation":"Il est agréable que tout le monde puisse y jouer de manière intuitive.","lang":"日本語"}],"plus":["Concept original","Rythme rapide","Humour","Microjeux créatifs","Commandes intuitives","Mode record","Humour surréaliste"],"minus":["Contenu limité","Moins adapté aux longues sessions","Lassitude possible"]},"eu-667":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/sonic-advance-review/1900-2846624/","fr":"Le retour à la 2D de Sonic mêle les bases des anciens jeux, des personnages familiers et les capacités de la GBA. Quelques déséquilibres de gameplay sont relevés.","quote":"a mix of classic Sonic 2D gameplay, a familiar cast of characters, and new technology","translation":"Un mélange du Sonic 2D classique, de personnages familiers et de nouvelle technologie.","lang":"English"},{"site":"Réception · Wikipédia","url":"https://en.wikipedia.org/wiki/Sonic_Advance","fr":"Les critiques de GameSpot et Nintendo World Report ont remarqué le soin des décors et des animations, dans la continuité des jeux Mega Drive."}],"plus":["Retour à la 2D","Animations","Décors détaillés"],"minus":["Déséquilibres de gameplay"]},"eu-668":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/sonic-advance-2-review/1900-6024682/","fr":"Le jeu élargit ses niveaux, différencie davantage les cinq personnages jouables et améliore sa présentation. Ces changements enrichissent la stratégie mais augmentent la difficulté.","quote":"the abilities of the five separate playable characters actually have an influence over the strategy","translation":"Les capacités des cinq personnages jouables influencent réellement la stratégie.","lang":"English"},{"site":"Metacritic","url":"https://www.metacritic.com/game/sonic-advance-2/critic-reviews/?platform=game-boy-advance","fr":"Le recueil des critiques GBA souligne notamment les arrière-plans colorés et dynamiques."}],"plus":["Niveaux plus vastes","Personnages distincts","Décors vivants"],"minus":["Difficulté plus élevée"]},"eu-669":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/sonic-advance-3-review/1900-6101185/","fr":"La présentation graphique et sonore est jugée du niveau des meilleurs jeux de l’année. Le système de duo renouvelle certaines situations de plateforme.","quote":"Sonic Advance 3 is on par with the best","translation":"Sonic Advance 3 rivalise avec les meilleurs.","lang":"English"},{"site":"AceGamez · via Metacritic","url":"https://www.metacritic.com/game/sonic-advance-3/critic-reviews/","fr":"Le site apprécie les améliorations de gameplay et les deux modes multijoueur."}],"plus":["Système de duo","Graphismes","Son","Multijoueur"],"minus":[]},"eu-039":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/astro-boy-omega-factor-review/1900-6104819/","fr":"Le test place le jeu parmi les meilleures productions d’action de la console.","quote":"one of the best action games on the Game Boy Advance","translation":"L’un des meilleurs jeux d’action de la Game Boy Advance.","lang":"English"},{"site":"Nintendojo · via Metacritic","url":"https://www.metacritic.com/game/astro-boy-omega-factor/critic-reviews/?platform=game-boy-advance","fr":"La critique souligne notamment l’intérêt de cette adaptation pour les amateurs du personnage d’Astro Boy."}],"plus":["Action 2D","Adaptation du personnage","Accueil critique très favorable"],"minus":[]},"eu-839":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/yggdra-union-review/1900-6163231/","fr":"Le système tactique exige un apprentissage et une adaptation au rythme des affrontements, mais une fois compris, il offre de longues sessions de jeu. Le test signale l’impossibilité de passer les animations de combat."}],"plus":["Système tactique original","Longue progression","Apprentissage gratifiant"],"minus":["Courbe d’apprentissage","Rythme particulier des combats","Animations de combat non passables"]},"world-433":{"reviews":[{"site":"GameSpot · aperçu import","url":"https://www.gamespot.com/articles/mother-3-import-hands-on/1100-6148258/","fr":"Le journaliste distingue son style visuel net et ses personnages insolites parmi les RPG GBA.","quote":"its clean visual style and oddball characters seem to set it apart quickly","translation":"Son style visuel net et ses personnages insolites le distinguent rapidement.","lang":"English"},{"site":"Réception · Centipedia","url":"https://centipedia.org/articles/mother-3","fr":"Les critiques recensées apprécient l’histoire et les graphismes, tout en notant que les mécanismes de RPG restent classiques et que la version est uniquement en japonais."}],"plus":["Personnages singuliers","Histoire","Style visuel"],"minus":["Japonais uniquement","Mécaniques RPG classiques","Combats rythmés exigeants"]},"eu-383":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/kirby-nightmare-in-dream-land-review/1900-2901299/","fr":"Le remake actualise suffisamment l’original pour que le nouveau venu profite d’une aventure moderne.","quote":"For all practical purposes, Kirby: Nightmare in Dream Land is a brand-new game.","translation":"À toutes fins utiles, Kirby: Nightmare in Dream Land est un jeu entièrement nouveau.","lang":"English"},{"site":"GamerWeb Nintendo · via Metacritic","url":"https://www.metacritic.com/game/kirby-nightmare-in-dream-land/critic-reviews/?platform=game-boy-advance","fr":"L’amélioration de la présentation, les extras et le multijoueur convainquent le testeur, mais le jeu est plutôt bref et facile."}],"plus":["Graphismes remaniés","Extras","Multijoueur"],"minus":["Court","Facile","Remake plutôt que création entièrement nouvelle"]},"eu-384":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/kirby-and-the-amazing-mirror-review/1900-6110816/","fr":"Le critique accueille favorablement cette aventure originale de Kirby sur GBA."},{"site":"Metacritic","url":"https://www.metacritic.com/game/kirby-and-the-amazing-mirror/critic-reviews/","fr":"Les avis de la presse rapprochent certaines qualités de cette aventure de celles des classiques Mario et Zelda."}],"plus":["Aventure originale","Univers Kirby"],"minus":[]},"eu-259":{"reviews":[{"site":"GameSpot","url":"https://www.gamespot.com/reviews/f-zero-maximum-velocity-review/1900-2770369/","fr":"Le jeu adapte la série de courses futuristes aux possibilités 2D de la GBA, dans la lignée du premier épisode Super Nintendo."},{"site":"Nintendo Life","url":"https://www.nintendolife.com/reviews/gba/f-zero-maximum-velocity","fr":"Le test rétrospectif revient sur cet épisode de lancement de la console."},{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_f-zero_gba.html","fr":"La critique salue la profondeur du contre-la-montre, les véhicules distincts et les musiques. Elle pointe les limites des boutons, l’écran sombre et certains déséquilibres entre machines.","quote":"マシンの台数は10台。","translation":"Le nombre de machines est de dix.","lang":"日本語"}],"plus":["Course futuriste","Format portable","Véhicules différents","Contre-la-montre profond","Bande-son","Circuit bien conçu"],"minus":["Nombre de boutons limité","Écran sombre","IA parfois injuste","Véhicule dominant en compétition"]},"eu-008":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_advance_guardian_heros.html","fr":"La critique loue les commandes bien adaptées à la console et les animations vives. La progression débloque même des ennemis jouables. Le combat défensif, les écarts de difficulté et les éléments de remplissage sont moins convaincants.","quote":"操作していて気持ちいいと思えるアクションの手触りがGoo。","translation":"Les sensations de commande de l’action sont agréables.","lang":"日本語"}],"plus":["Commandes adaptées","Animations expressives","Personnages déblocables"],"minus":["Écarts de difficulté","Ennemis résistants et progression lente","Scénario confus","Remplissage"]},"world-253":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_gyakuten_saiban.html","fr":"La critique apprécie les retournements, les personnages excentriques, la musique et la difficulté accessible. Elle regrette la consultation fastidieuse des preuves, les révélations prévisibles et la rigidité des réponses admises.","quote":"音楽や効果音の使いどころは素晴らしく","translation":"La manière dont la musique et les effets sonores sont utilisés est remarquable.","lang":"日本語"}],"plus":["Retournements judiciaires","Personnages mémorables","Utilisation de la musique","Difficulté accessible"],"minus":["Preuves difficiles à consulter","Révélations parfois prévisibles","Réponses trop rigides","Peu de droit réel"]},"world-254":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_gyakuten_saiban_2.html","fr":"Les verrous psychiques renouvelent les enquêtes, et les erreurs sont pénalisées en fonction de leur gravité. Le site regrette le manque d’amélioration de l’interface et certaines énigmes peu plausibles.","quote":"証拠品が少し見辛いといった問題点は解消されていない","translation":"Les problèmes de lisibilité des preuves n’ont pas été résolus.","lang":"日本語"}],"plus":["Verrous psychiques","Jauge de pénalité","Difficulté stimulante"],"minus":["Peu de changements d’interface","Trucs criminels parfois forcés","Dépend du premier épisode"]},"world-255":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_gyakuten_saiban_3.html","fr":"La conclusion de la trilogie, les changements de point de vue et la musique séduisent. Le test note une intrigue très complexe, notamment dans le dernier chapitre, et exigeante pour qui découvre la série.","quote":"話の複雑さが増しており","translation":"L’histoire s’est complexifiée.","lang":"日本語"}],"plus":["Conclusion de la trilogie","Points de vue variés","Musique bien utilisée"],"minus":["Intrigue complexe","Connaissance des deux premiers épisodes requise","Peu de nouvelles mécaniques"]},"eu-643":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_shining_soul.html","fr":"Le multijoueur avec plusieurs classes et les nombreux niveaux constituent la principale attraction. En solo, la faible variété et la répétition des combats sont pénalisantes.","quote":"アクションの種類が少なく、出来ることが少ない","translation":"Les actions et les possibilités sont peu variées.","lang":"日本語"}],"plus":["Multijoueur","Nombre de niveaux","Mode difficile","Personnalisation des statistiques"],"minus":["Combats répétitifs","Faible variété d’équipement et de classes","Pas de musique en multijoueur","Pas de pause en solo"]},"eu-644":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_shining_soul2.html","fr":"La suite élargit les classes, les équipements et les ennemis, améliore les animations et rend les combats moins systématiques. Les défauts d’équilibrage et d’ergonomie demeurent.","quote":"特にキャラのモーションが滑らかになったのが嬉しい。","translation":"Les mouvements des personnages sont devenus plus fluides, ce qui est appréciable.","lang":"日本語"}],"plus":["Plus de classes et d’objets","Animations fluides","Combat amélioré"],"minus":["Dialogues des boss non passables","Pas de pause en solo","Magie ennemie déséquilibrée","Pas de musique en multijoueur"]},"world-655":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_mawaru_made_in_wario.html","fr":"La rotation de la cartouche renouvelle intelligemment les microjeux, tandis que les objets à collectionner prolongent l’intérêt. Le capteur peut se décaler et le mouvement rend certaines situations de jeu moins pratiques.","quote":"本体を大きく動かして遊ぶというスタイルの関係上、携帯機なのに屋外では遊びにくい。","translation":"Les grands mouvements de la console rendent le jeu difficile à pratiquer dehors, malgré son caractère portable.","lang":"日本語"}],"plus":["Capteur de rotation","Microjeux variés","Objets à collectionner","Humour absurde"],"minus":["Capteur qui peut se décaler","Microjeux parfois peu intuitifs","Usage en extérieur peu pratique"]},"eu-462":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_rock_man_zero.html","fr":"Le critique apprécie les armes évolutives, les cyber-elfes, les objectifs de rang et le plaisir du sabre. Il trouve le jeu particulièrement difficile, surtout si les échecs font avancer le scénario.","quote":"とにかく難しい！玄人以外は手出し無用！","translation":"C’est vraiment difficile ! À réserver aux joueurs expérimentés !","lang":"日本語"}],"plus":["Armes évolutives","Système de rang","Cyber-elfes","Sabre"],"minus":["Très difficile","Progression après échec","Indications de destination limitées","Pénalité de rang pour l’aide"]},"world-309":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_kamaitachi_no_yoru.html","fr":"Le portage conserve un bon roman sonore et une police lisible, mais l’ambiance perd beaucoup à cause du son et de la taille de l’écran. Certains scénarios du portage PlayStation sont absents.","quote":"フォントはくっきりした感じでデザインされており","translation":"La police de caractères a été dessinée de manière nette.","lang":"日本語"}],"plus":["Roman sonore de qualité","Lecture confortable","Format portable"],"minus":["Qualité sonore réduite","Impact visuel moindre","Scénarios supprimés"]},"world-090":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_kisekko_gurumii.html","fr":"Le test souligne le soin des sprites, les personnages attachants et la musique pastorale. Les habillages sont nombreux, mais les tâches se répètent et les recettes des vêtements sont mal expliquées.","quote":"細かく描写されているドット絵","translation":"Des sprites aux détails minutieux.","lang":"日本語"}],"plus":["Graphismes détaillés","Personnages","Musique","Tenues variées"],"minus":["Quêtes répétitives","Recettes de vêtements peu expliquées","Tenues peu visibles en vue du dessus"]},"eu-306":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_gradius_g.html","fr":"Le shoot’em up est bien adapté à la taille de l’écran et les décors sont détaillés. Le mode d’aide facilite l’apprentissage, mais le rendu musical est jugé médiocre et certaines portions manquent d’action.","quote":"ヒントモードの導入","translation":"L’introduction d’un mode d’aide.","lang":"日本語"}],"plus":["Décors travaillés","Commandes adaptées","Mode d’aide"],"minus":["Musique ingame de mauvaise qualité","Temps morts"]},"world-351":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_kurohige_golf_siyouyo.html","fr":"Le golf est plus complet que ne le laissent penser ses apparences : commandes simples, rendu polygonal inhabituel et animations fluides. La caméra fixe et les ralentissements gênent toutefois la précision.","quote":"操作もシンプルで馴染みやすいのが良い。","translation":"Les commandes simples et faciles à prendre en main sont appréciables.","lang":"日本語"}],"plus":["Simulation de golf","Commandes accessibles","Animations fluides"],"minus":["Caméra peu flexible","Rendu lent","Personnages génériques"]},"eu-294":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_gb_gallery_4.html","fr":"Une compilation patrimoniale de jeux Game & Watch faciles à comprendre. L’intérêt est surtout historique ; les jeux finissent par se ressembler et les sons restent très rudimentaires.","quote":"その分シンプルなので遊びやすさはある。","translation":"La simplicité facilite la prise en main.","lang":"日本語"}],"plus":["Valeur patrimoniale","Règles simples","Nombre de jeux"],"minus":["Mécaniques répétitives","Diversité limitée","Son rudimentaire"]},"world-343":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_happy_panecchu.html","fr":"Le contrôle des panneaux en inclinant la console est novateur, avec plusieurs modes aux règles simples. Les limites de temps encouragent les mouvements au hasard et la visibilité devient mauvaise lorsqu’on incline fortement l’écran.","quote":"本体を傾ける","translation":"Incliner la console.","lang":"日本語"}],"plus":["Capteur original","Règles simples","Plusieurs modes"],"minus":["Temps limité","Réflexion souvent sacrifiée","Écran difficile à voir en mouvement"]},"world-553":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_netsal.html","fr":"Le mélange de gestion et de football fantaisiste offre un accès simple et un niveau avancé exigeant. L’aspect graphique et sonore est faible ; l’univers tranche avec les autres jeux Shiren.","quote":"上級レベルは相当難しくやり込みがいもある","translation":"Le niveau avancé est assez difficile et donne envie de s’investir.","lang":"日本語"}],"plus":["Accès simple","Difficulté avancée","Football fantaisiste"],"minus":["Graphismes modestes","Son modeste","Identité Shiren peu marquée"]},"world-300":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_jinsei_game_advance.html","fr":"Les ressources accumulées développent la ville et débloquent des bonus. Le test regrette des parties longues et peu denses, la difficulté du mariage et des études, ainsi que l’opacité des métiers secrets.","quote":"イベントの密度が薄く","translation":"Les événements sont peu nombreux.","lang":"日本語"}],"plus":["Progression persistante","Ville évolutive","Modes bonus"],"minus":["Parties longues","Événements rares","Métiers secrets peu clairs","Multijoueur nécessitant plusieurs cartouches"]},"world-560":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_simple2960_4_toranpu.html","fr":"La compilation de cartes permet de jouer avec une seule cartouche et propose de nombreux jeux. Le critique regrette surtout les menus lourds, le manque d’explications et les adversaires artificiels peu crédibles.","quote":"カーソルの動きが重い","translation":"Le curseur se déplace lourdement.","lang":"日本語"}],"plus":["Multijoueur accessible","Nombreux jeux de cartes"],"minus":["IA artificielle","Menus complexes","Règles mal expliquées","Symboles peu lisibles"]},"eu-212":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_super_donkey_kong_3.html","fr":"Le portage reste un bon jeu d’action 2D et ses graphismes approchent ceux de la version Super Nintendo. Le remplacement de la musique, la simplification de certains niveaux et les commandes moins agréables déçoivent le critique.","quote":"BGMが総入れ替えされて","translation":"La musique a été entièrement remplacée.","lang":"日本語"}],"plus":["Graphismes détaillés","Action 2D solide","Contenus ajoutés"],"minus":["Musique remplacée","Mécanismes de niveaux supprimés","Commandes moins fluides"]},"eu-724":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_super_mario_a.html","fr":"L’adaptation de Super Mario USA conserve ses bases solides et offre des parties de Mario Bros. à plusieurs avec une seule cartouche. La faible nouveauté, le prix d’origine et la surface visible réduite sont critiqués.","quote":"新鮮味には乏しい。","translation":"L’ensemble manque de nouveauté.","lang":"日本語"}],"plus":["Plateforme classique","Mario Bros. multijoueur","Remaniements ponctuels"],"minus":["Peu de nouveautés","Champ de vision réduit","Prix de lancement jugé élevé"]},"eu-726":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_super_mario_a2.html","fr":"Le test apprécie l’adaptation portable de Super Mario World, les caractéristiques propres à Luigi, la possibilité de rejouer les châteaux et la sauvegarde à tout moment. La présentation reste très proche de l’original.","quote":"セーブがいつでもできるようになった","translation":"Il est désormais possible de sauvegarder à tout moment.","lang":"日本語"}],"plus":["Luigi distinct","Châteaux rejouables","Sauvegarde flexible"],"minus":["Peu de nouveautés","Champ de vision réduit","Qualité audio inférieure"]},"eu-841":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_super_mario_a3.html","fr":"La version portable de Yoshi’s Island ajoute des niveaux difficiles et le bonus Mario Bros. Le test relève des ralentissements, une ergonomie et une visibilité en retrait, ainsi qu’une qualité musicale inférieure à la SNES.","quote":"高難度コースが更に追加されており","translation":"Des niveaux supplémentaires de difficulté élevée ont été ajoutés.","lang":"日本語"}],"plus":["Niveaux supplémentaires","Classique en portable","Bonus multijoueur"],"minus":["Ralentissements","Commandes moins confortables","Écran petit","Son dégradé"]},"eu-725":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_super_mario_a4.html","fr":"Le portage de Super Mario Bros. 3 introduit de nombreux remaniements et une sauvegarde de suspension pratique. La plupart des nouveautés exigent cependant un e-Reader et les cartes correspondantes.","quote":"カードeリーダーが無いと殆ど遊べない","translation":"Sans lecteur e-Reader, on ne peut pratiquement pas profiter de ces ajouts.","lang":"日本語"}],"plus":["Jeu de base solide","Sauvegarde de suspension","Aménagements nombreux"],"minus":["Nouveautés dépendantes de l’e-Reader","Son inférieur à la SNES","S’écarte parfois de l’original"]},"eu-429":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_super_mario_ball.html","fr":"Le jeu de flipper met en avant des graphismes lisses et des mécanismes imaginatifs. La difficulté disproportionnée, les délais de certains défis et la sauvegarde manuelle gênent le plaisir.","quote":"クリア条件が厳し過ぎる印象。","translation":"Les conditions de réussite semblent trop sévères.","lang":"日本語"}],"plus":["Graphismes soignés","Mécanismes de flipper inventifs"],"minus":["Difficulté excessive","Défis chronométrés","Sauvegarde manuelle","Contenu limité"]},"eu-729":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_supa_robo_og.html","fr":"La réunion des personnages originaux de Banpresto, les animations des machines et les options de personnalisation sont appréciées. Le récit reste volontairement ouvert, ce qui donne au jeu un sentiment d’inachèvement.","quote":"シナリオもよく練られていて","translation":"Le scénario est lui aussi bien élaboré.","lang":"日本語"}],"plus":["Personnages originaux","Animations","Écriture","Personnalisation des armes","Deux protagonistes possibles"],"minus":["Fin ouverte","Certains robots évolués absents"]},"world-585":{"reviews":[{"site":"Chirimen Yūgidō · Japon","url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_suparobo_og2.html","fr":"Les personnages et nombreuses machines, l’intrigue cohérente et les attaques combinées séduisent. Le titre laisse entrevoir un autre épisode, manque de bifurcations et propose des modes difficiles peu accessibles.","quote":"分岐が少なく、２周で終わるのが物足りない。","translation":"Il y a peu de bifurcations et deux parcours suffisent, ce qui laisse sur sa faim.","lang":"日本語"}],"plus":["Distribution de personnages","Machines inédites","Cohérence narrative","Attaques combinées"],"minus":["Fin ouverte","Peu de bifurcations","Modes difficiles exigeants","Gestion complexe","Son saturé"]},"eu-516":{"reviews":[{"site":"Nintendo Life","url":"https://www.nintendolife.com/reviews/gba/ninja_five-o","fr":"Perry Wild apprécie particulièrement la sensation de maîtrise du grappin, la réactivité des commandes et les niveaux qui mêlent exploration, combats et plates-formes. L’aventure est brève, mais le jeu au score et le contre-la-montre lui donnent une raison d’être rejoué.","quote":"Ninja Cop is quite short","translation":"Ninja Cop est assez court.","lang":"en"}],"plus":["Grappin original","Commandes précises","Niveaux non linéaires","Boss variés","Modes de rejouabilité"],"minus":["Campagne courte","Exigeant pour les débutants"]},"eu-393":{"reviews":[{"site":"Nintendo Life","url":"https://www.nintendolife.com/reviews/wiiu-eshop/kuru_kuru_kururin_gba","fr":"Le maniement du vaisseau en rotation renouvelle le parcours d’obstacles. Le test met en avant la musique, les commandes réactives et la quête de meilleurs temps. Il regrette surtout un démarrage trop facile, une réalisation visuelle peu spectaculaire et une progression principale assez rapide."}],"plus":["Concept inhabituel","Commandes réactives","Musiques variées","Défis chronométrés"],"minus":["Début trop facile","Campagne principale brève","Présentation visuelle modeste"]},"eu-316":{"reviews":[{"site":"Jeuxvideo.com","url":"https://www.jeuxvideo.com/articles/0000/00003224_test.htm","fr":"Romendil apprécie l’univers fidèle au dessin animé et l’originalité du langage à reconstituer. La journaliste tempère son enthousiasme devant une aventure assez courte, des activités annexes peu stimulantes et une musique qui peut devenir lassante."},{"site":"Nintendo World Report","url":"https://www.nintendoworldreport.com/review/4081/ham-ham-heartbreak-game-boy-advance","fr":"Ty Shughart salue l’humour du méchant, la musique et la présence de davantage de mini-jeux. Il trouve en revanche les énigmes trop fondées sur les essais successifs, la réalisation trop proche de l’épisode Game Boy Color et l’après-jeu pauvre."}],"plus":["Univers fidèle","Langage à découvrir","Animations attachantes","Humour du scénario","Mini-jeux supplémentaires","Musiques entraînantes"],"minus":["Aventure courte","Activités annexes peu stimulantes","Musique jugée pénible","Résolution par tâtonnement","Graphismes proches du volet GBC","Peu de contenu après la fin"]},"eu-317":{"reviews":[{"site":"Jeuxvideo.com","url":"https://www.jeuxvideo.com/articles/0000/00004735_test.htm","fr":"Le test souligne une aventure accessible aux enfants, des personnages animés et une esthétique joyeuse. Il regrette le manque de profondeur des mini-jeux, une progression linéaire et des graphismes qui exploitent peu la puissance de la GBA."}],"plus":["Accessibilité","Personnages bien animés","Univers coloré"],"minus":["Mini-jeux basiques","Parcours linéaire","Aventure courte","Détails visuels limités"]},"world-121":{"reviews":[{"site":"Nintendo Life","url":"https://www.nintendolife.com/reviews/gba/densetsu_no_starfy","fr":"Le test loue le caractère attachant du jeu, sa maniabilité et la combinaison de plates-formes et d’énigmes aquatiques. Les premières étapes manquent de rythme et le niveau de difficulté reste modeste pour les habitués. Les boucles musicales peuvent lasser."}],"plus":["Maniabilité","Univers attachant","Mécaniques aquatiques"],"minus":["Début lent","Difficulté modeste","Musique répétitive"]},"world-122":{"reviews":[{"site":"Nintendo Life","url":"https://www.nintendolife.com/reviews/gba/densetsu_no_starfy_2","fr":"La suite améliore les déplacements, les combats de boss et la personnalisation des véhicules. Le test apprécie une aventure plus longue assortie de niveaux bonus ainsi que la musique, même si certaines pistes sont reprises du premier jeu."}],"plus":["Nouvelles capacités","Boss améliorés","Véhicules évolutifs","Aventure plus longue","Niveaux bonus"],"minus":["Une partie des thèmes musicaux est reprise du premier épisode"]},"world-123":{"reviews":[{"site":"Nintendo Life","url":"https://www.nintendolife.com/reviews/gba/densetsu_no_starfy_3","fr":"Le troisième épisode est jugé supérieur aux deux précédents grâce à sa réalisation et sa bande originale particulièrement réussies. Le critique signale néanmoins une première moitié facile et des bruitages peu renouvelés."}],"plus":["Graphismes améliorés","Nombreuses compositions originales","Progression de la formule"],"minus":["Première moitié facile","Bruitages peu renouvelés"]},"world-487":{"reviews":[{"site":"Nintendo Life","url":"https://www.nintendolife.com/reviews/2010/10/silent_hill_play_novel_retro","fr":"Cette adaptation en livre interactif conserve une histoire prenante et une atmosphère efficace grâce aux images et à l’audio. Le critique apprécie les différentes fins, mais trouve les décisions parfois sans effet, les énigmes trop rares et le troisième scénario indisponible depuis la fermeture du service mobile."}],"plus":["Scénario prenant","Plusieurs fins","Atmosphère audiovisuelle"],"minus":["Peu d’énigmes","Choix parfois sans conséquence","Scénario téléchargeable indisponible"]},"eu-315":{"reviews":[{"site":"Jeuxvideo.com","url":"https://www.jeuxvideo.com/articles/0000/00004426_test.htm","fr":"La compilation sportive propose des épreuves faciles à comprendre et des personnages expressifs, en phase avec la série. Le test estime toutefois les activités trop simples, les commandes parfois imprécises et le contenu très vite épuisé."}],"plus":["Difficulté ajustable","Personnages colorés et animés","Costumes à collectionner"],"minus":["Épreuves trop simplistes","Timing contraignant","Durée de vie courte","Précision inégale"]},"eu-365":{"reviews":[{"site":"Nintendo Life","url":"https://www.nintendolife.com/reviews/2010/03/jet_grind_radio_retro","fr":"Le critique considère l’adaptation GBA comme une réussite malgré les limites techniques : le style du jeu Dreamcast demeure reconnaissable et la prise en main finit par devenir plaisante. La bande-son abrégée en courtes boucles devient toutefois répétitive."}],"plus":["Identité visuelle préservée","Adaptation portable réussie"],"minus":["Musiques raccourcies et répétitives","Temps d’adaptation aux particularités du portage"]},"eu-358":{"reviews":[{"site":"Jeuxvideo.com","url":"https://www.jeuxvideo.com/articles/0000/00001600_test.htm","fr":"Le test retient avant tout la prouesse graphique en pseudo-3D, la réactivité du vaisseau et une musique bien adaptée au genre. La lisibilité de l’action, la répétition des parcours après un échec et le manque de nouveautés limitent son intérêt."}],"plus":["Pseudo-3D convaincante","Commandes réactives","Musique réussie"],"minus":["Visibilité difficile","Recommencements répétitifs","Mécaniques classiques"]},"eu-541":{"reviews":[{"site":"Jeuxvideo.com","url":"https://www.jeuxvideo.com/articles/0000/00002809_test.htm","fr":"L’adaptation de House of the Dead en jeu de flipper offre un univers arcade original et une bonne lisibilité de la bille. Le nombre réduit de tables et de modes fait néanmoins que les parties finissent par se ressembler."}],"plus":["Lisibilité de la bille","Ambiance inspirée de la licence","Effets sonores variés"],"minus":["Trois tables seulement","Deux modes de jeu","Répétitivité"]}};
const GBA_JP_REVIEW_PROFILES={"eu-107":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_akumajou_circle_of_the_moon.html","score":80,"vals":[7,9,7,8,8,7,80]},"eu-008":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_advance_guardian_heros.html","score":81,"vals":[8,7,7,8,7,9,81]},"eu-309":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_advance_gta.html","score":58,"vals":[6,6,6,5,6,5,58]},"eu-258":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_f-zero_falcon.html","score":63,"vals":[6,7,7,5,6,6,63]},"eu-259":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_f-zero_gba.html","score":89,"vals":[8,9,9,7,9,8,89]},"eu-305":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_golden_sun_usinawaresi.html","score":78,"vals":[9,8,8,7,7,8,5,78]},"eu-304":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_ougon_no_taiyou_1.html","score":75,"vals":[9,8,8,7,7,7,5,75]},"world-309":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_kamaitachi_no_yoru.html","score":75,"vals":[7,6,7,7,8,7,8,75]},"world-090":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_kisekko_gurumii.html","score":61,"vals":[8,7,5,6,6,5,8,61]},"world-253":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_gyakuten_saiban.html","score":88,"vals":[7,9,7,10,8,9,9,88]},"world-254":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_gyakuten_saiban_2.html","score":85,"vals":[7,8,8,9,7,9,8,85]},"world-255":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_gyakuten_saiban_3.html","score":87,"vals":[8,10,8,9,8,8,9,87]},"eu-306":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_gradius_g.html","score":73,"vals":[7,4,8,6,8,6,73]},"eu-393":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_kurukuru_kururin.html","score":71,"vals":[6,6,7,7,8,6,71]},"eu-143":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_crayon_shinchan_omake_no_miyako.html","score":71,"vals":[7,8,6,7,7,7,71]},"world-352":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_kurohige_no_kurutto_jintori.html","score":47,"vals":null},"world-351":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_kurohige_golf_siyouyo.html","score":66,"vals":[6,7,5,6,6,6,66]},"eu-294":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_gb_gallery_4.html","score":60,"vals":[6,6,7,6,7,5,60]},"world-402":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_koukou_yakyuu_ikusei_kousien.html","score":26,"vals":[3,1,0,3,4,5,3,26]},"eu-389":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_konami_waiwai_racing.html","score":62,"vals":[6,6,6,5,6,6,62]},"world-343":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_happy_panecchu.html","score":65,"vals":[7,7,6,7,6,5,65]},"eu-643":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_shining_soul.html","score":57,"vals":[7,5,6,5,5,6,5,57]},"eu-644":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_shining_soul2.html","score":69,"vals":[8,6,7,6,7,7,5,69]},"world-553":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_netsal.html","score":80,"vals":[6,5,8,6,8,7,80]},"world-300":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_jinsei_game_advance.html","score":50,"vals":[6,5,4,5,5,5,50]},"world-560":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_simple2960_4_toranpu.html","score":43,"vals":[4,5,4,4,4,5,43]},"eu-730":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_super_street_fighter_2x_revival.html","score":67,"vals":[8,5,6,6,7,6,67]},"eu-210":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_super_donkey_kong.html","score":70,"vals":[8,7,7,6,7,6,70]},"eu-211":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_super_donkey_kong_2.html","score":60,"vals":[7,5,6,5,7,6,60]},"eu-212":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_super_donkey_kong_3.html","score":63,"vals":[7,6,6,5,6,7,63]},"eu-724":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_super_mario_a.html","score":63,"vals":[6,6,8,6,8,5,63]},"eu-726":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_super_mario_a2.html","score":78,"vals":[7,7,8,6,9,7,78]},"eu-841":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_super_mario_a3.html","score":75,"vals":[8,7,7,7,8,8,75]},"eu-725":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_super_mario_a4.html","score":65,"vals":[7,6,8,6,8,7,65]},"eu-429":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_super_mario_ball.html","score":51,"vals":[7,6,5,6,4,5,51]},"eu-729":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_supa_robo_og.html","score":82,"vals":[8,7,8,9,7,8,7,82]},"world-585":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_suparobo_og2.html","score":88,"vals":[9,7,8,9,7,7,9,88]},"world-155":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_screw_breaker.html","score":86,"vals":[8,9,9,9,7,6,86]},"eu-709":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_street_fighter_zero3_upper.html","score":59,"vals":[7,5,5,6,5,7,59]},"eu-673":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_space_invaders_ex.html","score":59,"vals":[6,6,7,6,6,5,59]},"eu-633":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_sega_rally.html","score":53,"vals":[3,5,6,6,5,5,53]},"world-674":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_dangerous_jiisan_saikyou_dogeza.html","score":71,"vals":[5,6,6,8,5,5,6,71]},"eu-399":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_zelda_triforce_4sword.html","score":80,"vals":[8,7,9,8,9,7,80]},"eu-400":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_zelda_hushigi_no_bousi.html","score":82,"vals":[9,8,8,6,8,7,8,82]},"eu-776":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_zennihon_gt_sensyuken.html","score":44,"vals":[4,5,4,3,4,5,44]},"eu-671":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_sonic_pinball.html","score":56,"vals":[6,7,5,6,6,5,56]},"world-595":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_taiketu_ultra_hero.html","score":32,"vals":[4,5,2,3,2,4,32]},"world-113":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_daisuki_tedexi.html","score":53,"vals":[7,6,3,4,4,3,5,53]},"eu-722":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_tyou_makaimura_r.html","score":75,"vals":[7,8,7,7,7,7,75]},"world-366":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_tinmoku_no_iseki_est.html","score":57,"vals":[6,6,5,5,6,6,5,57]},"eu-562":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_tuukin_hitofude.html","score":63,"vals":[6,6,8,7,6,7,63]},"eu-039":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_tetuwan_atom.html","score":81,"vals":[8,8,7,8,6,7,81]},"eu-746":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_tetris_world.html","score":27,"vals":[4,4,2,2,2,3,27]},"world-121":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_densetu_no_sutafii.html","score":76,"vals":[8,7,8,7,8,6,76]},"world-134":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_domokun_no_fushigi_tv.html","score":65,"vals":[7,6,7,5,7,5,65]},"eu-217":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_dr_mario_panepon.html","score":69,"vals":[6,6,8,6,7,5,69]},"eu-777":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_top_gear_rally_sp.html","score":61,"vals":[7,4,6,6,6,5,61]},"world-618":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_tomato_adv.html","score":79,"vals":[7,7,8,8,8,6,7,79]},"world-151":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_toruneko_no_daibouken_3.html","score":72,"vals":[7,8,8,7,6,9,7,72]},"world-152":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_dq_monsters_caravan_heart.html","score":68,"vals":[7,7,6,7,7,9,6,68]},"eu-503":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_naporeon.html","score":71,"vals":[6,6,7,8,7,6,6,71]},"eu-501":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_namco_museum.html","score":48,"vals":[4,5,6,4,5,3,48]},"eu-516":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_ninja_five_zero.html","score":75,"vals":[6,6,8,7,8,7,75]},"eu-526":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_packman_collection.html","score":56,"vals":[6,5,6,6,5,5,56]},"world-273":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_hatena_satena.html","score":53,"vals":[8,6,5,6,5,5,53]},"world-492":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_pawapuro_kun_pocket_3.html","score":66,"vals":[7,8,7,7,6,6,7,66]},"world-493":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_pawapuro_kun_pocket_4.html","score":73,"vals":[7,9,7,8,6,7,7,73]},"world-494":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_pawapuro_kun_pocket_5.html","score":75,"vals":[7,9,8,8,7,8,8,75]},"world-495":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_pawapuro_kun_pocket_6.html","score":74,"vals":[7,8,8,8,6,7,8,74]},"world-496":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_pawapuro_kun_pocket_7.html","score":62,"vals":[6,7,6,6,5,7,7,62]},"eu-052":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_banjo_pilot.html","score":56,"vals":[6,5,6,5,5,6,56]},"world-056":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_b_generation_orbital.html","score":59,"vals":null},"world-052":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_b_generation_coloris.html","score":60,"vals":[7,7,5,6,6,5,60]},"world-057":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_b_generation_soundvoyager.html","score":56,"vals":[6,7,6,6,5,5,56]},"world-053":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_b_generation_dialhex.html","score":54,"vals":[7,7,6,5,5,3,54]},"world-055":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_b_generation_dotstream.html","score":62,"vals":[6,6,7,6,6,5,62]},"world-051":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_b_generations_boundish.html","score":51,"vals":[4,5,6,5,5,4,51]},"eu-545":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_pinobii_no_daibouken.html","score":45,"vals":[6,4,5,4,4,5,45]},"eu-270":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_ff_1_2.html","score":80,"vals":[8,8,9,7,8,7,7,80]},"eu-274":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_fft_advance.html","score":81,"vals":[9,8,5,7,7,9,8,81]},"eu-279":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_fe_seima.html","score":85,"vals":[8,8,10,8,9,8,7,85]},"world-208":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_fe_fuuin.html","score":91,"vals":[9,8,10,7,8,9,7,91]},"eu-278":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_fe_rekka.html","score":87,"vals":[9,9,9,8,8,10,8,87]},"eu-275":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_final_fight_one.html","score":74,"vals":[7,6,8,7,7,6,74]},"eu-284":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_ford_racing_3.html","score":57,"vals":[7,5,5,6,5,6,57]},"eu-800":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_v_rally3.html","score":68,"vals":[10,5,8,6,5,5,68]},"eu-204":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_burabura_donkey.html","score":63,"vals":[7,6,6,7,6,5,63]},"eu-088":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_breath_of_fire_1.html","score":73,"vals":[7,8,6,7,6,7,7,73]},"eu-076":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_bokura_no_taiyou.html","score":62,"vals":[7,7,4,8,8,8,7,62]},"eu-384":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_hoshi_no_kirby_kagami_no_daimeikyuu.html","score":67,"vals":[8,7,7,6,6,7,67]},"eu-383":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_kirby_yume_no_izumi_dx.html","score":80,"vals":[8,7,9,7,8,6,80]},"world-432":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_mother12.html","score":80,"vals":[7,7,8,8,7,10,9,80]},"world-378":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_maji_bake.html","score":87,"vals":[8,6,8,9,8,10,8,87]},"eu-425":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_mario_luige_rpg.html","score":86,"vals":[9,8,9,9,8,7,7,86]},"eu-427":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_mario_kart_a.html","score":83,"vals":[8,7,9,6,8,9,83]},"eu-426":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_mario_golf.html","score":73,"vals":[8,7,8,7,7,8,6,73]},"eu-430":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_mario_tennis.html","score":63,"vals":[7,7,8,6,6,6,6,63]},"eu-428":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_mario_party_advance.html","score":60,"vals":[6,6,7,6,5,6,60]},"world-655":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_mawaru_made_in_wario.html","score":85,"vals":[8,8,8,8,9,8,85]},"eu-581":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_minna_de_puyopuyo.html","score":62,"vals":[6,6,7,7,6,5,62]},"eu-807":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_made_in_wario.html","score":93,"vals":[8,9,10,10,10,6,93]},"eu-469":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_metroid_zeromission.html","score":86,"vals":[8,8,10,8,9,6,86]},"eu-468":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_metroid_fusion.html","score":85,"vals":[9,8,10,7,8,7,85]},"eu-840":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_yoshi_banyu_inryoku.html","score":49,"vals":[5,4,4,6,5,5,49]},"world-508":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_rizumu_tengoku.html","score":86,"vals":[8,9,9,8,7,6,86]},"world-511":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_riviera.html","score":75,"vals":[8,7,5,7,6,8,6,75]},"eu-462":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_rock_man_zero.html","score":63,"vals":[8,7,8,8,4,7,63]},"eu-806":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_wario_land_a.html","score":85,"vals":[8,9,9,8,9,7,85]},"world-469":{"url":"https://chirimenzeyo.ari-jigoku.com/review/gba/gba_onepiece_going_baseball.html","score":35,"vals":[5,2,4,3,3,2,3,35]}};
const gbaReviewPair=(left,right,lang='Langue originale',rightLabel='Traduction française')=>'<div class="gba-review-pair"><div><small>'+esc(lang)+'</small><p>'+esc(left)+'</p></div><div><small>'+esc(rightLabel)+'</small><p>'+esc(right)+'</p></div></div>';
const gbaReviewLink=(url,label)=>gbaHttp(url)?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>':'';
const gbaJPCriteria=[['映像','Visuel'],['音楽','Musique'],['快適性＆操作感','Confort et commandes'],['独自性','Originalité'],['難易度・バランス','Difficulté et équilibre'],['ボリューム','Contenu'],['シナリオ','Scénario']];
function gbaJPProfile(c){
 const record=GBA_JP_REVIEW_PROFILES[c.id];if(!record)return '';
 const rows=record.vals?.slice(0,-1).map((v,i)=>({v,jp:gbaJPCriteria[i][0],fr:gbaJPCriteria[i][1]}))||[];
 return '<article class="gba-critique-entry"><h3>Chirimen Yūgidō · Japon · '+record.score+'/100</h3><p class="tiny muted">Test individuel d’époque ou rétrospectif ; voici les notes détaillées publiées par le site, pas une traduction intégrale du test.</p>'+(rows.length?'<div class="gba-review-pair"><div><small>日本語</small><ul>'+rows.map(r=>'<li>'+esc(r.jp)+' : '+r.v+'/10</li>').join('')+'</ul></div><div><small>Français</small><ul>'+rows.map(r=>'<li>'+esc(r.fr)+' : '+r.v+'/10</li>').join('')+'</ul></div></div>':'')+'<p>'+gbaReviewLink(record.url,'Lire le test japonais original')+'</p></article>';
}
function gbaDocumentaryPoints(reception){
 const lang=reception.fr?.text?'fr':reception.en?.text?'en':'';
 if(!lang)return null;
 const doc=reception[lang],text=doc.text,parts=text.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)||[];
 const patterns=lang==='fr'?[/\b(?:salu(?:e|é|ée|és|ées|ent)|appréci(?:e|é|ée|és|ées|ent)|lou(?:e|é|ée|ent)|félicit(?:e|é|ée|ent)|compliment(?:e|é|ent))\b/iu,/\b(?:regrett(?:e|é|ée|ent)|reproch(?:e|é|ée|ent)|critiqu(?:e|é|ée|ent)|déplor(?:e|é|ée|ent)|dénonc(?:e|é|ée|ent))\b/iu]:[/\b(?:praised|commended|applauded|lauded|complimented|highlighted as a strength)\b/i,/\b(?:criticized|criticised|complained|lamented|faulted|disappointed|bemoaned)\b/i];
 const result=[[],[]];
 for(let s of parts){
  s=s.trim();if(s.length<35||s.length>420||/[“”«»"]/.test(s)||/\b(?:but|although|however|while|despite|mais|cependant|toutefois|malgré|not|never|aucun)\b/iu.test(s))continue;
  const flags=patterns.map(r=>r.test(s));if(flags[0]===flags[1])continue;
  const list=result[flags[0]?0:1];if(list.length<10&&!list.includes(s))list.push(s);
 }
 return {lang,source:doc.source,plus:result[0],minus:result[1]};
}

function gbaScoreReception(c,r){
 const kinds=[['mc','Metacritic',100],['gr','GameRankings',100],['ign','IGN',10],['famitsu','Famitsu',40],['chirimen','Chirimen Yūgidō',100]];
 const rows=kinds.filter(([k])=>r[k]&&gbaValidScore(r[k].v)).map(([k,label,max])=>({k,label,max,v:r[k].v,url:r[k].url,n:r[k].v/max*100}));
 const community=[['bangumi','Bangumi',10],['minimap','Minimap',5]].filter(([k])=>r[k]).map(([k,label,max])=>({label,max,v:r[k].v,url:r[k].url}));
 if(!rows.length&&!community.length)return '';
 const words=n=>n>=85?'très favorable':n>=70?'favorable':n>=55?'mitigée':n>=40?'réservée':'défavorable';
 const line=o=>'<li><b>'+esc(o.label)+'</b> : '+score(o.v,'/'+o.max)+' · '+gbaReviewLink(o.url,'Source')+(o.k==='ign'&&/^\/games\/[a-z0-9-]+\/gba-\d+$/i.test(GBA_LOCAL_REVIEW_SCORES[c.id]?.ign?.[1]||'')?' · '+gbaReviewLink('https://www.ign.com'+GBA_LOCAL_REVIEW_SCORES[c.id].ign[1],'Fiche IGN GBA'):'')+'</li>';
 const summary=rows.length===1?'L’évaluation recensée est '+words(rows[0].n)+'.':rows.length>1?'Les notes recensées vont de '+Math.round(Math.min(...rows.map(o=>o.n)))+' à '+Math.round(Math.max(...rows.map(o=>o.n)))+' sur 100 après conversion des barèmes. '+(Math.max(...rows.map(o=>o.n))-Math.min(...rows.map(o=>o.n))>=20?'L’écart entre les évaluations est marqué.':'Les résultats sont relativement proches.'):'Aucune note de presse recensée pour ce titre.';
 return '<article class="gba-critique-entry"><h3>Réception chiffrée</h3><p>'+esc(summary)+'</p>'+(rows.length?'<ul>'+rows.map(line).join('')+'</ul>':'')+(community.length?'<p><b>Avis de joueurs (distincts de la presse)</b></p><ul>'+community.map(line).join('')+'</ul>':'')+'<p class="tiny muted">Lecture des notes archivées, pas un test rédigé. Les agrégateurs peuvent inclure les mêmes publications ; aucune moyenne artificielle n’est calculée.</p></article>';
}
function gbaReviewSearches(c){
 const title=c.localTitles?.NA||c.original||c.title, fr=c.localTitles?.EU||c.title, jp=c.localTitles?.JP||c.title;
 const make=(label,q)=>gbaReviewLink('https://www.google.com/search?q='+encodeURIComponent(q),label);
 const links=[make('Presse francophone','"'+fr+'" GBA test'),make('Presse anglophone','"'+title+'" Game Boy Advance review'),make('Archives GameFAQs','site:gamefaqs.gamespot.com/gba "'+title+'" reviews')];
 if(gbaZones(c).includes('JP'))links.push(make('Presse japonaise','"'+jp+'" ゲームボーイアドバンス レビュー 評価'));
 return '<details class="gba-critique-entry"><summary>Rechercher d’autres tests pour ce jeu</summary><p class="tiny muted">Recherches ciblées, non assimilées à des sources vérifiées.</p><p>'+links.join(' · ')+'</p></details>';
}

function gbaDeepCritiques(c,d={}){
 if(!c)return '';
 const shared=window.GBA_DAILY?.records?.[c.id];
 const sync=shared?.article&&shared.checkedAt?'<p class="tiny muted">Dernière vérification documentaire : '+esc(new Date(shared.checkedAt).toLocaleDateString('fr-FR'))+'</p>':'';
 const record=GBA_DEEP_REVIEWS[c.id]||{reviews:[],plus:[],minus:[]};
 const jp=GBA_JP_REVIEW_PROFILES[c.id];
 const r=gbaCritics(c,d),reception=d.reception||{};
 const reviews=record.reviews.map(x=>'<article class="gba-critique-entry"><h3>'+esc(x.site)+'</h3><p>'+esc(x.fr)+'</p>'+(x.quote&&x.translation?gbaReviewPair(x.quote,x.translation,x.lang):'')+'<p>'+gbaReviewLink(x.url,'Lire la source')+'</p></article>').join('');
 const wiki=['fr','en','ja'].filter(l=>reception[l]?.text&&reception[l]?.source);
 const docPoints=gbaDocumentaryPoints(reception);
 const wikipedia=wiki.length?'<article class="gba-critique-entry"><h3>Réception critique · synthèse documentaire Wikipédia</h3><p class="tiny muted">Extraits de synthèses sous CC BY-SA ; les articles de langues différentes ne sont pas nécessairement des traductions l’un de l’autre.</p><div class="gba-review-pair">'+wiki.map(l=>'<div><small>'+({fr:'Français',en:'English',ja:'日本語'})[l]+'</small>'+euExcerpt(reception[l].text,reception[l].source)+'</div>').join('')+'</div></article>':'';
 const side=(label,items,css)=>'<div class="'+css+'"><h3>'+label+'</h3>'+(items.length?'<ul>'+items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'<p class="muted">Aucun point qualitatif vérifié.</p>')+(items.length<3?'<p class="tiny muted">Moins de trois points documentés : à compléter.</p>':'')+'</div>';
 // Relative score profiles are deliberately separated from qualitative merits/flaws.
 const ranks=jp?.vals?.slice(0,-1).map((v,i)=>({v,i}))||[];
 const best=[...ranks].sort((a,b)=>b.v-a.v||a.i-b.i).slice(0,3),weak=[...ranks].sort((a,b)=>a.v-b.v||b.i-a.i).slice(0,3);
 const rankList=(values)=>'<ul>'+values.map(o=>'<li>'+esc(gbaJPCriteria[o.i][1])+' · '+o.v+'/10</li>').join('')+'</ul>';
 const extracted=docPoints&&(docPoints.plus.length||docPoints.minus.length)&&(record.plus.length<3||record.minus.length<3)?'<details class="gba-critique-entry" open><summary>Repères tirés de la réception critique</summary><p class="tiny muted">Extraits de synthèse Wikipédia repérés automatiquement à partir de formulations explicitement favorables ou défavorables. '+(docPoints.lang==='en'?'Texte anglais disponible ; traduction non vérifiée.':'Texte français.')+' Les cas ambigus sont écartés.</p><div class="gba-review-pair">'+side('Avis favorables',docPoints.plus,'gba-pros')+side('Réserves',docPoints.minus,'gba-cons')+'</div>'+euAttribution(docPoints.source)+'</details>':'';
 const profile=ranks.length>=6&&(!record.plus.length||!record.minus.length)?'<details class="gba-critique-entry"><summary>Repères chiffrés du test japonais</summary><p class="tiny muted">Les trois critères les mieux et les moins bien notés relativement dans ce test. Une note élevée n’est pas un défaut ; les égalités sont possibles.</p><div class="gba-review-pair"><div><h3>Mieux notés</h3>'+rankList(best)+'</div><div><h3>Moins bien notés</h3>'+rankList(weak)+'</div></div></details>':'';
 return '<section class="market panel gba-critique-window" id="gba-critiques"><h2>Critiques</h2>'+sync+(reviews?'<p class="tiny muted">Résumés rédactionnels en français, attribués aux sources ; les courts extraits originaux sont accompagnés de leur traduction.</p>'+reviews:'')+gbaScoreReception(c,r)+gbaJPProfile(c)+wikipedia+(!reviews&&!jp&&!wikipedia?'<p class="muted">'+(d.receptionScan?'Aucun texte critique détaillé vérifié pour cette édition.':'Les critiques documentaires sont recherchées avec les autres informations de la fiche du catalogue.')+'</p>':'')+gbaReviewSearches(c)+'</section><section class="market panel gba-critique-window" id="gba-pros-cons"><h2>Les + / les −</h2><p class="tiny muted">Synthèse des tests consultés ; les points manquants ne sont pas inventés.</p><div class="gba-review-pair gba-pros-cons">'+side('Les +',record.plus,'gba-pros')+side('Les −',record.minus,'gba-cons')+'</div>'+extracted+profile+'</section>';
}

euNavigation();
const params=new URLSearchParams(location.search);
const selected=allGames.find(g=>g.id===params.get('jeu'));
const retiredId=params.get('jeu'),retired=retiredId&&gbaIsRemoved(retiredId)?(overrides[retiredId]||games.find(g=>g.id===retiredId)):null;
const euSelected=GBA_BY_ID.get(params.get('titre')||(retired&&euMatches(retired)));
const zone=GBA_ZONES.includes(params.get('zone'))?params.get('zone'):'';
if(selected&&GBA_BY_ID.get(selected.catalogueId)?.system)classicDetail(GBA_BY_ID.get(selected.catalogueId),gbaPersonalZone(selected));
else if(euSelected?.system)classicDetail(euSelected,zone);
else if(selected)renderDetail(selected);
else if(euSelected)renderEUDetail(euSelected,zone);
else if(params.has('rechercher'))renderAddSearch();
else if(params.has('acheter'))renderGBACatalogue('',true);
else if(params.has('catalogue'))renderGBACatalogue(gbaZoneFromQuery(params.get('catalogue')));
else renderHome();

if(document.querySelector('#eu-grid')||document.querySelector('#q'))app.insertAdjacentHTML('afterbegin',platformMenu());
