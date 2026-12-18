/* GBA Museum — synchronisation privée, indépendante du catalogue public. */
(() => {
'use strict';
const KEYS=["gbaMuseum.games.v2","gbaMuseum.collection.removed.v1","gbaMuseum.prices.v2","gbaMuseum.pc.v3","gbaMuseum.ratingsMarket.v1","gbaMuseum.manualCovers.v1"];
const META='gbaMuseum.sync.meta.v1';
const panel=document.createElement('section');
panel.className='wrap';panel.style.marginBlock='8px 18px';
panel.innerHTML='<details class="panel" style="padding:12px 16px"><summary style="cursor:pointer;font-weight:650">Mon compte · <span data-sync-state>Mode local</span></summary><div data-sync-body style="padding-top:12px"><form data-sync-login><label>Adresse e-mail<input type="email" name="email" autocomplete="username" required></label><label>Mot de passe<input type="password" name="password" autocomplete="current-password" required></label><button class="primary" type="submit">Se connecter</button></form><div data-sync-controls hidden><p data-sync-email></p><div class="actions"><button type="button" data-sync-now>Synchroniser maintenant</button><button type="button" data-sync-backup>Exporter mes données locales</button><button type="button" data-sync-out>Se déconnecter</button></div><div data-sync-conflict hidden><p>Les données locales et en ligne diffèrent. Aucune version n’a été écrasée.</p><div class="actions"><button type="button" data-sync-cloud>Utiliser la version en ligne</button><button type="button" data-sync-local>Utiliser la version de cet appareil</button></div></div></div><p data-sync-message role="status" class="muted">Connecte le même compte sur chaque appareil. Tes données restent accessibles en mode local.</p></div></details>';
document.querySelector('#app').before(panel);
const $=s=>panel.querySelector('[data-sync-'+s+']');
const status=(a,b)=>{$('state').textContent=a;if(b!==undefined)$('message').textContent=b};
let client,session=null,busy=false,conflict=null,lastCheck=0,localHash=null,meta=null,stopped=false;
function snapshot(){return Object.fromEntries(KEYS.map(k=>[k,JSON.parse(localStorage.getItem(k)||'{}')]));}
function validate(p){if(!p||typeof p!=='object'||Array.isArray(p))throw Error('Sauvegarde invalide.');for(const k of KEYS)if(!p[k]||typeof p[k]!=='object'||Array.isArray(p[k]))throw Error('Sauvegarde incomplète.');return p}
function canonical(v){if(Array.isArray(v))return v.map(canonical);if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]));return v}
async function hash(p){const a=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(canonical(p))));return Array.from(new Uint8Array(a),x=>x.toString(16).padStart(2,'0')).join('')}
function getMeta(){try{return JSON.parse(localStorage.getItem(META)||'null')}catch{return null}}
function putMeta(m){localStorage.setItem(META,JSON.stringify(m));meta=m}
function exportData(p){const url=URL.createObjectURL(new Blob([JSON.stringify({date:new Date().toISOString(),data:p},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='GBA-Museum-sauvegarde-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function showConflict(row,reason){conflict=row;$('conflict').hidden=false;panel.querySelector('details').open=true;status('Choix nécessaire',reason)}
function clearConflict(){conflict=null;$('conflict').hidden=true}
async function readRow(){const {data,error}=await client.from('museum_sync').select('revision,payload,updated_at').eq('user_id',session.user.id).maybeSingle();if(error)throw error;if(data)validate(data.payload);return data}
async function writeRow(p,row){const revision=crypto.randomUUID();const entry={user_id:session.user.id,revision,payload:p,updated_at:new Date().toISOString()};let req=client.from('museum_sync');req=row?req.update(entry).eq('user_id',session.user.id).eq('revision',row.revision):req.insert(entry);const {data,error}=await req.select('revision').maybeSingle();if(error){if(error.code==='23505')return null;throw error}return data?.revision||null}
async function applyRemote(row,current){const remote=validate(row.payload);const h=await hash(remote);if(await hash(snapshot())!==await hash(current))return showConflict(row,'Une modification locale est arrivée pendant la synchronisation. Choisis la version à conserver.');const old=Object.fromEntries(KEYS.map(k=>[k,localStorage.getItem(k)]));try{for(const k of KEYS)localStorage.setItem(k,JSON.stringify(remote[k]));putMeta({owner:session.user.id,revision:row.revision,hash:h});}catch(e){for(const k of KEYS){try{if(old[k]===null)localStorage.removeItem(k);else localStorage.setItem(k,old[k])}catch{}}throw e}clearConflict();localHash=h;stopped=true;location.reload()}
async function sync(force=false){if(!session||busy||stopped||conflict)return;busy=true;try{
 const p=validate(snapshot()),h=await hash(p);meta=getMeta();const owner=session.user.id;
 if(meta?.owner&&meta.owner!==owner){status('Compte différent','Cet appareil contient les données d’un autre compte. Synchronisation bloquée pour éviter de les transférer.');return}
 if(!force&&h===localHash&&Date.now()-lastCheck<15000)return;
 lastCheck=Date.now();localHash=h;status('Synchronisation…');
 const row=await readRow();
 if(!row){
  if(meta?.revision){status('Sauvegarde absente','La sauvegarde en ligne n’existe plus. Les données locales sont conservées.');return}
  if(!confirm('Initialiser la sauvegarde en ligne avec la collection, les listes et les notes de CET appareil ?\n\nUtilise en premier l’appareil qui possède les données les plus complètes.')){stopped=true;status('Mode local','Initialisation annulée. Clique sur Synchroniser maintenant pour recommencer.');return}
 }else if(!meta?.revision){
  if(await hash(row.payload)===h){putMeta({owner,revision:row.revision,hash:h});status('Synchronisé','Tes données sont à jour.');return}
  showConflict(row,'Une sauvegarde existe déjà en ligne. Utilise-la sur ce nouvel appareil, ou exporte les données locales avant de choisir.');return
 }else if(row.revision!==meta.revision){
  if(h!==meta.hash){showConflict(row,'Des modifications ont été faites sur deux appareils. Les deux versions sont conservées.');return}
  if(await hash(row.payload)===h){putMeta({owner,revision:row.revision,hash:h});status('Synchronisé','Tes données sont à jour.');return}
  if(document.activeElement?.matches('input, textarea, select')){status('Mise à jour disponible','Termine ta saisie, puis clique ailleurs pour charger la mise à jour.');lastCheck=0;return}
  await applyRemote(row,p);return
 }else if(h===meta.hash){status('Synchronisé','Tes données sont à jour.');return}
 const revision=await writeRow(p,row);
 if(!revision){showConflict(await readRow(),'Un autre appareil a enregistré entre-temps. Choisis la version à conserver.');return}
 putMeta({owner,revision,hash:h});status('Synchronisé','Dernière sauvegarde : '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}));
}catch(e){status('Mode local','Synchronisation indisponible. Tes modifications restent sur cet appareil. Réessaie dans quelques instants.');console.warn('GBA sync',e?.code||e?.message||'error');lastCheck=0}finally{busy=false}}
async function resolve(useLocal){if(!conflict||busy||!session)return;busy=true;try{const p=snapshot(),row=await readRow();if(!row||row.revision!==conflict.revision){showConflict(row,'La sauvegarde distante a changé. Vérifie ton choix.');return}if(useLocal){if(!confirm('Remplacer la sauvegarde en ligne par les données de cet appareil ? Une copie de la version en ligne sera téléchargée.'))return;exportData(row.payload);const h=await hash(p),r=await writeRow(p,row);if(!r){showConflict(await readRow(),'Une nouvelle modification est arrivée.');return}putMeta({owner:session.user.id,revision:r,hash:h});clearConflict();localHash=h;status('Synchronisé','Version locale enregistrée en ligne.')}else{if(!confirm('Charger la sauvegarde en ligne ? Une copie des données de cet appareil sera téléchargée avant leur remplacement.'))return;exportData(p);await applyRemote(row,p)}}catch(e){status('Mode local','Impossible de terminer le choix. Tes données locales sont conservées.')}finally{busy=false}}
function updateUI(s){session=s;$('login').hidden=!!s;$('controls').hidden=!s;$('email').textContent=s?.user?.email||'';if(!s){clearConflict();status('Mode local','Connecte le même compte sur chaque appareil.');return}stopped=false;lastCheck=0;status('Connecté','Vérification de la sauvegarde…')}
$('login').addEventListener('submit',async e=>{e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;try{const f=new FormData(e.target);const {data,error}=await client.auth.signInWithPassword({email:String(f.get('email')),password:String(f.get('password'))});if(error)throw error;e.target.reset();updateUI(data.session);await sync(true)}catch{status('Connexion impossible','Vérifie ton adresse e-mail et ton mot de passe.')}finally{button.disabled=false}});
$('now').onclick=()=>{stopped=false;sync(true)};
$('backup').onclick=()=>exportData(snapshot());
$('cloud').onclick=()=>resolve(false);$('local').onclick=()=>resolve(true);
$('out').onclick=async()=>{if(busy)return;if(!confirm('Te déconnecter ? Les données restent dans ce navigateur pour le mode hors connexion.'))return;await sync(true);if(conflict&&!confirm('Des versions différentes restent à résoudre. Te déconnecter quand même ?'))return;const {error}=await client.auth.signOut({scope:'local'});if(error){status('Mode local','Impossible de terminer la déconnexion.');return}updateUI(null)};
if(!window.supabase?.createClient){$('login').hidden=true;status('Mode local','Le service de connexion n’a pas pu être chargé. Le catalogue reste accessible.');return}
client=window.supabase.createClient('https://wfivrdkkiuealwdtzsfu.supabase.co','sb_publishable_I6x5JspEVvIPBENlTdrrLA_xgLeTQ21',{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
client.auth.onAuthStateChange((event,s)=>{if(event==='SIGNED_OUT')updateUI(null);else if(s&&(!session||s.user.id!==session.user.id)){updateUI(s);setTimeout(()=>sync(true),0)}else if(s)session=s});
client.auth.getSession().then(({data,error})=>{if(error){status('Mode local','Connexion indisponible.');return}if(data.session&&!session){updateUI(data.session);sync(true)}});
setInterval(()=>{if(!document.hidden)sync()},3000);
addEventListener('focus',()=>sync(true));addEventListener('online',()=>sync(true));document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync(true)});
let reloadTimer;addEventListener('storage',e=>{if(KEYS.includes(e.key)){clearTimeout(reloadTimer);reloadTimer=setTimeout(()=>location.reload(),350)}});
})();