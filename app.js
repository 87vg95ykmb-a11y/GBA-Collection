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
function scoreBadges(g){return '<div class="score-chips"><span class="score-chip" title="Metascore GBA">MC <b>'+score(g.metacritic,'')+'</b></span><span class="score-chip" title="GameRankings, archive 2019">GR <b>'+score(g.grScore,'%')+'</b></span></div>'}
function ratings(g){return '<section class="panel ratings"><h2>Accueil critique</h2><div class="ratings-grid"><div><small>Metacritic · critiques</small><strong>'+score(g.metacritic,'/100')+'</strong><p class="tiny muted">'+esc(g.metacriticNote|| (g.metacritic==null?'Aucune note GBA vérifiée':'Metascore GBA'))+'</p>'+(g.metacriticUrl?'<a class="button" href="'+esc(g.metacriticUrl)+'" target="_blank" rel="noopener">Source</a>':'')+'</div><div><small>GameRankings · archive 2019</small><strong>'+score(g.grScore,'%')+'</strong><p class="tiny muted">'+(g.grReviews?g.grReviews+' critiques agrégées':'Aucune note GBA vérifiée')+'</p><a class="button" href="'+grURL+'" target="_blank" rel="noopener">Consulter l’archive</a></div></div>'+(g.ratingsNote?'<p class="notice">'+esc(g.ratingsNote)+'</p>':'')+(g.id==='031'?'<p class="muted">Les deux jeux de cette compilation sont évalués séparément ; aucune moyenne artificielle n’a été créée.</p>':'')+'</section>'}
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
 app.innerHTML='<section class="hero"><div><h1>Ma collection</h1><p class="muted">Les cartouches, leur histoire et leur valeur.</p></div><div class="actions"><a href="?catalogue=eu" class="button">Catalogue Europe</a><button id="add" class="primary">+ Ajouter un jeu</button></div></section><section class="stats"><div class="stat"><small>Références</small><strong>'+allGames.length+'</strong><small>Game Boy Advance</small></div><div class="stat"><small>Total indicatif € (eBay / anciennes estimations)</small><strong>'+money(total)+'</strong><small>'+missing+' sans estimation</small></div><div class="stat"><small>PriceCharting · relevés datés</small><strong>'+usd(pcTotal)+'</strong><small>'+pcObserved+' / '+allGames.length+' références</small></div><div class="stat"><small>Suivi eBay</small><strong>'+observed+' / '+allGames.length+'</strong><small>Avec relevés de prix</small></div></section><p class="notice">PriceCharting (USD) et eBay (EUR) sont deux cotations indépendantes. Les anciens index non datés ne comptent pas dans le total PriceCharting. Les courbes affichent uniquement des observations réelles.</p><div class="controls"><input id="q" placeholder="Rechercher un jeu…" aria-label="Rechercher un jeu"><select id="r" aria-label="Région"><option value="">Toutes régions</option>'+[...new Set(allGames.map(g=>g.region))].map(r=>'<option>'+esc(r)+'</option>').join('')+'</select><select id="genre" aria-label="Genre"><option value="">Tous les genres</option>'+[...new Set(allGames.flatMap(genreOptions))].sort((a,b)=>a.localeCompare(b,'fr')).map(r=>'<option>'+esc(r)+'</option>').join('')+'</select><select id="sort" aria-label="Trier"><option value="title">Titre A–Z</option><option value="pc">Cote PriceCharting décroissante</option><option value="value">Valeur eBay / estimée décroissante</option><option value="mc">Metacritic décroissant</option><option value="gr">GameRankings décroissant</option><option value="year">Année</option></select></div><p class="count" id="count"></p><div class="grid" id="list"></div><details class="panel form-section"><summary>Sauvegarde et partage de mes modifications</summary><p class="muted">Tes ajouts manuels sont enregistrés sur cet appareil. Pour les partager avec ton iPhone, télécharge les fichiers modifiés et remplace-les sur ton hébergement GitHub Pages.</p><div class="actions" style="margin-top:12px"><button id="export-games">Exporter games.js</button><button id="export-prices">Exporter prices.js</button><button id="export-pc">Exporter pricecharting.js</button></div></details><div id="editor"></div>';
 const filters=()=>{let q=clean(document.querySelector('#q').value),r=document.querySelector('#r').value,ge=document.querySelector('#genre').value,s=document.querySelector('#sort').value;let shown=allGames.filter(g=>clean(g.title+' '+(g.ebayQuery||'')+' '+genreOptions(g).join(' ')).includes(q)&&(!r||g.region===r)&&(!ge||genreOptions(g).includes(ge))).sort((a,b)=>s==='pc'?(pcReference(b)?.avg??-1)-(pcReference(a)?.avg??-1):s==='mc'?(b.metacritic??-1)-(a.metacritic??-1):s==='gr'?(b.grScore??-1)-(a.grScore??-1):s==='value'?(value(b)??-1)-(value(a)??-1):s==='year'?a.year-b.year:a.title.localeCompare(b.title,'fr'));document.querySelector('#count').textContent=shown.length+' jeu'+(shown.length!==1?'x':'');document.querySelector('#list').innerHTML=shown.length?shown.map(g=>'<a class="game" href="?jeu='+encodeURIComponent(g.id)+'"><div class="game-media">'+imageMarkup(g)+'</div><div class="game-content"><span class="meta">'+esc(g.region)+' · '+esc(g.year)+' · '+esc(genreTypes(g)[0])+'</span><h2>'+esc(g.title)+'</h2><div class="game-price"><div><strong>'+usd(pcReference(g)?.avg)+'</strong><small>PriceCharting · '+esc(pcLabel(pcReference(g)))+'</small></div>'+chart(g,true,'pc')+'</div><div class="game-price secondary-price"><div><strong>'+money(value(g))+'</strong><small>eBay · '+esc(status(g))+'</small></div>'+chart(g,true)+'</div>'+scoreBadges(g)+'</div></a>').join(''):'<p class="no-results">Aucun jeu ne correspond.</p>'};
 document.querySelectorAll('.controls input,.controls select').forEach(e=>e.addEventListener('input',filters));filters();
 document.querySelector('#add').onclick=()=>editor(null);document.querySelector('#export-games').onclick=exportGames;document.querySelector('#export-prices').onclick=exportPrices;document.querySelector('#export-pc').onclick=exportPC
}
function renderDetail(g){
 const p=latest(g),ps=points(g),hist=ps.slice(-12).reverse();
 app.innerHTML='<a class="back" href="index.html">‹ Retour à la collection</a><section class="detail-head"><div class="panel photo-panel">'+imageMarkup(g)+(g.extraImages||[]).map(x=>'<img loading="lazy" src="'+esc(x)+'" alt="Autre photo de '+esc(g.title)+'">').join('')+'<small>Photographie de la collection'+(g.note?' · '+esc(g.note):'')+'</small></div><div class="info"><span class="meta">GAME BOY ADVANCE · '+esc(g.region)+'</span><h1>'+esc(g.title)+'</h1><div class="synopsis"><h2>Type de jeu</h2>'+genreBadges(g)+'<h2>Synopsis</h2><p>'+esc(g.synopsis||'Synopsis à compléter.')+'</p></div><dl class="fields"><div><dt>Année</dt><dd>'+esc(g.year||'—')+'</dd></div><div><dt>Langue</dt><dd>'+esc(g.language||'À vérifier')+'</dd></div><div><dt>État</dt><dd>'+esc(g.condition)+'</dd></div><div><dt>Référence cartouche</dt><dd>'+esc(g.code||'À renseigner')+'</dd></div><div><dt>Prix d’achat</dt><dd>'+money(g.purchase)+'</dd></div></dl><div class="actions"><button class="primary" id="copy">Copier le lien QR</button><button id="edit">Modifier la fiche</button></div><p class="muted tiny" id="copy-status"></p><div class="actions"><a class="button" href="'+esc(wiki(g))+'" target="_blank" rel="noopener">Wikipédia</a><a class="button" href="'+esc(pricechart(g))+'" target="_blank" rel="noopener">PriceCharting</a></div></div></section>'+ratings(g)+pcMarket(g)+'<section class="market panel"><h2>Cote eBay · cartouche seule</h2><div class="market-top"><div><div class="market-value">'+money(value(g))+'</div><p class="'+trendClass(g)+'">'+esc(trendText(g))+'</p><small>'+ (p?esc(source(p)+' · '+fmtDate(p.date)+' · '+p.count+'/10'):'Ancienne estimation, non vérifiée sur eBay')+'</small>'+(p&&age(p)>7?'<p class="notice">Dernier relevé datant de plus de 7 jours.</p>':'')+'</div><div>'+chart(g)+'</div></div><p class="muted">Moyenne arithmétique des 10 premières annonces comparables, classées par pertinence. Prix affichés hors port, en euros, non prix de vente conclus. Si moins de 10 annonces correspondent, le relevé est partiel.</p><p class="notice">'+(remote.status?.[g.id]?.state==='insufficient'?'Dernière recherche automatique : aucun résultat comparable. Le dernier relevé valide est conservé.':p?'Courbe : jusqu’aux 8 dernières semaines, selon les relevés réellement disponibles.':'Aucun historique eBay n’a encore été relevé. La courbe apparaîtra au fil des relevés.')+'</p><div class="actions"><a class="button primary" href="'+esc(ebay(g))+'" target="_blank" rel="noopener">Voir les annonces eBay</a><a class="button" href="'+esc(sold(g))+'" target="_blank" rel="noopener">Ventes terminées</a></div><details><summary>Enregistrer un relevé manuel</summary><p class="muted">Ouvre eBay, élimine les lots, reproductions, boîtes seules, jeux complets et éditions différentes. Saisis les prix hors port des 10 premières annonces restantes. Tu peux en saisir moins si nécessaire.</p><form id="price-form"><label>Date du relevé<input type="date" id="obs-date" max="'+today()+'" value="'+today()+'" required></label><div class="price-inputs">'+Array.from({length:10},(_,i)=>'<label>Annonce '+(i+1)+'<input type="text" inputmode="decimal" placeholder="€" class="obs-price" aria-label="Prix annonce '+(i+1)+'"></label>').join('')+'</div><button class="primary" type="submit">Calculer et enregistrer</button> <button type="button" id="export-price-detail">Exporter prices.js</button><p class="message" id="obs-message"></p></form></details><details><summary>Historique des relevés ('+ps.length+')</summary>'+(hist.length?'<table class="history"><thead><tr><th>Date</th><th>Moyenne</th><th>Échantillon</th><th>Source</th></tr></thead><tbody>'+hist.map(x=>'<tr><td>'+esc(fmtDate(x.date))+'</td><td>'+money(x.avg)+'</td><td>'+x.count+'/10</td><td>'+esc(source(x))+'</td></tr>').join('')+'</tbody></table>':'<p class="muted">Aucune observation.</p>')+'</details></section><div id="editor"></div>';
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

const EU_CATALOGUE = [
["eu-001","Majesco's Sport Pack","3-in-1 Sports Pack: Paintball Splat! / Dodgeball Dodge This! / Big Alley Bowling",["3-in-1 Sports Pack: Paintball Splat! / Dodgeball Dodge This! / Big Alley Bowling"],2006,2006,"Skyworks Technologies","Majesco"],
["eu-002","007: Everything or Nothing","",["James Bond? 007: Everything or Nothing","007: Quitte ou Double","007: Alles oder Nichts"],2003,2003,"Griptonite Games","Electronic Arts"],
["eu-003","007: Nightfire","",[],2003,2003,"JV Games Inc.","Electronic Arts"],
["eu-004","A Sound of Thunder","",[],2004,2004,"Möbius Entertainment","BAM! Entertainment"],
["eu-005","Ace Combat Advance","",[],2006,2006,"HumanSoft","Namco, Atari Europe"],
["eu-006","Ace Lightning","",[],2002,2002,"Tiertex Design Studios","BBC Multimedia"],
["eu-007","Action Man: Robot Atak","",[],2004,2004,"Magic Pockets","Atari Europe"],
["eu-008","Advance Guardian Heroes","",[],2005,2005,"Treasure Co. Ltd","Ubisoft"],
["eu-009","Advance Wars","",["Game Boy Wars Advance & Game Boy Wars Advance 2"],2002,2002,"Intelligent Systems","Nintendo"],
["eu-010","Advance Wars 2: Black Hole Rising","",[],2003,2003,"Intelligent Systems","Nintendo"],
["eu-011","The Adventures of Jimmy Neutron vs. Jimmy Negatron","",[],2002,null,"HumanSoft","THQ"],
["eu-012","The Adventures of Jimmy Neutron Boy Genius: Attack of the Twonkies","",["Jimmy Neutron un Garçon Génial: L'Attaque des Twonkies"],2004,null,"Tantalus","THQ"],
["eu-013","The Adventures of Jimmy Neutron Boy Genius: Jet Fusion","",[],2003,null,"Helixe","THQ"],
["eu-014","Aero the Acro-Bat: Rascal Rival Revenge","",["Acrobat Kid"],2002,null,"Atomic Planet","Metro3D"],
["eu-015","Agassi Tennis Generation","",[],2003,null,"Aqua Pacific","DreamCatcher Interactive"],
["eu-016","Agent Hugo: Roborumble","",[],2007,2007,"Program-Ace","ITE Media"],
["eu-017","Aggressive Inline","",[],2002,null,"Full Fat","Acclaim Entertainment"],
["eu-018","Deadly Skies","AirForce Delta Storm",["AirForce Delta Storm","Airforce Delta II"],2002,2002,"Mobile21","Konami"],
["eu-019","Total Soccer Manager","Alex Ferguson's Player Manager 2002",["Alex Ferguson's Player Manager 2002","Guy Roux Manager 2002"],2002,2002,"Exient Entertainment","Ubi Soft"],
["eu-020","Alex Rider: Stormbreaker","",[],2006,2006,"Razorback Developments","THQ"],
["eu-021","Alienators: Evolution Continues","",[],2001,null,"Digital Eclipse","Activision"],
["eu-022","Alien Hominid","",[],2006,2006,"Tuna","Zoo Digital Publishing"],
["eu-023","Razbitume! — Restez Branches!","All Grown Up!: Express Yourself",["All Grown Up!: Express Yourself"],2004,null,"Altron","THQ"],
["eu-024","Altered Beast: Guardian of the Realms","",[],2002,null,"3d6 Games","Sega / THQ"],
["eu-025","Super Black Bass Advance","American Bass Challenge",["American Bass Challenge"],2001,null,"Starfish","Ubi Soft"],
["eu-026","Pop Idol","American Idol",["American Idol","Deutschland sucht den Superstar"],2003,null,"Rockstar Leeds","Codemasters"],
["eu-027","An American Tail: Fievel's Gold Rush","",["Fievel et le Trésor Perdu","Feivel der Mauswanderer und der Verborgene Schatz"],2002,null,"Hokus-Pokus","Conspiracy Entertainment"],
["eu-028","Animal Snap: Rescue Them 2 by 2","",[],2003,null,"Awesome Developments","Ignition Entertainment"],
["eu-029","Animaniacs: Lights, Camera, Action!","",[],2005,2005,"Warthog","Ignition Entertainment"],
["eu-030","The Ant Bully","",["Lucas Fourmi Malgré Lui"],2006,null,"Artificial Mind and Movement","Midway Games"],
["eu-031","Antz Extreme Racing","",["Fourmiz Extreme Racing"],2002,null,"Magic Pockets","Light & Shadow Production"],
["eu-032","Army Men Advance","",[],2001,null,"DC Studios","The 3DO Company"],
["eu-033","Army Men: Operation Green","",[],2001,null,"Pocket Studios","The 3DO Company"],
["eu-034","Around the World in 80 Days","",["Le Tour du Monde en 80 Jours"],2004,null,"Saffire","Hip Games"],
["eu-035","Arthur and The Minimoys","Arthur and the Invisibles",["Arthur and the Invisibles","Arthur et Les Minimoys","Arthur e il Popolo dei Minimei"],2007,null,"Mistic Software","Atari Europe"],
["eu-036","Asterix & Obelix: Bash Them All!","",["Asterix & Obelix: Paf! Par Toutatis!","Asterix & Obelix: Jetzt Geht's Rund!"],2002,2002,"Bit Managers","Infogrames Europe"],
["eu-037","Asterix & Obelix XXL","",[],2004,2004,"V3D Production","Atari Europe"],
["eu-038","Asteroids / Pong / Yars' Revenge","",[],2005,null,"ECI Interactive","DSI Games"],
["eu-039","Astro Boy: Omega Factor","",["Astro Boy: Tetsuwan Atom"],2003,null,"Hitmaker","Sega"],
["eu-040","Atari Anniversary Advance","",[],2003,2003,"Digital Eclipse","Infogrames"],
["eu-041","Atomic Betty","",[],2005,null,"Big Blue Bubble","Namco\nAtari Europe"],
["eu-042","ATV: Quad Power Racing","",[],2002,null,"Climax","Acclaim Entertainment"],
["eu-043","ATV: Thunder Ridge Riders","",[],2006,null,"SkyRiver Studios","DSI Games"],
["eu-044","Avatar: The Legend of Aang","Avatar: The Last Airbender",["Avatar: The Last Airbender","Avatar: Le Dernier Maître de l'Air","Avatar: Der Herr der Elemente"],2006,null,"Halfbrick","THQ"],
["eu-045","Avatar: The Legend of Aang - The Burning Earth","Avatar: The Last Airbender – The Burning Earth",["Avatar: The Last Airbender – The Burning Earth","Avatar: Der Herr der Elemente - Die Erde Brennt"],2007,null,"Halfbrick","THQ"],
["eu-046","Babar: To the Rescue","",["Babar à la rescousse"],2006,null,"Sirius Software","The Game Factory"],
["eu-047","Back to Stone","",[],2006,null,"Hidden Floor","Q3 Entertainment ^{NA} / Neko Entertainment ^{PAL}"],
["eu-048","Back Track","",[],2001,2001,"JV Games","Telegames"],
["eu-049","Baldur's Gate: Dark Alliance","",[],2004,null,"Magic Pockets","Destination Software"],
["eu-050","Ecks vs. Sever II: Ballistic","Ballistic: Ecks vs. Sever",["Ballistic: Ecks vs. Sever"],2002,null,"Crawfish Int.","BAM! Entertainment"],
["eu-051","Banjo-Kazooie: Grunty's Revenge","",["Banjo-Kazooie: La Revanche de Grunty","Banjo-Kazooie: Grunty's Rache","Banjo-Kazooie: La Venganza de Grunty","La vendetta di Grunty"],2003,2003,"Rare","THQ"],
["eu-052","Banjo-Pilot","",[],2005,2005,"Rare","THQ"],
["eu-053","Barbie and the Magic of Pegasus","",[],2005,null,"WayForward","Vivendi Universal Games"],
["eu-054","Barbie as the Princess and the Pauper","",[],2004,null,"WayForward","Vivendi Universal Games"],
["eu-055","The Barbie Diaries: High School Mystery","",[],2006,null,"Gorilla Systems","Activision"],
["eu-056","Barbie in the 12 Dancing Princesses","",["Barbie au Bal des 12 Dancing Princesses","Barbie in die 12 Tanzenden Prinzessinnen"],2007,null,"WayForward","Activision"],
["eu-057","Barbie Horse Adventures: The Big Race","Barbie Software - Horse Adventures: Blue Ribbon Race",["Barbie Software - Horse Adventures: Blue Ribbon Race","Barbie Pferdeabenteuer: Das große Reitturnier"],2003,null,"Möbius Entertainment","Vivendi Universal Games"],
["eu-058","Barbie Software: Groovy Games","",[],2002,null,"Digital Illusions","Vivendi Universal Games"],
["eu-059","Nickelodeon Barnyard","Barnyard",["Barnyard","La Ferme en Folie","El Corral","Barnyard Il Cortile"],2006,null,"Halfbrick Studios","THQ"],
["eu-060","Batman Begins","",[],2005,null,"Vicarious Visions","EA Games"],
["eu-061","Batman: Vengeance","",[],2001,null,"Ubi Soft Montreal","Ubi Soft"],
["eu-062","BattleBots: Beyond the BattleBox","",[],2003,2003,"Cave Barn","Majesco ^{NA}\nVivendi Universal Games ^{PAL}"],
["eu-063","The Bee Game","",["Die Biene Maja: Klatschmohnwiese in Gefahr"],2007,null,"Independent Arts","Midway"],
["eu-064","Beyblade: G-Revolution","",[],2004,null,"Full Fat","Atari"],
["eu-065","Beyblade VForce: Ultimate Blader Jam","",[],2003,null,"Full Fat","Atari"],
["eu-066","Bibi Blocksberg: Der Magische Hexenkreis","",[],2005,2005,"Morgen Studios","Kiddinx"],
["eu-067","Bibi und Tina: Ferien auf dem Martinshof","",[],2006,2006,"Morgen Studios","Kiddinx"],
["eu-068","Big Mutha Truckers","",[],2005,null,"Raylight Studios","Destination Software ^{NA}\nZoo Digital Publishing ^{PAL}"],
["eu-069","Bionicle","",[],2003,2003,"Möbius Entertainment","THQ"],
["eu-070","Bionicle Heroes","",[],2006,2006,"Amaze Entertainment","Eidos Interactive"],
["eu-071","Bionicle: Matoran Adventures","",[],2002,2002,"Argonaut Games","Electronic Arts\nLego Interactive"],
["eu-072","Bionicle: Maze of Shadows","",[],2005,null,"Razorback Developments","THQ"],
["eu-073","Black Belt Challenge","",[],2002,2002,"Lost Boys","Xicat Interactive"],
["eu-074","Blackthorne","",[],2003,null,"Mass Media Inc.","Blizzard Entertainment"],
["eu-075","Board Game Classics: Chess & Draughts & Backgammon","Board Game Classics",["Board Game Classics"],2005,null,"Black Lantern Studios","DSI Games ^{NA}\nZoo Digital Publishing ^{PAL}"],
["eu-076","Boktai: The Sun is in Your Hand","",["Bokura no Taiyō"],2004,2004,"Hideo Kojima Production","Konami"],
["eu-077","Boktai 2: Solar Boy Django","",["Zoku Bokura no Taiyō Taiyō Shōnen Jango"],2005,2005,"Hideo Kojima Production","Konami"],
["eu-078","Bomberman Max 2: Blue Advance","",["Bomberman Max 2: Bomberman Version"],2003,2003,"Hudson Soft","Hudson Soft ^{JP}\nMajesco ^{NA}\nVivendi Universal Games ^{PAL}"],
["eu-079","Bomberman Max 2: Red Advance","",["Bomberman Max 2: Max Version"],2003,2003,"Hudson Soft","Hudson Soft ^{JP}\nMajesco ^{NA}\nVivendi Universal Games ^{PAL}"],
["eu-080","Bomberman Tournament","",["Bomberman Story"],2001,2001,"Hudson Soft","Hudson Soft ^{JP}\nActivision ^{NA, PAL}"],
["eu-081","Boulder Dash EX","",[],2003,2003,"Vision Works","Kemco"],
["eu-082","Boxing Fever","",[],2002,2002,"Digital Fiction","Majesco"],
["eu-083","Bratz","",[],2003,null,"DC Studios","Ubi Soft"],
["eu-084","Bratz Babyz","",[],2006,null,"Barking Lizards","THQ"],
["eu-085","Bratz: Forever Diamondz","",[],2006,null,"Barking Lizards","THQ"],
["eu-086","Bratz: Rock Angelz","",[],2005,null,"Altron","THQ"],
["eu-087","Bratz: The Movie","",[],2007,2007,"Barking Lizards","THQ"],
["eu-088","Breath of Fire","",["Breath of Fire: Ryuu no Senshi"],2001,2001,"Capcom","Capcom^{JP, NA}\nUbi Soft ^{PAL}"],
["eu-089","Breath of Fire II","",["Breath of Fire II: Shimei no Ko"],2002,2002,"Capcom","Capcom^{JP, NA}\nUbi Soft ^{PAL}"],
["eu-090","Britney's Dance Beat","",[],2002,2002,"Art","THQ"],
["eu-091","Broken Sword: The Shadow of the Templars","",["Broken Sword: Les Chevaliers de Baphomet"],2002,null,"Revolution Software","BAM! Entertainment"],
["eu-092","Bruce Lee: Return of the Legend","",[],2003,null,"Vicarious Visions","Universal Interactive"],
["eu-093","Bubble Bobble Old & New","",[],2002,null,"Taito Corporation","Media Kite ^{JP}\nEmpire Interactive ^{NA, PAL}"],
["eu-094","Buffy the Vampire Slayer: Wrath of the Darkhul King","",["Buffy Contre les Vampires: La Colère de Darkhul","Buffy im Bann der Daemonen: Koenig Darkhuls Zorn"],2003,null,"Natsume Co., Ltd.","THQ"],
["eu-095","Butt-Ugly Martians: B.K.M. Battles","",[],2002,null,"Runecraft","Vivendi Universal Games"],
["eu-096","Cabbage Patch Kids: The Patch Puppy Rescue","",[],2006,null,"1st Playable Productions","D3Publisher"],
["eu-097","Cabela's Big Game Hunter 2005 Adventures","",[],2004,null,"Torus Games","Activision Value"],
["eu-098","Caesars Palace Advance: Millennium Gold Edition","",[],2002,2002,"","Majesco"],
["eu-099","Camp Lazlo: Leaky Lake Games","",[],2006,null,"Collision Studios","Crave Entertainment"],
["eu-100","Candy Land / Chutes and Ladders / Original Memory Game","",[],2006,2006,"Black Lantern Studios","Destination Software"],
["eu-101","Care Bears: Care Quest","",["Les Bisounours: Mission Câlins"],2005,null,"Sirius Games","The Game Factory"],
["eu-102","Carrera Power Slide","",[],2003,2003,"Tiertex Design Studios","Stadlbauer"],
["eu-103","Cars","",["Cars: Motori Ruggenti"],2006,null,"Helixe","THQ"],
["eu-104","Cars Mater-National Championship","",["Cars: La Coupe Internationale de Martin"],2007,null,"Tantalus","THQ"],
["eu-105","Casper","",[],2002,null,"Planet Interactive","Microïds"],
["eu-106","Castlevania: Aria of Sorrow","",["Castlevania: Akatsuki no Minuet"],2003,2003,"KCEK","Konami"],
["eu-107","Castlevania","Castlevania: Circle of the Moon",["Castlevania: Circle of the Moon","Akumajou Dracula: Circle of the Moon"],2001,2001,"KCEK","Konami"],
["eu-108","Castlevania: Harmony of Dissonance","",["Castlevania: Byakuya no Conserto"],2002,2002,"KCEK","Konami"],
["eu-109","Catwoman","",[],2004,2004,"Magic Pockets","EA Games"],
["eu-110","Catz","",["Nakayoshi Pet Advance Series 3: Kawaii Koneko"],2006,null,"MTO / Powerhead Games ^{NA, PAL}","Ubisoft ^{NA, PAL}, MTO ^{JP}"],
["eu-111","Centipede / Breakout / Warlords","",[],2005,null,"Epicenter Interactive","DSI Games"],
["eu-112","Charlie and the Chocolate Factory","",["Charlie et la Chocolaterie"],2005,null,"High Voltage Software","Global Star Software"],
["eu-113","Charlotte's Web","",["Le Petit Monde de Charlotte","Schweinchen Wilbur und seine Freunde","La Telaraña de Carlota","Le Tela di Carlotta"],2006,null,"Backbone Entertainment","Sega"],
["eu-114","Chessmaster","",[],2002,2002,"Ubisoft","Ubisoft"],
["eu-115","Chicken Shoot","",[],2005,null,"FrontLine Studios","Destination Software"],
["eu-116","Chicken Shoot 2","",[],2006,null,"FrontLine Studios","Destination Software"],
["eu-117","The Chronicles of Narnia: The Lion, the Witch and the Wardrobe","",["Le Monde de Narnia Chapitre 1: Le Lion, la Sorcière Blanche et l'Armoire Magique","Die Chroniken von Narnia: Der König von Narnia","Las Crónicas de Narnia: El León, la Bruja y El Ropero","Le Cronache Di Narnia: Il Leone, La Strega e L'armadio","De Kronieken van Narnia: De leeuw, de heks en de kleerkast"],2005,null,"Amaze Entertainment","Buena Vista Games"],
["eu-118","ChuChu Rocket!","",[],2001,2001,"Sonic Team","Sega"],
["eu-119","NES Classics: Bomberman","Classic NES Series: Bomberman",["Classic NES Series: Bomberman","Famicom Mini: Bomberman"],2004,2004,"Hudson Soft","Nintendo"],
["eu-120","NES Classics: Castlevania","Classic NES Series: Castlevania",["Classic NES Series: Castlevania","Famicom Mini: Akumajou Dracula"],2005,2005,"Konami","Nintendo"],
["eu-121","NES Classics: Donkey Kong","Classic NES Series: Donkey Kong",["Classic NES Series: Donkey Kong","Famicom Mini: Donkey Kong"],2004,2004,"Nintendo","Nintendo"],
["eu-122","NES Classics: Dr. Mario","Classic NES Series: Dr. Mario",["Classic NES Series: Dr. Mario","Famicom Mini: Dr. Mario"],2005,2005,"Nintendo","Nintendo"],
["eu-123","NES Classics: Excitebike","Classic NES Series: Excitebike",["Classic NES Series: Excitebike","Famicom Mini: Excitebike"],2004,2004,"Nintendo","Nintendo"],
["eu-124","NES Classics: Ice Climber","Classic NES Series: Ice Climber",["Classic NES Series: Ice Climber","Famicom Mini: Ice Climber"],2004,2004,"Nintendo","Nintendo"],
["eu-125","NES Classics: The Legend of Zelda","Classic NES Series: The Legend of Zelda",["Classic NES Series: The Legend of Zelda","Famicom Mini: Zelda no Densetsu"],2004,2004,"Nintendo","Nintendo"],
["eu-126","NES Classics: Metroid","Classic NES Series: Metroid",["Classic NES Series: Metroid","Famicom Mini: Metroid"],2005,2005,"Nintendo","Nintendo"],
["eu-127","NES Classics: Pac-Man","Classic NES Series: Pac-Man",["Classic NES Series: Pac-Man","Famicom Mini: Pac-Man"],2004,2004,"Namco","Nintendo"],
["eu-128","NES Classics: Super Mario Bros.","Classic NES Series: Super Mario Bros.",["Classic NES Series: Super Mario Bros.","Famicom Mini: Super Mario Bros."],2004,2004,"Nintendo","Nintendo"],
["eu-129","NES Classics: Xevious","Classic NES Series: Xevious",["Classic NES Series: Xevious","Famicom Mini: Xevious"],2004,2004,"Namco","Nintendo"],
["eu-130","NES Classics: Zelda II: The Adventure of Link","Classic NES Series: Zelda II: The Adventure of Link",["Classic NES Series: Zelda II: The Adventure of Link","Famicom Mini: The Legend of Zelda 2: Link no Bouken"],2005,2005,"Nintendo","Nintendo"],
["eu-131","Cocoto Kart Racer","",[],2005,2005,"Neko Entertainment","Bigben Interactive"],
["eu-132","Cocoto Platform Jumper","",[],2007,2007,"Neko Entertainment","Bigben Interactive"],
["eu-133","Colin McRae Rally 2.0","",[],2002,null,"Spellbound","Ubi Soft"],
["eu-134","Columns Crown","",[],2001,2001,"Wow Entertainment","Sega, THQ"],
["eu-135","Comix Zone","",[],2002,2002,"Virtucraft","Sega"],
["eu-136","Contra Advance: The Alien Wars EX","",["Contra: Hard Spirits"],2002,null,"TOSE","Konami"],
["eu-137","Crash Bandicoot XS","Crash Bandicoot: The Huge Adventure",["Crash Bandicoot: The Huge Adventure","Crash Bandicoot Advance"],2002,2002,"Vicarious Visions","Universal Interactive\n  * JP: Konami"],
["eu-138","Crash Bandicoot 2: N-Tranced","",["Crash Bandicoot Advance 2: Guru Guru Sai Min Dai Panic!"],2003,2003,"Vicarious Visions","Universal Interactive\n  * JP: Konami"],
["eu-139","Crash Bandicoot: Fusion","Crash Bandicoot Purple: Ripto's Rampage",["Crash Bandicoot Purple: Ripto's Rampage","Crash Bandicoot Advance: Wakuwaku Tomodachi Daisakusen!"],2004,2004,"Vicarious Visions","Vivendi Universal Games"],
["eu-140","Crash Nitro Kart","",["Crash Bandicoot: Bakusou! Nitro Kart"],2003,2003,"Vicarious Visions","Universal Interactive\n  * JP: Konami"],
["eu-141","Crash of the Titans","",[],2007,null,"Amaze Entertainment","Vivendi Games"],
["eu-142","Crayon Shin-Chan: Arashi no Yobu Cinema-Land no Daibouken!","",["Shinchan: Aventuras en Cineland"],2005,2005,"Inti Creates","Banpresto, Atari Europe"],
["eu-143","Crayon Shin-Chan: Densetsu o Yobu Omake no To Shukkugaan!","",["Shinchan contra los muñecos de Shock Gahn"],2006,null,"Inti Creates","Banpresto, Atari Europe"],
["eu-144","Crazy Frog Racer","",[],2005,2005,"Neko Entertainment","Digital Jesters"],
["eu-145","Crazy Chase","",[],2002,null,"Kemco","Kemco"],
["eu-146","Crazy Taxi: Catch a Ride","",[],2003,null,"Graphic State","Sega, THQ"],
["eu-147","Creatures","",[],2002,2002,"Elo Interactive","Swing! Deutschland"],
["eu-148","Crouching Tiger, Hidden Dragon","",[],2003,null,"Ubisoft Shanghai","Ubisoft"],
["eu-149","Cruis'n Velocity","",[],2001,null,"Graphic State","Midway Games"],
["eu-150","CT Special Forces","",[],2002,null,"Light & Shadow Production","Light & Shadow Production"],
["eu-151","CT Special Forces 2: Back to Hell","CT Special Forces 2: Back in the Trenches",["CT Special Forces 2: Back in the Trenches"],2003,null,"Light and Shadow Productions","Hip Interactive"],
["eu-152","CT Special Forces 3: Bioterror","",[],2004,2004,"Light & Shadow Production","Light & Shadow Production"],
["eu-153","Curious George","",["Georges le Petit Curieux"],2006,null,"Torus Games","Namco, Electronic Arts"],
["eu-154","Danny Phantom: The Ultimate Enemy","",["Danny Fantome: L'Ultime Ennemi"],2005,null,"Altron","THQ"],
["eu-155","Danny Phantom: Urban Jungle","",["Danny Phantom: Dschungelstadt"],2006,null,"Altron","THQ"],
["eu-156","Daredevil","",[],2003,null,"Griptonite Games","BAM! Entertainment"],
["eu-157","Dark Arena","",[],2002,null,"Graphic State","Majesco"],
["eu-158","Dave Mirra Freestyle BMX 2","",[],2003,null,"Full Fat","Acclaim Entertainment"],
["eu-159","Dave Mirra Freestyle BMX 3","",[],2004,null,"Full Fat","Acclaim Entertainment"],
["eu-160","David Beckham Soccer","",[],2002,null,"Yoyo Entertainment","Rage Software"],
["eu-161","Davis Cup Tennis","",[],2002,2002,"Hokus Pokus Games","Ubi Soft"],
["eu-162","Dead to Rights","",[],2004,null,"Torus Games","Namco, Zoo Digital Publishing"],
["eu-163","Defender: For All Mankind","Defender",["Defender"],2003,2003,"Outlook Entertainment","Midway Games"],
["eu-164","Defender of the Crown","",[],2004,2004,"Crawfish Interactive","Metro3D"],
["eu-165","Demon Driver: Time to Burn Rubber","",[],2003,2003,"AIA USA","Majesco"],
["eu-166","Denki Blocks!","",[],2001,null,"Rage Software","Rage Software / Majesco / Global A"],
["eu-167","Dexter's Laboratory: Chess Challenge","",[],2002,null,"Virtucraft","Bam Entertainment"],
["eu-168","Dexter's Laboratory: Deesaster Strikes!","",[],2001,null,"Virtucraft","BAM! Entertainment"],
["eu-169","Digimon Battle Spirit","",[],2003,null,"Dimps","Bandai"],
["eu-170","Digimon Battle Spirit 2","",[],2004,2004,"Dimps","Bandai"],
["eu-171","Digimon Racing","",[],2004,null,"Griptonite Games","Bandai"],
["eu-172","Dinotopia: The Timestone Pirates","",[],2002,null,"RFX Interactive","TDK Mediactive"],
["eu-173","Disney Princess","",["Disney Princesse","Disney Prinzessinnen","Disney Princesas","Disney Principesse"],2003,null,"Art","Disney Interactive, THQ"],
["eu-174","Disney's Princess Royal Adventure","",["Disney Princesses: Aventures Enchantées","Disney Prinzessinnen: Königliches Abenteuer"],2006,null,"HumanSoft","Buena Vista Games"],
["eu-175","Disney Sports Basketball","",[],2002,null,"Konami","Konami"],
["eu-176","Disney Sports Motocross","",[],2002,null,"Konami","Konami"],
["eu-177","Disney Sports Skateboarding","",[],2002,null,"Konami","Konami"],
["eu-178","Disney Sports Snowboarding","",[],2002,null,"Konami","Konami"],
["eu-179","Disney Sports Football","Disney Sports Soccer",["Disney Sports Soccer"],2002,null,"Konami","Konami"],
["eu-180","Disney's Aladdin","",[],2004,null,"Capcom","Capcom"],
["eu-181","Disney's American Dragon: Jake Long - Rise of the Huntsclan","",[],2006,null,"WayForward","Buena Vista Games"],
["eu-182","Disney's Atlantis: The Lost Empire","",["Atlantide: L'Empire Perdu","Atlantis: Das Geheimnis der verlorenen Stadt"],2001,null,"3d6 Games","THQ"],
["eu-183","Disney's Brother Bear","",["Disney's Frère des Ours","Disney's Bären Brüder","Disney Hermano Oso","Disney Koda Fratello Orso"],2003,null,"Vicarious Visions","Disney Interactive, THQ"],
["eu-184","Disney's Chicken Little","",["Disneys Himmel und Huhn"],2005,null,"Artificial Mind and Movement","Buena Vista Games"],
["eu-185","Disney's Cinderella: Magical Dreams","",["Disney Cendrillon: Le Bal Enchanté","Disneys Cinderella: Zauberhafte Träume","Disney La Cenicienta: Sueños Mágicos","Disney Cenerentola: Il Sogno si Avvera!"],2005,null,"DC Studios","Buena Vista Games"],
["eu-186","Disney's Extreme Skate Adventure","",[],2003,null,"Vicarious Visions","Activision"],
["eu-187","Disney's Herbie: Fully Loaded","",[],2005,null,"Climax","Buena Vista Games"],
["eu-188","Disney's Home on the Range","Disney Presents Home on the Range",["Disney La Ferme se Rebelle","Disney Zafarrancho en el Rancho"],2004,null,"Artificial Mind and Movement","Disney Interactive, Buena Vista Games"],
["eu-189","Disney's Kim Possible","Disney's Kim Possible: Revenge of Monkey Fist",["Disney's Kim Possible: Revenge of Monkey Fist","Disney's Kim Possible: Monkey Fist's Rache"],2003,2003,"Digital Eclipse","Disney Interactive, THQ"],
["eu-190","Disney's Kim Possible 2: Drakken's Demise","",["Disney's Kim Possible","Disneys Kim Possible: Dr. Drakkens Untergang","Disney Kim Possible: Contra el Doctor Drakken"],2006,2006,"Artificial Mind and Movement","Buena Vista Games ^{NA, PAL} / D3 Publisher ^{JP}"],
["eu-191","Disney's Lilo & Stitch","",[],2002,null,"Digital Eclipse","Disney Interactive, Ubi Soft"],
["eu-192","Disney's Lilo & Stitch 2","Disney's Lilo & Stitch 2: Hämsterviel Havoc",["Disney's Lilo & Stitch 2: Hämsterviel Havoc","Disney's Lilo and Stitch"],2004,null,"Firemint","Disney Interactive, Buena Vista Games"],
["eu-193","Disney's Little Einsteins","",[],2006,null,"InLight Entertainment","Buena Vista Games"],
["eu-194","Disney's The Lion King","Disney's The Lion King 1 1⁄2",["Disney's The Lion King 1 1⁄2","Disney Le Roi Lion","Disneys Der König der Löwen","Disney El Rey Leon","Disney Il Re Leone"],2003,null,"Vicarious Visions","Disney Interactive, THQ"],
["eu-195","Disney's The Jungle Book 2","Disney's The Jungle Book",["Disney's The Jungle Book","Le Livre de la Jungle 2","Disneys Das Dschungelbuch 2","Disney el Libro de la Selva 2","Disney Il Libro Della Giungla 2"],2003,null,"Visual Impact","Ubi Soft"],
["eu-196","Disney's Magical Quest Starring Mickey & Minnie","",["Disney's Mickey to Minnie no Magical Quest"],2002,null,"Capcom, Nintendo","Nintendo"],
["eu-197","Disney's Magical Quest 2 Starring Mickey and Minnie","",["Disney's Mickey to Minnie no Magical Quest 2"],2003,null,"Capcom","Capcom"],
["eu-198","Disney's Magical Quest 3 Starring Mickey & Donald","",["Disney's Mickey to Donald no Magical Quest 3"],2005,null,"Klein Computer Entertainment","Capcom"],
["eu-199","Disney's Party","",["Mickey no Pocket Resort"],2003,null,"Jupiter","Tomy, Electronic Arts"],
["eu-200","Disney's Peter Pan: Return to Never Land","",["Peter Pan: Retour au Pays Imaginaire","Disneys Peter Pan: Neue Abenteuer in Nimmerland","Disney Peter Pan: Regreso al País de Nunca Jamás","Disney Peter Pan: Ritorno all Isola che Non c'è","Peter Pan: Terug naar Nooitgedachtland"],2002,null,"Crawfish Interactive","Disney Interactive, Ubi Soft"],
["eu-201","Disney's Tarzan: Return to the Jungle","",["Tarzan: L'Appel de la Jungle","Tarzan: Rüeckkehr in den Dschungel"],2002,null,"Digital Eclipse","Activision"],
["eu-202","Disney's The Little Mermaid: Magic in Two Kingdoms","",["La Petite Sirene: Aventure Magique entre Terre et Mer","Arielle die Meerjungfrau: Ein Meer voller Abenteuer","Disney La Sirenita: Dos Reinos Mágicos","La Sirenetta: Due Mondi di Magia","Disney's De Kleine Zeemeermin: Magie in Twee Werelden"],2006,null,"Gorilla Systems","Buena Vista Games"],
["eu-203","Disney La Planète au trésor","Disney's Treasure Planet",["Disney's Treasure Planet","Disneys Der Schatzplanet","Disney El Planeta del tesoro","Disney Il Pianeta del Tesoro","Disney's Piratenplaneet: De Schat van Kapitein Flint"],2002,null,"Bizarre Creations","Disney Interactive. Ubi Soft"],
["eu-204","DK: King of Swing","",["Bura Bura Donkey"],2005,2005,"Paon","Nintendo"],
["eu-205","Dogz","",["Kawaii Koinu: Wonderful"],2005,2005,"MTO","Ubisoft ^{NA, PAL}, MTO ^{JP}"],
["eu-206","Dogz 2","",[],2007,null,"MTO","Ubisoft"],
["eu-207","Dogz Fashion","",["Oshare Wanko"],2005,null,"MTO","Ubisoft"],
["eu-208","Dokapon: Monster Hunter!","Dokapon: Monster Hunter",["Dokapon: Monster Hunter","Dokapon-Q: Monster Hunter!"],2002,2002,"Asmik Ace Entertainment, Inc","AIA"],
["eu-209","Donald Duck Advance","",["Paperino Advance","Pato Donald Advance"],2001,null,"Ubi Soft Shanghai","Ubi Soft"],
["eu-210","Donkey Kong Country","",["Super Donkey Kong"],2003,2003,"Rare","Nintendo"],
["eu-211","Donkey Kong Country 2","",["Super Donkey Kong 2"],2004,2004,"Rare","Nintendo"],
["eu-212","Donkey Kong Country 3","",["Super Donkey Kong 3"],2005,2005,"Rare","Nintendo"],
["eu-213","Doom","",[],2001,null,"David A. Palmer Productions","Activision"],
["eu-214","Doom II: Hell on Earth","",[],2002,null,"Torus Games","Activision"],
["eu-215","Dora the Explorer: Super Star Adventures","",["Dora L'exploratrice - Les aventures des super étoiles","Dora the Explorer: Superster Avonturen"],2004,null,"ImaginEngine","Global Star Software ^{NA}\nThe Game Factory ^{PAL}"],
["eu-216","Downforce","",[],2002,2002,"Karma Studios","Titus Interactive"],
["eu-217","Dr. Mario & Puzzle League","",["Dr. Mario & Panel de Pon"],2005,2005,"Intelligent Systems Nintendo","Nintendo"],
["eu-218","Dr. Muto","",[],2002,2002,"Digital Eclipse","Midway"],
["eu-219","The Cat in the Hat","Dr. Seuss' The Cat in the Hat",["Dr. Seuss' The Cat in the Hat"],2004,2004,"Digital Eclipse","Vivendi Universal Games"],
["eu-220","Dr. Sudoku","",["Minna no Soft Series: Numpla Advance"],2006,null,"Success","Success, Mastiff, 505 GameStreet"],
["eu-221","Dragon Ball: Advanced Adventure","",[],2004,null,"Dimps","Atari, Bandai, Banpresto"],
["eu-222","Dragon Ball Z: The Legacy of Goku","",["Dragon Ball Z: L'Héritage de Goku","Dragon Ball Z: Das Erbe von Goku","Dragon Ball Z: El Legado del Goku","Dragon Ball Z: Il Destino di Goku"],2002,null,"Webfoot","Infogrames"],
["eu-223","Dragon Ball Z: The Legacy of Goku II","",["Dragon Ball Z: L'Héritage de Goku II","Dragon Ball Z: Das Erbe von Goku II","Dragon Ball Z: El Legado del Goku II","Dragon Ball Z: Il Destino di Goku II"],2003,null,"Webfoot","Atari, Infogrames"],
["eu-224","Dragon Ball Z: Supersonic Warriors","",["Dragon Ball Z: Bukuu Tougeki","Dragon Ball Z: Moogongtoogeuk"],2004,null,"Arc System Works","Atari, Bandai, Banpresto"],
["eu-225","Dragon Ball Z: Taiketsu","",[],2004,null,"Webfoot","Atari, Bandai"],
["eu-226","Dragon's Rock","",["Dragon's Rock: Drachenfels"],2006,2006,"Independent Arts","East Entertainment Media"],
["eu-227","Driv3r","",[],2005,null,"V3D Production","Atari"],
["eu-228","Driven","",[],2001,2001,"Crawfish Interactive","BAM! Entertainment"],
["eu-229","Driver 2 Advance","",[],2002,null,"Sennari Interactive","Infogrames"],
["eu-230","Drome Racers","",[],2003,2003,"Möbius Entertainment","THQ"],
["eu-231","Droopy's Tennis Open","",[],2002,2002,"Bit Managers","Light & Shadow production"],
["eu-232","Duel Masters: Kaijudo Showdown","",[],2004,null,"Mistic Software","Atari"],
["eu-233","Duel Masters: Sempai Legends","",[],2004,null,"Mistic Software","Atari"],
["eu-234","Duel Masters: Shadow of the Code","",[],2004,2004,"Mistic Software","Atari"],
["eu-235","Duke Nukem Advance","",[],2002,null,"Torus Games","Take-Two Interactive"],
["eu-236","Dungeons & Dragons: Eye of the Beholder","",[],2002,null,"Pronto Games","Infogrames"],
["eu-237","Dynasty Warriors Advance","",["Shin Sangoku Musou Advance"],2005,null,"TOSE","Koei"],
["eu-238","Earthworm Jim","",[],2001,null,"Game Titan","Majesco"],
["eu-239","Earthworm Jim 2","",[],2002,null,"Super Empire","Majesco"],
["eu-240","Ecks vs. Sever","",[],2001,null,"Crawfish Interactive","Bam Entertainment"],
["eu-241","Ed, Edd n Eddy: Jawbreakers!","",[],2003,null,"Crawfish Interactive","BAM! Entertainment"],
["eu-242","Ed, Edd n Eddy: The Mis-Edventures","",[],2005,null,"Artificial Mind and Movement","Midway Games"],
["eu-243","Eggo Mania","Egg Mania: Eggstreme Madness",["Egg Mania: Eggstreme Madness","Tsukande! Mawashite! Dossun Pazuru Eggo Mania"],2002,null,"HotGen","Kemco"],
["eu-244","Elf: The Movie","",[],2005,2005,"HumanSoft","Crave Entertainment, Play It! Ltd."],
["eu-245","Eragon","",[],2006,null,"Amaze Entertainment","Vivendi Games"],
["eu-246","ESPN Final Round Golf","ESPN Final Round Golf 2002",["ESPN Final Round Golf 2002","JGTO Golf Master: Japan Tour Golf Game"],2001,null,"Konami Computer Entertainment Nagoya","Konami"],
["eu-247","ESPN Great Outdoor Games: Bass Tournament","ESPN Great Outdoor Games: Bass 2002",["ESPN Great Outdoor Games: Bass 2002","Exciting Bass"],2002,null,"Konami","Konami"],
["eu-248","ESPN International Winter Sports","ESPN International Winter Sports 2002",["ESPN International Winter Sports 2002","Hyper Sports 2002 Winter"],2002,null,"Konami","Konami"],
["eu-249","ESPN Winter X-Games Snowboarding 2","ESPN Winter X-Games Snowboarding 2002",["ESPN Winter X-Games Snowboarding 2002"],2002,null,"KCEO","Konami"],
["eu-250","ESPN X Games Skateboarding","",[],2001,null,"Konami Honolulu Studio","Konami"],
["eu-251","E.T. The Extra Terrestrial","",["E.T. el extraterrestre"],2001,null,"Fluid Studios","NewKidCo, Ubi Soft"],
["eu-252","European Super League","",[],2001,2001,"Aqua Pacific","Virgin Interactive"],
["eu-253","Extreme Ghostbusters: Code Ecto-1","",[],2002,null,"Magic Pockets","Light &N Shadow Production, DreamCatcher Interactive"],
["eu-254","F1 2002","",[],2002,null,"Visual Science","EA Sports"],
["eu-255","F-14 Tomcat","",[],2001,null,"Virtucraft","Majesco"],
["eu-256","The Fairly OddParents: Clash with Anti-World","",["Cosmo & Wanda - Wenn Elfen Helfen!: Die Anti-Welt","Los Padrinos Magicos: Contra el Anti-Mundo"],2005,null,"Razorback Developments","THQ"],
["eu-257","The Fairly OddParents: Shadow Showdown","",["Cosmo & Wanda: Wenn Elfen Helfen! Das Schattenduell"],2004,null,"Helixe","THQ"],
["eu-258","F-Zero: GP Legend","",["F-Zero: Falcon Densetsu"],2004,2004,"Suzak","Nintendo"],
["eu-259","F-Zero: Maximum Velocity","",["F-Zero"],2001,2001,"NDcube","Nintendo"],
["eu-260","Fantastic 4","",["Les Fantastiques 4","I Fantastici 4","Los 4 Fantásticos","I Fantastici 4"],2005,null,"Torus Games","Activision"],
["eu-261","Fantastic Four: Flame On","",["Les Fantastiques 4: Flame On","Los 4 Fantásticos: ¡Llamas a mí!","I Fantastici 4: Flame On"],2005,null,"Torus Games","Activision"],
["eu-262","FIFA Football 2003","",[],2002,null,"Exient Entertainment","EA Sports"],
["eu-263","FIFA Football 2004","",[],2003,null,"Exient Entertainment","EA Sports"],
["eu-264","FIFA Football 2005","",[],2004,null,"Exient Entertainment","EA Sports"],
["eu-265","FIFA 06","",[],2005,null,"Exient Entertainment","EA Sports"],
["eu-266","FIFA 07","",[],2006,null,"Exient Entertainment","EA Sports"],
["eu-267","FIFA World Cup: Germany 2006","",[],2006,null,"Exient Entertainment","EA Sports"],
["eu-268","FightBox","",[],2004,2004,"Gamezlab","BBC Multimedia"],
["eu-269","FILA Decathlon","",[],2002,2002,"Athletic Design AB","THQ"],
["eu-270","Final Fantasy I & II: Dawn of Souls","",["Final Fantasy I & II Advance"],2004,2004,"TOSE","Square Enix (Japan), Nintendo (overseas)"],
["eu-271","Final Fantasy IV Advance","",[],2006,2006,"TOSE","Square Enix (Japan), Nintendo (overseas)"],
["eu-272","Final Fantasy V Advance","",[],2007,2007,"TOSE","Square Enix (Japan), Nintendo (overseas)"],
["eu-273","Final Fantasy VI Advance","",[],2007,2007,"TOSE","Square Enix (Japan), Nintendo (overseas)"],
["eu-274","Final Fantasy Tactics Advance","",[],2003,2003,"Square","Square Enix (Japan), Nintendo (overseas)"],
["eu-275","Final Fight One","",[],2001,2001,"Capcom","Capcom"],
["eu-276","Finding Nemo","",["Le Monde de Nemo","Findet Nemo","Buscando a Nemo","Alla Ricerca Di Nemo"],2003,2003,"Vicarious Visions","THQ"],
["eu-277","Finding Nemo: The Continuing Adventures","",["Finding Nemo: Arata na Bouken","Le Monde de Nemo: L'Aventure Continue","Findet Nemo: Das Abenteuer Geht Weiter","Buscando a Nemo: La Aventura Continúa","Alla Ricerca Di Nemo: L'Avventura Continua!"],2004,2004,"Altron","THQ"],
["eu-278","Fire Emblem","",["Fire Emblem: Rekka no Ken"],2004,2004,"Intelligent Systems","Nintendo"],
["eu-279","Fire Emblem: The Sacred Stones","",["Fire Emblem: Seima no Kousek"],2005,2005,"Intelligent Systems","Nintendo"],
["eu-280","Fire Pro Wrestling","",["Fire Pro Wrestling A"],2001,null,"Vaill","BAM! Entertainment"],
["eu-281","The Flintstones: Big Trouble in Bedrock","",[],2001,null,"H2O Entertainment","Crave Entertainment"],
["eu-282","Flushed Away","",["Souris City","Flutsch und Weg","Ratónpolis","Giù per il Tubo"],2006,null,"Altron","D3 Publisher"],
["eu-283","Football Mania","",["Soccer Mania"],2002,null,"Tiertex Design Studios","Electronic Arts, Lego Interactive"],
["eu-284","Ford Racing 3","",[],2005,null,"Visual Impact","Empire Interactive"],
["eu-285","Fortress","",[],2001,null,"Pipe Dream Interactive","Majesco"],
["eu-286","Foster's Home for Imaginary Friends","",[],2006,null,"Collision Studios","Crave Entertainment"],
["eu-287","Franklin the Turtle","",[],2005,null,"InterActive Vision Games","The Game Factory"],
["eu-288","Franklin's Great Adventures","",["Les Grandes Aventures de Franklin"],2006,null,"Neko Entertainment","The Game Factory"],
["eu-289","Freekstyle","",[],2003,null,"Full Fat","Destination Software"],
["eu-290","Frogger Advance: The Great Quest","",[],2002,null,"KCEA","Konami"],
["eu-291","Frogger's Adventures: Temple of the Frog","",[],2001,null,"Konami Software Shanghai","Konami"],
["eu-292","Frogger's Adventures 2: The Lost Wand","",["Frogger: Mahou no Kuni no Daibouken"],2002,null,"Konami","Konami"],
["eu-293","Penny Racers","Gadget Racers",["Gadget Racers","Choro Q Advance"],2001,null,"Electronics Application","Konami"],
["eu-294","Game & Watch Gallery Advance","Game & Watch Gallery 4",["Game & Watch Gallery 4"],2002,2002,"TOSE","Nintendo"],
["eu-295","The Game of Life / Yahtzee / Payday","",[],2005,null,"Black Lantern Studios","Destination Software"],
["eu-296","Garfield: The Search for Pooky","",["Garfield a la Recherche de Pooky"],2005,null,"InterActive Vision Games","The Game Factory"],
["eu-297","Garfield and His Nine Lives","",["Garfield et ses Neuf Vies","Garfield und seine Neun Leben"],2006,null,"Lucky Jump","The Game Factory"],
["eu-298","Gauntlet / Rampart","",[],2005,null,"EC Interactive Games","DSI Games"],
["eu-299","Gekido Advance: Kintaro's Revenge","",[],2002,2002,"Naps Team","Destination Software"],
["eu-300","Ghost Rider","",[],2006,null,"Magic Pockets","2K Games"],
["eu-301","Go! Go! Beckham! Adventure on Soccer Island","",[],2002,2002,"Denki","Rage Software"],
["eu-302","Godzilla: Domination!","",["Gojira: Kaijuu Dairantou Advance"],2002,null,"WayForward","Infogrames"],
["eu-303","Golden Nugget Casino","",[],2005,2005,"Pipe Dream Interactive","Majesco"],
["eu-304","Golden Sun","",["Ougon no Taiyou: Hirakareshi Fuuin"],2002,2002,"Camelot Software Planning","Nintendo"],
["eu-305","Golden Sun: The Lost Age","",["Ougon no Taiyou: Ushinawareshi Toki","Golden Sun: L'Âge Perdu","Golden Sun: Die Vergessene Epoche","Golden Sun: La Edad Perdida","Golden Sun: L'Era Perduta"],2003,2003,"Camelot Software Planning","Nintendo"],
["eu-306","Gradius Advance","Gradius Galaxies",["Gradius Galaxies","Gradius Generation"],2001,2001,"Konami","Konami"],
["eu-307","Grand Theft Auto Advance","",[],2004,null,"Digital Eclipse","Rockstar Games"],
["eu-308","Gremlins: Stripe vs Gizmo","",[],2002,null,"Magic Pockets","DreamCatcher Interactive"],
["eu-309","GT Advance Championship Racing","",["Advance GTA"],2001,2001,"MTO","THQ"],
["eu-310","GT Advance 2: Rally Racing","",["Advance Rally"],2002,2002,"MTO","THQ"],
["eu-311","GT Advance 3: Pro Concept Racing","",["Advance GT2"],2003,2003,"MTO","THQ"],
["eu-312","GT Racers","",[],2006,2006,"Aqua Pacific","Liquid Games"],
["eu-313","Guilty Gear X: Advance Edition","",[],2002,null,"Arc System Works","Sammy Studios"],
["eu-314","Gunstar Future Heroes","Gunstar Super Heroes",["Gunstar Super Heroes"],2005,2005,"Treasure Co. Ltd","Sega"],
["eu-315","Hamtaro: Ham-Ham Games","",["Tottoko Hamutarou: Hamu-Hamu Sports"],2004,null,"AlphaDream","Nintendo"],
["eu-316","Hamtaro: Ham-Ham Heartbreak","",["Tottoko Hamutaro 3: Love Love Daibōken Dechu"],2002,null,"Pax Softnica","Nintendo"],
["eu-317","Hamtaro: Rainbow Rescue","",["Tottoko Hamtaro 4: Nijiiro Daikoushin Dechu"],2004,2004,"AlphaDream","Nintendo"],
["eu-318","Happy Feet","",[],2006,null,"Artificial Mind and Movement","Midway Games"],
["eu-319","Hardcore Pinball","",[],2002,null,"Paragon 5","Telegames"],
["eu-320","Hardcore Pool","",[],2004,2004,"FrontLine Studios","Neko Entertainment"],
["eu-321","Harlem Globetrotters: World Tour","",[],2006,null,"DSI Games","DSI Games"],
["eu-322","Harry Potter: Quidditch World Cup","",["Harry Potter: Coupe du Monde de Quidditch","Harry Potter: Quidditch Weltmeisterschaft","Harry Potter: Quidditch Copa del Mundo","Harry Potter: La Coppa del Mondo di Quidditch","Harry Potter: WK Zwerkbal"],2003,2003,"Magic Pockets","EA Games"],
["eu-323","Harry Potter and the Chamber of Secrets","",["Harry Potter to Himitsu no Heya","Harry Potter et la Chambre des Secrets","Harry Potter und die Kammer des Schreckens","Harry Potter y la Cámara Secreta","Harry Potter e la Camera dei Segreti","Harry Potter en de Geheime Kamer"],2002,null,"Eurocom","EA Games"],
["eu-324","Harry Potter and the Goblet of Fire","",["Harry Potter et la Coupe de Feu","Harry Potter und der Feuerkelch","Harry Potter y el Caliz de Fuego","Harry Potter e il Calice Di Fuoco","Harry Potter en de Vuurbeker"],2005,2005,"Magic Pockets","Electronic Arts"],
["eu-325","Harry Potter and the Order of the Phoenix","",["Harry Potter et l'Ordre du Phénix","Harry Potter und der Orden des Phönix","Harry Potter y la Orden del Fénix","Harry Potter e l'Ordine della Fenice","Harry Potter en de Orde van de Feniks"],2007,2007,"Visual Impact","Electronic Arts"],
["eu-326","Harry Potter and the Prisoner of Azkaban","",["Harry Potter to Azkaban no Shuujin","Harry Potter et le Prisonnier d'Azkaban","Harry Potter und der Gefangene von Askaban","Harry Potter y el Prisionero de Azkaban","Harry Potter E Il Prigioniero Di Azkaban","Harry Potter en de Gevangene van Azkaban"],2004,2004,"Griptonite Games","EA Games"],
["eu-327","Harry Potter and the Philosopher's Stone","Harry Potter and the Sorcerer's Stone",["Harry Potter and the Sorcerer's Stone","Harry Potter to Kenja no Ishi","Harry Potter a L'Ecole des Sorciers","Harry Potter und des Stein der Weisen","Harry Potter y la Piedra Filosofal","Harry Potter e la Pietra Filosofale","Harry Potter en de Steen der Wijzen"],2001,2001,"Griptonite Games","EA Games"],
["eu-328","Harvest Moon: Friends of Mineral Town","",["Bokujou Monogatari: Mineral Town no Nakama-tachi"],2004,2004,"TOSE","Marvelous Interactive ^{JP}, Natsume Inc. ^{NA}, Nintendo ^{AU}"],
["eu-329","Heidi: The Game","",[],2005,2005,"Independent Arts","East Entertainment Media"],
["eu-330","Hello Kitty: Happy Party Pals","",["Hello Kitty: C'est la Fête!","Hello Kitty: Der Große Party-Spaß","Hello Kitty: Feliz Fiesta de Amigos","Hello Kitty: Happy Party"],2005,null,"Webfoot Technologies","THQ"],
["eu-331","Hey Arnold!: The Movie","",[],2002,null,"Altron","THQ"],
["eu-332","Hi Hi Puffy AmiYumi: Kaznapped!","",[],2005,null,"Altron","D3Publisher"],
["eu-333","High Heat Major League Baseball 2002","",[],2001,2001,"Möbius Entertainment","The 3DO Company"],
["eu-334","The Hobbit: The Prelude to the Lord of the Rings","",["Hobbit no Bouken: Lord of the Rings Hajimari no Monogatari"],2003,null,"Saffire","Vivendi Universal Games"],
["eu-335","Horse & Pony: My Stud Farm","Horsez",["Horsez","Alexandra Ledermann: Aventures au Galop","Pferd & Pony: Mein Gestüt"],2006,null,"Independent Arts","Ubisoft"],
["eu-336","Hot Potato!","",[],2001,2001,"Pukka Games","BAM! Entertainment"],
["eu-337","Hot Wheels: All Out","",[],2006,2006,"TwoFiveSix","DSI Games"],
["eu-338","Hot Wheels: Burnin' Rubber","",["Hot Wheels Advance"],2002,2002,"Altron","THQ"],
["eu-339","Hot Wheels: Stunt Track Challenge","",[],2004,2004,"Razorback Developments","THQ"],
["eu-340","Hot Wheels: Velocity X","",[],2002,2002,"Saffire","THQ"],
["eu-341","Hot Wheels World Race","",[],2003,2003,"Climax","THQ"],
["eu-342","Hugo: Bukkazoom!","",[],2003,2003,"ITE Media","Namco"],
["eu-343","Hugo: The Evil Mirror","",[],2002,2002,"ITE Media","Namco"],
["eu-344","Ice Age","",[],2002,null,"Artificial Mind and Movement","Ubi Soft"],
["eu-345","Ice Age 2: The Meltdown","",[],2006,null,"Amaze Entertainment","Vivendi Universal Games"],
["eu-346","Ice Nine","",[],2005,null,"Torus Games","BAM! Entertainment"],
["eu-347","The Incredible Hulk","",[],2003,null,"Pocket Studios","Universal Interactive"],
["eu-348","The Incredibles","",["Mr. Incredible","Les Indestructibles","Die Unglaublichen","Los Increíbles","Gli Incredibili: Una \"Normale\" Famiglia di Supereroi"],2004,2004,"Helixe","THQ"],
["eu-349","The Incredibles: Rise of the Underminer","",["Mr. Incredible: Kyouteki Underminer Toujou","Les Indestructibles: La Terrible Attaque du Démolisseur","Die Unglaublichen: Der Angriff des Tunnelgräbers","Los Increíbles: La Amenza del Socavador","Gli Incredibili: L'ascesa del Minatore"],2005,2005,"Helixe","THQ\n  * JP: Sega"],
["eu-350","Inspector Gadget: Advance Mission","",[],2001,null,"Magic Pockets","Light & Shadow Production\nDreamCatcher Interactive"],
["eu-351","Inspector Gadget Racing","",[],2003,2003,"Bit Managers","Light & Shadow Production"],
["eu-352","International Karate Advanced","",[],2001,2001,"","Studio 3"],
["eu-353","IK+ (International Karate Plus)","",[],2003,null,"Ignition Entertainment","AIA"],
["eu-354","International Superstar Soccer","",["Jikkyou World Soccer Pocket"],2001,null,"Konami","Konami"],
["eu-355","International Superstar Soccer Advance","",["Jikkyou World Soccer Pocket 2"],2003,null,"Konami","Konami"],
["eu-356","Invader","",[],2002,2002,"Formula","Xicat Interactive"],
["eu-357","The Invincible Iron Man","",[],2003,2003,"Torus Games","Activision"],
["eu-358","Iridion 3D","",[],2001,2001,"Shin'en","Majesco"],
["eu-359","Iridion II","",[],2003,2003,"Shin'en","Majesco\nVivendi Universal Games"],
["eu-360","Island Xtreme Stunts","",[],2002,null,"Silicon Dreams Studio","Electronic Arts\nLego Interactive"],
["eu-361","It's Mr. Pants","",[],2005,null,"Rare","THQ"],
["eu-362","Jackie Chan Adventures: Legend of the Dark Hand","",["Les Aventures de Jackie Chan: La Legende de la Main Noire"],2001,null,"Torus Games","Activision"],
["eu-363","James Pond: Codename Robocod","",[],2005,null,"Creature Labs","Valcon Games"],
["eu-364","Jazz Jackrabbit","",[],2003,2003,"Game Titan","Jaleco Entertainment"],
["eu-365","Jet Set Radio","Jet Grind Radio",["Jet Grind Radio"],2004,2004,"Vicarious Visions","Sega, THQ"],
["eu-366","Jimmy Neutron: Boy Genius","",["Jimmy Neutron un Garçon Génial","Jimmy Neutron der Mutige Erfinder","Jimmy Neutron: El Niño Inventor"],2001,null,"HumanSoft","THQ"],
["eu-367","Jonny Moseley Mad Trix","",[],2002,null,"GFX Construction","3DO"],
["eu-368","Juka and the Monophonic Menace","",[],2005,2005,"Orbital Media","SouthPeak Games"],
["eu-369","Jurassic Park III: Dino Attack","Jurassic Park III: Island Attack",["Jurassic Park III: Island Attack","Jurassic Park III: Advanced Action"],2001,null,"Mobile21","Konami"],
["eu-370","Jurassic Park III: Park Builder","",["Jurassic Park III: Kyouryuu ni ai ni Ikou!"],2001,null,"Konami","Konami"],
["eu-371","Jurassic Park III: The DNA Factor","",["Jurassic Park III: Ushinawareta Idenshi"],2001,null,"Konami","Konami"],
["eu-372","Justice League: Injustice for All","",[],2002,null,"Saffire","Midway"],
["eu-373","Justice League Heroes: The Flash","",["Heros de la Ligue des Justiciers: Flash"],2006,null,"WayForward","Warner Bros. Interactive Entertainment"],
["eu-374","Kao the Kangaroo","",[],2001,null,"Titus Interactive Studio","Titus Interactive"],
["eu-375","Karnaaj Rally","",[],2002,null,"Paragon 5","Jaleco Entertainment"],
["eu-376","Kelly Slater's Pro Surfer","",[],2002,null,"HotGen","Activision"],
["eu-377","Kid Paddle","",[],2005,2005,"Mistic Software","Atari Europe"],
["eu-378","Kill Switch","",[],2004,null,"Visual Impact","Destination Software"],
["eu-379","Killer 3D Pool","",[],2005,null,"Gravity-I","Destination Software"],
["eu-380","The King of Fighters EX: Neo Blood","",[],2002,2002,"Artoon","Marvelous Entertainment ^{JP} / Sammy Studios ^{NA, PAL}"],
["eu-381","The King of Fighters EX2: Howling Blood","",[],2003,2003,"Marvelous Entertainment / Sun-Tec","Marvelous Entertainment ^{JP} / Atlus ^{NA}"],
["eu-382","Kingdom Hearts: Chain of Memories","",[],2005,2005,"Jupiter","Square Enix"],
["eu-383","Kirby: Nightmare in Dream Land","",["Hoshi no Kirby: Yume no Izumi Deluxe"],2003,2003,"HAL Laboratory","Nintendo"],
["eu-384","Kirby & the Amazing Mirror","",["Hoshi no Kirby: Kagami no Daimeikyuu"],2004,2004,"Flagship / Dimps / HAL Laboratory / Arika","Nintendo"],
["eu-385","Klax / Marble Madness","",[],2005,null,"Frame Studios Interactive","Destination Software"],
["eu-386","Klonoa: Empire of Dreams","",["Kaze no Klonoa: Yumemiru Teikoku"],2002,2002,"Namco / Now Production","Namco"],
["eu-387","The Koala Brothers: Outback Adventures","",["Les Freres Koalas: Aventures en Australie"],2006,null,"Sirius Games","The Game Factory"],
["eu-388","Konami Collector's Series: Arcade Classics","Konami Collector's Series: Arcade Advanced",["Konami Collector's Series: Arcade Advanced","Konami Arcade Game Collection"],2002,2002,"Konami","Konami"],
["eu-389","Konami Krazy Racers","",["Konami Wai Wai Racing Advance"],2001,2001,"KCEK","Konami"],
["eu-390","Kong: The Animated Series","",[],2003,2003,"Planet Interactive","BAM! Entertainment"],
["eu-391","Kong: King of Atlantis","",[],2005,null,"SkyRiver Studios","Majesco"],
["eu-392","King Kong: The Official Game of the Movie","Kong: The 8th Wonder of the World",["Kong: The 8th Wonder of the World"],2005,null,"Ubisoft","Ubisoft"],
["eu-393","Kuru Kuru Kururin","",[],2001,2001,"Eighting","Nintendo"],
["eu-394","Lady Sia","",[],2001,2001,"RFX Interactive","TDK Mediactive"],
["eu-395","The Land Before Time","",["Le Petit Dinosaure","In Einem Land Vor Unserer Zeit","Alla Ricerca della Valle Incantata"],2002,null,"Full Fat","Conspiracy Entertainment"],
["eu-396","The Land Before Time: Into the Mysterious Beyond","",["La Vallée du Petit Dinosaure: Aventures vers l'inconnu"],2006,null,"Sirius Games","The Game Factory"],
["eu-397","The Legend of Spyro: A New Beginning","",[],2006,null,"Krome Studios","Vivendi Universal Games"],
["eu-398","The Legend of Spyro: The Eternal Night","",[],2007,null,"Amaze Entertainment","Vivendi Games"],
["eu-399","The Legend of Zelda: A Link to the Past and Four Swords","",["Zelda no Densetsu: Kamigami no Triforce & Yotsu no Tsurugi"],2003,2003,"Nintendo","Nintendo"],
["eu-400","The Legend of Zelda: The Minish Cap","",["Zeruda no Densetsu Fushigi no Bōshi"],2004,2004,"Capcom","Nintendo"],
["eu-401","Legends of Wrestling II","",[],2002,2002,"Powerhead Games","Acclaim Entertainment"],
["eu-402","Lego Bionicle","",[],2001,null,"Saffire","Lego Software"],
["eu-403","Lego Island 2: The Brickster's Revenge","",[],2001,null,"Silicon Dreams","Lego Software"],
["eu-404","Lego Knights' Kingdom","",[],2004,null,"Razorback Developments","THQ"],
["eu-405","Lego Racers 2","",[],2001,null,"Pocket Studios","Lego Software"],
["eu-406","Lego Star Wars: The Video Game","",["Lego Star Wars: Das Videospiel"],2005,null,"Griptonite Games","Eidos Interactive, Giant Interactive Entertainment"],
["eu-407","Lego Star Wars II: The Original Trilogy","",["LEGO Star Wars II: La Trilogie Originale","Lego Star Wars II: Die Klassische Trilogie","Lego Star Wars II: La Trilogía Original","Lego Star Wars II: La Trilogia Classica"],2006,null,"Amaze Entertainment","LucasArts"],
["eu-408","Lemony Snicket's A Series of Unfortunate Events","",["Les Désastreuses aventures des orphelins Baudelaire d'après Lemony Snicket","Lemony Snicket: Räetselhafte Ereignisse","Una Serie De Catastróficas Desdichas de Lemony Snicket","Lemony Snicket: Una Serie di Sfortunati Eventi"],2004,null,"Griptonite Games","Activision"],
["eu-409","Horse & Pony: Let's Ride 2","Let's Ride! Dreamer",["Let's Ride! Dreamer","Pippa Funnell 2","Pferd & Pony: Lass Uns Reiten 2","Paard & Pony: Paard in Galop"],2005,2005,"Kritzelkratz","THQ"],
["eu-410","Horse & Pony: Best Friends - My Horse","Let's Ride! Friends Forever",["Let's Ride! Friends Forever","Pferd & Pony: Best Friends - Mein Pferd"],2007,null,"dtp Young Entertainment AG","THQ"],
["eu-411","Pippa Funnell: Stable Adventure","Let's Ride! Sunshine Stables",["Let's Ride! Sunshine Stables","Alexandra Ledermann","Pferd & Pony: Mein Pferdehof","Paard & Pony: Mijn Manege"],2005,null,"Independent Arts","THQ"],
["eu-412","Lizzie McGuire","Lizzie McGuire: On the Go",["Lizzie McGuire: On the Go"],2003,null,"Digital Eclipse","Disney Interactive, THQ"],
["eu-413","Looney Tunes Double Pack","",["(Dizzy Driving / Acme Antics)"],2006,2006,"WayForward","Majesco"],
["eu-414","Looney Tunes: Back in Action","",["Les Looney Tunes: Passent a L'Action"],2003,null,"Warthog","Electronic Arts"],
["eu-415","The Lord of the Rings: The Fellowship of the Ring","",["Le Seigneur Des Anneaux: La Communaute De L'anneau","Der Herr der Ringe: Die Gefährten","El Señor de los Anillos: La Comunidad del Anillo","Il Signore degli Anelli: La Compagnia Dell'Anello"],2002,null,"Pocket Studios","Black Label Games"],
["eu-416","The Lord of the Rings: The Two Towers","",["The Lord of the Rings: Futatsu no Tou","Le Seigneur des Anneaux: Les Deux Tours","Der Herr der Ringe: Die Zwei Türme","El Señor de los Anillos: Las Dos Torres","Il Signore degli Anelli: Le Due Torri"],2002,null,"Griptonite Games","Electronic Arts"],
["eu-417","The Lord of the Rings: The Return of the King","",["The Lord of the Rings: Ou no Kikan","Le Seigneur des Anneaux: Le Retour du Roi","Der Herr der Ringe: Die Rückkehr des Königs","El Señor de los Anillos: El Retorno Del Ray","Il Signore degli Anelli: Il Ritorno del Re"],2003,null,"Griptonite Games","EA Games"],
["eu-418","The Lord of the Rings: The Third Age","",["The Lord of the Rings: Nakatsukuni Daisanki","Le Seigneur des Anneaux: Le Tiers Age","Der Herr der Ringe: Das Dritte Zeitalter","El Señor de los Anillos: La Tercera Edad","Il Signore degli Anelli: La Terza Era"],2004,null,"Griptonite Games","EA Games"],
["eu-419","The Lost Vikings","",[],2003,null,"Mass Media","Blizzard Entertainment"],
["eu-420","Lucky Luke: Wanted!","",[],2001,2001,"WizardSoft","Infogrames"],
["eu-421","Madagascar","",[],2005,null,"Vicarious Visions","Activision"],
["eu-422","Madagascar: Operation Penguin","",["Madagascar: Operation Pingouins","Madagascar: Operation Pinguin","Madagascar: Operación Pingüino","Madagascar: Operazione Pinguino"],2005,null,"Vicarious Visions","Activision"],
["eu-423","Manic Miner","",[],2002,2002,"Jester Interactive","Jester Interactive"],
["eu-424","March of the Penguins","",["Die Reise der Pinguine"],2006,null,"SkyRiver Studios","DSI Games"],
["eu-425","Mario & Luigi: Superstar Saga","",["Mario & Luigi RPG"],2003,null,"AlphaDream","Nintendo"],
["eu-426","Mario Golf: Advance Tour","",["Mario Golf: GBA Tour"],2004,2004,"Camelot Software Planning","Nintendo"],
["eu-427","Mario Kart: Super Circuit","",["Mario Kart Advance"],2001,2001,"Intelligent Systems","Nintendo"],
["eu-428","Mario Party Advance","",[],2005,2005,"Hudson Soft / A.I","Nintendo"],
["eu-429","Super Mario Ball","Mario Pinball Land",["Mario Pinball Land"],2004,2004,"Fuse Games","Nintendo"],
["eu-430","Mario Power Tennis","Mario Tennis: Power Tour",["Mario Tennis: Power Tour","Mario Tennis Advance"],2005,2005,"Camelot Software Planning","Nintendo"],
["eu-431","Mario vs. Donkey Kong","",[],2004,2004,"Nintendo Software Technology","Nintendo"],
["eu-432","Marvel: Ultimate Alliance","",["Marvel: La Grande Alleanza"],2006,null,"Barking Lizards","Activision"],
["eu-433","Mary-Kate and Ashley: Girls Night Out","",[],2002,null,"Powerhead Games","Acclaim"],
["eu-434","Mary-Kate and Ashley: Sweet 16 – Licensed to Drive","",[],2002,null,"Powerhead Games","Acclaim Entertainment"],
["eu-435","Mat Hoffman's Pro BMX","",[],2001,null,"HotGen","Activision"],
["eu-436","Mat Hoffman's Pro BMX 2","",[],2002,null,"HotGen","Activision"],
["eu-437","Matchbox Cross Town Heroes","",[],2002,null,"Magellan Interactive","THQ"],
["eu-438","Matchbox Missions: Air, Land and Sea Rescue / Emergency Response","",[],2006,null,"Gravity-I","DSI Games"],
["eu-439","Max Payne Advance","Max Payne",["Max Payne"],2003,null,"Möbius Entertainment","Rockstar Games"],
["eu-440","Maya the Bee: Sweet Gold","",["Die Biene Maja: Süßes Gold"],2005,2005,"Shin'en","Midway"],
["eu-441","Maya the Bee: The Great Adventure","",["Maya L'Abeille: La Grande Aventure","Die Biene Maja: Das Grosse Abenteuer","La Abeja Maya: Nuevas Aventuras","L'Ape Maia: La Grande Avventura"],2002,2002,"Shin'en","Acclaim Entertainment"],
["eu-442","Mech Platoon","",["Kikaika Gunta: Mech Platoon"],2001,2001,"Will","Kemco"],
["eu-443","Medabots AX: Metabee Version","",["Medarot G: Kabuto Version"],2002,null,"Natsume Co., Ltd.","Natsume Inc."],
["eu-444","Medabots AX: Rokusho Version","",["Medarot G: Kuwagata Version"],2002,null,"Natsume Co., Ltd.","Natsume Inc."],
["eu-445","Medal of Honor: Infiltrator","",["Medal of Honor Advance","Medal of Honor: Espionnage"],2003,null,"Netherock Ltd.","EA Games"],
["eu-446","Medal of Honor: Underground","",[],2003,2003,"Rebellion Developments","Destination Software"],
["eu-447","Medabots: Metabee Version","",["Medarot 2 Core: Kabuto Version"],2002,null,"Natsume Co., Ltd.","Natsume Inc."],
["eu-448","Medabots: Rokusho Version","",["Medarot 2 Core: Kuwagata Version"],2002,null,"Natsume Co., Ltd.","Natsume Inc."],
["eu-449","Meet the Robinsons","",["Bienvenue chez les Robinson","Triff Die Robinsons","Descubriendo a los Robinsons","I Robinson: Una Famiglia Spaziale"],2007,null,"Climax","Disney Interactive Studios"],
["eu-450","Mega Man & Bass","",["Rockman & Forte"],2003,2003,"Capcom","Capcom"],
["eu-451","Mega Man Battle Chip Challenge","",["Rockman EXE Battle Chip GP"],2004,2004,"Capcom","Capcom"],
["eu-452","Mega Man Battle Network","",["Battle Network Rockman EX"],2001,2001,"Capcom","Capcom"],
["eu-453","Mega Man Battle Network 2","",["Battle Network Rockman EXE 2"],2002,2002,"Capcom","Capcom"],
["eu-454","Mega Man Battle Network 3: Blue","",["Battle Network Rockman EXE 3 Black"],2003,2003,"Capcom","Capcom"],
["eu-455","Mega Man Battle Network 3: White","",["Battle Network Rockman EXE 3"],2003,2003,"Capcom","Capcom"],
["eu-456","Mega Man Battle Network 4: Blue Moon","",["Rockman EXE 4 Tournament Blue Moon"],2004,2004,"Capcom","Capcom"],
["eu-457","Mega Man Battle Network 4: Red Sun","",["Rockman EXE 4 Tournament Red Sun"],2004,2004,"Capcom","Capcom"],
["eu-458","Mega Man Battle Network 5: Team Protoman","",["Rockman EXE 5 Team of Blues"],2005,2005,"Capcom","Capcom"],
["eu-459","Mega Man Battle Network 5: Team Colonel","",["Rockman EXE 5 Team of Colonel"],2005,2005,"Capcom","Capcom"],
["eu-460","Mega Man Battle Network 6: Cybeast Falzar","",["Rockman EXE 6 Dennōjū Falzer"],2006,2006,"Capcom","Capcom"],
["eu-461","Mega Man Battle Network 6: Cybeast Gregar","",["Rockman EXE 6 Dennōjū Glaga"],2006,2006,"Capcom","Capcom"],
["eu-462","Mega Man Zero","",["Rockman Zero"],2002,2002,"Inti Creates","Capcom"],
["eu-463","Mega Man Zero 2","",["Rockman Zero 2"],2004,2004,"Inti Creates","Capcom"],
["eu-464","Mega Man Zero 3","",["Rockman Zero 3"],2004,2004,"Inti Creates","Capcom"],
["eu-465","Mega Man Zero 4","",["Rockman Zero 4"],2005,2005,"Inti Creates","Capcom"],
["eu-466","Men in Black: The Series","",[],2001,null,"David A. Palmer Productions","Crave"],
["eu-467","Metal Slug Advance","",[],2004,2004,"Noise Factory","SNK Playmore"],
["eu-468","Metroid Fusion","",[],2002,2002,"Nintendo","Nintendo"],
["eu-469","Metroid: Zero Mission","",[],2004,2004,"Nintendo","Nintendo"],
["eu-470","Micro Machines","",[],2003,2003,"Paragon 5","Infogrames"],
["eu-471","Midnight Club: Street Racing","",[],2002,2002,"Rebellion Developments","Destination Software"],
["eu-472","Midway's Greatest Arcade Hits","",[],2001,2001,"Midway","Midway"],
["eu-473","Mike Tyson Boxing","",[],2002,null,"Virtucraft","Ubisoft"],
["eu-474","Millipede / Super Breakout / Lunar Lander","",[],2005,null,"Gravity-I","DSI Games"],
["eu-475","Minority Report: Everybody Runs","",[],2002,null,"Torus Games","Activision"],
["eu-476","Mission: Impossible – Operation Surma","",[],2003,null,"M4 Limited","Atari"],
["eu-477","Monopoly","",[],2004,null,"Destination Software","DSI Games"],
["eu-478","Monster! Bass Fishing","",[],2004,null,"Ignition Entertainment","AIA USA"],
["eu-479","Monster Force","",[],2002,null,"Digital Eclipse","Universal Interactive"],
["eu-480","Monster House","",[],2006,null,"Artificial Mind and Movement","THQ"],
["eu-481","Monster Jam: Maximum Destruction","",[],2002,null,"Unique Development Studios","Ubisoft"],
["eu-482","Monster Truck Madness","",[],2003,null,"Tantalus","THQ"],
["eu-483","Monster Trucks","",[],2004,null,"Skyworks Technologies","Majesco"],
["eu-484","Monster Trucks Mayhem","",[],2006,null,"Apex Designs","DSI Games"],
["eu-485","Monsters, Inc.","",["Monstres & Cie","Die Monster AG","Monstruos, S.A.","Monsters & Co."],2002,2002,"Natsume Co., Ltd.","THQ"],
["eu-486","Crazy Chicken 3: The Chicken Chase","Moorhuhn 3: ...Es Gibt Huhn!",["Moorhuhn 3: ...Es Gibt Huhn!"],2002,2002,"Sproing","Ubisoft"],
["eu-487","The Morning Adventure","",[],2003,2003,"Bit Managers","Virtual Toys"],
["eu-488","Mortal Kombat Advance","",[],2002,null,"Virtucraft","Midway"],
["eu-489","Mortal Kombat: Deadly Alliance","",[],2002,null,"Midway","Midway"],
["eu-490","MotoGP: Ultimate Racing Technology","",[],2002,null,"Visual Impact","THQ"],
["eu-491","Moto Racer Advance","",[],2002,2002,"Adeline Software International","Ubisoft"],
["eu-492","Maniac Racers Advance","Motocross Maniacs Advance",["Motocross Maniacs Advance"],2002,2002,"Konami","Konami"],
["eu-493","Mr. Driller 2","",[],2004,2004,"Namco","Namco"],
["eu-494","Mr. Nutz","",[],2001,2001,"Dream On","Infogrames"],
["eu-495","Ms. Pac-Man Maze Madness","",[],2004,2004,"Full Fat","Namco ^{NA} / Zoo Digital Publishing ^{PAL}"],
["eu-496","The Mummy","",[],2002,null,"Ubisoft Milan","Ubisoft"],
["eu-497","Muppet Pinball Mayhem","",[],2002,2002,"Digital Eclipse","NewKidCo"],
["eu-498","The Muppets: On With the Show!","",[],2003,null,"Vicarious Visions","TDK Mediactive"],
["eu-499","MX 2002 featuring Ricky Carmichael","",[],2001,null,"Tiertex Design Studios","THQ"],
["eu-500","My Animal Centre in Africa","",["SOS Animaux: Mission en Afrique","Meine Tierklinik in Africa"],2006,2006,"Braingame","Koch Media"],
["eu-501","Namco Museum","",[],2001,null,"Mass Media","Namco"],
["eu-502","Namco Museum 50th Anniversary","",[],2006,2006,"Backbone Vancouver","Namco"],
["eu-503","Napoleon: L'Aigle de Guerrre","Napoleon",["Napoleon"],2001,2001,"Genki","Nintendo"],
["eu-504","NBA Jam 2002","",[],2002,null,"DC Studios","Acclaim Entertainment"],
["eu-505","Need for Speed: Carbon – Own the City","",[],2006,null,"EA Canada","EA Games"],
["eu-506","Need for Speed: Most Wanted","",[],2005,null,"EA Canada","Electronic Arts"],
["eu-507","Need for Speed: Underground","",[],2003,null,"Pocketeers","Electronic Arts"],
["eu-508","Need for Speed: Underground 2","",[],2004,null,"Pocketeers","Electronic Arts"],
["eu-509","Need for Speed: Porsche Unleashed","",[],2005,null,"Pocketeers","Destination Software"],
["eu-510","NGT Next Generation Tennis","",["Roland Garros: French Open 2002"],2002,2002,"Carapace","Wanadoo Edition, Strategy First"],
["eu-511","Nicktoons Racing","",[],2002,null,"Crawfish Interactive","Infogrames"],
["eu-512","SpongeBob SquarePants and Friends Unite!","Nicktoons Unite!",["Nicktoons Unite!","Bob l'éponge et ses Amis: Un pour Tous, Tous pour Un!","SpongeBob Schwammkopf und Seine Freunde: Durch Dick und Dünn!","Bob Esponja y Amigos: ¡Unidos!","SpongeBob SquarePants en Zijn Vrienden: Samen Staan Ze Sterk!"],2005,null,"Climax","THQ"],
["eu-513","Bob l'éponge et Ses Amis: Contre les Robots-Jouets","Nicktoons: Attack of the Toybots",["Nicktoons: Attack of the Toybots","SpongeBob und siene Freunde: Angriff der Spielzeugroboter"],2007,null,"Firemint","THQ"],
["eu-514","SpongeBob SquarePants and Friends: Battle for Volcano Island","Nicktoons: Battle for Volcano Island",["Nicktoons: Battle for Volcano Island","Bob l'éponge et Ses Amis: Attaque sur l'île du Volcan","SpongeBob und Seine Freunde: Schlacht um die Vulkaninsel","Bob Esponja y Amigos: Batalla por la Isla del Volcán","SpongeBob e i suoi Amici: Battaglia sull'Isola del Vulcano"],2006,null,"Halfbrick Studios","THQ"],
["eu-515","SpongeBob SquarePants and Friends: Freeze Frame Frenzy","Nicktoons: Freeze Frame Frenzy",["Nicktoons: Freeze Frame Frenzy","Bob l'éponge et ses Amis: La Photo en Délire (France)","SpongeBob Schwammkopf und seine Freunde im Fotofieber","Bob Esponja y sus Amigos: La Cámara Loca","SpongeBob SquarePants en Zijn Vrienden: De gekke camera"],2004,null,"Altron","THQ"],
["eu-516","Ninja Cop","Ninja Five-O",["Ninja Five-O"],2003,null,"Hudson Soft","Konami"],
["eu-517","No Rules: Get Phat","",[],2001,null,"Flying Tiger Development","TDK Mediactive"],
["eu-518","Noddy: A Day at Toyland","",["Oui-Oui: Une Journée Au Pays des Jouets"],2006,null,"Lucky Jump","The Game Factory"],
["eu-519","Oddworld: Munch's Oddysee","",[],2003,null,"Art","THQ"],
["eu-520","Onimusha Tactics","",[],2003,2003,"Capcom","Capcom"],
["eu-521","Open Season","",["Les Rebelles de la Forêt","Colegas en el Bosque","Boog & Elliot: A Caccia di Amici"],2006,null,"Ubisoft Montreal","Ubisoft"],
["eu-522","Operation: Armored Liberty","",[],2003,null,"Majesco","Majesco"],
["eu-523","Ottifanten Pinball","",[],2005,2005,"Independent Arts","Trend Verlag"],
["eu-524","Over the Hedge","",["Nos Voisins, les Hommes","Ab durch die Hecke","Vecinos Invasores","La Gang del Bosco"],2006,null,"Vicarious Visions","Activision"],
["eu-525","Over the Hedge: Hammy Goes Nuts!","",["Nos Voisins, les Hommes: Zamy Pète Les Plombs!","Ab durch die Hecke: Hammy Dreht Durch","Vecinos Invasores: ¡Hammy Enloquece!","La Gang del Bosco: Hammy si Scatena"],2006,null,"Vicarious Visions","Activision"],
["eu-526","Pac-Man Collection","",[],2001,2001,"Mass Media","Namco"],
["eu-527","Pac-Man Pinball Advance","",[],2002,2002,"HumanSoft","Namco, Zoo Digital Publishing"],
["eu-528","Pac-Man World","",[],2004,2004,"Full Fat","Namco, Zoo Digital Publishing"],
["eu-529","Pac-Man World 2","",[],2005,2005,"Full Fat","Namco, Zoo Digital Publishing"],
["eu-530","Paperboy / Rampage","",[],2005,null,"DSI Games","DSI Games"],
["eu-531","Paws & Claws: Best Friends - Dogs & Cats","",["Best Friends: Hunde & Katzen"],2007,null,"Sproing","THQ"],
["eu-532","My Pet Hotel","Paws & Claws: Pet Resort",["Paws & Claws: Pet Resort","Meine Tierpension","Léa Passion Vétérinaire","Mijn Dierenpension: Huisdieren logeren graag bij jou!"],2006,null,"Independent Arts","THQ"],
["eu-533","Paws & Claws: Pet Vet","",["Meine Tierarztpraxis","Mijn Dierenpraktijk"],2006,null,"Independent Arts","DTP Entertainment"],
["eu-534","Payback","",[],2004,2004,"Apex Designs","Zoo Digital Publishing"],
["eu-535","Peter Pan: The Motion Picture Event","",[],2003,null,"Saffire","Atari"],
["eu-536","Phalanx","",[],2001,2001,"Kemco","Kemco"],
["eu-537","Phantasy Star Collection","",[],2003,2003,"Digital Eclipse","THQ"],
["eu-538","Piglet's Big Game","",["Les Aventures de Porcinet","Ferkels Grosses Abenteuer-Spiel"],2003,2003,"Doki Denki","Disney Interactive Studios"],
["eu-539","Pinball Advance","",[],2002,2002,"Rebellion Developments","Digital Worldwide"],
["eu-540","Pinball Challenge Deluxe (Pinball Dreams / Pinball Fantasies)","",[],2002,2002,"Binary 9 Studios","Ubisoft"],
["eu-541","The Pinball of the Dead","",[],2002,null,"Sega","THQ"],
["eu-542","Pinball Tycoon","",[],2003,null,"Ignition Entertainment","AIA"],
["eu-543","Pink Panther: Pinkadelic Pursuit","",[],2002,null,"Super Empire","DreamCatcher Interactive"],
["eu-544","Pinky and the Brain: The Masterplan","",["Mignolo e il Professore: Alla Conquista del Mondo"],2002,2002,"Warthog","Swing! Deutschland"],
["eu-545","Pinobee: Wings of Adventure","",["Pinobee no Daibouken","Pinobee: Les Ailes de L'Aventure"],2001,2001,"Artoon","Activision"],
["eu-546","Pirates of the Caribbean: The Curse of the Black Pearl","",[],2003,2003,"Pocket Studios","TDK Mediactive"],
["eu-547","Pirates of the Caribbean: Dead Man's Chest","",["Pirates Des Caraïbes: Le Secret du Coffre Maudit","Pirates of the Caribbean: Fluch der Karibik 2","Piratas del Caribe: El Cofre del Hombre Muerto"],2006,2006,"Amaze Entertainment","Buena Vista Games"],
["eu-548","Pitfall: The Lost Expedition","",["Pitfall: L'Expedition Perdue","Pitfall: Die Verlorene Expedition"],2004,null,"Torus Games","Activision"],
["eu-549","Pitfall: The Mayan Adventure","",[],2001,null,"Pipe Dream Interactive","Majesco"],
["eu-550","Pixeline i Pixieland","",[],2007,2007,"","Krea Medie A/S"],
["eu-551","Planet Monsters","",[],2002,2002,"Planet Interactive","Titus Interactive"],
["eu-552","Planet of the Apes","",["Planète des Singes","Planet der Affen","El Planeta de los Simios","Il Pianeta delle Scimmie"],2001,null,"Torus Games","Ubisoft"],
["eu-553","Pocket Music","",["GameBoy Music"],2002,null,"Jester Interactive","Rage Software"],
["eu-554","Pokémon Emerald","",["Pocket Monsters Emerald","Pokémon: Version Emeraude","Pokémon: Smaragd-Edition","Pokémon: Edición Esmeralda","Pokémon: Versione Smeraldo"],2005,2005,"Game Freak / Creatures Inc.","Nintendo"],
["eu-555","Pokémon FireRed","",["Pocket Monsters FireRed","Pokémon: Version Rouge Feu","Pokémon: Feuerrote Edition","Pokémon: Edición Rojo Fuego","Pokémon: Versione Rosso Fuoco"],2004,2004,"Game Freak","Nintendo"],
["eu-556","Pokémon LeafGreen","",["Pocket Monsters LeafGreen","Pokémon: Version Vert Feuille","Pokémon: Blattgrüne Edition","Pokémon: Edición Verde Hoja","Pokémon: Versione Verde Foglia"],2004,2004,"Game Freak","Nintendo"],
["eu-557","Pokémon Mystery Dungeon: Red Rescue Team","",["Pokémon Fushigi no Danjon Aka no Kyūjotai","Pokémon Donjon Mystère: Equipe de Secours Rouge","Pokémon Mystery Dungeon: Team Rot","Pokémon Mundo Misterioso: Equipo de rescate Rojo","Pokémon Mystery Dungeon: Squadra Rossa"],2006,2006,"Chunsoft","Nintendo"],
["eu-558","Pokémon Pinball: Ruby & Sapphire","",["Pokémon Pinball: Rubis & Saphir","Pokémon Pinball: Rubin & Saphir","Pokémon Pinball: Rubí y Zafiro","Pokémon Pinball: Rubino e Zaffiro"],2003,2003,"Jupiter","Nintendo"],
["eu-559","Pokémon Ruby","",["Pocket Monsters Ruby","Pokémon: Version Rubis","Pokémon: Rubin-Edition","Pokémon: Edición Rubí","Pokémon: Versione Rubino"],2003,2003,"Game Freak","Nintendo"],
["eu-560","Pokémon Sapphire","",["Pocket Monsters Sapphire","Pokémon: Version Saphir","Pokémon: Saphir-Edition","Pokémon: Edición Zafiro","Pokémon: Versione Zaffiro"],2003,2003,"Game Freak","Nintendo"],
["eu-561","The Polar Express","",["Le Pôle Express","Der Polarexpress","Polar Express"],2004,null,"Tantalus","THQ"],
["eu-562","Polarium Advance","",["Tsuukin Hitofude"],2006,2006,"Mitchell","Nintendo"],
["eu-563","Polly Pocket: Super Splash Island","",[],2006,2006,"Digital Illusions","VU Games"],
["eu-564","Popeye: Rush for Spinach","",[],2006,2006,"Magic Pockets","Namco, Atari Europe"],
["eu-565","Postman Pat and the Greendale Rocket","",[],2007,2007,"Otaboo","The Game Factory"],
["eu-566","Power Rangers: Dino Thunder","",["Power Rangers: Dino Tonnerre"],2004,null,"Natsume Co., Ltd.","THQ"],
["eu-567","Power Rangers: Ninja Storm","",[],2003,null,"Natsume Co., Ltd.","THQ"],
["eu-568","Power Rangers: S.P.D.","",[],2005,null,"Natsume Co., Ltd.","THQ"],
["eu-569","Power Rangers: Time Force","",["Power Rangers: La Force du Temps"],2001,null,"Vicarious Visions","THQ"],
["eu-570","Power Rangers: Wild Force","",[],2002,2002,"Natsume Co., Ltd.","THQ"],
["eu-571","The Powerpuff Girls: Him and Seek","",[],2002,null,"Vicarious Visions","Bam Entertainment"],
["eu-572","The Powerpuff Girls: Mojo Jojo A-Go-Go","",[],2001,null,"Sennari Interactive","Bam Entertainment"],
["eu-573","Prehistorik Man","",[],2001,null,"Titus Interactive","Titus Interactive"],
["eu-574","Premier Action Soccer","",["Anstoss Action"],2006,2006,"Independent Arts","East Entertainment Media"],
["eu-575","Premier Manager 2003–04","",[],2003,2003,"Zoo Digital Publishing","Zoo Digital Publishing"],
["eu-576","Premier Manager 2004–2005","",[],2004,2004,"Zoo Digital Publishing","Zoo Digital Publishing"],
["eu-577","Premier Manager 2005–2006","",[],2005,2005,"Zoo Digital Publishing","Zoo Digital Publishing"],
["eu-578","Prince of Persia: The Sands of Time","",[],2003,null,"Ubisoft Montreal","Ubisoft"],
["eu-579","Princess Natasha: Student · Secret Agent · Princess","",[],2006,null,"Frame Studios Interactive","DSI Games"],
["eu-580","Punch King","",[],2002,null,"Full Fat","Acclaim"],
["eu-581","Puyo Pop","",[],2002,2002,"Sonic Team","Sega"],
["eu-582","Puyo Pop Fever","",["Puyo Puyo Fever"],2005,2005,"Sonic Team","Sega"],
["eu-583","Quad Desert Fury","",[],2003,null,"Skyworks Technologies","Majesco"],
["eu-584","R-Type III: The Third Lightning","",[],2004,2004,"Raylight Studios","Destination Software"],
["eu-585","Racing Fever","",[],2005,2005,"Naps Team","Neko Entertainment"],
["eu-586","Racing Gears Advance","",[],2004,2004,"Orbital Media","Orbital Media"],
["eu-587","Rampage Puzzle Attack","",[],2001,null,"Ninai Games","Midway"],
["eu-588","Rapala Pro Fishing","",[],2005,2005,"Torus Games","Activision Value"],
["eu-589","Ratatouille","",[],2007,null,"Helixe","THQ"],
["eu-590","Rayman 3","",[],2003,2003,"Ubisoft","Ubisoft"],
["eu-591","Rayman Advance","",[],2001,2001,"Digital Eclipse","Ubisoft"],
["eu-592","Rayman: Hoodlums' Revenge","Rayman: Hoodlum's Revenge",["Rayman: Hoodlum's Revenge","Rayman: La Revanche Des Hoodlums","Rayman: Die Rache Der Hoodlums"],2005,2005,"Backbone Entertainment","Ubisoft"],
["eu-593","Rayman Raving Rabbids","",["Rayman Contre Les Lapins Crétins"],2006,2006,"Visual Impact","Ubisoft"],
["eu-594","Freestyle Scooter","Razor Freestyle Scooter",["Razor Freestyle Scooter"],2001,null,"Crave","Crave"],
["eu-595","Ready 2 Rumble Boxing: Round 2","",[],2001,null,"Crawfish Interactive","Midway"],
["eu-596","Rebelstar: Tactical Command","",[],2006,2006,"Codo Technologies","Namco"],
["eu-597","Rec Room Challenge: Darts / Roll-a-Ball / Shuffle Bowl","",[],2005,null,"Skyworks Technologies","Majesco"],
["eu-598","Reign of Fire","",[],2002,null,"Crawfish Interactive","BAM! Entertainment"],
["eu-599","The Revenge of Shinobi","",[],2003,2003,"3d6 Games","THQ"],
["eu-600","The Revenge of the Smurfs","",["La Revanche des Schtroumpfs / De Wraak van de Smurfen","Die Schlümpfe schlagen zurück","Las Vengaza de los Pitufos","La Rivincita dei Puffi"],2002,2002,"Bit Managers","Infogrames"],
["eu-601","The Ripping Friends: The World's Most Manly Men!","",[],2002,null,"Creations","THQ"],
["eu-602","Road Rash: Jailbreak","",[],2003,null,"Magic Pockets","Electronic Arts"],
["eu-603","Gadget Racers","Road Trip: Shifting Gears",["Road Trip: Shifting Gears","Choro Q Advance 2"],2003,2003,"Electronics Application","Conspiracy Entertainment"],
["eu-604","Robot Wars: Advanced Destruction","",[],2001,2001,"Crawfish Interactive","BBC Multimedia, Vivendi Universal Games"],
["eu-605","Robot Wars: Extreme Destruction","",[],2002,2002,"Gamezlab","BBC Multimedia"],
["eu-606","Robotech: The Macross Saga","",[],2002,null,"Lucky Chicken","TDK Mediactive"],
["eu-607","Robots","",[],2005,null,"Amaze Entertainment","Vivendi Universal Games"],
["eu-608","Rock 'Em Sock 'Em Robots","",[],2006,2006,"Full Fat","DSI Games"],
["eu-609","Rock n' Roll Racing","",[],2003,2003,"Mass Media","Blizzard Entertainment"],
["eu-610","Rocket Power: Beach Bandits","",[],2002,null,"Helixe","THQ"],
["eu-611","Rocket Power: Dream Scheme","",["Rocket Power: Le Cauchemar d'Otto"],2001,null,"Helixe","THQ"],
["eu-612","Rocky","",[],2005,2005,"Virtucraft","Ubisoft"],
["eu-613","Rugrats Go Wild","",["Les Razmoket Rencontrent les Delajungle"],2003,null,"Magellan Interactive","THQ"],
["eu-614","Rugrats: Castle Capers","",["Les Razmoket: Voler n'est pas Jouer","Rugrats: Travesuras en el Castillo"],2001,null,"Software Creations","THQ"],
["eu-615","Rugrats: I Gotta Go Party","",["Les Razmoket: A Moi la Fiesta"],2002,null,"Eurocom","THQ"],
["eu-616","Sabre Wulf","",[],2004,null,"Rare","THQ"],
["eu-617","Sabrina The Teenage Witch: Potion Commotion","",[],2002,null,"Ubisoft","Ubisoft"],
["eu-618","Salt Lake 2002","",[],2002,null,"DC Studios","Ubisoft"],
["eu-619","Samurai Jack: The Amulet of Time","",[],2003,null,"Virtucraft","BAM! Entertainment"],
["eu-620","Santa Claus Jr. Advance","",["Père Noël Advance"],2002,2002,"Neon Studios","JoWooD Productions"],
["eu-621","Santa Claus Saves the Earth","",[],2002,2002,"Ivolgamus","Telegames"],
["eu-622","Scooby-Doo!","",[],2002,null,"Helixe","THQ"],
["eu-623","Scooby-Doo 2: Monsters Unleashed","",["Scooby-Doo 2: Les Monstres se Dechainent","Scooby-Doo 2: Die Monster Sind Los"],2004,null,"Altron","THQ"],
["eu-624","Scooby-Doo and the Cyber Chase","",["Scooby-Doo et la Cybertraque","Scooby-Doo und die Cyber-Jagd"],2001,null,"Software Creations","THQ"],
["eu-625","Scooby-Doo! Mystery Mayhem","",["Scooby-Doo! Le Livre des Ténèbres","Scooby-Doo! Fluch der Folianten"],2003,null,"Artificial Mind and Movement","THQ"],
["eu-626","Scooby-Doo! Unmasked","",["Scooby-Doo! Démasqué"],2005,null,"Artificial Mind and Movement","THQ"],
["eu-627","The Scorpion King: Sword of Osiris","",[],2002,null,"WayForward","Universal Interactive"],
["eu-628","Scrabble","",[],2002,2002,"Runecraft","Ubisoft"],
["eu-629","Scrabble Scramble","Scrabble Blast!",["Scrabble Blast!"],2005,null,"Visual Impact","Destination Software"],
["eu-630","Scurge: Hive","",[],2006,null,"Orbital Media","SouthPeak Games"],
["eu-631","Barbie Software - Secret Agent Barbie","Secret Agent Barbie: Royal Jewels Mission",["Secret Agent Barbie: Royal Jewels Mission"],2002,2002,"Digital Illusions","Vivendi Universal Games"],
["eu-632","Sega Arcade Gallery","",[],2003,2003,"Sega","THQ"],
["eu-633","Sega Rally Championship","",[],2003,2003,"Dice","Sega"],
["eu-634","Sega Smash Pack","",[],2003,2003,"CodeFire","THQ"],
["eu-635","Serious Sam Advance","",[],2004,null,"Climax","Global Star Software"],
["eu-636","Shaman King: Master of Spirits","",[],2005,2005,"Konami","Konami"],
["eu-637","Shaman King: Master of Spirits 2","",[],2006,2006,"Konami","Konami"],
["eu-638","Shamu's Deep Sea Adventures","",[],2005,null,"Humagade","Activision"],
["eu-639","Shark Tale","",["Gang De Requins","Große Haie-Kleine Fische","El Espantatiburones"],2004,2004,"Vicarious Visions","Activision"],
["eu-640","Shaun Palmer's Pro Snowboarder","",[],2001,null,"Natsume Co., Ltd.","Activision"],
["eu-641","Sheep","",["Hitsuji no Kimochi"],2002,2002,"Capcom","Empire Interactive"],
["eu-642","Shining Force: Resurrection of the Dark Dragon","",["Shining Force: Kuroki Ryuu no Fukkatsu"],2004,2004,"Amusement Vision","Atlus"],
["eu-643","Shining Soul","",[],2003,2003,"Nex Entertainment","Atlus"],
["eu-644","Shining Soul II","",[],2004,2004,"Nex Entertainment","Atlus"],
["eu-645","Shrek: Hassle at the Castle","",[],2002,null,"TOSE","TDK Mediactive"],
["eu-646","Shrek: Reekin' Havoc","",[],2003,null,"TOSE","TDK Mediactive"],
["eu-647","Shrek Smash n' Crash Racing","",[],2007,2007,"Torus Games","Activision"],
["eu-648","Shrek SuperSlam","",[],2005,null,"Shaba Games","Activision"],
["eu-649","Shrek Swamp Kart Speedway","",[],2002,null,"Prolific","TDK Mediactive"],
["eu-650","Shrek 2","",[],2004,null,"Vicarious Visions","Activision"],
["eu-651","Shrek 2: Beg for Mercy!","",["Shrek 2: La Charge Zéroïque","Shrek 2: Flehe um Gnade!","Shrek 2: Suplicad Piedad","Shrek 2: Gatto all'Attacco!"],2004,null,"Vicarious Visions","Activision"],
["eu-652","Shrek the Third","",["Shrek Le Troisieme","Shrek der Dritte","Shrek Tercero","Shrek Terzo","Shrek de Derde"],2007,null,"Vicarious Visions","Activision"],
["eu-653","Sigma Star Saga","",[],2006,2006,"WayForward","Namco"],
["eu-654","Silent Scope","",[],2002,null,"Konami","Konami"],
["eu-655","SimCity 2000","",[],2003,null,"Full Fat","Destination Software"],
["eu-656","The Simpsons: Road Rage","",[],2003,2003,"Altron","THQ"],
["eu-657","The Sims 2","",["Le Sims 2","Die Sims 2","Los Sims 2","De Sims 2"],2005,null,"Maxis","Electronic Arts"],
["eu-658","The Sims Bustin' Out","",["Les Sims: Permis de Sortir","Die Sims: Brechen Aus","Los Sims: Toman la Calle","The Sims: Fuori Tutti!","The Sims: Erop Uit!"],2003,null,"Maxis","Electronic Arts"],
["eu-659","The Sims 2: Pets","",["Les Sims 2: Animaux & Cie","Die Sims 2: Haustiere","Los Sims 2: Mascotas","De Sims 2: Huisdieren"],2006,null,"Maxis","Electronic Arts"],
["eu-660","Sitting Ducks","",["Croque Canards"],2004,null,"LSP","Hip Games"],
["eu-661","Sky Dancers","",[],2005,null,"David A. Palmer Productions","Crave"],
["eu-662","Smashing Drive","",[],2004,null,"Raylight Studios","DSI Games"],
["eu-663","Smuggler's Run","",[],2002,null,"Rebellion","Destination Software"],
["eu-664","Snood","",[],2001,null,"Rebellion Developments","Destination Software"],
["eu-665","Snood 2: On Vacation","",[],2005,null,"Rebellion Developments","Destination Software"],
["eu-666","Soccer Kid","",[],2002,null,"Krisalis Software Ltd.","Telegames"],
["eu-667","Sonic Advance","",[],2002,2002,"Sonic Team","Sega / THQ"],
["eu-668","Sonic Advance 2","",[],2003,2003,"Sonic Team / Dimps","Sega / THQ"],
["eu-669","Sonic Advance 3","",[],2004,2004,"Sonic Team / Dimps","Sega / THQ"],
["eu-670","Sonic Battle","",[],2004,2004,"Sonic Team","Sega / THQ"],
["eu-671","Sonic Pinball Party","",[],2003,2003,"Sonic Team","Sega / THQ"],
["eu-672","Space Channel 5: Ulala's Cosmic Attack","",[],2003,2003,"Art","THQ"],
["eu-673","Space Invaders","",["Space Invaders EX"],2002,2002,"Torus Games","Activision"],
["eu-674","Speedball 2","",[],2002,2002,"Crawfish Interactive","Wanadoo"],
["eu-675","Spider‑Man: Battle for New York","",["Spider-Man: Bataille pour New York"],2006,null,"Torus Games","Activision"],
["eu-676","Spider‑Man: Mysterio's Menace","",["Spider-Man: Mysterio no Kyoui"],2001,2001,"Vicarious Visions","Activision"],
["eu-677","Spider-Man: The Movie","",[],2002,null,"Digital Eclipse","Activision"],
["eu-678","Spider-Man 2","",[],2004,null,"Digital Eclipse","Activision"],
["eu-679","Spider-Man 3","",[],2007,null,"Vicarious Visions","Activision"],
["eu-680","Spirit: Stallion of the Cimarron - Search For Homeland","",["Spirit: L'Etalon des Plaines - A la Recherche de la Terre Natale","Spirit: Der Wilde Mustang - Auf der Suche nach Homeland"],2002,null,"Hyperspace Cowgirls","THQ"],
["eu-681","Castleween","Spirits & Spells",["Spirits & Spells","Mahou no Pumpkin"],2003,null,"Magic Pockets","DreamCatcher Interactive"],
["eu-682","SpongeBob SquarePants: Battle for Bikini Bottom","",["Bob l'éponge: Bataille Pour Bikini Bottom"],2003,null,"Vicarious Visions","THQ"],
["eu-683","SpongeBob SquarePants: Creature from the Krusty Krab","",["Bob l'éponge: La Creature du Crabe Croustillant","SpongeBob Schwammkopf: Die Kreatur aus der Krossen Krabbe","Bob Esponja: La Criatura del Krustáceo Krujiente"],2006,null,"WayForward","THQ"],
["eu-684","SpongeBob SquarePants: Lights, Camera, Pants!","",["Bob l'éponge: Silence On Tourne!","SpongeBob Schwammkopf: Film Ab!","Bob Esponja: ¡Luces, Cámara, Esponja!"],2005,null,"WayForward","THQ"],
["eu-685","SpongeBob SquarePants: Revenge of the Flying Dutchman","",[],2002,null,"Vicarious Visions","THQ"],
["eu-686","SpongeBob SquarePants: SuperSponge","",[],2001,2001,"Climax","THQ"],
["eu-687","The SpongeBob SquarePants Movie","",["Bob L'éponge Le Film","Der SpongeBob Schwammkopf Film","SpongeBob il Film"],2004,null,"WayForward","THQ"],
["eu-688","SpyHunter","",[],2002,2002,"Midway","Midway"],
["eu-689","Spy Hunter / Super Sprint","",[],2005,null,"DSI Games","DSI Games"],
["eu-690","Spy Kids 3-D: Game Over","",[],2003,null,"Digital Eclipse","Disney Interactive"],
["eu-691","Spyro Adventure","Spyro: Attack of the Rhynocs",["Spyro: Attack of the Rhynocs"],2003,2003,"Digital Eclipse","Universal Interactive"],
["eu-692","Spyro: Season of Ice","",["Spyro Advance"],2001,2001,"Digital Eclipse","Universal Interactive Studios"],
["eu-693","Spyro 2: Season of Flame","",[],2002,2002,"Digital Eclipse","Universal Interactive"],
["eu-694","Spyro Fusion","Spyro Orange: The Cortex Conspiracy",["Spyro Orange: The Cortex Conspiracy","Spyro Advance: Wakuwaku Tomodachi Daisakusen"],2004,null,"Vicarious Visions","Vivendi Universal Games"],
["eu-695","SSX 3","",[],2003,2003,"Visual Impact","EA Sports BIG"],
["eu-696","SSX Tricky","",[],2002,2002,"Visual Impact","EA Sports BIG"],
["eu-697","Stadium Games","",[],2004,null,"Ignition Entertainment","Crave"],
["eu-698","Star Wars: The New Droid Army","",[],2002,2002,"Helixe","THQ"],
["eu-699","Star Wars Episode I: Jedi Power Battles","",[],2002,2002,"Helixe","THQ"],
["eu-700","Star Wars: Episode II – Attack of the Clones","",["Star Wars: Episode II - Angriff der Klonkrieger","Star Wars: Episodio II - El Ataque de los Clones"],2002,2002,"David A. Palmer Productions","THQ"],
["eu-701","Star Wars: Episode III – Revenge of the Sith","",[],2005,null,"Ubisoft","Ubisoft"],
["eu-702","Star Wars: Flight of the Falcon","",[],2003,2003,"Pocket Studios","THQ"],
["eu-703","Star Wars Trilogy: Apprentice of the Force","",[],2004,2004,"Ubisoft","Ubisoft"],
["eu-704","Star X","",[],2002,2002,"Graphic State","BAM! Entertainment"],
["eu-705","Starsky & Hutch","",[],2003,null,"Spellbound","Empire Interactive"],
["eu-706","Steel Empire","",["Koutetsu Teikoku from Hot-B"],2005,null,"Starfish","Zoo Digital Publishing"],
["eu-707","Steven Gerrard's Total Soccer 2002","",["Alexander Zickler Total Soccer 2002","Total Soccer Advance"],2001,2001,"Exient Entertainment","Ubisoft"],
["eu-708","Strawberry Shortcake: Ice Cream Island Riding Camp","",["Charlotte aux Fraises: Le Centre d'équitation du Pays de la Crème Glacée"],2006,2006,"Gorilla Systems","The Game Factory"],
["eu-709","Street Fighter Alpha 3","",["Street Fighter Zero 3 Upper"],2002,2002,"Crawfish Interactive","Capcom"],
["eu-710","Street Jam Basketball","",[],2004,null,"Prograph","Destination Software"],
["eu-711","Street Racing Syndicate","",[],2005,null,"Raylight Studios","Namco"],
["eu-712","Strike Force Hydra","",[],2003,null,"Awesome Developments","Ignition Entertainment"],
["eu-713","Stuart Little 2","",[],2002,null,"Creations","Activision"],
["eu-714","Stuntman","",[],2003,2003,"Velez & Dubail","Infogrames"],
["eu-715","Sudoku Fever","",[],2006,null,"Global Star Software","Take-Two Interactive"],
["eu-716","The Sum of All Fears","",["La Somme de Toutes les Peurs","Der Anschlag","The Sum of All Fears (Pánico Nuclear)","Al Vertice della Tensione"],2002,null,"Red Storm Entertainment","Ubisoft"],
["eu-717","Glory Days: The Essence of War","Super Army War",["Super Army War"],2005,null,"Capcom","Capcom"],
["eu-718","Super Bubble Pop","",[],2002,null,"Runecraft","Jaleco Entertainment"],
["eu-719","Super Bust-A-Move","",["Super Puzzle Bobble Advance"],2001,null,"Taito Corporation","Taito Corporation ^{JP}\nUbisoft^{NA, PAL}"],
["eu-720","Super Dodge Ball Advance","",["Bakunetsu Dodgeball Fighters"],2001,null,"Million Co., Ltd.","Atlus"],
["eu-721","Super Dropzone: Intergalactic Rescue Mission","",[],2003,2003,"Pocket Studios","Ignition Entertainment"],
["eu-722","Super Ghouls 'n Ghosts","",["Chou Makai-Mura R"],2002,2002,"Affect","Capcom"],
["eu-723","Super Hornet F/A-18F","",[],2004,null,"UK Magic","Majesco"],
["eu-724","Super Mario Advance","",[],2001,2001,"Nintendo","Nintendo"],
["eu-725","Super Mario Advance 4: Super Mario Bros. 3","",[],2003,2003,"Nintendo","Nintendo"],
["eu-726","Super Mario World: Super Mario Advance 2","",[],2002,2002,"Nintendo","Nintendo"],
["eu-727","Super Monkey Ball Jr.","",[],2002,null,"Realism","THQ"],
["eu-728","Super Puzzle Fighter II","",["Super Puzzle Fighter II X"],2003,2003,"Atomic Planet","Capcom"],
["eu-729","Super Robot Taisen: Original Generation","",[],2007,2007,"Banpresto","Banpresto / Atlus"],
["eu-730","Super Street Fighter II Turbo Revival","",["Super Street Fighter II X: Revival"],2001,2001,"Capcom","Capcom"],
["eu-731","Superman: Countdown to Apokolips","",[],2003,null,"Mistic Software","Infogrames"],
["eu-732","Superman Returns: Fortress of Solitude","",["Superman Returns: La Forteresse de Solitude","Superman Returns: Festung der Einsamkeit","Superman Returns: La Fortaleza de la Soledad","Superman Returns: La Fortezza della Solitudine"],2006,null,"EA Tiburon","EA Games"],
["eu-733","Surf's Up","",["Les Rois de la Glisse","Könige Der Wellen","Locos por el Surf","Surf's Up: I Re Delle Onde"],2007,null,"Ubisoft Quebec","Ubisoft"],
["eu-734","Sword of Mana","",["Shinyaku Seiken Densetsu"],2004,2004,"Brownie Brown","Square Enix (Japan), Nintendo (overseas)"],
["eu-735","Tak and the Power of Juju","",["Tak & Le Pouvoir de Juju","Tak und die Macht des Juju","Tak y el Poder Juju","Tak e la Magia Juju"],2003,null,"Avalanche Software","THQ"],
["eu-736","Tak 2: The Staff of Dreams","",["Tak 2: Le Sceptre des Rêves","Tak 2: Der Stab der Träume","Tak 2: Lo Scettro dei Sogni"],2004,null,"Avalanche Software","THQ"],
["eu-737","Tak: The Great Juju Challenge","",["Tak: Die Große Juju-Jagd","Tak: La Grande Sfida"],2005,null,"WayForward","THQ"],
["eu-738","Tales of Phantasia","",[],2003,null,"Wolf Team","Namco ^{JP}\nNintendo ^{NA, PAL, AU}"],
["eu-739","Tang Tang","",[],2001,2001,"GameVision Corporation","Take-Two Interactive"],
["eu-740","Taxi 3","",[],2003,2003,"Visual Impact","Ubisoft"],
["eu-741","Teenage Mutant Ninja Turtles","",[],2003,null,"Konami","Konami"],
["eu-742","Teenage Mutant Ninja Turtles 2: Battle Nexus","",[],2004,null,"Konami","Konami"],
["eu-743","Tekken Advance","",[],2002,2002,"Namco","Namco"],
["eu-744","Tennis Masters Series 2003","",[],2002,2002,"Kaolink","Microïds"],
["eu-745","Terminator 3: Rise of the Machines","",[],2003,null,"Taniko","Atari"],
["eu-746","Tetris Worlds","",[],2001,2001,"Radical Entertainment","THQ"],
["eu-747","Texas Hold 'Em Poker","",[],2005,2005,"Skyworks Technologies","Majesco"],
["eu-748","Thunderbirds","",[],2004,null,"Saffire","Vivendi Universal Games"],
["eu-749","Thunderbirds: International Rescue","",[],2001,2001,"Pukka Games","SCi"],
["eu-750","Tiger Woods PGA Tour 2004","",[],2003,null,"Electronic Arts","Electronic Arts"],
["eu-751","Tiger Woods PGA Tour Golf","",[],2002,null,"Rebellion Developments","Destination Software"],
["eu-752","Tim Burton's The Nightmare Before Christmas: The Pumpkin King","",["L'Etrange Noël de Monsieur Jack: Le Roi des Citrouilles","Pesadilla antes de Navidad de Tim Burton: El Rey Calabaza"],2005,null,"TOSE","Buena Vista Interactive"],
["eu-753","Tiny Toon Adventures: Buster's Bad Dream","Tiny Toon Adventures: Scary Dreams",["Tiny Toon Adventures: Scary Dreams"],2002,null,"Treasure Co. Ltd","Swing! Entertainment"],
["eu-754","Tiny Toon Adventures: Wacky Stackers","",[],2001,null,"Warthog","Conspiracy Games"],
["eu-755","Tir et But: Edition Champions du Monde","",[],2002,2002,"","Titus Interactive"],
["eu-756","Titeuf: Ze Gag Machine","",[],2002,2002,"3D Lights","Infogrames"],
["eu-757","Titeuf: Méga Compet","",[],2004,2004,"DREAM ON STUDIO","Atari Europe"],
["eu-758","TMNT","",["TMNT: Les Tortues Ninja","TMNT: Tortugas Ninja Jóvenes Mutantes","TMNT: Tartarughe Ninja"],2007,null,"Ubisoft Montreal","Ubisoft"],
["eu-759","TOCA World Touring Cars","",[],2003,2003,"Codemasters","Ubisoft"],
["eu-760","Tokyo Xtreme Racer Advance","",[],2006,2006,"David A. Palmer Productions","Crave"],
["eu-761","Tom and Jerry Tales","",[],2006,null,"Sensory Sweep","Warner Bros. Interactive Entertainment"],
["eu-762","Tom and Jerry in Infurnal Escape","",[],2003,null,"CinéGroupe","NewKidCo"],
["eu-763","Tom and Jerry: The Magic Ring","",["Tom und Jerry: Der Magische Ring","Tom e Jerry: l'Anello Incantato"],2001,null,"Cave Barn Studios","NewKidCo"],
["eu-764","Tom Clancy's Rainbow Six: Rogue Spear","",[],2002,null,"Ubisoft Milan","Ubisoft"],
["eu-765","Tom Clancy's Splinter Cell","",[],2003,null,"Ubisoft Montreal","Ubisoft"],
["eu-766","Tom Clancy's Splinter Cell: Pandora Tomorrow","",[],2004,null,"Ubisoft","Ubisoft"],
["eu-767","Tomb Raider: Legend","",[],2006,null,"HumanSoft","Eidos Interactive"],
["eu-768","Tomb Raider: The Prophecy","",[],2002,null,"Ubisoft Milan","Ubisoft"],
["eu-769","Tony Hawk's American Sk8land","",[],2005,null,"Vicarious Visions","Activision"],
["eu-770","Tony Hawk's Downhill Jam","",[],2006,null,"Vicarious Visions","Activision"],
["eu-771","Tony Hawk's Pro Skater 2","",["SK8: Tony Hawk no Pro Skater 2"],2001,2001,"Vicarious Visions","Activision"],
["eu-772","Tony Hawk's Pro Skater 3","",[],2002,null,"Vicarious Visions","Activision"],
["eu-773","Tony Hawk's Pro Skater 4","",[],2002,null,"Vicarious Visions","Activision"],
["eu-774","Tony Hawk's Underground","",[],2003,null,"Vicarious Visions","Activision"],
["eu-775","Tony Hawk's Underground 2","",[],2004,null,"Vicarious Visions","Activision"],
["eu-776","Top Gear GT Championship","",["Zen Nihon GT Senshuken"],2001,2001,"Vision Works","Kemco"],
["eu-777","Top Gear Rally","",["Top Gear Rally SP"],2003,2003,"Tantalus","Nintendo"],
["eu-778","Top Gun Firestorm Advance","",[],2002,null,"Titus Interactive","Titus Interactive"],
["eu-779","Top Spin 2","",[],2006,null,"Magic Pockets","2K Sports"],
["eu-780","Totally Spies!","",[],2005,null,"Mistic Software","Atari"],
["eu-781","Totally Spies! 2: Undercover","",[],2006,null,"Mistic Software","Atari"],
["eu-782","Trick Star","",[],2006,2006,"Tantalus","Liquid Games"],
["eu-783","Tringo","",[],2006,null,"Crave","Crave"],
["eu-784","Trollz: Hair Affair!","",[],2005,null,"Powerhead Games","Ubisoft"],
["eu-785","Tron 2.0: Killer App","",[],2004,null,"Digital Eclipse","Buena Vista Games"],
["eu-786","Turok: Evolution","",[],2002,null,"RFX Interactive","Acclaim Entertainment"],
["eu-787","Tweety & the Magic Gems","",["Tweety no Hearty Party","Titi et les Bijoux Magiques"],2001,null,"Kemco","Kemco"],
["eu-788","Ty the Tasmanian Tiger 2: Bush Rescue","",["Ty le Tigre de Tasmanie 2: Opération Sauvetage"],2004,null,"Krome Studios","Electronic Arts"],
["eu-789","Pro Beach Soccer","Ultimate Beach Soccer",["Ultimate Beach Soccer"],2003,2003,"Magic Pockets","DreamCatcher Interactive ^{NA} / Wanadoo ^{PAL}"],
["eu-790","Ultimate Brain Games","",[],2003,2003,"Cosmigo","Telegames, Inc."],
["eu-791","Ultimate Card Games","",[],2004,null,"Cosmigo","Telegames, Inc."],
["eu-792","Ultimate Spider-Man","",[],2005,null,"Vicarious Visions","Activision"],
["eu-793","Uno & Skip-Bo","Uno / Skip-Bo",["Uno / Skip-Bo"],2006,null,"Black Lantern Studios","DSI Games ^{NA} / Jack of All Games ^{PAL}"],
["eu-794","Uno 52","",[],2007,2007,"Black Lantern Studios","DSI Games ^{NA} / Zoo Digital Publishing ^{PAL}"],
["eu-795","Uno Free Fall","",[],2007,2007,"Black Lantern Studios","DSI Games ^{NA} / Zoo Digital Publishing ^{PAL}"],
["eu-796","Urban Yeti!","",[],2002,null,"Cave Barn","Telegames, Inc."],
["eu-797","The Urbz: Sims in the City","",["Les Urbz: Les Sims in the City","Die Urbz: Sims in the City","Los Urbz: Sims en la Ciudad","De Urbz: Sims in the City"],2004,null,"Griptonite Games","EA Games"],
["eu-798","V.I.P.","",[],2002,2002,"Planet Interactive","Ubisoft"],
["eu-799","Van Helsing","",[],2004,2004,"Saffire","Vivendi Universal Games"],
["eu-800","V-Rally 3","",[],2002,2002,"Velez & Dubail","Infogrames"],
["eu-801","Virtua Tennis","",[],2003,2003,"Altron","THQ ^{NA} / Sega ^{PAL}"],
["eu-802","Virtual Kasparov","",[],2002,null,"Titus Interactive","Titus Interactive"],
["eu-803","W.I.T.C.H.","",[],2005,2005,"Climax","Buena Vista Games"],
["eu-804","Wade Hixton's Counter Punch","",[],2004,null,"Inferno Games","Destination Software ^{NA} / Zoo Digital Publishing ^{PAL}"],
["eu-805","Wakeboarding Unleashed Featuring Shaun Murray","",[],2003,null,"Small Rockets","Aspyr"],
["eu-806","Wario Land 4","",["Wario Land Advance"],2001,2001,"Nintendo R&D1","Nintendo"],
["eu-807","Wario Ware, Inc: Minigame Mania","WarioWare, Inc.: Mega Microgames!",["WarioWare, Inc.: Mega Microgames!","Made in Wario","Wario Ware, Inc.: Minigame Mania - Mega Mini-Jeux"],2003,2003,"Nintendo R&D1","Nintendo"],
["eu-808","Whac-A-Mole","",[],2005,null,"DC Studios","Activision Value"],
["eu-809","Who Wants to Be a Millionaire?","",["Qui Veut Gagner des Millions","Wer Wird Millionar","Quien Quiere Ser Millonario","¿Quiere ser millonario? 50 por 15","Chi Vuol Essere Milionario","Weekend Miljonairs"],2002,2002,"Hothouse Creations","Zoo Digital Publishing"],
["eu-810","Who Wants to Be a Millionaire? 2nd Edition","",[],2004,2004,"Hothouse Creations","Zoo Digital Publishing"],
["eu-811","Who Wants to Be a Millionaire Junior Edition","",[],2005,2005,"Hothouse Creations","Zoo Digital Publishing"],
["eu-812","The Wild Thornberrys: Chimp Chase","",["La Famille Delajungle: A la Poursuite de Darwin","Expedition der Stachelbeeren: Zoff im Zoo!"],2001,null,"Helixe","THQ"],
["eu-813","The Wild Thornberrys Movie","",["La Famille Delajungle: Le Film"],2002,null,"HumanSoft","THQ"],
["eu-814","The Wild","",["Tierisch Wild","Salvaje (The Wild)"],2006,null,"Climax","Buena Vista Games"],
["eu-815","Die Wilden Fussball Kerle: Entscheidung im Teufelstopf","",[],2006,2006,"Morgen Studios","Kiddinx"],
["eu-816","Die Wilden Fussball Kerle: Gefahr im Wilde Kerle Land","",[],2007,2007,"","Kiddinx"],
["eu-817","Wing Commander: Prophecy","",[],2003,2003,"Raylight Studios","Destination Software"],
["eu-818","Wings","",[],2002,null,"Raylight Games","Cinemaware"],
["eu-819","Winnie the Pooh's Rumbly Tumbly Adventure","",[],2005,2005,"Phoenix Studio","Ubisoft"],
["eu-820","Winter Sports","",["Winter Spiele"],2006,2006,"Independent Arts","East Entertainment Media"],
["eu-821","WinX Club","",[],2005,null,"Rainbow Studios","Konami"],
["eu-822","WinX Club: Quest for the Codex","",[],2006,null,"Powerhead Games","Konami"],
["eu-823","Wolfenstein 3D","",[],2002,null,"id Software","BAM! Entertainment"],
["eu-824","Woody Woodpecker: Crazy Castle 5","Woody Woodpecker in Crazy Castle 5",["Woody Woodpecker in Crazy Castle 5"],2002,null,"Tantalus","Kemco"],
["eu-825","World Championship Poker","",[],2005,2005,"Sensory Sweep","Crave"],
["eu-826","World Poker Tour","",[],2006,2006,"Backbone Emeryville","2K Sports"],
["eu-827","World Tennis Stars","",[],2004,null,"Awesome Developments","Ignition Entertainment"],
["eu-828","Worms Blast","",[],2002,2002,"Fluid Studios","Ubisoft"],
["eu-829","Worms World Party","",[],2002,null,"Fluid Studios","Ubisoft"],
["eu-830","Pro Tennis WTA Tour","WTA Tour Tennis",["WTA Tour Tennis","WTA Tour Tennis Pocket"],2002,null,"Now Production","Konami"],
["eu-831","WWE Road to WrestleMania X8","",[],2002,null,"Natsume Co., Ltd.","THQ"],
["eu-832","WWE Survivor Series","",[],2004,null,"Natsume Co., Ltd.","THQ"],
["eu-833","WWF Road to WrestleMania","",[],2001,null,"Natsume Co., Ltd.","THQ"],
["eu-834","X-Men 2: Wolverine's Revenge","X2: Wolverine's Revenge",["X2: Wolverine's Revenge","X-Men 2: La Vengeance de Wolverine"],2003,2003,"Vicarious Visions","Activision"],
["eu-835","X-Bladez: Inline Skater","",[],2002,2002,"The Code Monkeys","Crave"],
["eu-836","X-Men: Reign of Apocalypse","",[],2001,null,"Digital Eclipse","Activision"],
["eu-837","X-Men: The Official Game","",["X-Men: Le Jeu Officiel","X-Men: El Videojuego Oficial","X-Men: Il Gioco Ufficiale"],2006,null,"WayForward","Activision"],
["eu-838","XXX","",[],2002,null,"Digital Eclipse","Activision"],
["eu-839","Yggdra Union","",[],2007,2007,"Sting Entertainment","Atlus"],
["eu-840","Yoshi's Universal Gravitation","Yoshi Topsy-Turvy",["Yoshi Topsy-Turvy","Yoshi no Banyuu Inryoku"],2005,2005,"Artoon","Nintendo"],
["eu-841","Yoshi's Island: Super Mario Advance 3","",[],2002,2002,"Nintendo","Nintendo"],
["eu-842","Yu Yu Hakusho: Spirit Detective","",[],2003,null,"Sensory Sweep","Atari"],
["eu-843","Yu Yu Hakusho: Tournament Tactics","",[],2005,null,"Sensory Sweep","Atari"],
["eu-844","Yu-Gi-Oh! Day of the Duelist: World Championship Tournament 2005","Yu-Gi-Oh! 7 Trials to Glory: World Championship Tournament 2005",["Yu-Gi-Oh! 7 Trials to Glory: World Championship Tournament 2005","Yu-Gi-Oh! Duel Monsters International 2","Yu-Gi-Oh! Le Jour du Duelliste: World Championship Tournament 2005","Yu-Gi-Oh! Der Tag des Duellanten: World Championship Tournament 2005","Yu-Gi-Oh! El Día del Duelo: World Championship Tournament 2005","Yu-Gi-Oh! Il Giorno del Duello: World Championship Tournament 2005"],2004,null,"Konami","Konami"],
["eu-845","Yu-Gi-Oh! Destiny Board Traveler","",["Yu-Gi-Oh! Sugoroku no Sugoroku"],2004,null,"Konami Computer Entertainment Japan","Konami"],
["eu-846","Yu-Gi-Oh! Dungeon Dice Monsters","",[],2001,null,"Konami","Konami"],
["eu-847","Yu-Gi-Oh! GX: Duel Academy","",["Yu-Gi-Oh! Duel Monsters GX: Mezase Duel King!"],2006,null,"Konami","Konami"],
["eu-848","Yu-Gi-Oh! Reshef of Destruction","",["Yu-Gi-Oh! Duel Monsters 8: Hametsu no Dai Jashin","Yu-Gi-Oh! Reshef le Destructeur","Yu-Gi-Oh! Reshef der Zerstörer","Yu-Gi-Oh! Reshef el Destructor","Yu-Gi-Oh! Reshef el Distruttore"],2003,null,"Konami","Konami"],
["eu-849","Yu-Gi-Oh! The Sacred Cards","",["Yu-Gi-Oh! Duel Monsters 7: Kettou Toshi Densetsu","Yu-Gi-Oh! Dungeon Les Cartes Sacrées","Yu-Gi-Oh! Die Heiligen Karten","Yu-Gi-Oh! Las Cartas Sagradas","Yu-Gi-Oh! Le Carte Leggendarie"],2002,null,"Konami","Konami"],
["eu-850","Yu-Gi-Oh! Ultimate Masters Edition - World Championship Tournament 2006","Yu-Gi-Oh! Ultimate Masters: World Championship Tournament 2006",["Yu-Gi-Oh! Ultimate Masters: World Championship Tournament 2006","Yu-Gi-Oh! Duel Monsters Expert 2006"],2006,null,"Konami","Konami"],
["eu-851","Yu-Gi-Oh! World Championship Tournament 2004","",["Yu-Gi-Oh! Duel Monsters Expert 3"],2004,null,"Konami","Konami"],
["eu-852","Yu-Gi-Oh! Worldwide Edition: Stairway to the Destined Duel","",[],2003,null,"KCEJ","Konami"],
["eu-853","Zapper: One Wicked Cricket","",[],2003,2003,"Atomic Planet","Infogrames"],
["eu-854","Zidane: Football Generation 2002","",[],2002,2002,"Aqua Pacific","Cryo Interactive"],
["eu-855","Zoey 101","",[],2007,null,"Barking Lizards","THQ"],
["eu-856","Zone of the Enders: The Fist of Mars","",["Zone of the Enders: 2173 Testament"],2001,null,"Sunrise Interactive","Konami"],
["eu-857","ZooCube","",[],2002,null,"PuzzleKings, Graphic State","Acclaim Entertainment"],
["eu-858","Zooo: Action Puzzle Game","",["Minna no Soft Series: Zooo"],2005,2005,"Buddiez, Inc.","Success ^{JP}\nIgnition Entertainment ^{PAL}"]
].map(([id,title,original,aliases,year,euYear,developer,publisher])=>({id,title,original:original||title,aliases,year,euYear,developer,publisher}));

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

// GBA Museum 3.2 — European index. Sources: Wikipedia GBA list and on-demand Wikimedia APIs.
const EU_LIST_SOURCE='https://en.wikipedia.org/wiki/List_of_Game_Boy_Advance_games';
const EU_OWNED={'001':'eu-554','002':'eu-555','003':'eu-556','004':'eu-560','005':'eu-221','006':'eu-400','007':'eu-214','008':'eu-213','009':'eu-468','010':'eu-730','011':'eu-806','012':'eu-724','013':'eu-726','014':'eu-841','015':'eu-725','016':'eu-427','017':'eu-222','018':'eu-676','019':'eu-678','020':'eu-836','021':'eu-347','022':'eu-061','023':'eu-566','024':'eu-416','025':'eu-418','026':'eu-503','027':'eu-237','028':'eu-327','029':'eu-673','030':'eu-127','041':'eu-094'};
const EU_BY_ID=new Map(EU_CATALOGUE.map(c=>[c.id,c]));
const euNorm=s=>clean(s).replace(/[^a-z0-9]/g,'');
const euNames=c=>[c.title,c.original,...c.aliases].map(euNorm);
const euMatches=g=>{
 if(!['Europe','France'].includes(g.region))return null;
 if(g.catalogueId&&EU_BY_ID.has(g.catalogueId))return g.catalogueId;
 if(EU_OWNED[g.id])return EU_OWNED[g.id];
 const keys=[g.title,g.pcTitle,g.ebayQuery].map(euNorm).filter(x=>x.length>3);
 const matches=EU_CATALOGUE.filter(c=>euNames(c).some(n=>keys.includes(n)));
 return matches.length===1?matches[0].id:null;
};
const euOwnership=new Map();
for(const g of allGames){const id=euMatches(g);if(id&&!euOwnership.has(id))euOwnership.set(id,g)}
const euOwned=c=>euOwnership.get(c.id);
const euBase=c=>{
 const owned=euOwned(c), e=EU_EDITORIAL[c.id];
 return {genre:owned?genreTypes(owned)[0]:e?.[0]||'',synopsis:owned?.synopsis||e?.[1]||'',gameplay:e?.[2]||EU_OWNED_GAMEPLAY[c.id]||owned?.desc||'',image:owned?.image||'',owned};
};
const EU_CACHE_KEY='gbaMuseum.eu.enrichment.v1';
let euCache=read(EU_CACHE_KEY,{});
if(!euCache||typeof euCache!=='object'||Array.isArray(euCache))euCache={};
const euCached=c=>euCache[c.id]||{};
function euStore(c,data){euCache={...euCache,[c.id]:data};save(EU_CACHE_KEY,euCache)}
const euGenre=c=>euBase(c).genre||euCached(c).genres?.[0]||'';
const euYearLabel=c=>c.euYear?c.euYear+' · Europe':c.year?c.year+' · année connue, Europe non datée':'Année inconnue';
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
 const req=await euApi('en.wikipedia.org',{action:'query',...euWikiProps,titles:[...new Set([c.original,c.title,c.original+' (video game)',c.original+' (Game Boy Advance game)'])].slice(0,4).join('|')});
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
function euWikiPhoto(c,d){
 const local=euBase(c).image;
 if(local)return {url:local,caption:'Photographie de ta collection'};
 if(euValidImage(d?.image?.url))return {url:d.image.url,caption:'Illustration proposée par Wikipédia',source:d.image.source};
 return null;
}
const euThumb=(c,d={})=>{
 const im=euWikiPhoto(c,d);
 return im?'<img loading="lazy" src="'+esc(im.url)+'" alt="'+esc('Illustration de '+c.title)+'" onerror="this.replaceWith(Object.assign(document.createElement(\'div\'),{className:\'placeholder\',textContent:\'Illustration indisponible\'}))">':'<div class="placeholder" style="height:100%;display:grid;place-content:center;text-align:center;gap:8px;padding:14px"><span style="font-size:26px;letter-spacing:.08em;font-weight:800;color:#b9b1f1">GBA</span><small>Illustration à compléter</small></div>';
};
function euArticleLink(a){
 return a?'<a target="_blank" rel="noopener" href="'+esc(euRevUrl(a))+'">'+esc(a.title)+' · Wikipédia '+esc(a.lang.toUpperCase())+'</a>':'';
}
function euAttribution(a){return a?'<p class="tiny muted" style="margin-top:8px">Extrait de '+euArticleLink(a)+' (contributeurs Wikipédia, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" target="_blank" rel="noopener">CC BY-SA 4.0</a>). Extrait abrégé ; non traduit automatiquement.</p>':''}
function euExcerpt(t,a){return '<p style="white-space:pre-line">'+esc(t)+'</p>'+euAttribution(a)}
async function euLoad(c,force=false){
 const prior=euCached(c);
 if(!force&&prior.loaded&&Date.now()-prior.loaded<7*86400000)return prior;
 const found=await euFind(c);
 if(!found){const data={loaded:Date.now(),notFound:true};euStore(c,data);return data}
 const opts=[found.fr&&['fr',found.fr],['en',found.en]].filter(Boolean);
 const primary=opts[0],source=euArticle(primary[0],primary[1]),d={loaded:Date.now(),article:source,genres:[],synopsis:'',gameplay:'',intro:primary[1].extract||'',introSource:source};
 const imageOption=opts.find(([lang,p])=>euValidImage(p.thumbnail?.source)&&p.pageimage);
 if(imageOption){const [lang,p]=imageOption;d.image={url:p.thumbnail.source,source:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(p.pageimage.replace(/ /g,'_'))}}
 const item=found.en.pageprops?.wikibase_item;
 if(item){d.item=item;try{d.genres=await euWikidata(item)}catch{d.genresError=true}}
 for(const [lang,p] of opts){
  if(d.synopsis&&d.gameplay)break;
  try{
   const secs=await euSections(lang,p);
   for(const [field,re] of [['synopsis',/^(plot|story|storyline|synopsis|intrigue|scénario|histoire|trame)$/i],['gameplay',/^(gameplay|game mechanics|système de jeu|jouabilité|principe du jeu|mécaniques de jeu)$/i]]){
    if(d[field])continue;
    const sec=secs.find(s=>re.test(euPlain(s.line).replace(/<[^>]*>/g,'')));
    if(sec){d[field]=await euSectionText(lang,p,sec);d[field+'Source']=euArticle(lang,p)}
   }
  }catch{d.sectionsError=true}
 }
 euStore(c,d);return d;
}
function euNavigation(){
 const style=document.createElement('style');style.textContent='button:disabled{opacity:.42;cursor:default;transform:none}.photo-panel .placeholder{min-height:200px}@media(max-width:600px){.header{height:auto;min-height:88px;padding-block:12px;gap:8px;flex-wrap:wrap}.header .brand{margin-right:auto}.header #catalogue-nav{margin-left:0!important;margin-right:0!important}.header .nav-link{font-size:13px}}';document.head.appendChild(style);
 const nav=document.querySelector('header .nav-link');
 if(nav&&!document.querySelector('#catalogue-nav')){
 nav.insertAdjacentHTML('beforebegin','<a class="nav-link" id="catalogue-nav" href="?catalogue=eu" style="margin-left:auto;margin-right:18px">Catalogue Europe</a>');
 }
}
function renderEUCatalogue(){
 const baseCount=EU_CATALOGUE.filter(c=>euOwned(c)).length;
 document.title='GBA Museum — Catalogue Europe';
 app.innerHTML='<section class="hero"><div><span class="meta">GAME BOY ADVANCE · EUROPE / PAL</span><h1>Catalogue européen</h1><p class="muted">Les jeux parus en Europe, indépendamment de ta collection.</p></div><a class="button" href="index.html">Ma collection</a></section><section class="stats"><div class="stat"><small>Références Europe / PAL</small><strong>'+EU_CATALOGUE.length+'</strong><small>Liste Wikipédia · 17/12/2026</small></div><div class="stat"><small>Déjà dans ma collection</small><strong>'+baseCount+'</strong><small>Correspondances européennes</small></div><div class="stat"><small>Progression du catalogue</small><strong>'+Math.round(baseCount/EU_CATALOGUE.length*1000)/10+' %</strong><small>Hors compilations et éditions importées non rapprochées</small></div></section><p class="notice">Le catalogue est distinct de tes jeux. Un astérisque (*) indique une année connue mais sans date européenne renseignée ; les genres, textes et illustrations manquants peuvent être recherchés à l’ouverture des fiches. <a target="_blank" rel="noopener" href="'+EU_LIST_SOURCE+'">Source : liste Wikipédia</a>.</p><div class="controls"><input id="eu-q" placeholder="Rechercher un titre européen…" aria-label="Rechercher un titre"><select id="eu-year" aria-label="Année"><option value="">Toutes années</option>'+[...new Set(EU_CATALOGUE.map(c=>c.year))].filter(Boolean).sort().map(y=>'<option>'+y+'</option>').join('')+'</select><select id="eu-genre" aria-label="Genre"><option value="">Tous les genres</option><option value="__missing">Genre à compléter</option>'+[...new Set(EU_CATALOGUE.map(euGenre).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr')).map(g=>'<option>'+esc(g)+'</option>').join('')+'</select><select id="eu-owned" aria-label="Collection"><option value="">Tous les jeux</option><option value="yes">Dans ma collection</option><option value="no">À collectionner</option></select></div><div class="actions" style="justify-content:space-between;margin:12px 0"><p class="count" id="eu-count"></p><div class="actions"><button id="eu-prev">‹ Précédent</button><button id="eu-next">Suivant ›</button></div></div><div id="eu-grid" class="grid"></div><div class="actions" style="justify-content:center;margin:20px 0"><button id="eu-prev2">‹ Précédent</button><span id="eu-page" class="muted" style="align-self:center"></span><button id="eu-next2">Suivant ›</button></div>';
 let page=0,per=36;
 const draw=()=>{
  const q=euNorm(document.querySelector('#eu-q').value),yr=document.querySelector('#eu-year').value,ge=document.querySelector('#eu-genre').value,own=document.querySelector('#eu-owned').value;
  const results=EU_CATALOGUE.filter(c=>(!q||euNames(c).some(n=>n.includes(q)))&&(!yr||String(c.year)===yr)&&(!ge||(ge==='__missing'?!euGenre(c):euGenre(c)===ge))&&(!own||(own==='yes'?!!euOwned(c):!euOwned(c)))).sort((a,b)=>a.title.localeCompare(b.title,'fr'));
  const num=Math.max(1,Math.ceil(results.length/per));page=Math.min(page,num-1);
  document.querySelector('#eu-count').textContent=results.length+' jeu'+(results.length===1?'':'x')+' · page '+(page+1)+'/'+num;
  document.querySelector('#eu-page').textContent=(page+1)+' / '+num;
  document.querySelector('#eu-prev').disabled=document.querySelector('#eu-prev2').disabled=page===0;
  document.querySelector('#eu-next').disabled=document.querySelector('#eu-next2').disabled=page>=num-1;
  document.querySelector('#eu-grid').innerHTML=results.slice(page*per,(page+1)*per).map(c=>'<a class="game" href="?titre='+encodeURIComponent(c.id)+'"><div class="game-media">'+euThumb(c,euCached(c))+'</div><div class="game-content"><span class="meta">PAL · '+esc(c.euYear||c.year||'—')+(c.euYear?'':'*')+'</span><h2>'+esc(c.title)+'</h2><p class="muted tiny">'+esc(euGenre(c)||'Genre à compléter')+'</p><div class="score-chips" style="margin-top:auto">'+(euOwned(c)?'<span class="score-chip up">✓ Dans ma collection</span>':'<span class="score-chip">À collectionner</span>')+'</div></div></a>').join('')||'<p class="no-results">Aucun jeu ne correspond.</p>';
 };
 document.querySelectorAll('#eu-q,#eu-year,#eu-genre,#eu-owned').forEach(e=>e.addEventListener('input',()=>{page=0;draw()}));
 for(const k of ['#eu-prev','#eu-prev2'])document.querySelector(k).onclick=()=>{page--;draw();window.scrollTo({top:0,behavior:'smooth'})};
 for(const k of ['#eu-next','#eu-next2'])document.querySelector(k).onclick=()=>{page++;draw();window.scrollTo({top:0,behavior:'smooth'})};
 draw();
}
function renderEUDetail(c){
 document.title='GBA Museum — '+c.title;
 const base=euBase(c);
 const draw=(d={},state='')=>{
  const im=euWikiPhoto(c,d);
  const genre=base.genre||d.genres?.join(' · ')||'Genre à compléter';
  const synopsis=base.synopsis?'<p>'+esc(base.synopsis)+'</p>':d.synopsis?euExcerpt(d.synopsis,d.synopsisSource):'<p class="muted">Synopsis détaillé non disponible dans les sources consultées.</p>';
  const gameplay=base.gameplay?'<p>'+esc(base.gameplay)+'</p>':d.gameplay?euExcerpt(d.gameplay,d.gameplaySource):'<p class="muted">Gameplay détaillé à compléter ; aucune section spécifique vérifiée.</p>';
  app.innerHTML='<a class="back" href="?catalogue=eu">‹ Catalogue Europe</a><section class="detail-head"><div class="panel photo-panel">'+euThumb(c,d)+'<small>'+esc(im?.caption||'Aucune illustration libre identifiée pour cette fiche.')+(im?.source?' · <a target="_blank" rel="noopener" href="'+esc(im.source)+'">Fichier, auteur et licence</a>':'')+'</small></div><div class="info"><span class="meta">GAME BOY ADVANCE · EUROPE / PAL</span><h1>'+esc(c.title)+'</h1>'+(c.original!==c.title?'<p class="muted">Autre titre : '+esc(c.original)+'</p>':'')+'<dl class="fields"><div><dt>Année</dt><dd>'+esc(euYearLabel(c))+'</dd></div><div><dt>Genre</dt><dd>'+esc(genre)+(d.item&&!base.genre?' · <a target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/'+esc(d.item)+'">Wikidata</a>':'')+'</dd></div><div><dt>Développeur</dt><dd>'+esc(c.developer||'À compléter')+'</dd></div><div><dt>Éditeur</dt><dd>'+esc((c.publisher||'À compléter').replace(/\^\{([^}]+)\}/g,' ($1)'))+'</dd></div></dl>'+(c.aliases.length?'<p class="muted tiny">Autres titres : '+esc(c.aliases.join(' · '))+'</p>':'')+'<div class="actions">'+(base.owned?'<a class="button primary" href="?jeu='+encodeURIComponent(base.owned.id)+'">✓ Voir ma fiche personnelle</a>':'<button class="primary" id="eu-add" '+(state==='Recherche des informations…'?'disabled':'')+'>+ Ajouter à ma collection</button>')+'<a class="button" target="_blank" rel="noopener" href="'+esc(d.article?.url||euWikiSearch(c))+'">Wikipédia</a></div><p class="tiny muted">'+(state?esc(state):d.notFound?'Aucun article spécifique à ce jeu GBA n’a été identifié.':d.loaded?'Informations récupérées le '+new Date(d.loaded).toLocaleDateString('fr-FR')+'.':'Recherche de la fiche en cours…')+'</p><div class="actions"><button id="eu-refresh" '+(state==='Recherche des informations…'?'disabled':'')+'>Rechercher / actualiser la fiche</button></div></div></section><section class="market panel"><h2>Synopsis</h2><div style="margin-top:12px">'+synopsis+'</div>'+(base.synopsis&&d.synopsis?'<details><summary>Complément Wikipédia</summary>'+euExcerpt(d.synopsis,d.synopsisSource)+'</details>':'')+'</section><section class="market panel"><h2>Gameplay</h2><div style="margin-top:12px">'+gameplay+'</div>'+(base.gameplay&&d.gameplay?'<details><summary>Complément Wikipédia</summary>'+euExcerpt(d.gameplay,d.gameplaySource)+'</details>':'')+'</section>'+(d.intro?'<section class="market panel"><h2>Présentation encyclopédique</h2><div style="margin-top:12px">'+euExcerpt(d.intro,d.introSource)+'</div><p class="notice">Les articles peuvent traiter de plusieurs versions d’un jeu : certains détails ne sont pas spécifiques à la GBA.</p></section>':'')+'<p class="muted tiny">Source de l’index : <a target="_blank" rel="noopener" href="'+EU_LIST_SOURCE+'">Wikipédia, List of Game Boy Advance games</a>. Les descriptions locales sont des notices éditoriales ; les extraits Wikipédia sont attribués. Les informations non confirmées restent à compléter. Aucune valeur marchande n’est attribuée par défaut.</p><div id="editor"></div>';
  if(!base.owned)document.querySelector('#eu-add').onclick=()=>{
   const typ=base.genre||d.genres?.[0]||'À compléter';
   editor({catalogueId:c.id,title:c.title,year:c.euYear||c.year,region:'Europe',genre:typ,types:typ==='À compléter'?[]:[typ],synopsis:base.synopsis||'',desc:base.gameplay||'',condition:'Cartouche seule',language:'À vérifier',ebayQuery:c.original},true);
  };
  document.querySelector('#eu-refresh').onclick=()=>load(true);
 };
 const load=async(force=false)=>{draw(euCached(c),'Recherche des informations…');try{const d=await euLoad(c,force);draw(d)}catch{draw(euCached(c),'Recherche indisponible pour le moment. Les informations locales sont conservées ; réessaie plus tard.')}};
 const cached=euCached(c);draw(cached);if(!cached.loaded||Date.now()-cached.loaded>7*86400000)load();
}

euNavigation();const params=new URLSearchParams(location.search);const selected=allGames.find(g=>g.id===params.get('jeu'));const euSelected=EU_BY_ID.get(params.get('titre'));if(selected)renderDetail(selected);else if(euSelected)renderEUDetail(euSelected);else if(params.get('catalogue')==='eu')renderEUCatalogue();else renderHome();

