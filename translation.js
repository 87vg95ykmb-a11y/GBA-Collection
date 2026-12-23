/* Camera and local OCR controller — works without an account. */
(()=>{'use strict';
const $=id=>document.getElementById('tr-'+id),lang=$('lang'),status=$('status'),progress=$('progress'),video=$('video'),photo=$('photo'),view=$('view'),crop=$('crop'),overlay=$('overlay'),original=$('original'),result=$('result');
const CACHE='gba-museum-translation-assets-v1',MODEL_CACHE='gba-museum-translation-models-v1',base=new URL('./translation-assets/',location.href);
const common=['tesseract/tesseract.min.js','tesseract/worker.min.js','tesseract/tesseract-core-simd-lstm.wasm.js','tesseract/tesseract-core-lstm.wasm.js','transformers/transformers.min.js','transformers/ort-wasm.wasm','transformers/ort-wasm-simd.wasm'];
const ranges={bottom:[.04,.55,.92,.41],middle:[.04,.23,.92,.54],full:[.02,.02,.96,.96],top:[.04,.04,.92,.43]};
let stream=null,source=null,ocr=null,ocrLang='',engine=null,seq=0,pending=new Map(),ready=false,busy=false,preparing=false,loop=0,lastText='',lastResult='',objectUrl='',registration=null,requestVersion=0,modelError='';
const tell=(s,error=false)=>{status.textContent=s;status.dataset.error=String(error)};
function showProgress(n){progress.hidden=false;if(Number.isFinite(n))progress.value=Math.max(0,Math.min(1,n/100));else progress.removeAttribute('value')}
function controls(){const active=ready&&!busy&&!preparing;$('camera').disabled=!active||!!stream;$('capture').disabled=!active||!source;$('stop').disabled=!source&&!stream;$('manual').disabled=!active;$('prepare').disabled=preparing||busy;lang.disabled=preparing||busy||!!source;$('file').disabled=!active}
function display(text){result.textContent=text;overlay.textContent=text;overlay.hidden=!(text&&source&&$('show').checked)}
function positionCrop(){
 const a=ranges[$('zone').value]||ranges.bottom;crop.style.left=(a[0]*100)+'%';crop.style.top=(a[1]*100)+'%';crop.style.width=(a[2]*100)+'%';crop.style.height=(a[3]*100)+'%';crop.hidden=!source;
}
video.addEventListener('resize',()=>{if(source===video)aspect(video.videoWidth,video.videoHeight)});
function aspect(w,h){if(w&&h){view.style.aspectRatio=w+' / '+h;view.style.maxHeight='none';view.style.width='100%'}positionCrop()}
function assetPaths(l){return common.concat('tesseract/'+(l==='ja'?'jpn':'eng')+'.traineddata').map(p=>new URL(p,base).href)}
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
 const supported=await new Promise(resolve=>{const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();resolve(false)},1800);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data?.type==='GBA_TRANSLATION_V3')};navigator.serviceWorker.controller.postMessage({type:'GBA_TRANSLATION_CHECK'},[channel.port2])});
 if(!supported){if(registration.waiting)$('update').hidden=false;throw Error('Le traducteur attend le nouveau module hors ligne. Actualise l’application depuis son écran d’accueil, puis reviens ici.')}
}
$('update').onclick=()=>{if(registration?.waiting){$('update').disabled=true;navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});registration.waiting.postMessage({type:'GBA_ACTIVATE'})}};
async function check(){
 ready=false;controls();try{
  if(!await localAssets(lang.value)){tell(navigator.onLine?'Télécharge le pack de cette langue en Wi-Fi avant de jouer.':'Cette langue n’est pas encore téléchargée. Reconnecte-toi au Wi-Fi.');return}
  ready=await localModels(lang.value);const installed=!!navigator.serviceWorker.controller;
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
  await prepareModels(l);
  tell('Chargement des modèles de traduction…');showProgress();const data=await rpc('prepare',l);ready=true;
  const stored=await localModels(l)&&await localAssets(l)&&!!navigator.serviceWorker.controller;
  tell(stored?'Prêt hors ligne pour cette langue. Vérifie une fois en mode avion avant de partir.':'Moteur prêt pour cette session, mais stockage hors ligne non confirmé. Libère de l’espace ou réessaie.',!stored);
 }catch(e){ready=false;tell('Préparation impossible : '+e.message+' Réessaie avec le Wi-Fi et suffisamment d’espace libre.',true)}finally{preparing=false;progress.hidden=true;controls()}
};
function stop(){requestVersion++;clearTimeout(loop);stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.hidden=true;photo.hidden=true;source=null;crop.hidden=true;overlay.hidden=true;$('placeholder').hidden=false;if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=''}controls()}
$('camera').onclick=async()=>{
 if(!ready||busy)return;stop();if(!navigator.mediaDevices?.getUserMedia){tell('Caméra indisponible. Ouvre le site dans Safari/Chrome ou importe une image.',true);return}
 const v=++requestVersion;try{stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});if(v!==requestVersion){stream.getTracks().forEach(t=>t.stop());stream=null;return}video.srcObject=stream;video.hidden=false;$('placeholder').hidden=true;await video.play();source=video;aspect(video.videoWidth,video.videoHeight);lastText='';lastResult='';tell('Caméra active. Cadre le dialogue dans la zone violette.');controls();schedule(150)}catch(e){stop();tell('Impossible d’ouvrir la caméra. Vérifie son autorisation dans les réglages, ou importe une image.',true)}
};
$('stop').onclick=()=>{stop();tell('Caméra arrêtée.')};
$('file').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';if(!file||!ready||busy)return;stop();objectUrl=URL.createObjectURL(file);photo.src=objectUrl;try{await photo.decode();photo.hidden=false;$('placeholder').hidden=true;source=photo;aspect(photo.naturalWidth,photo.naturalHeight);lastText='';lastResult='';controls();await scan(true)}catch{stop();tell('Image illisible. Essaie une photo JPEG ou PNG.',true)}};
function schedule(delay=600){clearTimeout(loop);if(source===video&&$('auto').checked&&ready&&!document.hidden)loop=setTimeout(()=>scan(false),delay)}
function frame(){
 const w=source===video?video.videoWidth:photo.naturalWidth,h=source===video?video.videoHeight:photo.naturalHeight;if(!w||!h)throw Error('Image non disponible.');
 const [x,y,cw,ch]=ranges[$('zone').value]||ranges.bottom;const sw=w*cw,sh=h*ch,scale=Math.min(3,Math.max(1,1000/sw)),canvas=document.createElement('canvas');canvas.width=Math.round(sw*scale);canvas.height=Math.round(sh*scale);const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;ctx.drawImage(source,w*x,h*y,sw,sh,0,0,canvas.width,canvas.height);
 // Increase contrast without hard thresholding so colored pixel fonts remain visible.
 const im=ctx.getImageData(0,0,canvas.width,canvas.height),p=im.data;let sum=0;for(let i=0;i<p.length;i+=4){const g=.299*p[i]+.587*p[i+1]+.114*p[i+2];sum+=g;p[i]=p[i+1]=p[i+2]=g}
 const mean=sum/(p.length/4);for(let i=0;i<p.length;i+=4){let g=Math.max(0,Math.min(255,(p[i]-128)*1.25+128));if(mean<95)g=255-g;p[i]=p[i+1]=p[i+2]=g}ctx.putImageData(im,0,0);return canvas
}
function cleaned(t,l){t=String(t||'').normalize('NFKC').replace(/\r/g,'').replace(/\n{3,}/g,'\n\n').trim();if(l==='ja')t=t.replace(/([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])\s+(?=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])/gu,'');return t}
async function runText(t,v){if(!t)return;const d=await rpc('translate',lang.value,t);if(v!==requestVersion)return;lastText=t;lastResult=d.result;display(d.result);tell('Traduction locale · '+(lang.value==='ja'?'japonais → anglais → français':'anglais → français'))}
async function scan(force){
 if(busy||!ready||!source)return;busy=true;controls();const v=requestVersion;try{tell('Lecture du dialogue…');const canvas=frame(),worker=await getOCR(lang.value);if(v!==requestVersion)return;const {data}=await worker.recognize(canvas);if(v!==requestVersion)return;const t=cleaned(data.text,lang.value);$('confidence').textContent=Number.isFinite(data.confidence)?'Confiance OCR : '+Math.round(data.confidence)+' %':'';if(!t||t.length<2){tell('Aucun texte lisible. Rapproche le téléphone ou ajuste la zone.');return}
 if(!force&&t===lastText){tell('Dialogue inchangé.');return}
 original.value=t;tell('Traduction en cours…');await runText(t,v);
 }catch(e){if(v===requestVersion)tell('Lecture impossible : '+e.message,true)}finally{busy=false;progress.hidden=true;controls();schedule()}
}
$('capture').onclick=()=>scan(true);$('auto').onchange=()=>{if($('auto').checked)schedule(50);else clearTimeout(loop)};$('zone').onchange=()=>{positionCrop();lastText='';schedule(100)};$('show').onchange=()=>display(result.textContent);
$('manual').onclick=async()=>{if(busy||!ready)return;const t=original.value.trim();if(!t){tell('Saisis le texte à traduire.');return}busy=true;controls();const v=requestVersion;try{tell('Traduction en cours…');await runText(t,v)}catch(e){tell('Traduction impossible : '+e.message,true)}finally{busy=false;progress.hidden=true;controls();schedule()}};
$('clear').onclick=()=>{if(busy)return;original.value='';lastText='';lastResult='';display('');$('confidence').textContent=''};
lang.onchange=async()=>{stop();lastText='';lastResult='';display('');original.value='';$('confidence').textContent='';await check()};
window.addEventListener('pagehide',()=>{stop();engine?.terminate();ocr?.terminate()});document.addEventListener('visibilitychange',()=>{if(document.hidden){stop()}else controls()});
(async()=>{controls();try{await ensureSW();await check()}catch(e){tell(e.message,true)}})();
})();