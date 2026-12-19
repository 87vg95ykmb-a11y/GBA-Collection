#!/usr/bin/env python3
"""Refresh the shared GBA catalogue from Wikimedia's public, licensed APIs.
Run at repository root; no credentials required. Preserves prior records on errors.
"""
import argparse
import datetime as dt
import html
import json
import re
import sys
import time
import unicodedata
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlencode, quote
from urllib.error import HTTPError, URLError

ROOT = Path(__file__).resolve().parents[1]
PREFIX = 'window.GBA_DAILY = '
LANGS = ('en', 'fr', 'ja')
UA = 'GBAMuseumCatalogue/1.0 (https://github.com/87vg95ykmb-a11y/GBA-Collection; catalogue documentation)'
FIELDS = {
 'synopsis': r'plot|story|storyline|synopsis|intrigue|scénario|histoire|trame|ストーリー|あらすじ',
 'gameplay': r'gameplay|game mechanics|système de jeu|jouabilité|principe du jeu|mécaniques de jeu|ゲームシステム|ゲーム内容',
 'reception': r'reception|critical reception|accueil|accueil critique|réception|réception critique|critiques|評価|批評|反響|レビュー|評価・反響'
}
PROPS = dict(prop='info|extracts|langlinks|pageimages|pageprops', inprop='url',
             exintro=1, explaintext=1, exlimit='max', lllimit='max',
             piprop='thumbnail|name', pithumbsize=400, pilicense='free', redirects=1)

class Stop(Exception): pass
class Client:
    def __init__(self, budget=240, seconds=420):
        self.budget = budget
        self.end = time.monotonic() + seconds
        self.count = 0
    def get(self, host, **params):
        if host not in {f'{x}.wikipedia.org' for x in LANGS} | {'www.wikidata.org'}:
            raise ValueError('Unexpected host')
        for attempt in range(2):
            if self.count >= self.budget or time.monotonic() >= self.end:
                raise Stop('Daily API budget reached')
            self.count += 1
            url = f'https://{host}/w/api.php?' + urlencode(dict(params, format='json', formatversion=2, maxlag=5))
            time.sleep(1.0)
            try:
                with urlopen(Request(url, headers={'User-Agent': UA, 'Accept':'application/json'}), timeout=12) as res:
                    obj = json.load(res)
                if 'error' in obj:
                    if obj['error'].get('code') in ('maxlag','ratelimited'):
                        raise Stop('Wikimedia requests deferred by server')
                    raise ValueError(str(obj['error'].get('code')))
                return obj
            except HTTPError as exc:
                if exc.code in (429, 503):
                    raise Stop(f'Wikimedia HTTP {exc.code}; retry next run') from exc
                if attempt or exc.code < 500: raise
            except (URLError, TimeoutError):
                if attempt: raise
            time.sleep(3)
        raise RuntimeError('No response')

def plain(s): return re.sub(r'\s+', ' ', s or '').strip()
def norm(s):
    return ''.join(x for x in unicodedata.normalize('NFKD', s.casefold().replace('&',' and ')) if x.isalnum() and not unicodedata.combining(x))
def core(s):
    return norm(re.sub(r'\s*\((?:[^)]*(?:video game|jeu vidéo|game boy advance|\d{4})[^)]*)\)\s*$', '', s, flags=re.I))
def titles(g):
    return list(dict.fromkeys(t for t in (g[2],g[1],*g[3],*g[10].values()) if t))
def platform(p):
    return re.search(r'game\s*boy\s*advance|\bGBA\b|ゲームボーイアドバンス',p.get('extract',''),re.I)
def valid(p):
    return p and 'missing' not in p and 'disambiguation' not in p.get('pageprops',{}) and platform(p)
def query(client,lang,names):
    return client.get(lang+'.wikipedia.org',action='query',titles='|'.join(names),**PROPS).get('query',{}).get('pages',[])
def direct(client,lang,g):
    names=titles(g)
    q=list(dict.fromkeys([names[0], names[0]+' (video game)',names[0]+' (Game Boy Advance game)',*names]))[:5] if lang=='en' else names[:5]
    accepted={core(x) for x in names if core(x)}
    matches=[p for p in query(client,lang,q) if valid(p) and core(p['title']) in accepted]
    # Do not choose an ambiguous match or another game just because it ranks first.
    unique={p['pageid']:p for p in matches}
    if len(unique)==1: return next(iter(unique.values()))
    return None

def discover(client,g):
    en=direct(client,'en',g)
    if not en:
        fr=direct(client,'fr',g)
        if fr: return {'fr':fr}
        # Only native-script catalogue titles can be matched safely in Japanese directly.
        if any(re.search(r'[ぁ-んァ-ン一-龯]',t) for t in titles(g)):
            ja=direct(client,'ja',g)
            if ja: return {'ja':ja}
        return {}
    pages={'en':en}
    for l in en.get('langlinks',[]):
        lang=l.get('lang')
        if lang not in ('fr','ja') or not l.get('title'): continue
        p=next(iter(query(client,lang,[l['title']])),None)
        if valid(p): pages[lang]=p
    return pages

