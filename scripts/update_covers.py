#!/usr/bin/env python3
"""GBA Museum — official IGDB catalogue matching and optional offline visual consensus.
Only public cover references are exported. Credentials and search candidates stay private.
"""
from __future__ import annotations
import argparse, datetime as dt, itertools, json, os, re, sys, time, unicodedata
from collections import defaultdict, Counter
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlparse
from urllib.request import Request, urlopen

CAT_START='const GBA_CATALOGUE = ['
CAT_END='].map(([id,title,original,aliases,year,euYear,developer,publisher,regions,years,localTitles])'
PREFIX='window.GBA_COVERS = '
IMAGE_ID=re.compile(r'^[A-Za-z0-9_-]{1,80}$')
SLUG=re.compile(r'^[a-z0-9-]{1,250}$')
GAME_ID=re.compile(r'^(eu|world)-[0-9]+$')
# These downloadable re-releases of original GBA games do not create an alternate physical cover.
VIRTUAL_NAMES={'Wii U','Nintendo 3DS','Nintendo Switch','Nintendo Switch 2','Game Boy Advance'}
def norm(s):
    s=unicodedata.normalize('NFKD',str(s or '').casefold().replace('&',' and '))
    return ''.join(x for x in s if x.isalnum() and not unicodedata.combining(x))
def names(c):
    return {norm(x) for x in [c['title'],c['original'],*c['aliases'],*c['localTitles'].values()] if norm(x)}
def load_catalogue(path):
    s=Path(path).read_text(encoding='utf-8')
    start=s.index(CAT_START)+len(CAT_START)-1
    end=s.index(CAT_END,start)+1
    arr=json.loads(s[start:end])
    keys=('id','title','original','aliases','year','euYear','developer','publisher','regions','years','localTitles')
    result=[dict(zip(keys,row)) for row in arr]
    assert len(result)==len({r['id'] for r in result}) and all(GAME_ID.fullmatch(r['id']) for r in result)
    return result
def load_manifest(path):
    p=Path(path)
    if not p.exists():return {}
    txt=p.read_text(encoding='utf-8').strip()
    if not txt.startswith(PREFIX):raise ValueError('Manifest format unexpected.')
    return json.loads(txt[len(PREFIX):].rstrip(';'))
def save_manifest(path, data):
    p=Path(path); content=PREFIX+json.dumps(data,ensure_ascii=False,sort_keys=True,separators=(',',':'))+';\n'
    tmp=p.with_suffix('.tmp');tmp.write_text(content,encoding='utf-8');tmp.replace(p)

def request_json(url,body,headers):
    for attempt in range(4):
        try:
            with urlopen(Request(url,data=body,headers=headers,method='POST'),timeout=40) as response:
                return json.load(response)
        except HTTPError as err:
            if err.code not in {429,500,502,503,504} or attempt==3:
                # Do not log request URLs or response bodies that could contain credentials.
                raise RuntimeError(f'API HTTP {err.code}; aucune clé affichée.') from None
        except (TimeoutError,URLError):
            if attempt==3:raise RuntimeError('API momentanément inaccessible.') from None
        time.sleep(2**(attempt+1))
    raise RuntimeError('API inaccessible.')
