#!/usr/bin/env python3
"""Refresh technical metadata only for previously verified IGDB GBA matches."""
import datetime as dt
import json
import re
from pathlib import Path
from update_covers import IGDB, load_catalogue, load_manifest, norm, names

ROOT=Path(__file__).resolve().parents[1]
PREFIX='window.GBA_TECH = '
TARGET=ROOT/'technical.js'
REGIONS={'europe':'EU','north america':'NA','japan':'JP'}
def chunks(seq,n=80):
    for i in range(0,len(seq),n): yield seq[i:i+n]
def clean_date(r):
    # Only use a timestamp for a documented day, never fabricate Jan 1 of a year.
    y=r.get('y'); m=r.get('m'); d=r.get('d')
    if not isinstance(y,int) or not 1989<=y<=2020:return None
    fmt=str((r.get('date_format') or {}).get('format','')).upper() if isinstance(r.get('date_format'),dict) else ''
    if fmt in ('YYYYMMMMDD','YYYY-MM-DD','YYYYMMDD') or r.get('category')==0:
        try:
            if isinstance(d,int) and isinstance(m,int):return dt.date(y,m,d).isoformat()
            date=dt.datetime.fromtimestamp(r['date'],dt.timezone.utc).date()
            if date.year==y:return date.isoformat()
        except (KeyError,ValueError,TypeError,OverflowError):pass
    if fmt in ('YYYYMMMM','YYYY-MM','YYYYMM') or r.get('category')==1:
        if isinstance(m,int) and 1<=m<=12:return f'{y:04d}-{m:02d}'
    return str(y)
def region(r):
    v=r.get('release_region')
    if isinstance(v,dict):
        s=str(v.get('region','')).lower().replace('_',' ').replace('-',' ')
        if s in REGIONS:return REGIONS[s]
    return {1:'EU',2:'NA',5:'JP'}.get(r.get('region'))
def main():
    cat=load_catalogue(ROOT/'app.js'); covers=load_manifest(ROOT/'covers.js')
    old={}
    if TARGET.exists():
        raw=TARGET.read_text()
        if raw.startswith(PREFIX):old=json.loads(raw[len(PREFIX):].strip().rstrip(';'))
    matched={}
    for c in cat:
        v=covers.get(c['id'],{})
        slug=v.get('source','').removeprefix('https://www.igdb.com/games/')
        if v.get('provider')=='IGDB' and str(v.get('method','')).startswith('igdb') and re.fullmatch(r'[a-z0-9-]+',slug):
            matched.setdefault(slug,[]).append(c)
    api=IGDB()
    platform=api.query('platforms','fields id,name; where name = "Game Boy Advance"; limit 10;')
    if len(platform)!=1:raise RuntimeError('Plateforme GBA non identifiée')
    pid=platform[0]['id']; result=dict(old); games={}
    for batch in chunks(sorted(matched)):
        slugs=','.join(json.dumps(s) for s in batch)
        rows=api.query('games',f'fields id,slug,name,alternative_names.name,platforms,genres.name,themes.name,game_modes.name,release_dates.platform,release_dates.y,release_dates.m,release_dates.d,release_dates.date,release_dates.category,release_dates.date_format.format,release_dates.region,release_dates.release_region.region; where slug = ({slugs}) & platforms = ({pid}); limit 500;')
        for g in rows:games[g['slug']]=g
    durations={}; players={}
    for batch in chunks(sorted({g['id'] for g in games.values()})):
        ids=','.join(map(str,batch))
        try:
            for m in api.query('multiplayer_modes',f'fields game,platform,offlinemax; where game = ({ids}) & platform = {pid}; limit 500;'):
                n=m.get('offlinemax'); gid=m.get('game')
                if isinstance(n,int) and 1<=n<=16:players[gid]=max(players.get(gid,0),n)
        except RuntimeError:
            print('Nombre de joueurs IGDB indisponible.')
        try:
            for d in api.query('game_time_to_beats',f'fields game_id,normally,count; where game_id = ({ids}); limit 500;'):
                if isinstance(d.get('normally'),int) and d['normally']>0 and isinstance(d.get('count'),int) and d['count']>0:durations[d['game_id']]=d
        except RuntimeError:
            print('Durées IGDB indisponibles ; autres données conservées.');break
    for slug,g in games.items():
        for c in matched[slug]:
            # Verify name and release year again against current catalog.
            aliases={norm(g.get('name',''))}|{norm(a.get('name','')) for a in g.get('alternative_names',[]) if isinstance(a,dict)}
            if not names(c)&aliases:continue
            rel=[r for r in g.get('release_dates',[]) if r.get('platform')==pid]
            years={v for v in c['years'].values() if isinstance(v,int)}
            if not years&{r.get('y') for r in rel}:continue
            releases={}
            for r in rel:
                z=region(r); date=clean_date(r)
                if z in c['regions'] and date and (not c['years'].get(z) or int(date[:4])==c['years'][z]):
                    releases.setdefault(z,set()).add(date)
            v=dict(result.get(c['id'],{}))
            v.update(source='https://www.igdb.com/games/'+slug,checked=dt.date.today().isoformat())
            if releases:v['releases']={z:sorted(s) for z,s in releases.items()}
            if g['id'] in players:v['players']='Jusqu’à '+str(players[g['id']])+' en local (IGDB)'
            # Game modes and time-to-beat are game-wide; only use single-platform records.
            if set(g.get('platforms',[]))=={pid}:
                for key in ('genres','themes'):
                    vals=[m['name'] for m in g.get(key,[]) if isinstance(m,dict) and m.get('name')]
                    if vals:v[key]=vals
                modes=[m['name'] for m in g.get('game_modes',[]) if isinstance(m,dict) and m.get('name')]
                if modes:v['modes']=modes
                d=durations.get(g['id'])
                if d:v.update(hours=d['normally']/3600,samples=d['count'])
            result[c['id']]=v
    if not games:raise RuntimeError('Aucune donnée reçue ; ancien fichier conservé.')
    temp=TARGET.with_suffix('.tmp')
    temp.write_text(PREFIX+json.dumps(result,ensure_ascii=True,sort_keys=True,separators=(',',':'))+';\n')
    temp.replace(TARGET)
    print(f'{len(result)} fiches techniques IGDB documentées.')
if __name__=='__main__':main()