class Paragraphs(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip=[]; self.p=None; self.paras=[]
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs); classes=attrs.get('class','').split()
        if self.skip:
            if tag not in ('br','img','hr','input','meta','link','wbr','area','source','col','embed','param','track'):self.skip.append(tag)
            return
        if tag in ('table','figure','script','style','sup','ol','ul') or any(c in classes for c in ('reference','mw-editsection','hatnote','navbox','reflist','metadata','infobox')):
            if tag not in ('br','img','hr','input','meta','link','wbr','area','source','col','embed','param','track'):self.skip.append(tag)
        elif tag=='p': self.p=[]
        elif tag=='br' and self.p is not None:self.p.append(' ')
    def handle_endtag(self,tag):
        if self.skip:
            if tag in self.skip:
                index=len(self.skip)-1-self.skip[::-1].index(tag); self.skip=self.skip[:index]
            return
        if tag=='p' and self.p is not None:
            v=plain(''.join(self.p))
            if v:self.paras.append(v)
            self.p=None
    def handle_data(self,data):
        if not self.skip and self.p is not None:self.p.append(data)
def excerpt(raw,limit=2200):
    parser=Paragraphs(); parser.feed(raw)
    text='\n\n'.join(parser.paras[:5])
    if len(text)>limit:
        piece=text[:limit]
        # Japanese text does not necessarily use whitespace.
        cut=piece.rfind(' ')
        text=(piece[:cut] if cut>limit*.75 else piece)+'…'
    return text

def source(lang,p):
    return dict(lang=lang,title=p['title'],url='https://'+lang+'.wikipedia.org/wiki/'+quote(p['title'].replace(' ','_')),id=p['pageid'],rev=p.get('lastrevid'))
def parse(client,lang,p,**kwargs):
    key={'oldid':p['lastrevid']} if p.get('lastrevid') else {'pageid':p['pageid']}
    return client.get(lang+'.wikipedia.org',action='parse',**key,**kwargs).get('parse',{})

def technical_claims(claims):
    """Only platform-specific statements or records solely attributed to GBA."""
    gba='Q188642'
    def snak(s):return s.get('datavalue',{}).get('value',{})
    def item(s):return snak(s).get('id') if isinstance(snak(s),dict) else None
    def rows(prop):return [r for r in claims.get(prop,[]) if r.get('rank')!='deprecated']
    platforms={item(r.get('mainsnak',{})) for r in rows('P400')}-{None}
    def eligible(r):
        q={item(s) for s in r.get('qualifiers',{}).get('P400',[])}-{None}
        return q=={gba} if q else platforms=={gba}
    directors=sorted({item(r.get('mainsnak',{})) for r in rows('P57') if eligible(r)}-{None})
    dates=[]
    for r in rows('P577'):
        if not eligible(r):continue
        value=snak(r.get('mainsnak',{}))
        if not isinstance(value,dict) or value.get('precision')!=11:continue
        day=value.get('time','')[1:11]
        try:dt.date.fromisoformat(day)
        except ValueError:continue
        for country in r.get('qualifiers',{}).get('P291',[]):
            q=item(country)
            if q:dates.append((q,day))
    quantities=[]
    for r in rows('P1873'):
        if not eligible(r):continue
        try:
            v=float(snak(r.get('mainsnak',{})).get('amount'))
            if v.is_integer() and 1<=v<=16:quantities.append(int(v))
        except (ValueError,TypeError,AttributeError):pass
    return directors,dates,max(quantities,default=None)

