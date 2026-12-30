#!/usr/bin/env python3
"""Build PWA metadata, local app icons and a deployment-versioned service worker."""
import hashlib,json,struct,zlib,sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

root=Path(sys.argv[1] if len(sys.argv)>1 else '_site')
# Share only public catalogue data and localisation. Keep the account and sync scripts at the root.
from shutil import copyfile
for asset in ['tv-games.js', 'tv-art.js', 'tv-info.js', 'fr-nes.js', 'fr-snes.js', 'fr-fds.js', 'notices-nes.js', 'notices-snes.js', 'notices-fds.js', 'revisions-fr.js', 'fr.js']:
    copyfile(Path(__file__).resolve().parents[1]/'tv'/asset,root/asset)
icons=root/'pwa-icons';icons.mkdir(parents=True,exist_ok=True)
# Original pixel-art handheld, laid out on a violet background within the maskable safe area.
# PNG generation uses only the standard library, so the Pages action needs no new packages.
GLYPHS={'G':['11111','10000','10111','10001','11111'],'B':['11110','10001','11110','10001','11110'],'A':['01110','10001','11111','10001','10001']}
def icon(n,path):
    p=bytearray(bytes((53,35,86))*n*n)
    def rect(x,y,w,h,color,r=0):
        x,y,w,h,r=[v*n/512 for v in (x,y,w,h,r)]
        for yy in range(max(0,int(y)),min(n,round(y+h))):
            for xx in range(max(0,int(x)),min(n,round(x+w))):
                if r:
                    cx=min(max(xx+.5,x+r),x+w-r);cy=min(max(yy+.5,y+r),y+h-r)
                    if (xx+.5-cx)**2+(yy+.5-cy)**2>r*r:continue
                i=(yy*n+xx)*3;p[i:i+3]=bytes(color)
    rect(76,155,360,232,(31,20,55),48)
    rect(76,140,360,232,(222,213,247),48)
    rect(135,165,242,135,(52,36,82),19)
    rect(153,181,206,103,(110,91,157),10)
    # Simple three-letter monogram, readable at 180px and 192px.
    for i,c in enumerate('GBA'):
        for y,row in enumerate(GLYPHS[c]):
            for x,b in enumerate(row):
                if b=='1':rect(177+i*55+x*9,205+y*10,8,9,(255,255,255))
    rect(102,313,20,40,(62,46,87),3);rect(92,323,40,20,(62,46,87),3)
    rect(367,316,27,27,(103,68,170),13);rect(399,297,27,27,(103,68,170),13)
    rect(223,329,26,8,(130,114,169),4);rect(263,329,26,8,(130,114,169),4)
    def chunk(t,data):return struct.pack('>I',len(data))+t+data+struct.pack('>I',zlib.crc32(t+data)&0xffffffff)
    raw=b''.join(b'\0'+p[y*n*3:(y+1)*n*3] for y in range(n))
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',n,n,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b''))
for n in (180,192,512):icon(n,icons/f'icon-{n}.png')
manifest={"id":"./","name":"Nintendo Retro Museum","short_name":"Retro Museum","description":"Catalogue mondial et collection personnelle GB, GBC, GBA, NES, Super Nintendo et Famicom Disk System","lang":"fr","start_url":"./","scope":"./","display":"standalone","background_color":"#f5f2fb","theme_color":"#352356","icons":[{"src":f"pwa-icons/icon-{n}.png","sizes":f"{n}x{n}","type":"image/png","purpose":"any maskable"} for n in (192,512)],"shortcuts":[{"name":"Ma collection","url":"./"},{"name":"Catalogue mondial","url":"./?catalogue=world"},{"name":"Atelier d’étiquettes","url":"./?etiquettes=1"},{"name":"Traduction","url":"./translation.html"}]}
(root/'manifest.webmanifest').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
class Assets(HTMLParser):
    def __init__(self):super().__init__();self.urls=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='script' and a.get('src'):self.urls.append(a['src'])
        if tag=='link' and a.get('href') and a.get('rel') in ('stylesheet','manifest','icon','apple-touch-icon'):self.urls.append(a['href'])
parser=Assets();parser.feed((root/'index.html').read_text(encoding='utf-8'))
core=['index.html','manifest.webmanifest','translation.html','translation.js?v=6','translation-matching.js?v=3','translation-worker.js?v=3']
for url in parser.urls:
    u=urlsplit(url)
    if u.scheme or u.netloc:continue
    if not u.path or u.path.startswith('/') or '..' in Path(u.path).parts:raise ValueError('Asset hors du périmètre : '+url)
    core.append(url)
core += [f'pwa-icons/icon-{n}.png' for n in (180,192,512)]
core += [p.relative_to(root).as_posix() for p in sorted((root/'images').rglob('*')) if p.is_file() and p.suffix.lower() in ('.png','.jpg','.jpeg','.webp','.gif','.svg','.avif')]
core=list(dict.fromkeys(core)); digest=hashlib.sha256(Path(__file__).read_bytes())
for url in core:
    p=root/urlsplit(url).path;digest.update(url.encode());digest.update(p.read_bytes())