class IGDB:
    def __init__(self):
        cid=os.environ.get('IGDB_CLIENT_ID','');secret=os.environ.get('IGDB_CLIENT_SECRET','')
        if not cid or not secret:raise RuntimeError('Ajoute IGDB_CLIENT_ID et IGDB_CLIENT_SECRET aux secrets GitHub Actions.')
        token=request_json('https://id.twitch.tv/oauth2/token',urlencode({'client_id':cid,'client_secret':secret,'grant_type':'client_credentials'}).encode(),{'Content-Type':'application/x-www-form-urlencoded'}).get('access_token')
        if not token:raise RuntimeError('Twitch n’a pas délivré de jeton.')
        self.headers={'Client-ID':cid,'Authorization':'Bearer '+token,'Accept':'application/json','Content-Type':'text/plain'}
        self.last=0
    def query(self,endpoint,body):
        time.sleep(max(0,0.36-(time.monotonic()-self.last)))
        self.last=time.monotonic()
        result=request_json('https://api.igdb.com/v4/'+endpoint,body.encode('utf-8'),self.headers)
        if not isinstance(result,list):raise RuntimeError('Réponse IGDB inattendue.')
        return result
    def collect(self):
        platforms=self.query('platforms','fields id,name; where name = "Game Boy Advance"; limit 10;')
        if len(platforms)!=1:raise RuntimeError('Plateforme Game Boy Advance non identifiée de manière unique.')
        platform=platforms[0]['id'];rows=[];cursor=0
        # Bulk fetch once, rather than one query per title. Cursor prevents duplicates.
        for _ in range(30):
            page=self.query('games',f'fields id,name,slug,platforms.name,alternative_names.name,cover.image_id,cover.width,cover.height,release_dates.platform,release_dates.y,release_dates.date,first_release_date,game_localizations,involved_companies,version_parent; where platforms = ({platform}) & id > {cursor}; sort id asc; limit 500;')
            if not page:break
            rows.extend(page);cursor=page[-1]['id']
            if len(page)<500:break
        else:raise RuntimeError('Limite de pagination atteinte; catalogue non complet.')
        byid={g['id']:g for g in rows}
        for field,endpoint,fields,key in [
            ('game_localizations','game_localizations','game,name,region.name,cover.image_id,cover.width,cover.height','_localized'),
            ('involved_companies','involved_companies','game,company.name,developer,publisher,porting','_companies')]:
            ids=[g['id'] for g in rows if g.get(field)]
            for start in range(0,len(ids),80):
                chunk=','.join(str(i) for i in ids[start:start+80]);after=0
                for _ in range(20):
                    page=self.query(endpoint,f'fields id,{fields}; where game = ({chunk}) & id > {after}; sort id asc; limit 500;')
                    for item in page:
                        if item.get('game') in byid:byid[item['game']].setdefault(key,[]).append(item)
                    if len(page)<500:break
                    after=page[-1]['id']
                else:raise RuntimeError('Limite de pagination sur les métadonnées.')
        return platform, rows

def igdb_names(g):
    return {norm(g.get('name'))}|{norm(n.get('name')) for n in g.get('alternative_names',[]) if isinstance(n,dict)}
def gba_years(g,platform):
    return {r.get('y') for r in g.get('release_dates',[]) if isinstance(r,dict) and r.get('platform')==platform and isinstance(r.get('y'),int)}
def platform_ids(g):
    return {p['id'] for p in g.get('platforms',[]) if isinstance(p,dict) and 'id' in p}
def cover_valid(g):
    cover=g.get('cover')
    if not isinstance(cover,dict):return False
    return bool(IMAGE_ID.fullmatch(str(cover.get('image_id','')))) and int(cover.get('width') or 0)>=120 and int(cover.get('height') or 0)>=100
