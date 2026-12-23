/* Camera and local OCR controller — works without an account. */
(()=>{'use strict';
const $=id=>document.getElementById('tr-'+id),lang=$('lang'),status=$('status'),progress=$('progress'),video=$('video'),photo=$('photo'),view=$('view'),crop=$('crop'),overlay=$('overlay'),original=$('original'),result=$('result');
const CACHE='gba-museum-translation-assets-v1',MODEL_CACHE='gba-museum-translation-models-v1',base=new URL('./translation-assets/',location.href);
const M=window.GBATranslationMatch,mode=$('mode');
const common=['tesseract/tesseract.min.js','tesseract/worker.min.js','tesseract/tesseract-core-simd-lstm.wasm.js','tesseract/tesseract-core-lstm.wasm.js','transformers/transformers.min.js','transformers/ort-wasm.wasm','transformers/ort-wasm-simd.wasm'];
const ranges={bottom:[.04,.55,.92,.41],middle:[.04,.23,.92,.54],full:[.02,.02,.96,.96],top:[.04,.04,.92,.43]};
let stream=null,source=null,ocr=null,ocrLang='',engine=null,seq=0,pending=new Map(),ready=false,busy=false,preparing=false,loop=0,lastText='',lastResult='',objectUrl='',registration=null,requestVersion=0,modelError='';
let packs=[],pack=null,compiled=null,position=-1,db=null,customRect=[.05,.30,.90,.18],autoRect=null,drag=null,lastFrame=null,lastFingerprint=null,latestRaw='';
const PILOT={id:'pilot-ao7j',title:'One Piece: Nanatsu Shima no Daihihou',language:'ja',code:'AGB-AO7J-JPN',note:'Pack expérimental : un dialogue et un écran de menu identifiés sur tes captures. Ce n’est pas le script intégral.',revision:2,entries:[{original:'ちゅうだんしたばしょからはじめますか？',fr:'Reprendre là où tu t’étais arrêté ?',visuals:[]},{original:'HP / MP / しょじきん / ベリー',fr:'Écran d’équipe : HP = points de vie ; MP = points de technique ou de magie. Les cases représentent les membres de l’équipe. Argent disponible en Berrys en bas. Les chiffres et les autres libellés ne sont pas traduits.',kind:'menu',visuals:[]}]};
function openDB(){return new Promise((resolve,reject)=>{let r=indexedDB.open('gba-museum-dialogues',1);r.onupgradeneeded=()=>{r.result.createObjectStore('packs',{keyPath:'id'})};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function dbAction(type,action){return new Promise((resolve,reject)=>{let tx=db.transaction('packs',type),r=action(tx.objectStore('packs'));tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
async function savePack(p){if(!db)throw Error('Stockage local indisponible.');await dbAction('readwrite',s=>s.put(p))}
function selectPack(id){pack=packs.find(p=>p.id===id)||null;compiled=pack?M.compile(pack):null;position=-1;if(pack){lang.value=pack.language;$('packlang').value=pack.language;$('index').value=1;$('index').max=pack.entries.length;$('packtitle').value=pack.title}clearReading();packUI()}
function packUI(){let sel=$('game');const selected=pack?.id||sel.value;sel.replaceChildren();for(const p of packs){let o=document.createElement('option');o.value=p.id;o.textContent=p.title;sel.appendChild(o)}if(selected)sel.value=selected;
 const n=pack?.entries.length||0,images=pack?.entries.reduce((a,e)=>a+(e.visuals?.length||0),0)||0;
 $('pack-info').textContent=pack?(n+' entrée(s) · '+images+' empreinte(s) personnelles'+(pack.id===PILOT.id?' · 2 repères visuels intégrés':'')+(pack.note?' · '+pack.note:'')):'Aucun pack. Importe un fichier bilingue.';$('export').disabled=!pack;$('append').disabled=!pack;$('prev').disabled=!pack;$('next').disabled=!pack;$('display').disabled=!pack;$('learn').disabled=!pack||!source||busy;
}
async function initPacks(){try{db=await openDB();packs=await dbAction('readonly',s=>s.getAll());let old=packs.find(p=>p.id===PILOT.id);if(!old){await savePack(PILOT);packs.push(PILOT)}else if((old.revision||0)<PILOT.revision){let entries=[...old.entries];for(const e of PILOT.entries)if(!entries.some(x=>M.norm(x.original,'ja')===M.norm(e.original,'ja')))entries.push(e);let updated={...old,revision:PILOT.revision,note:PILOT.note,entries};await savePack(updated);packs=packs.map(p=>p.id===updated.id?updated:p)}selectPack(packs.find(p=>p.id===PILOT.id)?.id||packs[0]?.id)}catch(e){packs=[PILOT];selectPack(PILOT.id);tell('Les packs importés ne peuvent pas être sauvegardés : '+e.message,true)}}
async function installPack(text,name,append=false){let p=M.parse(text,name,append&&pack?pack.language:$('packlang').value);if(append){if(!pack)throw Error('Choisis un pack.');if(p.language!==pack.language)throw Error('La langue ne correspond pas au pack.');if(pack.entries.length+p.entries.length>16000)throw Error('Pack trop grand.');const seen=new Set(pack.entries.map(e=>M.norm(e.original,pack.language)+'\\0'+e.fr)),added=p.entries.filter(e=>{let k=M.norm(e.original,p.language)+'\\0'+e.fr;if(seen.has(k))return false;seen.add(k);return true});p={...pack,entries:[...pack.entries,...added],note:pack.note||'Pack personnel'};await savePack(p);packs=packs.map(old=>old.id===p.id?p:old)}else{p.id=crypto.randomUUID?.()||String(Date.now());await savePack(p);packs.push(p)}stop();selectPack(p.id);await check();tell('Pack sauvegardé · '+p.entries.length+' dialogue(s).');}
function currentIndex(){return Math.max(0,Math.min((pack?.entries.length||1)-1,Number($('index').value||1)-1))}
function clearReading(){original.value='';lastText='';lastResult='';lastFingerprint=null;latestRaw='';$('confidence').textContent='';$('candidates').replaceChildren();$('candidates').hidden=true;display('')}
function showEntry(i,why='Entrée choisie manuellement',score=null){if(!pack?.entries[i])return;position=i;$('index').value=i+1;const e=pack.entries[i];original.value=e.original;lastText=e.original;lastResult=e.fr;display(e.fr);$('confidence').textContent=why+(score===null?'':' · '+Math.round(score*100)+' %')+' · '+(i+1)+' / '+pack.entries.length;$('candidates').hidden=true;tell((e.kind==='menu'?'Repère de menu (traduction partielle)':'Dialogue prétraduit')+' · '+(i+1)+' / '+pack.entries.length)}
function showCandidates(list,why){const box=$('candidates');box.replaceChildren();let options=list.slice(0,5);if(!options.length&&pack?.entries.length<=8){options=pack.entries.map((e,i)=>({i,similarity:null}))}
 box.hidden=!options.length;if(options.length){let label=document.createElement('p');label.className='tr-mini';label.textContent=list.length?'Correspondances possibles : vérifie avant de choisir.':'Entrées du pack disponibles (non reconnues) : choisis uniquement si tu reconnais cet écran.';box.append(label)}
 for(const m of options){const e=pack.entries[m.i],b=document.createElement('button'),strong=document.createElement('strong');strong.textContent=e.fr;b.append(strong,document.createTextNode(e.original+(m.similarity===null?'':' · ressemblance '+Math.round(m.similarity*100)+' %')));b.onclick=()=>{$('auto').checked=false;clearTimeout(loop);showEntry(m.i,'Entrée validée manuellement');};box.append(b)}
 tell(why,true)}
function noMatch(t,conf,manual=false){original.value=t;display('');$('confidence').textContent=(manual?'Recherche manuelle':('Confiance OCR : '+Math.round(conf||0)+' %'))+' · aucune correspondance confirmée. '+(pack?.id===PILOT.id?'Le pack pilote ne couvre que deux écrans.':'Ce texte peut ne pas être dans le pack.');}
function pilotMatch(f){if(pack?.id!==PILOT.id)return false;const ranking=M.pilotVisual(f.gray,f.width,f.height),hit=ranking[0];if(!hit||hit.similarity<hit.threshold||hit.similarity-(ranking[1]?.similarity||0)<.12)return false;const target=hit.key==='resume'?PILOT.entries[0]:PILOT.entries[1],i=pack.entries.findIndex(e=>M.norm(e.original,'ja')===M.norm(target.original,'ja'));if(i<0)return false;showEntry(i,hit.key==='party'?'Repère de menu reconnu · traduction partielle':'Dialogue reconnu visuellement');return true}

$('game').onchange=async()=>{stop();selectPack($('game').value);await check()};
$('import').onclick=()=>$('packfile').click();$('packfile').onchange=async e=>{let f=e.target.files?.[0];e.target.value='';if(!f)return;try{if(f.size>8000000)throw Error('Fichier trop volumineux (8 Mo maximum).');await installPack(await f.text(),f.name)}catch(e){tell(e.message,true)}};
$('newpack').onclick=async()=>{try{await installPack($('paste').value,$('packtitle').value||'Dialogues');$('paste').value=''}catch(e){tell(e.message,true)}};
$('append').onclick=async()=>{try{await installPack($('paste').value,pack.title,true);$('paste').value=''}catch(e){tell(e.message,true)}};
$('export').onclick=()=>{if(!pack)return;const {id,...p}=pack,a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));a.href=url;a.download=(pack.title.replace(/[^\p{L}\p{N}-]+/gu,'-')||'dialogues')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
$('prev').onclick=()=>{$('auto').checked=false;clearTimeout(loop);if(pack)showEntry(Math.max(0,currentIndex()-1))};$('next').onclick=()=>{$('auto').checked=false;clearTimeout(loop);if(pack)showEntry(Math.min(pack.entries.length-1,currentIndex()+1))};$('display').onclick=()=>{$('auto').checked=false;clearTimeout(loop);showEntry(currentIndex())};
$('learn').onclick=async()=>{if(!pack||!source||busy)return;$('auto').checked=false;clearTimeout(loop);try{let i=currentIndex(),f=frame();if(!f)throw Error('Cadre le texte du dialogue à mémoriser.');const fp=M.fingerprint(f.gray,f.width,f.height);if(!fp)throw Error('Image trop peu contrastée. Rapproche le téléphone.');const e=pack.entries[i],visuals=[...(e.visuals||[])];if(!visuals.includes(fp))visuals.push(fp);const next={...pack,entries:pack.entries.map((entry,j)=>j===i?{...entry,visuals:visuals.slice(-4)}:entry)};await savePack(next);packs=packs.map(p=>p.id===next.id?next:p);pack=next;compiled=M.compile(pack);packUI();showEntry(i,'Empreinte visuelle mémorisée');tell('Empreinte enregistrée pour le dialogue '+(i+1)+'.')}catch(e){tell(e.message,true)}};
$('use-ocr').onclick=()=>{$('auto').checked=false;clearTimeout(loop);$('add-original').value=original.value};
$('add-entry').onclick=async()=>{if(!pack||busy||preparing)return;try{const p=M.parse(JSON.stringify({title:pack.title,language:pack.language,entries:[{original:$('add-original').value,fr:$('add-fr').value}]}));let e=p.entries[0];if(pack.entries.length>=16000)throw Error('Pack plein.');let existing=pack.entries.findIndex(x=>M.norm(x.original,pack.language)===M.norm(e.original,pack.language)&&x.fr===e.fr);if(existing>=0){showEntry(existing,'Dialogue déjà présent');return}const next={...pack,entries:[...pack.entries,e]};await savePack(next);packs=packs.map(p=>p.id===next.id?next:p);pack=next;compiled=M.compile(pack);packUI();$('index').max=pack.entries.length;$('auto').checked=false;clearTimeout(loop);showEntry(pack.entries.length-1,'Dialogue enregistré');$('add-original').value='';$('add-fr').value='';tell('Dialogue ajouté au pack local.')}catch(e){tell(e.message,true)}};
mode.onchange=async()=>{stop();$('manual').textContent=mode.value==='sync'?'Chercher dans le pack':'Traduire le texte';$('pack').hidden=mode.value!=='sync';if(mode.value==='sync'&&pack)lang.value=pack.language;clearReading();await check()};
const tell=(s,error=false)=>{status.textContent=s;status.dataset.error=String(error)};
function showProgress(n){progress.hidden=false;if(Number.isFinite(n))progress.value=Math.max(0,Math.min(1,n/100));else progress.removeAttribute('value')}
function controls(){const sync=mode.value==='sync',active=ready&&!busy&&!preparing&&(!sync||!!pack);$('camera').disabled=!active||!!stream;$('capture').disabled=!active||!source;$('stop').disabled=!source&&!stream;$('manual').disabled=sync?!pack||busy||preparing:!active;$('prepare').disabled=preparing||busy;lang.disabled=preparing||busy||!!source||sync&&!!pack;$('file').disabled=!active;$('importimage').disabled=!active;mode.disabled=preparing||busy||!!source;$('game').disabled=preparing||busy||!!source;$('import').disabled=preparing||busy||!!source;$('newpack').disabled=preparing||busy||!!source;$('append').disabled=preparing||busy||!!source||!pack;$('learn').disabled=!pack||!source||busy;$('add-entry').disabled=!pack||busy||preparing}
function display(text){result.textContent=text;overlay.textContent=text;overlay.hidden=!(text&&source&&$('show').checked)}
function imageBounds(){const w=source===video?video.videoWidth:photo.naturalWidth,h=source===video?video.videoHeight:photo.naturalHeight,b=view.getBoundingClientRect();if(!w||!h||!b.width||!b.height)return null;const ratio=Math.min(b.width/w,b.height/h);return {left:(b.width-w*ratio)/2,top:(b.height-h*ratio)/2,width:w*ratio,height:h*ratio,rect:b}}
function selectedRect(){const z=$('zone').value;return z==='custom'?customRect:z==='auto'?autoRect:ranges[z]||ranges.bottom}
function positionCrop(){const a=selectedRect(),b=imageBounds();view.dataset.draw=String($('zone').value==='custom');crop.hidden=!source||!a||!b;if(crop.hidden)return;crop.style.left=(b.left+a[0]*b.width)+'px';crop.style.top=(b.top+a[1]*b.height)+'px';crop.style.width=(a[2]*b.width)+'px';crop.style.height=(a[3]*b.height)+'px'}
function point(e){let b=imageBounds();if(!b)return null;return [M.clamp((e.clientX-b.rect.left-b.left)/b.width,0,1),M.clamp((e.clientY-b.rect.top-b.top)/b.height,0,1)]}
view.addEventListener('pointerdown',e=>{if(!source||$('zone').value!=='custom')return;let p=point(e);if(!p)return;e.preventDefault();drag=p;requestVersion++;clearTimeout(loop);view.setPointerCapture?.(e.pointerId)});
view.addEventListener('pointermove',e=>{if(!drag)return;let p=point(e);if(!p)return;customRect=[Math.min(drag[0],p[0]),Math.min(drag[1],p[1]),Math.abs(p[0]-drag[0]),Math.abs(p[1]-drag[1])];positionCrop()});
function finishDrag(){if(!drag)return;drag=null;if(customRect[2]<.04||customRect[3]<.025)customRect=[.05,.30,.90,.18];positionCrop();lastText='';schedule(100)}
view.addEventListener('pointerup',finishDrag);view.addEventListener('pointercancel',finishDrag);window.addEventListener('resize',positionCrop);
video.addEventListener('resize',()=>{if(source===video)aspect(video.videoWidth,video.videoHeight)});
function aspect(w,h){if(w&&h){view.style.aspectRatio=w+' / '+h;view.style.maxHeight='62vh';view.style.width='100%'}positionCrop()}
function assetPaths(l){return (mode.value==='sync'?common.filter(p=>p.startsWith('tesseract/')):common).concat('tesseract/'+(l==='ja'?'jpn':'eng')+'.traineddata').map(p=>new URL(p,base).href)}
async function localAssets(l){if(!window.caches)return false;const cache=await caches.open(CACHE);for(const url of assetPaths(l))if(!await cache.match(url))return false;return true}
const modelNames={en:'opus-mt-en-fr',ja:'opus-mt-ja-en'};
const modelFiles=['config.json','tokenizer.json','tokenizer_config.json','generation_config.json','onnx/encoder_model_quantized.onnx','onnx/decoder_model_merged_quantized.onnx'];
function modelUrls(l){return (l==='ja'?['ja','en']:['en']).flatMap(k=>modelFiles.map(f=>'https://huggingface.co/Xenova/'+modelNames[k]+'/resolve/main/'+f))}
async function localModels(l){const cache=await caches.open(MODEL_CACHE);for(const url of modelUrls(l))if(!await cache.match(url))return false;return true}
async function prepareModels(l){
 const cache=await caches.open(MODEL_CACHE),urls=modelUrls(l);
 for(let i=0;i<urls.length;i++){
  const url=urls[i];if(await cache.match(url))continue;
  tell('Téléchargement des modèles · fichier '+(i+1)+'/'+urls.length+' · '+url.split('/').pop()+'…');showProgress(45+45*i/urls.length);
  if(!navigator.onLine)throw Error('Modèle incomplet. Reconnecte-toi au Wi-Fi.');
  await cache.add(new Request(url,{mode:'cors',credentials:'omit',cache:'default'}));
 }
}
async function prepareAssets(l){const cache=await caches.open(CACHE),urls=assetPaths(l);for(let i=0;i<urls.length;i++){showProgress(5+35*i/urls.length);if(!await cache.match(urls[i]))await cache.add(new Request(urls[i],{cache:'reload'}))}}
function script(url){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=url;s.onload=resolve;s.onerror=()=>{s.remove();reject(Error('Bibliothèque OCR indisponible.'))};document.head.appendChild(s)})}
async function getOCR(l){
 if(ocr&&ocrLang===l)return ocr;
 if(ocr){await ocr.terminate();ocr=null}
 if(!window.Tesseract)await script(new URL('tesseract/tesseract.min.js',base).href);
 ocr=await Tesseract.createWorker(l==='ja'?'jpn':'eng',1,{workerPath:new URL('tesseract/worker.min.js',base).href,workerBlobURL:false,corePath:new URL('tesseract/',base).href,langPath:new URL('tesseract/',base).href.replace(/\/$/,''),gzip:false,cachePath:'gba-ocr-v1',logger:p=>{if(preparing){tell('Reconnaissance : '+(p.status==='loading language traineddata'?'chargement de la langue':'initialisation')+'…');showProgress(40+15*(p.progress||0))}}});
 await ocr.setParameters({tessedit_pageseg_mode:Tesseract.PSM.SINGLE_BLOCK,preserve_interword_spaces:'0'});ocrLang=l;return ocr;
}
function worker(){
 if(engine)return engine;engine=new Worker('./translation-worker.js?v=3',{type:'module'});
 engine.onmessage=e=>{let m=e.data;if(m.kind==='progress'){
   if(preparing||busy){const file=(m.file||'').split('/').pop();tell((m.model==='ja'?'Japonais–anglais':'Anglais–français')+' : '+(file||'chargement du moteur')+(Number.isFinite(m.progress)?' · '+Math.round(m.progress)+' %':'')+'…');showProgress(Number.isFinite(m.progress)?m.progress:null)}return
 }const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.ok?p.resolve(m):p.reject(Error(m.error))};
 engine.onerror=e=>{modelError=e.message||'Le moteur de traduction n’a pas pu démarrer.';for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error(modelError))}pending.clear();engine?.terminate();engine=null};
 return engine;
}
function rpc(kind,l,text=''){return new Promise((resolve,reject)=>{try{const w=worker(),id=++seq,timer=setTimeout(()=>{pending.delete(id);engine?.terminate();engine=null;reject(Error('Délai dépassé. Réessaie, avec le Wi-Fi si nécessaire.'))},kind==='check'?20000:900000);pending.set(id,{resolve,reject,timer});w.postMessage({id,kind,lang:l,text})}catch(e){reject(e)}})}
async function ensureSW(){
 if(!navigator.serviceWorker||!isSecureContext)throw Error('Le mode hors ligne nécessite Safari ou Chrome dans un contexte HTTPS.');
 registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});await navigator.serviceWorker.ready;
 const update=()=>{$('update').hidden=!registration.waiting};
 registration.addEventListener('updatefound',()=>{registration.installing?.addEventListener('statechange',update);update()});update();
 if(!navigator.serviceWorker.controller)await new Promise(resolve=>{const done=()=>{navigator.serviceWorker.removeEventListener('controllerchange',done);resolve()};navigator.serviceWorker.addEventListener('controllerchange',done);setTimeout(done,5000)});
 if(!navigator.serviceWorker.controller)throw Error('Actualise la page après installation du mode hors ligne.');
 if(navigator.onLine)await registration.update().catch(()=>{});
 if(registration.waiting)throw Error('Une nouvelle version est prête : touche Actualiser l’application.');
 const supported=await new Promise(resolve=>{const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();resolve(false)},1800);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data?.type==='GBA_TRANSLATION_V5')};navigator.serviceWorker.controller.postMessage({type:'GBA_TRANSLATION_CHECK'},[channel.port2])});
 if(!supported){if(registration.waiting)$('update').hidden=false;throw Error('Le traducteur attend le nouveau module hors ligne. Actualise l’application depuis son écran d’accueil, puis reviens ici.')}
}
$('update').onclick=()=>{if(registration?.waiting){$('update').disabled=true;navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});registration.waiting.postMessage({type:'GBA_ACTIVATE'})}};
async function check(){
 ready=false;controls();try{
  if(!await localAssets(lang.value)){tell(navigator.onLine?'Télécharge le pack de cette langue en Wi-Fi avant de jouer.':'Cette langue n’est pas encore téléchargée. Reconnecte-toi au Wi-Fi.');return}
  ready=mode.value==='sync'?!!pack:await localModels(lang.value);const installed=!!navigator.serviceWorker.controller;
  tell(ready&&installed?'Ressources locales disponibles. Tu peux ouvrir la caméra.':ready?'Ressources téléchargées. Actualise la page pour activer le mode hors ligne.':'Le modèle doit encore être préparé pour cette langue.');
 }catch(e){tell('Préparation nécessaire : '+e.message,true)}finally{controls()}
}
$('prepare').onclick=async()=>{
 if(preparing||busy)return;stop();preparing=true;ready=false;controls();let l=lang.value;
 try{
  tell('Préparation du stockage local…');showProgress();await ensureSW();
  if(navigator.storage?.persist)await navigator.storage.persist().catch(()=>false);
  if(!await localAssets(l)){if(!navigator.onLine)throw Error('Connecte-toi au Wi-Fi pour télécharger cette langue.');await prepareAssets(l)}
  await getOCR(l);
  if(mode.value==='universal'){await prepareModels(l);tell('Chargement des modèles de traduction…');showProgress();await rpc('prepare',l)}else if(!pack)throw Error('Sélectionne un pack de dialogues.');ready=true;
  const stored=(mode.value==='sync'||await localModels(l))&&await localAssets(l)&&!!navigator.serviceWorker.controller;
  tell(stored?'Prêt hors ligne pour cette langue. Vérifie une fois en mode avion avant de partir.':'Moteur prêt pour cette session, mais stockage hors ligne non confirmé. Libère de l’espace ou réessaie.',!stored);
 }catch(e){ready=false;tell('Préparation impossible : '+e.message+' Réessaie avec le Wi-Fi et suffisamment d’espace libre.',true)}finally{preparing=false;progress.hidden=true;controls()}
};
function stop(){requestVersion++;clearTimeout(loop);stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.hidden=true;photo.hidden=true;source=null;autoRect=null;drag=null;$('preview').hidden=true;crop.hidden=true;overlay.hidden=true;$('placeholder').hidden=false;if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=''}controls()}
$('camera').onclick=async()=>{
 if(!ready||busy)return;stop();if(!navigator.mediaDevices?.getUserMedia){tell('Caméra indisponible. Ouvre le site dans Safari/Chrome ou importe une image.',true);return}
 const v=++requestVersion;try{stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});if(v!==requestVersion){stream.getTracks().forEach(t=>t.stop());stream=null;return}const track=stream.getVideoTracks()[0];try{if(track?.getCapabilities?.().focusMode?.includes('continuous'))await track.applyConstraints({advanced:[{focusMode:'continuous'}]})}catch{}video.srcObject=stream;video.hidden=false;$('placeholder').hidden=true;await video.play();source=video;aspect(video.videoWidth,video.videoHeight);clearReading();autoRect=null;positionCrop();tell('Caméra active. Cadre le dialogue dans la zone violette.');controls();schedule(150)}catch(e){stop();tell('Impossible d’ouvrir la caméra. Vérifie son autorisation dans les réglages, ou importe une image.',true)}
};
$('stop').onclick=()=>{stop();tell('Caméra arrêtée.')};
$('importimage').onclick=()=>$('file').click();$('file').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';if(!file||!ready||busy)return;stop();objectUrl=URL.createObjectURL(file);photo.src=objectUrl;try{await photo.decode();photo.hidden=false;$('placeholder').hidden=true;source=photo;aspect(photo.naturalWidth,photo.naturalHeight);lastText='';lastResult='';controls();await scan(true)}catch{stop();tell('Image illisible. Essaie une photo JPEG ou PNG.',true)}};
function schedule(delay=850){clearTimeout(loop);if(source===video&&$('auto').checked&&ready&&!document.hidden&&!drag)loop=setTimeout(()=>scan(false),delay)}
function luminance(canvas){let ctx=canvas.getContext('2d',{willReadFrequently:true}),pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data,g=new Uint8Array(canvas.width*canvas.height);for(let i=0;i<g.length;i++)g[i]=Math.round(.299*pixels[4*i]+.587*pixels[4*i+1]+.114*pixels[4*i+2]);return g}
function frame(){
 const w=source===video?video.videoWidth:photo.naturalWidth,h=source===video?video.videoHeight:photo.naturalHeight;if(!w||!h)throw Error('Image non disponible.');
 // First locate the actual pale text panel, not the lower part of the phone's frame.
 if($('zone').value==='auto'){const thumb=document.createElement('canvas'),scale=Math.min(1,180/Math.max(w,h));thumb.width=Math.max(1,Math.round(w*scale));thumb.height=Math.max(1,Math.round(h*scale));thumb.getContext('2d').drawImage(source,0,0,thumb.width,thumb.height);autoRect=M.detect(luminance(thumb),thumb.width,thumb.height);positionCrop();if(!autoRect)return null}
 const rect=selectedRect();if(!rect)return null;const [x,y,cw,ch]=rect,sw=w*cw,sh=h*ch;
 if(sw<20||sh<10)return null;const scale=Math.min(3,Math.max(.7,1100/sw)),canvas=document.createElement('canvas');canvas.width=Math.min(1700,Math.round(sw*scale));canvas.height=Math.min(850,Math.round(sh*scale));const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(source,w*x,h*y,sw,sh,0,0,canvas.width,canvas.height);
 const preview=$('preview'),f=Math.min(1,360/canvas.width,130/canvas.height);preview.width=Math.max(1,Math.round(canvas.width*f));preview.height=Math.max(1,Math.round(canvas.height*f));preview.getContext('2d').drawImage(canvas,0,0,preview.width,preview.height);preview.hidden=false;
 const gray=luminance(canvas);lastFrame={gray,width:canvas.width,height:canvas.height};return lastFrame
}
function preparedImage(f,kind){
 const {gray,width:w,height:h}=f,p=M.percentiles(gray),inverted=p.mid<(p.lo+p.hi)/2,t=M.otsu(gray);let canvas=document.createElement('canvas');canvas.width=w+16;canvas.height=h+16;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,w+16,h+16);const im=ctx.createImageData(w,h),out=im.data;
 const integral=kind==='adaptive'?new Float64Array((w+1)*(h+1)):null;if(integral){for(let y=0;y<h;y++){let sum=0;for(let x=0;x<w;x++){sum+=gray[y*w+x];integral[(y+1)*(w+1)+x+1]=integral[y*(w+1)+x+1]+sum}}}
 const contrast=Math.max(15,p.hi-p.lo),radius=Math.max(7,Math.min(35,Math.round(h/12)));
 for(let i=0;i<gray.length;i++){let g=gray[i],v;if(kind==='binary'){v=(inverted?g>t:g<=t)?0:255}else if(kind==='adaptive'){const x=i%w,y=Math.floor(i/w),x1=Math.max(0,x-radius),y1=Math.max(0,y-radius),x2=Math.min(w,x+radius+1),y2=Math.min(h,y+radius+1),mean=(integral[y2*(w+1)+x2]-integral[y1*(w+1)+x2]-integral[y2*(w+1)+x1]+integral[y1*(w+1)+x1])/((x2-x1)*(y2-y1));v=(inverted?g>mean+9:g<mean-9)?0:255}else{v=M.clamp((g-p.lo)*255/contrast,0,255);if(inverted)v=255-v}out[i*4]=out[i*4+1]=out[i*4+2]=v;out[i*4+3]=255}ctx.putImageData(im,8,8);return canvas
}
function cleaned(t,l){t=String(t||'').normalize('NFKC').replace(/\r/g,'').replace(/\n{3,}/g,'\n\n').trim();if(l==='ja')t=t.replace(/([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])\s+(?=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])/gu,'');return t}
async function runText(t,v){if(!t)return;const d=await rpc('translate',lang.value,t);if(v!==requestVersion)return;lastText=t;lastResult=d.result;display(d.result);tell('Traduction locale · '+(lang.value==='ja'?'japonais → anglais → français':'anglais → français'))}
function matchText(t,conf,manual=false){if(!compiled)return false;const list=M.rank(compiled,t,position),hit=M.verdict(compiled,list,t,manual?100:conf);if(hit){showEntry(hit.i,(manual?'Recherche manuelle · ':'')+'Correspondance texte'+(hit.exact?' exacte':''));return true}noMatch(t,conf,manual);showCandidates(list.filter(x=>x.similarity>=.36),'Aucune entrée suffisamment fiable.');return false}
function candidateScore(t,conf){if(!t)return -1;let chars=[...t],letters=chars.filter(c=>/[\p{L}\p{N}]/u.test(c)),match=letters.filter(c=>lang.value==='ja'?/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(c):/[a-zA-ZÀ-ÿ]/.test(c));return conf*(.30+.7*match.length/Math.max(1,letters.length))}
async function scan(force){
 if(busy||!ready||!source||drag)return;busy=true;controls();const v=requestVersion;try{tell('Lecture du dialogue…');const f=frame();if(!f){display('');$('candidates').hidden=true;$('confidence').textContent='';tell('Cadre clair non repéré. Choisis « Cadrage manuel tactile » puis dessine un rectangle autour du texte.',true);return}
 const sync=mode.value==='sync';if(sync&&compiled){if(pilotMatch(f))return;const fp=M.fingerprint(f.gray,f.width,f.height);lastFingerprint=fp;const ranks=M.visualRank(compiled,fp),hit=M.visualVerdict(compiled,ranks);if(hit){showEntry(hit.i,'Empreinte visuelle reconnue',hit.similarity);return}}
 const worker=await getOCR(lang.value);if(v!==requestVersion)return;let best=null;
 for(const kind of ['contrast','adaptive','binary']){
  if(v!==requestVersion)return;await worker.setParameters({tessedit_pageseg_mode:f.width/f.height>9?Tesseract.PSM.SINGLE_LINE:Tesseract.PSM.SINGLE_BLOCK,preserve_interword_spaces:'0'});
  const {data}=await worker.recognize(preparedImage(f,kind));if(v!==requestVersion)return;let t=cleaned(data.text,lang.value),confidence=Number(data.confidence)||0,score=candidateScore(t,confidence);
  if(sync&&compiled&&t){const matches=M.rank(compiled,t,position),hit=M.verdict(compiled,matches,t,confidence);if(hit){showEntry(hit.i,'Correspondance texte'+(hit.exact?' exacte':''),hit.similarity);return}score+=35*(matches[0]?.similarity||0)}
  if(!best||score>best.score)best={t,confidence,score};if(!sync&&M.quality(t,lang.value,confidence)&&confidence>=80)break;
 }
 const t=best?.t||'',confidence=best?.confidence||0;$('confidence').textContent='Confiance OCR : '+Math.round(confidence)+' %';
 if(sync){matchText(t,confidence);return}
 if(!M.quality(t,lang.value,confidence)){original.value=t;display('');lastText='';$('confidence').textContent='OCR '+Math.round(confidence)+' % · texte illisible, traduction non lancée.';tell('Lecture insuffisamment fiable : '+Math.round(confidence)+' %. Aucun texte n’a été traduit. Recadre le dialogue ou corrige le texte.',true);return}
 if(!force&&t===lastText){tell('Dialogue inchangé.');return}original.value=t;tell('Traduction en cours…');await runText(t,v);
 }catch(e){if(v===requestVersion)tell('Lecture impossible : '+e.message,true)}finally{busy=false;progress.hidden=true;controls();schedule()}
}
$('capture').onclick=()=>scan(true);$('auto').onchange=()=>{if($('auto').checked)schedule(50);else clearTimeout(loop)};$('zone').onchange=()=>{requestVersion++;autoRect=null;positionCrop();lastText='';display('');tell($('zone').value==='custom'?'Dessine un rectangle autour des lignes de texte.':'Zone modifiée.');schedule(100)};$('show').onchange=()=>display(result.textContent);
original.addEventListener('focus',()=>{$('auto').checked=false;clearTimeout(loop)});$('manual').onclick=async()=>{if(busy||(!ready&&mode.value!=='sync'))return;const t=original.value.trim();if(!t){tell('Saisis le texte à traduire.');return}if(mode.value==='sync'){matchText(t,null,true);return}busy=true;controls();const v=requestVersion;try{tell('Traduction en cours…');await runText(t,v)}catch(e){tell('Traduction impossible : '+e.message,true)}finally{busy=false;progress.hidden=true;controls();schedule()}};
$('clear').onclick=()=>{if(busy)return;clearReading()};
lang.onchange=async()=>{stop();lastText='';lastResult='';display('');original.value='';$('confidence').textContent='';await check()};
window.addEventListener('pagehide',()=>{stop();engine?.terminate();ocr?.terminate()});document.addEventListener('visibilitychange',()=>{if(document.hidden){stop()}else controls()});
(async()=>{controls();await initPacks();try{await ensureSW();await check()}catch(e){tell(e.message,true)}})();
})();
