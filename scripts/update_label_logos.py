#!/usr/bin/env python3
"""Identify readable title regions in existing catalogue cover art, not generate logos.
Stores only crop coordinates and provenance; no artwork is copied or republished.
A failed or ambiguous match is deliberately rendered as ordinary white type."""
import argparse, csv, difflib, io, json, os, re, subprocess, tempfile, time, unicodedata, urllib.request
from concurrent.futures import ThreadPoolExecutor, wait, FIRST_COMPLETED
from pathlib import Path
from urllib.parse import quote
from PIL import Image, ImageOps

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'label-logos.js'
DEC=json.JSONDecoder()
def read_js(path,prefix):
    return DEC.raw_decode(path.read_text(encoding='utf-8').split(prefix,1)[1].lstrip())[0]
def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFKD',str(s)).casefold() if c.isalnum())
def variants(row, rec):
    vals=[row[1],row[2],*row[3],*row[10].values(),rec.get('sourceTitle','')]
    result=set()
    for val in vals:
        n=norm(val)
        if len(n)>=3: result.add(n)
        if len(n)>=9:
            for suffix in ('version','edition','gameboyadvance','thegame'):
                if n.endswith(suffix) and len(n)-len(suffix)>=6: result.add(n[:-len(suffix)])
    return result
def source(rec):
    if rec.get('provider')=='IGDB' and re.fullmatch(r'[A-Za-z0-9_-]{1,80}',rec.get('imageId','')):
        id=rec['imageId']
        return 'IGDB:'+id, 'https://images.igdb.com/igdb/image/upload/t_cover_big_2x/'+id+'.jpg'
    if rec.get('provider')=='Libretro' and re.fullmatch(r'[a-f0-9]{40}',rec.get('commit','')):
        file=rec.get('file','')
        if not file.endswith('.png') or len(file)>260 or re.search(r'[/\\\x00-\x1f]',file):return None
        return 'Libretro:'+rec['commit']+':'+file, 'https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Game_Boy_Advance/'+rec['commit']+'/Named_Boxarts/'+quote(file,safe='')
    return None

def recognize(image,lang):
    # Sparse text OCR supports logo word groups in arbitrary positions.
    with tempfile.TemporaryDirectory() as d:
        p=Path(d)/'cover.png'
        image.save(p)
        out=subprocess.run(['tesseract',str(p),'stdout','-l',lang,'--psm','11','tsv'],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,timeout=22,check=True,encoding='utf-8',env={**os.environ,'OMP_THREAD_LIMIT':'1'}).stdout
    words=[]
    for r in csv.DictReader(io.StringIO(out),delimiter='\t'):
        try:
            confidence=float(r['conf']);t=r['text'].strip()
            x,y,w,h=[int(r[k]) for k in ('left','top','width','height')]
            if confidence>=25 and norm(t) and w>0 and h>0:words.append((t,confidence,x,y,x+w,y+h,(r['block_num'],r['par_num'],r['line_num'])))
        except (ValueError,TypeError,KeyError,AttributeError):continue
    return words
def bbox(words):
    return min(w[2] for w in words),min(w[3] for w in words),max(w[4] for w in words),max(w[5] for w in words)
def best_region(words,names,W,H):
    if not words:return None
    groups={}
    for word in words:groups.setdefault(word[6],[]).append(word)
    lines=sorted([sorted(g,key=lambda w:w[2]) for g in groups.values()],key=lambda g:(bbox(g)[1],bbox(g)[0]))
    candidates=[]
    # Whole lines, contiguous sub-lines and spatially close groups of up to four lines.
    for i,line in enumerate(lines):
        for start in range(len(line)):
            for end in range(start+1,min(len(line),start+12)+1):
                candidates.append(line[start:end])
        merged=list(line)
        for other in lines[i+1:i+5]:
            x,y,x2,y2=bbox(merged);a,b,a2,b2=bbox(other)
            if b-y2>H*.11 or b<y-H*.02 or min(x2,a2)-max(x,a)<-W*.10:break
            merged=merged+other;candidates.append(merged)
    best=None
    for g in candidates:
        n=norm(' '.join(w[0] for w in g))
        if not n or len(n)>140:continue
        conf=sum(w[1]*len(norm(w[0])) for w in g)/max(1,sum(len(norm(w[0])) for w in g))
        if conf<49:continue
        x,y,x2,y2=bbox(g);bw,bh=x2-x,y2-y
        if bw<W*.18 or bh<H*.045 or bw*bh>W*H*.56 or bh>H*.66:continue
        score=0
        for expected in names:
            if len(expected)<=6:
                sim=1 if n==expected else 0
            elif not .78<=len(n)/len(expected)<=1.24:
                continue
            else:
                sim=difflib.SequenceMatcher(None,n,expected,autojunk=False).ratio()
                # Exact numbers matter (sequels, dates, editions).
                if re.findall(r'\d+',n)!=re.findall(r'\d+',expected):continue
                if sim<.90:continue
            score=max(score,sim)
        if score<.90:continue
        # Prefer exact titles; confidence and a prominent area improve tie-breaking.
        rank=score*100+conf/15+min(bw/W,.85)*4+min(bh/H,.32)*4
        if best is None or rank>best[0]:best=(rank,score,conf,(x,y,x2,y2))
    if best is None:return None
    _,score,conf,(x,y,x2,y2)=best
    # Letter outlines are usually larger than the OCR boxes. Leave a small margin.
    px=max(3,round((x2-x)*.075));py=max(3,round((y2-y)*.16))
    x=max(0,x-px);y=max(0,y-py);x2=min(W,x2+px);y2=min(H,y2+py)
    return {'box':[round(x/W,5),round(y/H,5),round((x2-x)/W,5),round((y2-y)/H,5)],'confidence':round(conf),'similarity':round(score,3)}