def choose_igdb(c,index,platform):
    # Candidate must match an exact normalized title or exact documented alternative title.
    # Shared compilation aliases (e.g. the Japanese Advance Wars package) never disambiguate by themselves.
    keys=names(c);direct={norm(c['title']),norm(c['original'])}
    pool={g['id']:g for key in keys for g in index.get(key,[]) if platform in platform_ids(g)}
    matches=[]
    for g in pool.values():
        actual=igdb_names(g); shared=keys & actual
        if not shared or not cover_valid(g):continue
        rel=gba_years(g,platform); years={x for x in c['years'].values() if isinstance(x,int)}
        if isinstance(c.get('year'),int):years.add(c['year'])
        if not rel or not years or not (rel & years):
            # Reject uncertain date, even if a title matches.
            continue
        exact=bool(direct & actual)
        main_exact=norm(g.get('name')) in direct
        # A physical game cover from a different platform is not accepted automatically.
        platform_names={p.get('name') for p in g.get('platforms',[]) if isinstance(p,dict)}
        if platform_ids(g)!={platform} and not platform_names<=VIRTUAL_NAMES:continue
        if not exact and not main_exact:
            # Alternative name match accepted only if it is unique across catalogue (checked by caller).
            pass
        matches.append((g,main_exact,exact,platform_ids(g)=={platform}))
    # Prefer the exact primary title over alternates, but never choose arbitrary ties.
    matches.sort(key=lambda t:(t[1],t[2],t[3]),reverse=True)
    if not matches:return None,'no_verified_match'
    best=matches[0]
    if len(matches)>1 and best[1:]==matches[1][1:]:return None,'ambiguous'
    g=best[0];slug=g.get('slug','')
    if not SLUG.fullmatch(str(slug)):return None,'bad_source'
    return {'provider':'IGDB','imageId':g['cover']['image_id'],'source':'https://www.igdb.com/games/'+slug,
            'sourceTitle':g['name'],'method':'igdb_exact_platform_year','checked':dt.date.today().isoformat(),
            'edition':'Édition régionale non précisée'},'matched'
def match_catalogue(catalogue,rows,platform,previous,limit=20):
    index=defaultdict(list)
    for game in rows:
        for name in igdb_names(game)-{''}:index[name].append(game)
    allnames=Counter(k for c in catalogue for k in names(c))
    out=dict(previous); stats=Counter();report=[]
    pending=[c for c in catalogue if c['id'] not in out]
    if limit:pending=pending[:limit]
    for c in pending:
        # Strip aliases shared by different catalogue titles, except primary title/original.
        unique={k for k in names(c) if allnames[k]==1}
        candidate={**c,'aliases':[a for a in c['aliases'] if norm(a) in unique],
                   'localTitles':{z:a for z,a in c['localTitles'].items() if norm(a) in unique}}
        entry,status=choose_igdb(candidate,index,platform)
        if entry:out[c['id']]=entry
        stats[status]+=1;report.append({'id':c['id'],'title':c['title'],'status':status})
    return out,stats,report

# Offline Google Images comparison: accepts the first 20 files the user exports.
# No scraping or automatic republication; source-page domains must be supplied.
# Perceptual hash based on a 32x32 low-frequency DCT, 8x8 coefficient signs.
def phash(path):
    from PIL import Image,ImageOps
    from math import cos,pi
    with Image.open(path) as raw:
        im=ImageOps.exif_transpose(raw)
        width,height=im.size
        if width<120 or height<100 or width/height>2.2 or height/width>2.2:raise ValueError('dimensions invalides')
        gray=im.convert('L').resize((32,32),Image.Resampling.LANCZOS)
        p=list(gray.getdata())
    basis=[[cos((2*x+1)*u*pi/64) for x in range(32)] for u in range(8)]
    horiz=[[sum(p[y*32+x]*basis[u][x] for x in range(32)) for u in range(8)] for y in range(32)]
    vals=[sum(horiz[y][u]*basis[v][y] for y in range(32)) for v in range(8) for u in range(8)]
    mid=sorted(vals[1:])[31];h=sum(int(v>mid)<<i for i,v in enumerate(vals[1:]))
    return h,width*height
def domain(url):
    p=urlparse(url);host=(p.hostname or '').lower().strip('.')
    if p.scheme!='https' or not host:return ''
    labels=host.split('.')
    if len(labels)<2:return ''
    suffix2='.'.join(labels[-2:])
    return '.'.join(labels[-3:]) if suffix2 in {'co.uk','com.au','co.jp','co.nz','com.br','co.in'} else suffix2
