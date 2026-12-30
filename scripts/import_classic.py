"""Import principal licensed tables from English Wikipedia. Run with beautifulsoup4."""
import json,re,hashlib,urllib.request
from pathlib import Path
from bs4 import BeautifulSoup
rows=[]
def clean(c):
    return ' '.join(c.stripped_strings)
for system in ('gb','gbc'):
    color=system=='gbc'
    url='https://en.wikipedia.org/wiki/List_of_Game_Boy'+('_Color' if color else '')+'_games'
    html=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'GameBoyMuseum/1.0 (https://github.com/87vg95ykmb-a11y/GBA-Collection)'}),timeout=45).read()
    table=max(BeautifulSoup(html,'html.parser').select('table.wikitable'),key=lambda t:len(t.select('tr')))
    for el in table.select('sup.reference, [style*="display:none"], [style*="display: none"]'):
        el.decompose()
    for tr in table.select('tr'):
        cells=tr.find_all('td',recursive=False)
        if not cells: continue
        assert len(cells)==(9 if color else 6)
        names=list(dict.fromkeys(clean(i) for i in cells[0].select('i') if clean(i))) or [clean(cells[0])]
        title=names[0]
        dev,pub=map(clean,cells[3:5] if color else cells[1:3])
        years={}
        for z,cell in zip(['JP','NA','EU'],cells[-3:]):
            if color and cell.get('data-sort-value')!='Yes': continue
            date=clean(cells[5] if color else cell)
            match=re.search(r'(?:19|20)\d{2}',date)
            if color:
                years[z]=next((int(y) for y,areas in re.findall(r'((?:19|20)\d{2})\s*\(([^)]*)\)',date) if z in areas or (z=='EU' and 'PAL' in areas)),None)
            elif match: years[z]=int(match.group())
        dual=color and clean(cells[1]).startswith('Yes')
        key=system+'-'+hashlib.sha256((title+'|'+dev if title=='Klax' else title).encode()).hexdigest()[:14]
        rows.append([key,title,names[1:],dev,pub,years,dual,int(re.search(r'(?:19|20)\d{2}',clean(cells[5])).group()) if color else min(years.values())])
    print(system,len([r for r in rows if r[0].startswith(system+'-')]))
assert len(set(r[0] for r in rows))==len(rows)>1900 and all(r[1] and r[5] for r in rows)
Path('classic.js').write_text('window.classicGames='+json.dumps(rows,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')