def enrich(client,g,old,now):
    pages=discover(client,g)
    if not pages:
        if old.get('article'): # no transient disappearance of previous data
            return dict(old, checkedAt=now, checkStatus='source_non_retrouvee')
        return dict(old,checkedAt=now,checkStatus='non_trouve',notFound=True)
    lang=next(x for x in ('fr','en','ja') if x in pages)
    p=pages[lang]
    d=dict(old)
    d.update(checkedAt=now,loaded=now,checkStatus='verifie',notFound=False,article=source(lang,p),intro=p.get('extract','')[:1600],introSource=source(lang,p))
    d['reception']=dict(old.get('reception',{}))
    d['sourceRevisions']=dict(old.get('sourceRevisions',{}))
    for l,a in pages.items():
        art=source(l,a); rev=art['rev']
        if rev and d['sourceRevisions'].get(l)==rev: continue
        sections=parse(client,l,a,prop='sections').get('sections',[])
        for field,pattern in FIELDS.items():
            sec=next((x for x in sections if re.fullmatch(pattern,plain(html.unescape(re.sub('<[^>]*>','',x.get('line','')))),re.I)),None)
            if not sec:continue
            raw=parse(client,l,a,prop='text',section=sec['index']).get('text','')
            if isinstance(raw,dict):raw=raw.get('*','')
            value=excerpt(raw)
            if not value:continue
            if field=='reception':
                d['reception'][l]={'text':value,'source':art}
            elif l=='fr' or not d.get(field) or d.get(field+'Source',{}).get('lang')==l:
                d[field]=value; d[field+'Source']=art
        d['sourceRevisions'][l]=rev
    for l,a in pages.items():
        thumb=a.get('thumbnail',{}).get('source','')
        if thumb.startswith('https://upload.wikimedia.org/') and a.get('pageimage'):
            d['image']={'url':thumb,'source':'https://commons.wikimedia.org/wiki/File:'+quote(a['pageimage'].replace(' ','_'))};break
    item=p.get('pageprops',{}).get('wikibase_item')
    if item and re.fullmatch(r'Q\d+',item) and (not d.get('genres') or not d.get('technicalScan')):
        try:
            ent=client.get('www.wikidata.org',action='wbgetentities',ids=item,props='claims').get('entities',{}).get(item,{})
            claims=ent.get('claims',{})
            ids=list(dict.fromkeys(v for claim in claims.get('P136',[]) if claim.get('rank')!='deprecated' for v in [claim.get('mainsnak',{}).get('datavalue',{}).get('value',{}).get('id')] if v and re.fullmatch(r'Q\d+',v)))[:10]
            directors,dates,players=technical_claims(claims)
            # Ignore unnamed regions. Q identifiers are validated before the label request.
            all_ids=list(dict.fromkeys(ids+directors+[q for q,_ in dates]))
            all_ids=[q for q in all_ids if isinstance(q,str) and re.fullmatch(r'Q\d+',q)][:50]
            labels=client.get('www.wikidata.org',action='wbgetentities',ids='|'.join(all_ids),props='labels',languages='fr|en',languagefallback=1).get('entities',{}) if all_ids else {}
            def label(q):
                l=labels.get(q,{}).get('labels',{})
                return l.get('fr',{}).get('value') or l.get('en',{}).get('value')
            genres=[label(q) for q in ids if label(q)]
            if genres and not d.get('genres'):d['genres']=genres
            tech=dict(d.get('technical',{}))
            if directors and all(label(q) for q in directors):tech['director']=' · '.join(label(q) for q in directors)
            if dates:
                releases=[{'place':label(q),'date':day} for q,day in dates if label(q)]
                if releases:tech['countryReleases']=releases
            if players:tech['players']='Jusqu’à '+str(players)+' (Wikidata)'
            if tech:
                tech['source']='https://www.wikidata.org/wiki/'+item
                d['technical']=tech
            d['technicalScan']=True
        except (Stop, ValueError, KeyError, TypeError, OSError):
            pass
    # Keep browser's existing more comprehensive score lookup active.
    d.update(receptionScan=True,reviewScan=False,criticalScanV2=True)
    return d

def load_catalogue(path):
    raw=path.read_text()
    raw=raw.split('const GBA_CATALOGUE = ',1)[1].split('].map(',1)[0]+']'
    return json.loads(raw)
def load_state(path):
    if not path.exists():return {'version':1,'records':{}}
    raw=path.read_text().strip()
    if not raw.startswith(PREFIX):raise ValueError('Invalid shared catalogue file')
    state=json.loads(raw[len(PREFIX):].rstrip(';'))
    if state.get('version')!=1 or not isinstance(state.get('records'),dict):raise ValueError('Invalid shared catalogue schema')
    return state
def write_state(path,state):
    temp=path.with_suffix('.tmp')
    temp.write_text(PREFIX+json.dumps(state,ensure_ascii=True,separators=(',',':'),sort_keys=True)+';\n',encoding='utf-8')
    temp.replace(path)
def run(root,client,limit):
    games=load_catalogue(root/'app.js'); path=root/'catalogue-updates.js'; state=load_state(path)
    records=state['records']; now=int(time.time()*1000)
    # First fill the missing titles, then revisit the oldest checked records.
    ordered=sorted(games,key=lambda g:(records.get(g[0],{}).get('checkedAt',0),g[0]))
    done=errors=0
    for g in ordered[:limit]:
        try:
            records[g[0]]=enrich(client,g,records.get(g[0],{}),now)
            done+=1
        except Stop as exc:
            print(str(exc)); break
        except (ValueError, KeyError, TypeError, URLError, TimeoutError, OSError) as exc:
            print(f'{g[0]}: {type(exc).__name__}; prior record retained',file=sys.stderr)
            errors+=1
            if errors>=5:break
    # No successful downloads: leave the old file untouched and report failure.
    if not done:
        print('No completed check; original data retained.',file=sys.stderr);return 1
    state['lastRun']=now
    state['stats']={'catalogue':len(games),'checked':sum(bool(records.get(g[0],{}).get('checkedAt')) for g in games),'documented':sum(bool(records.get(g[0],{}).get('article')) for g in games),'reception':sum(bool(records.get(g[0],{}).get('reception')) for g in games),'lastBatch':done,'errors':errors}
    write_state(path,state)
    print(json.dumps(state['stats'],ensure_ascii=False));return 0

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,default=ROOT)
    parser.add_argument('--limit',type=int,default=75)
    parser.add_argument('--requests',type=int,default=240)
    parser.add_argument('--seconds',type=int,default=420)
    args=parser.parse_args()
    return run(args.root,Client(args.requests,args.seconds),args.limit)
if __name__=='__main__':sys.exit(main())