def visual_consensus(candidates,threshold=7):
    results=[]
    for i,c in enumerate(candidates[:20]):
        try:
            host=domain(c['source']);h,area=phash(c['file'])
            if host:results.append((i,h,area,host,c))
        except (KeyError,ValueError,OSError):pass
    if len(results)<4:return {'status':'insufficient','examined':len(results)}
    # Exact maximum clique, small input (20). Pairwise similarity avoids transitive chaining.
    # A clique of four distinct domains is the minimum. Each result must match ALL the others.
    edges={(a[0],b[0]) for a,b in itertools.combinations(results,2) if (a[1]^b[1]).bit_count()<=threshold}
    def near(a,b):return tuple(sorted((a[0],b[0]))) in edges
    maximal=[]
    def visit(group,available):
        if not available:
            if len({r[3] for r in group})>=4:maximal.append(group)
            return
        if maximal and len(group)+len(available)<max(len(g) for g in maximal):return
        for i,r in enumerate(available):visit(group+[r],[x for x in available[i+1:] if near(r,x)])
    visit([],results)
    if not maximal:return {'status':'insufficient_consensus','examined':len(results)}
    maximal.sort(key=lambda g:(len({r[3] for r in g}),len(g)),reverse=True)
    group=maximal[0];strength=(len({r[3] for r in group}),len(group))
    # Two distinct top-ranked image clusters with no common member remain ambiguous.
    if any((len({r[3] for r in other}),len(other))==strength and {r[0] for r in other}.isdisjoint({r[0] for r in group}) for other in maximal[1:]):
        return {'status':'ambiguous_consensus','examined':len(results)}
    pick=max(group,key=lambda r:(r[2],-r[0]))
    return {'status':'review_required','examined':len(results),'similar':len(group),'domains':strength[0],
            'candidate':pick[4],'indices':[r[0]+1 for r in group],
            'note':'Confirmer à la main le titre, la plateforme, la face avant et les droits. Aucune publication automatique.'}
# Enhanced second pass. Exact aliases/localizations first, tightly constrained romanization
# and date variants second, visual platform confirmation for multiplatform covers.
import functools, difflib, io, shutil, subprocess
from collections import defaultdict
JP_RE=re.compile(r'[\u3040-\u30ff\u3400-\u9fff]')
ROMANS={'i':'1','ii':'2','iii':'3','iv':'4','v':'5','vi':'6','vii':'7','viii':'8','ix':'9','x':'10'}
try:
    from pykakasi import kakasi
    KAKASI=kakasi()
except ImportError:KAKASI=None
def raw_names(c):
    return [x for x in [c.get('title'),c.get('original'),*c.get('aliases',[]),*c.get('localTitles',{}).values()] if x]
def game_raw_names(g):
    return [v for v in [g.get('name','')]+[n.get('name','') for n in g.get('alternative_names',[]) if isinstance(n,dict)]+[n.get('name','') for n in g.get('_localized',[]) if isinstance(n,dict)] if isinstance(v,str) and v]
@functools.lru_cache(maxsize=20000)
def romanized(s):
    if JP_RE.search(s) and KAKASI:
        try:return ' '.join(x['hepburn'] for x in KAKASI.convert(s))
        except Exception:return ''
    return s
def tokens(s):
    s=unicodedata.normalize('NFKD',s.casefold().replace('&',' and '));s=''.join(c for c in s if not unicodedata.combining(c))
    return re.findall(r'[^\W_]+',s)
@functools.lru_cache(maxsize=25000)
def relaxed_keys(s):
    r=set()
    for val in {s,romanized(s)}-{''}:
        tt=tokens(val);tt=[ROMANS.get(w,w) if i>0 else w for i,w in enumerate(tt)]
        if tt and tt[0] in ('the','a','an'):tt=tt[1:]
        t=''.join(tt)
        if len(t)>=5:r.add(t)
        if len(t)>=9:
            # Long-vowel and conventional Japanese romanization variants; only passed to
            # matching when supported by release year AND company.
            j=re.sub(r'ou|oo|oh','o',t);j=re.sub(r'uu','u',j)
            j=j.replace('shi','si').replace('chi','ti').replace('tsu','tu').replace('dzu','zu')
            if len(j)>=8:r.add(j)
    return r