def scan(row,rec):
    key,url=source(rec)
    try:
        req=urllib.request.Request(url,headers={'User-Agent':'GBA-Museum/1.0 (catalogue cover title-region indexing)'})
        with urllib.request.urlopen(req,timeout=12) as res:
            data=res.read(7_000_001)
        if len(data)>7_000_000:raise ValueError('image too large')
        with Image.open(io.BytesIO(data)) as original:
            if original.width*original.height>16_000_000:raise ValueError('dimensions too large')
            im=ImageOps.exif_transpose(original).convert('RGB')
        im.thumbnail((1000,1000));names=variants(row,rec)
        lang='eng+jpn' if any(re.search(r'[\u3040-\u30ff\u3400-\u9fff]',x) for x in names) else 'eng'
        result=best_region(recognize(im,lang),names,*im.size)
        if result is None and (lang=='eng+jpn' or row[8]==['JP']): 
            result=best_region(recognize(im,'jpn+eng'),names,*im.size)
        return row[0],{'key':key,'status':'matched' if result else 'no_match',**(result or {})}
    except Exception as e:
        print(f'{row[0]} retry: {type(e).__name__}',flush=True)
        return row[0],None
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--limit',type=int,default=1538)
    parser.add_argument('--seconds',type=int,default=720)
    parser.add_argument('--workers',type=int,default=8)
    args=parser.parse_args()
    rows=read_js(ROOT/'app.js','const GBA_CATALOGUE =')
    covers=read_js(ROOT/'covers.js','window.GBA_COVERS =')
    old=read_js(OUT,'window.GBA_LABEL_LOGOS =') if OUT.exists() else {'records':{}}
    records=old.get('records',{})
    valid={r[0] for r in rows};records={k:v for k,v in records.items() if k in valid}
    todo=[]
    for row in rows:
        rec=covers.get(row[0],{});src=source(rec)
        if not src:continue
        if records.get(row[0],{}).get('key')!=src[0]:todo.append((row,rec))
    deadline=time.monotonic()+max(30,args.seconds);done=0
    with ThreadPoolExecutor(max_workers=max(1,min(10,args.workers))) as pool:
        it=iter(todo[:max(0,args.limit)]);pending={}
        def add():
            if time.monotonic()>deadline:return
            item=next(it,None)
            if item:pending[pool.submit(scan,*item)]=item[0][0]
        for _ in range(max(1,min(10,args.workers))):add()
        while pending:
            ready,_=wait(pending,return_when=FIRST_COMPLETED)
            for future in ready:
                pending.pop(future)
                id,result=future.result()
                if result: records[id]=result
                done+=1
                if done%25==0:print(f'Analysed {done} · matches {sum(v.get("status")=="matched" for v in records.values())}',flush=True)
                add()
    matched=sum(v.get('status')=='matched' for v in records.values())
    result={'version':1,'catalogue':len(rows),'count':len(records),'matched':matched,'records':dict(sorted(records.items()))}
    OUT.write_text('window.GBA_LABEL_LOGOS = '+json.dumps(result,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
    print(f'{len(records)}/{len(rows)} examined; {matched} automatic crops; remaining titles use white text.',flush=True)
if __name__=='__main__':main()
