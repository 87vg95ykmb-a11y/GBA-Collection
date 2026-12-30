"""Refresh classic metadata using unambiguous platform-specific IGDB matches."""
import json,re,unicodedata
from collections import defaultdict
from pathlib import Path
from update_covers import IGDB

def norm(s):
    return re.sub('[^a-z0-9]','',unicodedata.normalize('NFKD',s.lower()))

def refresh(api,rows,media):
    for system,platform in [('nes','Nintendo Entertainment System'),('snes','Super Nintendo Entertainment System'),('fds','Family Computer Disk System')]:
        found=api.query('platforms',f'fields name; where name = "{platform}"; limit 10;')
        if len(found)!=1:
            print('Plateforme à vérifier',platform)
            continue
        pid=int(found[0]['id'])
        index=defaultdict(dict)
        for offset in range(0,10000,500):
            games=api.query('games',f'fields name,slug,alternative_names.name,cover.image_id,genres.name,summary,aggregated_rating,aggregated_rating_count,videos.name,videos.video_id; where platforms = ({pid}) & version_parent = null; sort id asc; limit 500; offset {offset};')
            for g in games:
                for n in [g,*g.get('alternative_names',[])]:
                    k=norm(n.get('name',''))
                    if k:index[k][g['id']]=g
            if len(games)<500:break
        count=0
        for key,title,aliases,*_ in rows:
            if not key.startswith(system+'-') or title in duplicates:continue
            matches={i:g for name in [title,*aliases] for i,g in index[norm(name)].items()}
            if len(matches)!=1:continue
            g=next(iter(matches.values()))
            if not re.fullmatch('[a-z0-9-]+',g.get('slug','')):continue
            m=media.setdefault(key,{})
            m['source']='https://www.igdb.com/games/'+g['slug']
            if g.get('summary') and not m.get('intro'):m['summary']=g['summary'][:1400]
            if g.get('genres') and not m.get('intro'):m['genres']=[v['name'] for v in g['genres']]
            cover=g.get('cover',{}).get('image_id','')
            if re.fullmatch('[a-zA-Z0-9_]+',cover):m['cover']=cover
            if g.get('aggregated_rating_count') and g.get('aggregated_rating'):
                m.update(score=round(g['aggregated_rating']),votes=g['aggregated_rating_count'])
            for v in g.get('videos',[]):
                if 'gameplay' in v.get('name','').lower() and re.fullmatch('[a-zA-Z0-9_-]{11}',v.get('video_id','')):
                    m.setdefault('yt',v['video_id'])
                    break
            count+=1
        print(platform,count)

if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    target=root/'tv'/'tv-info.js'
    prefix='window.tvInfo='
    data=json.loads(target.read_text().removeprefix(prefix).strip().rstrip(';'))
    rows=json.loads((root/'tv'/'tv-games.js').read_text().removeprefix('window.tvRows=').strip().rstrip(';'))
    from collections import Counter
    duplicates={t for (s,t),n in Counter((r[0].split('-')[0],r[1]) for r in rows).items() if n>1}
    refresh(IGDB(),rows,data)
    target.write_text(prefix+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