def numeric_signature(s):
    return tuple(re.findall(r'\d+',s))
def title_years(c):
    return {x for x in [c.get('year'),*c.get('years',{}).values()] if isinstance(x,int)}
def row_years(g,platform):
    ys=gba_years(g,platform)
    for r in g.get('release_dates',[]):
        if not isinstance(r,dict) or r.get('platform')!=platform:continue
        if isinstance(r.get('date'),int):
            try:ys.add(dt.datetime.fromtimestamp(r['date'],dt.timezone.utc).year)
            except Exception:pass
    if not ys and platform_ids(g)=={platform} and isinstance(g.get('first_release_date'),int):
        try:ys.add(dt.datetime.fromtimestamp(g['first_release_date'],dt.timezone.utc).year)
        except Exception:pass
    return {y for y in ys if 1999<=y<=2010}
def company_name(s):
    w=tokens(str(s or ''))
    endings={'inc','incorporated','ltd','limited','co','corp','corporation','company','gmbh','llc','sa','plc','ag','kk','kabushiki','kaisha'}
    while w and w[-1] in endings:w.pop()
    return ''.join(w)
def company_names(s):
    return {company_name(x) for x in re.split(r'[,;/]|\band\b',s or '',flags=re.I) if len(company_name(x))>=4}
def company_evidence(c,g):
    dev=company_names(c.get('developer',''));pub=company_names(c.get('publisher',''))
    score=0
    for row in g.get('_companies',[]):
        company=row.get('company',{})
        if not isinstance(company,dict):continue
        key=company_name(company.get('name',''))
        if len(key)<4:continue
        if row.get('developer') or row.get('porting'):
            if key in dev:score=max(score,2)
        if row.get('publisher') and key in pub:score=max(score,1)
    return score
def get_covers(g):
    if cover_valid(g):yield g['cover'],None
    for loc in g.get('_localized',[]):
        if isinstance(loc,dict) and cover_valid(loc):
            region=loc.get('region',{});yield loc['cover'],region.get('name','') if isinstance(region,dict) else None
def region_zone(name):
    key=norm(name)
    if 'japan' in key:return 'JP'
    if any(x in key for x in ['europe','pal','france','germany','unitedkingdom','spain','italy']):return 'EU'
    if any(x in key for x in ['northamerica','unitedstates','usa','canada']):return 'NA'
    if 'australia' in key:return 'AU'
    return None

@functools.lru_cache(maxsize=1000)
def cover_has_gba(image_id):
    """For multiplatform candidates, only accept a visible GBA label on the art itself.
    No token is sent to the image CDN. Errors simply leave a cover unresolved.
    """
    if not IMAGE_ID.fullmatch(image_id) or not shutil.which('tesseract'):return False
    try:
        from PIL import Image,ImageOps
        url='https://images.igdb.com/igdb/image/upload/t_1080p/'+image_id+'.jpg'
        with urlopen(Request(url,headers={'User-Agent':'GBA-Museum/3.7'}),timeout=15) as response:
            data=response.read(5_000_001)
        if len(data)>5_000_000:return False
        with Image.open(io.BytesIO(data)) as original:
            im=ImageOps.autocontrast(ImageOps.exif_transpose(original).convert('L'))
        if im.width<120 or im.height<100:return False
        w,h=im.size
        parts=[im.crop((0,0,max(1,int(w*.23)),h)).rotate(90,expand=True),
               im.crop((0,0,max(1,int(w*.23)),h)).rotate(270,expand=True),
               im.crop((0,0,w,max(1,int(h*.24)))),
               im.crop((0,int(h*.76),w,h)),
               im.crop((int(w*.77),0,w,h)).rotate(90,expand=True),
               im.crop((int(w*.77),0,w,h)).rotate(270,expand=True)]
        # Tile orientations into one image. OCR per block; a GBA label must be complete.
        tiles=[]
        for part in parts:
            scale=max(1,150/max(1,part.height));size=(min(2400,round(part.width*scale)),round(part.height*scale))
            tiles.append(part.resize(size))
        page=Image.new('L',(max(t.width for t in tiles)+40,sum(t.height+30 for t in tiles)+30),'white')
        at=15
        for tile in tiles:page.paste(tile,(20,at));at+=tile.height+30
        buf=io.BytesIO();page.save(buf,format='PNG')
        proc=subprocess.run(['tesseract','stdin','stdout','--psm','11','-l','eng'],input=buf.getvalue(),capture_output=True,timeout=18,check=False)
        text=proc.stdout.decode('utf-8','replace')
        # Separate text lines do not count as a combined platform label.
        for line in text.splitlines():
            cleaned=re.sub('[^a-z]','',line.casefold())
            if 'gameboyadvance' in cleaned:return True
        return False
    except Exception:return False