version=digest.hexdigest()[:20]
worker=r'''/* Nintendo Retro Museum — generated on each Pages deployment. */
'use strict';
const PREFIX='gba-museum-core-',CORE=PREFIX+__VERSION__,MEDIA='gba-museum-public-media-v1',SDK='gba-museum-public-sdk-v1';
const BASE=new URL(self.registration.scope),ASSETS=__ASSETS__.map(x=>new URL(x,BASE).href),ASSET_SET=new Set(ASSETS),SHELL=new URL('index.html',BASE).href;
const TRANSLATION='gba-museum-translation-assets-v1',TRANSLATION_MODELS='gba-museum-translation-models-v1',TRANSLATION_PATH=new URL('translation-assets/',BASE).pathname,TRANSLATION_PAGE=new URL('translation.html',BASE).href;
const SDK_URL='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1';
function isPage(u){return u.origin===BASE.origin&&(u.pathname===BASE.pathname||u.pathname===BASE.pathname+'index.html')}
function isCover(u){return u.protocol==='https:'&&((u.hostname==='images.igdb.com'&&u.pathname.startsWith('/igdb/image/upload/'))||(u.hostname==='raw.githubusercontent.com'&&u.pathname.startsWith('/libretro-thumbnails/Nintendo_-_Game_Boy_Advance/')))}
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CORE);try{await cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload',credentials:'same-origin'})))}catch(e){await caches.delete(CORE);throw e}
 // Only the pinned public JavaScript library; no auth, account, API or price requests cached.
 try{const c=await caches.open(SDK);if(!await c.match(SDK_URL)){const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),3500);try{const r=await fetch(SDK_URL,{mode:'no-cors',credentials:'omit',signal:controller.signal});if(r.ok||r.type==='opaque')await c.put(SDK_URL,r)}finally{clearTimeout(timeout)}}}catch{}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CORE)await caches.delete(key);await self.clients.claim()})()));
self.addEventListener('message',event=>{if(event.data?.type==='GBA_ACTIVATE')event.waitUntil(self.skipWaiting());if(event.data?.type==='GBA_TRANSLATION_CHECK')event.ports?.[0]?.postMessage({type:'GBA_TRANSLATION_V6'})});
async function coreResponse(request,key=request){const cache=await caches.open(CORE),hit=await cache.match(key);return hit||fetch(request)}
async function publicAsset(request,name,max){const cache=await caches.open(name),hit=await cache.match(request);if(hit)return hit;const response=await fetch(request);if(response.ok||response.type==='opaque'){try{await cache.put(request,response.clone());const keys=await cache.keys();for(const k of keys.slice(0,Math.max(0,keys.length-max)))await cache.delete(k)}catch{}}return response}
self.addEventListener('fetch',event=>{const r=event.request;if(r.method!=='GET'||r.headers.has('authorization'))return;const u=new URL(r.url);
 if(r.mode==='navigate'&&isPage(u)){event.respondWith(coreResponse(r,SHELL));return}
 if(r.mode==='navigate'&&u.origin===BASE.origin&&u.pathname===new URL(TRANSLATION_PAGE).pathname){event.respondWith(coreResponse(r,TRANSLATION_PAGE));return}
 if(u.origin===BASE.origin&&u.pathname.startsWith(TRANSLATION_PATH)){event.respondWith((async()=>{const cache=await caches.open(TRANSLATION);return (await cache.match(r))||fetch(r)})());return}
 if(u.origin===BASE.origin&&ASSET_SET.has(u.href)){event.respondWith(coreResponse(r));return}
 if(u.origin==='https://huggingface.co'&&/^\/Xenova\/opus-mt-(?:en-fr|ja-en)\/resolve\/main\/(?:config\.json|tokenizer\.json|tokenizer_config\.json|generation_config\.json|onnx\/(?:encoder_model|decoder_model_merged)_quantized\.onnx)$/.test(u.pathname)){
 event.respondWith((async()=>{const cache=await caches.open(TRANSLATION_MODELS);return (await cache.match(r))||fetch(r)})());return}
 if(r.destination==='image'&&isCover(u)){event.respondWith(publicAsset(r,MEDIA,36));return}
 if(r.destination==='script'&&u.href===SDK_URL){event.respondWith(publicAsset(r,SDK,1));return}
 // Requests to Supabase, Wikipedia, YouTube, eBay, PriceCharting, etc. stay on the network.
});
'''
(root/'sw.js').write_text(worker.replace('__VERSION__',json.dumps(version)).replace('__ASSETS__',json.dumps(core,ensure_ascii=False)),encoding='utf-8')
print(f'GBA PWA {version} · {len(core)} ressources locales · {sum((root/urlsplit(u).path).stat().st_size for u in core)/1024/1024:.1f} Mio')


