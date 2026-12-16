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
 app.innerHTML='<section class="hero"><div><h1>Ma collection</h1><p class="muted">Les cartouches, leur histoire et leur valeur.</p></div><div class="actions"><button id="add" class="primary">+ Ajouter un jeu</button></div></section><section class="stats"><div class="stat"><small>Références</small><strong>'+allGames.length+'</strong><small>Game Boy Advance</small></div><div class="stat"><small>Total indicatif € (eBay / anciennes estimations)</small><strong>'+money(total)+'</strong><small>'+missing+' sans estimation</small></div><div class="stat"><small>PriceCharting · relevés datés</small><strong>'+usd(pcTotal)+'</strong><small>'+pcObserved+' / '+allGames.length+' références</small></div><div class="stat"><small>Suivi eBay</small><strong>'+observed+' / '+allGames.length+'</strong><small>Avec relevés de prix</small></div></section><p class="notice">PriceCharting (USD) et eBay (EUR) sont deux cotations indépendantes. Les anciens index non datés ne comptent pas dans le total PriceCharting. Les courbes affichent uniquement des observations réelles.</p><div class="controls"><input id="q" placeholder="Rechercher un jeu…" aria-label="Rechercher un jeu"><select id="r" aria-label="Région"><option value="">Toutes régions</option>'+[...new Set(allGames.map(g=>g.region))].map(r=>'<option>'+esc(r)+'</option>').join('')+'</select><select id="genre" aria-label="Genre"><option value="">Tous les genres</option>'+[...new Set(allGames.flatMap(genreOptions))].sort((a,b)=>a.localeCompare(b,'fr')).map(r=>'<option>'+esc(r)+'</option>').join('')+'</select><select id="sort" aria-label="Trier"><option value="title">Titre A–Z</option><option value="pc">Cote PriceCharting décroissante</option><option value="value">Valeur eBay / estimée décroissante</option><option value="mc">Metacritic décroissant</option><option value="gr">GameRankings décroissant</option><option value="year">Année</option></select></div><p class="count" id="count"></p><div class="grid" id="list"></div><details class="panel form-section"><summary>Sauvegarde et partage de mes modifications</summary><p class="muted">Tes ajouts manuels sont enregistrés sur cet appareil. Pour les partager avec ton iPhone, télécharge les fichiers modifiés et remplace-les sur ton hébergement GitHub Pages.</p><div class="actions" style="margin-top:12px"><button id="export-games">Exporter games.js</button><button id="export-prices">Exporter prices.js</button><button id="export-pc">Exporter pricecharting.js</button></div></details><div id="editor"></div>';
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
function editor(g){
 let host=document.querySelector('#editor'),original=g||{},photo=original.image||'';
 host.innerHTML='<section class="panel form-section"><h2>'+(g?'Modifier la fiche':'Ajouter un jeu')+'</h2><form id="game-form" class="form-grid"><label class="full">Titre<input name="title" value="'+esc(original.title)+'" required></label><label>Année<input name="year" type="number" min="1980" max="2100" value="'+esc(original.year)+'" required></label><label>Genre général<input name="genre" value="'+esc(original.genre)+'" required></label><label class="full">Type de jeu (genre principal puis types secondaires, séparés par des virgules)<input name="types" value="'+esc(g?genreTypes(original).join(', '):'')+'" placeholder="Ex. RPG tactique, Stratégie au tour par tour"></label><label>Région<select name="region">'+['Europe','France','Japon','USA','À vérifier'].map(r=>'<option'+(r===original.region?' selected':'')+'>'+r+'</option>').join('')+'</select></label><label>Langue<input name="language" value="'+esc(original.language)+'"></label><label>État<input name="condition" value="'+esc(original.condition||'Cartouche seule')+'"></label><label>Référence cartouche<input name="code" value="'+esc(original.code)+'"></label><label>Prix d’achat (€)<input name="purchase" type="number" step=".01" min="0" value="'+esc(original.purchase)+'"></label><label>Estimation initiale (€)<input name="value" type="number" step=".01" min="0" value="'+esc(original.value)+'"></label><label class="full">Synopsis<textarea rows="4" name="synopsis">'+esc(original.synopsis) +'</textarea></label><label class="full">Photo de la cartouche<input id="photo" type="file" accept="image/*"><small>Une photo JPEG, PNG ou WebP est intégrée à la fiche et à sa miniature.</small></label><div id="photo-preview" class="full"></div><label>Metacritic /100<input type="number" name="metacritic" min="0" max="100" value="'+esc(original.metacritic)+'"></label><label>GameRankings %<input type="number" name="grScore" step="0.01" min="0" max="100" value="'+esc(original.grScore)+'"></label><label class="full">Lien PriceCharting (URL exacte du jeu)<input type="url" name="pcUrl" value="'+esc(original.pcUrl)+'"></label><label class="full">Nom exact dans PriceCharting (optionnel, pour l’API)<input name="pcTitle" value="'+esc(original.pcTitle)+'"></label><label class="full">Mots-clés eBay (titre précis)<input name="ebayQuery" value="'+esc(original.ebayQuery||original.title)+'"></label><div class="actions full"><button type="submit" class="primary">Enregistrer la fiche</button><button type="button" id="cancel-edit">Annuler</button></div><p class="message full" id="edit-message"></p></form></section>';
 document.querySelector('#cancel-edit').onclick=()=>host.replaceChildren();
 const preview=()=>document.querySelector('#photo-preview').innerHTML=photo?'<img style="max-width:240px;border-radius:8px" src="'+esc(photo)+'" alt="Aperçu de la photo">':'';
 preview();host.scrollIntoView({behavior:'smooth'});
 document.querySelector('#photo').onchange=e=>{const f=e.target.files[0];if(!f)return;const im=new Image();let u=URL.createObjectURL(f);im.onload=()=>{const c=document.createElement('canvas'),s=Math.min(1,800/Math.max(im.width,im.height));c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);photo=c.toDataURL('image/jpeg',.78);URL.revokeObjectURL(u);preview()};im.onerror=()=>{URL.revokeObjectURL(u);document.querySelector('#edit-message').textContent='Image illisible. Essaie un JPEG ou PNG.'};im.src=u};
 document.querySelector('#game-form').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target),get=n=>String(f.get(n)||'').trim(),num=n=>get(n)===''?null:Number(get(n));let id=g?.id||String(Math.max(0,...allGames.map(g=>Number(g.id)||0))+1).padStart(3,'0');let updated={...original,id,title:get('title'),year:num('year'),genre:get('genre'),region:get('region'),language:get('language'),condition:get('condition'),code:get('code'),purchase:num('purchase'),value:num('value'),desc:original.desc||'',types:get('types').split(',').map(t=>t.trim()).filter(Boolean),synopsis:get('synopsis'),metacritic:num('metacritic'),grScore:num('grScore'),pcUrl:get('pcUrl'),pcTitle:get('pcTitle'),pcConsole:({'Japon':'JP GameBoy Advance','USA':'GameBoy Advance','France':'PAL GameBoy Advance','Europe':'PAL GameBoy Advance'})[get('region')]||null,image:photo,ebayQuery:get('ebayQuery')||get('title')};if(g&&updated.metacritic!==original.metacritic){updated.metacriticNote='Note modifiée manuellement';updated.metacriticUrl=null}if(g&&updated.grScore!==original.grScore){updated.grReviews=null;updated.ratingsNote='Note GameRankings modifiée manuellement.'}if(updated.pcTitle!==original.pcTitle||updated.pcConsole!==original.pcConsole)delete updated.pcId;if(!g||updated.ebayQuery!==original.ebayQuery||updated.title!==original.title){updated.ebayRequired='';updated.ebayExclude=''}let next={...overrides,[id]:updated};if(!save('gbaMuseum.games.v2',next)){document.querySelector('#edit-message').textContent='Impossible d’enregistrer sur cet appareil (espace insuffisant). Essaie une photo plus légère.';return}overrides=next;mergeGames();location.href='?jeu='+encodeURIComponent(id)}
}
const id=new URLSearchParams(location.search).get('jeu');const selected=allGames.find(g=>g.id===id);if(selected)renderDetail(selected);else renderHome();