def enhance_catalogue(catalogue,rows,platform,previous,limit=20):
    index=defaultdict(list);relaxed=defaultdict(list)
    byid={g['id']:g for g in rows}
    strict_counts=Counter(k for c in catalogue for k in names(c))
    relaxed_counts=Counter(k for c in catalogue for k in {v for raw in raw_names(c) for v in relaxed_keys(raw)})
    for g in rows:
        rr=game_raw_names(g)
        for k in {norm(v) for v in rr if norm(v)}:index[k].append(g['id'])
        for k in {v for raw in rr for v in relaxed_keys(raw)}:relaxed[k].append(g['id'])
    out=dict(previous);used_images={e.get('imageId') for e in previous.values()};used_sources={e.get('source') for e in previous.values()};report=[];stats=Counter()
    pending=[c for c in catalogue if c['id'] not in out]
    if limit:pending=pending[:limit]
    for c in pending:
        exact_keys={k for k in names(c) if strict_counts[k]==1}
        alt_keys={v for raw in raw_names(c) for v in relaxed_keys(raw) if relaxed_counts[v]==1}
        exact_ids={i for k in exact_keys for i in index.get(k,[])}
        var_ids={i for k in alt_keys for i in relaxed.get(k,[])}
        candidate_ids=exact_ids|var_ids
        # Fuzzy for remaining Japan-only romanization variants, supported by identical year AND company.
        fuzzy={}
        if 'JP' in c.get('regions',[]) and not exact_ids:
            ck={k for k in alt_keys if len(k)>=12}
            if ck:
                for g in rows:
                    if g['id'] in candidate_ids or not company_evidence(c,g) or not (row_years(g,platform)&title_years(c)):continue
                    gk={k for raw in game_raw_names(g) for k in relaxed_keys(raw) if len(k)>=12}
                    ratios=[difflib.SequenceMatcher(None,a,b).ratio() for a in ck for b in gk if abs(len(a)-len(b))<=2 and numeric_signature(a)==numeric_signature(b)]
                    best=max(ratios,default=0)
                    if best>=0.95:fuzzy[g['id']]=best
                candidate_ids|=set(fuzzy)
        candidates=[];why=Counter()
        for gid in candidate_ids:
            g=byid[gid]
            if platform not in platform_ids(g):why['wrong_platform']+=1;continue
            slug=g.get('slug','')
            if not SLUG.fullmatch(str(slug)):continue
            source='https://www.igdb.com/games/'+slug
            if source in used_sources:why['already_used']+=1;continue
            kind=3 if gid in exact_ids else 2 if gid in var_ids else 1
            evidence=company_evidence(c,g)
            cy=title_years(c);gy=row_years(g,platform)
            exact_year=bool(cy&gy)
            near_year=bool(cy and gy and min(abs(a-b) for a in cy for b in gy)<=1)
            if not exact_year and not (kind==3 and evidence and near_year):why['year']+=1;continue
            if kind<3 and not evidence:why['weak_alias']+=1;continue
            if kind<3 and not exact_year:why['year']+=1;continue
            cover_options=[]
            platform_names={p.get('name') for p in g.get('platforms',[]) if isinstance(p,dict)}
            single=platform_ids(g)=={platform} or platform_names<=VIRTUAL_NAMES
            for cover,region in get_covers(g):
                iid=cover['image_id']
                if iid in used_images:continue
                zone=region_zone(region) if region else None
                if zone and zone not in c['regions']:continue
                if not single and not cover_has_gba(iid):why['ocr_no_gba']+=1;continue
                preferred=2 if zone==('EU' if 'EU' in c['regions'] else 'JP' if 'JP' in c['regions'] else 'NA') else 1 if zone else 0
                cover_options.append((preferred,cover,region,single))
            if not cover_options:why['no_usable_cover']+=1;continue
            cover_options.sort(key=lambda t:(t[0],int(t[1].get('width') or 0)*int(t[1].get('height') or 0)),reverse=True)
            cover_pref,cover,region,single=cover_options[0]
            direct=norm(g.get('name')) in {norm(c['title']),norm(c['original'])}
            score=(kind,exact_year,direct,evidence,int(single))
            candidates.append((score,g,cover,region,single,source))
        candidates.sort(key=lambda x:x[0],reverse=True)
        if candidates and (len(candidates)==1 or candidates[0][0]>candidates[1][0]):
            score,g,cover,region,single,source=candidates[0]
            method='igdb_exact_localized' if score[0]==3 else 'igdb_romanization_company' if score[0]==2 else 'igdb_close_romanization_company'
            if not score[1]:method+='_year_variant'
            if not single:method+='_ocr_gba'
            entry={'provider':'IGDB','imageId':cover['image_id'],'source':source,'sourceTitle':g['name'],'method':method,
                   'checked':dt.date.today().isoformat(),'edition':('Édition '+region) if region else 'Édition régionale non précisée'}
            out[c['id']]=entry;used_images.add(entry['imageId']);used_sources.add(source)
            status='matched_'+method
        else:
            status='ambiguous' if candidates else (why.most_common(1)[0][0] if why else 'no_title_match')
        stats[status]+=1;report.append({'id':c['id'],'title':c['title'],'status':status})
    return out,stats,report


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--catalogue',default='app.js');parser.add_argument('--output',default='covers.js')
    parser.add_argument('--limit',type=int,default=20,help='20 pour le pilote, 0 pour tous les titres restants')
    parser.add_argument('--candidates',help='JSON de candidats Google exportés manuellement; compare sans publier')
    parser.add_argument('--report',default='cover-report.json')
    args=parser.parse_args()
    if args.candidates:
        data=json.loads(Path(args.candidates).read_text(encoding='utf-8'))
        print(json.dumps(visual_consensus(data),ensure_ascii=False,indent=2));return
    if args.limit<0:parser.error('limit doit être positif ou 0')
    catalogue=load_catalogue(args.catalogue);old=load_manifest(args.output)
    platform,listings=IGDB().collect()
    if not listings:raise RuntimeError('Aucune donnée IGDB reçue.')
    result,stats,report=enhance_catalogue(catalogue,listings,platform,old,args.limit)
    save_manifest(args.output,result)
    Path(args.report).write_text(json.dumps({'matched':len(result),'attempted':len(report),'outcomes':dict(stats),'results':report},ensure_ascii=False,indent=2),encoding='utf-8')
    added=len(result)-len(old)
    print(f'Catalogue IGDB : {len(listings)} entrées GBA. Traités : {len(report)}. Ajoutés : {added}. Couverture manifest : {len(result)}/{len(catalogue)}.')
    print('Cas nécessitant vérification Google :',len(report)-added)
if __name__=='__main__':
    try:main()
    except Exception as e:
        print(f'Échec : {e}',file=sys.stderr);sys.exit(1)
